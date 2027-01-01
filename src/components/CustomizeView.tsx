import {
  BatteryCharging,
  Bell,
  Check,
  Heart,
  Moon,
  Pause,
  Repeat,
  RotateCcw,
  RotateCw,
  Shuffle,
  SkipBack,
  SkipForward,
  Sparkles,
  Sun,
  SunMedium,
  Waves,
  X,
} from 'lucide-react';
import { useState } from 'react';
import {
  ACCENT_PALETTES,
  ART_SHAPES,
  BACKGROUND_MOODS,
  EQ_FREQUENCIES,
  EQ_PRESETS,
  SEEKBAR_STYLES,
  VISUALIZER_STYLE_LIST,
  type AccentPalette,
  type CustomizationSettings,
  type NotificationSettings,
  type VisualizerColorMode,
} from '../types';
import { Seekbar } from './Seekbar';
import { Visualizer } from './Visualizer';

interface CustomizeViewProps {
  settings: CustomizationSettings;
  notificationSettings: NotificationSettings;
  batteryUnrestricted: boolean;
  notifPermissionGranted: boolean;
  isNativeAndroid: boolean;
  accent: AccentPalette;
  analyser: AnalyserNode | null;
  isPlaying: boolean;
  eqGains: number[];
  eqPreset: string;
  bassBoost: number;
  surroundWidth: number;
  wakeLockSupported: boolean;
  onChange: (patch: Partial<CustomizationSettings>) => void;
  onNotificationChange: (patch: Partial<NotificationSettings>) => void;
  onRequestBatteryUnrestricted: () => void;
  onRequestNotifPermission: () => void;
  onReset: () => void;
  onEqBandChange: (index: number, value: number) => void;
  onEqPresetSelect: (presetId: string) => void;
  onBassChange: (db: number) => void;
  onSurroundChange: (pct: number) => void;
  onEqReset: () => void;
}

type CustomSection = 'all' | 'notif' | 'glass' | 'theme' | 'mood' | 'seekbar' | 'viz' | 'shape' | 'eq';

const COLOR_MODES: Array<{ id: VisualizerColorMode; label: string }> = [
  { id: 'dual', label: 'ডুয়াল' },
  { id: 'accent', label: 'থিম' },
  { id: 'aurora', label: 'অরোরা' },
  { id: 'sunset', label: 'সানসেট' },
  { id: 'ice', label: 'আইস' },
  { id: 'pearl', label: 'পার্ল' },
];

