import Phaser from 'phaser';
import { ARROW_SKINS, ArrowSkin, BOARD_THEMES, BoardTheme } from '../data/themes';
import { DIRECTION_VECTORS } from '../engine/grid';
import { ArrowDef, LevelDef, MoveValidation } from '../engine/types';

export interface SceneCallbacks {
  onArrowTap: (arrowId: string) => void;
  onBoardAssembled?: () => void;
}

export class ArrowEscapeScene extends Phaser.Scene {
  private level!: LevelDef;
  private remainingArrows: ArrowDef[] = [];
  private theme: BoardTheme = BOARD_THEMES[0];
  private skin: ArrowSkin = ARROW_SKINS[0];
  private highQuality = true;
  private callbacks?: SceneCallbacks;

  private cellSize = 56;
  private boardX = 0;
  private boardY = 0;
  private boardW = 0;
  private boardH = 0;

  private boardContainer!: Phaser.GameObjects.Container;
  private staticArrowsRT: Phaser.GameObjects.RenderTexture | null = null;
  private scratchG: Phaser.GameObjects.Graphics | null = null;
  private sharedEmitter: Phaser.GameObjects.Particles.ParticleEmitter | null = null;
  private rtScale = 1.5;
  private hintTween: Phaser.Tweens.Tween | null = null;
  private hintGlow: Phaser.GameObjects.Graphics | null = null;
  private animatingArrows = new Set<string>();
  private particleTexReady = false;
  private isCreated = false;
  private isAssembling = false;
  private assemblyTimer: Phaser.Time.TimerEvent | null = null;
  private assemblyTween: Phaser.Tweens.Tween | null = null;
  private lastScaleW = 0;
  private lastScaleH = 0;

  // Camera zoom & pan state
  private isPinching = false;
  private pinchStartDist = 0;
  private pinchStartZoom = 1;
  private dragPointerId: number | null = null;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragMoved = false;
  private camStartScrollX = 0;
  private camStartScrollY = 0;
  private lastEmptyTapAt = 0;

  constructor() {
    super({ key: 'ArrowEscapeScene' });
  }

  public configure(params: {
    level: LevelDef;
    remainingArrows: ArrowDef[];
    themeId: string;
    skinId: string;
    highQuality: boolean;
    callbacks: SceneCallbacks;
  }) {
    this.level = params.level;
    this.remainingArrows = params.remainingArrows;
    this.theme = BOARD_THEMES.find((t) => t.id === params.themeId) ?? BOARD_THEMES[0];
    this.skin = ARROW_SKINS.find((s) => s.id === params.skinId) ?? ARROW_SKINS[0];
    this.highQuality = params.highQuality;
    this.callbacks = params.callbacks;

    if (this.isCreated && this.scene?.isActive()) {
      this.rebuildBoard();
    }
  }

  public syncRemainingArrows(remainingArrows: ArrowDef[]) {
    this.remainingArrows = remainingArrows;
    if (this.isCreated && this.scene?.isActive()) {
      this.clearHint();
      this.animatingArrows.clear();
      this.redrawStaticArrows();
    }
  }

  public getArrowViewportPercent(arrowId: string): { xPct: number; yPct: number } | null {
    if (!this.isCreated || !this.scale.width || !this.scale.height) return null;
    const arrow = this.remainingArrows.find((a) => a.id === arrowId);
    if (!arrow || arrow.cells.length === 0) return null;
    const head = arrow.cells[arrow.cells.length - 1];
    const { cx, cy } = this.cellCenter(head.x, head.y);
    return {
      xPct: (cx / this.scale.width) * 100,
      yPct: (cy / this.scale.height) * 100,
    };
  }

  public create() {
    this.isCreated = true;
    this.input.addPointer(1); // Enable 2-finger pinch-to-zoom
    this.ensureParticleTexture();
    this.lastScaleW = this.scale.width;
    this.lastScaleH = this.scale.height;
    this.scale.on('resize', (gameSize: Phaser.Structs.Size) => {
      const w = Math.round(gameSize.width);
      const h = Math.round(gameSize.height);
      if (Math.abs(w - this.lastScaleW) <= 2 && Math.abs(h - this.lastScaleH) <= 2) return;
      this.lastScaleW = w;
      this.lastScaleH = h;
      if (this.level) this.rebuildBoard();
    });
    if (this.level) {
      this.rebuildBoard();
    }
  }

  private ensureParticleTexture() {
    if (this.particleTexReady || this.textures.exists('spark')) {
      this.particleTexReady = true;
      return;
    }
    const g = this.make.graphics({ x: 0, y: 0 });
    g.fillStyle(0xffffff, 1);
    g.fillCircle(8, 8, 8);
    g.generateTexture('spark', 16, 16);
    g.destroy();
    this.particleTexReady = true;
  }

  private computeLayout() {
    const w = this.scale.width;
    const h = this.scale.height;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const padX = Math.max(12 * dpr, w * 0.03);
    const padY = Math.max(12 * dpr, h * 0.03);
    const availW = w - padX * 2;
    const availH = h - padY * 2;

    this.cellSize = Math.max(
      4 * dpr,
      Math.floor(Math.min(availW / this.level.cols, availH / this.level.rows, 76 * dpr))
    );
    this.boardW = this.cellSize * this.level.cols;
    this.boardH = this.cellSize * this.level.rows;
    this.boardX = Math.round((w - this.boardW) / 2);
    this.boardY = Math.round((h - this.boardH) / 2);
  }

