import { useRef, type PointerEvent } from 'react';
import type { AccentPalette, SeekbarStyleId } from '../types';

interface SeekbarProps {
  value: number;
  max: number;
  styleId: SeekbarStyleId;
  accent: AccentPalette;
  isPlaying?: boolean;
  onChange: (nextVal: number) => void;
}

export function Seekbar({
  value,
  max,
  styleId,
  accent,
  isPlaying = false,
  onChange,
}: SeekbarProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const safeMax = max > 0 ? max : 1;
  const pct = Math.max(0, Math.min(100, (value / safeMax) * 100));

  const updateFromClientX = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    onChange(ratio * safeMax);
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromClientX(e.clientX);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    updateFromClientX(e.clientX);
  };

  const handlePointerUp = () => {
    draggingRef.current = false;
  };

  const barCount = 34;

  const renderThumb = () => {
    const baseStyle = {
      left: `${pct}%`,
      transform: 'translate(-50%, -50%)',
    };

    switch (styleId) {
      case 'heart-trail':
        return (
          <span
            style={{ ...baseStyle, color: accent.primary }}
            className="pointer-events-none absolute top-1/2 text-base leading-none drop-shadow"
          >
            ♥
          </span>
        );
      case 'stardust':
        return (
          <span
            style={{ ...baseStyle, color: accent.primary }}
            className="pointer-events-none absolute top-1/2 text-base leading-none drop-shadow"
          >
            ✦
          </span>
        );
      case 'music-note':
        return (
          <span
            style={{ ...baseStyle, color: accent.primary }}
            className="pointer-events-none absolute top-1/2 text-base font-bold leading-none drop-shadow"
          >
            ♪
          </span>
        );
      case 'rocket-arrow':
        return (
          <span
            style={{ ...baseStyle, color: accent.primary }}
            className="pointer-events-none absolute top-1/2 text-sm font-bold leading-none drop-shadow"
          >
            ➤
          </span>
        );
      case 'moonlight':
        return (
          <span
            style={{ ...baseStyle, color: accent.primary }}
            className="pointer-events-none absolute top-1/2 text-base leading-none drop-shadow"
          >
            ☾
          </span>
        );
      case 'diamond-prism':
        return (
          <span
            style={{
              ...baseStyle,
              background: `linear-gradient(135deg, ${accent.primary}, ${accent.secondary})`,
              boxShadow: `0 0 12px ${accent.glow}`,
              transform: 'translate(-50%, -50%) rotate(45deg)',
            }}
            className="pointer-events-none absolute top-1/2 h-3.5 w-3.5 border border-white/80"
          />
        );
      case 'jelly-drop':
        return (
          <span
            style={{
              ...baseStyle,
              background: `radial-gradient(circle at 30% 30%, #fff, ${accent.primary} 60%, ${accent.secondary})`,
              boxShadow: `0 3px 14px ${accent.glow}`,
            }}
            className="pointer-events-none absolute top-1/2 h-5 w-4 rounded-[55%_55%_65%_65%/65%_65%_45%_45%]"
          />
        );
      case 'analog-tape':
        return (
          <span
            style={{
              ...baseStyle,
              background: '#fff',
              boxShadow: `0 0 10px ${accent.glow}`,
            }}
            className="pointer-events-none absolute top-1/2 h-5 w-1.5 rounded-full border border-black/20"
          />
        );
      case 'glass-pill':
        return (
          <span
            style={{
              ...baseStyle,
              boxShadow: `0 2px 10px ${accent.glow}`,
            }}
            className="pointer-events-none absolute top-1/2 h-4 w-6 rounded-full border border-white/80 bg-white/80 backdrop-blur-sm"
          />
        );
      default:
        return (
          <span
            style={{
              ...baseStyle,
              borderColor: accent.primary,
              boxShadow: `0 2px 12px ${accent.glow}`,
            }}
            className="pointer-events-none absolute top-1/2 h-4 w-4 rounded-full border-2 bg-white"
          />
        );
    }
  };

  const renderTrack = () => {
    const fillGrad =
      styleId === 'rainbow-aurora'
        ? 'linear-gradient(90deg, #38bdf8, #818cf8, #ec4899, #f59e0b)'
        : `linear-gradient(90deg, ${accent.primary}, ${accent.secondary})`;

    if (styleId === 'eq-bar' || styleId === 'dot-matrix') {
      return (
        <div className="flex h-6 w-full items-center justify-between gap-[2px]">
          {Array.from({ length: barCount }).map((_, idx) => {
            const barPct = (idx / (barCount - 1)) * 100;
            const active = barPct <= pct;
            const h =
              styleId === 'dot-matrix'
                ? 6
                : 8 + Math.round(Math.abs(Math.sin(idx * 0.72 + (isPlaying ? 0.6 : 0))) * 14);
            return (
              <span
                key={idx}
                style={{
                  height: `${h}px`,
                  background: active ? fillGrad : 'rgba(148,163,184,0.26)',
                  borderRadius: styleId === 'dot-matrix' ? '999px' : '2px',
                }}
                className="flex-1 transition-colors duration-100"
              />
            );
          })}
        </div>
      );
    }

    if (styleId === 'bead-chain') {
      return (
        <div className="flex w-full items-center justify-between">
          {Array.from({ length: 18 }).map((_, idx) => {
            const active = (idx / 17) * 100 <= pct;
            return (
              <span
                key={idx}
                style={{
                  background: active ? accent.primary : 'rgba(148,163,184,0.28)',
                  boxShadow: active ? `0 0 6px ${accent.glow}` : 'none',
                }}
                className="h-2.5 w-2.5 rounded-full"
              />
            );
          })}
        </div>
      );
    }

    if (styleId === 'dash-line') {
      return (
        <div className="flex w-full items-center justify-between gap-1">
          {Array.from({ length: 16 }).map((_, idx) => {
            const active = (idx / 15) * 100 <= pct;
            return (
              <span
                key={idx}
                style={{
                  background: active ? fillGrad : 'rgba(148,163,184,0.28)',
                }}
                className="h-1 flex-1 rounded-full"
              />
            );
          })}
        </div>
      );
    }

    if (styleId === 'double-rail') {
      return (
        <div className="flex w-full flex-col gap-1.5">
          {[0, 1].map((row) => (
            <div key={row} className="relative h-1 w-full overflow-hidden rounded-full bg-slate-400/25">
              <div
                style={{ width: `${pct}%`, background: row === 0 ? accent.primary : accent.secondary }}
                className="h-full rounded-full"
              />
            </div>
          ))}
        </div>
      );
    }

    if (styleId === 'soft-wave' || styleId === 'spring-wire') {
      const d =
        styleId === 'spring-wire'
          ? 'M 0 12 Q 8 2 16 12 T 32 12 T 48 12 T 64 12 T 80 12 T 96 12 T 112 12 T 128 12 T 144 12 T 160 12 T 176 12 T 192 12 T 208 12 T 224 12 T 240 12 T 256 12 T 272 12 T 288 12 T 300 12'
          : 'M 0 12 Q 25 3 50 12 T 100 12 T 150 12 T 200 12 T 250 12 T 300 12';
      return (
        <svg viewBox="0 0 300 24" preserveAspectRatio="none" className="h-6 w-full overflow-visible">
          <path d={d} fill="none" stroke="rgba(148,163,184,0.3)" strokeWidth={2.5} strokeLinecap="round" />
          <clipPath id={`seek-clip-${styleId}`}>
            <rect x="0" y="0" width={pct * 3} height="24" />
          </clipPath>
          <path
            d={d}
            fill="none"
            stroke={accent.primary}
            strokeWidth={3}
            strokeLinecap="round"
            clipPath={`url(#seek-clip-${styleId})`}
          />
        </svg>
      );
    }

    if (styleId === 'vinyl-groove') {
      return (
        <div className="relative h-3 w-full overflow-hidden rounded-full border border-white/20 bg-black/35">
          <div
            style={{ width: `${pct}%`, background: fillGrad }}
            className="h-full rounded-full"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage:
                'repeating-linear-gradient(90deg, transparent 0 4px, rgba(255,255,255,0.14) 4px 5px)',
            }}
          />
        </div>
      );
    }

    if (styleId === 'analog-tape') {
      return (
        <div className="relative h-2.5 w-full overflow-hidden rounded-sm border border-white/20 bg-black/30">
          <div
            style={{ width: `${pct}%`, background: fillGrad }}
            className="h-full"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage:
                'repeating-linear-gradient(90deg, transparent 0 10px, rgba(255,255,255,0.35) 10px 11px)',
            }}
          />
        </div>
      );
    }

    const heightClass =
      styleId === 'glass-pill'
        ? 'h-3'
        : styleId === 'slim-crystal'
        ? 'h-[3px]'
        : styleId === 'neon-laser'
        ? 'h-1'
        : 'h-1.5';

    return (
      <div
        className={`relative w-full overflow-hidden rounded-full bg-slate-400/28 ${heightClass}`}
        style={
          styleId === 'glass-pill'
            ? { border: '1px solid rgba(255,255,255,0.3)' }
            : styleId === 'neon-laser'
            ? { boxShadow: `0 0 10px ${accent.glow}` }
            : undefined
        }
      >
        <div
          style={{
            width: `${pct}%`,
            background: fillGrad,
            boxShadow:
              styleId === 'neon-laser' || styleId === 'rainbow-aurora'
                ? `0 0 12px ${accent.glow}`
                : undefined,
          }}
          className="h-full rounded-full"
        />
      </div>
    );
  };

  return (
    <div
      ref={trackRef}
      role="slider"
      tabIndex={0}
      aria-label="গানের সময় পরিবর্তন করুন"
      aria-valuemin={0}
      aria-valuemax={Math.round(safeMax)}
      aria-valuenow={Math.round(value)}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') onChange(Math.min(safeMax, value + 5));
        if (e.key === 'ArrowLeft') onChange(Math.max(0, value - 5));
      }}
      className="relative flex h-9 w-full cursor-pointer select-none items-center touch-none focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
    >
      {renderTrack()}
      {renderThumb()}
    </div>
  );
}
