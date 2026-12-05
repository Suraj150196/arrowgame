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
        <h2 className="font-display" style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>Chapters</h2>
        <div style={{ width: 42 }} />
      </div>

      <div className="scroll-area" style={{ display: 'flex', flexDirection: 'column' }}>
        {CHAPTERS.map((ch, idx) => {
          const cleared = getChapterCompletedCount(save, ch.id);
          const unlocked =
            ch.id === 1 || getChapterCompletedCount(save, ch.id - 1) === 100;

          return (
            <button
              key={ch.id}
              disabled={!unlocked}
              onClick={() => unlocked && onSelectChapter(ch.id)}
              className="hairline-row stagger-item"
              style={{
                animationDelay: `${idx * 0.04}s`,
                flexDirection: 'column',
                alignItems: 'stretch',
                gap: 10,
                padding: '18px 4px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 800,
                    letterSpacing: '0.12em',
                    color: unlocked ? ch.accentColor : '#52525B',
                  }}
                >
                  CHAPTER {ch.id} • {ch.difficulty.toUpperCase()}
                </span>
                {unlocked ? (
                  <span className="font-mono-num" style={{ fontSize: 13, fontWeight: 700, color: '#FFFFFF' }}>
                    {cleared} / 100
                  </span>
                ) : (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, color: '#71717A' }}>
                    <LockIcon size={14} /> Reach Lv {ch.startLevel}
                  </span>
                )}
              </div>

              <div>
                <div className="font-display" style={{ fontSize: 19, fontWeight: 800 }}>{ch.title}</div>
                <div style={{ fontSize: 13, color: '#71717A', marginTop: 2 }}>{ch.description}</div>
              </div>

              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{
                    width: `${cleared}%`,
                    background: unlocked ? ch.accentColor : '#3F3F46',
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