export function CustomizeView({
  settings,
  notificationSettings,
  batteryUnrestricted,
  notifPermissionGranted,
  isNativeAndroid,
  accent,
  analyser,
  isPlaying,
  eqGains,
  eqPreset,
  bassBoost,
  surroundWidth,
  wakeLockSupported,
  onChange,
  onNotificationChange,
  onRequestBatteryUnrestricted,
  onRequestNotifPermission,
  onReset,
  onEqBandChange,
  onEqPresetSelect,
  onBassChange,
  onSurroundChange,
  onEqReset,
}: CustomizeViewProps) {
  const [section, setSection] = useState<CustomSection>('all');
  const [previewSeek, setPreviewSeek] = useState(58);

  const sliderTrack = (value: number, min: number, max: number) => {
    const pct = ((value - min) / (max - min)) * 100;
    return {
      background: `linear-gradient(to right, var(--accent) 0%, var(--accent) ${pct}%, rgba(148,163,184,0.28) ${pct}%, rgba(148,163,184,0.28) 100%)`,
      height: '5px',
      borderRadius: '9999px',
    };
  };

  const show = (key: CustomSection) => section === 'all' || section === key;

  const tabs: Array<{ id: CustomSection; label: string }> = [
    { id: 'all', label: 'সব' },
    { id: 'notif', label: 'নোটিফিকেশন ও ব্যাটারি' },
    { id: 'glass', label: 'গ্লাস ও জেলি' },
    { id: 'seekbar', label: 'সিকবার (২০)' },
    { id: 'theme', label: 'থিম (২০)' },
    { id: 'mood', label: 'মুড (২০)' },
    { id: 'viz', label: 'ওরা (২০)' },
    { id: 'shape', label: 'শেপ (২০)' },
    { id: 'eq', label: 'EQ (২০)' },
  ];

  const activeVizMeta = VISUALIZER_STYLE_LIST.find((s) => s.id === settings.visualizerStyle);

  return (
    <section className="animate-coloros-enter mx-auto w-full max-w-3xl space-y-5 pb-10">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            কাস্টম স্টুডিও
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            প্রতিটি ক্যাটাগরিতে ২০টি করে নেক্সট-লেভেল কাস্টমাইজেশন অপশন
          </p>
        </div>

        <button
          type="button"
          onClick={onReset}
          className="jelly-btn liquid-glass inline-flex min-h-[42px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-2xl px-3.5 text-xs font-semibold text-[var(--text-primary)]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          ডিফল্ট
        </button>
      </div>

      {/* Category Filter Strip */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSection(tab.id)}
            className={`jelly-btn min-h-[38px] shrink-0 whitespace-nowrap rounded-full px-4 text-xs font-semibold ${
              section === tab.id
                ? 'liquid-cta text-[#060913]'
                : 'liquid-glass text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 0. NOTIFICATION CUSTOMIZATION & BACKGROUND BATTERY OPTIMIZATION */}
      {show('notif') && (
        <div className="liquid-glass card-dynamic-radius space-y-5 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-[var(--accent)]" />
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                নোটিফিকেশন কাস্টমাইজেশন ও ব্যাকগ্রাউন্ড প্লেব্যাক
              </h3>
            </div>
            <span className="text-[11px] font-semibold text-[var(--accent)]">
              তাৎক্ষণিক আপডেট
            </span>
          </div>

          {/* Battery Optimization & Notification Permission Cards */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={onRequestBatteryUnrestricted}
              className="jelly-btn flex items-center justify-between gap-3 rounded-2xl border border-[var(--glass-stroke)] bg-white/[0.05] p-3.5 text-left"
            >
              <div className="flex items-start gap-2.5">
                <BatteryCharging className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]" />
                <div>
                  <p className="text-xs font-bold text-[var(--text-primary)]">
                    ব্যাটারি অপ্টিমাইজেশন বন্ধ করুন
                  </p>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    {batteryUnrestricted
                      ? 'চালু আছে — ব্যাকগ্রাউন্ডে বন্ধ হবে না'
                      : 'Samsung/Xiaomi-তে গান থামা আটকাতে ট্যাপ করুন'}
                  </p>
                </div>
              </div>
              <span
                className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ${
                  batteryUnrestricted
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'liquid-cta text-[#060913]'
                }`}
              >
                {batteryUnrestricted ? 'OK' : 'সেট করুন'}
              </span>
            </button>

            <button
              type="button"
              onClick={onRequestNotifPermission}
              className="jelly-btn flex items-center justify-between gap-3 rounded-2xl border border-[var(--glass-stroke)] bg-white/[0.05] p-3.5 text-left"
            >
              <div className="flex items-start gap-2.5">
                <Bell className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]" />
                <div>
                  <p className="text-xs font-bold text-[var(--text-primary)]">
                    লকস্ক্রিন নোটিফিকেশন অনুমতি
                  </p>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    {!isNativeAndroid
                      ? 'Android APK-তে কাজ করবে (Android 13+)'
                      : notifPermissionGranted
                        ? 'অনুমতি দেওয়া আছে'
                        : 'লকস্ক্রিনে কন্ট্রোল দেখাতে অনুমতি দিন'}
                  </p>
                </div>
              </div>
              <span
                className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ${
                  notifPermissionGranted
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'liquid-cta text-[#060913]'
                }`}
              >
                {notifPermissionGranted ? 'OK' : 'অনুমতি'}
              </span>
            </button>
          </div>

          {/* Live Notification Preview Card */}
          <div
            className="rounded-[20px] border p-3.5 transition-all"
            style={{
              background:
                notificationSettings.layoutStyle === 'custom'
                  ? `linear-gradient(135deg, #0b1020 0%, ${notificationSettings.accentHex}28 100%)`
                  : 'rgba(12, 16, 28, 0.85)',
              borderColor:
                notificationSettings.layoutStyle === 'custom'
                  ? `${notificationSettings.accentHex}66`
                  : 'rgba(255,255,255,0.14)',
            }}
          >
            <div className="flex items-center gap-3">
              {notificationSettings.showAlbumArt && (
                <div
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-white shadow"
                  style={{ background: notificationSettings.accentHex }}
                >
                  <Sparkles className="h-5 w-5 text-[#060913]" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                {notificationSettings.layoutStyle === 'custom' && (
                  <p
                    className="text-[10px] font-bold tracking-wide"
                    style={{ color: notificationSettings.accentHex }}
                  >
                    ওরা প্লে · AURA PLAY
                  </p>
                )}
                <p className="truncate text-sm font-bold text-white">রাতের আকাশে সুর</p>
                {notificationSettings.showArtist && (
                  <p className="truncate text-xs text-slate-300">অফলাইন মিডিয়া</p>
                )}
              </div>
              <div className="flex items-center gap-1.5 text-white/80">
                {notificationSettings.showFavorite && (
                  <Heart className="h-4 w-4" style={{ color: notificationSettings.accentHex }} />
                )}
                {notificationSettings.showClose && <X className="h-4 w-4" />}
              </div>
            </div>

            <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full w-2/5 rounded-full"
                style={{ background: notificationSettings.accentHex }}
              />
            </div>

            <div className="mt-2.5 flex items-center justify-center gap-3 text-white">
              {notificationSettings.showShuffle && (
                <Shuffle className="h-3.5 w-3.5" style={{ color: notificationSettings.accentHex }} />
              )}
              {notificationSettings.showRewind10 && <RotateCcw className="h-4 w-4" />}
              <SkipBack className="h-4 w-4" />
              <span
                className="flex h-8 w-8 items-center justify-center rounded-full"
                style={{ background: `${notificationSettings.accentHex}33`, color: notificationSettings.accentHex }}
              >
                <Pause className="h-4 w-4" fill="currentColor" />
              </span>
              <SkipForward className="h-4 w-4" />
              {notificationSettings.showForward10 && <RotateCw className="h-4 w-4" />}
              {notificationSettings.showRepeat && (
                <Repeat className="h-3.5 w-3.5" style={{ color: notificationSettings.accentHex }} />
              )}
            </div>
          </div>

          {/* Layout Style Selector: Standard Media3 MediaStyle vs Custom RemoteViews */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[var(--text-secondary)]">নোটিফিকেশন লেআউট স্টাইল</p>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'standard', title: 'Standard Media3', sub: 'সিস্টেম MediaStyle + সিকবার' },
                  { id: 'custom', title: 'Custom RemoteViews', sub: 'রঙিন কার্ড ও কাস্টম বাটন' },
                ] as const
              ).map((opt) => {
                const active = notificationSettings.layoutStyle === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onNotificationChange({ layoutStyle: opt.id })}
                    className={`jelly-btn rounded-2xl border p-3 text-left ${
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                        : 'border-[var(--glass-stroke)] bg-white/[0.03]'
                    }`}
                  >
                    <p className="text-xs font-bold text-[var(--text-primary)]">{opt.title}</p>
                    <p className="text-[11px] text-[var(--text-secondary)]">{opt.sub}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selectable Accent Color Theme for Notification */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[var(--text-secondary)]">
              নোটিফিকেশন অ্যাকসেন্ট কালার
            </p>
            <div className="flex flex-wrap gap-2">
              {ACCENT_PALETTES.slice(0, 12).map((p) => {
                const active = notificationSettings.accentHex.toLowerCase() === p.primary.toLowerCase();
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onNotificationChange({ accentHex: p.primary })}
                    aria-label={p.name}
                    className={`jelly-btn flex h-8 w-8 items-center justify-center rounded-full border-2 ${
                      active ? 'scale-110 border-white' : 'border-transparent'
                    }`}
                    style={{ background: p.primary }}
                  >
                    {active && <Check className="h-3.5 w-3.5 text-[#060913]" strokeWidth={3} />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Toggle Extra Buttons & Display Options */}
          <div className="grid grid-cols-1 gap-x-6 divide-y divide-[var(--glass-stroke)] sm:grid-cols-2 sm:divide-y-0">
            {(
              [
                { key: 'showShuffle', label: 'শাফেল (Shuffle) বাটন' },
                { key: 'showRepeat', label: 'রিপিট (Repeat) বাটন' },
                { key: 'showFavorite', label: 'প্রিয় / হার্ট (Favorite) বাটন' },
                { key: 'showRewind10', label: 'রিওয়াইন্ড (-10s) বাটন' },
                { key: 'showForward10', label: 'ফরওয়ার্ড (+10s) বাটন' },
                { key: 'showClose', label: 'ক্লোজ (Close) বাটন' },
                { key: 'showAlbumArt', label: 'অ্যালবাম আর্ট দেখান' },
                { key: 'showArtist', label: 'শিল্পীর নাম দেখান' },
                { key: 'keepWhenPaused', label: 'পজ করলেও নোটিফিকেশন রাখুন' },
              ] as Array<{ key: keyof NotificationSettings; label: string }>
            ).map((item) => {
              const checked = Boolean(notificationSettings[item.key]);
              return (
                <label
                  key={item.key}
                  className="flex min-h-[46px] cursor-pointer items-center justify-between border-b border-[var(--glass-stroke)]/60 py-2"
                >
                  <span className="text-xs font-medium text-[var(--text-primary)]">{item.label}</span>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => onNotificationChange({ [item.key]: e.target.checked })}
                    className="peer sr-only"
                  />
                  <span className="relative h-6 w-11 shrink-0 rounded-full bg-slate-500/35 transition-colors peer-checked:bg-[var(--accent)]">
                    <span
                      className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                        checked ? 'translate-x-5' : ''
                      }`}
                    />
                  </span>
                </label>
              );
            })}
          </div>
        </div>
      )}

      {/* 1. GLASS, RADIUS, JELLY & PLAYBACK TOGGLES */}
      {show('glass') && (
        <div className="liquid-glass card-dynamic-radius space-y-5 p-5">
          <h3 className="text-sm font-bold text-[var(--text-primary)]">
            ক্রিস্টাল গ্লাস, কোণা ও জেলি ফিজিক্স
          </h3>

          {/* Jelly Bounce % */}
          <div className="space-y-2.5 rounded-2xl border border-[var(--glass-stroke)] bg-white/[0.04] p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-[var(--text-primary)]">জেলি বাউন্স মাত্রা</span>
              <span className="font-mono text-base font-bold text-[var(--accent)] tabular-nums">
                {settings.jellyPercent}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={settings.jellyPercent}
              onChange={(e) => onChange({ jellyPercent: Number(e.target.value) })}
              className="sur-slider w-full"
              style={sliderTrack(settings.jellyPercent, 0, 100)}
            />
            <div className="flex gap-1.5">
              {[0, 30, 65, 100].map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => onChange({ jellyPercent: v })}
                  className={`jelly-btn min-h-[32px] flex-1 rounded-xl text-xs font-semibold tabular-nums ${
                    settings.jellyPercent === v
                      ? 'liquid-cta text-[#060913]'
                      : 'border border-[var(--glass-stroke)] bg-white/[0.04] text-[var(--text-secondary)]'
                  }`}
                >
                  {v}%
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-[var(--text-secondary)]">গ্লাস স্বচ্ছতা (15%–96%)</span>
                <span className="font-mono font-semibold text-[var(--accent)] tabular-nums">
                  {settings.glassOpacity}%
                </span>
              </div>
              <input
                type="range"
                min={15}
                max={96}
                step={1}
                value={settings.glassOpacity}
                onChange={(e) => onChange({ glassOpacity: Number(e.target.value) })}
                className="sur-slider w-full"
                style={sliderTrack(settings.glassOpacity, 15, 96)}
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-[var(--text-secondary)]">অরোরা গ্লো উজ্জ্বলতা</span>
                <span className="font-mono font-semibold text-[var(--accent)] tabular-nums">
                  {settings.auroraGlow}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={settings.auroraGlow}
                onChange={(e) => onChange({ auroraGlow: Number(e.target.value) })}
                className="sur-slider w-full"
                style={sliderTrack(settings.auroraGlow, 0, 100)}
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-[var(--text-secondary)]">কার্ডের কোণা (16–36)</span>
                <span className="font-mono font-semibold text-[var(--accent)] tabular-nums">
                  {settings.cardRadius}dp
                </span>
              </div>
              <input
                type="range"
                min={16}
                max={36}
                step={2}
                value={settings.cardRadius}
                onChange={(e) => onChange({ cardRadius: Number(e.target.value) })}
                className="sur-slider w-full"
                style={sliderTrack(settings.cardRadius, 16, 36)}
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-[var(--text-secondary)]">লাইট ব্লার (হালকা পারফরম্যান্স)</span>
                <span className="font-mono font-semibold text-[var(--accent)] tabular-nums">
                  {settings.glassBlur}px
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={32}
                step={2}
                value={settings.glassBlur}
                onChange={(e) => onChange({ glassBlur: Number(e.target.value) })}
                className="sur-slider w-full"
                style={sliderTrack(settings.glassBlur, 0, 32)}
              />
            </div>
          </div>

          <div className="divide-y divide-[var(--glass-stroke)]">
            <label className="flex min-h-[50px] cursor-pointer items-center justify-between py-2">
              <div className="flex items-start gap-2.5">
                <SunMedium className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                <div>
                  <p className="text-sm font-medium text-[var(--text-primary)]">স্ক্রিন সবসময় অন রাখুন</p>
                  <p className="text-xs text-[var(--text-muted)]">
                    {wakeLockSupported ? 'প্লে চলাকালীন স্ক্রিন বন্ধ হবে না' : 'ব্রাউজার সাপোর্ট সীমিত'}
                  </p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.wakeLockEnabled}
                onChange={(e) => onChange({ wakeLockEnabled: e.target.checked })}
                className="peer sr-only"
              />
              <span className="relative h-7 w-12 shrink-0 rounded-full bg-slate-500/35 transition-colors peer-checked:bg-[var(--accent)]">
                <span className={`absolute left-1 top-1 h-5 w-5 rounded-full bg-white shadow transition-transform ${settings.wakeLockEnabled ? 'translate-x-5' : ''}`} />
              </span>
            </label>

            <label className="flex min-h-[50px] cursor-pointer items-center justify-between py-2">
              <div>
                <p className="text-sm font-medium text-[var(--text-primary)]">স্ক্রিন অফে গান চালু রাখুন</p>
                <p className="text-xs text-[var(--text-muted)]">লকস্ক্রিন ও নোটিফিকেশন কন্ট্রোল চালু রাখবে</p>
              </div>
              <input
                type="checkbox"
                checked={settings.screenOffPlayback}
                onChange={(e) => onChange({ screenOffPlayback: e.target.checked })}
                className="peer sr-only"
              />
              <span className="relative h-7 w-12 shrink-0 rounded-full bg-slate-500/35 transition-colors peer-checked:bg-[var(--accent)]">
                <span className={`absolute left-1 top-1 h-5 w-5 rounded-full bg-white shadow transition-transform ${settings.screenOffPlayback ? 'translate-x-5' : ''}`} />
              </span>
            </label>
          </div>
        </div>
      )}

      {/* 2. 20 ANALOG & JELLY SEEKBAR STYLES */}
      {show('seekbar') && (
        <div className="liquid-glass card-dynamic-radius space-y-4 p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              সিকবার / গানের স্টিক স্টাইল ({SEEKBAR_STYLES.length}টি)
            </h3>
            <span className="text-xs text-[var(--accent)]">
              {SEEKBAR_STYLES.find((s) => s.id === settings.seekbarStyle)?.name}
            </span>
          </div>

          <div className="rounded-2xl border border-[var(--glass-stroke)] bg-black/20 px-4 py-3">
            <Seekbar
              value={previewSeek}
              max={100}
              styleId={settings.seekbarStyle}
              accent={accent}
              isPlaying={isPlaying}
              onChange={setPreviewSeek}
            />
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {SEEKBAR_STYLES.map((s) => {
              const active = settings.seekbarStyle === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onChange({ seekbarStyle: s.id })}
                  className={`jelly-btn min-h-[42px] truncate rounded-2xl px-2.5 text-xs font-semibold ${
                    active
                      ? 'liquid-cta text-[#060913]'
                      : 'border border-[var(--glass-stroke)] bg-white/[0.04] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {s.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. 20 ACCENT THEMES */}
      {show('theme') && (
        <div className="liquid-glass card-dynamic-radius space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              অ্যাকসেন্ট থিম ({ACCENT_PALETTES.length}টি)
            </h3>
            <div className="inline-flex items-center gap-1 rounded-2xl border border-[var(--glass-stroke)] bg-black/15 p-1">
              <button
                type="button"
                onClick={() => onChange({ themeMode: 'dark' })}
                className={`jelly-btn inline-flex min-h-[34px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold ${
                  settings.themeMode === 'dark' ? 'liquid-cta text-[#060913]' : 'text-[var(--text-secondary)]'
                }`}
              >
                <Moon className="h-3.5 w-3.5" />
                ডার্ক
              </button>
              <button
                type="button"
                onClick={() => onChange({ themeMode: 'light' })}
                className={`jelly-btn inline-flex min-h-[34px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold ${
                  settings.themeMode === 'light' ? 'liquid-cta text-[#060913]' : 'text-[var(--text-secondary)]'
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
                লাইট
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {ACCENT_PALETTES.map((p) => {
              const active = settings.accentId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onChange({ accentId: p.id })}
                  className={`jelly-btn flex min-h-[46px] items-center gap-2 rounded-2xl border px-2.5 text-left ${
                    active
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                      : 'border-[var(--glass-stroke)] bg-white/[0.03] hover:bg-white/[0.08]'
                  }`}
                >
                  <span
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full shadow"
                    style={{ background: `linear-gradient(135deg, ${p.primary}, ${p.secondary})` }}
                  >
                    {active && <Check className="h-3.5 w-3.5 text-[#060913]" strokeWidth={3} />}
                  </span>
                  <span className="truncate text-xs font-semibold text-[var(--text-primary)]">{p.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. 20 BACKGROUND MOODS */}
      {show('mood') && (
        <div className="liquid-glass card-dynamic-radius space-y-4 p-5">
          <h3 className="text-sm font-bold text-[var(--text-primary)]">
            ব্যাকগ্রাউন্ড মুড ({BACKGROUND_MOODS.length}টি)
          </h3>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {BACKGROUND_MOODS.map((m) => {
              const active = settings.moodId === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onChange({ moodId: m.id })}
                  className={`jelly-btn flex min-h-[48px] items-center gap-2.5 rounded-2xl border px-2.5 text-left ${
                    active
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                      : 'border-[var(--glass-stroke)] bg-white/[0.03] hover:bg-white/[0.08]'
                  }`}
                >
                  <span
                    className="h-7 w-7 shrink-0 rounded-xl border border-white/25"
                    style={{
                      background: `radial-gradient(circle at 25% 25%, ${m.mesh1}, transparent 60%), radial-gradient(circle at 80% 80%, ${m.mesh2}, ${m.base})`,
                    }}
                  />
                  <span className="truncate text-xs font-semibold text-[var(--text-primary)]">{m.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 5. 20 LIVE VISUALIZER / AURA STYLES */}
      {show('viz') && (
        <div className="liquid-glass card-dynamic-radius space-y-4 p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
              <Waves className="h-4 w-4 text-[var(--accent)]" />
              <span>লাইভ ভিজ্যুয়ালাইজার ও ওরা ({VISUALIZER_STYLE_LIST.length}টি)</span>
            </div>
            <span className="text-xs text-[var(--accent)]">{activeVizMeta?.label}</span>
          </div>

          <div className="relative flex min-h-[100px] items-center justify-center overflow-hidden rounded-2xl border border-[var(--glass-stroke)] bg-black/20 px-4 py-3">
            {activeVizMeta?.id === 'none' ? (
              <span className="text-xs text-[var(--text-muted)]">ভিজ্যুয়ালাইজার বন্ধ আছে</span>
            ) : activeVizMeta?.isRing ? (
              <div className="relative h-24 w-24">
                <Visualizer
                  analyser={analyser}
                  isPlaying={true}
                  styleMode={settings.visualizerStyle}
                  colorMode={settings.visualizerColor}
                  accent={accent}
                  stickCount={settings.stickCount}
                  heightPx={96}
                  thicknessPx={settings.stickThickness}
                  roundnessPct={settings.stickRoundness}
                  speed={settings.stickSpeed}
                  glow={settings.stickGlow}
                  glowIntensity={settings.stickGlowIntensity}
                  mode="ring"
                />
                <div className="absolute left-1/2 top-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
                  <Sparkles className="h-5 w-5" />
                </div>
              </div>
            ) : (
              <Visualizer
                analyser={analyser}
                isPlaying={true}
                styleMode={settings.visualizerStyle}
                colorMode={settings.visualizerColor}
                accent={accent}
                stickCount={settings.stickCount}
                heightPx={settings.stickHeight}
                thicknessPx={settings.stickThickness}
                roundnessPct={settings.stickRoundness}
                speed={settings.stickSpeed}
                glow={settings.stickGlow}
                glowIntensity={settings.stickGlowIntensity}
              />
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {VISUALIZER_STYLE_LIST.map((v) => {
              const active = settings.visualizerStyle === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => onChange({ visualizerStyle: v.id })}
                  className={`jelly-btn min-h-[40px] truncate rounded-2xl px-2 text-xs font-semibold ${
                    active
                      ? 'liquid-cta text-[#060913]'
                      : 'border border-[var(--glass-stroke)] bg-white/[0.04] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {v.label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
            {COLOR_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => onChange({ visualizerColor: m.id })}
                className={`jelly-btn min-h-[34px] rounded-xl text-xs font-semibold ${
                  settings.visualizerColor === m.id
                    ? 'bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent)]/45'
                    : 'border border-[var(--glass-stroke)] text-[var(--text-secondary)]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs"><span className="text-[var(--text-secondary)]">সংখ্যা</span><span className="font-mono text-[var(--accent)] tabular-nums">{settings.stickCount}</span></div>
              <input type="range" min={16} max={64} step={2} value={settings.stickCount} onChange={(e) => onChange({ stickCount: Number(e.target.value) })} className="sur-slider w-full" style={sliderTrack(settings.stickCount, 16, 64)} />
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs"><span className="text-[var(--text-secondary)]">উচ্চতা</span><span className="font-mono text-[var(--accent)] tabular-nums">{settings.stickHeight}px</span></div>
              <input type="range" min={36} max={96} step={2} value={settings.stickHeight} onChange={(e) => onChange({ stickHeight: Number(e.target.value) })} className="sur-slider w-full" style={sliderTrack(settings.stickHeight, 36, 96)} />
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs"><span className="text-[var(--text-secondary)]">স্পিড</span><span className="font-mono text-[var(--accent)] tabular-nums">{settings.stickSpeed.toFixed(1)}x</span></div>
              <input type="range" min={0.4} max={2.2} step={0.1} value={settings.stickSpeed} onChange={(e) => onChange({ stickSpeed: Number(e.target.value) })} className="sur-slider w-full" style={sliderTrack(settings.stickSpeed, 0.4, 2.2)} />
            </div>
          </div>
        </div>
      )}

      {/* 6. 20 ALBUM ART SHAPES + VINYL ROTATION */}
      {show('shape') && (
        <div className="liquid-glass card-dynamic-radius space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              অ্যালবাম আর্ট শেপ ({ART_SHAPES.length}টি)
            </h3>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
              ভিনাইল ঘূর্ণন
              <input
                type="checkbox"
                checked={settings.vinylRotate}
                onChange={(e) => onChange({ vinylRotate: e.target.checked })}
                className="peer sr-only"
              />
              <span className="relative h-6 w-10 rounded-full bg-slate-500/35 transition-colors peer-checked:bg-[var(--accent)]">
                <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${settings.vinylRotate ? 'translate-x-4' : ''}`} />
              </span>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {ART_SHAPES.map((shape) => {
              const active = settings.artShape === shape.id;
              return (
                <button
                  key={shape.id}
                  type="button"
                  onClick={() => onChange({ artShape: shape.id })}
                  className={`jelly-btn min-h-[42px] truncate rounded-2xl px-2.5 text-xs font-semibold ${
                    active
                      ? 'liquid-cta text-[#060913]'
                      : 'border border-[var(--glass-stroke)] bg-white/[0.04] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {shape.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 7. 20 EQUALIZER PRESETS + BASS BOOST + SURROUND */}
      {show('eq') && (
        <div className="liquid-glass card-dynamic-radius space-y-5 p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              ইকুয়ালাইজার ও সারাউন্ড ({EQ_PRESETS.length}টি প্রিসেট)
            </h3>
            <button
              type="button"
              onClick={onEqReset}
              className="jelly-btn rounded-xl border border-[var(--glass-stroke)] bg-white/[0.05] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              রিসেট
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {EQ_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onEqPresetSelect(p.id)}
                className={`jelly-btn min-h-[40px] truncate rounded-2xl px-2 text-xs font-semibold ${
                  eqPreset === p.id
                    ? 'liquid-cta text-[#060913]'
                    : 'border border-[var(--glass-stroke)] bg-white/[0.04] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {p.name}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 rounded-2xl border border-[var(--glass-stroke)] bg-black/15 p-4 sm:grid-cols-2">
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-[var(--text-primary)]">বেজ বুস্ট (Bass Boost)</span>
                <span className="font-mono font-bold text-[var(--accent)] tabular-nums">+{bassBoost} dB</span>
              </div>
              <input
                type="range"
                min={0}
                max={12}
                step={1}
                value={bassBoost}
                onChange={(e) => onBassChange(Number(e.target.value))}
                className="sur-slider w-full"
                style={sliderTrack(bassBoost, 0, 12)}
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-[var(--text-primary)]">সারাউন্ড ভার্চুয়ালাইজার</span>
                <span className="font-mono font-bold text-[var(--accent)] tabular-nums">{surroundWidth}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={surroundWidth}
                onChange={(e) => onSurroundChange(Number(e.target.value))}
                className="sur-slider w-full"
                style={sliderTrack(surroundWidth, 0, 100)}
              />
            </div>
          </div>

          <div className="space-y-3">
            {EQ_FREQUENCIES.map((band, idx) => {
              const val = eqGains[idx] ?? 0;
              return (
                <div key={band.frequency} className="space-y-1">
                  <div className="flex justify-between font-mono text-xs tabular-nums">
                    <span className="text-[var(--text-secondary)]">{band.label}</span>
                    <span className={val === 0 ? 'text-[var(--text-muted)]' : 'text-[var(--accent)]'}>
                      {val > 0 ? `+${val}` : val} dB
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-12}
                    max={12}
                    step={1}
                    value={val}
                    onChange={(e) => onEqBandChange(idx, Number(e.target.value))}
                    className="sur-slider w-full"
                    style={sliderTrack(val, -12, 12)}
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
