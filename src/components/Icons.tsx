import React from 'react';

interface IconProps {
  size?: number;
  color?: string;
}

/* Brand Logo: Matte Obsidian Emblem with Colorful Escaping Arrows */
export const BrandLogo: React.FC<{ size?: number }> = ({ size = 76 }) => (
  <svg width={size} height={size} viewBox="0 0 96 96" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="monoBase" x1="8" y1="8" x2="88" y2="88" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#18181D" />
        <stop offset="100%" stopColor="#050507" />
      </linearGradient>
    </defs>
    <rect x="6" y="6" width="84" height="84" rx="26" fill="url(#monoBase)" stroke="rgba(255,255,255,0.22)" strokeWidth="1.8" />
    {/* Top-Right Cyan Arrow */}
    <path d="M36 42L60 18M60 18H44M60 18V34" stroke="#38BDF8" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
    {/* Bottom-Right Emerald Arrow */}
    <path d="M54 56L74 76M74 76H58M74 76V60" stroke="#34D399" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
    {/* Left Coral Arrow */}
    <path d="M44 54L22 54M22 54L32 44M22 54L32 64" stroke="#FB7185" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
    {/* Center Amber Pivot */}
    <circle cx="48" cy="48" r="6" fill="#FBBF24" />
  </svg>
);

