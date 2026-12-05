import React, { useState } from 'react';
import { Button } from '../components/Button';
import { BrandLogo, OnboardingVisual } from '../components/Icons';

interface OnboardingScreenProps {
  onComplete: () => void;
}

const SLIDES = [
  {
    badge: '01 • CORE MECHANIC',
    title: 'Clear the Path to Escape',
    body: 'Every arrow points in a fixed direction. Tap an arrow to slide it off the board — as long as its path to the edge is completely clear.',
  },
  {
    badge: '02 • TACTICAL DEPTH',
    title: 'Untangle Chains & Obstacles',
    body: 'Arrows block each other! Find the exact removal sequence, work around stone blockers, and use Hints or Undo whenever you need a fresh angle.',
  },
  {
    badge: '03 • 500 VERIFIED PUZZLES',
    title: 'Earn Stars, Coins & Themes',
    body: 'Conquer 5 chapters from Beginner to Expert, complete Daily Challenges, and unlock gleaming 3D arrow skins and custom board themes.',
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
        padding: '24px 20px 28px',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <BrandLogo size={42} />
        <button
          onClick={onComplete}
          style={{
            background: 'transparent',
            border: '1px solid rgba(255, 255, 255, 0.14)',
            borderRadius: 999,
            padding: '8px 16px',
            minHeight: 40,
            color: '#A1A1AA',
            fontWeight: 700,
            fontSize: 13,
            cursor: 'pointer',
          }}
        >
          Skip
        </button>
      </div>

      <div key={step} className="screen-enter" style={{ padding: '16px 4px', textAlign: 'center' }}>
        <div
          style={{
            fontSize: 11,
            fontWeight: 800,
            letterSpacing: '0.18em',
            color: '#A1A1AA',
            marginBottom: 24,
          }}
        >
          {slide.badge}
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 28 }}>
          <OnboardingVisual step={step} />
        </div>
        <h2 className="font-display" style={{ margin: '0 0 12px', fontSize: 25, fontWeight: 900, letterSpacing: '-0.025em' }}>
          {slide.title}
        </h2>
        <p style={{ margin: 0, fontSize: 14, lineHeight: 1.65, color: '#A1A1AA' }}>{slide.body}</p>
      </div>

      <div>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginBottom: 20 }}>
          {SLIDES.map((_, idx) => (
            <div
              key={idx}
              style={{
                width: idx === step ? 26 : 8,
                height: 6,
                borderRadius: 99,
                background: idx === step ? '#FFFFFF' : 'rgba(255, 255, 255, 0.2)',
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
