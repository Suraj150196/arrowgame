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
  sceneRef: React.MutableRefObject<ArrowEscapeScene | null>;
}

export const PhaserGameView: React.FC<PhaserGameViewProps> = ({
  level,
  remainingArrows,
  themeId,
  skinId,
  highQuality,
  onArrowTap,
  sceneRef,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const tapCallbackRef = useRef(onArrowTap);
  tapCallbackRef.current = onArrowTap;
  const [boardReady, setBoardReady] = useState(false);

  useEffect(() => {
    if (!containerRef.current) return;
    setBoardReady(false);

    let cancelled = false;
    let rafId = 0;

    // Defer Phaser initialization until after the screen swoosh animation starts
    const timer = window.setTimeout(() => {
      rafId = window.requestAnimationFrame(() => {
        if (cancelled || !containerRef.current) return;

        const scene = new ArrowEscapeScene();
        sceneRef.current = scene;

        const game = new Phaser.Game({
          type: Phaser.AUTO,
          parent: containerRef.current,
          width: containerRef.current.clientWidth || 380,
          height: containerRef.current.clientHeight || 440,
          transparent: true,
          antialias: true,
          fps: {
            target: 60,
            forceSetTimeOut: false,
          },
          scale: {
            mode: Phaser.Scale.RESIZE,
            autoCenter: Phaser.Scale.CENTER_BOTH,
          },
          scene: [scene],
        });

        gameRef.current = game;

        scene.configure({
          level,
          remainingArrows,
          themeId,
          skinId,
          highQuality,
          callbacks: {
            onArrowTap: (id) => tapCallbackRef.current(id),
          },
        });

        setBoardReady(true);
      });
    }, 140);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      window.cancelAnimationFrame(rafId);
      sceneRef.current = null;
      if (gameRef.current) {
        gameRef.current.destroy(true);
        gameRef.current = null;
      }
    };
  }, [level.id, themeId, skinId, highQuality]);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      {!boardReady && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 12,
            pointerEvents: 'none',
          }}
        >
          <div className="progress-track swoosh-loader-bar" style={{ width: 140 }}>
            <div className="progress-fill" style={{ width: '55%' }} />
          </div>
          <span className="font-mono-num" style={{ fontSize: 11, color: '#71717A', letterSpacing: '0.1em' }}>
            PREPARING BOARD
          </span>
        </div>
      )}
      <div
        ref={containerRef}
        className="phaser-board-host"
        style={{
          width: '100%',
          height: '100%',
          touchAction: 'none',
          opacity: boardReady ? 1 : 0,
          transform: boardReady ? 'scale(1)' : 'scale(0.97)',
          transition: 'opacity 0.28s ease, transform 0.28s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      />
    </div>
  );
};
