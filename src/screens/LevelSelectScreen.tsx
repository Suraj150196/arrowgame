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
          <div style={{ fontSize: 16, fontWeight: 800 }}>{chapter.title}</div>
          <div style={{ fontSize: 11, color: chapter.accentColor, fontWeight: 700 }}>
            Levels {chapter.startLevel}–{chapter.endLevel} • {chapter.difficulty}
          </div>
        </div>
        <div style={{ width: 42 }} />
      </div>

      <div className="scroll-area">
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
                className="glass-card"
                style={{
                  padding: '12px 6px',
                  borderRadius: 16,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  cursor: unlocked ? 'pointer' : 'not-allowed',
                  opacity: unlocked ? 1 : 0.45,
                  borderColor: isCurrent
                    ? '#38BDF8'
                    : prog?.completed
                    ? 'rgba(52, 211, 153, 0.35)'
                    : 'rgba(148, 163, 184, 0.16)',
                  background: isCurrent
                    ? 'rgba(56, 189, 248, 0.2)'
                    : 'rgba(20, 29, 60, 0.82)',
                  color: '#F8FAFC',
                }}
              >
                <span style={{ fontSize: 16, fontWeight: 800 }}>{id}</span>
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
                  <LockIcon size={13} color="#94A3B8" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
