import {
  Clock,
  Film,
  Heart,
  Maximize2,
  Music2,
  Pause,
  PictureInPicture2,
  Play,
  Repeat,
  Repeat1,
  RotateCcw,
  RotateCw,
  Share2,
  Shuffle,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  SunMedium,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useEffect, useState, type RefObject } from 'react';
import {
  ART_SHAPES,
  COVER_ART_URL,
  SEEKBAR_STYLES,
  VISUALIZER_STYLE_LIST,
  type AccentPalette,
  type CustomizationSettings,
  type RepeatMode,
  type SeekbarStyleId,
  type Track,
} from '../types';
import { formatTime } from '../utils/format';
import { Seekbar } from './Seekbar';
import { Visualizer } from './Visualizer';

interface PlayerViewProps {
  currentTrack: Track | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  playbackRate: number;
  shuffle: boolean;
  repeat: RepeatMode;
  sleepRemainingSec: number | null;
  stopAfterTrack: boolean;
  videoOnlyAudio: boolean;
  mediaRef: RefObject<HTMLVideoElement | null>;
  hiddenMediaDockRef: RefObject<HTMLDivElement | null>;
  analyser: AnalyserNode | null;
  settings: CustomizationSettings;
  accent: AccentPalette;
  wakeLockActive: boolean;
  onPlayPause: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (time: number) => void;
  onSeekRelative: (delta: number) => void;
  onVolumeChange: (val: number) => void;
  onToggleMute: () => void;
  onPlaybackRateChange: (rate: number) => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onToggleFavorite: () => void;
  onSelectSeekbarStyle: (styleId: SeekbarStyleId) => void;
  onOpenSleepSheet: () => void;
  onOpenCustomize: () => void;
  onToggleWakeLock: () => void;
  onToggleVideoAudioMode: () => void;
  onPiP: () => void;
  onFullscreen: () => void;
  onOpenNativeVideo?: () => void;
  onShare: () => void;
}

const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

