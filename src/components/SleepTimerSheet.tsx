import { Clock, Disc, Minus, Plus, X } from 'lucide-react';
import { useState } from 'react';
import { formatTime } from '../utils/format';

interface SleepTimerSheetProps {
  open: boolean;
  remainingSec: number | null;
  totalSec: number | null;
  stopAfterTrack: boolean;
  fadeOut: boolean;
  onClose: () => void;
  onSetMinutes: (minutes: number | null) => void;
  onSetEndOfTrack: (enabled: boolean) => void;
  onToggleFadeOut: (enabled: boolean) => void;
}

const PRESETS = [5, 10, 15, 30, 45, 60];

export function SleepTimerSheet({
  open,
  remainingSec,
  totalSec,
  stopAfterTrack,
  fadeOut,
  onClose,
  onSetMinutes,
  onSetEndOfTrack,
  onToggleFadeOut,
}: SleepTimerSheetProps) {
  const [customMin, setCustomMin] = useState(25);

  if (!open) return null;

  const pct = ((customMin - 1) / 179) * 100;
  const countdownPct =
    remainingSec !== null && totalSec && totalSec > 0
      ? Math.max(0, Math.min(100, (remainingSec / totalSec) * 100))
      : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-3 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="স্লিপ টাইমার"
    >
      <div
        className="animate-sheet-up liquid-glass-strong card-dynamic-radius w-full max-w-md space-y-5 p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto -mt-1 h-1.5 w-11 rounded-full bg-[var(--text-muted)]/35 sm:hidden" />

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <Clock className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-lg font-bold text-[var(--text-primary)]">স্লিপ টাইমার</h3>
              <p className="text-xs text-[var(--text-secondary)] tabular-nums">
                {remainingSec !== null
                  ? `${formatTime(remainingSec)} পর বন্ধ হবে`
                  : stopAfterTrack
                  ? 'এই গান শেষ হলেই বন্ধ হবে'
                  : 'শেষ ১২ সেকেন্ডে সফট ফেড-আউট সহ'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="jelly-btn flex h-10 w-10 items-center justify-center rounded-full border border-[var(--glass-stroke)] bg-white/5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Live countdown bar when active */}
        {remainingSec !== null && (
          <div className="space-y-1.5 rounded-2xl border border-[var(--glass-stroke)] bg-[var(--accent-soft)]/50 p-3">
            <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-primary)] tabular-nums">
              <span>চলমান কাউন্টডাউন</span>
              <span className="font-mono text-[var(--accent)]">{formatTime(remainingSec)}</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-black/25">
              <div
                className="h-full rounded-full transition-all duration-1000"
                style={{
                  width: `${countdownPct}%`,
                  background: 'linear-gradient(90deg, var(--accent), var(--accent-2))',
                }}
              />
            </div>
          </div>
        )}

        {/* Quick presets */}
        <div className="grid grid-cols-3 gap-2">
          {PRESETS.map((min) => (
            <button
              key={min}
              type="button"
              onClick={() => {
                onSetMinutes(min);
                onClose();
              }}
              className="jelly-btn min-h-[44px] rounded-2xl border border-[var(--glass-stroke)] bg-white/[0.04] text-sm font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)] tabular-nums"
            >
              {min} মিনিট
            </button>
          ))}
        </div>

        {/* Custom ±5 Min Stepper + Slider */}
        <div className="space-y-3 rounded-2xl border border-[var(--glass-stroke)] bg-black/15 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[var(--text-secondary)]">
              কাস্টম সময় (±৫ মিনিট)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCustomMin((m) => Math.max(1, m - 5))}
                aria-label="৫ মিনিট কমান"
                className="jelly-btn flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--glass-stroke)] bg-white/10 text-[var(--text-primary)]"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="w-12 text-center font-mono text-sm font-bold text-[var(--accent)] tabular-nums">
                {customMin} মি.
              </span>
              <button
                type="button"
                onClick={() => setCustomMin((m) => Math.min(180, m + 5))}
                aria-label="৫ মিনিট বাড়ান"
                className="jelly-btn flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--glass-stroke)] bg-white/10 text-[var(--text-primary)]"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <input
            type="range"
            min={1}
            max={180}
            step={1}
            value={customMin}
            onChange={(e) => setCustomMin(Number(e.target.value))}
            className="sur-slider w-full"
            style={{
              background: `linear-gradient(to right, var(--accent) 0%, var(--accent) ${pct}%, rgba(148,163,184,0.28) ${pct}%, rgba(148,163,184,0.28) 100%)`,
              height: '5px',
              borderRadius: '9999px',
            }}
          />

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                onSetMinutes(customMin);
                onClose();
              }}
              className="jelly-btn liquid-cta min-h-[44px] flex-1 rounded-2xl text-sm font-bold text-[#060913] tabular-nums"
            >
              {customMin} মিনিট সেট করুন
            </button>
            {(remainingSec !== null || stopAfterTrack) && (
              <button
                type="button"
                onClick={() => {
                  onSetMinutes(null);
                  onSetEndOfTrack(false);
                  onClose();
                }}
                className="jelly-btn min-h-[44px] rounded-2xl border border-red-500/30 bg-red-500/10 px-4 text-xs font-semibold text-red-400"
              >
                বন্ধ
              </button>
            )}
          </div>
        </div>

        {/* End of Track & 12-second soft fade-out */}
        <div className="divide-y divide-[var(--glass-stroke)] rounded-2xl border border-[var(--glass-stroke)] bg-white/[0.03] px-4">
          <button
            type="button"
            onClick={() => {
              onSetEndOfTrack(!stopAfterTrack);
              onClose();
            }}
            className="flex min-h-[48px] w-full items-center justify-between gap-2 text-left"
          >
            <span className="flex items-center gap-2.5 text-sm font-medium text-[var(--text-primary)]">
              <Disc className="h-4 w-4 text-[var(--accent)]" />
              এই গান শেষ হলেই বন্ধ করুন
            </span>
            <span
              className={`text-xs font-semibold ${
                stopAfterTrack ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
              }`}
            >
              {stopAfterTrack ? 'চালু' : 'বন্ধ'}
            </span>
          </button>

          <label className="flex min-h-[48px] cursor-pointer items-center justify-between gap-2">
            <span className="text-sm font-medium text-[var(--text-primary)]">
              শেষ ১২ সেকেন্ডে সফট ফেড-আউট
            </span>
            <input
              type="checkbox"
              checked={fadeOut}
              onChange={(e) => onToggleFadeOut(e.target.checked)}
              className="peer sr-only"
            />
            <span className="relative h-7 w-12 shrink-0 rounded-full bg-slate-500/35 transition-colors peer-checked:bg-[var(--accent)]">
              <span
                className={`absolute left-1 top-1 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                  fadeOut ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </span>
          </label>
        </div>
      </div>
    </div>
  );
}
