import React, { useState } from 'react';
import { AvatarBadge } from '../components/AvatarBadge';
import { AvatarModal } from '../components/AvatarModal';
import { Button } from '../components/Button';
import { BackIcon, CoinIcon, StarIcon } from '../components/Icons';
import {
  ActivityLogEntry,
  getCompletedLevelCount,
  getTotalStarsCount,
  PlayerSaveData,
  PrivacyPreferences,
} from '../storage/db';

interface ProfileScreenProps {
  save: PlayerSaveData;
  onUpdateName: (name: string) => void;
  onUpdatePrivacy: (partial: Partial<PrivacyPreferences>) => void;
  onUnlockAvatar: (avatarId: string, price: number) => void;
  onSelectAvatar: (avatarId: string) => void;
  onOpenRewards?: () => void;
  onDeleteAllData: () => void;
  onBack: () => void;
}

type ProfileSectionTab = 'activity' | 'about' | 'help' | 'privacy' | 'preferences';

const ABOUT_SECTIONS = [
  {
    title: 'Hearts (3 Chances)',
    desc: 'Every level gives you 3 Hearts. Tapping an arrow whose path is blocked costs 1 Heart. You can refill Hearts using Coins or restart anytime for free.',
  },
  {
    title: 'Adaptive Countdown Timer',
    desc: 'Each level has a dynamic countdown timer scaled to puzzle complexity. If time runs out, you get 2 free +15s extensions per level, or can watch an ad for +20s.',
  },
  {
    title: 'Hints (3 Free per Level)',
    desc: 'Tap Hint to highlight an arrow with a guaranteed clear exit path. After 3 free hints in a level, you can unlock extra hints via rewarded ads.',
  },
  {
    title: 'Undo & Restart',
    desc: 'Undo steps back to your exact previous board state. Restart resets the current level, timer, and hearts.',
  },
  {
    title: 'Zoom & Pan Controls',
    desc: 'Pinch with two fingers to zoom in/out (0.75x–4x), drag with one finger to pan around dense boards, and double-tap empty space to reset zoom.',
  },
  {
    title: 'Adaptive Difficulty & Infinite Levels',
    desc: 'Levels are procedurally generated infinitely. Your solving speed, accuracy, and efficiency dynamically tune the complexity of each upcoming puzzle.',
  },
  {
    title: 'Daily Challenge, Rewards, Shop & Trophies',
    desc: 'Solve Daily Challenges for bonus Coins, claim 7-Day Login Streaks, unlock new Board Themes & Arrow Skins in the Theme Shop, and earn Speed & Milestone Achievements.',
  },
];

const FAQ_ITEMS = [
  {
    q: 'What is Arrow Escape?',
    a: 'Arrow Escape is an infinite neon logic puzzle game where you untangle densely nested arrows. An arrow can only escape when its forward path to the board edge is completely clear.',
  },
  {
    q: 'How do I play?',
    a: 'Inspect the board to find an arrow with no other arrow blocking its direction. Tap it to slide it off the board, freeing space for nested arrows behind it until the grid is cleared.',
  },
  {
    q: 'How do I get a hint?',
    a: 'Tap the amber Hint button at the bottom-center during gameplay. You get 3 free hints on every level, and additional hints are available by watching a short rewarded ad.',
  },
  {
    q: 'How do I zoom in?',
    a: 'Use a two-finger pinch gesture anywhere on the game board to zoom in or out, drag with one finger to pan, or double-tap empty grid space to reset back to 1x.',
  },
  {
    q: 'How do I remove ads?',
    a: 'Arrow Escape only uses optional rewarded ads when you request extra hints beyond your 3 free hints or extra time beyond your 2 free extensions. No forced interstitials interrupt your puzzles.',
  },
  {
    q: 'What is Daily Challenge?',
    a: 'Daily Challenge offers a featured puzzle every day. Completing it boosts your Daily Challenger stats and earns bonus Coins.',
  },
  {
    q: 'How do I delete my data and game progress?',
    a: 'Go to Profile → Privacy Rights and tap "Delete All Data & Progress" (or Settings → Reset All Progress). This permanently wipes all local IndexedDB records on your device.',
  },
  {
    q: 'What are my privacy rights and options?',
    a: 'All game progress, stats, and skill profiles are stored locally on your device. You can manage gameplay analytics under Privacy Preferences or delete all data anytime under Privacy Rights.',
  },
];

