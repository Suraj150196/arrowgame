import React from 'react';
import { CHAPTERS } from '../data/chapters';
import { getChapterCompletedCount, PlayerSaveData } from '../storage/db';
import { BackIcon, LockIcon, StarIcon } from '../components/Icons';

interface LevelSelectScreenProps {
  chapterId: number;
  save: PlayerSaveData;
  onSelectLevel: (levelId: number) => void;
  onBack: () => void;
}

export const LevelSelectScreen: React.FC<LevelSelectScreenProps> = ({
  chapterId,
  save,
  onSelectLevel,
  onBack,
}) => {
  const chapter = CHAPTERS.find((c) => c.id === chapterId) ?? CHAPTERS[0];
  const chapterUnlocked =
    chapter.id === 1 || getChapterCompletedCount(save, chapter.id - 1) === 100;
  const levelIds = Array.from({ length: 100 }, (_, i) => chapter.startLevel + i);

  return (
    <div className="screen-enter" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <div className="top-bar">
        <button className="icon-circle-btn" onClick={onBack} aria-label="Back">
          <BackIcon />
        </button>
        <div style={{ textAlign: 'center' }}>
          <div className="font-display" style={{ fontSize: 17, fontWeight: 800 }}>{chapter.title}</div>
          <div style={{ fontSize: 11, color: '#71717A', fontWeight: 700 }}>
            Levels {chapter.startLevel}–{chapter.endLevel} • {chapter.difficulty}
          </div>
        </div>
        <div style={{ width: 42 }} />
      </div>

      <div className="scroll-area" style={{ paddingTop: 14 }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: 10,
          }}
        >
          {levelIds.map((id) => {
            const prog = save.levelProgress[id];
            const unlocked = chapterUnlocked && id <= save.highestUnlockedLevel;
            const isCurrent = id === save.currentLevel;

            return (
              <button
                key={id}
                disabled={!unlocked}
                onClick={() => unlocked && onSelectLevel(id)}
                style={{
                  minHeight: 60,
                  padding: '10px 6px',
                  borderRadius: 14,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  cursor: unlocked ? 'pointer' : 'not-allowed',
                  opacity: unlocked ? 1 : 0.32,
                  border: isCurrent
                    ? '1.5px solid #FFFFFF'
                    : prog?.completed
                    ? '1px solid rgba(52, 211, 153, 0.36)'
                    : '1px solid rgba(255, 255, 255, 0.1)',
                  background: isCurrent ? '#FFFFFF' : '#0B0B0E',
                  color: isCurrent ? '#000000' : '#FFFFFF',
                  transition: 'transform 0.14s ease',
                }}
              >
                <span className="font-mono-num" style={{ fontSize: 15, fontWeight: 700 }}>{id}</span>
                {unlocked ? (
                  <div style={{ display: 'flex', gap: 2 }}>
                    {[1, 2, 3].map((s) => (
                      <StarIcon
                        key={s}
                        size={11}
                        filled={(prog?.stars ?? 0) >= s}
                      />
                    ))}
                  </div>
                ) : (
                  <LockIcon size={13} color="#71717A" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
