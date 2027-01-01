import {
  Download,
  Film,
  Home,
  Music,
  Palette,
  Plus,
  WifiOff,
  X,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from 'react';
import { CustomizeView } from './components/CustomizeView';
import { DynamicIsland } from './components/DynamicIsland';
import { InstallView } from './components/InstallView';
import { LibraryView } from './components/LibraryView';
import { PlayerView } from './components/PlayerView';
import { SleepTimerSheet } from './components/SleepTimerSheet';
import { useOnlineStatus, usePWAInstall } from './hooks/usePWAInstall';
import {
  ACCENT_PALETTES,
  BACKGROUND_MOODS,
  COVER_ART_URL,
  DEFAULT_CUSTOMIZATION,
  DEFAULT_NOTIFICATION_SETTINGS,
  EQ_FREQUENCIES,
  EQ_PRESETS,
  type AppTab,
  type CustomizationSettings,
  type NotificationSettings,
  type RepeatMode,
  type Track,
} from './types';
import {
  deleteLocalTrack,
  getAllLocalTracks,
  getTrackBlob,
  saveLocalTrack,
  updateLocalTrackMeta,
} from './utils/audioStorage';
import { DEMO_TRACKS, synthesizeDemoWav } from './utils/demoSynth';
import { cleanFileTitle } from './utils/format';
import {
  getAuraNative,
  isNativeAndroidApp,
  mapScannedItemsToTracks,
} from './utils/nativeBridge';

const PREFS_KEY = 'aura-play-prefs-v4';

interface SavedPrefs {
  volume: number;
  playbackRate: number;
  shuffle: boolean;
  repeat: RepeatMode;
  eqGains: number[];
  eqPreset: string;
  bassBoost: number;
  surroundWidth: number;
  demoFavorites: string[];
  demoRecent: Record<string, number>;
  customization: CustomizationSettings;
  notificationSettings: NotificationSettings;
}

function loadPrefs(): SavedPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) throw new Error('empty');
    const parsed = JSON.parse(raw) as Partial<SavedPrefs>;
    return {
      volume: typeof parsed.volume === 'number' ? parsed.volume : 0.85,
      playbackRate: typeof parsed.playbackRate === 'number' ? parsed.playbackRate : 1,
      shuffle: Boolean(parsed.shuffle),
      repeat: parsed.repeat === 'all' || parsed.repeat === 'one' ? parsed.repeat : 'all',
      eqGains:
        Array.isArray(parsed.eqGains) && parsed.eqGains.length === 5
          ? parsed.eqGains
          : [0, 0, 0, 0, 0],
      eqPreset: parsed.eqPreset || 'flat',
      bassBoost: typeof parsed.bassBoost === 'number' ? parsed.bassBoost : 0,
      surroundWidth: typeof parsed.surroundWidth === 'number' ? parsed.surroundWidth : 0,
      demoFavorites: Array.isArray(parsed.demoFavorites) ? parsed.demoFavorites : [],
      demoRecent: parsed.demoRecent && typeof parsed.demoRecent === 'object' ? parsed.demoRecent : {},
      customization: {
        ...DEFAULT_CUSTOMIZATION,
        ...(parsed.customization || {}),
      },
      notificationSettings: {
        ...DEFAULT_NOTIFICATION_SETTINGS,
        ...(parsed.notificationSettings || {}),
      },
    };
  } catch {
    return {
      volume: 0.85,
      playbackRate: 1,
      shuffle: false,
      repeat: 'all',
      eqGains: [0, 0, 0, 0, 0],
      eqPreset: 'flat',
      bassBoost: 0,
      surroundWidth: 0,
      demoFavorites: [],
      demoRecent: {},
      customization: DEFAULT_CUSTOMIZATION,
      notificationSettings: DEFAULT_NOTIFICATION_SETTINGS,
    };
  }
}

function probeMediaDuration(url: string, isVideo: boolean): Promise<number> {
  return new Promise((resolve) => {
    const probe = document.createElement(isVideo ? 'video' : 'audio');
    probe.preload = 'metadata';
    const cleanup = () => {
      probe.removeAttribute('src');
      probe.load();
    };
    const timer = window.setTimeout(() => {
      cleanup();
      resolve(0);
    }, 4000);
    probe.onloadedmetadata = () => {
      window.clearTimeout(timer);
      const d = Number.isFinite(probe.duration) ? probe.duration : 0;
      cleanup();
      resolve(d);
    };
    probe.onerror = () => {
      window.clearTimeout(timer);
      cleanup();
      resolve(0);
    };
    probe.src = url;
  });
}

type WakeLockSentinelLike = { release: () => Promise<void> };