function getPlayerRank(completed: number): { label: string; color: string } {
  if (completed >= 200) return { label: 'GRANDMASTER', color: '#FBBF24' };
  if (completed >= 100) return { label: 'TACTICIAN', color: '#A78BFA' };
  if (completed >= 30) return { label: 'PATHFINDER', color: '#34D399' };
  if (completed >= 5) return { label: 'NAVIGATOR', color: '#38BDF8' };
  return { label: 'INITIATE', color: '#A1A1AA' };
}

function getDotColor(type: ActivityLogEntry['type']): string {
  switch (type) {
    case 'level':
      return '#38BDF8';
    case 'daily':
      return '#A78BFA';
    case 'reward':
      return '#FBBF24';
    case 'achievement':
      return '#34D399';
    case 'shop':
      return '#FB7185';
    default:
      return '#FFFFFF';
  }
}

function formatRelativeTime(ts: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'Just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  save,
  onUpdateName,
  onUpdatePrivacy,
  onUnlockAvatar,
  onSelectAvatar,
  onOpenRewards,
  onDeleteAllData,
  onBack,
}) => {
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(save.playerName || 'Player #001');
  const [activeTab, setActiveTab] = useState<ProfileSectionTab>('activity');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [avatarModalOpen, setAvatarModalOpen] = useState(false);

  const completed = getCompletedLevelCount(save);
  const stars = getTotalStarsCount(save);
  const rank = getPlayerRank(completed);
  const logs = save.activityLog ?? [];
  const privacy = save.privacyPreferences ?? {
    analyticsEnabled: true,
    crashDiagnostics: true,
  };

  const tabs: Array<{ id: ProfileSectionTab; label: string }> = [
    { id: 'activity', label: 'Activity' },
    { id: 'about', label: 'About' },
    { id: 'help', label: 'Help & FAQ' },
    { id: 'privacy', label: 'Privacy Rights' },
    { id: 'preferences', label: 'Preferences' },
  ];

  return (
    <div className="screen-enter" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <div className="top-bar">
        <button className="icon-circle-btn" onClick={onBack} aria-label="Back">
          <BackIcon />
        </button>
        <h2 className="font-display" style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>Profile</h2>
        <div className="coin-pill">
          <CoinIcon size={14} />
          <span>{save.coins}</span>
        </div>
      </div>

      <div className="scroll-area" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* Identity Header with Avatar & Editable Name */}
        <div
          className="glass-surface"
          style={{
            flexShrink: 0,
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            padding: '14px 16px',
          }}
        >
          <button
            type="button"
            onClick={() => setAvatarModalOpen(true)}
            aria-label="Change avatar"
            style={{
              position: 'relative',
              background: 'transparent',
              border: 'none',
              padding: 0,
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            <AvatarBadge avatarId={save.activeAvatarId} size={58} />
            <span
              style={{
                position: 'absolute',
                bottom: -2,
                right: -4,
                width: 22,
                height: 22,
                borderRadius: '50%',
                background: 'var(--theme-accent)',
                color: '#09090B',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '2px solid #09090B',
              }}
            >
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M4 20h4.5L19 9.5 14.5 5 4 15.5V20z"
                  stroke="#09090B"
                  strokeWidth="2.3"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          </button>

          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: '0.18em', color: rank.color, marginBottom: 4 }}>
              {rank.label}
            </div>

            {!editingName ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div
                  className="font-display"
                  style={{
                    fontSize: 21,
                    fontWeight: 900,
                    letterSpacing: '-0.02em',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {save.playerName || 'Player #001'}
                </div>
                <button
                  onClick={() => {
                    setNameDraft(save.playerName || 'Player #001');
                    setEditingName(true);
                  }}
                  style={{
                    background: 'transparent',
                    border: '1px solid rgba(255,255,255,0.18)',
                    borderRadius: 99,
                    padding: '3px 10px',
                    fontSize: 11,
                    fontWeight: 700,
                    color: '#A1A1AA',
                    cursor: 'pointer',
                  }}
                >
                  Edit
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <input
                  type="text"
                  maxLength={22}
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  aria-label="Player name"
                  style={{
                    flex: 1,
                    minWidth: 0,
                    padding: '6px 10px',
                    borderRadius: 10,
                    border: '1px solid rgba(255,255,255,0.28)',
                    background: '#121216',
                    color: '#FFFFFF',
                    fontSize: 14,
                    fontWeight: 700,
                  }}
                />
                <button
                  onClick={() => {
                    onUpdateName(nameDraft);
                    setEditingName(false);
                  }}
                  style={{
                    background: '#FFFFFF',
                    color: '#000000',
                    border: 'none',
                    borderRadius: 10,
                    padding: '6px 10px',
                    fontSize: 12,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  Save
                </button>
                <button
                  onClick={() => setEditingName(false)}
                  style={{
                    background: 'transparent',
                    color: '#71717A',
                    border: '1px solid rgba(255,255,255,0.14)',
                    borderRadius: 10,
                    padding: '6px 9px',
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
              </div>
            )}

            <div style={{ fontSize: 12, color: '#71717A', marginTop: 3 }}>
              Level {save.currentLevel} • {save.dailyLoginStreak}d Streak
            </div>
          </div>
        </div>

        {/* Adaptive Skill & Stats Strip */}
        <div
          className="glass-surface"
          style={{
            flexShrink: 0,
            display: 'grid',
            gridTemplateColumns: '1fr 1fr 1fr',
            gap: 10,
            padding: '12px 14px',
          }}
        >
          <div>
            <div style={{ fontSize: 10, color: '#71717A', fontWeight: 700 }}>SKILL RATING</div>
            <div className="font-mono-num" style={{ fontSize: 18, fontWeight: 700, marginTop: 3, color: '#38BDF8' }}>
              {save.skillProfile?.playerSkillRating ?? 1000}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 10, color: '#71717A', fontWeight: 700 }}>DIFFICULTY</div>
            <div className="font-mono-num" style={{ fontSize: 18, fontWeight: 700, marginTop: 3, color: '#A78BFA' }}>
              {save.skillProfile?.adaptiveDifficultyScore ?? 28}/100
            </div>
          </div>
          <div>
            <div style={{ fontSize: 10, color: '#71717A', fontWeight: 700 }}>STARS • CLEARED</div>
            <div className="font-mono-num" style={{ fontSize: 18, fontWeight: 700, marginTop: 3, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <StarIcon size={14} filled />
              <span>{stars}</span>
              <span style={{ fontSize: 12, color: '#71717A' }}>({completed})</span>
            </div>
          </div>
        </div>

        {/* Section Tabs (flexShrink: 0 + flexWrap so tabs never squish or clip) */}
        <div
          style={{
            flexShrink: 0,
            display: 'flex',
            flexWrap: 'wrap',
            gap: 8,
            paddingBottom: 6,
          }}
        >
          {tabs.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                style={{
                  flexShrink: 0,
                  minHeight: 36,
                  padding: '7px 13px',
                  borderRadius: 999,
                  border: active ? '1px solid var(--theme-accent)' : '1px solid var(--theme-glass-border)',
                  background: active ? 'var(--theme-accent)' : 'var(--theme-glass-bg)',
                  color: active ? '#09090B' : 'var(--text-secondary)',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                  transition: 'background 0.2s ease, color 0.2s ease, border-color 0.2s ease',
                }}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Tab 1: Activity Log */}
        {activeTab === 'activity' && (
          <div key="tab-activity" className="tab-panel-enter" style={{ flexShrink: 0 }}>
            {logs.length === 0 ? (
              <div style={{ padding: '24px 0', textAlign: 'center', color: '#71717A', fontSize: 13 }}>
                No activity recorded yet. Complete a level, daily challenge, or claim a reward to see your log here.
              </div>
            ) : (
              logs.map((entry, idx) => (
                <div
                  key={entry.id}
                  className="stagger-item"
                  style={{
                    animationDelay: `${Math.min(idx, 10) * 0.03}s`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    padding: '13px 2px',
                    borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                    <span
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: '50%',
                        background: getDotColor(entry.type),
                        flexShrink: 0,
                      }}
                    />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 14, fontWeight: 700, color: '#FFFFFF' }}>{entry.title}</div>
                      <div style={{ fontSize: 12, color: '#71717A', marginTop: 2 }}>{entry.detail}</div>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    {typeof entry.coinsDelta === 'number' && entry.coinsDelta !== 0 && (
                      <div
                        className="font-mono-num"
                        style={{
                          fontSize: 12,
                          fontWeight: 700,
                          color: entry.coinsDelta > 0 ? '#FBBF24' : '#FB7185',
                        }}
                      >
                        {entry.coinsDelta > 0 ? `+${entry.coinsDelta}` : entry.coinsDelta}
                      </div>
                    )}
                    <div style={{ fontSize: 11, color: '#52525B', marginTop: 2 }}>
                      {formatRelativeTime(entry.timestamp)}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Tab 2: About the Game */}
        {activeTab === 'about' && (
          <div key="tab-about" className="tab-panel-enter" style={{ flexShrink: 0 }}>
            {ABOUT_SECTIONS.map((item) => (
              <div
                key={item.title}
                className="hairline-row"
                style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 4, cursor: 'default' }}
              >
                <div className="font-display" style={{ fontSize: 15, fontWeight: 800, color: '#FFFFFF' }}>
                  {item.title}
                </div>
                <div style={{ fontSize: 13, color: '#A1A1AA', lineHeight: 1.55 }}>{item.desc}</div>
              </div>
            ))}
          </div>
        )}

        {/* Tab 3: Help & FAQ */}
        {activeTab === 'help' && (
          <div key="tab-help" className="tab-panel-enter" style={{ flexShrink: 0 }}>
            {FAQ_ITEMS.map((faq, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div
                  key={faq.q}
                  style={{
                    borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
                    padding: '12px 2px',
                  }}
                >
                  <button
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    style={{
                      width: '100%',
                      background: 'transparent',
                      border: 'none',
                      padding: 0,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                      color: '#FFFFFF',
                      textAlign: 'left',
                      cursor: 'pointer',
                    }}
                  >
                    <span className="font-display" style={{ fontSize: 14, fontWeight: 700 }}>{faq.q}</span>
                    <span className="font-mono-num" style={{ fontSize: 16, color: '#71717A' }}>
                      {isOpen ? '−' : '+'}
                    </span>
                  </button>
                  {isOpen && (
                    <div style={{ fontSize: 13, color: '#A1A1AA', lineHeight: 1.55, marginTop: 8 }}>
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Tab 4: Privacy Rights (Play Store Compliance) */}
        {activeTab === 'privacy' && (
          <div key="tab-privacy" className="tab-panel-enter" style={{ flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ padding: '4px 2px' }}>
              <div className="font-display" style={{ fontSize: 16, fontWeight: 800, marginBottom: 6 }}>
                Your Privacy Rights &amp; Data Control
              </div>
              <p style={{ margin: '0 0 10px', fontSize: 13, color: '#A1A1AA', lineHeight: 1.6 }}>
                Arrow Escape stores your profile name, level progress, coins, unlocked themes, and adaptive skill metrics locally on your device via IndexedDB. We do not sell your personal information.
              </p>
              <p style={{ margin: 0, fontSize: 13, color: '#A1A1AA', lineHeight: 1.6 }}>
                Under GDPR, CCPA, and Google Play Data Safety guidelines, you have the right to review, customize, or permanently erase all locally stored gameplay data at any time.
              </p>
            </div>

            {!confirmDelete ? (
              <Button fullWidth variant="glass" onClick={() => setConfirmDelete(true)}>
                Delete All My Data &amp; Progress
              </Button>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ fontSize: 13, color: '#FB7185', fontWeight: 700, textAlign: 'center' }}>
                  Confirm permanent deletion of all progress, coins, and profile data?
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <Button variant="glass" onClick={() => setConfirmDelete(false)}>
                    Cancel
                  </Button>
                  <Button
                    variant="amber"
                    onClick={() => {
                      setConfirmDelete(false);
                      onDeleteAllData();
                    }}
                  >
                    Delete Everything
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 5: Privacy Preferences */}
        {activeTab === 'preferences' && (
          <div key="tab-preferences" className="tab-panel-enter" style={{ flexShrink: 0 }}>
            {(
              [
                {
                  key: 'analyticsEnabled',
                  label: 'Gameplay & Speed Analytics',
                  desc: 'Use local solving speed & move metrics to power Adaptive Difficulty.',
                },
                {
                  key: 'crashDiagnostics',
                  label: 'Stability Diagnostics',
                  desc: 'Help keep the 3D puzzle engine smooth and error-free on Android.',
                },
              ] as const
            ).map((item) => {
              const active = privacy[item.key];
              return (
                <div
                  key={item.key}
                  className="hairline-row"
                  style={{ cursor: 'default', padding: '14px 2px' }}
                >
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 700 }}>{item.label}</div>
                    <div style={{ fontSize: 12, color: '#71717A', marginTop: 2 }}>{item.desc}</div>
                  </div>
                  <Button
                    size="sm"
                    variant={active ? 'primary' : 'glass'}
                    onClick={() => onUpdatePrivacy({ [item.key]: !active })}
                    style={{ minWidth: 64 }}
                  >
                    {active ? 'ON' : 'OFF'}
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {avatarModalOpen && (
        <AvatarModal
          save={save}
          onUnlockAvatar={onUnlockAvatar}
          onSelectAvatar={onSelectAvatar}
          onOpenRewards={onOpenRewards}
          onClose={() => setAvatarModalOpen(false)}
        />
      )}
    </div>
  );
};
