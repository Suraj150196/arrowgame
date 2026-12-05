import React from 'react';
import { CHAPTERS } from '../data/chapters';
import {
  getCompletedLevelCount,
  getTodayDateStr,
  getTotalStarsCount,
  PlayerSaveData,
} from '../storage/db';
import { Button } from '../components/Button';
import {
  BrandLogo,
  CalendarDailyIcon,
  ChartStatsIcon,
  CheckBadgeIcon,
  CoinIcon,
  GiftRewardIcon,
  GuideBookIcon,
  MapChaptersIcon,
  PaletteShopIcon,
  PlayIcon,
  ProfileIcon,
  SettingsIcon,
  StarIcon,
  TrophyIcon,
} from '../components/Icons';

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
  const currentChapter =
    CHAPTERS.find(
      (c) => save.currentLevel >= c.startLevel && save.currentLevel <= c.endLevel
    ) ?? CHAPTERS[0];

  const today = getTodayDateStr();
  const dailyDone = save.completedDailyDates.includes(today);
  const rewardReady = save.lastDailyLoginDate !== today;

  return (
    <div className="screen-enter scroll-area" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 6 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
          <BrandLogo size={42} />
          <div>
            <div className="font-display" style={{ fontSize: 18, fontWeight: 900, letterSpacing: '-0.025em', lineHeight: 1.1 }}>
              Arrow Escape
            </div>
            <div style={{ fontSize: 10, fontWeight: 700, color: '#71717A', letterSpacing: '0.18em', marginTop: 2 }}>
              ULTIMATE
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div className="coin-pill">
            <CoinIcon size={14} />
            <span>{save.coins}</span>
          </div>
          <button
            aria-label="Profile"
            className="icon-circle-btn"
            onClick={() => onNavigate('profile')}
          >
            <ProfileIcon size={18} color="#FFFFFF" />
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

      {/* Hero Section (Clean Monochrome, no heavy box clutter) */}
      <div
        className="stagger-item"
        style={{
          padding: '18px 0 20px',
          borderTop: '1px solid rgba(255, 255, 255, 0.08)',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <span
            style={{
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: '0.14em',
              color: '#A1A1AA',
              textTransform: 'uppercase',
            }}
          >
            Chapter {currentChapter.id} • {currentChapter.title}
          </span>
          <span className="font-mono-num" style={{ fontSize: 12, color: '#A1A1AA', fontWeight: 700 }}>
            {completedCount}/500
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 14 }}>
          <div className="font-display" style={{ fontSize: 36, fontWeight: 900, letterSpacing: '-0.03em', lineHeight: 1 }}>
            Level {save.currentLevel}
          </div>
          <span style={{ fontSize: 12, fontWeight: 700, color: '#71717A', letterSpacing: '0.04em' }}>
            {currentChapter.difficulty}
          </span>
        </div>

        <div className="progress-track" style={{ marginBottom: 18 }}>
          <div className="progress-fill" style={{ width: `${(completedCount / 500) * 100}%` }} />
        </div>

        <Button fullWidth size="lg" variant="primary" onClick={onContinueGame}>
          <PlayIcon size={18} />
          <span>{completedCount === 0 ? 'Start Level 1' : `Continue Level ${save.currentLevel}`}</span>
        </Button>
      </div>

      {/* Open-Air Hairline Navigation List (No boxes everywhere) */}
      <div className="stagger-item" style={{ animationDelay: '0.05s' }}>
        <button className="hairline-row" onClick={() => onNavigate('chapters')}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <MapChaptersIcon size={21} color="#38BDF8" />
            <div>
              <div className="font-display" style={{ fontSize: 15, fontWeight: 700 }}>Chapters</div>
              <div style={{ fontSize: 12, color: '#71717A' }}>500 puzzles across 5 tiers</div>
            </div>
          </div>
          <span className="font-mono-num" style={{ fontSize: 12, color: '#A1A1AA' }}>{completedCount}/500</span>
        </button>

        <button className="hairline-row" onClick={() => onNavigate('daily')}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            {dailyDone ? <CheckBadgeIcon size={21} color="#34D399" /> : <CalendarDailyIcon size={21} color="#A78BFA" />}
            <div>
              <div className="font-display" style={{ fontSize: 15, fontWeight: 700 }}>Daily Challenge</div>
              <div style={{ fontSize: 12, color: dailyDone ? '#34D399' : '#71717A' }}>
                {dailyDone ? 'Completed today' : 'Fresh daily matrix'}
              </div>
            </div>
          </div>
          <span className="font-mono-num" style={{ fontSize: 12, color: dailyDone ? '#34D399' : '#A78BFA', fontWeight: 700 }}>
            {dailyDone ? 'DONE' : '+75'}
          </span>
        </button>

        <button className="hairline-row" onClick={() => onNavigate('rewards')}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <GiftRewardIcon size={21} color="#FBBF24" />
            <div>
              <div className="font-display" style={{ fontSize: 15, fontWeight: 700 }}>
                {rewardReady ? 'Claim Daily Reward' : 'Rewards'}
              </div>
              <div style={{ fontSize: 12, color: rewardReady ? '#FBBF24' : '#71717A' }}>
                {rewardReady ? 'Daily bonus ready' : `${save.dailyLoginStreak} day streak`}
              </div>
            </div>
          </div>
          <span className="font-mono-num" style={{ fontSize: 12, color: rewardReady ? '#FBBF24' : '#71717A', fontWeight: 700 }}>
            {rewardReady ? 'READY' : `${save.dailyLoginStreak}D`}
          </span>
        </button>

        <button className="hairline-row" onClick={() => onNavigate('shop')}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <PaletteShopIcon size={21} color="#34D399" />
            <div>
              <div className="font-display" style={{ fontSize: 15, fontWeight: 700 }}>Theme Shop</div>
              <div style={{ fontSize: 12, color: '#71717A' }}>Board themes &amp; colorful arrow skins</div>
            </div>
          </div>
          <span className="font-mono-num" style={{ fontSize: 12, color: '#A1A1AA' }}>
            {save.unlockedThemes.length + save.unlockedSkins.length}
          </span>
        </button>
      </div>

      {/* Minimal Utility Bar */}
      <div
        className="stagger-item"
        style={{
          animationDelay: '0.1s',
          display: 'grid',
          gridTemplateColumns: '1fr 1fr 1fr',
          gap: 8,
          paddingTop: 4,
        }}
      >
        <button
          className="hairline-row"
          onClick={() => onNavigate('achievements')}
          style={{ flexDirection: 'column', justifyContent: 'center', gap: 6, borderBottom: 'none', padding: '10px 4px' }}
        >
          <TrophyIcon size={19} color="#FBBF24" />
          <span style={{ fontSize: 12, fontWeight: 700, color: '#D4D4D8' }}>Trophies</span>
        </button>
        <button
          className="hairline-row"
          onClick={() => onNavigate('stats')}
          style={{ flexDirection: 'column', justifyContent: 'center', gap: 6, borderBottom: 'none', padding: '10px 4px' }}
        >
          <ChartStatsIcon size={19} color="#FB7185" />
          <span style={{ fontSize: 12, fontWeight: 700, color: '#D4D4D8' }}>Statistics</span>
        </button>
        <button
          className="hairline-row"
          onClick={() => onNavigate('howtoplay')}
          style={{ flexDirection: 'column', justifyContent: 'center', gap: 6, borderBottom: 'none', padding: '10px 4px' }}
        >
          <GuideBookIcon size={19} color="#A78BFA" />
          <span style={{ fontSize: 12, fontWeight: 700, color: '#D4D4D8' }}>How to Play</span>
        </button>
      </div>

      {/* Star Summary Footer */}
      <div
        style={{
          padding: '12px 2px 4px',
          borderTop: '1px solid rgba(255, 255, 255, 0.08)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <StarIcon size={17} filled />
          <span className="font-mono-num" style={{ fontSize: 12, fontWeight: 700, color: '#E4E4E7' }}>
            {totalStars} / 1,500 Stars
          </span>
        </div>
        <span style={{ fontSize: 11, fontWeight: 600, color: '#71717A', letterSpacing: '0.04em' }}>
          OFFLINE READY
        </span>
      </div>
    </div>
  );
};
