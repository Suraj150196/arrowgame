import React from 'react';
import {
  getCompletedLevelCount,
  getTodayDateStr,
  getTotalStarsCount,
  PlayerSaveData,
} from '../storage/db';
import { getDifficultyForLevel } from '../engine/levelGenerator';
import { AvatarBadge } from '../components/AvatarBadge';
import { Button } from '../components/Button';
import {
  BrandLogo,
  CalendarDailyIcon,
  ChartStatsIcon,
  CheckBadgeIcon,
  CoinIcon,
  FlameGlyphIcon,
  GiftRewardIcon,
  GuideBookIcon,
  PaletteShopIcon,
  PlayIcon,
  SettingsIcon,
  StarIcon,
  TrophyIcon,
} from '../components/Icons';

export type AppScreen =
  | 'splash'
  | 'onboarding'
  | 'menu'
  | 'gameplay'
  | 'daily'
  | 'rapidfire'
  | 'rewards'
  | 'achievements'
  | 'stats'
  | 'shop'
  | 'settings'
  | 'howtoplay'
  | 'profile';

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
  const currentDifficulty = getDifficultyForLevel(save.currentLevel);

  const today = getTodayDateStr();
  const dailyDone = save.completedDailyDates.includes(today);
  const rewardReady = save.lastDailyLoginDate !== today;
  const chapterPct = Math.min(100, ((completedCount % 10) || (completedCount > 0 ? 10 : 0)) * 10);

  return (
    <div className="screen-enter scroll-area" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 6, gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <BrandLogo size={46} />
          <div style={{ minWidth: 0 }}>
            <div
              className="font-display"
              style={{
                fontSize: 18,
                fontWeight: 900,
                letterSpacing: '-0.025em',
                lineHeight: 1.1,
                whiteSpace: 'nowrap',
              }}
            >
              Arrow Escape
            </div>
            <div
              style={{
                fontSize: 10,
                fontWeight: 800,
                color: 'var(--theme-accent)',
                letterSpacing: '0.18em',
                marginTop: 2,
                opacity: 0.85,
              }}
            >
              ULTIMATE
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
          <button
            type="button"
            className="coin-pill"
            onClick={() => onNavigate('shop')}
            aria-label={`Coins: ${save.coins}. Open Theme Shop`}
            style={{ cursor: 'pointer' }}
          >
            <CoinIcon size={15} />
            <span>{save.coins}</span>
          </button>
          <button
            aria-label="Profile"
            className="icon-circle-btn"
            onClick={() => onNavigate('profile')}
            style={{ padding: 0, overflow: 'hidden' }}
          >
            <AvatarBadge avatarId={save.activeAvatarId} size={40} highlightBorder={false} />
          </button>
          <button
            aria-label="Settings"
            className="icon-circle-btn"
            onClick={() => onNavigate('settings')}
          >
            <SettingsIcon size={18} />
          </button>
        </div>
      </div>

      {/* Hero Play Card (Subtle Theme-Aware Glass Surface) */}
      <div
        className="glass-surface stagger-item"
        style={{
          padding: '18px 18px 18px',
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <span
            style={{
              fontSize: 11,
              fontWeight: 700,
              color: 'var(--text-secondary)',
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
            }}
          >
            Infinite • {currentDifficulty}
          </span>
          <span
            className="font-mono-num"
            style={{
              fontSize: 11,
              color: 'var(--theme-accent)',
              fontWeight: 700,
              padding: '3px 9px',
              borderRadius: 999,
              background: 'rgba(var(--theme-accent-rgb), 0.12)',
              border: '1px solid rgba(var(--theme-accent-rgb), 0.22)',
            }}
          >
            {completedCount} Cleared
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
          <div className="font-display" style={{ fontSize: 34, fontWeight: 900, letterSpacing: '-0.03em', lineHeight: 1 }}>
            Level {save.currentLevel}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <StarIcon size={15} filled />
            <span className="font-mono-num" style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)' }}>
              {totalStars}
            </span>
          </div>
        </div>

        <div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${chapterPct}%` }} />
          </div>
        </div>

        <Button fullWidth size="lg" variant="primary" onClick={onContinueGame}>
          <PlayIcon size={18} />
          <span>{completedCount === 0 ? 'Start Level 1' : `Continue Level ${save.currentLevel}`}</span>
        </Button>
      </div>

      {/* Modes & Progression List */}
      <div
        className="glass-surface stagger-item"
        style={{
          animationDelay: '0.05s',
          padding: '4px 14px',
        }}
      >
        <button className="hairline-row" onClick={() => onNavigate('daily')}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            {dailyDone ? <CheckBadgeIcon size={21} color="#34D399" /> : <CalendarDailyIcon size={21} color="#A78BFA" />}
            <div>
              <div className="font-display" style={{ fontSize: 15, fontWeight: 700 }}>Daily Challenge</div>
              <div style={{ fontSize: 12, color: dailyDone ? '#34D399' : 'var(--text-secondary)' }}>
                {dailyDone ? 'Completed today' : 'Fresh daily matrix'}
              </div>
            </div>
          </div>
          <span className="font-mono-num" style={{ fontSize: 12, color: dailyDone ? '#34D399' : '#A78BFA', fontWeight: 700 }}>
            {dailyDone ? 'DONE' : '+10'}
          </span>
        </button>

        <button className="hairline-row" onClick={() => onNavigate('rapidfire')}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <FlameGlyphIcon size={21} color="#FB7185" />
            <div>
              <div className="font-display" style={{ fontSize: 15, fontWeight: 700 }}>Rapid Fire</div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>30s • Large complex board</div>
            </div>
          </div>
          <span className="font-mono-num" style={{ fontSize: 12, color: '#FB7185', fontWeight: 700 }}>
            +10
          </span>
        </button>

        <button className="hairline-row" onClick={() => onNavigate('rewards')}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <GiftRewardIcon size={21} color="#FBBF24" />
            <div>
              <div className="font-display" style={{ fontSize: 15, fontWeight: 700 }}>
                {rewardReady ? 'Claim Daily Reward' : 'Rewards'}
              </div>
              <div style={{ fontSize: 12, color: rewardReady ? '#FBBF24' : 'var(--text-secondary)' }}>
                {rewardReady ? 'Daily bonus ready' : `${save.dailyLoginStreak} day streak`}
              </div>
            </div>
          </div>
          <span className="font-mono-num" style={{ fontSize: 12, color: rewardReady ? '#FBBF24' : 'var(--text-secondary)', fontWeight: 700 }}>
            {rewardReady ? 'READY' : `${save.dailyLoginStreak}D`}
          </span>
        </button>

        <button className="hairline-row" style={{ borderBottom: 'none' }} onClick={() => onNavigate('shop')}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <PaletteShopIcon size={21} color="#34D399" />
            <div>
              <div className="font-display" style={{ fontSize: 15, fontWeight: 700 }}>Theme Shop</div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Board themes &amp; colorful arrow skins</div>
            </div>
          </div>
          <span className="font-mono-num" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
            {save.unlockedThemes.length + save.unlockedSkins.length}
          </span>
        </button>
      </div>

      {/* Utility Bar */}
      <div
        className="stagger-item"
        style={{
          animationDelay: '0.1s',
          display: 'grid',
          gridTemplateColumns: '1fr 1fr 1fr',
          gap: 10,
        }}
      >
        <button
          className="glass-card"
          onClick={() => onNavigate('achievements')}
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 7,
            padding: '13px 8px',
            minHeight: 72,
            color: 'var(--text-primary)',
            cursor: 'pointer',
          }}
        >
          <TrophyIcon size={20} color="#FBBF24" />
          <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.01em' }}>Trophies</span>
        </button>
        <button
          className="glass-card"
          onClick={() => onNavigate('stats')}
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 7,
            padding: '13px 8px',
            minHeight: 72,
            color: 'var(--text-primary)',
            cursor: 'pointer',
          }}
        >
          <ChartStatsIcon size={20} color="#FB7185" />
          <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.01em' }}>Statistics</span>
        </button>
        <button
          className="glass-card"
          onClick={() => onNavigate('howtoplay')}
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 7,
            padding: '13px 8px',
            minHeight: 72,
            color: 'var(--text-primary)',
            cursor: 'pointer',
          }}
        >
          <GuideBookIcon size={20} color="#A78BFA" />
          <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.01em' }}>How to Play</span>
        </button>
      </div>

      {/* Footer */}
      <div
        style={{
          padding: '8px 4px 2px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          color: 'var(--text-muted)',
          fontSize: 11,
          fontWeight: 600,
        }}
      >
        <span>{totalStars} Stars Earned</span>
        <span style={{ letterSpacing: '0.06em' }}>OFFLINE READY</span>
      </div>
    </div>
  );
};
