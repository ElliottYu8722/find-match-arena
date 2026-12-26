import React, { useState } from 'react';
import {
  Check,
  CloudDownload,
  CloudUpload,
  Copy,
  KeyRound,
  Send,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { CustomItemPayload, PlayerProfile } from '../types/game';
import { formatBackupCode, normalizeCode } from '../utils/gameLogic';
import {
  lookupFriendByCode,
  restoreFromBackupCode,
  saveBackupToCloud,
} from '../services/profileStorage';

interface FriendsBackupModalProps {
  profile: PlayerProfile;
  customItems: CustomItemPayload[];
  friendOnlineMap: Record<string, { online: boolean; nickname?: string }>;
  initialTab?: 'friends' | 'backup';
  onUpdateProfile: (profile: PlayerProfile) => void;
  onRestoreData: (profile: PlayerProfile, customItems: CustomItemPayload[]) => void;
  onInviteFriend?: (friendCode: string) => Promise<void> | void;
  onClose: () => void;
}

export const FriendsBackupModal: React.FC<FriendsBackupModalProps> = ({
  profile,
  customItems,
  friendOnlineMap,
  initialTab = 'friends',
  onUpdateProfile,
  onRestoreData,
  onInviteFriend,
  onClose,
}) => {
  const [tab, setTab] = useState<'friends' | 'backup'>(initialTab);
  const [friendCodeInput, setFriendCodeInput] = useState('');
  const [backupInput, setBackupInput] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [busy, setBusy] = useState(false);
  const [invitingCode, setInvitingCode] = useState<string | null>(null);

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      setStatusMsg({ type: 'err', text: '複製失敗，請手動選取複製' });
    }
  };

  const handleAddFriend = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = normalizeCode(friendCodeInput);
    if (code.length !== 6) {
      setStatusMsg({ type: 'err', text: '好友碼必須為 6 碼英數字' });
      return;
    }
    if (code === profile.friendCode) {
      setStatusMsg({ type: 'err', text: '不能加入自己的好友碼喔' });
      return;
    }
    if (profile.friends.some((f) => f.friendCode === code)) {
      setStatusMsg({ type: 'err', text: '這位好友已經在清單中了' });
      return;
    }

    setBusy(true);
    setStatusMsg(null);
    try {
      const found = await lookupFriendByCode(code);
      const nickname = found?.nickname || `好友 ${code}`;
      const next: PlayerProfile = {
        ...profile,
        friends: [
          { friendCode: code, nickname, addedAt: Date.now() },
          ...profile.friends,
        ],
      };
      onUpdateProfile(next);
      setFriendCodeInput('');
      setStatusMsg({
        type: 'ok',
        text: found
          ? `已成功加入好友「${nickname}」！`
          : `已加入好友碼 ${code}（對方上線後會自動顯示暱稱）`,
      });
    } catch {
      // Even if lookup throws unexpectedly, still add the friend locally
      const next: PlayerProfile = {
        ...profile,
        friends: [
          { friendCode: code, nickname: `好友 ${code}`, addedAt: Date.now() },
          ...profile.friends,
        ],
      };
      onUpdateProfile(next);
      setFriendCodeInput('');
      setStatusMsg({
        type: 'ok',
        text: `已加入好友碼 ${code}！`,
      });
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveFriend = (code: string) => {
    onUpdateProfile({
      ...profile,
      friends: profile.friends.filter((f) => f.friendCode !== code),
    });
  };

  const handleBackupNow = async () => {
    setBusy(true);
    setStatusMsg(null);
    try {
      await saveBackupToCloud(profile, customItems);
      setStatusMsg({
        type: 'ok',
        text: `已成功備份至雲端！（含 ${profile.friends.length} 位好友與 ${customItems.length} 個自訂貼圖）`,
      });
    } catch {
      setStatusMsg({ type: 'err', text: '雲端備份失敗，請稍後再試' });
    } finally {
      setBusy(false);
    }
  };

  const handleRestore = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = normalizeCode(backupInput);
    if (clean.length !== 8) {
      setStatusMsg({ type: 'err', text: '備份碼必須為 8 碼英數字' });
      return;
    }
    setBusy(true);
    setStatusMsg(null);
    try {
      const restored = await restoreFromBackupCode(clean);
      if (!restored) {
        setStatusMsg({ type: 'err', text: '找不到此 8 碼備份紀錄，請確認是否已先備份' });
        return;
      }
      onRestoreData(restored.profile, restored.customItems);
      setBackupInput('');
      setStatusMsg({
        type: 'ok',
        text: `還原成功！歡迎回來，${restored.profile.nickname}（好友碼 ${restored.profile.friendCode}）`,
      });
    } catch {
      setStatusMsg({ type: 'err', text: '還原失敗，請檢查網路連線' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-group">
            {tab === 'friends' ? <Users size={20} /> : <KeyRound size={20} />}
            <h2>{tab === 'friends' ? '好友系統（6 碼好友碼）' : '帳號備份（8 碼備份碼）'}</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="關閉">
            <X size={20} />
          </button>
        </div>

        <div className="studio-tabs">
          <button
            type="button"
            className={`studio-tab ${tab === 'friends' ? 'active' : ''}`}
            onClick={() => {
              setTab('friends');
              setStatusMsg(null);
            }}
          >
            <Users size={15} /> 好友碼 (6 碼)
          </button>
          <button
            type="button"
            className={`studio-tab ${tab === 'backup' ? 'active' : ''}`}
            onClick={() => {
              setTab('backup');
              setStatusMsg(null);
            }}
          >
            <KeyRound size={15} /> 備份碼 (8 碼)
          </button>
        </div>

        <div className="modal-body">
          {tab === 'friends' && (
            <div className="stack-md">
              <div className="code-card">
                <span className="code-card-label">我的 6 碼好友碼</span>
                <div className="code-card-row">
                  <strong className="code-display">{profile.friendCode}</strong>
                  <button
                    type="button"
                    className="btn-chip"
                    onClick={() => copyText('friend', profile.friendCode)}
                  >
                    {copiedKey === 'friend' ? <Check size={14} /> : <Copy size={14} />}
                    {copiedKey === 'friend' ? '已複製' : '複製'}
                  </button>
                </div>
              </div>

              <form className="inline-form" onSubmit={handleAddFriend}>
                <input
                  type="text"
                  className="text-input code-input"
                  value={friendCodeInput}
                  onChange={(e) =>
                    setFriendCodeInput(normalizeCode(e.target.value).slice(0, 6))
                  }
                  placeholder="輸入對方 6 碼好友碼"
                />
                <button type="submit" className="btn-primary" disabled={busy}>
                  <UserPlus size={16} /> 加入
                </button>
              </form>

              {statusMsg && (
                <p className={statusMsg.type === 'ok' ? 'ok-text' : 'error-text'}>
                  {statusMsg.text}
                </p>
              )}

              <div className="friends-list">
                {profile.friends.length === 0 ? (
                  <p className="hint-text">尚未加入好友，輸入對方的 6 碼好友碼即可快速邀請對戰！</p>
                ) : (
                  profile.friends.map((f) => {
                    const live = friendOnlineMap[f.friendCode];
                    const online = live?.online ?? false;
                    const displayName = live?.nickname || f.nickname;
                    return (
                      <div key={f.friendCode} className="friend-row">
                        <div className="friend-info">
                          <span className={`online-dot ${online ? 'is-online' : ''}`} />
                          <div>
                            <strong>{displayName}</strong>
                            <span className="friend-sub">
                              {f.friendCode} · {online ? '線上' : '離線'}
                            </span>
                          </div>
                        </div>
                        <div className="friend-actions">
                          {onInviteFriend && (
                            <button
                              type="button"
                              className="btn-chip btn-chip-accent"
                              disabled={invitingCode === f.friendCode}
                              onClick={async () => {
                                setInvitingCode(f.friendCode);
                                setStatusMsg(null);
                                try {
                                  await onInviteFriend(f.friendCode);
                                  setStatusMsg({
                                    type: 'ok',
                                    text: `已發送對戰邀請給「${displayName}」！`,
                                  });
                                } catch (err) {
                                  setStatusMsg({
                                    type: 'err',
                                    text:
                                      err instanceof Error
                                        ? err.message
                                        : '發送邀請失敗，請重試',
                                  });
                                } finally {
                                  setInvitingCode(null);
                                }
                              }}
                            >
                              <Send size={13} />{' '}
                              {invitingCode === f.friendCode ? '發送中...' : '邀請'}
                            </button>
                          )}
                          <button
                            type="button"
                            className="icon-btn-sm"
                            onClick={() => handleRemoveFriend(f.friendCode)}
                            aria-label="刪除好友"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {tab === 'backup' && (
            <div className="stack-md">
              <div className="code-card code-card-backup">
                <span className="code-card-label">我的 8 碼雲端備份碼（換裝置還原用）</span>
                <div className="code-card-row">
                  <strong className="code-display">{formatBackupCode(profile.backupCode)}</strong>
                  <button
                    type="button"
                    className="btn-chip"
                    onClick={() => copyText('backup', profile.backupCode)}
                  >
                    {copiedKey === 'backup' ? <Check size={14} /> : <Copy size={14} />}
                    {copiedKey === 'backup' ? '已複製' : '複製'}
                  </button>
                </div>
                <button
                  type="button"
                  className="btn-primary btn-full"
                  disabled={busy}
                  onClick={handleBackupNow}
                >
                  <CloudUpload size={16} /> 立即備份資料與貼圖至雲端
                </button>
              </div>

              <form className="restore-box" onSubmit={handleRestore}>
                <label className="field-label">
                  從其他裝置還原（輸入 8 碼備份碼）
                  <input
                    type="text"
                    className="text-input code-input"
                    maxLength={9}
                    value={backupInput}
                    onChange={(e) => setBackupInput(e.target.value.toUpperCase())}
                    placeholder="例如：X4P8-N2Q9"
                  />
                </label>
                <button type="submit" className="btn-secondary btn-full" disabled={busy}>
                  <CloudDownload size={16} /> 還原帳號與自訂貼圖
                </button>
              </form>
            </div>
          )}

          {tab === 'backup' && statusMsg && (
            <p className={statusMsg.type === 'ok' ? 'ok-text' : 'error-text'}>
              {statusMsg.text}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
