import React from 'react';
import { CHAPTERS } from '../data/chapters';
import { BackIcon } from '../components/Icons';
import {
  getChapterCompletedCount,
  getCompletedLevelCount,
  getTotalStarsCount,
  PlayerSaveData,
} from '../storage/db';

interface StatsScreenProps {
  save: PlayerSaveData;
  onBack: () => void;
}

export const StatsScreen: React.FC<StatsScreenProps> = ({ save, onBack }) => {
  const completed = getCompletedLevelCount(save);
  const stars = getTotalStarsCount(save);
  const completedChapters = CHAPTERS.filter(
    (c) => getChapterCompletedCount(save, c.id) === 100
  ).length;

  const bestTimes = Object.values(save.levelProgress)
    .filter((p) => p.completed)
    .map((p) => p.bestTimeSec);
  const fastestTime = bestTimes.length > 0 ? Math.min(...bestTimes) : null;

  const formatDuration = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    if (mins === 0) return `${rem}s`;
    return `${mins}m ${rem}s`;
  };

  const statCards = [
    { label: 'Levels Completed', value: `${completed} / 500`, accent: '#38BDF8' },
    { label: 'Total Stars Earned', value: `${stars} / 1,500`, accent: '#FBBF24' },
    { label: '3-Star Perfects', value: `${save.stats.perfectLevels}`, accent: '#34D399' },
    { label: 'Completed Chapters', value: `${completedChapters} / 5`, accent: '#A78BFA' },
    { label: 'Total Moves Made', value: `${save.stats.totalMoves}`, accent: '#F472B6' },
    { label: 'Arrows Escaped', value: `${save.stats.totalArrowsCleared}`, accent: '#38BDF8' },
    { label: 'Fastest Clear', value: fastestTime !== null ? `${fastestTime}s` : '—', accent: '#34D399' },
    { label: 'Time Played', value: formatDuration(save.stats.totalTimePlayedSec), accent: '#FBBF24' },
  ];

  return (
    <div className="screen-enter" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <div className="top-bar">
        <button className="icon-circle-btn" onClick={onBack} aria-label="Back">
          <BackIcon />
        </button>
        <h2 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>Player Statistics</h2>
        <div style={{ width: 42 }} />
      </div>

      <div className="scroll-area" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          {statCards.map((st) => (
            <div key={st.label} className="glass-card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12, color: '#94A3B8', marginBottom: 6 }}>{st.label}</div>
              <div style={{ fontSize: 22, fontWeight: 900, color: st.accent }}>{st.value}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
