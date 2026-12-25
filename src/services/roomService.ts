import {
  get,
  onDisconnect,
  onValue,
  ref,
  runTransaction,
  set,
  update,
} from 'firebase/database';
import { db } from './firebase';
import type {
  CustomItemPayload,
  GameItem,
  PlayerProfile,
  RoomState,
  RoundData,
} from '../types/game';
import { generateCode, generateRoundData, normalizeCode } from '../utils/gameLogic';
import { clockSync } from './clockSync';

export const WIN_SCORE = 10;

export async function createRoom(
  profile: PlayerProfile,
  mode: 'standard' | 'custom',
  customItems: CustomItemPayload[]
): Promise<string> {
  // 6-char room code (matches friend-code UX length for fast entry)
  const roomId = generateCode(6);
  const now = clockSync.getSyncedNow();

  const customMap: Record<string, CustomItemPayload> = {};
  if (mode === 'custom') {
    for (const item of customItems) {
      customMap[item.id] = item;
    }
  }

  const room: RoomState = {
    roomId,
    hostUid: profile.uid,
    guestUid: null,
    status: 'waiting',
    mode,
    targetScore: WIN_SCORE,
    currentRound: 0,
    createdAt: now,
    players: {
      [profile.uid]: {
        uid: profile.uid,
        nickname: profile.nickname,
        friendCode: profile.friendCode,
        score: 0,
        ready: true,
        connected: true,
        lastSeen: now,
      },
    },
    ...(mode === 'custom' && Object.keys(customMap).length > 0
      ? { customItems: customMap }
      : {}),
  };

  await set(ref(db, `rooms/${roomId}`), room);
  try {
    await onDisconnect(ref(db, `rooms/${roomId}/players/${profile.uid}/connected`)).set(
      false
    );
  } catch {
    // ignore
  }
  return roomId;
}

export async function joinRoom(
  roomIdRaw: string,
  profile: PlayerProfile
): Promise<RoomState> {
  const roomId = normalizeCode(roomIdRaw);
  if (roomId.length !== 6) {
    throw new Error('房號須為 6 碼');
  }
  const roomRef = ref(db, `rooms/${roomId}`);
  const snap = await get(roomRef);
  if (!snap.exists()) {
    throw new Error('找不到此房間，請確認房號');
  }
  const room = snap.val() as RoomState;
  const now = clockSync.getSyncedNow();

  if (room.hostUid !== profile.uid) {
    if (room.guestUid && room.guestUid !== profile.uid) {
      throw new Error('此房間已滿員');
    }
    await update(roomRef, {
      guestUid: profile.uid,
      [`players/${profile.uid}`]: {
        uid: profile.uid,
        nickname: profile.nickname,
        friendCode: profile.friendCode,
        score: room.players?.[profile.uid]?.score ?? 0,
        ready: true,
        connected: true,
        lastSeen: now,
      },
    });
  } else {
    await update(ref(db, `rooms/${roomId}/players/${profile.uid}`), {
      connected: true,
      lastSeen: now,
    });
  }

  try {
    await onDisconnect(ref(db, `rooms/${roomId}/players/${profile.uid}/connected`)).set(
      false
    );
  } catch {
    // ignore
  }

  const updatedSnap = await get(roomRef);
  return updatedSnap.val() as RoomState;
}

export function subscribeRoom(
  roomId: string,
  cb: (room: RoomState | null) => void
): () => void {
  const roomRef = ref(db, `rooms/${roomId}`);
  return onValue(roomRef, (snap) => {
    cb(snap.exists() ? (snap.val() as RoomState) : null);
  });
}

export async function startMatch(
  roomId: string,
  pool: GameItem[],
  priorityItemIds: string[]
): Promise<void> {
  const now = clockSync.getSyncedNow();
  // Schedule reveal 850ms in server-synced future so both phones open curtain simultaneously
  const firstRound = generateRoundData(pool, 0, now + 850, priorityItemIds);
  const roomSnap = await get(ref(db, `rooms/${roomId}`));
  if (!roomSnap.exists()) return;
  const room = roomSnap.val() as RoomState;

  const updates: Record<string, unknown> = {
    status: 'playing',
    currentRound: 0,
    rounds: {
      '0': firstRound,
    },
  };

  for (const uid of Object.keys(room.players || {})) {
    updates[`players/${uid}/score`] = 0;
  }

  await update(ref(db, `rooms/${roomId}`), updates);
}

/**
 * Records a player's tap in real time so the opponent sees hit/miss immediately.
 * If correct, atomically claims the round via Firebase RTDB transaction,
 * awards +1 point, and prepares the next round with synchronized revealAt.
 */
export async function submitRoundTap(params: {
  roomId: string;
  roundIndex: number;
  uid: string;
  itemId: string;
  matchItemId: string;
  pool: GameItem[];
  priorityItemIds: string[];
  targetScore: number;
}): Promise<{ wonRound: boolean; correct: boolean }> {
  const {
    roomId,
    roundIndex,
    uid,
    itemId,
    matchItemId,
    pool,
    priorityItemIds,
    targetScore,
  } = params;

  const now = clockSync.getSyncedNow();
  const isCorrect = itemId === matchItemId;

  // Broadcast attempt immediately so opponent sees whether you tapped / hit / missed
  await set(ref(db, `rooms/${roomId}/rounds/${roundIndex}/attempts/${uid}`), {
    itemId,
    correct: isCorrect,
    at: now,
    seq: Math.floor(Math.random() * 1000000),
  });

  if (!isCorrect) {
    return { wonRound: false, correct: false };
  }

  // Atomic claim via transaction so only ONE player wins the point even on 1ms ties
  const roundRef = ref(db, `rooms/${roomId}/rounds/${roundIndex}`);
  const txResult = await runTransaction(roundRef, (current: RoundData | null) => {
    if (!current) return current;
    if (current.winnerUid) {
      // Already claimed by someone else
      return;
    }
    return {
      ...current,
      winnerUid: uid,
      wonAt: now,
      winningItemId: itemId,
    };
  });

  if (!txResult.committed) {
    return { wonRound: false, correct: true };
  }

  // Winner atomically increments their score — match ends when someone reaches targetScore (搶 10)
  const scoreRef = ref(db, `rooms/${roomId}/players/${uid}/score`);
  const scoreTx = await runTransaction(scoreRef, (s: number | null) => (s ?? 0) + 1);
  const updatedScore = Number(scoreTx.snapshot.val() ?? 1);

  if (updatedScore >= targetScore) {
    window.setTimeout(() => {
      void update(ref(db, `rooms/${roomId}`), {
        status: 'finished',
      });
    }, 680);
  } else {
    // Prepare next round immediately in RTDB after 520ms pop-highlight;
    // curtain closes (~350ms) and opens from center at revealAt!
    const nextIndex = roundIndex + 1;
    window.setTimeout(() => {
      const syncedNow = clockSync.getSyncedNow();
      const nextRound = generateRoundData(
        pool,
        nextIndex,
        syncedNow + 680,
        priorityItemIds
      );
      void update(ref(db, `rooms/${roomId}`), {
        currentRound: nextIndex,
        [`rounds/${nextIndex}`]: nextRound,
      });
    }, 520);
  }

  return { wonRound: true, correct: true };
}
