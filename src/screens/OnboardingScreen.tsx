import React, { useState } from 'react';
import { Button } from '../components/Button';
import { BrandLogo } from '../components/Icons';

interface OnboardingScreenProps {
  onComplete: () => void;
}

const SLIDES = [
  {
    badge: '01 • CORE MECHANIC',
    title: 'Clear the Path to Escape',
    body: 'Every arrow points in a fixed direction. Tap an arrow to slide it off the board — as long as its path to the edge is completely clear.',
    visual: '➡️  ⬜  ⬜  ✨',
  },
  {
    badge: '02 • TACTICAL DEPTH',
    title: 'Untangle Chains & Obstacles',
    body: 'Arrows block each other! Find the exact removal sequence, work around stone blockers, and use Hints or Undo whenever you need a fresh angle.',
    visual: '🔼  🧱  ◀️  🔽',
  },
  {
    badge: '03 • 500 VERIFIED PUZZLES',
    title: 'Earn Stars, Coins & Themes',
    body: 'Conquer 5 chapters from Beginner to Expert, complete Daily Challenges, and unlock gleaming 3D arrow skins and custom board themes.',
    visual: '⭐⭐⭐  🪙  🎨',
  },
];

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({ onComplete }) => {
  const [step, setStep] = useState(0);
  const slide = SLIDES[step];

  return (
    <div
      className="screen-enter"
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '28px 22px 32px',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <BrandLogo size={40} />
        <button
          onClick={onComplete}
          style={{
            background: 'none',
            border: 'none',
            color: '#94A3B8',
            fontWeight: 600,
            fontSize: 14,
            cursor: 'pointer',
          }}
        >
          Skip
        </button>
      </div>

      <div className="glass-card" style={{ padding: '32px 24px', textAlign: 'center' }}>
        <div
          style={{
            display: 'inline-block',
            padding: '5px 12px',
            borderRadius: 99,
            background: 'rgba(56, 189, 248, 0.14)',
            color: '#38BDF8',
            fontSize: 11,
            fontWeight: 800,
            letterSpacing: '0.12em',
            marginBottom: 18,
          }}
        >
          {slide.badge}
        </div>
        <div style={{ fontSize: 42, marginBottom: 18 }}>{slide.visual}</div>
        <h2 style={{ margin: '0 0 12px', fontSize: 23, fontWeight: 800 }}>{slide.title}</h2>
        <p style={{ margin: 0, fontSize: 15, lineHeight: 1.6, color: '#CBD5E1' }}>{slide.body}</p>
      </div>

      <div>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginBottom: 20 }}>
          {SLIDES.map((_, idx) => (
            <div
              key={idx}
              style={{
                width: idx === step ? 24 : 8,
                height: 8,
                borderRadius: 99,
                background: idx === step ? '#38BDF8' : 'rgba(148, 163, 184, 0.3)',
                transition: 'all 0.25s ease',
              }}
            />
          ))}
        </div>

        <Button
          fullWidth
          size="lg"
          variant={step === SLIDES.length - 1 ? 'emerald' : 'primary'}
          onClick={() => {
            if (step < SLIDES.length - 1) {
              setStep(step + 1);
            } else {
              onComplete();
            }
          }}
        >
          {step < SLIDES.length - 1 ? 'Continue' : 'Start Playing'}
        </Button>
      </div>
    </div>
  );
};
