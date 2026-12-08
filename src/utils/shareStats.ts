import { Capacitor } from '@capacitor/core';
import { Share } from '@capacitor/share';
import { BoardTheme } from '../data/themes';
import { LevelProgress } from '../storage/db';

export interface ShareStatsPayload {
  playerName: string;
  rank: string;
  currentLevel: number;
  skillRating: number;
  completedCount: number;
  totalStars: number;
  perfectLevels: number;
  fastestTimeSec: number | null;
  avgMoves: string;
  timePlayedText: string;
  threeStarCount: number;
  twoStarCount: number;
  oneStarCount: number;
  recentLevels: LevelProgress[];
  theme: BoardTheme;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function loadLogoImage(): Promise<HTMLImageElement | null> {
  if (typeof Image === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = window.setTimeout(() => resolve(null), 1200);
    img.onload = () => {
      window.clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    img.src = '/icons/arrow-escape-logo.png';
  });
}

export async function renderStatsCardPng(data: ShareStatsPayload): Promise<Blob | null> {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  const W = 760;
  const H = 1040;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const logoImg = await loadLogoImage();

  const accentHex =
    data.theme.id === 'midnight_sapphire'
      ? '#38BDF8'
      : `#${data.theme.obstacleAccent.toString(16).padStart(6, '0')}`;

  // Background gradient
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, data.theme.bgTop);
  bg.addColorStop(1, data.theme.bgBottom);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle top radial glow
  const radial = ctx.createRadialGradient(W / 2, 120, 20, W / 2, 120, 420);
  radial.addColorStop(0, `${accentHex}33`);
  radial.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, W, H);

  // Subtle architectural dot grid
  ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
  for (let gx = 40; gx < W; gx += 36) {
    for (let gy = 40; gy < H; gy += 36) {
      ctx.beginPath();
      ctx.arc(gx, gy, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Outer glass card frame
  ctx.fillStyle = 'rgba(14, 14, 20, 0.86)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 2;
  roundRect(ctx, 32, 32, W - 64, H - 64, 30);
  ctx.fill();
  ctx.stroke();

  // Official Logo + Game Title + Rank Pill
  if (logoImg) {
    ctx.drawImage(logoImg, 64, 62, 68, 68);
  }
  const titleX = logoImg ? 148 : 64;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 26px system-ui, -apple-system, sans-serif';
  ctx.fillText('ARROW ESCAPE', titleX, 94);
  ctx.fillStyle = accentHex;
  ctx.font = '800 14px system-ui, -apple-system, sans-serif';
  ctx.fillText('ULTIMATE  •  PERFORMANCE CARD', titleX, 118);

  // Rank Pill on top right
  ctx.fillStyle = `${accentHex}24`;
  ctx.strokeStyle = `${accentHex}66`;
  ctx.lineWidth = 1.5;
  roundRect(ctx, W - 210, 74, 146, 36, 18);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = accentHex;
  ctx.font = '800 14px system-ui, -apple-system, sans-serif';
  ctx.fillText(data.rank, W - 137, 97);

  // Player Identity Showcase
  ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, 64, 152, W - 128, 108, 22);
  ctx.fill();
  ctx.stroke();

  // Avatar Circle
  ctx.fillStyle = `${accentHex}26`;
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(118, 206, 32, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 26px system-ui, -apple-system, sans-serif';
  ctx.fillText((data.playerName || 'P')[0].toUpperCase(), 118, 215);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 30px system-ui, -apple-system, sans-serif';
  ctx.fillText(data.playerName || 'Player #001', 168, 202);
  ctx.fillStyle = '#A1A1AA';
  ctx.font = '700 18px system-ui, -apple-system, sans-serif';
  ctx.fillText(`Level ${data.currentLevel}   •   Skill Rating ${data.skillRating}`, 168, 234);

  // 3x2 Highlight Metrics Grid
  const kpis = [
    { label: 'Cleared', value: `${data.completedCount}` },
    { label: 'Total Stars', value: `${data.totalStars}` },
    { label: '3★ Perfects', value: `${data.perfectLevels}` },
    { label: 'Fastest', value: data.fastestTimeSec !== null ? `${data.fastestTimeSec}s` : '—' },
    { label: 'Avg Moves', value: data.avgMoves },
    { label: 'Time Played', value: data.timePlayedText },
  ];

  const colW = (W - 128 - 28) / 3;
  const rowH = 92;
  kpis.forEach((k, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const x = 64 + col * (colW + 14);
    const y = 282 + row * (rowH + 14);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    roundRect(ctx, x, y, colW, rowH, 16);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = accentHex;
    ctx.font = '800 30px monospace';
    ctx.fillText(k.value, x + colW / 2, y + 48);

    ctx.fillStyle = '#A1A1AA';
    ctx.font = '600 15px system-ui, -apple-system, sans-serif';
    ctx.fillText(k.label, x + colW / 2, y + 74);
  });

  // Recent Star Performance Graph Box
  const gx = 64;
  const gy = 504;
  const gw = W - 128;
  const gh = 266;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  roundRect(ctx, gx, gy, gw, gh, 20);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 19px system-ui, -apple-system, sans-serif';
  ctx.fillText('Performance Trend & Star Mix', gx + 22, gy + 36);

  const pts = data.recentLevels.slice(-10);
  const px0 = gx + 54;
  const py0 = gy + 64;
  const pw = gw - 84;
  const ph = 128;

  // Star horizontal gridlines
  [3, 2, 1].forEach((s) => {
    const lineY = py0 + ((3 - s) / 2) * ph;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(px0, lineY);
    ctx.lineTo(px0 + pw, lineY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#71717A';
    ctx.font = '700 13px monospace';
    ctx.fillText(`${s}★`, gx + 20, lineY + 4);
  });

  if (pts.length > 0) {
    const coords = pts.map((lvl, i) => ({
      x: pts.length === 1 ? px0 + pw / 2 : px0 + (i / (pts.length - 1)) * pw,
      y: py0 + ((3 - lvl.stars) / 2) * ph,
      stars: lvl.stars,
    }));

    if (coords.length > 1) {
      const areaGrad = ctx.createLinearGradient(0, py0, 0, py0 + ph);
      areaGrad.addColorStop(0, `${accentHex}44`);
      areaGrad.addColorStop(1, `${accentHex}00`);
      ctx.fillStyle = areaGrad;
      ctx.beginPath();
      ctx.moveTo(coords[0].x, coords[0].y);
      for (let i = 0; i < coords.length - 1; i++) {
        const cx = (coords[i].x + coords[i + 1].x) / 2;
        ctx.bezierCurveTo(cx, coords[i].y, cx, coords[i + 1].y, coords[i + 1].x, coords[i + 1].y);
      }
      ctx.lineTo(coords[coords.length - 1].x, py0 + ph);
      ctx.lineTo(coords[0].x, py0 + ph);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(coords[0].x, coords[0].y);
      for (let i = 0; i < coords.length - 1; i++) {
        const cx = (coords[i].x + coords[i + 1].x) / 2;
        ctx.bezierCurveTo(cx, coords[i].y, cx, coords[i + 1].y, coords[i + 1].x, coords[i + 1].y);
      }
      ctx.stroke();
    }

    coords.forEach((c) => {
      ctx.fillStyle = c.stars === 3 ? '#34D399' : c.stars === 2 ? '#FBBF24' : '#FB7185';
      ctx.strokeStyle = '#09090B';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(c.x, c.y, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
  } else {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#71717A';
    ctx.font = '600 16px system-ui, -apple-system, sans-serif';
    ctx.fillText('Complete levels to chart your progression', gx + gw / 2, py0 + ph / 2);
  }

  // Star breakdown bar inside graph box
  const totalDist = data.threeStarCount + data.twoStarCount + data.oneStarCount;
  const barY = gy + 216;
  const barW = gw - 44;
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  roundRect(ctx, gx + 22, barY, barW, 12, 6);
  ctx.fill();
  if (totalDist > 0) {
    let bx = gx + 22;
    const segs = [
      { w: (data.threeStarCount / totalDist) * barW, col: '#34D399' },
      { w: (data.twoStarCount / totalDist) * barW, col: '#FBBF24' },
      { w: (data.oneStarCount / totalDist) * barW, col: '#FB7185' },
    ];
    segs.forEach((s) => {
      if (s.w > 0) {
        ctx.fillStyle = s.col;
        ctx.fillRect(bx, barY, s.w, 12);
        bx += s.w;
      }
    });
  }

  ctx.textAlign = 'left';
  ctx.font = '700 14px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#34D399';
  ctx.fillText(`3★ ${data.threeStarCount}`, gx + 22, barY + 34);
  ctx.fillStyle = '#FBBF24';
  ctx.fillText(`2★ ${data.twoStarCount}`, gx + 120, barY + 34);
  ctx.fillStyle = '#FB7185';
  ctx.fillText(`1★ ${data.oneStarCount}`, gx + 218, barY + 34);

  // Prominent "Can you beat my score?" CTA Banner
  ctx.fillStyle = `${accentHex}1F`;
  ctx.strokeStyle = `${accentHex}55`;
  ctx.lineWidth = 1.5;
  roundRect(ctx, 64, 804, W - 128, 126, 22);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 32px system-ui, -apple-system, sans-serif';
  ctx.fillText('CAN YOU BEAT MY SCORE?', W / 2, 862);

  ctx.fillStyle = accentHex;
  ctx.font = '700 18px system-ui, -apple-system, sans-serif';
  ctx.fillText('Download & play Arrow Escape Ultimate', W / 2, 898);

  return await new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), 'image/png'));
}

export function buildShareText(data: ShareStatsPayload): string {
  return [
    'ARROW ESCAPE ULTIMATE',
    `${data.playerName || 'Player #001'} • ${data.rank} (Level ${data.currentLevel})`,
    `Skill Rating: ${data.skillRating} | Cleared: ${data.completedCount} | Stars: ${data.totalStars} | 3-Star Perfects: ${data.perfectLevels}`,
    `Fastest Clear: ${data.fastestTimeSec !== null ? `${data.fastestTimeSec}s` : '—'} | Avg Moves: ${data.avgMoves} | Time Played: ${data.timePlayedText}`,
    'Can you beat my puzzle stats?',
  ].join('\n');
}

export async function sharePlayerStats(
  data: ShareStatsPayload
): Promise<'native' | 'web-file' | 'web-text' | 'copied' | 'cancelled' | 'unsupported'> {
  const text = buildShareText(data);
  const title = 'Arrow Escape Ultimate Stats';

  // 1. Native Android / iOS via Capacitor Share plugin (opens full OS share sheet with all apps)
  if (Capacitor.isNativePlatform()) {
    try {
      await Share.share({
        title,
        text,
        dialogTitle: 'Share Arrow Escape Stats',
      });
      return 'native';
    } catch (err) {
      const msg = err instanceof Error ? err.message.toLowerCase() : '';
      if (msg.includes('cancel')) return 'cancelled';
    }
  }

  // 2. Web Share API with PNG Card + Text (when browser supports file sharing over HTTPS/localhost)
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      const blob = await renderStatsCardPng(data);
      if (blob && typeof File !== 'undefined') {
        const file = new File([blob], 'arrow-escape-stats.png', { type: 'image/png' });
        const navWithCanShare = navigator as Navigator & {
          canShare?: (d: ShareData) => boolean;
        };
        if (navWithCanShare.canShare?.({ files: [file] })) {
          await navigator.share({ title, text, files: [file] });
          return 'web-file';
        }
      }
      await navigator.share({ title, text });
      return 'web-text';
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return 'cancelled';
      }
    }
  }

  // 3. Android Chrome over non-HTTPS LAN dev (http://192.168.x.x):
  // navigator.share is hidden on insecure HTTP origins, so launch Android's native ACTION_SEND chooser via intent: URI
  if (typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent)) {
    try {
      const intentUrl =
        `intent:#Intent;action=android.intent.action.SEND;type=text/plain;` +
        `S.android.intent.extra.SUBJECT=${encodeURIComponent(title)};` +
        `S.android.intent.extra.TEXT=${encodeURIComponent(text)};end`;
      window.location.href = intentUrl;
      return 'native';
    } catch {
      // Fall through to clipboard
    }
  }

  // 4. Clipboard fallback (desktop browsers without Web Share API)
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return 'copied';
    } catch {
      // ignore
    }
  }

  return 'unsupported';
}
