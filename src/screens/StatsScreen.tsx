import React, { useMemo, useState } from 'react';
import { AvatarBadge } from '../components/AvatarBadge';
import { Button } from '../components/Button';
import {
  BackIcon,
  BrandLogo,
  ChartStatsIcon,
  CheckBadgeIcon,
  FlameGlyphIcon,
  PlayIcon,
  StarIcon,
  TargetIcon,
  TrophyIcon,
} from '../components/Icons';
import { BOARD_THEMES } from '../data/themes';
import {
  getCompletedLevelCount,
  getTotalStarsCount,
  LevelProgress,
  PlayerSaveData,
} from '../storage/db';
import {
  renderStatsCardPng,
  sharePlayerStats,
  ShareStatsPayload,
} from '../utils/shareStats';

interface StatsScreenProps {
  save: PlayerSaveData;
  onBack: () => void;
}

type RangeFilter = '10' | '25' | 'all';

function formatDuration(sec: number): string {
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const rem = Math.round(sec % 60);
  if (hrs > 0) return `${hrs}h ${mins}m`;
  if (mins === 0) return `${rem}s`;
  return `${mins}m ${rem}s`;
}

function buildSmoothPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cx = (p0.x + p1.x) / 2;
    d += ` C ${cx.toFixed(1)} ${p0.y.toFixed(1)}, ${cx.toFixed(1)} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  return d;
}

function getShareRank(completed: number): string {
  if (completed >= 200) return 'GRANDMASTER';
  if (completed >= 100) return 'TACTICIAN';
  if (completed >= 30) return 'PATHFINDER';
  if (completed >= 5) return 'NAVIGATOR';
  return 'INITIATE';
}

export const StatsScreen: React.FC<StatsScreenProps> = ({ save, onBack }) => {
  const [range, setRange] = useState<RangeFilter>('10');
  const [selectedLevel, setSelectedLevel] = useState<LevelProgress | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareTab, setShareTab] = useState<'trend' | 'stars'>('trend');
  const [shareSelectedLvl, setShareSelectedLvl] = useState<LevelProgress | null>(null);
  const [shareStatus, setShareStatus] = useState<string | null>(null);

  const completedLevels = useMemo(
    () =>
      Object.values(save.levelProgress)
        .filter((p) => p.completed)
        .sort((a, b) => a.levelId - b.levelId),
    [save.levelProgress]
  );

  const completed = getCompletedLevelCount(save);
  const stars = getTotalStarsCount(save);

  const bestTimes = completedLevels.map((p) => p.bestTimeSec);
  const fastestTime = bestTimes.length > 0 ? Math.min(...bestTimes) : null;

  const avgMoves =
    completedLevels.length > 0
      ? (completedLevels.reduce((s, p) => s + p.bestMoves, 0) / completedLevels.length).toFixed(1)
      : '—';
  const avgTimeSec =
    completedLevels.length > 0
      ? Math.round(completedLevels.reduce((s, p) => s + p.bestTimeSec, 0) / completedLevels.length)
      : null;

  const threeStarCount = completedLevels.filter((p) => p.stars === 3).length;
  const twoStarCount = completedLevels.filter((p) => p.stars === 2).length;
  const oneStarCount = completedLevels.filter((p) => p.stars === 1).length;

  const playerRank = getShareRank(completed);
  const skillRating = save.skillProfile?.playerSkillRating ?? 1000;
  const activeTheme =
    BOARD_THEMES.find((t) => t.id === save.activeThemeId) ?? BOARD_THEMES[0];

  const sharePayload: ShareStatsPayload = {
    playerName: save.playerName || 'Player #001',
    rank: playerRank,
    currentLevel: save.currentLevel,
    skillRating,
    completedCount: completed,
    totalStars: stars,
    perfectLevels: save.stats.perfectLevels,
    fastestTimeSec: fastestTime,
    avgMoves,
    timePlayedText: formatDuration(save.stats.totalTimePlayedSec),
    threeStarCount,
    twoStarCount,
    oneStarCount,
    recentLevels: completedLevels.slice(-10),
    theme: activeTheme,
  };

  const handleShare = async () => {
    const res = await sharePlayerStats(sharePayload);
    if (res === 'native' || res === 'web-file' || res === 'web-text') {
      setShareStatus('Share sheet opened!');
      window.setTimeout(() => setShareStatus(null), 2400);
    } else if (res === 'copied') {
      setShareStatus('Stats copied to clipboard!');
      window.setTimeout(() => setShareStatus(null), 2600);
    }
  };

  const handleDownloadPng = async () => {
    const blob = await renderStatsCardPng(sharePayload);
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `arrow-escape-stats-L${save.currentLevel}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setShareStatus('Stats Card PNG downloaded!');
    window.setTimeout(() => setShareStatus(null), 2400);
  };

  const chartData = useMemo(() => {
    if (range === '10') return completedLevels.slice(-10);
    if (range === '25') return completedLevels.slice(-25);
    return completedLevels;
  }, [completedLevels, range]);

  const activePoint =
    selectedLevel && chartData.some((d) => d.levelId === selectedLevel.levelId)
      ? selectedLevel
      : chartData[chartData.length - 1] ?? null;

  const kpis = [
    {
      label: 'Levels Completed',
      value: `${completed}`,
      accent: 'var(--theme-accent)',
      icon: <TargetIcon size={15} color="var(--theme-accent)" />,
    },
    {
      label: 'Total Stars Earned',
      value: `${stars}`,
      accent: '#FBBF24',
      icon: <StarIcon size={15} filled />,
    },
    {
      label: '3-Star Perfects',
      value: `${save.stats.perfectLevels}`,
      accent: '#34D399',
      icon: <TrophyIcon size={15} color="#34D399" />,
    },
    {
      label: 'Skill Rating',
      value: `${save.skillProfile?.playerSkillRating ?? 1000}`,
      accent: '#A78BFA',
      icon: <ChartStatsIcon size={15} color="#A78BFA" />,
    },
    {
      label: 'Total Moves Made',
      value: `${save.stats.totalMoves}`,
      accent: '#FB7185',
      icon: <PlayIcon size={14} color="#FB7185" />,
    },
    {
      label: 'Arrows Escaped',
      value: `${save.stats.totalArrowsCleared}`,
      accent: '#38BDF8',
      icon: <FlameGlyphIcon size={15} color="#38BDF8" />,
    },
    {
      label: 'Fastest Clear',
      value: fastestTime !== null ? `${fastestTime}s` : '—',
      accent: '#34D399',
      icon: <FlameGlyphIcon size={15} color="#34D399" />,
    },
    {
      label: 'Time Played',
      value: formatDuration(save.stats.totalTimePlayedSec),
      accent: '#FBBF24',
      icon: <ChartStatsIcon size={15} color="#FBBF24" />,
    },
  ];

  // SVG line chart geometry
  const W = 320;
  const H = 148;
  const PAD_L = 26;
  const PAD_R = 14;
  const PAD_T = 14;
  const PAD_B = 24;
  const plotW = W - PAD_L - PAD_R;
  const plotH = H - PAD_T - PAD_B;

  const points = chartData.map((d, idx) => {
    const x =
      chartData.length === 1
        ? PAD_L + plotW / 2
        : PAD_L + (idx / (chartData.length - 1)) * plotW;
    const y = PAD_T + ((3 - d.stars) / 2) * plotH;
    return { x, y, item: d };
  });

  const linePath = buildSmoothPath(points);
  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${PAD_T + plotH} L ${points[0].x.toFixed(1)} ${PAD_T + plotH} Z`
      : '';

  // Donut geometry
  const R = 42;
  const C = 2 * Math.PI * R;
  const totalDist = threeStarCount + twoStarCount + oneStarCount;
  const seg3 = totalDist > 0 ? (threeStarCount / totalDist) * C : 0;
  const seg2 = totalDist > 0 ? (twoStarCount / totalDist) * C : 0;
  const seg1 = totalDist > 0 ? (oneStarCount / totalDist) * C : 0;

  return (
    <div className="screen-enter" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <div className="top-bar">
        <button className="icon-circle-btn" onClick={onBack} aria-label="Back">
          <BackIcon />
        </button>
        <h2 className="font-display" style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>Statistics</h2>
        <button
          type="button"
          className="icon-circle-btn"
          onClick={() => {
            setShareStatus(null);
            setShareOpen(true);
          }}
          aria-label="Share statistics"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="18" cy="5.5" r="2.5" stroke="#FFFFFF" strokeWidth="1.9" />
            <circle cx="6" cy="12" r="2.5" stroke="#FFFFFF" strokeWidth="1.9" />
            <circle cx="18" cy="18.5" r="2.5" stroke="#FFFFFF" strokeWidth="1.9" />
            <path d="M8.3 10.8l7.4-4.1M8.3 13.2l7.4 4.1" stroke="#FFFFFF" strokeWidth="1.9" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      <div className="scroll-area" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {/* 8 KPI Cards (2-column grid) */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 10,
          }}
        >
          {kpis.map((kpi, idx) => (
            <div
              key={kpi.label}
              className="glass-card stagger-item"
              style={{
                animationDelay: `${idx * 0.025}s`,
                padding: '12px 13px',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                {kpi.icon}
                <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)' }}>
                  {kpi.label}
                </span>
              </div>
              <div
                className="font-mono-num"
                style={{ fontSize: 20, fontWeight: 800, color: kpi.accent, lineHeight: 1.1 }}
              >
                {kpi.value}
              </div>
            </div>
          ))}
        </div>

        {/* Level Progress Chart */}
        <div className="glass-surface" style={{ padding: '14px 14px 12px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
            <div>
              <div className="font-display" style={{ fontSize: 15, fontWeight: 800 }}>Level Progress</div>
              <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Star performance per level</div>
            </div>

            <div
              style={{
                display: 'inline-flex',
                gap: 4,
                padding: 3,
                borderRadius: 10,
                background: 'rgba(0,0,0,0.28)',
                border: '1px solid var(--theme-glass-border)',
              }}
            >
              {([
                { id: '10', label: 'Last 10' },
                { id: '25', label: 'Last 25' },
                { id: 'all', label: 'All' },
              ] as const).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setRange(opt.id)}
                  style={{
                    border: 'none',
                    borderRadius: 7,
                    padding: '4px 8px',
                    fontSize: 11,
                    fontWeight: 700,
                    cursor: 'pointer',
                    background: range === opt.id ? 'var(--theme-accent)' : 'transparent',
                    color: range === opt.id ? '#09090B' : 'var(--text-secondary)',
                    transition: 'background 0.18s ease, color 0.18s ease',
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {chartData.length === 0 ? (
            <div style={{ padding: '24px 12px', textAlign: 'center', fontSize: 12, color: 'var(--text-secondary)' }}>
              Complete your first level to see star progression here.
            </div>
          ) : (
            <>
              <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block', touchAction: 'manipulation' }}>
                <defs>
                  <linearGradient id="statsLineFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--theme-accent)" stopOpacity="0.28" />
                    <stop offset="100%" stopColor="var(--theme-accent)" stopOpacity="0" />
                  </linearGradient>
                </defs>

                {[3, 2, 1].map((starVal) => {
                  const y = PAD_T + ((3 - starVal) / 2) * plotH;
                  return (
                    <g key={starVal}>
                      <line
                        x1={PAD_L}
                        y1={y}
                        x2={W - PAD_R}
                        y2={y}
                        stroke="rgba(255,255,255,0.08)"
                        strokeDasharray="3 4"
                      />
                      <text
                        x={PAD_L - 6}
                        y={y + 3.5}
                        textAnchor="end"
                        fill="var(--text-muted)"
                        fontSize="10"
                        fontFamily="var(--font-mono)"
                      >
                        {starVal}★
                      </text>
                    </g>
                  );
                })}

                {areaPath && <path d={areaPath} fill="url(#statsLineFill)" />}
                {linePath && (
                  <path
                    d={linePath}
                    fill="none"
                    stroke="var(--theme-accent)"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                )}

                {points.map((pt) => {
                  const isActive = activePoint?.levelId === pt.item.levelId;
                  return (
                    <g
                      key={pt.item.levelId}
                      style={{ cursor: 'pointer' }}
                      onClick={() => setSelectedLevel(pt.item)}
                    >
                      <circle cx={pt.x} cy={pt.y} r={12} fill="transparent" />
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isActive ? 5 : 3.2}
                        fill={pt.item.stars === 3 ? '#34D399' : pt.item.stars === 2 ? '#FBBF24' : '#FB7185'}
                        stroke="#09090B"
                        strokeWidth="1.5"
                      />
                    </g>
                  );
                })}

                {/* X-axis first & last labels */}
                <text
                  x={PAD_L}
                  y={H - 5}
                  textAnchor="start"
                  fill="var(--text-muted)"
                  fontSize="10"
                  fontFamily="var(--font-mono)"
                >
                  L{chartData[0].levelId}
                </text>
                {chartData.length > 1 && (
                  <text
                    x={W - PAD_R}
                    y={H - 5}
                    textAnchor="end"
                    fill="var(--text-muted)"
                    fontSize="10"
                    fontFamily="var(--font-mono)"
                  >
                    L{chartData[chartData.length - 1].levelId}
                  </text>
                )}
              </svg>

              {activePoint && (
                <div
                  className="glass-card"
                  style={{
                    padding: '9px 12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: 12,
                  }}
                >
                  <span className="font-display" style={{ fontWeight: 700 }}>
                    Level {activePoint.levelId}
                  </span>
                  <span className="font-mono-num" style={{ color: '#FBBF24', fontWeight: 700 }}>
                    {'★'.repeat(activePoint.stars)}
                  </span>
                  <span className="font-mono-num" style={{ color: 'var(--text-secondary)' }}>
                    {activePoint.bestMoves} moves • {activePoint.bestTimeSec}s
                  </span>
                </div>
              )}
            </>
          )}
        </div>

        {/* Star Distribution Donut + Performance Panel */}
        <div className="glass-surface" style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="font-display" style={{ fontSize: 15, fontWeight: 800 }}>Star Distribution</div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            <div style={{ position: 'relative', width: 108, height: 108, flexShrink: 0 }}>
              <svg width="108" height="108" viewBox="0 0 108 108">
                <circle
                  cx="54"
                  cy="54"
                  r={R}
                  fill="none"
                  stroke="rgba(255,255,255,0.08)"
                  strokeWidth="12"
                />
                {totalDist > 0 && (
                  <>
                    <circle
                      cx="54"
                      cy="54"
                      r={R}
                      fill="none"
                      stroke="#34D399"
                      strokeWidth="12"
                      strokeDasharray={`${seg3} ${C}`}
                      strokeDashoffset={0}
                      transform="rotate(-90 54 54)"
                    />
                    <circle
                      cx="54"
                      cy="54"
                      r={R}
                      fill="none"
                      stroke="#FBBF24"
                      strokeWidth="12"
                      strokeDasharray={`${seg2} ${C}`}
                      strokeDashoffset={-seg3}
                      transform="rotate(-90 54 54)"
                    />
                    <circle
                      cx="54"
                      cy="54"
                      r={R}
                      fill="none"
                      stroke="#FB7185"
                      strokeWidth="12"
                      strokeDasharray={`${seg1} ${C}`}
                      strokeDashoffset={-(seg3 + seg2)}
                      transform="rotate(-90 54 54)"
                    />
                  </>
                )}
              </svg>
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <span className="font-mono-num" style={{ fontSize: 18, fontWeight: 800, lineHeight: 1 }}>
                  {stars}
                </span>
                <span style={{ fontSize: 10, color: 'var(--text-secondary)', fontWeight: 600 }}>
                  Stars
                </span>
              </div>
            </div>

            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[
                { label: '3-Star Perfect', count: threeStarCount, color: '#34D399' },
                { label: '2-Star Clear', count: twoStarCount, color: '#FBBF24' },
                { label: '1-Star Clear', count: oneStarCount, color: '#FB7185' },
              ].map((row) => (
                <div key={row.label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ width: 8, height: 8, borderRadius: 99, background: row.color }} />
                    <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>{row.label}</span>
                  </div>
                  <span className="font-mono-num" style={{ fontWeight: 700 }}>{row.count}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Performance Panel */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 10,
              paddingTop: 10,
              borderTop: '1px solid var(--theme-glass-border)',
            }}
          >
            <div>
              <div style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>Average Moves</div>
              <div className="font-mono-num" style={{ fontSize: 18, fontWeight: 800, marginTop: 2 }}>
                {avgMoves}
              </div>
            </div>
            <div>
              <div style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>Average Clear Time</div>
              <div className="font-mono-num" style={{ fontSize: 18, fontWeight: 800, marginTop: 2 }}>
                {avgTimeSec !== null ? `${avgTimeSec}s` : '—'}
              </div>
            </div>
          </div>
        </div>
        {/* Share Card Trigger */}
        <Button fullWidth size="md" variant="primary" onClick={() => { setShareStatus(null); setShareOpen(true); }}>
          Share My Stats Card
        </Button>
      </div>

      {shareOpen && (
        <div className="modal-backdrop" onClick={() => setShareOpen(false)}>
          <div
            className="mono-panel modal-panel"
            style={{
              maxWidth: 400,
              maxHeight: '90dvh',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
              padding: 18,
              background: `radial-gradient(circle at 50% 0%, rgba(var(--theme-accent-rgb), 0.14), transparent 55%), var(--theme-panel-bg)`,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Brand Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                <BrandLogo size={30} />
                <div>
                  <div style={{ fontSize: 11, fontWeight: 900, letterSpacing: '0.14em', color: '#FFFFFF' }}>
                    ARROW ESCAPE
                  </div>
                  <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.18em', color: 'var(--theme-accent)' }}>
                    ULTIMATE
                  </div>
                </div>
              </div>
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 800,
                  letterSpacing: '0.1em',
                  padding: '4px 10px',
                  borderRadius: 999,
                  background: 'rgba(var(--theme-accent-rgb), 0.14)',
                  border: '1px solid rgba(var(--theme-accent-rgb), 0.28)',
                  color: 'var(--theme-accent)',
                }}
              >
                {playerRank}
              </span>
            </div>

            {/* Player Identity Showcase */}
            <div
              className="glass-surface"
              style={{
                padding: '12px 14px',
                display: 'flex',
                alignItems: 'center',
                gap: 12,
              }}
            >
              <AvatarBadge avatarId={save.activeAvatarId} size={52} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  className="font-display"
                  style={{
                    fontSize: 19,
                    fontWeight: 900,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {save.playerName || 'Player #001'}
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                  Level <strong className="font-mono-num" style={{ color: '#FFFFFF' }}>{save.currentLevel}</strong> • Skill Rating{' '}
                  <strong className="font-mono-num" style={{ color: 'var(--theme-accent)' }}>{skillRating}</strong>
                </div>
              </div>
            </div>

            {/* Interactive Graph Card */}
            <div className="glass-surface" style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <span className="font-display" style={{ fontSize: 13, fontWeight: 800 }}>
                  {shareTab === 'trend' ? 'Performance Trend' : 'Star Breakdown'}
                </span>
                <div
                  style={{
                    display: 'inline-flex',
                    gap: 3,
                    padding: 3,
                    borderRadius: 9,
                    background: 'rgba(0,0,0,0.34)',
                    border: '1px solid var(--theme-glass-border)',
                  }}
                >
                  {([
                    { id: 'trend', label: 'Trend' },
                    { id: 'stars', label: 'Stars' },
                  ] as const).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setShareTab(t.id)}
                      style={{
                        border: 'none',
                        borderRadius: 6,
                        padding: '4px 9px',
                        fontSize: 10,
                        fontWeight: 700,
                        cursor: 'pointer',
                        background: shareTab === t.id ? 'var(--theme-accent)' : 'transparent',
                        color: shareTab === t.id ? '#09090B' : 'var(--text-secondary)',
                        transition: 'background 0.18s ease, color 0.18s ease',
                      }}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {shareTab === 'trend' ? (
                completedLevels.length === 0 ? (
                  <div key="share-trend-empty" className="tab-panel-enter" style={{ fontSize: 11, color: 'var(--text-secondary)', textAlign: 'center', padding: '14px 0' }}>
                    Complete a level to view your live graph.
                  </div>
                ) : (
                  (() => {
                    const mini = completedLevels.slice(-8);
                    const activeMini =
                      shareSelectedLvl && mini.some((m) => m.levelId === shareSelectedLvl.levelId)
                        ? shareSelectedLvl
                        : mini[mini.length - 1];
                    const MW = 290;
                    const MH = 96;
                    const MPL = 22;
                    const MPR = 12;
                    const MPT = 12;
                    const MPB = 16;
                    const mPts = mini.map((m, idx) => ({
                      x: mini.length === 1 ? MW / 2 : MPL + (idx / (mini.length - 1)) * (MW - MPL - MPR),
                      y: MPT + ((3 - m.stars) / 2) * (MH - MPT - MPB),
                      item: m,
                    }));
                    const mPath = buildSmoothPath(mPts);
                    const mArea =
                      mPts.length > 1
                        ? `${mPath} L ${mPts[mPts.length - 1].x.toFixed(1)} ${MH - MPB} L ${mPts[0].x.toFixed(1)} ${MH - MPB} Z`
                        : '';
                    return (
                      <div key="share-trend" className="tab-panel-enter">
                        <svg viewBox={`0 0 ${MW} ${MH}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
                          <defs>
                            <linearGradient id="shareMiniFill" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="var(--theme-accent)" stopOpacity="0.28" />
                              <stop offset="100%" stopColor="var(--theme-accent)" stopOpacity="0" />
                            </linearGradient>
                          </defs>
                          {[3, 2, 1].map((s) => {
                            const gy = MPT + ((3 - s) / 2) * (MH - MPT - MPB);
                            return (
                              <g key={s}>
                                <line x1={MPL} y1={gy} x2={MW - MPR} y2={gy} stroke="rgba(255,255,255,0.07)" strokeDasharray="3 4" />
                                <text x={MPL - 5} y={gy + 3} textAnchor="end" fill="var(--text-muted)" fontSize="8.5" fontFamily="var(--font-mono)">
                                  {s}★
                                </text>
                              </g>
                            );
                          })}
                          {mArea && <path d={mArea} fill="url(#shareMiniFill)" />}
                          {mPath && (
                            <path d={mPath} fill="none" stroke="var(--theme-accent)" strokeWidth="2.4" strokeLinecap="round" />
                          )}
                          {mPts.map((pt) => {
                            const sel = activeMini?.levelId === pt.item.levelId;
                            return (
                              <g key={pt.item.levelId} style={{ cursor: 'pointer' }} onClick={() => setShareSelectedLvl(pt.item)}>
                                <circle cx={pt.x} cy={pt.y} r={12} fill="transparent" />
                                <circle
                                  cx={pt.x}
                                  cy={pt.y}
                                  r={sel ? 5.2 : 3.4}
                                  fill={pt.item.stars === 3 ? '#34D399' : pt.item.stars === 2 ? '#FBBF24' : '#FB7185'}
                                  stroke="#09090B"
                                  strokeWidth="1.5"
                                />
                              </g>
                            );
                          })}
                        </svg>
                        {activeMini && (
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              fontSize: 11,
                              padding: '6px 10px',
                              borderRadius: 10,
                              background: 'rgba(0,0,0,0.28)',
                              marginTop: 4,
                            }}
                          >
                            <span style={{ fontWeight: 700, color: '#FFFFFF' }}>Level {activeMini.levelId}</span>
                            <span style={{ color: '#FBBF24', letterSpacing: 1 }}>{'★'.repeat(activeMini.stars)}</span>
                            <span className="font-mono-num" style={{ color: 'var(--text-secondary)' }}>
                              {activeMini.bestMoves} moves • {activeMini.bestTimeSec}s
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })()
                )
              ) : (
                <div key="share-stars" className="tab-panel-enter" style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: '4px 0' }}>
                  <div style={{ height: 12, borderRadius: 99, overflow: 'hidden', display: 'flex', background: 'rgba(255,255,255,0.08)' }}>
                    {totalDist > 0 && (
                      <>
                        <div style={{ width: `${(threeStarCount / totalDist) * 100}%`, background: '#34D399' }} />
                        <div style={{ width: `${(twoStarCount / totalDist) * 100}%`, background: '#FBBF24' }} />
                        <div style={{ width: `${(oneStarCount / totalDist) * 100}%`, background: '#FB7185' }} />
                      </>
                    )}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6, textAlign: 'center' }}>
                    {[
                      { label: '3★ Perfect', count: threeStarCount, color: '#34D399' },
                      { label: '2★ Clear', count: twoStarCount, color: '#FBBF24' },
                      { label: '1★ Clear', count: oneStarCount, color: '#FB7185' },
                    ].map((s) => (
                      <div key={s.label} style={{ padding: '6px 4px', borderRadius: 10, background: 'rgba(0,0,0,0.24)' }}>
                        <div className="font-mono-num" style={{ fontSize: 15, fontWeight: 800, color: s.color }}>{s.count}</div>
                        <div style={{ fontSize: 10, color: 'var(--text-secondary)', fontWeight: 600 }}>{s.label}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Clean 3x2 Highlight Metrics */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, textAlign: 'center' }}>
              {[
                { label: 'Cleared', value: `${completed}` },
                { label: 'Stars', value: `${stars}` },
                { label: 'Perfects', value: `${save.stats.perfectLevels}` },
                { label: 'Fastest', value: fastestTime !== null ? `${fastestTime}s` : '—' },
                { label: 'Avg Moves', value: `${avgMoves}` },
                { label: 'Played', value: formatDuration(save.stats.totalTimePlayedSec) },
              ].map((item) => (
                <div
                  key={item.label}
                  style={{
                    padding: '9px 6px',
                    borderRadius: 12,
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px solid rgba(255,255,255,0.07)',
                  }}
                >
                  <div className="font-mono-num" style={{ fontSize: 15, fontWeight: 800, color: 'var(--theme-accent)' }}>
                    {item.value}
                  </div>
                  <div style={{ fontSize: 10, color: 'var(--text-secondary)', fontWeight: 600, marginTop: 2 }}>{item.label}</div>
                </div>
              ))}
            </div>

            {shareStatus && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontSize: 12, fontWeight: 700, color: '#34D399', textAlign: 'center' }}>
                <CheckBadgeIcon size={15} color="#34D399" />
                <span>{shareStatus}</span>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 8 }}>
              <Button fullWidth size="md" variant="amber" onClick={handleShare}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <circle cx="18" cy="5.5" r="2.5" stroke="#09090B" strokeWidth="2.1" />
                  <circle cx="6" cy="12" r="2.5" stroke="#09090B" strokeWidth="2.1" />
                  <circle cx="18" cy="18.5" r="2.5" stroke="#09090B" strokeWidth="2.1" />
                  <path d="M8.3 10.8l7.4-4.1M8.3 13.2l7.4 4.1" stroke="#09090B" strokeWidth="2.1" strokeLinecap="round" />
                </svg>
                <span>Share with Friends</span>
              </Button>
              <Button size="md" variant="glass" onClick={handleDownloadPng}>
                Save PNG
              </Button>
            </div>
            <Button fullWidth size="sm" variant="glass" onClick={() => setShareOpen(false)}>
              Close
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
