import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Gamepad2,
  KeyRound,
  Play,
  Sparkles,
  Swords,
  Users,
  Wifi,
  Zap,
} from 'lucide-react';
import { BUILT_IN_ITEMS } from './data/builtInItems';
import type {
  ClockSyncMetrics,
  CustomItemPayload,
  GameItem,
  PlayerProfile,
  RoomInvite,
  RoomState,
} from './types/game';
import { clockSync } from './services/clockSync';
import {
  clearIncomingInvite,
  loadLocalCustomItems,
  loadLocalProfile,
  saveLocalCustomItems,
  saveLocalProfile,
  sendRoomInvite,
  subscribeFriendOnlineMap,
  subscribeIncomingInvite,
  syncFriendPresence,
} from './services/profileStorage';
import {
  bindRoomPresence,
  createRoom,
  joinRoom,
  leaveRoom,
  markOpponentDisconnected,
  startMatch,
  submitRoundTap,
  subscribeRoom,
  WIN_SCORE,
} from './services/roomService';
import { generateRoundData, normalizeCode } from './utils/gameLogic';
import { CustomItemStudio } from './components/CustomItemStudio';
import { FriendsBackupModal } from './components/FriendsBackupModal';
import { GameView } from './components/GameView';
import { RoyalCrown } from './components/RoyalCrown';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function App() {
  const [profile, setProfile] = useState<PlayerProfile>(() => loadLocalProfile());
  const [customItems, setCustomItems] = useState<CustomItemPayload[]>(() =>
    loadLocalCustomItems()
  );
  const [clockMetrics, setClockMetrics] = useState<ClockSyncMetrics>(() =>
    clockSync.getMetrics()
  );
  const [friendOnlineMap, setFriendOnlineMap] = useState<
    Record<string, { online: boolean; nickname?: string }>
  >({});
  const [incomingInvite, setIncomingInvite] = useState<RoomInvite | null>(null);

  const [gameMode, setGameMode] = useState<'standard' | 'custom'>('standard');
  const [roomIdInput, setRoomIdInput] = useState('');
  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  const [room, setRoom] = useState<RoomState | null>(null);
  const [soloRoom, setSoloRoom] = useState<RoomState | null>(null);
  const [lobbyError, setLobbyError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copiedRoom, setCopiedRoom] = useState(false);

  const [showWelcomeCard, setShowWelcomeCard] = useState(true);
  const [showStudio, setShowStudio] = useState(false);
  const [friendsModalTab, setFriendsModalTab] = useState<'friends' | 'backup' | null>(
    null
  );
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(
    null
  );
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(profile.nickname);

  // Start Firebase clock sync & presence on mount
  useEffect(() => {
    clockSync.start();
    const unsubClock = clockSync.subscribe(setClockMetrics);
    void syncFriendPresence(profile);

    const handleInstallPrompt = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handleInstallPrompt);

    return () => {
      unsubClock();
      window.removeEventListener('beforeinstallprompt', handleInstallPrompt);
    };
  }, []);

  // Re-sync presence whenever friendCode or nickname changes
  useEffect(() => {
    void syncFriendPresence(profile);
  }, [profile.friendCode, profile.nickname]);

  // Subscribe to friend online map & incoming invites
  useEffect(() => {
    const unsubFriends = subscribeFriendOnlineMap(profile.friends, setFriendOnlineMap);
    const unsubInvite = subscribeIncomingInvite(profile.friendCode, setIncomingInvite);
    return () => {
      unsubFriends();
      unsubInvite();
    };
  }, [profile.friends, profile.friendCode]);

  // Subscribe to active online room
  useEffect(() => {
    if (!activeRoomId) {
      setRoom(null);
      return;
    }
    return subscribeRoom(activeRoomId, (nextRoom) => {
      setRoom(nextRoom);
    });
  }, [activeRoomId]);

  // Keep player presence synced on reconnect / returning from mobile background.
  // Do NOT call leaveRoom on pagehide — swiping out to another app on iOS/Android
  // fires pagehide and would falsely kick the player out of the room!
  useEffect(() => {
    if (!activeRoomId) return;
    return bindRoomPresence(activeRoomId, profile.uid);
  }, [activeRoomId, profile.uid]);

  // Combine 30 built-in items + room/local custom items into active lookup map
  const activePoolAndMap = useMemo(() => {
    const roomCustomList: CustomItemPayload[] = room?.customItems
      ? Object.values(room.customItems)
      : soloRoom?.customItems
        ? Object.values(soloRoom.customItems)
        : gameMode === 'custom'
          ? customItems
          : [];

    const customGameItems: GameItem[] = roomCustomList.map((ci) => ({
      id: ci.id,
      name: ci.name,
      category: 'custom',
      imageDataUrl: ci.imageDataUrl,
      isCustom: true,
    }));

    const pool = [...BUILT_IN_ITEMS, ...customGameItems];
    const map = new Map<string, GameItem>();
    for (const item of pool) {
      map.set(item.id, item);
    }
    const priorityIds = customGameItems.map((i) => i.id);
    return { pool, map, priorityIds };
  }, [room?.customItems, soloRoom?.customItems, customItems, gameMode]);

  const handleUpdateProfile = (next: PlayerProfile) => {
    setProfile(next);
    saveLocalProfile(next);
  };

  const handleAddCustomItem = (item: CustomItemPayload) => {
    const next = [item, ...customItems];
    setCustomItems(next);
    saveLocalCustomItems(next);
    setGameMode('custom');
  };

  const handleDeleteCustomItem = (id: string) => {
    const next = customItems.filter((c) => c.id !== id);
    setCustomItems(next);
    saveLocalCustomItems(next);
  };

  const handleRestoreData = (
    restoredProfile: PlayerProfile,
    restoredCustomItems: CustomItemPayload[]
  ) => {
    setProfile(restoredProfile);
    setNameDraft(restoredProfile.nickname);
    setCustomItems(restoredCustomItems);
  };

  const handleSaveNickname = () => {
    const clean = nameDraft.trim().slice(0, 12) || profile.nickname;
    handleUpdateProfile({ ...profile, nickname: clean });
    setEditingName(false);
  };

  const handleCreateRoom = async () => {
    setBusy(true);
    setLobbyError(null);
    try {
      const id = await createRoom(profile, gameMode, customItems);
      setActiveRoomId(id);
    } catch (err) {
      setLobbyError(err instanceof Error ? err.message : '建立房間失敗');
    } finally {
      setBusy(false);
    }
  };

  const handleJoinRoom = async (codeOverride?: string) => {
    const target = normalizeCode(codeOverride ?? roomIdInput);
    if (target.length !== 6) {
      setLobbyError('請輸入 6 碼房間代碼');
      return;
    }
    setBusy(true);
    setLobbyError(null);
    try {
      await joinRoom(target, profile);
      setActiveRoomId(target);
      setRoomIdInput('');
    } catch (err) {
      setLobbyError(err instanceof Error ? err.message : '加入房間失敗');
    } finally {
      setBusy(false);
    }
  };

  const handleStartOnlineMatch = async () => {
    if (!activeRoomId) return;
    setBusy(true);
    try {
      await startMatch(activeRoomId, activePoolAndMap.pool, activePoolAndMap.priorityIds);
    } finally {
      setBusy(false);
    }
  };

  const handleLeaveOnlineRoom = async () => {
    const leavingId = activeRoomId;
    setActiveRoomId(null);
    setRoom(null);
    if (leavingId) {
      await leaveRoom(leavingId, profile.uid);
    }
  };

  const handleOnlineTap = (roundIndex: number, itemId: string, matchItemId: string) => {
    if (!activeRoomId || !room) return;
    const opp = Object.values(room.players || {}).find((p) => p.uid !== profile.uid);
    void submitRoundTap({
      roomId: activeRoomId,
      roundIndex,
      uid: profile.uid,
      opponentUid: opp?.uid ?? null,
      itemId,
      matchItemId,
      pool: activePoolAndMap.pool,
      priorityItemIds: activePoolAndMap.priorityIds,
      targetScore: room.targetScore ?? WIN_SCORE,
    });
  };

  // Solo practice mode (10 rounds, exact same UI, curtain animation & custom stickers)
  const startSoloPractice = () => {
    const customMap: Record<string, CustomItemPayload> = {};
    if (gameMode === 'custom') {
      for (const ci of customItems) customMap[ci.id] = ci;
    }
    const pool = [
      ...BUILT_IN_ITEMS,
      ...(gameMode === 'custom'
        ? customItems.map((ci) => ({
            id: ci.id,
            name: ci.name,
            category: 'custom' as const,
            imageDataUrl: ci.imageDataUrl,
            isCustom: true,
          }))
        : []),
    ];
    const priorityIds = gameMode === 'custom' ? customItems.map((c) => c.id) : [];
    const now = clockSync.getSyncedNow();
    const firstRound = generateRoundData(pool, 0, now + 680, priorityIds);

    setSoloRoom({
      roomId: 'SOLO',
      hostUid: profile.uid,
      guestUid: 'BOT_PENALTY',
      status: 'playing',
      mode: gameMode,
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
        BOT_PENALTY: {
          uid: 'BOT_PENALTY',
          nickname: '失誤分',
          friendCode: 'BOT000',
          score: 0,
          ready: true,
          connected: true,
          lastSeen: now,
        },
      },
      customItems: gameMode === 'custom' ? customMap : undefined,
      rounds: { '0': firstRound },
    });
  };

  const handleSoloTap = (roundIndex: number, itemId: string, matchItemId: string) => {
    if (!soloRoom) return;
    const target = soloRoom.targetScore ?? WIN_SCORE;

    // Wrong tap in solo practice awards +1 to opponent/penalty score!
    if (itemId !== matchItemId) {
      setSoloRoom((prev) => {
        if (!prev || prev.status !== 'playing') return prev;
        const bot = prev.players['BOT_PENALTY'];
        const nextBotScore = (bot?.score ?? 0) + 1;
        return {
          ...prev,
          status: nextBotScore >= target ? 'finished' : prev.status,
          players: {
            ...prev.players,
            BOT_PENALTY: {
              ...bot,
              score: nextBotScore,
            },
          },
        };
      });
      return;
    }

    const now = clockSync.getSyncedNow();

    setSoloRoom((prev) => {
      if (!prev) return prev;
      const cur = prev.rounds?.[String(roundIndex)];
      if (!cur || cur.winnerUid) return prev;
      return {
        ...prev,
        players: {
          ...prev.players,
          [profile.uid]: {
            ...prev.players[profile.uid],
            score: prev.players[profile.uid].score + 1,
          },
        },
        rounds: {
          ...prev.rounds,
          [String(roundIndex)]: {
            ...cur,
            winnerUid: profile.uid,
            wonAt: now,
            winningItemId: itemId,
          },
        },
      };
    });

    const nextScore = (soloRoom.players[profile.uid]?.score ?? 0) + 1;
    const nextIdx = roundIndex + 1;
    if (nextScore >= (soloRoom.targetScore ?? WIN_SCORE)) {
      window.setTimeout(() => {
        setSoloRoom((prev) => (prev ? { ...prev, status: 'finished' } : prev));
      }, 620);
    } else {
      window.setTimeout(() => {
        const syncedNow = clockSync.getSyncedNow();
        const nextRound = generateRoundData(
          activePoolAndMap.pool,
          nextIdx,
          syncedNow + 650,
          activePoolAndMap.priorityIds
        );
        setSoloRoom((prev) =>
          prev
            ? {
                ...prev,
                currentRound: nextIdx,
                rounds: {
                  ...prev.rounds,
                  [String(nextIdx)]: nextRound,
                },
              }
            : prev
        );
      }, 500);
    }
  };

  const handleInviteFriend = async (friendCode: string) => {
    let targetRoomId = activeRoomId;
    if (!targetRoomId || room?.status === 'finished') {
      targetRoomId = await createRoom(profile, gameMode, customItems);
      setActiveRoomId(targetRoomId);
    }
    await sendRoomInvite(friendCode, {
      roomId: targetRoomId,
      fromNickname: profile.nickname,
      fromFriendCode: profile.friendCode,
      mode: gameMode,
      createdAt: Date.now(),
    });
  };

  const handleAcceptInvite = async () => {
    if (!incomingInvite) return;
    const targetRoom = incomingInvite.roomId;
    const oldRoomId = activeRoomId;
    await clearIncomingInvite(profile.friendCode);
    setIncomingInvite(null);
    setFriendsModalTab(null);
    setShowStudio(false);
    if (oldRoomId && oldRoomId !== targetRoom) {
      await leaveRoom(oldRoomId, profile.uid);
    }
    await handleJoinRoom(targetRoom);
  };

  const renderGlobalInviteToast = () =>
    incomingInvite ? (
      <div className="global-invite-overlay">
        <div className="invite-banner">
          <div>
            <strong>{incomingInvite.fromNickname}</strong> 邀請你加入對戰房{' '}
            <code>{incomingInvite.roomId}</code>
          </div>
          <div className="invite-banner-actions">
            <button type="button" className="btn-primary btn-sm" onClick={handleAcceptInvite}>
              立即加入
            </button>
            <button
              type="button"
              className="btn-ghost btn-sm"
              onClick={() => {
                void clearIncomingInvite(profile.friendCode);
                setIncomingInvite(null);
              }}
            >
              略過
            </button>
          </div>
        </div>
      </div>
    ) : null;

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  // === ACTIVE GAME VIEW (Online or Solo) ===
  if (soloRoom) {
    return (
      <GameView
        room={soloRoom}
        profile={profile}
        itemMap={activePoolAndMap.map}
        clockMetrics={clockMetrics}
        isSolo={true}
        onTapItem={handleSoloTap}
        onRematch={startSoloPractice}
        onLeave={() => setSoloRoom(null)}
      />
    );
  }

  if (room && (room.status === 'playing' || room.status === 'finished')) {
    return (
      <GameView
        room={room}
        profile={profile}
        itemMap={activePoolAndMap.map}
        clockMetrics={clockMetrics}
        isSolo={false}
        onTapItem={handleOnlineTap}
        onOpponentDisconnected={(oppUid) => {
          if (activeRoomId) {
            void markOpponentDisconnected(activeRoomId, oppUid);
          }
        }}
        onRematch={handleStartOnlineMatch}
        onLeave={() => {
          void handleLeaveOnlineRoom();
        }}
      />
    );
  }

  // === WAITING ROOM VIEW ===
  if (room && room.status === 'waiting') {
    const players = Object.values(room.players || {});
    const isHost = room.hostUid === profile.uid;
    const readyToStart = players.length >= 2;

    return (
      <div className="lobby-shell">
        {renderGlobalInviteToast()}
        <div className="lobby-card waiting-card">
          <div className="waiting-header">
            <span className="mode-pill">
              {room.mode === 'custom' ? '✨ 自訂貼圖模式' : '⚡ 標準 30 物件模式'}
            </span>
            <span className="sync-pill">
              <Wifi size={13} />{' '}
              {clockMetrics.oneWayPingMs > 0 ? `${clockMetrics.oneWayPingMs}ms 同步` : '校正中...'}
            </span>
          </div>

          <h1 className="waiting-title">對戰房間已建立</h1>
          <p className="hint-text">把這組 6 碼房號傳給好友，或直接從好友列表邀請！</p>

          <div className="room-code-hero">
            <strong>{room.roomId}</strong>
            <button
              type="button"
              className="btn-chip"
              onClick={async () => {
                await navigator.clipboard.writeText(room.roomId);
                setCopiedRoom(true);
                window.setTimeout(() => setCopiedRoom(false), 1600);
              }}
            >
              {copiedRoom ? <Check size={15} /> : <Copy size={15} />}
              {copiedRoom ? '已複製' : '複製房號'}
            </button>
          </div>

          <div className="waiting-players">
            {players.map((p) => (
              <div key={p.uid} className="waiting-player-row">
                <span className="online-dot is-online" />
                <strong>{p.nickname}</strong>
                <span className="friend-sub">#{p.friendCode}</span>
                {p.uid === room.hostUid && <span className="host-tag">房主</span>}
              </div>
            ))}
            {players.length < 2 && (
              <div className="waiting-player-row waiting-empty">
                <span className="pulse-dot" />
                <span>等待對手加入房間...</span>
              </div>
            )}
          </div>

          <div className="stack-sm">
            {isHost ? (
              <button
                type="button"
                className="btn-primary btn-full btn-lg"
                disabled={!readyToStart || busy}
                onClick={handleStartOnlineMatch}
              >
                <Play size={18} />{' '}
                {readyToStart ? '開始搶 10 極速對決！' : '等待第 2 位玩家加入'}
              </button>
            ) : (
              <div className="waiting-guest-note">已就緒！等待房主點擊開始...</div>
            )}

            <button
              type="button"
              className="btn-secondary btn-full"
              onClick={() => setFriendsModalTab('friends')}
            >
              <Users size={16} /> 邀請線上好友
            </button>

            <button
              type="button"
              className="btn-ghost btn-full"
              onClick={() => {
                void handleLeaveOnlineRoom();
              }}
            >
              離開房間
            </button>
          </div>
        </div>

        {friendsModalTab && (
          <FriendsBackupModal
            profile={profile}
            customItems={customItems}
            friendOnlineMap={friendOnlineMap}
            initialTab={friendsModalTab}
            onUpdateProfile={handleUpdateProfile}
            onRestoreData={handleRestoreData}
            onInviteFriend={handleInviteFriend}
            onClose={() => setFriendsModalTab(null)}
          />
        )}
      </div>
    );
  }

  // === MAIN LOBBY ===
  return (
    <div className="lobby-shell">
      {showWelcomeCard && (
        <div className="welcome-overlay" role="dialog" aria-modal="true" aria-labelledby="welcome-card-title">
          <div className="welcome-card">
            <div className="welcome-crown-wrap">
              <RoyalCrown size="lg" className="crown-float" />
            </div>
            <h1 id="welcome-card-title" className="welcome-title">
              誰是奶頭王
            </h1>
            <p className="welcome-sub">雙人即時極速對決 · 搶 10 分爭奪王冠！</p>
            <button
              type="button"
              className="btn-primary btn-full btn-lg welcome-enter-btn"
              onClick={() => setShowWelcomeCard(false)}
            >
              <Play size={18} /> 進入遊戲
            </button>
          </div>
        </div>
      )}

      {renderGlobalInviteToast()}

      <div className="lobby-card">
        <header className="lobby-header">
          <div className="brand-row">
            <div className="brand-icon">
              <Zap size={22} />
            </div>
            <div>
              <h1 className="brand-title">Find Match Arena</h1>
              <p className="brand-sub">遠端即時同步 · 搶 10 分制 · 19 選 1 相同物件</p>
            </div>
          </div>

          <div
            className={`sync-pill ${
              clockMetrics.connected && clockMetrics.oneWayPingMs <= 25 ? 'sync-ultra' : ''
            }`}
            title={`Firebase 時鐘偏移 ${clockMetrics.serverOffsetMs}ms`}
          >
            <Wifi size={13} />
            <span>
              {clockMetrics.connected
                ? clockMetrics.oneWayPingMs > 0
                  ? `${clockMetrics.oneWayPingMs}ms`
                  : '同步中'
                : '連線中'}
            </span>
          </div>
        </header>

        {/* Player Profile & 6-char Friend Code Strip */}
        <div className="profile-strip">
          <div className="profile-left">
            {editingName ? (
              <div className="name-edit-row">
                <input
                  type="text"
                  className="text-input text-input-sm"
                  maxLength={12}
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSaveNickname()}
                  autoFocus
                />
                <button type="button" className="btn-chip" onClick={handleSaveNickname}>
                  儲存
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="name-display-btn"
                onClick={() => {
                  setNameDraft(profile.nickname);
                  setEditingName(true);
                }}
              >
                <strong>{profile.nickname}</strong>
                <span className="edit-hint">改名</span>
              </button>
            )}
            <span className="friend-code-tag">好友碼：{profile.friendCode}</span>
          </div>

          <div className="profile-actions">
            <button
              type="button"
              className="btn-chip"
              onClick={() => setFriendsModalTab('friends')}
            >
              <Users size={14} /> 好友
            </button>
            <button
              type="button"
              className="btn-chip"
              onClick={() => setFriendsModalTab('backup')}
            >
              <KeyRound size={14} /> 備份
            </button>
          </div>
        </div>

        {/* Mode Selector: Standard (30 built-in) vs Custom (built-in 30 + custom cutout stickers) */}
        <div className="mode-selector">
          <button
            type="button"
            className={`mode-btn ${gameMode === 'standard' ? 'active' : ''}`}
            onClick={() => setGameMode('standard')}
          >
            <strong>標準模式</strong>
            <span>內建 30 種物件</span>
          </button>
          <button
            type="button"
            className={`mode-btn ${gameMode === 'custom' ? 'active' : ''}`}
            onClick={() => setGameMode('custom')}
          >
            <strong>+ 加入自訂貼圖</strong>
            <span>內建 30 + 自訂 {customItems.length} 種</span>
          </button>
        </div>

        {/* Main Actions */}
        <div className="stack-sm">
          <button
            type="button"
            className="btn-primary btn-full btn-lg"
            disabled={busy}
            onClick={handleCreateRoom}
          >
            <Swords size={19} /> 建立雙人連線房間
          </button>

          <form
            className="inline-form"
            onSubmit={(e) => {
              e.preventDefault();
              void handleJoinRoom();
            }}
          >
            <input
              type="text"
              className="text-input code-input"
              maxLength={6}
              value={roomIdInput}
              onChange={(e) => setRoomIdInput(normalizeCode(e.target.value))}
              placeholder="輸入 6 碼房號加入對戰"
            />
            <button type="submit" className="btn-secondary" disabled={busy}>
              加入
            </button>
          </form>

          {lobbyError && <p className="error-text">{lobbyError}</p>}

          <div className="secondary-grid">
            <button
              type="button"
              className="btn-tile"
              onClick={() => setShowStudio(true)}
            >
              <Sparkles size={18} className="text-amber" />
              <div>
                <strong>自訂去背貼圖</strong>
                <span>圖鑑 ({30 + customItems.length})</span>
              </div>
            </button>

            <button type="button" className="btn-tile" onClick={startSoloPractice}>
              <Gamepad2 size={18} className="text-cyan" />
              <div>
                <strong>單人極速練習</strong>
                <span>搶 10 分馬上試玩</span>
              </div>
            </button>
          </div>

          {installPrompt && (
            <button
              type="button"
              className="btn-install btn-full"
              onClick={handleInstallPwa}
            >
              <Download size={16} /> 安裝 PWA 到主畫面（全螢幕防誤觸）
            </button>
          )}
        </div>
      </div>

      {showStudio && (
        <CustomItemStudio
          customItems={customItems}
          onAddCustomItem={handleAddCustomItem}
          onDeleteCustomItem={handleDeleteCustomItem}
          onClose={() => setShowStudio(false)}
        />
      )}

      {friendsModalTab && (
        <FriendsBackupModal
          profile={profile}
          customItems={customItems}
          friendOnlineMap={friendOnlineMap}
          initialTab={friendsModalTab}
          onUpdateProfile={handleUpdateProfile}
          onRestoreData={handleRestoreData}
          onInviteFriend={handleInviteFriend}
          onClose={() => setFriendsModalTab(null)}
        />
      )}
    </div>
  );
}

export default App;
