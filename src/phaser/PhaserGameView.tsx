import React, { useEffect, useRef, useState } from 'react';
import Phaser from 'phaser';
import { ArrowDef, LevelDef } from '../engine/types';
import { ArrowEscapeScene } from './ArrowEscapeScene';

interface PhaserGameViewProps {
  level: LevelDef;
  remainingArrows: ArrowDef[];
  themeId: string;
  skinId: string;
  highQuality: boolean;
  onArrowTap: (arrowId: string) => void;
  onBoardReady?: () => void;
  sceneRef: React.MutableRefObject<ArrowEscapeScene | null>;
}

export const PhaserGameView: React.FC<PhaserGameViewProps> = ({
  level,
  remainingArrows,
  themeId,
  skinId,
  highQuality,
  onArrowTap,
  onBoardReady,
  sceneRef,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const tapCallbackRef = useRef(onArrowTap);
  const readyCallbackRef = useRef(onBoardReady);
  tapCallbackRef.current = onArrowTap;
  readyCallbackRef.current = onBoardReady;

  const [assembling, setAssembling] = useState(true);

  useEffect(() => {
    if (!containerRef.current) return;
    setAssembling(true);

    let cancelled = false;
    let rafId = 0;
    let resizeObs: ResizeObserver | null = null;

    const timer = window.setTimeout(() => {
      rafId = window.requestAnimationFrame(() => {
        if (cancelled || !containerRef.current) return;

        const host = containerRef.current;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const cssW = host.clientWidth || 380;
        const cssH = host.clientHeight || 440;

        const scene = new ArrowEscapeScene();
        sceneRef.current = scene;

        const game = new Phaser.Game({
          type: Phaser.AUTO,
          parent: host,
          width: Math.round(cssW * dpr),
          height: Math.round(cssH * dpr),
          transparent: true,
          antialias: true,
          render: {
            antialias: true,
            pixelArt: false,
            roundPixels: false,
          },
          fps: {
            target: 60,
            forceSetTimeOut: false,
          },
          scale: {
            mode: Phaser.Scale.FIT,
            autoCenter: Phaser.Scale.CENTER_BOTH,
          },
          scene: [scene],
        });

        gameRef.current = game;

        if (typeof ResizeObserver !== 'undefined') {
          resizeObs = new ResizeObserver((entries) => {
            const rect = entries[0]?.contentRect;
            if (!rect || rect.width < 10 || rect.height < 10) return;
            const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
            game.scale.resize(Math.round(rect.width * nextDpr), Math.round(rect.height * nextDpr));
          });
          resizeObs.observe(host);
        }

        scene.configure({
          level,
          remainingArrows,
          themeId,
          skinId,
          highQuality,
          callbacks: {
            onArrowTap: (id) => tapCallbackRef.current(id),
            onBoardAssembled: () => {
              if (!cancelled) {
                setAssembling(false);
                readyCallbackRef.current?.();
              }
            },
          },
        });
      });
    }, 100);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      window.cancelAnimationFrame(rafId);
      resizeObs?.disconnect();
      sceneRef.current = null;
      if (gameRef.current) {
        gameRef.current.destroy(true);
        gameRef.current = null;
      }
    };
  }, [level.id, themeId, skinId, highQuality]);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <div
        ref={containerRef}
        className="phaser-board-host"
        style={{
          width: '100%',
          height: '100%',
          touchAction: 'none',
        }}
      />
      {assembling && (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            transform: 'translate(-50%, -50%)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 8,
            padding: '12px 22px',
            borderRadius: 18,
            background: 'rgba(10, 10, 14, 0.92)',
            border: '1px solid rgba(56, 189, 248, 0.42)',
            boxShadow: '0 12px 32px rgba(0, 0, 0, 0.72)',
            pointerEvents: 'none',
          }}
        >
          <span className="font-display" style={{ fontSize: 18, fontWeight: 900, color: '#FFFFFF', letterSpacing: '-0.01em' }}>
            Level {level.id}
          </span>
          <span className="font-mono-num" style={{ fontSize: 11, fontWeight: 700, color: '#38BDF8', letterSpacing: '0.08em' }}>
            CREATING YOUR PUZZLE...
          </span>
          <div className="progress-track swoosh-loader-bar" style={{ width: 140, height: 3 }}>
            <div className="progress-fill" style={{ width: '65%', background: '#38BDF8' }} />
          </div>
        </div>
      )}
    </div>
  );
};
