import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  RotateCcw,
  Trophy,
  UserX,
  Volume2,
  VolumeX,
  Wifi,
  XCircle,
} from 'lucide-react';
import type {
  ClockSyncMetrics,
  GameItem,
  PlayerProfile,
  RoomState,
  RoundData,
} from '../types/game';
import { clockSync } from '../services/clockSync';
import { CircleArena } from './CircleArena';
import { RoyalCrown } from './RoyalCrown';
import {
  isSoundMuted,
  playCurtainRevealSound,
  playMatchSound,
  playMissSound,
  playVictorySound,
  setSoundMuted,
} from '../utils/sound';

interface GameViewProps {
  room: RoomState;
  profile: PlayerProfile;
  itemMap: Map<string, GameItem>;
  clockMetrics: ClockSyncMetrics;
  isSolo: boolean;
  onTapItem: (roundIndex: number, itemId: string, matchItemId: string) => void;
  onOpponentDisconnected?: (opponentUid: string) => void;
  onRematch: () => void;
  onLeave: () => void;
}

export const GameView: React.FC<GameViewProps> = ({
  room,
  profile,
  itemMap,
  clockMetrics,
  isSolo,
  onTapItem,
  onOpponentDisconnected,
  onRematch,
  onLeave,
}) => {
  const [curtainOpen, setCurtainOpen] = useState(false);
  const [wrongItemId, setWrongItemId] = useState<string | null>(null);
  const [muted, setMuted] = useState(isSoundMuted());
  const [oppFlash, setOppFlash] = useState<'hit' | 'miss' | null>(null);
  const [myMissFlash, setMyMissFlash] = useState(false);

  const lastRevealedRoundRef = useRef<number>(-1);
  const lastWonRoundRef = useRef<number>(-1);
  const lastOppAttemptSeqRef = useRef<number>(-1);
  const lastWrongTapAtRef = useRef<number>(0);
  const victoryPlayedRef = useRef<boolean>(false);

  const roundIndex = room.currentRound ?? 0;
  const currentRound: RoundData | undefined = room.rounds?.[String(roundIndex)];
  const targetScore = room.targetScore ?? 10;

  const me = room.players?.[profile.uid];
  const opponent = useMemo(() => {
    const all = Object.values(room.players || {});
    return all.find((p) => p.uid !== profile.uid) ?? null;
  }, [room.players, profile.uid]);

  const oppAttempt = opponent ? currentRound?.attempts?.[opponent.uid] : undefined;

  // Synchronized curtain open timer anchored to Firebase server clock!
  useEffect(() => {
    if (!currentRound) {
      setCurtainOpen(false);
      return;
    }

    setCurtainOpen(false);
    setWrongItemId(null);
    setOppFlash(null);
    setMyMissFlash(false);

    let rafId = 0;
    const checkReveal = () => {
      const syncedNow = clockSync.getSyncedNow();
      if (syncedNow >= currentRound.revealAt) {
        setCurtainOpen(true);
        if (lastRevealedRoundRef.current !== currentRound.roundIndex) {
          lastRevealedRoundRef.current = currentRound.roundIndex;
          playCurtainRevealSound();
        }
        return;
      }
      rafId = requestAnimationFrame(checkReveal);
    };

    rafId = requestAnimationFrame(checkReveal);
    return () => cancelAnimationFrame(rafId);
  }, [currentRound?.roundIndex, currentRound?.revealAt]);

  // Play match sound & opponent feedback when winnerUid arrives
  useEffect(() => {
    if (!currentRound?.winnerUid) return;
    if (lastWonRoundRef.current === currentRound.roundIndex) return;
    lastWonRoundRef.current = currentRound.roundIndex;

    const iWon = currentRound.winnerUid === profile.uid;
    playMatchSound(iWon);
    if (!iWon) {
      setOppFlash('hit');
    }
  }, [currentRound?.winnerUid, currentRound?.roundIndex, profile.uid]);

  // Real-time opponent wrong-tap feedback (opponent missed -> you get +1!)
  useEffect(() => {
    if (!oppAttempt) return;
    if (lastOppAttemptSeqRef.current === oppAttempt.seq) return;
    lastOppAttemptSeqRef.current = oppAttempt.seq;
    if (!oppAttempt.correct) {
      playMatchSound(true);
      setOppFlash('miss');
      const t = window.setTimeout(() => setOppFlash(null), 900);
      return () => clearTimeout(t);
    }
  }, [oppAttempt]);

  // Detect prolonged opponent disconnect during active match (e.g. force-closed app).
  // Allow a 15s grace window so brief mobile app-switches / swipes can reconnect seamlessly.
  // Explicit EXIT button clicks still end the room immediately via leaveRoom().
  const oppReconnecting =
    !isSolo && room.status === 'playing' && opponent?.connected === false;

  useEffect(() => {
    if (!oppReconnecting || !opponent || !onOpponentDisconnected) return;
    const timer = window.setTimeout(() => {
      onOpponentDisconnected(opponent.uid);
    }, 15000);
    return () => clearTimeout(timer);
  }, [oppReconnecting, opponent?.uid, onOpponentDisconnected]);

  // Victory sound when match finishes
  useEffect(() => {
    if (room.status === 'finished' && !victoryPlayedRef.current) {
      victoryPlayedRef.current = true;
      playVictorySound();
    } else if (room.status === 'playing') {
      victoryPlayedRef.current = false;
    }
  }, [room.status]);

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    setSoundMuted(next);
  };

  const handleSelectItem = (itemId: string) => {
    if (!currentRound || currentRound.winnerUid || !curtainOpen || room.status !== 'playing') {
      return;
    }
    if (itemId !== currentRound.matchItemId) {
      // Brief 420ms cooldown prevents accidental double-tap gifting +2 points
      const now = Date.now();
      if (now - lastWrongTapAtRef.current < 420) return;
      lastWrongTapAtRef.current = now;

      playMissSound();
      setWrongItemId(itemId);
      setMyMissFlash(true);
      window.setTimeout(() => setWrongItemId(null), 380);
      window.setTimeout(() => setMyMissFlash(false), 850);
    }
    onTapItem(currentRound.roundIndex, itemId, currentRound.matchItemId);
  };

  const matchedItemId = currentRound?.winnerUid ? currentRound.matchItemId : null;
  const winnerIsMe = currentRound?.winnerUid
    ? currentRound.winnerUid === profile.uid
    : null;

  const myScore = me?.score ?? 0;
  const oppScore = opponent?.score ?? 0;
  const pingDisplay = isSolo
    ? '練習'
    : clockMetrics.oneWayPingMs > 0
      ? `${clockMetrics.oneWayPingMs}ms`
      : '...';

  const isHost = room.hostUid === profile.uid;
  const opponentLeft = room.endedReason === 'opponent_left';

  const winnerNickname = useMemo(() => {
    if (opponentLeft) return null;
    if (isSolo) {
      return myScore >= targetScore ? (me?.nickname ?? profile.nickname) : null;
    }
    if (myScore > oppScore) return me?.nickname ?? profile.nickname;
    if (oppScore > myScore) return opponent?.nickname ?? '對手';
    return null;
  }, [
    opponentLeft,
    isSolo,
    myScore,
    oppScore,
    targetScore,
    me?.nickname,
    opponent?.nickname,
    profile.nickname,
  ]);

  return (
    <div className="game-shell-classic">
      {/* TOP HALF — Vibrant Sky Blue + Massive White Circle */}
      <section className="classic-half classic-half-top">
        {oppReconnecting && (
          <div className="floating-event-toast toast-top toast-warn">
            <Wifi size={14} /> 對手暫時切出畫面，等待重連...
          </div>
        )}
        {!oppReconnecting && oppFlash === 'hit' && (
          <div className="floating-event-toast toast-top toast-hit">
            <CheckCircle2 size={14} /> 對手選中！+1
          </div>
        )}
        {!oppReconnecting && oppFlash === 'miss' && (
          <div className="floating-event-toast toast-top toast-bonus">
            <CheckCircle2 size={14} /> 對手答錯！你 +1
          </div>
        )}

        <div className="circle-stage">
          <CircleArena
            placedItems={currentRound?.topItems ?? []}
            itemMap={itemMap}
            curtainOpen={curtainOpen}
            matchedItemId={matchedItemId}
            wrongItemId={null}
            opponentTappedItemId={oppAttempt && !oppAttempt.correct ? oppAttempt.itemId : null}
            winnerIsMe={winnerIsMe}
            interactive={false}
            roundNumber={roundIndex + 1}
            onSelectItem={handleSelectItem}
          />
        </div>
      </section>

      {/* CENTER DIVIDER LINE + SIDE FLOATING TABS (Score on left, EXIT on right — just like reference!) */}
      <div className="classic-divider">
        {/* Left floating score pill: Blue (opponent) · Red (me) */}
        <div className="side-tab side-tab-left" title={`搶 ${targetScore} 分`}>
          <span className="tab-score-opp">{oppScore}</span>
          <span className="tab-score-dot">·</span>
          <span className="tab-score-me">{myScore}</span>
        </div>

        {/* Tiny centered ping & target pill */}
        <div
          className="center-mini-chip"
          title={`Firebase 時鐘偏移 ${clockMetrics.serverOffsetMs}ms | 搶 ${targetScore} 分`}
        >
          <Wifi size={11} />
          <span>{pingDisplay}</span>
          <span className="mini-sep">·</span>
          <span>搶{targetScore}</span>
          <button
            type="button"
            className="mini-mute-btn"
            onClick={handleToggleMute}
            aria-label={muted ? '開啟音效' : '靜音'}
          >
            {muted ? <VolumeX size={12} /> : <Volume2 size={12} />}
          </button>
        </div>

        {/* Right floating EXIT tab */}
        <button
          type="button"
          className="side-tab side-tab-right"
          onClick={onLeave}
          aria-label="退出遊戲"
        >
          EXIT
        </button>
      </div>

      {/* BOTTOM HALF — Vibrant Coral Red + Massive White Circle + Bottom Safe-Guard */}
      <section className="classic-half classic-half-bottom">
        {myMissFlash && (
          <div className="floating-event-toast toast-bottom toast-miss">
            <XCircle size={14} /> 答錯！對手 +1
          </div>
        )}
        {winnerIsMe === true && (
          <div className="floating-event-toast toast-bottom toast-bonus">
            <CheckCircle2 size={14} /> 命中！你 +1
          </div>
        )}

        <div className="circle-stage">
          <CircleArena
            placedItems={currentRound?.bottomItems ?? []}
            itemMap={itemMap}
            curtainOpen={curtainOpen}
            matchedItemId={matchedItemId}
            wrongItemId={wrongItemId}
            opponentTappedItemId={null}
            winnerIsMe={winnerIsMe}
            interactive={true}
            roundNumber={roundIndex + 1}
            onSelectItem={handleSelectItem}
          />
        </div>

        {/* Dedicated non-interactive safe-guard spacer so mobile browser toolbar is NEVER accidentally tapped */}
        <div className="bottom-toolbar-guard" aria-hidden="true" />
      </section>

      {/* MATCH FINISHED OVERLAY */}
      {room.status === 'finished' && (
        <div className="result-overlay">
          <div className={`result-card ${winnerNickname ? 'result-card-king' : ''}`}>
            {winnerNickname ? (
              <div className="king-hero-halo">
                <RoyalCrown size="lg" className="crown-float" />
              </div>
            ) : (
              <div className={`result-trophy ${opponentLeft ? 'result-trophy-left' : ''}`}>
                {opponentLeft ? <UserX size={40} /> : <Trophy size={42} />}
              </div>
            )}

            {winnerNickname ? (
              <div className="king-title-group">
                <div className="king-winner-banner">
                  <RoyalCrown size="sm" className="king-inline-crown" />
                  <span>{winnerNickname}奶頭王！！</span>
                </div>
                <p className="king-subtitle">
                  {isSolo
                    ? `搶 ${targetScore} 分過關稱王！`
                    : myScore > oppScore
                      ? '你率先搶 10 分成功奪冠！'
                      : '對手先達 10 分！下次奪回王冠'}
                </p>
              </div>
            ) : (
              <h2>
                {opponentLeft
                  ? room.leftByUid === profile.uid
                    ? '你已退出本局遊戲'
                    : '對手已退出遊戲，本局結束！'
                  : isSolo
                    ? '失誤滿 10 分！再挑戰一次'
                    : '平手！旗鼓相當'}
              </h2>
            )}
            <div className="result-scores">
              <div className="result-score-box me">
                <span>{me?.nickname ?? profile.nickname}</span>
                <strong>{myScore}</strong>
              </div>
              <span className="result-vs">VS</span>
              <div className="result-score-box opp">
                <span>{opponent?.nickname ?? (isSolo ? '失誤分' : '對手')}</span>
                <strong>{oppScore}</strong>
              </div>
            </div>

            <div className="result-actions">
              {!opponentLeft && (isHost || isSolo) && (
                <button type="button" className="btn-primary btn-full" onClick={onRematch}>
                  <RotateCcw size={17} /> 再來一局（搶 {targetScore} 分）
                </button>
              )}
              {!opponentLeft && !isHost && !isSolo && (
                <p className="hint-text">等待房主開始下一局，或返回大廳</p>
              )}
              <button type="button" className="btn-secondary btn-full" onClick={onLeave}>
                返回大廳
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