export default function App() {
  const initialPrefs = useMemo(() => loadPrefs(), []);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const isOnline = useOnlineStatus();

  const [activeTab, setActiveTab] = useState<AppTab>('player');
  const [customization, setCustomization] = useState<CustomizationSettings>(
    initialPrefs.customization
  );
  const [notificationSettings, setNotificationSettings] = useState<NotificationSettings>(
    initialPrefs.notificationSettings
  );
  const [isNativeAndroid] = useState(() => isNativeAndroidApp());
  const [activeEngine, setActiveEngine] = useState<'web' | 'native'>('web');
  const [isScanningDevice, setIsScanningDevice] = useState(false);
  const [mediaPermissionDenied, setMediaPermissionDenied] = useState(false);
  const [batteryUnrestricted, setBatteryUnrestricted] = useState(false);
  const [notifPermissionGranted, setNotifPermissionGranted] = useState(true);
  const [tracks, setTracks] = useState<Track[]>(() =>
    DEMO_TRACKS.map((t) => ({
      ...t,
      favorite: initialPrefs.demoFavorites.includes(t.id),
      lastPlayedAt: initialPrefs.demoRecent[t.id],
    }))
  );
  const [currentTrackId, setCurrentTrackId] = useState<string | null>(DEMO_TRACKS[0].id);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(DEMO_TRACKS[0].duration);
  const [volume, setVolume] = useState(initialPrefs.volume);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(initialPrefs.playbackRate);
  const [shuffle, setShuffle] = useState(initialPrefs.shuffle);
  const [repeat, setRepeat] = useState<RepeatMode>(initialPrefs.repeat);
  const [eqGains, setEqGains] = useState<number[]>(initialPrefs.eqGains);
  const [eqPreset, setEqPreset] = useState<string>(initialPrefs.eqPreset);
  const [bassBoost, setBassBoost] = useState<number>(initialPrefs.bassBoost);
  const [surroundWidth, setSurroundWidth] = useState<number>(initialPrefs.surroundWidth);
  const [sleepRemainingSec, setSleepRemainingSec] = useState<number | null>(null);
  const [sleepTotalSec, setSleepTotalSec] = useState<number | null>(null);
  const [stopAfterTrack, setStopAfterTrack] = useState(false);
  const [sleepSheetOpen, setSleepSheetOpen] = useState(false);
  const [installModalOpen, setInstallModalOpen] = useState(false);
  const [videoOnlyAudio, setVideoOnlyAudio] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [wakeLockActive, setWakeLockActive] = useState(false);

  const mediaRef = useRef<HTMLVideoElement | null>(null);
  const hiddenMediaDockRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const filtersRef = useRef<BiquadFilterNode[]>([]);
  const bassNodeRef = useRef<BiquadFilterNode | null>(null);
  const surroundGainRef = useRef<GainNode | null>(null);
  const activeUrlRef = useRef<string | null>(null);
  const demoBlobCacheRef = useRef<Record<string, Blob>>({});
  const memoryBlobCacheRef = useRef<Record<string, Blob>>({});
  const wakeLockRef = useRef<WakeLockSentinelLike | null>(null);

  const wakeLockSupported = typeof navigator !== 'undefined' && 'wakeLock' in navigator;

  const accent = useMemo(
    () => ACCENT_PALETTES.find((p) => p.id === customization.accentId) ?? ACCENT_PALETTES[0],
    [customization.accentId]
  );

  const mood = useMemo(
    () => BACKGROUND_MOODS.find((m) => m.id === customization.moodId) ?? BACKGROUND_MOODS[0],
    [customization.moodId]
  );

  const currentTrack = useMemo(
    () => tracks.find((t) => t.id === currentTrackId) ?? tracks[0] ?? null,
    [tracks, currentTrackId]
  );

  const showNotice = useCallback((msg: string) => setNotice(msg), []);

  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(null), 3200);
    return () => window.clearTimeout(t);
  }, [notice]);

  // Apply live Theme, Mood, Glass, Radius, Aurora Glow, and Jelly % CSS variables
  useEffect(() => {
    const root = document.documentElement;
    if (customization.themeMode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    root.setAttribute('data-jelly', customization.jellyPercent > 0 ? 'on' : 'off');
    root.style.setProperty('--accent', accent.primary);
    root.style.setProperty('--accent-strong', accent.strong);
    root.style.setProperty('--accent-2', accent.secondary);
    root.style.setProperty('--accent-soft', accent.soft);
    root.style.setProperty('--accent-glow', accent.glow);

    const glowScale = customization.auroraGlow / 100;
    const scaleRgba = (rgba: string) =>
      rgba.replace(/[\d.]+\)$/, (m) => `${(parseFloat(m) * glowScale).toFixed(2)})`);

    root.style.setProperty(
      '--bg-base',
      customization.themeMode === 'dark' ? mood.base : mood.lightBase
    );
    root.style.setProperty('--bg-mesh-1', scaleRgba(mood.mesh1));
    root.style.setProperty('--bg-mesh-2', scaleRgba(mood.mesh2));
    root.style.setProperty('--bg-mesh-3', scaleRgba(mood.mesh3));

    root.style.setProperty('--glass-blur', `${customization.glassBlur}px`);
    root.style.setProperty('--card-radius', `${customization.cardRadius}px`);

    const alpha = customization.glassOpacity / 100;
    const strongAlpha = Math.min(0.96, alpha + 0.16);
    if (customization.themeMode === 'dark') {
      root.style.setProperty('--glass-surface', `rgba(14, 18, 30, ${alpha.toFixed(2)})`);
      root.style.setProperty('--glass-surface-strong', `rgba(12, 16, 28, ${strongAlpha.toFixed(2)})`);
    } else {
      root.style.setProperty('--glass-surface', `rgba(255, 255, 255, ${alpha.toFixed(2)})`);
      root.style.setProperty('--glass-surface-strong', `rgba(255, 255, 255, ${strongAlpha.toFixed(2)})`);
    }

    const jRatio = Math.max(0, Math.min(1, customization.jellyPercent / 100));
    root.style.setProperty('--jelly-bounce', (1 + jRatio * 0.14).toFixed(3));
    root.style.setProperty('--jelly-press', (1 - jRatio * 0.16).toFixed(3));
    root.style.setProperty('--jelly-duration', `${Math.round(180 + jRatio * 340)}ms`);
  }, [accent, mood, customization]);

  // Save all preferences to localStorage (DataStore equivalent)
  useEffect(() => {
    const demoFavorites = tracks.filter((t) => t.source === 'demo' && t.favorite).map((t) => t.id);
    const demoRecent: Record<string, number> = {};
    tracks
      .filter((t) => t.source === 'demo' && t.lastPlayedAt)
      .forEach((t) => {
        demoRecent[t.id] = t.lastPlayedAt as number;
      });
    const payload: SavedPrefs = {
      volume,
      playbackRate,
      shuffle,
      repeat,
      eqGains,
      eqPreset,
      bassBoost,
      surroundWidth,
      demoFavorites,
      demoRecent,
      customization,
      notificationSettings,
    };
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors
    }
  }, [volume, playbackRate, shuffle, repeat, eqGains, eqPreset, bassBoost, surroundWidth, tracks, customization, notificationSettings]);

  // Native Android MediaStore Auto-Scan + Battery Optimization + Notification Config Sync
  const runDeviceScan = useCallback(
    async (requestIfNeeded: boolean) => {
      const native = getAuraNative();
      if (!native) return;
      setIsScanningDevice(true);
      try {
        let perms = await native.checkMediaPermissions();
        if (!perms.allMediaGranted && requestIfNeeded) {
          perms = await native.requestMediaPermissions();
        }
        setNotifPermissionGranted(perms.notificationsGranted);
        if (!perms.audioGranted && !perms.videoGranted) {
          setMediaPermissionDenied(true);
          return;
        }
        setMediaPermissionDenied(false);
        const res = await native.scanDeviceMedia();
        const scanned = mapScannedItemsToTracks(res.items || []);
        if (scanned.length > 0) {
          setTracks((prev) => {
            const nonDevice = prev.filter((t) => t.source !== 'device');
            return [...scanned, ...nonDevice];
          });
          setCurrentTrackId((prevId) => {
            if (prevId && prevId.startsWith('dev-')) return prevId;
            const firstAudio = scanned.find((t) => t.mediaKind === 'audio') ?? scanned[0];
            setDuration(firstAudio.duration);
            return firstAudio.id;
          });
          showNotice(`${scanned.length}টি অডিও ও ভিডিও পাওয়া গেছে।`);
        } else {
          showNotice('ডিভাইসে কোনো অডিও বা ভিডিও পাওয়া যায়নি।');
        }
      } catch {
        setMediaPermissionDenied(true);
      } finally {
        setIsScanningDevice(false);
      }
    },
    [showNotice]
  );

  useEffect(() => {
    const native = getAuraNative();
    if (!native) return;

    let disposed = false;
    let sub: { remove: () => Promise<void> } | null = null;

    const refreshNativeStatuses = async () => {
      try {
        const batt = await native.isIgnoringBatteryOptimizations();
        if (!disposed) setBatteryUnrestricted(batt.ignoring);
        const perms = await native.checkMediaPermissions();
        if (!disposed) {
          setNotifPermissionGranted(perms.notificationsGranted);
          setMediaPermissionDenied(!perms.audioGranted && !perms.videoGranted);
        }
      } catch {
        // Ignore
      }
    };

    const init = async () => {
      await refreshNativeStatuses();
      try {
        const cfg = await native.getNotificationConfig();
        if (!disposed && cfg && Object.keys(cfg).length > 0) {
          setNotificationSettings((prev) => ({ ...prev, ...cfg }));
        }
      } catch {
        // Ignore
      }
      await runDeviceScan(false);
      try {
        sub = await native.addListener('playbackState', (st) => {
          if (disposed || !st.hasMedia) return;
          setActiveEngine('native');
          if (st.mediaId) setCurrentTrackId(st.mediaId);
          setIsPlaying(Boolean(st.isPlaying));
          if (typeof st.positionSec === 'number') setCurrentTime(st.positionSec);
          if (typeof st.durationSec === 'number' && st.durationSec > 0) setDuration(st.durationSec);
          if (typeof st.shuffle === 'boolean') setShuffle(st.shuffle);
          if (st.repeat === 'off' || st.repeat === 'all' || st.repeat === 'one') setRepeat(st.repeat);
          if (typeof st.playbackRate === 'number' && st.playbackRate > 0) setPlaybackRate(st.playbackRate);
          if (st.mediaId && typeof st.favorite === 'boolean') {
            setTracks((prev) =>
              prev.map((t) => (t.id === st.mediaId ? { ...t, favorite: Boolean(st.favorite) } : t))
            );
          }
        });
      } catch {
        // Ignore
      }
    };

    void init();

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void refreshNativeStatuses();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      disposed = true;
      document.removeEventListener('visibilitychange', onVisibility);
      if (sub) void sub.remove();
    };
  }, [runDeviceScan]);

  // Restore portrait orientation when exiting web fullscreen video
  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement) {
        try {
          const orient = screen.orientation as unknown as {
            lock?: (o: string) => Promise<void>;
            unlock?: () => void;
          };
          orient?.lock?.('portrait')?.catch?.(() => {
            orient?.unlock?.();
          });
        } catch {
          // Ignore unsupported browsers
        }
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Load saved local files from IndexedDB
  useEffect(() => {
    let mounted = true;
    getAllLocalTracks().then((localTracks) => {
      if (!mounted || localTracks.length === 0) return;
      const normalized = localTracks.map((t) => ({
        ...t,
        mediaKind: t.mediaKind === 'video' ? ('video' as const) : ('audio' as const),
      }));
      setTracks((prev) => {
        const demos = prev.filter((t) => t.source === 'demo');
        return [...normalized, ...demos];
      });
      setCurrentTrackId(normalized[0].id);
      setDuration(normalized[0].duration);
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Re-park unified media element when leaving video view
  useEffect(() => {
    const media = mediaRef.current;
    const dock = hiddenMediaDockRef.current;
    const showingVideo =
      activeTab === 'player' && currentTrack?.mediaKind === 'video' && !videoOnlyAudio;
    if (media && dock && !showingVideo && media.parentElement !== dock) {
      dock.appendChild(media);
    }
  }, [activeTab, currentTrack, videoOnlyAudio]);

  // Screen Wake Lock management
  useEffect(() => {
    let cancelled = false;
    const releaseLock = async () => {
      if (wakeLockRef.current) {
        try {
          await wakeLockRef.current.release();
        } catch {
          // Ignore
        }
        wakeLockRef.current = null;
      }
      if (!cancelled) setWakeLockActive(false);
    };

    const requestLock = async () => {
      if (!customization.wakeLockEnabled || !isPlaying || !wakeLockSupported) {
        await releaseLock();
        return;
      }
      try {
        const nav = navigator as unknown as {
          wakeLock: { request: (type: 'screen') => Promise<WakeLockSentinelLike> };
        };
        const sentinel = await nav.wakeLock.request('screen');
        if (!cancelled) {
          wakeLockRef.current = sentinel;
          setWakeLockActive(true);
        }
      } catch {
        if (!cancelled) setWakeLockActive(false);
      }
    };

    void requestLock();
    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && customization.wakeLockEnabled && isPlaying) {
        void requestLock();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibility);
      void releaseLock();
    };
  }, [customization.wakeLockEnabled, isPlaying, wakeLockSupported]);

  // Build Web Audio graph safely with 5-band EQ + Bass Boost + Surround Virtualizer sheen
  const ensureAudioGraph = useCallback(() => {
    const media = mediaRef.current;
    if (!media) return;
    try {
      if (!audioCtxRef.current) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;

        const ctx = new AudioCtx();
        const source = ctx.createMediaElementSource(media);

        const bassNode = ctx.createBiquadFilter();
        bassNode.type = 'lowshelf';
        bassNode.frequency.value = 85;
        bassNode.gain.value = bassBoost;

        const filters = EQ_FREQUENCIES.map((band, i) => {
          const f = ctx.createBiquadFilter();
          f.type = i === 0 ? 'lowshelf' : i === EQ_FREQUENCIES.length - 1 ? 'highshelf' : 'peaking';
          f.frequency.value = band.frequency;
          f.Q.value = 1.1;
          f.gain.value = eqGains[i] ?? 0;
          return f;
        });

        // Subtle spatial delay sheen for Surround Virtualizer
        const delayNode = ctx.createDelay(0.08);
        delayNode.delayTime.value = 0.022;
        const surroundGain = ctx.createGain();
        surroundGain.gain.value = (surroundWidth / 100) * 0.28;

        const mergeNode = ctx.createGain();
        const analyserNode = ctx.createAnalyser();
        analyserNode.fftSize = 256;
        analyserNode.smoothingTimeConstant = 0.78;

        let prev: AudioNode = source;
        prev.connect(bassNode);
        prev = bassNode;
        for (const f of filters) {
          prev.connect(f);
          prev = f;
        }
        prev.connect(mergeNode);
        prev.connect(delayNode);
        delayNode.connect(surroundGain);
        surroundGain.connect(mergeNode);

        mergeNode.connect(analyserNode);
        analyserNode.connect(ctx.destination);

        audioCtxRef.current = ctx;
        filtersRef.current = filters;
        bassNodeRef.current = bassNode;
        surroundGainRef.current = surroundGain;
        setAnalyser(analyserNode);
      }

      if (audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume().catch(() => {});
      }
    } catch {
      // Safe fallback when Web Audio effects aren't supported
    }
  }, [bassBoost, eqGains, surroundWidth]);

  useEffect(() => {
    try {
      filtersRef.current.forEach((f, idx) => {
        f.gain.value = eqGains[idx] ?? 0;
      });
    } catch {
      // Ignore
    }
  }, [eqGains]);

  useEffect(() => {
    try {
      if (bassNodeRef.current) bassNodeRef.current.gain.value = bassBoost;
    } catch {
      // Ignore
    }
  }, [bassBoost]);

  useEffect(() => {
    try {
      if (surroundGainRef.current) {
        surroundGainRef.current.gain.value = (surroundWidth / 100) * 0.28;
      }
    } catch {
      // Ignore
    }
  }, [surroundWidth]);

  // Volume + final 12-second smooth fade-out for Sleep Timer
  useEffect(() => {
    let fadeFactor = 1;
    if (customization.sleepFadeOut && sleepRemainingSec !== null && sleepRemainingSec <= 12) {
      fadeFactor = Math.max(0.04, sleepRemainingSec / 12);
    }
    const finalVol = isMuted ? 0 : volume * fadeFactor;
    const media = mediaRef.current;
    if (media) media.volume = finalVol;
    if (activeEngine === 'native') {
      void getAuraNative()?.setVolume({ volume: finalVol });
    }
  }, [activeEngine, volume, isMuted, sleepRemainingSec, customization.sleepFadeOut]);

  useEffect(() => {
    const media = mediaRef.current;
    if (media) media.playbackRate = playbackRate;
    if (activeEngine === 'native') {
      void getAuraNative()?.setPlaybackSpeed({ speed: playbackRate });
    }
  }, [activeEngine, playbackRate]);

  const loadTrackSource = useCallback(async (track: Track): Promise<string | null> => {
    let blob: Blob | null = null;
    if (track.source === 'demo' && track.demoKey) {
      if (!demoBlobCacheRef.current[track.demoKey]) {
        demoBlobCacheRef.current[track.demoKey] = synthesizeDemoWav(track.demoKey, 28);
      }
      blob = demoBlobCacheRef.current[track.demoKey];
    } else if (memoryBlobCacheRef.current[track.id]) {
      blob = memoryBlobCacheRef.current[track.id];
    } else {
      blob = await getTrackBlob(track.id);
    }
    if (!blob) return null;

    if (activeUrlRef.current) URL.revokeObjectURL(activeUrlRef.current);
    const nextUrl = URL.createObjectURL(blob);
    activeUrlRef.current = nextUrl;
    return nextUrl;
  }, []);

  useEffect(() => {
    return () => {
      if (activeUrlRef.current) URL.revokeObjectURL(activeUrlRef.current);
    };
  }, []);

  const markRecentlyPlayed = useCallback((track: Track) => {
    const updated: Track = { ...track, lastPlayedAt: Date.now() };
    setTracks((prev) => prev.map((t) => (t.id === track.id ? updated : t)));
    if (track.source === 'local') {
      updateLocalTrackMeta(updated).catch(() => {});
    }
  }, []);

  const playTrack = useCallback(
    async (track: Track, autoPlay = true) => {
      const native = getAuraNative();

      // Route device MediaStore files directly to unstoppable native Media3 ExoPlayer service
      if (track.source === 'device' && track.uri && native) {
        const media = mediaRef.current;
        if (media) media.pause();
        setActiveEngine('native');
        setCurrentTrackId(track.id);
        setCurrentTime(0);
        setDuration(track.duration);
        if (track.mediaKind === 'video') setVideoOnlyAudio(false);

        const queueTracks = tracks.filter(
          (t) => t.source === 'device' && t.uri && t.mediaKind === track.mediaKind
        );
        const startIndex = Math.max(0, queueTracks.findIndex((t) => t.id === track.id));
        try {
          await native.playQueue({
            items: queueTracks.map((t) => ({
              id: t.id,
              uri: t.uri as string,
              title: t.title,
              artist: t.artist,
              album: t.album,
              artworkUri: t.artworkUri,
            })),
            startIndex,
            autoPlay,
            openVideo: track.mediaKind === 'video',
          });
          await native.setShuffle({ enabled: shuffle });
          await native.setRepeat({ mode: repeat });
          await native.setPlaybackSpeed({ speed: playbackRate });
          await native.setVolume({ volume: isMuted ? 0 : volume });
          setIsPlaying(autoPlay);
          markRecentlyPlayed(track);
        } catch {
          showNotice('ফাইলটি চালু করা যায়নি।');
        }
        return;
      }

      const media = mediaRef.current;
      if (!media) return;
      if (activeEngine === 'native') {
        void native?.stopPlayback();
        setActiveEngine('web');
      }

      setCurrentTrackId(track.id);
      setCurrentTime(0);
      setDuration(track.duration);
      if (track.mediaKind === 'video') setVideoOnlyAudio(false);

      const url = await loadTrackSource(track);
      if (!url) {
        showNotice('এই ফাইলটি লোড করা যায়নি।');
        setIsPlaying(false);
        return;
      }

      media.src = url;
      media.playbackRate = playbackRate;
      media.volume = isMuted ? 0 : volume;
      media.load();

      if (autoPlay) {
        ensureAudioGraph();
        try {
          await media.play();
          setIsPlaying(true);
          markRecentlyPlayed(track);
        } catch {
          setIsPlaying(false);
        }
      }
    },
    [activeEngine, ensureAudioGraph, isMuted, loadTrackSource, markRecentlyPlayed, playbackRate, repeat, showNotice, shuffle, tracks, volume]
  );

  const handlePlayPause = useCallback(async () => {
    if (activeEngine === 'native' && currentTrack?.source === 'device') {
      await getAuraNative()?.togglePlayPause();
      return;
    }

    const media = mediaRef.current;
    if (!media || !currentTrack) return;
    ensureAudioGraph();

    if (isPlaying) {
      media.pause();
      setIsPlaying(false);
      return;
    }

    if (!media.src || currentTrack.source === 'device') {
      await playTrack(currentTrack, true);
      return;
    }

    try {
      await media.play();
      setIsPlaying(true);
      markRecentlyPlayed(currentTrack);
    } catch {
      await playTrack(currentTrack, true);
    }
  }, [activeEngine, currentTrack, ensureAudioGraph, isPlaying, markRecentlyPlayed, playTrack]);

  const handleNext = useCallback(
    (fromEnded = false) => {
      if (!fromEnded && activeEngine === 'native') {
        void getAuraNative()?.nextTrack();
        return;
      }
      if (tracks.length === 0) return;

      if (fromEnded && stopAfterTrack) {
        setStopAfterTrack(false);
        setIsPlaying(false);
        setCurrentTime(0);
        showNotice('গান শেষে প্লেয়ার বন্ধ হয়েছে।');
        return;
      }

      if (fromEnded && repeat === 'one' && currentTrack) {
        const media = mediaRef.current;
        if (media) {
          media.currentTime = 0;
          media.play().catch(() => {});
          setIsPlaying(true);
        }
        return;
      }

      const currentIdx = tracks.findIndex((t) => t.id === currentTrack?.id);
      if (shuffle && tracks.length > 1) {
        let nextIdx = currentIdx;
        while (nextIdx === currentIdx) {
          nextIdx = Math.floor(Math.random() * tracks.length);
        }
        void playTrack(tracks[nextIdx], true);
        return;
      }

      const nextIdx = currentIdx + 1;
      if (nextIdx >= tracks.length) {
        if (repeat === 'all' || !fromEnded) {
          void playTrack(tracks[0], true);
        } else {
          setIsPlaying(false);
          setCurrentTime(0);
        }
        return;
      }
      void playTrack(tracks[nextIdx], true);
    },
    [activeEngine, currentTrack, playTrack, repeat, showNotice, shuffle, stopAfterTrack, tracks]
  );

  const handlePrev = useCallback(() => {
    if (activeEngine === 'native') {
      void getAuraNative()?.prevTrack();
      return;
    }
    if (tracks.length === 0) return;
    const media = mediaRef.current;
    if (media && media.currentTime > 3) {
      media.currentTime = 0;
      setCurrentTime(0);
      return;
    }
    const currentIdx = tracks.findIndex((t) => t.id === currentTrack?.id);
    const prevIdx = currentIdx <= 0 ? tracks.length - 1 : currentIdx - 1;
    void playTrack(tracks[prevIdx], true);
  }, [activeEngine, currentTrack, playTrack, tracks]);

  // Sleep Timer Countdown
  useEffect(() => {
    if (sleepRemainingSec === null) return;
    const id = window.setInterval(() => {
      setSleepRemainingSec((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          const media = mediaRef.current;
          if (media) {
            media.pause();
            media.volume = isMuted ? 0 : volume;
          }
          if (activeEngine === 'native') {
            void getAuraNative()?.stopPlayback();
          }
          setIsPlaying(false);
          setSleepTotalSec(null);
          showNotice('স্লিপ টাইমার শেষ — প্লেয়ার বন্ধ হয়েছে।');
          return null;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeEngine, isMuted, showNotice, sleepRemainingSec, volume]);

  // MediaSession Lock-Screen & Notification Bar Controls
  useEffect(() => {
    if (!('mediaSession' in navigator) || !currentTrack) return;
    if (!customization.screenOffPlayback) {
      try {
        navigator.mediaSession.setActionHandler('play', null);
        navigator.mediaSession.setActionHandler('pause', null);
      } catch {
        // Ignore
      }
      return;
    }
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentTrack.title,
        artist: currentTrack.artist,
        album: 'ওরা প্লে (Aura Play)',
        artwork: [
          { src: COVER_ART_URL, sizes: '512x512', type: 'image/jpeg' },
          { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
        ],
      });
      navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';
      navigator.mediaSession.setActionHandler('play', () => void handlePlayPause());
      navigator.mediaSession.setActionHandler('pause', () => void handlePlayPause());
      navigator.mediaSession.setActionHandler('previoustrack', () => handlePrev());
      navigator.mediaSession.setActionHandler('nexttrack', () => handleNext(false));
      navigator.mediaSession.setActionHandler('seekto', (details) => {
        const media = mediaRef.current;
        if (media && typeof details.seekTime === 'number') {
          media.currentTime = details.seekTime;
          setCurrentTime(details.seekTime);
        }
      });
    } catch {
      // Ignore unsupported browsers
    }
  }, [currentTrack, customization.screenOffPlayback, handleNext, handlePlayPause, handlePrev, isPlaying]);

  const handleSeek = (time: number) => {
    if (activeEngine === 'native') {
      void getAuraNative()?.seekTo({ seconds: time });
      setCurrentTime(time);
      return;
    }
    const media = mediaRef.current;
    if (!media) return;
    media.currentTime = time;
    setCurrentTime(time);
  };

  const handleSeekRelative = (delta: number) => {
    if (activeEngine === 'native') {
      void getAuraNative()?.seekRelative({ deltaSeconds: delta });
      return;
    }
    const media = mediaRef.current;
    if (!media) return;
    const next = Math.max(0, Math.min(media.duration || duration || 0, media.currentTime + delta));
    media.currentTime = next;
    setCurrentTime(next);
  };

  const handleToggleFavorite = async (track: Track) => {
    const updated: Track = { ...track, favorite: !track.favorite };
    setTracks((prev) => prev.map((t) => (t.id === track.id ? updated : t)));
    if (track.source === 'device') {
      await getAuraNative()?.setFavorite({ mediaId: track.id, favorite: updated.favorite });
      return;
    }
    if (track.source === 'local') {
      try {
        await updateLocalTrackMeta(updated);
      } catch {
        // Ignore
      }
    }
  };

  const handleDeleteTrack = async (track: Track) => {
    if (track.source !== 'local') return;
    delete memoryBlobCacheRef.current[track.id];
    try {
      await deleteLocalTrack(track.id);
    } catch {
      // Ignore
    }
    setTracks((prev) => {
      const next = prev.filter((t) => t.id !== track.id);
      if (currentTrackId === track.id) {
        const media = mediaRef.current;
        if (media) {
          media.pause();
          media.removeAttribute('src');
        }
        setIsPlaying(false);
        setCurrentTime(0);
        setCurrentTrackId(next[0]?.id ?? null);
        setDuration(next[0]?.duration ?? 0);
      }
      return next;
    });
    showNotice('তালিকা থেকে সরানো হয়েছে।');
  };

  const importFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList).filter((f) => {
      const name = f.name.toLowerCase();
      return (
        f.type.startsWith('audio/') ||
        f.type.startsWith('video/') ||
        /\.(mp3|wav|m4a|ogg|aac|flac|opus|webm|mp4|mkv|mov)$/i.test(name)
      );
    });
    if (files.length === 0) {
      showNotice('MP3, M4A, WAV, MP4 বা WebM ফাইল বাছাই করুন।');
      return;
    }

    setIsImporting(true);
    const added: Track[] = [];
    for (const file of files) {
      const isVideo = file.type.startsWith('video/') || /\.(mp4|mkv|mov|webm)$/i.test(file.name);
      const id = `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const tempUrl = URL.createObjectURL(file);
      const probed = await probeMediaDuration(tempUrl, isVideo);
      URL.revokeObjectURL(tempUrl);

      const track: Track = {
        id,
        title: cleanFileTitle(file.name) || (isVideo ? 'নতুন ভিডিও' : 'নতুন গান'),
        artist: isVideo ? 'ফোনের ভিডিও' : 'ফোনের গান',
        album: 'লোকাল মিডিয়া',
        duration: probed,
        favorite: false,
        source: 'local',
        mediaKind: isVideo ? 'video' : 'audio',
        addedAt: Date.now() + added.length,
        mimeType: file.type,
        sizeBytes: file.size,
      };

      memoryBlobCacheRef.current[id] = file;
      if (file.size <= 85 * 1024 * 1024) {
        try {
          await saveLocalTrack(track, file);
        } catch {
          showNotice(`"${track.title}" এই সেশনে চলবে (স্টোরেজ পূর্ণ)।`);
        }
      }
      added.push(track);
    }

    setIsImporting(false);
    if (added.length > 0) {
      setTracks((prev) => [...added, ...prev]);
      showNotice(`${added.length}টি মিডিয়া ফাইল যোগ হয়েছে।`);
      void playTrack(added[0], true);
      setActiveTab('player');
    }
  };

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      void importFiles(e.target.files);
      e.target.value = '';
    }
  };

  const handleShare = async () => {
    const shareData = {
      title: 'ওরা প্লে (Aura Play)',
      text: currentTrack
        ? `ওরা প্লে-তে শুনছি: ${currentTrack.title}`
        : 'ওরা প্লে — বিজ্ঞাপনমুক্ত লিকুইড গ্লাস অডিও ও ভিডিও প্লেয়ার!',
      url: window.location.href,
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(`${shareData.text} — ${shareData.url}`);
        showNotice('শেয়ার লিংক কপি হয়েছে!');
      }
    } catch {
      // User cancelled share dialog
    }
  };

  const handlePiP = async () => {
    const media = mediaRef.current;
    if (!media) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else if (media.requestPictureInPicture) {
        await media.requestPictureInPicture();
      }
    } catch {
      showNotice('মিনি উইন্ডো চালু করা যায়নি।');
    }
  };

  const handleFullscreen = async () => {
    if (activeEngine === 'native' && currentTrack?.mediaKind === 'video') {
      await getAuraNative()?.openVideoPlayer();
      return;
    }
    const media = mediaRef.current;
    if (media?.requestFullscreen) {
      try {
        if (document.fullscreenElement) {
          await document.exitFullscreen();
        } else {
          await media.requestFullscreen();
          try {
            const orient = screen.orientation as unknown as {
              lock?: (o: string) => Promise<void>;
            };
            orient?.lock?.('landscape')?.catch?.(() => {});
          } catch {
            // Ignore
          }
        }
      } catch {
        showNotice('ফুলস্ক্রিন চালু করা যায়নি।');
      }
    }
  };

  const handleNotificationChange = (patch: Partial<NotificationSettings>) => {
    setNotificationSettings((prev) => {
      const next = { ...prev, ...patch };
      const native = getAuraNative();
      if (native) {
        void native.updateNotificationConfig(next);
      }
      return next;
    });
    showNotice('নোটিফিকেশন কন্ট্রোল আপডেট হয়েছে।');
  };

  const handleRequestBatteryUnrestricted = async () => {
    const native = getAuraNative();
    if (!native) {
      showNotice('এই অপশনটি Android APK-তে কাজ করবে।');
      return;
    }
    await native.requestIgnoreBatteryOptimizations();
    showNotice('ব্যাটারি সেটিংসে Unrestricted / Don’t optimize বেছে নিন।');
  };

  const handleRequestNotifPermission = async () => {
    const native = getAuraNative();
    if (!native) {
      showNotice('এই অপশনটি Android APK-তে কাজ করবে।');
      return;
    }
    const perms = await native.requestNotificationPermission();
    setNotifPermissionGranted(perms.notificationsGranted);
    showNotice(
      perms.notificationsGranted
        ? 'লকস্ক্রিন নোটিফিকেশন চালু হয়েছে!'
        : 'নোটিফিকেশন অনুমতি দেওয়া হয়নি।'
    );
  };

  const handleHeaderInstall = async () => {
    if (isInstallable) {
      const ok = await install();
      if (ok) {
        showNotice('ওরা প্লে ফোনে ইনস্টল হয়েছে!');
        return;
      }
    }
    setInstallModalOpen(true);
  };

  const updateCustomization = (patch: Partial<CustomizationSettings>) => {
    setCustomization((prev) => ({ ...prev, ...patch }));
  };

  const safeDuration = duration > 0 ? duration : currentTrack?.duration || 1;
  const progressPct = Math.min(100, (currentTime / safeDuration) * 100);

  // One UI 9.5 Floating 4-Tab Dock
  const navItems: Array<{ id: AppTab; label: string; icon: typeof Home }> = [
    { id: 'player', label: 'হোম', icon: Home },
    { id: 'audio', label: 'অডিও', icon: Music },
    { id: 'video', label: 'ভিডিও', icon: Film },
    { id: 'customize', label: 'কাস্টম', icon: Palette },
  ];

  return (
    <div
      className="aurora-canvas relative flex min-h-[100dvh] flex-col overflow-x-clip"
      onDragOver={(e: DragEvent) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e: DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
        if (e.dataTransfer.files?.length) void importFiles(e.dataTransfer.files);
      }}
    >
      {/* Hidden unified <video> dock for uninterrupted audio & screen-off playback */}
      <div ref={hiddenMediaDockRef} className="pointer-events-none fixed h-0 w-0 overflow-hidden opacity-0">
        <video
          ref={mediaRef}
          playsInline
          preload="auto"
          className="h-full w-full object-contain"
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration;
            if (Number.isFinite(d) && d > 0) setDuration(d);
          }}
          onEnded={() => handleNext(true)}
          onPause={() => setIsPlaying(false)}
          onPlay={() => setIsPlaying(true)}
        />
      </div>

      {/* File & Folder Pickers */}
      <input ref={fileInputRef} type="file" accept="audio/*,video/*" multiple onChange={handleFileInputChange} className="hidden" />
      <input
        ref={folderInputRef}
        type="file"
        accept="audio/*,video/*"
        multiple
        onChange={handleFileInputChange}
        {...({ webkitdirectory: '', directory: '' } as Record<string, string>)}
        className="hidden"
      />

      {isDragging && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-md">
          <div className="liquid-glass-strong card-dynamic-radius px-10 py-8 text-center">
            <Plus className="mx-auto mb-2 h-8 w-8 text-[var(--accent)]" />
            <p className="text-lg font-bold text-[var(--text-primary)]">এখানে অডিও বা ভিডিও ছেড়ে দিন</p>
          </div>
        </div>
      )}

      {/* One UI 9.5 Wide Liquid Glass Header */}
      <header className="sticky top-0 z-30 px-3.5 pt-2.5 sm:px-6 pt-safe">
        <div className="liquid-glass mx-auto flex h-13 max-w-6xl items-center justify-between gap-4 rounded-full px-4 sm:px-5 lg:gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('player')}
            className="jelly-btn whitespace-nowrap shrink-0 text-lg font-bold tracking-tight text-[var(--text-primary)]"
          >
            ওরা প্লে
          </button>

          <nav className="hidden items-center gap-7 lg:flex" aria-label="প্রধান নেভিগেশন">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`jelly-btn whitespace-nowrap shrink-0 text-sm font-semibold ${
                  activeTab === item.id
                    ? 'text-[var(--accent)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex shrink-0 items-center">
            {isInstalled ? (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="jelly-btn liquid-cta inline-flex min-h-[36px] items-center gap-1 whitespace-nowrap rounded-full px-4 text-xs font-bold text-[#060913]"
              >
                <Plus className="h-3.5 w-3.5" />
                যোগ করুন
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleHeaderInstall()}
                className="jelly-btn liquid-cta inline-flex min-h-[36px] items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-xs font-bold text-[#060913]"
              >
                <Download className="h-3.5 w-3.5" />
                ইনস্টল
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-3.5 pb-40 pt-5 sm:px-6 lg:pb-12 lg:pt-8">
        {activeTab === 'player' && (
          <div className="grid grid-cols-1 gap-7 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-7">
              <PlayerView
                currentTrack={currentTrack}
                isPlaying={isPlaying}
                currentTime={currentTime}
                duration={duration}
                volume={volume}
                isMuted={isMuted}
                playbackRate={playbackRate}
                shuffle={shuffle}
                repeat={repeat}
                sleepRemainingSec={sleepRemainingSec}
                stopAfterTrack={stopAfterTrack}
                videoOnlyAudio={videoOnlyAudio}
                mediaRef={mediaRef}
                hiddenMediaDockRef={hiddenMediaDockRef}
                analyser={analyser}
                settings={customization}
                accent={accent}
                wakeLockActive={wakeLockActive}
                onPlayPause={() => void handlePlayPause()}
                onPrev={handlePrev}
                onNext={() => handleNext(false)}
                onSeek={handleSeek}
                onSeekRelative={handleSeekRelative}
                onVolumeChange={(v) => {
                  setVolume(v);
                  if (v > 0 && isMuted) setIsMuted(false);
                }}
                onToggleMute={() => setIsMuted((m) => !m)}
                onPlaybackRateChange={setPlaybackRate}
                onToggleShuffle={() => {
                  const next = !shuffle;
                  setShuffle(next);
                  if (activeEngine === 'native') void getAuraNative()?.setShuffle({ enabled: next });
                }}
                onCycleRepeat={() =>
                  setRepeat((r) => {
                    const next: RepeatMode = r === 'off' ? 'all' : r === 'all' ? 'one' : 'off';
                    if (activeEngine === 'native') void getAuraNative()?.setRepeat({ mode: next });
                    return next;
                  })
                }
                onToggleFavorite={() => currentTrack && void handleToggleFavorite(currentTrack)}
                onSelectSeekbarStyle={(seekbarStyle) => updateCustomization({ seekbarStyle })}
                onOpenSleepSheet={() => setSleepSheetOpen(true)}
                onOpenCustomize={() => setActiveTab('customize')}
                onToggleWakeLock={() => {
                  const next = !customization.wakeLockEnabled;
                  updateCustomization({ wakeLockEnabled: next });
                  showNotice(next ? 'স্ক্রিন সবসময় অন থাকবে।' : 'স্বাভাবিক স্ক্রিন মোড।');
                }}
                onToggleVideoAudioMode={() => setVideoOnlyAudio((v) => !v)}
                onPiP={() => void handlePiP()}
                onFullscreen={() => void handleFullscreen()}
                onOpenNativeVideo={
                  isNativeAndroid
                    ? () => void getAuraNative()?.openVideoPlayer()
                    : undefined
                }
                onShare={() => void handleShare()}
              />
            </div>

            <div className="hidden lg:block lg:col-span-5 lg:max-h-[calc(100dvh-9rem)]">
              <LibraryView
                title="সব মিডিয়া"
                mode="all"
                tracks={tracks}
                currentTrackId={currentTrack?.id ?? null}
                isPlaying={isPlaying}
                isImporting={isImporting}
                isNativeAndroid={isNativeAndroid}
                isScanning={isScanningDevice}
                mediaPermissionDenied={mediaPermissionDenied}
                onRescanDevice={() => void runDeviceScan(true)}
                onRequestPermission={() => void runDeviceScan(true)}
                onSelectTrack={(t) => void playTrack(t, true)}
                onToggleFavorite={(t) => void handleToggleFavorite(t)}
                onDeleteTrack={(t) => void handleDeleteTrack(t)}
                onTriggerImport={() => fileInputRef.current?.click()}
                onTriggerFolderImport={() => folderInputRef.current?.click()}
              />
            </div>
          </div>
        )}

        {activeTab === 'audio' && (
          <div className="mx-auto max-w-2xl">
            <LibraryView
              title="অডিও লাইব্রেরি"
              mode="audio"
              tracks={tracks}
              currentTrackId={currentTrack?.id ?? null}
              isPlaying={isPlaying}
              isImporting={isImporting}
              isNativeAndroid={isNativeAndroid}
              isScanning={isScanningDevice}
              mediaPermissionDenied={mediaPermissionDenied}
              onRescanDevice={() => void runDeviceScan(true)}
              onRequestPermission={() => void runDeviceScan(true)}
              onSelectTrack={(t) => {
                void playTrack(t, true);
                setActiveTab('player');
              }}
              onToggleFavorite={(t) => void handleToggleFavorite(t)}
              onDeleteTrack={(t) => void handleDeleteTrack(t)}
              onTriggerImport={() => fileInputRef.current?.click()}
              onTriggerFolderImport={() => folderInputRef.current?.click()}
            />
          </div>
        )}

        {activeTab === 'video' && (
          <div className="mx-auto max-w-2xl">
            <LibraryView
              title="ভিডিও লাইব্রেরি"
              mode="video"
              tracks={tracks}
              currentTrackId={currentTrack?.id ?? null}
              isPlaying={isPlaying}
              isImporting={isImporting}
              isNativeAndroid={isNativeAndroid}
              isScanning={isScanningDevice}
              mediaPermissionDenied={mediaPermissionDenied}
              onRescanDevice={() => void runDeviceScan(true)}
              onRequestPermission={() => void runDeviceScan(true)}
              onSelectTrack={(t) => {
                void playTrack(t, true);
                setActiveTab('player');
              }}
              onToggleFavorite={(t) => void handleToggleFavorite(t)}
              onDeleteTrack={(t) => void handleDeleteTrack(t)}
              onTriggerImport={() => fileInputRef.current?.click()}
              onTriggerFolderImport={() => folderInputRef.current?.click()}
            />
          </div>
        )}

        {activeTab === 'customize' && (
          <CustomizeView
            settings={customization}
            notificationSettings={notificationSettings}
            batteryUnrestricted={batteryUnrestricted}
            notifPermissionGranted={notifPermissionGranted}
            isNativeAndroid={isNativeAndroid}
            accent={accent}
            analyser={analyser}
            isPlaying={isPlaying}
            eqGains={eqGains}
            eqPreset={eqPreset}
            bassBoost={bassBoost}
            surroundWidth={surroundWidth}
            wakeLockSupported={wakeLockSupported}
            onChange={updateCustomization}
            onNotificationChange={handleNotificationChange}
            onRequestBatteryUnrestricted={() => void handleRequestBatteryUnrestricted()}
            onRequestNotifPermission={() => void handleRequestNotifPermission()}
            onReset={() => {
              setCustomization(DEFAULT_CUSTOMIZATION);
              setNotificationSettings(DEFAULT_NOTIFICATION_SETTINGS);
              void getAuraNative()?.updateNotificationConfig(DEFAULT_NOTIFICATION_SETTINGS);
              showNotice('সব ডিজাইন ডিফল্ট করা হয়েছে।');
            }}
            onEqBandChange={(idx, val) => {
              setEqGains((prev) => {
                const next = [...prev];
                next[idx] = val;
                return next;
              });
              setEqPreset('custom');
            }}
            onEqPresetSelect={(presetId) => {
              const p = EQ_PRESETS.find((x) => x.id === presetId);
              if (!p) return;
              setEqPreset(presetId);
              setEqGains([...p.gains]);
              if (typeof p.bass === 'number') setBassBoost(p.bass);
              if (typeof p.surround === 'number') setSurroundWidth(p.surround);
            }}
            onBassChange={setBassBoost}
            onSurroundChange={setSurroundWidth}
            onEqReset={() => {
              setEqPreset('flat');
              setEqGains([0, 0, 0, 0, 0]);
              setBassBoost(0);
              setSurroundWidth(0);
            }}
          />
        )}
      </main>

      {/* Install Modal Sheet */}
      {installModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-3 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setInstallModalOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="animate-sheet-up liquid-glass-strong card-dynamic-radius max-h-[86dvh] w-full max-w-lg overflow-y-auto sur-scroll p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-2 flex justify-end">
              <button
                type="button"
                onClick={() => setInstallModalOpen(false)}
                aria-label="বন্ধ করুন"
                className="jelly-btn flex h-9 w-9 items-center justify-center rounded-full border border-[var(--glass-stroke)] bg-white/10 text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <InstallView
              isInstallable={isInstallable}
              isInstalled={isInstalled}
              isIOS={isIOS}
              onInstall={async () => {
                const ok = await install();
                if (ok) {
                  setInstallModalOpen(false);
                  showNotice('ওরা প্লে ফোনে ইনস্টল হয়েছে!');
                }
                return ok;
              }}
              isOnline={isOnline}
            />
          </div>
        </div>
      )}

      {/* Custom Sleep Timer Sheet */}
      <SleepTimerSheet
        open={sleepSheetOpen}
        remainingSec={sleepRemainingSec}
        totalSec={sleepTotalSec}
        stopAfterTrack={stopAfterTrack}
        fadeOut={customization.sleepFadeOut}
        onClose={() => setSleepSheetOpen(false)}
        onSetMinutes={(mins) => {
          if (mins === null) {
            setSleepRemainingSec(null);
            setSleepTotalSec(null);
            showNotice('স্লিপ টাইমার বন্ধ করা হয়েছে।');
          } else {
            setStopAfterTrack(false);
            setSleepTotalSec(mins * 60);
            setSleepRemainingSec(mins * 60);
            showNotice(`${mins} মিনিট পর বন্ধ হবে।`);
          }
        }}
        onSetEndOfTrack={(enabled) => {
          setStopAfterTrack(enabled);
          if (enabled) {
            setSleepRemainingSec(null);
            setSleepTotalSec(null);
          }
          showNotice(enabled ? 'এই গান শেষে বন্ধ হবে।' : 'গান শেষে বন্ধ হওয়া বাতিল।');
        }}
        onToggleFadeOut={(enabled) => updateCustomization({ sleepFadeOut: enabled })}
      />

      {/* Toast Notice */}
      {notice && (
        <div
          role="status"
          className="liquid-glass-strong fixed bottom-40 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-full px-4 py-2 text-xs font-semibold text-[var(--text-primary)] lg:bottom-6"
        >
          {notice}
        </div>
      )}

      {!isOnline && (
        <div className="liquid-cta fixed bottom-40 right-4 z-40 flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold text-[#060913] lg:bottom-4">
          <WifiOff className="h-3.5 w-3.5" />
          অফলাইন
        </div>
      )}

      {/* Floating Dynamic Island Mini-Player + One UI 9.5 4-Tab Dock */}
      <div className="fixed bottom-2.5 left-3 right-3 z-40 space-y-2 pb-safe lg:hidden">
        {activeTab !== 'player' && currentTrack && (
          <DynamicIsland
            track={currentTrack}
            isPlaying={isPlaying}
            progressPct={progressPct}
            onExpand={() => setActiveTab('player')}
            onPlayPause={() => void handlePlayPause()}
            onNext={() => handleNext(false)}
          />
        )}

        <nav aria-label="মোবাইল নেভিগেশন">
          <div className="liquid-glass-strong mx-auto grid h-16 max-w-md grid-cols-4 items-center rounded-[30px] px-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`jelly-btn flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-[22px] ${
                    active ? 'bg-[var(--accent-soft)] text-[var(--accent)]' : 'text-[var(--text-secondary)]'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  <span className="text-[11px] font-semibold leading-none">{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}