export function PlayerView({
  currentTrack,
  isPlaying,
  currentTime,
  duration,
  volume,
  isMuted,
  playbackRate,
  shuffle,
  repeat,
  sleepRemainingSec,
  stopAfterTrack,
  videoOnlyAudio,
  mediaRef,
  hiddenMediaDockRef,
  analyser,
  settings,
  accent,
  wakeLockActive,
  onPlayPause,
  onPrev,
  onNext,
  onSeek,
  onSeekRelative,
  onVolumeChange,
  onToggleMute,
  onPlaybackRateChange,
  onToggleShuffle,
  onCycleRepeat,
  onToggleFavorite,
  onSelectSeekbarStyle,
  onOpenSleepSheet,
  onOpenCustomize,
  onToggleWakeLock,
  onToggleVideoAudioMode,
  onPiP,
  onFullscreen,
  onOpenNativeVideo,
  onShare,
}: PlayerViewProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [showVideoControls, setShowVideoControls] = useState(true);

  const safeDuration = duration > 0 ? duration : currentTrack?.duration || 0;
  const effectiveVolume = isMuted ? 0 : volume;
  const isVideoTrack = currentTrack?.mediaKind === 'video';
  const showingVideo = isVideoTrack && !videoOnlyAudio;
  const vizMeta = VISUALIZER_STYLE_LIST.find((s) => s.id === settings.visualizerStyle);
  const isRingStyle = !!vizMeta?.isRing;
  const shapeDef = ART_SHAPES.find((s) => s.id === settings.artShape) ?? ART_SHAPES[0];

  // Auto-hide video overlay glass controls after 3.2s when playing
  useEffect(() => {
    if (!showingVideo || !isPlaying || !showVideoControls) return;
    const t = window.setTimeout(() => setShowVideoControls(false), 3200);
    return () => window.clearTimeout(t);
  }, [showingVideo, isPlaying, showVideoControls]);

  const shouldSpin = settings.vinylRotate && settings.artShape === 'vinyl';

  return (
    <section className="animate-coloros-enter liquid-glass card-dynamic-radius flex flex-col items-center justify-between space-y-5 p-5 sm:p-7">
      {/* Media Stage: Centered 16:9 Widescreen Video OR Customizable Album Art Shape */}
      <div className="relative flex min-h-[240px] w-full flex-col items-center justify-center py-2">
        {showingVideo ? (
          currentTrack?.source === 'device' && onOpenNativeVideo ? (
            <div className="relative flex aspect-video w-full flex-col items-center justify-center overflow-hidden rounded-[26px] border border-[var(--glass-stroke)] bg-black p-4 text-center shadow-2xl">
              <Film className="mb-3 h-10 w-10 text-[var(--accent)]" />
              <p className="max-w-xs truncate text-sm font-bold text-white">
                {currentTrack.title}
              </p>
              <p className="mt-1 text-xs text-slate-300">
                16:9 ওয়াইডস্ক্রিন ফুল-HD ও ল্যান্ডস্কেপ ফুলস্ক্রিন প্লেয়ার
              </p>
              <button
                type="button"
                onClick={onOpenNativeVideo}
                className="jelly-btn liquid-cta mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-full px-5 text-xs font-bold text-[#060913]"
              >
                <Maximize2 className="h-4 w-4" />
                16:9 ভিডিও ও ফুলস্ক্রিন খুলুন
              </button>
            </div>
          ) : (
            <div className="flex w-full items-center justify-center">
              <div
                onClick={() => setShowVideoControls((v) => !v)}
                className="relative aspect-video w-full cursor-pointer overflow-hidden rounded-[26px] border border-[var(--glass-stroke)] bg-black shadow-2xl"
              >
                <div
                  ref={(el) => {
                    const media = mediaRef.current;
                    if (el && media && media.parentElement !== el) {
                      el.appendChild(media);
                    }
                    return () => {
                      const dock = hiddenMediaDockRef.current;
                      if (dock && media && media.parentElement === el) {
                        dock.appendChild(media);
                      }
                    };
                  }}
                  className="flex h-full w-full items-center justify-center bg-black"
                />

                {/* Auto-hiding Liquid Glass Video Controls */}
                <div
                  onClick={(e) => e.stopPropagation()}
                  className={`absolute inset-0 flex flex-col justify-between bg-gradient-to-t from-black/75 via-transparent to-black/35 p-3 transition-opacity duration-200 ${
                    showVideoControls ? 'opacity-100' : 'pointer-events-none opacity-0'
                  }`}
                >
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={onPiP}
                      aria-label="পপ-আপ মিনি উইন্ডো"
                      className="jelly-btn flex h-9 w-9 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-md"
                    >
                      <PictureInPicture2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={onFullscreen}
                      aria-label="ফুলস্ক্রিন ল্যান্ডস্কেপ"
                      className="jelly-btn flex h-9 w-9 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-md"
                    >
                      <Maximize2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="flex items-center justify-center gap-5">
                    <button
                      type="button"
                      onClick={() => onSeekRelative(-10)}
                      aria-label="১০ সেকেন্ড পেছনে"
                      className="jelly-btn flex h-11 w-11 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-md"
                    >
                      <RotateCcw className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      onClick={onPlayPause}
                      aria-label={isPlaying ? 'থামান' : 'চালান'}
                      className="jelly-btn liquid-cta flex h-13 w-13 items-center justify-center rounded-full text-[#060913]"
                    >
                      {isPlaying ? <Pause className="h-6 w-6" fill="currentColor" /> : <Play className="h-6 w-6 translate-x-0.5" fill="currentColor" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => onSeekRelative(10)}
                      aria-label="১০ সেকেন্ড সামনে"
                      className="jelly-btn flex h-11 w-11 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-md"
                    >
                      <RotateCw className="h-5 w-5" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between text-[11px] font-mono text-white/90 tabular-nums">
                    <span>16:9 · -10s / +10s</span>
                    <span>{formatTime(currentTime)} / {formatTime(safeDuration)}</span>
                  </div>
                </div>
              </div>
            </div>
          )
        ) : (
          <div className="relative flex h-64 w-64 items-center justify-center sm:h-72 sm:w-72">
            {settings.auroraGlow > 0 && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-4 rounded-full blur-3xl transition-opacity duration-500"
                style={{
                  opacity: (settings.auroraGlow / 100) * (isPlaying ? 0.72 : 0.32),
                  background: `radial-gradient(circle, ${accent.primary} 0%, ${accent.secondary} 55%, transparent 75%)`,
                }}
              />
            )}

            {isRingStyle && (
              <Visualizer
                analyser={analyser}
                isPlaying={isPlaying}
                styleMode={settings.visualizerStyle}
                colorMode={settings.visualizerColor}
                accent={accent}
                stickCount={settings.stickCount}
                heightPx={260}
                thicknessPx={settings.stickThickness}
                roundnessPct={settings.stickRoundness}
                speed={settings.stickSpeed}
                glow={settings.stickGlow}
                glowIntensity={settings.stickGlowIntensity}
                mode="ring"
              />
            )}

            <div
              className={`relative h-52 w-52 overflow-hidden border border-white/25 bg-black/35 shadow-2xl shadow-black/50 sm:h-56 sm:w-56 transition-all duration-300 ${shapeDef.className} ${
                shouldSpin ? (isPlaying ? 'animate-vinyl' : 'animate-vinyl-paused') : ''
              }`}
              style={shapeDef.style}
            >
              {!imgFailed ? (
                <img
                  src={COVER_ART_URL}
                  alt={currentTrack?.title || 'ওরা প্লে অ্যালবাম আর্ট'}
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-800 to-black">
                  <Music2 className="h-16 w-16 text-[var(--accent)]" />
                </div>
              )}

              {settings.artShape === 'vinyl' && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-1/2 h-9 w-9 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/35 bg-[var(--bg-base)] shadow-inner"
                />
              )}
            </div>
          </div>
        )}

        {isVideoTrack && (
          <button
            type="button"
            onClick={onToggleVideoAudioMode}
            className="jelly-btn liquid-glass mt-3 inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-4 text-xs font-semibold text-[var(--text-primary)]"
          >
            <Film className="h-3.5 w-3.5 text-[var(--accent)]" />
            {videoOnlyAudio ? 'ভিডিও দেখান' : 'ব্যাকগ্রাউন্ড অডিও মোড'}
          </button>
        )}
      </div>

      {/* Track Title + Share / Customize / Favorite */}
      <div className="flex w-full items-center justify-between gap-2.5">
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            {currentTrack?.title || 'কোনো মিডিয়া নেই'}
          </h1>
          <p className="mt-0.5 truncate text-sm text-[var(--text-secondary)]">
            <span>{currentTrack?.artist || 'অডিও বা ভিডিও যোগ করুন'}</span>
            {currentTrack?.mediaKind === 'video' ? (
              <>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span>ভিডিও</span>
              </>
            ) : currentTrack?.album ? (
              <>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span>{currentTrack.album}</span>
              </>
            ) : null}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onShare}
            aria-label="শেয়ার করুন"
            className="jelly-btn liquid-glass flex h-10 w-10 items-center justify-center rounded-full text-[var(--text-secondary)] hover:text-[var(--accent)]"
          >
            <Share2 className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onOpenCustomize}
            aria-label="কাস্টমাইজ করুন"
            className="jelly-btn liquid-glass flex h-10 w-10 items-center justify-center rounded-full text-[var(--text-secondary)] hover:text-[var(--accent)]"
          >
            <SlidersHorizontal className="h-4 w-4" />
          </button>

          {currentTrack && (
            <button
              type="button"
              onClick={onToggleFavorite}
              aria-label={currentTrack.favorite ? 'প্রিয় থেকে সরান' : 'প্রিয় তালিকায় রাখুন'}
              className={`jelly-btn liquid-glass flex h-10 w-10 items-center justify-center rounded-full ${
                currentTrack.favorite ? 'text-[var(--accent)]' : 'text-[var(--text-secondary)]'
              }`}
            >
              <Heart className="h-4 w-4" fill={currentTrack.favorite ? 'currentColor' : 'none'} />
            </button>
          )}
        </div>
      </div>

      {/* Live Linear Visualizer */}
      {!isRingStyle && settings.visualizerStyle !== 'none' && (
        <div className="w-full overflow-hidden rounded-2xl border border-[var(--glass-stroke)] bg-black/15 px-3 py-2">
          <Visualizer
            analyser={analyser}
            isPlaying={isPlaying}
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
        </div>
      )}

      {/* 20-Style Interactive Seekbar + Quick-Switch Chips */}
      <div className="w-full space-y-1.5">
        <Seekbar
          value={currentTime}
          max={safeDuration}
          styleId={settings.seekbarStyle}
          accent={accent}
          isPlaying={isPlaying}
          onChange={onSeek}
        />

        <div className="flex items-center justify-between font-mono text-xs text-[var(--text-secondary)] tabular-nums">
          <span>{formatTime(currentTime)}</span>
          <span>{formatTime(safeDuration)}</span>
        </div>

        {/* Now Playing quick-switch chip strip for all 20 seekbar styles */}
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto pt-1">
          {SEEKBAR_STYLES.map((s) => {
            const active = settings.seekbarStyle === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => onSelectSeekbarStyle(s.id)}
                className={`jelly-btn shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                  active
                    ? 'liquid-cta text-[#060913]'
                    : 'border border-[var(--glass-stroke)] bg-white/[0.04] text-[var(--text-secondary)]'
                }`}
              >
                {s.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Transport Controls */}
      <div className="flex w-full max-w-sm items-center justify-between px-1">
        <button
          type="button"
          onClick={onToggleShuffle}
          aria-label="শাফেল মোড"
          aria-pressed={shuffle}
          className={`jelly-btn flex h-11 w-11 items-center justify-center rounded-full ${
            shuffle ? 'bg-[var(--accent-soft)] text-[var(--accent)]' : 'text-[var(--text-secondary)]'
          }`}
        >
          <Shuffle className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={onPrev}
          aria-label="আগের গান"
          className="jelly-btn liquid-glass flex h-12 w-12 items-center justify-center rounded-full text-[var(--text-primary)]"
        >
          <SkipBack className="h-5 w-5" fill="currentColor" />
        </button>

        <button
          type="button"
          onClick={onPlayPause}
          aria-label={isPlaying ? 'থামান' : 'চালান'}
          className="jelly-btn liquid-cta flex h-[74px] w-[74px] items-center justify-center rounded-full text-[#060913] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
        >
          {isPlaying ? <Pause className="h-8 w-8" fill="currentColor" /> : <Play className="h-8 w-8 translate-x-0.5" fill="currentColor" />}
        </button>

        <button
          type="button"
          onClick={onNext}
          aria-label="পরের গান"
          className="jelly-btn liquid-glass flex h-12 w-12 items-center justify-center rounded-full text-[var(--text-primary)]"
        >
          <SkipForward className="h-5 w-5" fill="currentColor" />
        </button>

        <button
          type="button"
          onClick={onCycleRepeat}
          aria-label="রিপিট মোড"
          className={`jelly-btn flex h-11 w-11 items-center justify-center rounded-full ${
            repeat !== 'off' ? 'bg-[var(--accent-soft)] text-[var(--accent)]' : 'text-[var(--text-secondary)]'
          }`}
        >
          {repeat === 'one' ? <Repeat1 className="h-5 w-5" /> : <Repeat className="h-5 w-5" />}
        </button>
      </div>

      {/* Volume + Speed / Wake Lock / Sleep Bar */}
      <div className="w-full space-y-3 rounded-[22px] border border-[var(--glass-stroke)] bg-white/[0.04] p-3.5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted ? 'শব্দ চালু' : 'মিউট'}
            className="jelly-btn flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-white/10"
          >
            {effectiveVolume === 0 ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>

          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={effectiveVolume}
            onChange={(e) => onVolumeChange(Number(e.target.value))}
            aria-label="ভলিউম"
            className="sur-slider flex-1"
            style={{
              background: `linear-gradient(to right, var(--accent) 0%, var(--accent) ${effectiveVolume * 100}%, rgba(148,163,184,0.3) ${effectiveVolume * 100}%, rgba(148,163,184,0.3) 100%)`,
              height: '5px',
              borderRadius: '9999px',
            }}
          />

          <span className="w-10 shrink-0 text-right font-mono text-xs text-[var(--text-secondary)] tabular-nums">
            {Math.round(effectiveVolume * 100)}%
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1.5 border-t border-[var(--glass-stroke)] pt-2.5">
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowSpeedMenu((v) => !v)}
              className="jelly-btn flex min-h-[40px] w-full items-center justify-center gap-1 whitespace-nowrap rounded-xl bg-white/[0.06] px-2 text-xs font-semibold text-[var(--text-primary)] tabular-nums"
            >
              স্পিড <span className="font-mono text-[var(--accent)]">{playbackRate}x</span>
            </button>

            {showSpeedMenu && (
              <div className="animate-sheet-up liquid-glass-strong absolute bottom-12 left-0 z-30 flex w-56 flex-wrap gap-1 rounded-2xl p-2">
                {SPEED_OPTIONS.map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => {
                      onPlaybackRateChange(rate);
                      setShowSpeedMenu(false);
                    }}
                    className={`jelly-btn min-h-[34px] flex-1 rounded-xl px-2 font-mono text-xs font-bold tabular-nums ${
                      playbackRate === rate ? 'liquid-cta text-[#060913]' : 'bg-white/[0.06] text-[var(--text-primary)]'
                    }`}
                  >
                    {rate}x
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleWakeLock}
            className={`jelly-btn flex min-h-[40px] items-center justify-center gap-1 whitespace-nowrap rounded-xl px-2 text-xs font-semibold ${
              wakeLockActive ? 'bg-[var(--accent-soft)] text-[var(--accent)]' : 'bg-white/[0.06] text-[var(--text-secondary)]'
            }`}
          >
            <SunMedium className="h-3.5 w-3.5 shrink-0" />
            স্ক্রিন অন
          </button>

          <button
            type="button"
            onClick={onOpenSleepSheet}
            className={`jelly-btn flex min-h-[40px] items-center justify-center gap-1 whitespace-nowrap rounded-xl px-2 text-xs font-semibold tabular-nums ${
              sleepRemainingSec !== null || stopAfterTrack
                ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'bg-white/[0.06] text-[var(--text-secondary)]'
            }`}
          >
            <Clock className="h-3.5 w-3.5 shrink-0" />
            {sleepRemainingSec !== null ? formatTime(sleepRemainingSec) : stopAfterTrack ? 'গান শেষে' : 'স্লিপ'}
          </button>
        </div>
      </div>
    </section>
  );
}
