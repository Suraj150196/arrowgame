import Phaser from 'phaser';
import { ARROW_SKINS, ArrowSkin, BOARD_THEMES, BoardTheme } from '../data/themes';
import { DIRECTION_VECTORS } from '../engine/grid';
import { ArrowDef, LevelDef, MoveValidation } from '../engine/types';

export interface SceneCallbacks {
  onArrowTap: (arrowId: string) => void;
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
  private hintTween: Phaser.Tweens.Tween | null = null;
  private hintGlow: Phaser.GameObjects.Graphics | null = null;
  private animatingArrows = new Set<string>();
  private particleTexReady = false;
  private isCreated = false;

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

  public create() {
    this.isCreated = true;
    this.ensureParticleTexture();
    this.scale.on('resize', () => {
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
    const padX = Math.max(12, w * 0.03);
    const padY = Math.max(12, h * 0.03);
    const availW = w - padX * 2;
    const availH = h - padY * 2;

    this.cellSize = Math.max(
      4,
      Math.floor(Math.min(availW / this.level.cols, availH / this.level.rows, 76))
    );
    this.boardW = this.cellSize * this.level.cols;
    this.boardH = this.cellSize * this.level.rows;
    this.boardX = Math.round((w - this.boardW) / 2);
    this.boardY = Math.round((h - this.boardH) / 2);
  }

  private rebuildBoard() {
    this.children.removeAll(true);
    this.staticArrowsRT = null;
    if (this.scratchG) {
      this.scratchG.destroy();
      this.scratchG = null;
    }
    this.animatingArrows.clear();
    this.clearHint();

    this.computeLayout();

    this.boardContainer = this.add.container(0, 0);

    // Bake dot-grid & obstacles into a single static RenderTexture for zero per-frame overhead
    const bgRT = this.add.renderTexture(0, 0, this.scale.width, this.scale.height).setOrigin(0, 0);
    const gridG = this.make.graphics({ x: 0, y: 0 });

    const dotRadius = Math.max(0.85, this.cellSize * 0.08);
    gridG.fillStyle(0x64748b, 0.42);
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

    // Single GPU-cached RenderTexture for all idle arrows (1 draw call per frame regardless of arrow count!)
    this.staticArrowsRT = this.add
      .renderTexture(0, 0, this.scale.width, this.scale.height)
      .setOrigin(0, 0);
    this.boardContainer.add(this.staticArrowsRT);
    this.scratchG = this.make.graphics({ x: 0, y: 0 });

    // Single board-level pointerdown handler resolving taps to the exact nearest arrow cell
    this.input.off('pointerdown');
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.remainingArrows.length === 0) return;
      const gx = (pointer.x - this.boardX) / this.cellSize - 0.5;
      const gy = (pointer.y - this.boardY) / this.cellSize - 0.5;

      let bestArrowId: string | null = null;
      let bestDistSq = Infinity;
      const maxCellRadius = Math.max(0.85, 10 / this.cellSize);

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
      }
    });

    this.redrawStaticArrows();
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
    alpha = 1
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

    renderPass(0, 2.5, 0x000000, 0.4, 1.15);
    renderPass(0, 0.5, palette.shadow, 1, 1.18);
    renderPass(0, 0, palette.main, 1, 0.94);
    renderPass(-0.6, -1, palette.highlight, 0.72, 0.34);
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

    const speedPxPerSec = 360;
    const durationMs = Math.round(Math.min(1400, Math.max(500, (exitDistance / speedPxPerSec) * 1000)));

    const state = { dist: 0 };
    this.tweens.add({
      targets: state,
      dist: exitDistance,
      duration: durationMs,
      ease: 'Sine.easeInOut',
      onUpdate: () => {
        animG.clear();
        const sliced = this.slicePolyline(fullPath, state.dist, state.dist + bodyLength);
        const fade =
          state.dist > exitDistance * 0.85
            ? Math.max(0, 1 - (state.dist - exitDistance * 0.85) / (exitDistance * 0.15))
            : 1;
        this.drawThinTubeArrow(animG, sliced, arrow.direction, palette, fade);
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
    const g = this.add.graphics();
    g.lineStyle(Math.max(2, this.cellSize * 0.14), 0xfbbf24, 0.95);
    const pad = Math.max(6, this.cellSize * 0.9);
    for (const c of arrow.cells) {
      const { cx, cy } = this.cellCenter(c.x, c.y);
      g.strokeRoundedRect(cx - pad / 2, cy - pad / 2, pad, pad, Math.max(3, this.cellSize * 0.2));
    }
    this.boardContainer.add(g);
    this.hintGlow = g;

    this.hintTween = this.tweens.add({
      targets: g,
      alpha: 0.25,
      duration: 500,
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
    if (!this.particleTexReady) return;
    const emitter = this.add.particles(x, y, 'spark', {
      speed: { min: 40, max: 160 },
      scale: { start: 0.35, end: 0 },
      alpha: { start: 0.95, end: 0 },
      lifespan: 340,
      tint: color,
      emitting: false,
    });
    emitter.explode(count);
    this.time.delayedCall(400, () => emitter.destroy());
  }
}
