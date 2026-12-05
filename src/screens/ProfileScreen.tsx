import React from 'react';
import { CHAPTERS } from '../data/chapters';
import {
  ActivityLogEntry,
  getChapterCompletedCount,
  getCompletedLevelCount,
  getTotalStarsCount,
  PlayerSaveData,
} from '../storage/db';
import { BackIcon, CoinIcon, ProfileIcon, StarIcon } from '../components/Icons';

interface ProfileScreenProps {
  save: PlayerSaveData;
  onBack: () => void;
}

function getPlayerRank(completed: number): { label: string; color: string } {
  if (completed >= 400) return { label: 'GRANDMASTER', color: '#FBBF24' };
  if (completed >= 250) return { label: 'TACTICIAN', color: '#A78BFA' };
  if (completed >= 100) return { label: 'PATHFINDER', color: '#34D399' };
  if (completed >= 10) return { label: 'NAVIGATOR', color: '#38BDF8' };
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

export const ProfileScreen: React.FC<ProfileScreenProps> = ({ save, onBack }) => {
  const completed = getCompletedLevelCount(save);
  const stars = getTotalStarsCount(save);
  const chaptersCleared = CHAPTERS.filter(
    (c) => getChapterCompletedCount(save, c.id) === 100
  ).length;
  const rank = getPlayerRank(completed);
  const logs = save.activityLog ?? [];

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

      <div className="scroll-area" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* Identity Header (Borderless Monochrome) */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 16,
            padding: '12px 2px 18px',
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          }}
        >
          <div
            style={{
              width: 58,
              height: 58,
              borderRadius: '50%',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              background: '#0D0D12',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <ProfileIcon size={28} color="#FFFFFF" />
          </div>
          <div style={{ flex: 1 }}>
            <div
              style={{
                fontSize: 10,
                fontWeight: 800,
                letterSpacing: '0.18em',
                color: rank.color,
                marginBottom: 4,
              }}
            >
              {rank.label}
            </div>
            <div className="font-display" style={{ fontSize: 22, fontWeight: 900, letterSpacing: '-0.02em' }}>
              Player #001
            </div>
            <div style={{ fontSize: 12, color: '#71717A', marginTop: 2 }}>
              Level {save.currentLevel} • {save.dailyLoginStreak}d Streak
            </div>
          </div>
        </div>

        {/* Summary Metrics Strip (No boxes) */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr 1fr',
            gap: 12,
            paddingBottom: 18,
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          }}
        >
          <div>
            <div style={{ fontSize: 11, color: '#71717A', fontWeight: 600 }}>CLEARED</div>
            <div className="font-mono-num" style={{ fontSize: 20, fontWeight: 700, marginTop: 4 }}>
              {completed}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 11, color: '#71717A', fontWeight: 600 }}>STARS</div>
            <div className="font-mono-num" style={{ fontSize: 20, fontWeight: 700, marginTop: 4, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <StarIcon size={16} filled />
              <span>{stars}</span>
            </div>
          </div>
          <div>
            <div style={{ fontSize: 11, color: '#71717A', fontWeight: 600 }}>CHAPTERS</div>
            <div className="font-mono-num" style={{ fontSize: 20, fontWeight: 700, marginTop: 4 }}>
              {chaptersCleared}/5
            </div>
          </div>
        </div>

        {/* Activity Log Feed */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.16em', color: '#A1A1AA' }}>
              ACTIVITY LOG
            </div>
            <span className="font-mono-num" style={{ fontSize: 11, color: '#71717A' }}>
              {logs.length} EVENTS
            </span>
          </div>

          {logs.length === 0 ? (
            <div style={{ padding: '28px 0', textAlign: 'center', color: '#71717A', fontSize: 13 }}>
              No activity recorded yet. Complete a level, daily challenge, or claim a reward to see your log here.
            </div>
          ) : (
            <div>
              {logs.map((entry, idx) => (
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
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
