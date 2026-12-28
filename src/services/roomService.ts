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
    endedReason: null,
    leftByUid: null,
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
  if (room.status === 'finished') {
    throw new Error('此房間已結束，請重新建立或等待新邀請');
  }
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

/**
 * Keeps the player's `connected` presence alive across mobile app-switches /
 * backgrounding and Firebase WebSocket reconnects.
 * - Whenever `.info/connected` becomes true (or the tab returns to foreground),
 *   re-arms `onDisconnect` and restores `connected: true`.
 * - Never calls `leaveRoom` on `pagehide` so swiping out and back never kicks
 *   the player out of the room.
 */
export function bindRoomPresence(roomId: string, uid: string): () => void {
  const playerRef = ref(db, `rooms/${roomId}/players/${uid}`);
  const connectedFieldRef = ref(db, `rooms/${roomId}/players/${uid}/connected`);
  const infoConnectedRef = ref(db, '.info/connected');

  let disposed = false;

  const markConnected = async () => {
    if (disposed) return;
    try {
      await onDisconnect(connectedFieldRef).set(false);
      if (disposed) return;
      await update(playerRef, {
        connected: true,
        lastSeen: clockSync.getSyncedNow(),
      });
    } catch {
      // Safe to ignore transient network errors during reconnect
    }
  };

  const unsubInfo = onValue(infoConnectedRef, (snap) => {
    if (snap.val() === true) {
      void markConnected();
    }
  });

  const handleVisibility = () => {
    if (document.visibilityState === 'visible') {
      void markConnected();
    }
  };
  document.addEventListener('visibilitychange', handleVisibility);
  window.addEventListener('focus', handleVisibility);

  return () => {
    disposed = true;
    unsubInfo();
    document.removeEventListener('visibilitychange', handleVisibility);
    window.removeEventListener('focus', handleVisibility);
    void onDisconnect(connectedFieldRef).cancel().catch(() => {});
  };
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
    endedReason: null,
    leftByUid: null,
    currentRound: 0,
    rounds: {
      '0': firstRound,
    },
  };

  for (const uid of Object.keys(room.players || {})) {
    updates[`players/${uid}/score`] = 0;
    updates[`players/${uid}/connected`] = true;
    updates[`players/${uid}/lastSeen`] = now;
  }

  await update(ref(db, `rooms/${roomId}`), updates);
}

export async function leaveRoom(roomId: string, uid: string): Promise<void> {
  try {
    const roomRef = ref(db, `rooms/${roomId}`);
    const snap = await get(roomRef);
    if (!snap.exists()) return;
    const room = snap.val() as RoomState;

    if (room.status === 'playing') {
      await update(roomRef, {
        status: 'finished',
        endedReason: 'opponent_left',
        leftByUid: uid,
        [`players/${uid}/connected`]: false,
      });
    } else if (room.status === 'waiting') {
      if (room.hostUid === uid) {
        await update(roomRef, {
          status: 'finished',
          endedReason: 'opponent_left',
          leftByUid: uid,
          [`players/${uid}/connected`]: false,
        });
      } else {
        await update(roomRef, {
          guestUid: null,
          [`players/${uid}`]: null,
        });
      }
    } else {
      await update(roomRef, {
        [`players/${uid}/connected`]: false,
      });
    }
  } catch {
    // Ignore network errors while exiting
  }
}

export async function markOpponentDisconnected(
  roomId: string,
  disconnectedUid: string
): Promise<void> {
  try {
    const roomRef = ref(db, `rooms/${roomId}`);
    const snap = await get(roomRef);
    if (!snap.exists()) return;
    const room = snap.val() as RoomState;
    if (room.status !== 'playing') return;
    // Double-check live Firebase state in case the opponent just reconnected
    const targetPlayer = room.players?.[disconnectedUid];
    if (targetPlayer && targetPlayer.connected !== false) return;
    await update(roomRef, {
      status: 'finished',
      endedReason: 'opponent_left',
      leftByUid: disconnectedUid,
    });
  } catch {
    // Ignore
  }
}

/**
 * Records a player's tap in real time so the opponent sees hit/miss immediately.
 * - If WRONG: awards +1 point to the OPPONENT! If opponent reaches targetScore, ends the match!
 * - If CORRECT: atomically claims the round via Firebase RTDB transaction,
 *   awards +1 point to the tapper, and advances to next round (or finishes at targetScore).
 */
export async function submitRoundTap(params: {
  roomId: string;
  roundIndex: number;
  uid: string;
  opponentUid: string | null;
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
    opponentUid,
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
    // Wrong tap penalty: award +1 point to the opponent!
    if (opponentUid) {
      const oppScoreRef = ref(db, `rooms/${roomId}/players/${opponentUid}/score`);
      const oppTx = await runTransaction(oppScoreRef, (s: number | null) => (s ?? 0) + 1);
      const updatedOppScore = Number(oppTx.snapshot.val() ?? 1);
      if (updatedOppScore >= targetScore) {
        await update(ref(db, `rooms/${roomId}`), {
          status: 'finished',
          endedReason: 'score',
        });
      }
    }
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
        endedReason: 'score',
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
