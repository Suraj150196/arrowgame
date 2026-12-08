import React, { useEffect, useRef } from 'react';

interface ThemeBackdropEffectsProps {
  themeId: string;
  enabled: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
  color: string;
}

function getThemeColors(themeId: string): string[] {
  switch (themeId) {
    case 'forest_canopy':
      return ['#4ADE80', '#22C55E', '#86EFAC'];
    case 'ocean_abyss':
      return ['#38BDF8', '#22D3EE', '#BAE6FD'];
    case 'volcano_magma':
      return ['#FB923C', '#F97316', '#EF4444', '#FDE047'];
    case 'ice_kingdom':
      return ['#E0F2FE', '#67E8F9', '#FFFFFF'];
    case 'cosmic_galaxy':
      return ['#E879F9', '#A78BFA', '#38BDF8', '#FFFFFF'];
    default:
      return [];
  }
}

export const ThemeBackdropEffects: React.FC<ThemeBackdropEffectsProps> = ({
  themeId,
  enabled,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const colors = getThemeColors(themeId);
    if (!enabled || colors.length === 0) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = (canvas.width = window.innerWidth);
    let h = (canvas.height = window.innerHeight);

    const onResize = () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', onResize);

    const count = themeId === 'cosmic_galaxy' ? 32 : 20;
    const particles: Particle[] = Array.from({ length: count }, () => {
      const rising = themeId === 'ocean_abyss' || themeId === 'volcano_magma';
      const staticTwinkle = themeId === 'cosmic_galaxy';
      return {
        x: Math.random() * w,
        y: Math.random() * h,
        vx: staticTwinkle ? 0 : (Math.random() - 0.5) * 0.45,
        vy: staticTwinkle
          ? 0
          : rising
          ? -(Math.random() * 0.65 + 0.3)
          : Math.random() * 0.55 + 0.25,
        size:
          themeId === 'ocean_abyss'
            ? Math.random() * 4.5 + 2.5
            : themeId === 'cosmic_galaxy'
            ? Math.random() * 1.8 + 0.8
            : Math.random() * 3.5 + 2,
        alpha: Math.random() * 0.55 + 0.2,
        phase: Math.random() * Math.PI * 2,
        color: colors[Math.floor(Math.random() * colors.length)],
      };
    });

    let rafId = 0;
    let frame = 0;

    const render = () => {
      frame += 0.025;
      ctx.clearRect(0, 0, w, h);

      for (const p of particles) {
        p.x += p.vx + Math.sin(frame + p.phase) * (themeId === 'cosmic_galaxy' ? 0 : 0.22);
        p.y += p.vy;

        if (p.y < -16) {
          p.y = h + 16;
          p.x = Math.random() * w;
        } else if (p.y > h + 16) {
          p.y = -16;
          p.x = Math.random() * w;
        }
        if (p.x < -16) p.x = w + 16;
        else if (p.x > w + 16) p.x = -16;

        ctx.save();
        if (themeId === 'cosmic_galaxy') {
          ctx.globalAlpha = 0.2 + 0.65 * Math.abs(Math.sin(frame * 1.4 + p.phase));
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else if (themeId === 'ocean_abyss') {
          ctx.globalAlpha = p.alpha * 0.65;
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.stroke();
        } else if (themeId === 'forest_canopy') {
          ctx.globalAlpha = p.alpha * 0.7;
          ctx.translate(p.x, p.y);
          ctx.rotate(Math.sin(frame + p.phase) * 0.6);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size * 1.35, p.size * 0.65, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (themeId === 'ice_kingdom') {
          ctx.globalAlpha = p.alpha * 0.75;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 0.75, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // volcano_magma sparks
          ctx.globalAlpha = p.alpha * 0.85;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 0.65, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, [themeId, enabled]);

  const colors = getThemeColors(themeId);
  if (!enabled || colors.length === 0) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 1,
      }}
    />
  );
};
