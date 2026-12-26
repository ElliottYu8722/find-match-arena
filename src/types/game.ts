export type ItemCategory =
  | 'furniture'
  | 'animal'
  | 'planet'
  | 'bacteria'
  | 'vehicle'
  | 'everyday'
  | 'custom';

export interface GameItem {
  id: string;
  name: string;
  category: ItemCategory;
  svg?: string;
  imageDataUrl?: string;
  isCustom?: boolean;
  enabled?: boolean;
}

export interface CustomItemPayload {
  id: string;
  name: string;
  imageDataUrl: string;
  createdAt: number;
}

export interface PlacedItem {
  itemId: string;
  /** Normalized x in [-1, 1] relative to circle center */
  x: number;
  /** Normalized y in [-1, 1] relative to circle center */
  y: number;
  /** Relative diameter as fraction of circle diameter (e.g. 0.21) */
  size: number;
  /** Rotation angle in degrees */
  rotation: number;
}

export interface PlayerAttempt {
  itemId: string;
  correct: boolean;
  at: number;
  seq: number;
}

export interface RoundData {
  roundIndex: number;
  matchItemId: string;
  topItems: PlacedItem[];
  bottomItems: PlacedItem[];
  /** Server timestamp (ms) when curtain opens to reveal icons */
  revealAt: number;
  winnerUid?: string | null;
  wonAt?: number | null;
  winningItemId?: string | null;
  attempts?: Record<string, PlayerAttempt>;
}

export interface RoomPlayer {
  uid: string;
  nickname: string;
  friendCode: string;
  score: number;
  ready: boolean;
  connected: boolean;
  lastSeen: number;
}

export interface RoomState {
  roomId: string;
  hostUid: string;
  guestUid?: string | null;
  status: 'waiting' | 'playing' | 'finished';
  endedReason?: 'score' | 'opponent_left' | null;
  leftByUid?: string | null;
  mode: 'standard' | 'custom';
  /** First player to reach targetScore wins (搶 10 分) */
  targetScore: number;
  currentRound: number;
  createdAt: number;
  players: Record<string, RoomPlayer>;
  customItems?: Record<string, CustomItemPayload>;
  rounds?: Record<string, RoundData>;
}

export interface FriendEntry {
  friendCode: string;
  nickname: string;
  addedAt: number;
}

export interface PlayerStats {
  played: number;
  wins: number;
  bestReactionMs: number | null;
}

export interface PlayerProfile {
  uid: string;
  nickname: string;
  friendCode: string; // 6-char uppercase alphanumeric
  backupCode: string; // 8-char uppercase alphanumeric
  friends: FriendEntry[];
  stats: PlayerStats;
}

export interface RoomInvite {
  roomId: string;
  fromNickname: string;
  fromFriendCode: string;
  mode: 'standard' | 'custom';
  createdAt: number;
}

export interface ClockSyncMetrics {
  serverOffsetMs: number;
  rttMs: number;
  oneWayPingMs: number;
  jitterMs: number;
  samples: number;
  connected: boolean;
}
