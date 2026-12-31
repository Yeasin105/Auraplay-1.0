import { useEffect, useRef } from 'react';
import type { AccentPalette, VisualizerColorMode, VisualizerStyle } from '../types';

interface VisualizerProps {
  analyser: AnalyserNode | null;
  isPlaying: boolean;
  styleMode: VisualizerStyle;
  colorMode: VisualizerColorMode;
  accent: AccentPalette;
  stickCount: number;
  heightPx: number;
  thicknessPx: number;
  roundnessPct?: number;
  speed?: number;
  glow: boolean;
  glowIntensity?: number;
  mode?: 'linear' | 'ring';
}

function getStrokeOrFill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  i: number,
  total: number,
  colorMode: VisualizerColorMode,
  accent: AccentPalette,
  active: boolean
) {
  if (!active) return 'rgba(180, 190, 208, 0.28)';
  const t = total > 1 ? i / (total - 1) : 0;

  if (colorMode === 'pearl') {
    const grad = ctx.createLinearGradient(x, y, x, y + Math.max(1, h));
    grad.addColorStop(0, '#FFFFFF');
    grad.addColorStop(1, 'rgba(226, 232, 240, 0.25)');
    return grad;
  }
  if (colorMode === 'aurora') {
    return `hsl(${Math.round(t * 250 + 165) % 360}, 95%, 68%)`;
  }
  if (colorMode === 'sunset') {
    return `hsl(${Math.round(t * 68 + 10)}, 95%, 64%)`;
  }
  if (colorMode === 'ice') {
    return `hsl(${Math.round(t * 58 + 182)}, 96%, 72%)`;
  }
  if (colorMode === 'dual') {
    const grad = ctx.createLinearGradient(x, y, x + Math.max(1, w), y + Math.max(1, h));
    grad.addColorStop(0, accent.primary);
    grad.addColorStop(1, accent.secondary);
    return grad;
  }
  const grad = ctx.createLinearGradient(x, y, x, y + Math.max(1, h));
  grad.addColorStop(0, accent.primary);
  grad.addColorStop(1, accent.soft);
  return grad;
}

