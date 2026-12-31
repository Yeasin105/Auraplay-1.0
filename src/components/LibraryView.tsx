import {
  ArrowUpDown,
  Clock,
  Film,
  FolderOpen,
  Heart,
  Music,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { SortMode, Track } from '../types';
import { formatBytes, formatTime } from '../utils/format';

interface LibraryViewProps {
  title?: string;
  mode?: 'all' | 'audio' | 'video';
  tracks: Track[];
  currentTrackId: string | null;
  isPlaying: boolean;
  isImporting: boolean;
  onSelectTrack: (track: Track) => void;
  onToggleFavorite: (track: Track) => void;
  onDeleteTrack: (track: Track) => void;
  onTriggerImport: () => void;
  onTriggerFolderImport: () => void;
}

export function LibraryView({
  title = 'মিডিয়া লাইব্রেরি',
  mode = 'all',
  tracks,
  currentTrackId,
  isPlaying,
  isImporting,
  onSelectTrack,
  onToggleFavorite,
  onDeleteTrack,
  onTriggerImport,
  onTriggerFolderImport,
}: LibraryViewProps) {
  const [query, setQuery] = useState('');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [sortMode, setSortMode] = useState<SortMode>('newest');

  const baseTracks = useMemo(() => {
    if (mode === 'audio') return tracks.filter((t) => t.mediaKind === 'audio');
    if (mode === 'video') return tracks.filter((t) => t.mediaKind === 'video');
    return tracks;
  }, [tracks, mode]);

  const recentlyPlayed = useMemo(
    () =>
      [...baseTracks]
        .filter((t) => !!t.lastPlayedAt)
        .sort((a, b) => (b.lastPlayedAt ?? 0) - (a.lastPlayedAt ?? 0))
        .slice(0, 6),
    [baseTracks]
  );

  const filtered = useMemo(() => {
    const list = baseTracks.filter((track) => {
      if (onlyFavorites && !track.favorite) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        return (
          track.title.toLowerCase().includes(q) ||
          track.artist.toLowerCase().includes(q) ||
          track.album.toLowerCase().includes(q)
        );
      }
      return true;
    });

    if (sortMode === 'name') {
      list.sort((a, b) => a.title.localeCompare(b.title));
    } else if (sortMode === 'duration') {
      list.sort((a, b) => b.duration - a.duration);
    } else {
      list.sort((a, b) => b.addedAt - a.addedAt);
    }
    return list;
  }, [baseTracks, onlyFavorites, query, sortMode]);

  const cycleSort = () => {
    setSortMode((prev) => (prev === 'newest' ? 'name' : prev === 'name' ? 'duration' : 'newest'));
  };

  const sortLabel =
    sortMode === 'newest' ? 'নতুন আগে' : sortMode === 'name' ? 'নাম A–Z' : 'সময় অনুযায়ী';

  return (
    <section className="animate-coloros-enter flex h-full flex-col space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="min-w-0">
          <h2 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">{title}</h2>
          <p className="text-xs text-[var(--text-secondary)] tabular-nums">
            মোট {baseTracks.length}টি ফাইল
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onTriggerFolderImport}
            disabled={isImporting}
            className="jelly-btn liquid-glass inline-flex min-h-[42px] items-center gap-1.5 whitespace-nowrap rounded-2xl px-3 text-xs font-semibold text-[var(--text-primary)] disabled:opacity-60"
          >
            <FolderOpen className="h-4 w-4 text-[var(--accent)]" />
            ফোল্ডার
          </button>

          <button
            type="button"
            onClick={onTriggerImport}
            disabled={isImporting}
            className="jelly-btn liquid-cta inline-flex min-h-[42px] items-center gap-1.5 whitespace-nowrap rounded-2xl px-3.5 text-xs font-bold text-[#060913] disabled:opacity-60"
          >
            <Plus className="h-4 w-4" />
            {isImporting ? 'যোগ হচ্ছে...' : 'ফাইল যোগ'}
          </button>
        </div>
      </div>

      {/* Recently Played Carousel */}
      {recentlyPlayed.length > 0 && (
        <div className="space-y-2">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
            <Clock className="h-3.5 w-3.5 text-[var(--accent)]" />
            সম্প্রতি চালানো হয়েছে
          </p>
          <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1">
            {recentlyPlayed.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTrack(item)}
                className="jelly-btn liquid-glass flex w-36 shrink-0 flex-col items-start rounded-2xl p-3 text-left"
              >
                <span className="mb-2 flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                  {item.mediaKind === 'video' ? <Film className="h-4 w-4" /> : <Music className="h-4 w-4" />}
                </span>
                <span className="w-full truncate text-xs font-bold text-[var(--text-primary)]">
                  {item.title}
                </span>
                <span className="w-full truncate text-[10px] text-[var(--text-muted)] tabular-nums">
                  {formatTime(item.duration)}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Search + Sort + Favorites */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="নাম বা শিল্পী খুঁজুন..."
            className="liquid-glass min-h-[44px] w-full rounded-2xl pl-10 pr-4 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setOnlyFavorites((v) => !v)}
            className={`jelly-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold ${
              onlyFavorites
                ? 'liquid-cta text-[#060913]'
                : 'liquid-glass text-[var(--text-secondary)]'
            }`}
          >
            <Heart className="h-3.5 w-3.5" fill={onlyFavorites ? 'currentColor' : 'none'} />
            প্রিয় তালিকা
          </button>

          <button
            type="button"
            onClick={cycleSort}
            className="jelly-btn liquid-glass inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold text-[var(--text-primary)]"
          >
            <ArrowUpDown className="h-3.5 w-3.5 text-[var(--accent)]" />
            {sortLabel}
          </button>
        </div>
      </div>

      {/* Track Rows */}
      {filtered.length === 0 ? (
        <div className="liquid-glass card-dynamic-radius flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
          <Upload className="mb-3 h-8 w-8 text-[var(--accent)]" />
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            {mode === 'video' ? 'এখনো কোনো ভিডিও যোগ করা হয়নি' : 'কোনো ফাইল পাওয়া যায়নি'}
          </p>
          <p className="mt-1 max-w-xs text-xs text-[var(--text-secondary)]">
            ফোনের স্টোরেজ বা পুরো Music/Video ফোল্ডার বাছাই করুন।
          </p>
          <button
            type="button"
            onClick={onTriggerImport}
            className="jelly-btn liquid-cta mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-2xl px-4 text-xs font-bold text-[#060913]"
          >
            <Plus className="h-4 w-4" />
            ফাইল বাছুন
          </button>
        </div>
      ) : (
        <ul className="liquid-glass card-dynamic-radius divide-y divide-[var(--glass-stroke)] overflow-y-auto sur-scroll">
          {filtered.map((track) => {
            const isCurrent = track.id === currentTrackId;
            return (
              <li
                key={track.id}
                className={`flex min-h-[64px] items-center gap-3 px-3.5 py-2 transition-colors ${
                  isCurrent ? 'bg-[var(--accent-soft)]' : 'hover:bg-white/[0.04]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectTrack(track)}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <div
                    className={`jelly-btn flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                      isCurrent
                        ? 'liquid-cta text-[#060913]'
                        : 'border border-[var(--glass-stroke)] bg-white/[0.06] text-[var(--text-secondary)]'
                    }`}
                  >
                    {isCurrent && isPlaying ? (
                      <div className="flex h-4 items-end gap-[2px]" aria-label="বাজছে">
                        <span className="h-3 w-[3px] animate-pulse rounded-sm bg-[#060913]" />
                        <span className="h-4 w-[3px] rounded-sm bg-[#060913]" />
                        <span className="h-2 w-[3px] animate-pulse rounded-sm bg-[#060913]" />
                      </div>
                    ) : track.mediaKind === 'video' ? (
                      <Film className="h-4 w-4" />
                    ) : (
                      <Music className="h-4 w-4" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p
                      className={`truncate text-sm font-semibold ${
                        isCurrent ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {track.title}
                    </p>
                    <p className="truncate text-xs text-[var(--text-secondary)] tabular-nums">
                      <span>{track.mediaKind === 'video' ? 'ভিডিও' : track.artist}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>{formatTime(track.duration)}</span>
                      {track.sizeBytes ? (
                        <>
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          <span>{formatBytes(track.sizeBytes)}</span>
                        </>
                      ) : null}
                    </p>
                  </div>
                </button>

                <div className="flex shrink-0 items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(track)}
                    aria-label={track.favorite ? 'প্রিয় থেকে সরান' : 'প্রিয় তালিকায় রাখুন'}
                    className={`jelly-btn flex h-10 w-10 items-center justify-center rounded-xl ${
                      track.favorite ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    <Heart className="h-4 w-4" fill={track.favorite ? 'currentColor' : 'none'} />
                  </button>

                  {track.source === 'local' && (
                    <button
                      type="button"
                      onClick={() => onDeleteTrack(track)}
                      aria-label="মুছুন"
                      className="jelly-btn flex h-10 w-10 items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-red-500/10 hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
