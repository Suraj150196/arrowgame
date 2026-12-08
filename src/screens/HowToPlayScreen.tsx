import React from 'react';
import { Button } from '../components/Button';
import {
  BackIcon,
  BlockStoneIcon,
  HintIcon,
  StarIcon,
  TargetIcon,
} from '../components/Icons';

interface HowToPlayScreenProps {
  onReplayTutorial?: () => void;
  onBack: () => void;
}

export const HowToPlayScreen: React.FC<HowToPlayScreenProps> = ({ onReplayTutorial, onBack }) => {
  const rules = [
    {
      icon: <TargetIcon size={24} color="#38BDF8" />,
      title: 'Objective',
      body: 'Remove every arrow from the board by tapping arrows that have a completely clear path to the board edge.',
    },
    {
      icon: <BlockStoneIcon size={24} color="#FB7185" />,
      title: 'Collisions & Obstacles',
      body: 'If another arrow or a stone obstacle sits anywhere in front of an arrow along its pointing direction, it cannot escape yet.',
    },
    {
      icon: <HintIcon size={24} color="#A78BFA" />,
      title: 'Hints & Undo',
      body: 'Use Undo to step back to your exact previous board state. Use Hint to highlight an arrow that can safely exit right now.',
    },
    {
      icon: <StarIcon size={24} filled />,
      title: '3-Star Mastery',
      body: 'Clear a level with zero blocked taps and zero hints to earn all 3 stars and maximum coin rewards!',
    },
  ];

  return (
    <div className="screen-enter" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <div className="top-bar">
        <button className="icon-circle-btn" onClick={onBack} aria-label="Back">
          <BackIcon />
        </button>
        <h2 className="font-display" style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>How to Play</h2>
        <div style={{ width: 42 }} />
      </div>

      <div className="scroll-area" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div>
          {rules.map((r, idx) => (
            <div
              key={r.title}
              className="hairline-row stagger-item"
              style={{
                animationDelay: `${idx * 0.04}s`,
                alignItems: 'flex-start',
                justifyContent: 'flex-start',
                gap: 16,
                padding: '18px 4px',
                cursor: 'default',
              }}
            >
              <div style={{ flexShrink: 0, paddingTop: 2 }}>{r.icon}</div>
              <div>
                <div className="font-display" style={{ fontSize: 16, fontWeight: 800, marginBottom: 4 }}>{r.title}</div>
                <div style={{ fontSize: 13, color: '#A1A1AA', lineHeight: 1.6 }}>{r.body}</div>
              </div>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {onReplayTutorial && (
            <Button fullWidth size="lg" variant="glass" onClick={onReplayTutorial}>
              Replay Guided Tutorial
            </Button>
          )}
          <Button fullWidth size="lg" variant="primary" onClick={onBack}>
            Got It!
          </Button>
        </div>
      </div>
    </div>
  );
};
