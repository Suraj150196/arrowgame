import React from 'react';
import { Button } from '../components/Button';
import { BackIcon } from '../components/Icons';

interface HowToPlayScreenProps {
  onBack: () => void;
}

export const HowToPlayScreen: React.FC<HowToPlayScreenProps> = ({ onBack }) => {
  const rules = [
    {
      icon: '🎯',
      title: 'Objective',
      body: 'Remove every arrow from the board by tapping arrows that have a completely clear path to the board edge.',
    },
    {
      icon: '🚧',
      title: 'Collisions & Obstacles',
      body: 'If another arrow or a stone obstacle sits anywhere in front of an arrow along its pointing direction, it cannot escape yet.',
    },
    {
      icon: '💡',
      title: 'Hints & Undo',
      body: 'Use Undo to step back to your exact previous board state. Use Hint to highlight an arrow that can safely exit right now.',
    },
    {
      icon: '⭐',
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
        <h2 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>How to Play</h2>
        <div style={{ width: 42 }} />
      </div>

      <div className="scroll-area" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {rules.map((r) => (
          <div key={r.title} className="glass-card" style={{ padding: 16, display: 'flex', gap: 14 }}>
            <div style={{ fontSize: 28, lineHeight: 1 }}>{r.icon}</div>
            <div>
              <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 4 }}>{r.title}</div>
              <div style={{ fontSize: 13, color: '#CBD5E1', lineHeight: 1.55 }}>{r.body}</div>
            </div>
          </div>
        ))}

        <Button fullWidth size="lg" variant="primary" onClick={onBack} style={{ marginTop: 8 }}>
          Got It!
        </Button>
      </div>
    </div>
  );
};