export const BackIcon: React.FC<IconProps> = ({ size = 20, color = '#FFFFFF' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M15 5l-7 7 7 7" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const PlayIcon: React.FC<IconProps> = ({ size = 20, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M6.5 4.5l13 7.5-13 7.5V4.5z" fill={color} />
  </svg>
);

export const PauseIcon: React.FC<IconProps> = ({ size = 20, color = '#FFFFFF' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <rect x="6.5" y="5" width="3.8" height="14" rx="1.4" fill={color} />
    <rect x="13.7" y="5" width="3.8" height="14" rx="1.4" fill={color} fillOpacity="0.65" />
  </svg>
);

export const UndoIcon: React.FC<IconProps> = ({ size = 20, color = '#FFFFFF' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M8.5 7L4 11.5 8.5 16" stroke={color} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M4.5 11.5H15a4.5 4.5 0 0 1 0 9h-2.5" stroke={color} strokeWidth="2.1" strokeLinecap="round" />
  </svg>
);

export const RestartIcon: React.FC<IconProps> = ({ size = 20, color = '#FFFFFF' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M4.5 12a7.5 7.5 0 1 0 2.6-5.7L4.5 8.8" stroke={color} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M4 4.2v4.8h4.8" stroke={color} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const HintIcon: React.FC<IconProps> = ({ size = 20, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M12 2.5l2.2 6.3 6.3 2.2-6.3 2.2L12 19.5l-2.2-6.3L3.5 11l6.3-2.2L12 2.5z" fill={color} />
  </svg>
);

export const StarIcon: React.FC<{ size?: number; filled?: boolean }> = ({ size = 22, filled = true }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M12 2.5l2.85 5.78 6.38.93-4.61 4.5 1.09 6.35L12 17.06l-5.71 3 1.09-6.35-4.61-4.5 6.38-.93L12 2.5z"
      fill={filled ? '#FBBF24' : 'rgba(255,255,255,0.1)'}
      stroke={filled ? '#F59E0B' : 'rgba(255,255,255,0.22)'}
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
  </svg>
);

export const CoinIcon: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="12" cy="12" r="9" fill="#FBBF24" />
    <path d="M12 7L15.5 12 12 17 8.5 12 12 7z" fill="#09090B" />
  </svg>
);

export const SettingsIcon: React.FC<IconProps> = ({ size = 20, color = '#FFFFFF' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M4 7h16M4 12h16M4 17h16" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeOpacity="0.45" />
    <circle cx="15" cy="7" r="2.3" fill={color} />
    <circle cx="9" cy="12" r="2.3" fill={color} />
    <circle cx="14" cy="17" r="2.3" fill={color} />
  </svg>
);

export const ProfileIcon: React.FC<IconProps> = ({ size = 20, color = '#38BDF8' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="12" cy="8.5" r="3.8" fill={color} fillOpacity="0.28" stroke={color} strokeWidth="1.9" />
    <path d="M5 19.5c1.5-3.4 4.1-5 7-5s5.5 1.6 7 5" stroke={color} strokeWidth="1.9" strokeLinecap="round" />
  </svg>
);

export const LockIcon: React.FC<IconProps> = ({ size = 18, color = '#71717A' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <rect x="5" y="10.5" width="14" height="9.5" rx="2.5" stroke={color} strokeWidth="1.9" />
    <path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3" stroke={color} strokeWidth="1.9" strokeLinecap="round" />
  </svg>
);

export const HeartIcon: React.FC<{ size?: number; active?: boolean }> = ({ size = 16, active = true }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M12 20.4l-1.35-1.22C5.4 14.42 2.2 11.52 2.2 7.95 2.2 5.05 4.48 2.8 7.35 2.8c1.64 0 3.22.78 4.25 2 .17.2.43.2.6 0 1.03-1.22 2.61-2 4.25-2 2.87 0 5.15 2.25 5.15 5.15 0 3.57-3.2 6.47-8.45 11.23L12 20.4z"
      fill={active ? '#FB7185' : 'rgba(255,255,255,0.12)'}
    />
  </svg>
);

export const BrokenHeartIcon: React.FC<{ size?: number }> = ({ size = 44 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M12 20.4l-1.35-1.22C5.4 14.42 2.2 11.52 2.2 7.95 2.2 5.05 4.48 2.8 7.35 2.8c1.64 0 3.22.78 4.25 2 .17.2.43.2.6 0 1.03-1.22 2.61-2 4.25-2 2.87 0 5.15 2.25 5.15 5.15 0 3.57-3.2 6.47-8.45 11.23L12 20.4z"
      stroke="#FB7185"
      strokeWidth="1.8"
    />
    <path d="M12.5 5.5L10.5 10l3 2.5-2 5.5" stroke="#FFFFFF" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const CheckBadgeIcon: React.FC<IconProps> = ({ size = 18, color = '#34D399' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="12" cy="12" r="9" stroke={color} strokeWidth="2" />
    <path d="M8.5 12.2l2.3 2.3 4.7-4.8" stroke={color} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const MapChaptersIcon: React.FC<IconProps> = ({ size = 22, color = '#38BDF8' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M4 6l5.5-2 5 2 5.5-2v14l-5.5 2-5-2-5.5 2V6z" stroke={color} strokeWidth="1.9" strokeLinejoin="round" />
    <path d="M9.5 4v14M14.5 6v14" stroke={color} strokeWidth="1.6" strokeOpacity="0.6" />
  </svg>
);

export const CalendarDailyIcon: React.FC<IconProps> = ({ size = 22, color = '#A78BFA' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <rect x="4" y="5.5" width="16" height="14.5" rx="2.5" stroke={color} strokeWidth="1.9" />
    <path d="M8 3.5v3M16 3.5v3M4 10h16" stroke={color} strokeWidth="1.9" strokeLinecap="round" />
    <circle cx="12" cy="15" r="2" fill={color} />
  </svg>
);

export const GiftRewardIcon: React.FC<IconProps> = ({ size = 22, color = '#FBBF24' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <rect x="4" y="10" width="16" height="10" rx="2" stroke={color} strokeWidth="1.9" />
    <path d="M3 7h18v3H3V7z" stroke={color} strokeWidth="1.9" strokeLinejoin="round" />
    <path d="M12 7v13" stroke={color} strokeWidth="1.8" />
    <path d="M12 7c-1.5-2.6-4.2-2.6-4.2-.8 0 1.2 2 .8 4.2.8zm0 0c1.5-2.6 4.2-2.6 4.2-.8 0 1.2-2 .8-4.2.8z" stroke={color} strokeWidth="1.7" />
  </svg>
);

export const PaletteShopIcon: React.FC<IconProps> = ({ size = 22, color = '#34D399' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M12 3.5L19.5 7.8v8.4L12 20.5l-7.5-4.3V7.8L12 3.5z" stroke={color} strokeWidth="1.9" strokeLinejoin="round" />
    <path d="M12 12l7.5-4.2M12 12v8.5M12 12L4.5 7.8" stroke={color} strokeWidth="1.6" strokeOpacity="0.65" />
  </svg>
);

export const TrophyIcon: React.FC<IconProps> = ({ size = 20, color = '#FBBF24' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M7 4.5h10v5a5 5 0 0 1-10 0v-5z" stroke={color} strokeWidth="1.9" />
    <path d="M7 6.5H4.5a1.5 1.5 0 0 0-1.5 1.5v1a3 3 0 0 0 3 3h1M17 6.5h2.5a1.5 1.5 0 0 1 1.5 1.5v1a3 3 0 0 1-3 3h-1" stroke={color} strokeWidth="1.7" />
    <path d="M12 14.5v4.5M8.5 19.5h7" stroke={color} strokeWidth="1.9" strokeLinecap="round" />
  </svg>
);

export const ChartStatsIcon: React.FC<IconProps> = ({ size = 20, color = '#FB7185' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M5 19V13M12 19V5M19 19V9" stroke={color} strokeWidth="2.8" strokeLinecap="round" />
  </svg>
);

export const GuideBookIcon: React.FC<IconProps> = ({ size = 20, color = '#A78BFA' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="12" cy="12" r="9" stroke={color} strokeWidth="1.9" />
    <path d="M9.8 9.6a2.3 2.3 0 0 1 4.4.8c0 1.6-2.2 2-2.2 3.3M12 16.8v.2" stroke={color} strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const SoundIcon: React.FC<{ size?: number; enabled?: boolean }> = ({ size = 20, enabled = true }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M5 9.5h4l5-4v13l-5-4H5v-5z"
      stroke={enabled ? '#FFFFFF' : '#52525B'}
      strokeWidth="1.9"
      strokeLinejoin="round"
    />
    {enabled ? (
      <path d="M17.5 9a4.5 4.5 0 0 1 0 6" stroke="#38BDF8" strokeWidth="1.9" strokeLinecap="round" />
    ) : (
      <path d="M17 9.5l4 5m0-5l-4 5" stroke="#FB7185" strokeWidth="1.9" strokeLinecap="round" />
    )}
  </svg>
);

export const MusicIcon: React.FC<{ size?: number; enabled?: boolean }> = ({ size = 20, enabled = true }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M9 17.5V6.5l10-2v11" stroke={enabled ? '#FFFFFF' : '#52525B'} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="7" cy="17.5" r="2.3" stroke={enabled ? '#A78BFA' : '#52525B'} strokeWidth="1.8" />
    <circle cx="17" cy="15.5" r="2.3" stroke={enabled ? '#A78BFA' : '#52525B'} strokeWidth="1.8" />
    {!enabled && <path d="M4.5 4.5l15 15" stroke="#FB7185" strokeWidth="1.9" strokeLinecap="round" />}
  </svg>
);

export const HapticsIcon: React.FC<{ size?: number; enabled?: boolean }> = ({ size = 20, enabled = true }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <rect x="7.5" y="4" width="9" height="16" rx="2.2" stroke={enabled ? '#FFFFFF' : '#52525B'} strokeWidth="1.9" />
    {enabled ? (
      <path d="M4.5 8.5v7M19.5 8.5v7" stroke="#34D399" strokeWidth="1.9" strokeLinecap="round" />
    ) : (
      <path d="M4.5 4.5l15 15" stroke="#FB7185" strokeWidth="1.9" strokeLinecap="round" />
    )}
  </svg>
);

export const TargetIcon: React.FC<IconProps> = ({ size = 24, color = '#38BDF8' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="12" cy="12" r="8.5" stroke={color} strokeWidth="1.8" strokeOpacity="0.45" />
    <circle cx="12" cy="12" r="4.5" stroke={color} strokeWidth="1.8" />
    <circle cx="12" cy="12" r="1.8" fill={color} />
  </svg>
);

export const BlockStoneIcon: React.FC<IconProps> = ({ size = 24, color = '#FB7185' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <rect x="4" y="4" width="16" height="16" rx="3.5" stroke={color} strokeWidth="1.9" />
    <path d="M8.5 8.5l7 7m0-7l-7 7" stroke={color} strokeWidth="1.9" strokeLinecap="round" />
  </svg>
);

export const RocketGlyphIcon: React.FC<IconProps> = ({ size = 22, color = '#38BDF8' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M13 3L5 13h6l-1 8 9-11h-6V3z" stroke={color} strokeWidth="1.9" strokeLinejoin="round" />
  </svg>
);

export const DiamondGlyphIcon: React.FC<IconProps> = ({ size = 22, color = '#34D399' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M7 4.5h10l4 5-9 10.5L3 9.5l4-5z" stroke={color} strokeWidth="1.9" strokeLinejoin="round" />
  </svg>
);

export const CrownGlyphIcon: React.FC<IconProps> = ({ size = 22, color = '#FBBF24' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M3.5 17.5L5 7.5l4.5 4L12 5.5l2.5 6 4.5-4 1.5 10H3.5z" stroke={color} strokeWidth="1.9" strokeLinejoin="round" />
  </svg>
);

export const FlameGlyphIcon: React.FC<IconProps> = ({ size = 22, color = '#FB7185' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M12.5 3c.5 3.4 4.5 5.2 4.5 9.5a5 5 0 1 1-10 0c0-2.5 1.3-4.6 2.8-6.2.3 1.6 1.5 2.4 2.2 2.4-.5-2-.3-4 .5-5.7z" stroke={color} strokeWidth="1.9" strokeLinejoin="round" />
  </svg>
);

export const AchievementGlyph: React.FC<{ id: string; size?: number }> = ({ id, size = 22 }) => {
  switch (id) {
    case 'first_escape':
      return <RocketGlyphIcon size={size} color="#38BDF8" />;
    case 'perfectionist_10':
      return <StarIcon size={size} filled />;
    case 'chapter_1_clear':
      return <MapChaptersIcon size={size} color="#38BDF8" />;
    case 'chapter_2_clear':
      return <DiamondGlyphIcon size={size} color="#34D399" />;
    case 'chapter_3_clear':
      return <TrophyIcon size={size} color="#A78BFA" />;
    case 'chapter_4_clear':
      return <FlameGlyphIcon size={size} color="#FB7185" />;
    case 'grandmaster_500':
      return <CrownGlyphIcon size={size} color="#FBBF24" />;
    case 'daily_warrior':
      return <CalendarDailyIcon size={size} color="#A78BFA" />;
    case 'collector':
      return <PaletteShopIcon size={size} color="#34D399" />;
    default:
      return <TrophyIcon size={size} color="#FBBF24" />;
  }
};

export const OnboardingVisual: React.FC<{ step: number }> = ({ step }) => {
  if (step === 0) {
    return (
      <svg width="210" height="72" viewBox="0 0 210 72" fill="none" aria-hidden="true">
        <path d="M18 36h44m0 0l-10-10m10 10l-10 10" stroke="#38BDF8" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M84 36h40" stroke="rgba(255,255,255,0.22)" strokeWidth="2.5" strokeDasharray="5 6" strokeLinecap="round" />
        <path d="M146 36h44m0 0l-10-10m10 10l-10 10" stroke="#34D399" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (step === 1) {
    return (
      <svg width="210" height="72" viewBox="0 0 210 72" fill="none" aria-hidden="true">
        <path d="M40 52V20m0 0l-10 10m10-10l10 10" stroke="#38BDF8" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M93 24l24 24m0-24L93 48" stroke="#FB7185" strokeWidth="4" strokeLinecap="round" />
        <path d="M186 36h-32m0 0l10-10m-10 10l10 10" stroke="#A78BFA" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg width="210" height="72" viewBox="0 0 210 72" fill="none" aria-hidden="true">
      <g transform="translate(26, 20)"><StarIcon size={32} filled /></g>
      <g transform="translate(86, 12)"><StarIcon size={44} filled /></g>
      <g transform="translate(152, 20)"><StarIcon size={32} filled /></g>
    </svg>
  );
};