  private rebuildBoard() {
    if (this.assemblyTimer) {
      this.assemblyTimer.remove(false);
      this.assemblyTimer = null;
    }
    if (this.assemblyTween) {
      this.assemblyTween.stop();
      this.assemblyTween = null;
    }
    this.isAssembling = true;
    this.children.removeAll(true);
    this.staticArrowsRT = null;
    if (this.scratchG) {
      this.scratchG.destroy();
      this.scratchG = null;
    }
    this.sharedEmitter = null;
    this.animatingArrows.clear();
    this.clearHint();

    this.computeLayout();

    const cam = this.cameras.main;
    cam.setZoom(1);
    cam.setScroll(0, 0);
    this.isPinching = false;
    this.dragPointerId = null;

    this.boardContainer = this.add.container(0, 0);

    // Bake dot-grid & obstacles into a supersampled RenderTexture (1 draw call per frame!)
    const maxRtDim = 2048;
    this.rtScale = Math.min(1.75, maxRtDim / Math.max(1, this.scale.width, this.scale.height));
    const rtW = Math.round(this.scale.width * this.rtScale);
    const rtH = Math.round(this.scale.height * this.rtScale);

    const bgRT = this.add.renderTexture(0, 0, rtW, rtH).setOrigin(0, 0).setScale(1 / this.rtScale);
    const gridG = this.make.graphics({ x: 0, y: 0 });
    gridG.setScale(this.rtScale);

    if (this.theme.id !== 'midnight_sapphire') {
      const framePad = Math.max(8, this.cellSize * 0.4);
      gridG.fillStyle(this.theme.boardFill, 0.55);
      gridG.fillRoundedRect(
        this.boardX - framePad,
        this.boardY - framePad,
        this.boardW + framePad * 2,
        this.boardH + framePad * 2,
        16
      );
      gridG.lineStyle(2, this.theme.boardBorder, 0.85);
      gridG.strokeRoundedRect(
        this.boardX - framePad,
        this.boardY - framePad,
        this.boardW + framePad * 2,
        this.boardH + framePad * 2,
        16
      );
    }

    const dotRadius = Math.max(0.85, this.cellSize * 0.08);
    gridG.fillStyle(this.theme.id === 'midnight_sapphire' ? 0x64748b : this.theme.obstacleAccent, 0.42);
    for (let r = 0; r < this.level.rows; r++) {
      for (let c = 0; c < this.level.cols; c++) {
        const { cx, cy } = this.cellCenter(c, r);
        gridG.fillCircle(cx, cy, dotRadius);
      }
    }

    const cellGap = Math.max(2, Math.round(this.cellSize * 0.1));
    const cellRadius = Math.max(3, Math.round(this.cellSize * 0.2));
    for (const obs of this.level.obstacles) {
      const ox = this.boardX + obs.x * this.cellSize + cellGap;
      const oy = this.boardY + obs.y * this.cellSize + cellGap;
      const ow = this.cellSize - cellGap * 2;

      gridG.fillStyle(0x000000, 0.45);
      gridG.fillRoundedRect(ox, oy + 2, ow, ow, cellRadius);

      gridG.fillStyle(this.theme.obstacleFill, 1);
      gridG.fillRoundedRect(ox, oy, ow, ow, cellRadius);

      gridG.fillStyle(this.theme.obstacleAccent, 0.25);
      gridG.fillRoundedRect(ox + 1.5, oy + 1.5, ow - 3, ow * 0.42, cellRadius * 0.7);

      gridG.lineStyle(Math.max(1.2, this.cellSize * 0.08), this.theme.obstacleAccent, 0.7);
      const pad = ow * 0.3;
      gridG.lineBetween(ox + pad, oy + pad, ox + ow - pad, oy + ow - pad);
      gridG.lineBetween(ox + ow - pad, oy + pad, ox + pad, oy + ow - pad);
    }

    bgRT.draw(gridG);
    gridG.destroy();
    this.boardContainer.add(bgRT);

    // Single supersampled RenderTexture for all idle arrows (locked 60fps during zoom/pan!)
    this.staticArrowsRT = this.add
      .renderTexture(0, 0, rtW, rtH)
      .setOrigin(0, 0)
      .setScale(1 / this.rtScale);
    this.boardContainer.add(this.staticArrowsRT);
    this.scratchG = this.make.graphics({ x: 0, y: 0 });
    this.scratchG.setScale(this.rtScale);

    if (this.particleTexReady) {
      this.sharedEmitter = this.add.particles(0, 0, 'spark', {
        speed: { min: 45, max: 170 },
        scale: { start: 0.4, end: 0 },
        alpha: { start: 0.95, end: 0 },
        lifespan: 300,
        emitting: false,
      });
    }

    // Pinch-to-zoom, drag-to-pan, mouse-wheel zoom, and world-space tap resolution
    this.input.off('pointerdown');
    this.input.off('pointermove');
    this.input.off('pointerup');
    this.input.off('wheel');

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      const p1 = this.input.pointer1;
      const p2 = this.input.pointer2;
      if (p1.isDown && p2.isDown) {
        this.isPinching = true;
        this.dragPointerId = null;
        this.dragMoved = true;
        this.pinchStartDist = Phaser.Math.Distance.Between(p1.x, p1.y, p2.x, p2.y);
        this.pinchStartZoom = this.cameras.main.zoom;
        return;
      }

      this.isPinching = false;
      this.dragPointerId = pointer.id;
      this.dragStartX = pointer.x;
      this.dragStartY = pointer.y;
      this.camStartScrollX = this.cameras.main.scrollX;
      this.camStartScrollY = this.cameras.main.scrollY;
      this.dragMoved = false;
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      const cam = this.cameras.main;
      const p1 = this.input.pointer1;
      const p2 = this.input.pointer2;

      if (this.isPinching && p1.isDown && p2.isDown) {
        const dist = Phaser.Math.Distance.Between(p1.x, p1.y, p2.x, p2.y);
        if (this.pinchStartDist > 10) {
          const nextZoom = Phaser.Math.Clamp(
            this.pinchStartZoom * (dist / this.pinchStartDist),
            0.75,
            4.0
          );
          cam.setZoom(nextZoom);
          this.clampCameraScroll(cam);
        }
        return;
      }

      if (!this.isPinching && pointer.isDown && pointer.id === this.dragPointerId) {
        const dx = pointer.x - this.dragStartX;
        const dy = pointer.y - this.dragStartY;
        if (!this.dragMoved && dx * dx + dy * dy > 81) {
          this.dragMoved = true;
        }
        if (this.dragMoved) {
          cam.scrollX = this.camStartScrollX - dx / cam.zoom;
          cam.scrollY = this.camStartScrollY - dy / cam.zoom;
          this.clampCameraScroll(cam);
        }
      }
    });

    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      const p1 = this.input.pointer1;
      const p2 = this.input.pointer2;

      if (this.isPinching) {
        if (!p1.isDown && !p2.isDown) {
          this.isPinching = false;
          this.dragPointerId = null;
        }
        return;
      }

      if (this.isAssembling || this.remainingArrows.length === 0) return;
      if (pointer.id !== this.dragPointerId) return;
      const wasDrag = this.dragMoved;
      this.dragPointerId = null;
      if (wasDrag) return;

      const cam = this.cameras.main;
      const worldPt = cam.getWorldPoint(pointer.x, pointer.y);
      const gx = (worldPt.x - this.boardX) / this.cellSize - 0.5;
      const gy = (worldPt.y - this.boardY) / this.cellSize - 0.5;

      let bestArrowId: string | null = null;
      let bestDistSq = Infinity;
      const maxCellRadius = Math.max(0.85, 10 / (this.cellSize * cam.zoom));

      for (const arrow of this.remainingArrows) {
        if (this.animatingArrows.has(arrow.id)) continue;
        for (const cell of arrow.cells) {
          const dx = cell.x - gx;
          const dy = cell.y - gy;
          const d2 = dx * dx + dy * dy;
          if (d2 < bestDistSq && Math.abs(dx) <= maxCellRadius && Math.abs(dy) <= maxCellRadius) {
            bestDistSq = d2;
            bestArrowId = arrow.id;
          }
        }
      }

      if (bestArrowId) {
        this.callbacks?.onArrowTap(bestArrowId);
      } else {
        const now = performance.now();
        if (now - this.lastEmptyTapAt < 300 && (Math.abs(cam.zoom - 1) > 0.05 || cam.scrollX !== 0 || cam.scrollY !== 0)) {
          cam.setZoom(1);
          cam.setScroll(0, 0);
        }
        this.lastEmptyTapAt = now;
      }
    });

    this.input.on(
      'wheel',
      (
        _pointer: Phaser.Input.Pointer,
        _currentlyOver: Phaser.GameObjects.GameObject[],
        _deltaX: number,
        deltaY: number
      ) => {
        const cam = this.cameras.main;
        const nextZoom = Phaser.Math.Clamp(cam.zoom - deltaY * 0.0012, 0.75, 4.0);
        cam.setZoom(nextZoom);
        this.clampCameraScroll(cam);
      }
    );

    this.animateBoardAssembly();
  }

  private animateBoardAssembly() {
    if (!this.staticArrowsRT || !this.scratchG) {
      this.isAssembling = false;
      this.callbacks?.onBoardAssembled?.();
      return;
    }

    const total = this.remainingArrows.length;
    if (total === 0) {
      this.isAssembling = false;
      this.callbacks?.onBoardAssembled?.();
      return;
    }

    const prepared = this.remainingArrows.map((arrow) => {
      const points = this.getArrowBodyPoints(arrow);
      let len = 0;
      for (let i = 0; i < points.length - 1; i++) {
        len += Math.hypot(points[i + 1].x - points[i].x, points[i + 1].y - points[i].y);
      }
      return {
        arrow,
        points,
        len,
        palette: this.skin.palette[arrow.colorIndex % this.skin.palette.length],
        baked: false,
      };
    });

    const durationMs = Math.min(950, Math.max(520, 380 + total * 12));
    this.staticArrowsRT.clear();

    const activeG = this.add.graphics();
    this.boardContainer.add(activeG);

    this.assemblyTween = this.tweens.addCounter({
      from: 0,
      to: 1,
      duration: durationMs,
      ease: 'Sine.easeInOut',
      onUpdate: (tween) => {
        if (!this.staticArrowsRT || !this.scratchG) return;
        const p = tween.getValue() ?? 0;
        activeG.clear();
        let needBake = false;
        this.scratchG.clear();

        for (let i = 0; i < total; i++) {
          const item = prepared[i];
          if (item.baked) continue;

          const t0 = total > 1 ? (i / (total - 1)) * 0.52 : 0;
          const localP = Math.min(1, Math.max(0, (p - t0) / 0.48));
          if (localP <= 0.01) continue;

          if (localP >= 0.995 || item.len < 1) {
            this.drawThinTubeArrow(this.scratchG, item.points, item.arrow.direction, item.palette, 1);
            item.baked = true;
            needBake = true;
          } else {
            const partial = this.slicePolyline(item.points, 0, item.len * localP);
            if (partial.length >= 2) {
              this.drawThinTubeArrow(
                activeG,
                partial,
                item.arrow.direction,
                item.palette,
                Math.min(1, localP * 2.4)
              );
            }
          }
        }

        if (needBake) {
          this.staticArrowsRT.draw(this.scratchG);
        }
      },
      onComplete: () => {
        activeG.destroy();
        this.assemblyTween = null;
        this.redrawStaticArrows();
        this.isAssembling = false;
        this.callbacks?.onBoardAssembled?.();
      },
    });
  }

  private clampCameraScroll(cam: Phaser.Cameras.Scene2D.Camera) {
    const maxX = Math.max(60, this.boardW * 0.48);
    const maxY = Math.max(60, this.boardH * 0.48);
    cam.scrollX = Phaser.Math.Clamp(cam.scrollX, -maxX, maxX);
    cam.scrollY = Phaser.Math.Clamp(cam.scrollY, -maxY, maxY);
  }

  private redrawStaticArrows() {
    if (!this.staticArrowsRT || !this.scratchG) return;
    this.staticArrowsRT.clear();
    this.scratchG.clear();

    for (const arrow of this.remainingArrows) {
      if (this.animatingArrows.has(arrow.id)) continue;
      const palette = this.skin.palette[arrow.colorIndex % this.skin.palette.length];
      const points = this.getArrowBodyPoints(arrow);
      this.drawThinTubeArrow(this.scratchG, points, arrow.direction, palette, 1);
    }

    this.staticArrowsRT.draw(this.scratchG);
  }

  private cellCenter(x: number, y: number): { cx: number; cy: number } {
    return {
      cx: this.boardX + (x + 0.5) * this.cellSize,
      cy: this.boardY + (y + 0.5) * this.cellSize,
    };
  }

  private getArrowBodyPoints(arrow: ArrowDef): Array<{ x: number; y: number }> {
    const centers = arrow.cells.map((c) => this.cellCenter(c.x, c.y));
    const headCenter = centers[centers.length - 1];
    const vec = DIRECTION_VECTORS[arrow.direction];
    const headLen = Math.max(4.5, this.cellSize * 0.56);
    const headBase = {
      x: headCenter.cx - vec.x * (headLen * 0.15),
      y: headCenter.cy - vec.y * (headLen * 0.15),
    };

    if (centers.length === 1) {
      return [
        {
          x: headCenter.cx - vec.x * (this.cellSize * 0.34),
          y: headCenter.cy - vec.y * (this.cellSize * 0.34),
        },
        headBase,
      ];
    }

    return [...centers.slice(0, -1).map((c) => ({ x: c.cx, y: c.cy })), headBase];
  }

  private drawThinTubeArrow(
    g: Phaser.GameObjects.Graphics,
    points: Array<{ x: number; y: number }>,
    direction: ArrowDef['direction'],
    palette: { main: number; highlight: number; shadow: number; glow: number },
    alpha = 1,
    fast = false,
    motionPhase = 0
  ) {
    if (points.length < 2) return;
    const stickThickness = Math.max(2.2, Math.min(7, this.cellSize * 0.28));
    const headLen = Math.max(4.5, this.cellSize * 0.56);
    const headWing = Math.max(3.2, this.cellSize * 0.42);
    const vec = DIRECTION_VECTORS[direction];
    const perpX = -vec.y;
    const perpY = vec.x;

    const headBase = points[points.length - 1];
    const tipX = headBase.x + vec.x * headLen;
    const tipY = headBase.y + vec.y * headLen;

    const renderPass = (
      ox: number,
      oy: number,
      color: number,
      passAlpha: number,
      scaleWidth: number
    ) => {
      const w = stickThickness * scaleWidth;
      const r = w / 2;
      g.fillStyle(color, passAlpha * alpha);
      g.lineStyle(w, color, passAlpha * alpha);

      for (let i = 0; i < points.length - 1; i++) {
        const p1 = points[i];
        const p2 = points[i + 1];
        g.lineBetween(p1.x + ox, p1.y + oy, p2.x + ox, p2.y + oy);
        g.fillCircle(p1.x + ox, p1.y + oy, r);
      }
      g.fillCircle(headBase.x + ox, headBase.y + oy, r * 0.85);

      const notchX = headBase.x + vec.x * (headLen * 0.22) + ox;
      const notchY = headBase.y + vec.y * (headLen * 0.22) + oy;
      g.fillTriangle(
        tipX + ox,
        tipY + oy,
        headBase.x + perpX * headWing * scaleWidth + ox,
        headBase.y + perpY * headWing * scaleWidth + oy,
        notchX,
        notchY
      );
      g.fillTriangle(
        tipX + ox,
        tipY + oy,
        notchX,
        notchY,
        headBase.x - perpX * headWing * scaleWidth + ox,
        headBase.y - perpY * headWing * scaleWidth + oy
      );
    };

    if (!fast) {
      renderPass(0, 2.5, 0x000000, 0.4, 1.15);
      renderPass(0, 0.5, palette.shadow, 1, 1.18);
    }
    renderPass(0, 0, palette.main, 1, 0.94);
    renderPass(-0.6, -1, palette.highlight, 0.72, 0.34);

    // Realistic Creature Skin Overlays (Viper Snake, Shadow Spider, Desert Scorpion)
    if (this.skin.style === 'snake') {
      // Viper dorsal scale bands along body + tapered tail
      const tail = points[0];
      g.fillStyle(palette.shadow, alpha * 0.85);
      g.fillCircle(tail.x, tail.y, Math.max(1.2, stickThickness * 0.35));
      g.fillStyle(palette.highlight, alpha * 0.55);
      for (let i = 0; i < points.length - 1; i++) {
        const p1 = points[i];
        const p2 = points[i + 1];
        const segLen = Math.hypot(p2.x - p1.x, p2.y - p1.y);
        const steps = Math.max(1, Math.floor(segLen / Math.max(4, stickThickness * 1.3)));
        for (let s = 1; s < steps; s++) {
          const t = s / steps;
          g.fillCircle(p1.x + (p2.x - p1.x) * t, p1.y + (p2.y - p1.y) * t, Math.max(0.9, stickThickness * 0.24));
        }
      }

      // Broad triangular viper head + slit eyes + forked crimson tongue
      const cheekW = headWing * 1.08;
      g.fillStyle(palette.main, alpha);
      g.fillTriangle(
        tipX + vec.x * 1.5,
        tipY + vec.y * 1.5,
        headBase.x + perpX * cheekW,
        headBase.y + perpY * cheekW,
        headBase.x - perpX * cheekW,
        headBase.y - perpY * cheekW
      );
      const eyeOffset = cheekW * 0.48;
      const eyeR = Math.max(1.2, stickThickness * 0.27);
      const eyePosX = headBase.x + vec.x * (headLen * 0.38);
      const eyePosY = headBase.y + vec.y * (headLen * 0.38);
      g.fillStyle(0xfef08a, alpha);
      g.fillCircle(eyePosX + perpX * eyeOffset, eyePosY + perpY * eyeOffset, eyeR);
      g.fillCircle(eyePosX - perpX * eyeOffset, eyePosY - perpY * eyeOffset, eyeR);
      g.fillStyle(0x09090b, alpha);
      g.fillRect(eyePosX + perpX * eyeOffset - 0.5, eyePosY + perpY * eyeOffset - eyeR * 0.7, 1, eyeR * 1.4);
      g.fillRect(eyePosX - perpX * eyeOffset - 0.5, eyePosY - perpY * eyeOffset - eyeR * 0.7, 1, eyeR * 1.4);

      const tongueFlick = motionPhase > 0 ? 0.65 + 0.45 * Math.sin(motionPhase * 2.2) : 1;
      const tongueLen = Math.max(3.5, headLen * 0.55 * tongueFlick);
      const tEndX = tipX + vec.x * tongueLen;
      const tEndY = tipY + vec.y * tongueLen;
      g.lineStyle(Math.max(1, stickThickness * 0.22), 0xf43f5e, alpha);
      g.lineBetween(tipX, tipY, tEndX, tEndY);
      g.lineBetween(tEndX, tEndY, tEndX + vec.x * 2.2 + perpX * 2.4, tEndY + vec.y * 2.2 + perpY * 2.4);
      g.lineBetween(tEndX, tEndY, tEndX + vec.x * 2.2 - perpX * 2.4, tEndY + vec.y * 2.2 - perpY * 2.4);
    } else if (this.skin.style === 'spider') {
      // Abdomen near rear of head + cephalothorax + 8 jointed arachnid legs + fangs
      const abdX = headBase.x - vec.x * (stickThickness * 1.4);
      const abdY = headBase.y - vec.y * (stickThickness * 1.4);
      const abdR = Math.max(2.4, stickThickness * 0.78);
      g.fillStyle(palette.shadow, alpha);
      g.fillCircle(abdX, abdY, abdR);
      g.fillStyle(0xf43f5e, alpha * 0.9);
      g.fillCircle(abdX, abdY, abdR * 0.42);

      // 4 pairs of 2-segment jointed legs (animated scuttling gait when moving)
      const legReach = Math.max(4, stickThickness * 1.35);
      g.lineStyle(Math.max(1, stickThickness * 0.22), palette.highlight, alpha * 0.92);
      const legAngles = [-0.65, -0.2, 0.25, 0.7];
      for (let li = 0; li < legAngles.length; li++) {
        const a = legAngles[li];
        const anchorX = headBase.x - vec.x * (stickThickness * (0.4 + a * 0.5));
        const anchorY = headBase.y - vec.y * (stickThickness * (0.4 + a * 0.5));
        const kneeDist = legReach * 0.68;
        const tipDist = legReach * 1.05;
        for (const side of [-1, 1]) {
          const stride =
            motionPhase > 0
              ? Math.sin(motionPhase * 1.8 + li * 1.4 + (side > 0 ? 0 : Math.PI)) * (stickThickness * 0.48)
              : 0;
          const kx = anchorX + perpX * side * kneeDist + vec.x * (a * stickThickness * 0.7 + stride * 0.5);
          const ky = anchorY + perpY * side * kneeDist + vec.y * (a * stickThickness * 0.7 + stride * 0.5);
          const fx = anchorX + perpX * side * tipDist + vec.x * (a * stickThickness * 1.35 + stride);
          const fy = anchorY + perpY * side * tipDist + vec.y * (a * stickThickness * 1.35 + stride);
          g.lineBetween(anchorX, anchorY, kx, ky);
          g.lineBetween(kx, ky, fx, fy);
        }
      }

      // Clustered eyes & twin curved fangs
      const eyeX = headBase.x + vec.x * (headLen * 0.35);
      const eyeY = headBase.y + vec.y * (headLen * 0.35);
      g.fillStyle(0xffffff, alpha);
      g.fillCircle(eyeX + perpX * 1.7, eyeY + perpY * 1.7, Math.max(1, stickThickness * 0.22));
      g.fillCircle(eyeX - perpX * 1.7, eyeY - perpY * 1.7, Math.max(1, stickThickness * 0.22));
      g.lineStyle(Math.max(1, stickThickness * 0.2), 0xfef08a, alpha);
      g.lineBetween(tipX + perpX * 1.2, tipY + perpY * 1.2, tipX + vec.x * 2.5 + perpX * 0.4, tipY + vec.y * 2.5 + perpY * 0.4);
      g.lineBetween(tipX - perpX * 1.2, tipY - perpY * 1.2, tipX + vec.x * 2.5 - perpX * 0.4, tipY + vec.y * 2.5 - perpY * 0.4);
    } else if (this.skin.style === 'scorpion') {
      // Segmented exoskeleton ridges along body
      g.fillStyle(palette.shadow, alpha * 0.7);
      for (let i = 0; i < points.length - 1; i++) {
        const p1 = points[i];
        const p2 = points[i + 1];
        const mx = (p1.x + p2.x) * 0.5;
        const my = (p1.y + p2.y) * 0.5;
        g.fillCircle(mx, my, Math.max(1, stickThickness * 0.32));
      }

      // 3 pairs of jointed desert scorpion legs (tripod scuttling gait when moving)
      const legLen = Math.max(3.5, stickThickness * 1.1);
      g.lineStyle(Math.max(1, stickThickness * 0.2), palette.shadow, alpha * 0.9);
      const offsets = [0.2, 0.85, 1.5];
      for (let oi = 0; oi < offsets.length; oi++) {
        const offset = offsets[oi];
        const bx = headBase.x - vec.x * (offset * stickThickness);
        const by = headBase.y - vec.y * (offset * stickThickness);
        for (const side of [-1, 1]) {
          const stride =
            motionPhase > 0
              ? Math.sin(motionPhase * 1.6 + oi * 1.8 + (side > 0 ? 0 : Math.PI)) * (stickThickness * 0.42)
              : 0;
          const kx = bx + perpX * side * (legLen * 0.65) + vec.x * (stride * 0.5);
          const ky = by + perpY * side * (legLen * 0.65) + vec.y * (stride * 0.5);
          const fx = bx + perpX * side * legLen - vec.x * (1.5 - stride);
          const fy = by + perpY * side * legLen - vec.y * (1.5 - stride);
          g.lineBetween(bx, by, kx, ky);
          g.lineBetween(kx, ky, fx, fy);
        }
      }

      // Curved crab-like pincer claws flanking the head (snapping when moving)
      const pinchFactor = motionPhase > 0 ? 0.55 + 0.45 * Math.sin(motionPhase * 1.4) : 1;
      const clawSpread = headWing * (0.95 + 0.35 * pinchFactor);
      const elbowX1 = headBase.x + vec.x * (headLen * 0.45) + perpX * clawSpread;
      const elbowY1 = headBase.y + vec.y * (headLen * 0.45) + perpY * clawSpread;
      const elbowX2 = headBase.x + vec.x * (headLen * 0.45) - perpX * clawSpread;
      const elbowY2 = headBase.y + vec.y * (headLen * 0.45) - perpY * clawSpread;
      g.lineStyle(Math.max(1.3, stickThickness * 0.32), palette.highlight, alpha);
      g.lineBetween(headBase.x + perpX * (headWing * 0.45), headBase.y + perpY * (headWing * 0.45), elbowX1, elbowY1);
      g.lineBetween(elbowX1, elbowY1, tipX + vec.x * 2 + perpX * (clawSpread * 0.35 * pinchFactor), tipY + vec.y * 2 + perpY * (clawSpread * 0.35 * pinchFactor));
      g.lineBetween(headBase.x - perpX * (headWing * 0.45), headBase.y - perpY * (headWing * 0.45), elbowX2, elbowY2);
      g.lineBetween(elbowX2, elbowY2, tipX + vec.x * 2 - perpX * (clawSpread * 0.35 * pinchFactor), tipY + vec.y * 2 - perpY * (clawSpread * 0.35 * pinchFactor));

      // Bulbous venom gland + swaying sharp stinger barb at tail
      const tail = points[0];
      const tailSway = motionPhase > 0 ? Math.sin(motionPhase * 1.2) * (stickThickness * 0.35) : 0;
      g.fillStyle(0xf43f5e, alpha);
      g.fillCircle(tail.x + perpX * tailSway, tail.y + perpY * tailSway, Math.max(1.8, stickThickness * 0.52));
      g.lineStyle(Math.max(1.1, stickThickness * 0.24), 0xfef08a, alpha);
      g.lineBetween(
        tail.x + perpX * tailSway,
        tail.y + perpY * tailSway,
        tail.x + perpX * (stickThickness * 0.7 + tailSway),
        tail.y + perpY * (stickThickness * 0.7 + tailSway)
      );
    }
  }

  private slicePolyline(
    path: Array<{ x: number; y: number }>,
    startDist: number,
    endDist: number
  ): Array<{ x: number; y: number }> {
    const out: Array<{ x: number; y: number }> = [];
    let acc = 0;

    for (let i = 0; i < path.length - 1; i++) {
      const a = path[i];
      const b = path[i + 1];
      const segLen = Math.hypot(b.x - a.x, b.y - a.y);
      if (segLen < 0.001) continue;
      const segStart = acc;
      const segEnd = acc + segLen;

      if (segEnd >= startDist && segStart <= endDist) {
        const t0 = Math.max(0, (startDist - segStart) / segLen);
        const t1 = Math.min(1, (endDist - segStart) / segLen);
        const p0 = { x: a.x + (b.x - a.x) * t0, y: a.y + (b.y - a.y) * t0 };
        const p1 = { x: a.x + (b.x - a.x) * t1, y: a.y + (b.y - a.y) * t1 };
        if (out.length === 0) out.push(p0);
        out.push(p1);
      }
      acc = segEnd;
    }

    return out;
  }

  public animateArrowExit(arrowId: string, arrow: ArrowDef, onDone: () => void) {
    this.remainingArrows = this.remainingArrows.filter((a) => a.id !== arrowId);
    this.clearHint();
    this.animatingArrows.add(arrowId);
    this.redrawStaticArrows();

    const vec = DIRECTION_VECTORS[arrow.direction];
    const palette = this.skin.palette[arrow.colorIndex % this.skin.palette.length];
    const bodyPoints = this.getArrowBodyPoints(arrow);
    const headBase = bodyPoints[bodyPoints.length - 1];
    const head = arrow.cells[arrow.cells.length - 1];
    const { cx: headCx, cy: headCy } = this.cellCenter(head.x, head.y);

    let bodyLength = 0;
    for (let i = 0; i < bodyPoints.length - 1; i++) {
      bodyLength += Math.hypot(
        bodyPoints[i + 1].x - bodyPoints[i].x,
        bodyPoints[i + 1].y - bodyPoints[i].y
      );
    }

    const exitDistance = Math.max(this.boardW, this.boardH) * 0.7 + bodyLength + 40;
    const fullPath = [
      ...bodyPoints,
      { x: headBase.x + vec.x * exitDistance, y: headBase.y + vec.y * exitDistance },
    ];

    this.spawnParticles(headCx, headCy, palette.glow, this.highQuality ? 8 : 4);

    const animG = this.add.graphics();
    this.boardContainer.add(animG);

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const speedPxPerSec = 580 * dpr;
    const durationMs = Math.round(Math.min(650, Math.max(260, (exitDistance / speedPxPerSec) * 1000)));

    const state = { dist: 0 };
    this.tweens.add({
      targets: state,
      dist: exitDistance,
      duration: durationMs,
      ease: 'Cubic.easeIn',
      onUpdate: () => {
        animG.clear();
        let sliced = this.slicePolyline(fullPath, state.dist, state.dist + bodyLength);
        const motionPhase = state.dist * 0.14;
        if (this.skin.style === 'snake' && sliced.length >= 2) {
          // Real lateral S-wave snake slither during movement
          const perpX = -vec.y;
          const perpY = vec.x;
          const amp = Math.max(1.8, this.cellSize * 0.22);
          sliced = sliced.map((pt, idx) => {
            const taper = idx === sliced.length - 1 ? 0.35 : 1;
            const wave = Math.sin(motionPhase * 1.4 - idx * 1.15) * amp * taper;
            return { x: pt.x + perpX * wave, y: pt.y + perpY * wave };
          });
        }
        const fade =
          state.dist > exitDistance * 0.85
            ? Math.max(0, 1 - (state.dist - exitDistance * 0.85) / (exitDistance * 0.15))
            : 1;
        this.drawThinTubeArrow(animG, sliced, arrow.direction, palette, fade, true, motionPhase);
      },
      onComplete: () => {
        animG.destroy();
        this.animatingArrows.delete(arrowId);
        onDone();
      },
    });
  }

  public animateArrowBlocked(arrowId: string, arrow: ArrowDef, validation: MoveValidation) {
    if (this.animatingArrows.has(arrowId)) return;

    this.animatingArrows.add(arrowId);
    this.redrawStaticArrows();

    const palette = this.skin.palette[arrow.colorIndex % this.skin.palette.length];
    const points = this.getArrowBodyPoints(arrow);
    const animG = this.add.graphics();
    this.drawThinTubeArrow(animG, points, arrow.direction, palette, 1);
    this.boardContainer.add(animG);

    const vec = DIRECTION_VECTORS[arrow.direction];
    const nudge = Math.min(
      Math.max(4, this.cellSize * 0.35),
      Math.max(4, validation.travelCells * this.cellSize * 0.3)
    );

    const head = arrow.cells[arrow.cells.length - 1];
    const { cx, cy } = this.cellCenter(head.x, head.y);
    this.spawnParticles(cx + vec.x * 8, cy + vec.y * 8, 0xf43f5e, this.highQuality ? 6 : 3);

    this.tweens.chain({
      targets: animG,
      tweens: [
        { x: vec.x * nudge, y: vec.y * nudge, duration: 70, ease: 'Quad.easeOut' },
        { x: -vec.x * 3, y: -vec.y * 3, duration: 55, ease: 'Quad.easeInOut' },
        { x: 2, y: -2, duration: 40 },
        { x: 0, y: 0, duration: 60, ease: 'Back.easeOut' },
      ],
      onComplete: () => {
        animG.destroy();
        this.animatingArrows.delete(arrowId);
        this.redrawStaticArrows();
      },
    });
  }

  public showHint(arrow: ArrowDef) {
    this.clearHint();
    if (arrow.cells.length === 0) return;

    const g = this.add.graphics();
    const accentCol =
      this.theme.id === 'midnight_sapphire' ? 0xfbbf24 : this.theme.obstacleAccent;
    const glowCol =
      this.theme.id === 'midnight_sapphire' ? 0xfbbf24 : this.theme.glowColor;

    const bodyPts = this.getArrowBodyPoints(arrow);
    const headBase = bodyPts[bodyPts.length - 1];
    const vec = DIRECTION_VECTORS[arrow.direction];
    const perpX = -vec.y;
    const perpY = vec.x;
    const headLen = Math.max(8, this.cellSize * 0.36);
    const headWing = Math.max(6, this.cellSize * 0.28);
    const tipX = headBase.x + vec.x * headLen;
    const tipY = headBase.y + vec.y * headLen;

    const drawGlowStroke = (width: number, color: number, alpha: number) => {
      g.lineStyle(width, color, alpha);
      g.beginPath();
      g.moveTo(bodyPts[0].x, bodyPts[0].y);
      for (let i = 1; i < bodyPts.length; i++) {
        g.lineTo(bodyPts[i].x, bodyPts[i].y);
      }
      g.strokePath();

      // Glow around the arrow's own head
      g.lineStyle(Math.max(2.5, width * 0.7), color, alpha);
      g.beginPath();
      g.moveTo(headBase.x + perpX * headWing, headBase.y + perpY * headWing);
      g.lineTo(tipX, tipY);
      g.lineTo(headBase.x - perpX * headWing, headBase.y - perpY * headWing);
      g.strokePath();
    };

    // High-contrast multi-layer glow directly on the arrow itself
    drawGlowStroke(Math.max(16, this.cellSize * 0.72), glowCol, 0.42);
    drawGlowStroke(Math.max(9, this.cellSize * 0.42), accentCol, 0.88);
    drawGlowStroke(Math.max(3.5, this.cellSize * 0.16), 0xffffff, 1.0);

    // Bright beacon ring at the arrowhead tip so it stands out immediately on dense grids
    g.lineStyle(Math.max(2, this.cellSize * 0.1), 0xffffff, 0.95);
    g.strokeCircle(headBase.x + vec.x * (headLen * 0.35), headBase.y + vec.y * (headLen * 0.35), Math.max(6, this.cellSize * 0.34));

    this.boardContainer.add(g);
    this.hintGlow = g;

    this.hintTween = this.tweens.add({
      targets: g,
      alpha: { from: 1, to: 0 },
      duration: 460,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1,
    });
  }

  public clearHint() {
    if (this.hintTween) {
      this.hintTween.stop();
      this.hintTween = null;
    }
    if (this.hintGlow) {
      this.hintGlow.destroy();
      this.hintGlow = null;
    }
  }

  private spawnParticles(x: number, y: number, color: number, count: number) {
    if (!this.sharedEmitter) return;
    this.sharedEmitter.setParticleTint(color);
    this.sharedEmitter.explode(count, x, y);
  }
}
