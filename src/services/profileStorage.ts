import { get, onDisconnect, onValue, ref, remove, serverTimestamp, set, update } from 'firebase/database';
import { db } from './firebase';
import type { CustomItemPayload, FriendEntry, PlayerProfile, RoomInvite } from '../types/game';
import { generateBackupCode, generateFriendCode, normalizeCode } from '../utils/gameLogic';

const PROFILE_KEY = 'find_match_profile_v1';
const CUSTOM_ITEMS_KEY = 'find_match_custom_items_v1';

export function loadLocalProfile(): PlayerProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
      if (parsed.uid && parsed.friendCode && parsed.backupCode) {
        return {
          uid: parsed.uid,
          nickname: parsed.nickname || '玩家',
          friendCode: normalizeCode(parsed.friendCode).slice(0, 6),
          backupCode: normalizeCode(parsed.backupCode).slice(0, 8),
          friends: Array.isArray(parsed.friends) ? parsed.friends : [],
          stats: parsed.stats || { played: 0, wins: 0, bestReactionMs: null },
        };
      }
    }
  } catch {
    // Fallback to fresh profile
  }

  const fresh: PlayerProfile = {
    uid: `u_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
    nickname: `玩家${Math.floor(100 + Math.random() * 900)}`,
    friendCode: generateFriendCode(),
    backupCode: generateBackupCode(),
    friends: [],
    stats: { played: 0, wins: 0, bestReactionMs: null },
  };
  saveLocalProfile(fresh);
  return fresh;
}

export function saveLocalProfile(profile: PlayerProfile): void {
  localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
}

export function loadLocalCustomItems(): CustomItemPayload[] {
  try {
    const raw = localStorage.getItem(CUSTOM_ITEMS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CustomItemPayload[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalCustomItems(items: CustomItemPayload[]): void {
  localStorage.setItem(CUSTOM_ITEMS_KEY, JSON.stringify(items));
}

/**
 * Publishes player's public friend card under `friendProfiles/{6-char code}`
 * and marks online/offline presence automatically via onDisconnect.
 */
export async function syncFriendPresence(profile: PlayerProfile): Promise<void> {
  const friendRef = ref(db, `friendProfiles/${profile.friendCode}`);
  await set(friendRef, {
    friendCode: profile.friendCode,
    nickname: profile.nickname,
    uid: profile.uid,
    online: true,
    lastSeen: serverTimestamp(),
  });
  try {
    await onDisconnect(friendRef).update({
      online: false,
      lastSeen: serverTimestamp(),
    });
  } catch {
    // Safe to ignore in offline mode
  }
}

export async function lookupFriendByCode(codeRaw: string): Promise<{
  friendCode: string;
  nickname: string;
  online: boolean;
} | null> {
  const code = normalizeCode(codeRaw);
  if (code.length !== 6) return null;

  // Guard RTDB get() with a 2.5s timeout so slow/reconnecting sockets never block adding friends
  const timeoutPromise = new Promise<null>((resolve) =>
    window.setTimeout(() => resolve(null), 2500)
  );

  try {
    const snap = await Promise.race([
      get(ref(db, `friendProfiles/${code}`)),
      timeoutPromise,
    ]);
    if (!snap || !snap.exists()) return null;
    const val = snap.val();
    return {
      friendCode: code,
      nickname: val.nickname || `玩家 ${code}`,
      online: Boolean(val.online),
    };
  } catch {
    return null;
  }
}

export function subscribeFriendOnlineMap(
  friends: FriendEntry[],
  cb: (statusMap: Record<string, { online: boolean; nickname?: string }>) => void
): () => void {
  const statusMap: Record<string, { online: boolean; nickname?: string }> = {};
  const unsubs: Array<() => void> = [];

  for (const f of friends) {
    const fRef = ref(db, `friendProfiles/${f.friendCode}`);
    const unsub = onValue(fRef, (snap) => {
      if (snap.exists()) {
        const val = snap.val();
        statusMap[f.friendCode] = {
          online: Boolean(val.online),
          nickname: val.nickname,
        };
      } else {
        statusMap[f.friendCode] = { online: false };
      }
      cb({ ...statusMap });
    });
    unsubs.push(unsub);
  }

  return () => {
    unsubs.forEach((u) => u());
  };
}

export async function sendRoomInvite(
  targetFriendCode: string,
  invite: RoomInvite
): Promise<void> {
  const clean = normalizeCode(targetFriendCode);
  if (clean.length !== 6) {
    throw new Error('無效的好友碼');
  }
  await set(ref(db, `invites/${clean}`), {
    ...invite,
    createdAt: Date.now(),
  });
}

export function subscribeIncomingInvite(
  myFriendCode: string,
  cb: (invite: RoomInvite | null) => void
): () => void {
  const inviteRef = ref(db, `invites/${myFriendCode}`);
  return onValue(inviteRef, (snap) => {
    if (!snap.exists()) {
      cb(null);
      return;
    }
    const val = snap.val() as RoomInvite;
    if (!val?.roomId) {
      cb(null);
      return;
    }
    // Generous 30-min window to tolerate minor device clock differences
    if (typeof val.createdAt === 'number' && Math.abs(Date.now() - val.createdAt) > 30 * 60 * 1000) {
      cb(null);
      return;
    }
    cb(val);
  });
}

export async function clearIncomingInvite(myFriendCode: string): Promise<void> {
  await remove(ref(db, `invites/${myFriendCode}`));
}

/**
 * Cloud Backup using 8-character Backup Code.
 * Saves profile, 6-char friend code, friend list, stats, and all custom cutout items.
 */
export async function saveBackupToCloud(
  profile: PlayerProfile,
  customItems: CustomItemPayload[]
): Promise<void> {
  const code = normalizeCode(profile.backupCode);
  if (code.length !== 8) {
    throw new Error('備份碼必須為 8 碼');
  }
  await set(ref(db, `backups/${code}`), {
    profile,
    customItems,
    updatedAt: serverTimestamp(),
  });
}

export async function restoreFromBackupCode(codeRaw: string): Promise<{
  profile: PlayerProfile;
  customItems: CustomItemPayload[];
} | null> {
  const code = normalizeCode(codeRaw);
  if (code.length !== 8) {
    throw new Error('請輸入正確的 8 碼備份碼');
  }
  const snap = await get(ref(db, `backups/${code}`));
  if (!snap.exists()) return null;
  const val = snap.val();
  if (!val?.profile) return null;

  const restoredProfile: PlayerProfile = {
    uid: val.profile.uid,
    nickname: val.profile.nickname || '玩家',
    friendCode: normalizeCode(val.profile.friendCode).slice(0, 6),
    backupCode: code,
    friends: Array.isArray(val.profile.friends) ? val.profile.friends : [],
    stats: val.profile.stats || { played: 0, wins: 0, bestReactionMs: null },
  };
  const restoredCustomItems: CustomItemPayload[] = Array.isArray(val.customItems)
    ? val.customItems
    : val.customItems
      ? Object.values(val.customItems)
      : [];

  saveLocalProfile(restoredProfile);
  saveLocalCustomItems(restoredCustomItems);
  await update(ref(db, `friendProfiles/${restoredProfile.friendCode}`), {
    nickname: restoredProfile.nickname,
    uid: restoredProfile.uid,
    online: true,
    lastSeen: serverTimestamp(),
  });

  return { profile: restoredProfile, customItems: restoredCustomItems };
}
