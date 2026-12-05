import React, { useEffect, useRef } from 'react';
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

  useEffect(() => {
    if (!containerRef.current) return;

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

    return () => {
      sceneRef.current = null;
      game.destroy(true);
      gameRef.current = null;
    };
    // Re-create Phaser instance only when level ID, theme, skin, or quality changes
  }, [level.id, themeId, skinId, highQuality]);

  return (
    <div
      ref={containerRef}
      className="phaser-board-host"
      style={{ width: '100%', height: '100%', touchAction: 'none' }}
    />
  );
};