export function Visualizer({
  analyser,
  isPlaying,
  styleMode,
  colorMode,
  accent,
  stickCount,
  heightPx,
  thicknessPx,
  roundnessPct = 100,
  speed = 1,
  glow,
  glowIntensity = 12,
  mode = 'linear',
}: VisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const peaksRef = useRef<number[]>([]);

  useEffect(() => {
    if (styleMode === 'none') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    const binLen = analyser ? analyser.frequencyBinCount : 64;
    const dataArray = new Uint8Array(binLen);
    let phase = 0;

    if (peaksRef.current.length !== stickCount) {
      peaksRef.current = new Array(stickCount).fill(0.1);
    }

    const draw = () => {
      const dpr = window.devicePixelRatio || 1;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (width === 0 || height === 0) return;

      if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      phase += 0.048 * speed;
      let hasLiveFreq = false;
      if (analyser && isPlaying) {
        analyser.getByteFrequencyData(dataArray);
        for (let k = 0; k < Math.min(dataArray.length, 32); k++) {
          if (dataArray[k] > 5) {
            hasLiveFreq = true;
            break;
          }
        }
      }

      const sampleValue = (i: number, total: number) => {
        if (!isPlaying) return 0.14 + 0.08 * Math.sin(i * 0.55);
        if (prefersReduced) return 0.28 + 0.2 * Math.sin(i * 0.6);
        if (hasLiveFreq) {
          const idx = Math.floor((i / Math.max(1, total)) * Math.min(dataArray.length, 92));
          return Math.max(0.08, dataArray[idx] / 255);
        }
        return (
          0.22 +
          0.32 * Math.abs(Math.sin(phase + i * 0.34)) +
          0.2 * Math.abs(Math.cos(phase * 1.28 - i * 0.19))
        );
      };

      const radiusFromWidth = (w: number) => Math.max(0, (w / 2) * (roundnessPct / 100));

      if (glow && isPlaying && glowIntensity > 0) {
        ctx.shadowBlur = glowIntensity;
        ctx.shadowColor = colorMode === 'pearl' ? 'rgba(255,255,255,0.68)' : accent.glow;
      } else {
        ctx.shadowBlur = 0;
      }

      if (mode === 'ring') {
        const cx = width / 2;
        const cy = height / 2;
        const baseR = Math.min(width, height) * 0.38;
        const maxLen = Math.min(width, height) * 0.11;
        const count = Math.max(24, Math.min(64, stickCount));

        if (styleMode === 'petal-aura' || styleMode === 'radial-wave') {
          const loops = styleMode === 'radial-wave' ? 2 : 1;
          for (let lp = 0; lp < loops; lp++) {
            ctx.beginPath();
            for (let i = 0; i <= count; i++) {
              const idx = i % count;
              const angle = (idx / count) * Math.PI * 2 + phase * (lp === 0 ? 0.15 : -0.12);
              const v = sampleValue(idx, count);
              const r =
                baseR +
                lp * 10 +
                Math.sin(idx * (styleMode === 'petal-aura' ? 2 : 4) + phase) * 5 +
                v * maxLen * 0.85;
              const x = cx + Math.cos(angle) * r;
              const y = cy + Math.sin(angle) * r;
              if (i === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.closePath();
            ctx.strokeStyle =
              lp === 0
                ? isPlaying
                  ? accent.primary
                  : 'rgba(180,190,208,0.25)'
                : accent.secondary;
            ctx.lineWidth = Math.max(2, thicknessPx * (lp === 0 ? 0.78 : 0.5));
            ctx.stroke();
          }
        } else {
          for (let i = 0; i < count; i++) {
            const angle = (i / count) * Math.PI * 2 - Math.PI / 2 + phase * 0.08;
            const v = sampleValue(i, count);
            const len = Math.max(4, v * maxLen);
            const x1 = cx + Math.cos(angle) * baseR;
            const y1 = cy + Math.sin(angle) * baseR;
            const x2 = cx + Math.cos(angle) * (baseR + len);
            const y2 = cy + Math.sin(angle) * (baseR + len);

            ctx.strokeStyle = getStrokeOrFill(ctx, x1, y1, x2 - x1, y2 - y1, i, count, colorMode, accent, isPlaying);
            ctx.lineWidth = Math.max(2.5, thicknessPx * 0.85);
            ctx.lineCap = roundnessPct > 40 ? 'round' : 'butt';
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();
          }
        }
      } else if (styleMode === 'comet-trail') {
        const count = Math.max(16, stickCount);
        for (let i = 0; i < count; i++) {
          const v = sampleValue(i, count);
          const x = ((i / count + phase * 0.05) % 1) * width;
          const y = height / 2 + Math.sin(i * 0.8 + phase) * v * height * 0.36;
          const trail = 12 + v * 36;
          const grad = ctx.createLinearGradient(x - trail, y, x, y);
          grad.addColorStop(0, 'rgba(0,0,0,0)');
          grad.addColorStop(1, isPlaying ? accent.primary : 'rgba(180,190,208,0.2)');
          ctx.strokeStyle = grad;
          ctx.lineWidth = Math.max(2, thicknessPx * 0.75);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(x - trail, y);
          ctx.lineTo(x, y);
          ctx.stroke();
        }
      } else if (styleMode === 'prism-bars') {
        const count = Math.max(12, Math.min(40, stickCount));
        const gap = 4;
        const w = Math.max(4, (width - gap * (count - 1)) / count);
        for (let i = 0; i < count; i++) {
          const v = sampleValue(i, count);
          const h = Math.max(6, v * (height - 8));
          const x = i * (w + gap);
          const y = height - h;
          ctx.fillStyle = getStrokeOrFill(ctx, x, y, w, h, i, count, colorMode, accent, isPlaying);
          ctx.beginPath();
          ctx.moveTo(x + w / 2, y);
          ctx.lineTo(x + w, height);
          ctx.lineTo(x, height);
          ctx.closePath();
          ctx.fill();
        }
      } else if (styleMode === 'wave' || styleMode === 'neon-thread') {
        const midY = height / 2;
        const count = Math.max(22, stickCount);
        const step = width / (count - 1);
        const layers = styleMode === 'neon-thread' ? 3 : 2;
        for (let l = 0; l < layers; l++) {
          ctx.beginPath();
          const sign = l === 1 ? -1 : 1;
          const ampScale = l === 0 ? 0.42 : l === 1 ? 0.34 : 0.22;
          ctx.globalAlpha = l === 0 ? 1 : l === 1 ? 0.68 : 0.45;
          for (let i = 0; i < count; i++) {
            const v = sampleValue((i + l * 3) % count, count);
            const x = i * step;
            const y = midY + sign * Math.sin(i * 0.45 + phase + l) * v * (height * ampScale);
            if (i === 0) ctx.moveTo(x, y);
            else {
              const px = (i - 1) * step;
              ctx.quadraticCurveTo(px, y, (px + x) / 2, y);
            }
          }
          ctx.strokeStyle = getStrokeOrFill(ctx, 0, 0, width, height, l * 6, count, colorMode, accent, isPlaying);
          ctx.lineWidth = Math.max(2, thicknessPx * (l === 0 ? 0.72 : 0.5));
          ctx.lineCap = 'round';
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      } else if (styleMode === 'aurora-ribbon' || styleMode === 'spectrum-hill') {
        const count = Math.max(20, stickCount);
        const step = width / (count - 1);
        const baseY = styleMode === 'spectrum-hill' ? height - 2 : height * 0.62;
        ctx.beginPath();
        ctx.moveTo(0, height);
        for (let i = 0; i < count; i++) {
          const v = sampleValue(i, count);
          const x = i * step;
          const y =
            baseY -
            v * (height * (styleMode === 'spectrum-hill' ? 0.85 : 0.56)) +
            (styleMode === 'aurora-ribbon' ? Math.sin(phase + i * 0.3) * 6 : 0);
          ctx.lineTo(x, Math.max(2, y));
        }
        ctx.lineTo(width, height);
        ctx.closePath();
        const grad = ctx.createLinearGradient(0, 0, width, height);
        grad.addColorStop(0, isPlaying ? accent.primary : 'rgba(180,190,208,0.22)');
        grad.addColorStop(0.55, isPlaying ? accent.secondary : 'rgba(180,190,208,0.1)');
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.globalAlpha = 0.45;
        ctx.fill();
        ctx.globalAlpha = 1;

        ctx.beginPath();
        for (let i = 0; i < count; i++) {
          const v = sampleValue(i, count);
          const x = i * step;
          const y =
            baseY -
            v * (height * (styleMode === 'spectrum-hill' ? 0.85 : 0.56)) +
            (styleMode === 'aurora-ribbon' ? Math.sin(phase + i * 0.3) * 6 : 0);
          if (i === 0) ctx.moveTo(x, Math.max(2, y));
          else ctx.lineTo(x, Math.max(2, y));
        }
        ctx.strokeStyle = getStrokeOrFill(ctx, 0, 0, width, height, 0, count, colorMode, accent, isPlaying);
        ctx.lineWidth = Math.max(2, thicknessPx * 0.65);
        ctx.stroke();
      } else if (styleMode === 'double-helix') {
        const count = Math.max(16, Math.min(44, stickCount));
        const step = width / (count - 1);
        const midY = height / 2;
        for (let i = 0; i < count; i++) {
          const v = sampleValue(i, count);
          const x = i * step;
          const amp = height * 0.38 * Math.max(0.28, v);
          const y1 = midY + Math.sin(i * 0.42 + phase) * amp;
          const y2 = midY - Math.sin(i * 0.42 + phase) * amp;
          ctx.strokeStyle = 'rgba(255,255,255,0.18)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(x, y1);
          ctx.lineTo(x, y2);
          ctx.stroke();
          ctx.fillStyle = getStrokeOrFill(ctx, x, y1, 4, 4, i, count, colorMode, accent, isPlaying);
          ctx.beginPath();
          ctx.arc(x, y1, Math.max(2.5, thicknessPx * 0.7), 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = isPlaying ? accent.secondary : 'rgba(180,190,208,0.28)';
          ctx.beginPath();
          ctx.arc(x, y2, Math.max(2.2, thicknessPx * 0.62), 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (styleMode === 'equalizer-dots') {
        const cols = Math.max(14, Math.min(40, stickCount));
        const rows = 7;
        const cellW = width / cols;
        const dotSize = Math.max(3, Math.min(thicknessPx + 1.5, cellW * 0.62));
        const gapY = (height - rows * dotSize) / Math.max(1, rows + 1);
        for (let c = 0; c < cols; c++) {
          const activeRows = Math.max(1, Math.round(sampleValue(c, cols) * rows));
          const x = c * cellW + (cellW - dotSize) / 2;
          for (let r = 0; r < rows; r++) {
            const y = height - (r + 1) * (dotSize + gapY);
            ctx.fillStyle =
              r < activeRows
                ? getStrokeOrFill(ctx, x, y, dotSize, dotSize, c, cols, colorMode, accent, isPlaying)
                : 'rgba(180,190,208,0.12)';
            ctx.beginPath();
            ctx.roundRect(x, y, dotSize, dotSize, radiusFromWidth(dotSize));
            ctx.fill();
          }
        }
      } else if (styleMode === 'particles') {
        const count = Math.max(18, stickCount);
        for (let i = 0; i < count; i++) {
          const v = sampleValue(i, count);
          const x = (i / (count - 1)) * (width - 12) + 6;
          const y = height / 2 + Math.sin(phase * 1.1 + i * 0.9) * v * (height * 0.42);
          const r = Math.max(2, v * (thicknessPx + 3.5));
          ctx.fillStyle = getStrokeOrFill(ctx, x, y, r * 2, r * 2, i, count, colorMode, accent, isPlaying);
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (styleMode === 'orb-pulse') {
        const cx = width / 2;
        const cy = height / 2;
        const energy = sampleValue(4, 16);
        for (let r = 0; r < 4; r++) {
          const rad = height * 0.16 + r * 11 + energy * (18 + r * 5);
          ctx.strokeStyle = getStrokeOrFill(ctx, cx - rad, cy - rad, rad * 2, rad * 2, r, 4, colorMode, accent, isPlaying);
          ctx.globalAlpha = Math.max(0.18, 0.9 - r * 0.2);
          ctx.lineWidth = Math.max(1.5, thicknessPx * 0.65);
          ctx.beginPath();
          ctx.ellipse(cx, cy, rad * 2.1, rad * 0.56, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      } else if (styleMode === 'sound-arc') {
        const count = Math.max(18, stickCount);
        const cx = width / 2;
        const baseY = height + 10;
        const radius = Math.min(width * 0.46, height * 1.35);
        for (let i = 0; i < count; i++) {
          const t = i / (count - 1);
          const angle = Math.PI + t * Math.PI * 0.92 + Math.PI * 0.04;
          const v = sampleValue(i, count);
          const len = 6 + v * (height * 0.52);
          const x1 = cx + Math.cos(angle) * (radius - height * 0.35);
          const y1 = baseY + Math.sin(angle) * (radius - height * 0.35);
          const x2 = cx + Math.cos(angle) * (radius - height * 0.35 + len);
          const y2 = baseY + Math.sin(angle) * (radius - height * 0.35 + len);
          ctx.strokeStyle = getStrokeOrFill(ctx, x1, y1, 4, len, i, count, colorMode, accent, isPlaying);
          ctx.lineWidth = Math.max(2, thicknessPx * 0.78);
          ctx.lineCap = roundnessPct > 40 ? 'round' : 'butt';
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        }
      } else if (styleMode === 'minimal-pulse') {
        const midY = height / 2;
        ctx.beginPath();
        const count = 60;
        for (let i = 0; i < count; i++) {
          const x = (i / (count - 1)) * width;
          const centerWeight = Math.exp(-Math.pow((i - count / 2) / 10, 2));
          const v = sampleValue(i % 24, 24);
          const y = midY - Math.sin(i * 0.75 + phase * 1.4) * v * centerWeight * height * 0.48;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = getStrokeOrFill(ctx, 0, 0, width, height, 0, 2, colorMode, accent, isPlaying);
        ctx.lineWidth = Math.max(2, thicknessPx * 0.65);
        ctx.lineCap = 'round';
        ctx.stroke();
      } else if (styleMode === 'glow') {
        const avg =
          Array.from({ length: 12 }, (_, idx) => sampleValue(idx, 12)).reduce((a, b) => a + b, 0) / 12;
        const grad = ctx.createRadialGradient(
          width / 2,
          height / 2,
          4,
          width / 2,
          height / 2,
          width * (0.28 + avg * 0.24)
        );
        grad.addColorStop(0, isPlaying ? accent.primary : 'rgba(180,190,208,0.22)');
        grad.addColorStop(0.55, isPlaying ? accent.secondary : 'rgba(180,190,208,0.08)');
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(width / 2, height / 2, width * 0.48, height * (0.28 + avg * 0.28), 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const count = stickCount;
        const gap = Math.max(2, Math.min(8, (width - count * thicknessPx) / Math.max(1, count - 1)));
        const actualWidth = Math.min(thicknessPx + 3, Math.max(2, (width - gap * (count - 1)) / count));
        const totalDrawWidth = count * actualWidth + (count - 1) * gap;
        const startX = (width - totalDrawWidth) / 2;

        for (let i = 0; i < count; i++) {
          const v = sampleValue(i, count);
          const barH = Math.max(5, v * (height - 10));
          const x = startX + i * (actualWidth + gap);
          const y =
            styleMode === 'caps' || styleMode === 'mirror-bars'
              ? (height - barH) / 2
              : height - barH - 2;

          ctx.fillStyle = getStrokeOrFill(ctx, x, y, actualWidth, barH, i, count, colorMode, accent, isPlaying);
          ctx.beginPath();
          ctx.roundRect(x, y, actualWidth, barH, radiusFromWidth(actualWidth));
          ctx.fill();

          if (styleMode === 'mirror-bars') {
            ctx.fillStyle = 'rgba(255,255,255,0.65)';
            ctx.fillRect(x, height / 2 - 0.75, actualWidth, 1.5);
          }

          if (styleMode === 'bars') {
            const prevPeak = peaksRef.current[i] ?? 0.1;
            const nextPeak = v > prevPeak ? v : Math.max(0.1, prevPeak - 0.015 * speed);
            peaksRef.current[i] = nextPeak;
            const capY = Math.max(1, height - nextPeak * (height - 10) - 6);
            ctx.fillStyle = isPlaying ? '#FFFFFF' : 'rgba(180,185,198,0.35)';
            ctx.beginPath();
            ctx.roundRect(x, capY, actualWidth, 3, radiusFromWidth(actualWidth));
            ctx.fill();
          }
        }
      }

      ctx.restore();
      if (isPlaying && !prefersReduced) {
        rafId = requestAnimationFrame(draw);
      }
    };

    draw();
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [accent, analyser, colorMode, glow, glowIntensity, heightPx, isPlaying, mode, roundnessPct, speed, stickCount, styleMode, thicknessPx]);

  if (styleMode === 'none') return null;

  return (
    <canvas
      ref={canvasRef}
      style={mode === 'linear' ? { height: `${heightPx}px` } : undefined}
      className={mode === 'ring' ? 'pointer-events-none absolute inset-0 h-full w-full' : 'w-full'}
      aria-hidden="true"
    />
  );
}
