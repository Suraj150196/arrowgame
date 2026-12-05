import React from 'react';
import { CHAPTERS } from '../data/chapters';
import { getChapterCompletedCount, PlayerSaveData } from '../storage/db';
import { BackIcon, LockIcon } from '../components/Icons';

interface ChapterSelectScreenProps {
  save: PlayerSaveData;
  onSelectChapter: (chapterId: number) => void;
  onBack: () => void;
}

export const ChapterSelectScreen: React.FC<ChapterSelectScreenProps> = ({
  save,
  onSelectChapter,
  onBack,
}) => {
  return (
    <div className="screen-enter" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <div className="top-bar">
        <button className="icon-circle-btn" onClick={onBack} aria-label="Back">
          <BackIcon />
        </button>
        <h2 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>Select Chapter</h2>
        <div style={{ width: 42 }} />
      </div>

      <div className="scroll-area" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {CHAPTERS.map((ch) => {
          const cleared = getChapterCompletedCount(save, ch.id);
          const unlocked =
            ch.id === 1 || getChapterCompletedCount(save, ch.id - 1) === 100;

          return (
            <button
              key={ch.id}
              onClick={() => unlocked && onSelectChapter(ch.id)}
              className="glass-card"
              style={{
                padding: 18,
                textAlign: 'left',
                cursor: unlocked ? 'pointer' : 'not-allowed',
                opacity: unlocked ? 1 : 0.6,
                borderColor: unlocked ? 'rgba(148,163,184,0.22)' : 'rgba(148,163,184,0.1)',
                color: '#F8FAFC',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span
                  style={{
                    padding: '4px 10px',
                    borderRadius: 99,
                    fontSize: 11,
                    fontWeight: 800,
                    background: ch.gradient,
                    color: '#0B1021',
                  }}
                >
                  CHAPTER {ch.id} • {ch.difficulty.toUpperCase()}
                </span>
                {unlocked ? (
                  <span style={{ fontSize: 13, fontWeight: 700, color: ch.accentColor }}>
                    {cleared} / 100
                  </span>
                ) : (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, color: '#94A3B8' }}>
                    <LockIcon size={14} /> Reach Lv {ch.startLevel}
                  </span>
                )}
              </div>

              <div>
                <div style={{ fontSize: 18, fontWeight: 800 }}>{ch.title}</div>
                <div style={{ fontSize: 13, color: '#94A3B8', marginTop: 2 }}>{ch.description}</div>
              </div>

              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{
                    width: `${cleared}%`,
                    background: ch.gradient,
                  }}
                />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
