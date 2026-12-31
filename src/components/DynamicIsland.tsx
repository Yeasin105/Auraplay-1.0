import { Music2, Pause, Play, SkipForward } from 'lucide-react';
import { COVER_ART_URL, type Track } from '../types';

interface DynamicIslandProps {
  track: Track | null;
  isPlaying: boolean;
  progressPct: number;
  onExpand: () => void;
  onPlayPause: () => void;
  onNext: () => void;
}

export function DynamicIsland({
  track,
  isPlaying,
  progressPct,
  onExpand,
  onPlayPause,
  onNext,
}: DynamicIslandProps) {
  if (!track) return null;

  return (
    <div className="liquid-glass-strong relative mx-auto flex h-14 max-w-md items-center gap-3 overflow-hidden rounded-full px-2.5 shadow-2xl">
      {/* Subtle bottom progress hairline */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-3 right-3 h-[2px] overflow-hidden rounded-full bg-white/10"
      >
        <div
          className="h-full rounded-full transition-all duration-150"
          style={{
            width: `${Math.max(0, Math.min(100, progressPct))}%`,
            background: 'linear-gradient(90deg, var(--accent), var(--accent-2))',
          }}
        />
      </div>

      <button
        type="button"
        onClick={onExpand}
        className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
      >
        <div
          className={`relative h-9 w-9 shrink-0 overflow-hidden rounded-full border border-white/25 bg-black/40 ${
            isPlaying ? 'animate-vinyl' : 'animate-vinyl-paused'
          }`}
        >
          <img
            src={COVER_ART_URL}
            alt={track.title}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
          <span className="sr-only">প্লেয়ার খুলুন</span>
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-bold text-[var(--text-primary)]">{track.title}</p>
          <p className="flex items-center gap-1 truncate text-[11px] text-[var(--text-secondary)]">
            <Music2 className="h-3 w-3 shrink-0 text-[var(--accent)]" />
            <span className="truncate">{track.artist}</span>
          </p>
        </div>
      </button>

      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={onPlayPause}
          aria-label={isPlaying ? 'থামান' : 'চালান'}
          className="jelly-btn liquid-cta flex h-9 w-9 items-center justify-center rounded-full text-[#060913]"
        >
          {isPlaying ? (
            <Pause className="h-4 w-4" fill="currentColor" />
          ) : (
            <Play className="h-4 w-4 translate-x-[1px]" fill="currentColor" />
          )}
        </button>

        <button
          type="button"
          onClick={onNext}
          aria-label="পরের গান"
          className="jelly-btn flex h-9 w-9 items-center justify-center rounded-full text-[var(--text-primary)] hover:bg-white/10"
        >
          <SkipForward className="h-4 w-4" fill="currentColor" />
        </button>
      </div>
    </div>
  );
}
