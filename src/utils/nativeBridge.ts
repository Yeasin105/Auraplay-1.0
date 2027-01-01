import type { NotificationSettings, RepeatMode, Track } from '../types';

export interface MediaPermissionStatus {
  sdkInt: number;
  audioGranted: boolean;
  videoGranted: boolean;
  notificationsGranted: boolean;
  allMediaGranted: boolean;
}

export interface NativePlaybackState {
  hasMedia: boolean;
  mediaId?: string;
  title?: string;
  artist?: string;
  isPlaying: boolean;
  positionSec?: number;
  durationSec?: number;
  shuffle?: boolean;
  repeat?: RepeatMode;
  playbackRate?: number;
  favorite?: boolean;
}

interface AuraNativePluginAPI {
  checkMediaPermissions: () => Promise<MediaPermissionStatus>;
  requestMediaPermissions: () => Promise<MediaPermissionStatus>;
  requestNotificationPermission: () => Promise<MediaPermissionStatus>;
  isIgnoringBatteryOptimizations: () => Promise<{ ignoring: boolean }>;
  requestIgnoreBatteryOptimizations: () => Promise<{ opened: boolean }>;
  scanDeviceMedia: () => Promise<{
    items: Array<{
      id: string;
      uri: string;
      artworkUri?: string;
      title?: string;
      artist?: string;
      album?: string;
      duration?: number;
      sizeBytes?: number;
      mimeType?: string;
      addedAt?: number;
      mediaKind?: 'audio' | 'video';
      favorite?: boolean;
    }>;
  }>;
  getNotificationConfig: () => Promise<Partial<NotificationSettings>>;
  updateNotificationConfig: (cfg: NotificationSettings) => Promise<void>;
  playQueue: (opts: {
    items: Array<{
      id: string;
      uri: string;
      title: string;
      artist: string;
      album: string;
      artworkUri?: string;
    }>;
    startIndex: number;
    autoPlay: boolean;
    openVideo: boolean;
  }) => Promise<void>;
  openVideoPlayer: () => Promise<void>;
  togglePlayPause: () => Promise<void>;
  nextTrack: () => Promise<void>;
  prevTrack: () => Promise<void>;
  seekTo: (opts: { seconds: number }) => Promise<void>;
  seekRelative: (opts: { deltaSeconds: number }) => Promise<void>;
  setShuffle: (opts: { enabled: boolean }) => Promise<void>;
  setRepeat: (opts: { mode: RepeatMode }) => Promise<void>;
  setPlaybackSpeed: (opts: { speed: number }) => Promise<void>;
  setVolume: (opts: { volume: number }) => Promise<void>;
  setFavorite: (opts: { mediaId: string; favorite: boolean }) => Promise<void>;
  stopPlayback: () => Promise<void>;
  getPlaybackState: () => Promise<NativePlaybackState>;
  addListener: (
    eventName: 'playbackState',
    listener: (state: NativePlaybackState) => void
  ) => Promise<{ remove: () => Promise<void> }>;
}

type CapacitorWindow = {
  Capacitor?: {
    isNativePlatform?: () => boolean;
    Plugins?: {
      AuraNative?: AuraNativePluginAPI;
    };
  };
};

export function getAuraNative(): AuraNativePluginAPI | null {
  if (typeof window === 'undefined') return null;
  const cap = (window as unknown as CapacitorWindow).Capacitor;
  if (!cap?.isNativePlatform?.()) return null;
  return cap.Plugins?.AuraNative ?? null;
}

export function isNativeAndroidApp(): boolean {
  return getAuraNative() !== null;
}

export function mapScannedItemsToTracks(
  items: Awaited<ReturnType<AuraNativePluginAPI['scanDeviceMedia']>>['items']
): Track[] {
  return items.map((item) => ({
    id: item.id,
    uri: item.uri,
    artworkUri: item.artworkUri,
    title: item.title?.trim() || (item.mediaKind === 'video' ? 'ভিডিও ফাইল' : 'অডিও ট্র্যাক'),
    artist: item.artist?.trim() || (item.mediaKind === 'video' ? 'ফোনের ভিডিও' : 'অজানা শিল্পী'),
    album: item.album?.trim() || 'ফোনের স্টোরেজ',
    duration: typeof item.duration === 'number' && Number.isFinite(item.duration) ? item.duration : 0,
    favorite: Boolean(item.favorite),
    source: 'device',
    mediaKind: item.mediaKind === 'video' ? 'video' : 'audio',
    addedAt: typeof item.addedAt === 'number' ? item.addedAt : Date.now(),
    mimeType: item.mimeType,
    sizeBytes: item.sizeBytes,
  }));
}
