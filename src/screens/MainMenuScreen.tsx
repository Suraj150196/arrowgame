import React from 'react';
import { CHAPTERS } from '../data/chapters';
import {
  getCompletedLevelCount,
  getTodayDateStr,
  getTotalStarsCount,
  PlayerSaveData,
} from '../storage/db';
import { Button } from '../components/Button';
import { BrandLogo, CoinIcon, PlayIcon, SettingsIcon, StarIcon } from '../components/Icons';

export type AppScreen =
  | 'splash'
  | 'onboarding'
  | 'menu'
  | 'chapters'
  | 'levels'
  | 'gameplay'
  | 'daily'
  | 'rewards'
  | 'achievements'
  | 'stats'
  | 'shop'
  | 'settings'
  | 'howtoplay';

interface MainMenuScreenProps {
  save: PlayerSaveData;
  onContinueGame: () => void;
  onNavigate: (screen: AppScreen) => void;
}

export const MainMenuScreen: React.FC<MainMenuScreenProps> = ({
  save,
  onContinueGame,
  onNavigate,
}) => {
  const completedCount = getCompletedLevelCount(save);
  const totalStars = getTotalStarsCount(save);
  const currentChapter =
    CHAPTERS.find(
      (c) => save.currentLevel >= c.startLevel && save.currentLevel <= c.endLevel
    ) ?? CHAPTERS[0];

  const today = getTodayDateStr();
  const dailyDone = save.completedDailyDates.includes(today);
  const rewardReady = save.lastDailyLoginDate !== today;

  return (
    <div className="screen-enter scroll-area" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 4 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <BrandLogo size={46} />
          <div>
            <div style={{ fontSize: 19, fontWeight: 800, letterSpacing: '-0.02em' }}>Arrow Escape</div>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#38BDF8', letterSpacing: '0.14em' }}>
              ULTIMATE EDITION
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div className="coin-pill">
            <CoinIcon size={16} />
            <span>{save.coins}</span>
          </div>
          <button
            aria-label="Settings"
            className="icon-circle-btn"
            onClick={() => onNavigate('settings')}
          >
            <SettingsIcon size={19} />
          </button>
        </div>
      </div>

      {/* Continue Game Hero Card */}
      <div
        className="glass-card"
        style={{
          padding: 20,
          background: 'linear-gradient(145deg, rgba(14, 165, 233, 0.22), rgba(30, 41, 82, 0.88))',
          borderColor: 'rgba(56, 189, 248, 0.35)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <span
            style={{
              fontSize: 11,
              fontWeight: 800,
              letterSpacing: '0.12em',
              color: currentChapter.accentColor,
              textTransform: 'uppercase',
            }}
          >
            Chapter {currentChapter.id} • {currentChapter.title}
          </span>
          <span style={{ fontSize: 12, color: '#CBD5E1', fontWeight: 600 }}>
            {completedCount} / 500 Cleared
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 12 }}>
          <div style={{ fontSize: 30, fontWeight: 900 }}>Level {save.currentLevel}</div>
          <div style={{ fontSize: 13, color: '#94A3B8', fontWeight: 600 }}>
            {currentChapter.difficulty}
          </div>
        </div>

        <div className="progress-track" style={{ marginBottom: 16 }}>
          <div className="progress-fill" style={{ width: `${(completedCount / 500) * 100}%` }} />
        </div>

        <Button fullWidth size="lg" variant="primary" onClick={onContinueGame}>
          <PlayIcon size={20} />
          <span>{completedCount === 0 ? 'Start Level 1' : `Continue Level ${save.currentLevel}`}</span>
        </Button>
      </div>

      {/* Primary Action Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <Button variant="glass" onClick={() => onNavigate('chapters')} style={{ flexDirection: 'column', padding: '16px 12px', gap: 6 }}>
          <span style={{ fontSize: 22 }}>🗺️</span>
          <span>Chapters (500)</span>
        </Button>

        <Button variant="glass" onClick={() => onNavigate('daily')} style={{ flexDirection: 'column', padding: '16px 12px', gap: 6 }}>
          <span style={{ fontSize: 22 }}>{dailyDone ? '✅' : '📅'}</span>
          <span>Daily Challenge</span>
        </Button>

        <Button variant="glass" onClick={() => onNavigate('rewards')} style={{ flexDirection: 'column', padding: '16px 12px', gap: 6 }}>
          <span style={{ fontSize: 22 }}>{rewardReady ? '🎁' : '✨'}</span>
          <span>{rewardReady ? 'Claim Reward!' : 'Rewards'}</span>
        </Button>

        <Button variant="glass" onClick={() => onNavigate('shop')} style={{ flexDirection: 'column', padding: '16px 12px', gap: 6 }}>
          <span style={{ fontSize: 22 }}>🎨</span>
          <span>Theme Shop</span>
        </Button>
      </div>

      {/* Secondary Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
        <Button variant="glass" size="sm" onClick={() => onNavigate('achievements')} style={{ flexDirection: 'column', padding: '12px 8px', gap: 4 }}>
          <span style={{ fontSize: 18 }}>🏆</span>
          <span style={{ fontSize: 12 }}>Trophies</span>
        </Button>
        <Button variant="glass" size="sm" onClick={() => onNavigate('stats')} style={{ flexDirection: 'column', padding: '12px 8px', gap: 4 }}>
          <span style={{ fontSize: 18 }}>📊</span>
          <span style={{ fontSize: 12 }}>Statistics</span>
        </Button>
        <Button variant="glass" size="sm" onClick={() => onNavigate('howtoplay')} style={{ flexDirection: 'column', padding: '12px 8px', gap: 4 }}>
          <span style={{ fontSize: 18 }}>💡</span>
          <span style={{ fontSize: 12 }}>How to Play</span>
        </Button>
      </div>

      {/* Star Summary Footer */}
      <div
        className="glass-card"
        style={{
          padding: '12px 16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <StarIcon size={20} filled />
          <span style={{ fontSize: 14, fontWeight: 700 }}>{totalStars} / 1,500 Stars</span>
        </div>
        <span style={{ fontSize: 12, color: '#94A3B8' }}>100% Offline Ready</span>
      </div>
    </div>
  );
};
