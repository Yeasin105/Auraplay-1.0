package com.auraplay.music;

import android.app.PendingIntent;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.annotation.OptIn;
import androidx.media3.common.AudioAttributes;
import androidx.media3.common.C;
import androidx.media3.common.MediaItem;
import androidx.media3.common.MediaMetadata;
import androidx.media3.common.PlaybackParameters;
import androidx.media3.common.Player;
import androidx.media3.common.util.UnstableApi;
import androidx.media3.session.MediaSession;
import androidx.media3.session.MediaSessionService;
import androidx.media3.session.SessionCommand;
import androidx.media3.session.SessionResult;
import androidx.media3.exoplayer.ExoPlayer;

import com.google.common.util.concurrent.Futures;
import com.google.common.util.concurrent.ListenableFuture;

import org.json.JSONObject;

import java.util.List;

@OptIn(markerClass = UnstableApi.class)
public class AuraPlaybackService extends MediaSessionService {
    public static final String ACTION_PLAY_PAUSE = "com.auraplay.music.ACTION_PLAY_PAUSE";
    public static final String ACTION_PREV = "com.auraplay.music.ACTION_PREV";
    public static final String ACTION_NEXT = "com.auraplay.music.ACTION_NEXT";
    public static final String ACTION_REWIND_10 = "com.auraplay.music.ACTION_REWIND_10";
    public static final String ACTION_FORWARD_10 = "com.auraplay.music.ACTION_FORWARD_10";
    public static final String ACTION_SHUFFLE = "com.auraplay.music.ACTION_SHUFFLE";
    public static final String ACTION_REPEAT = "com.auraplay.music.ACTION_REPEAT";
    public static final String ACTION_FAVORITE = "com.auraplay.music.ACTION_FAVORITE";
    public static final String ACTION_CLOSE = "com.auraplay.music.ACTION_CLOSE";
    public static final String ACTION_REFRESH_NOTIFICATION = "com.auraplay.music.ACTION_REFRESH_NOTIFICATION";

    public interface StateListener {
        void onStateChanged(JSONObject state);
    }

    private static volatile AuraPlaybackService instance;
    private static volatile StateListener stateListener;
    private static volatile List<MediaItem> pendingItems;
    private static volatile int pendingStartIndex = 0;
    private static volatile boolean pendingAutoPlay = true;

    private ExoPlayer player;
    private MediaSession mediaSession;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());

    private final Runnable progressTicker = new Runnable() {
        @Override
        public void run() {
            if (player != null) {
                notifyStateListener();
                if (player.isPlaying()) {
                    AuraPrefs prefs = AuraPrefs.load(AuraPlaybackService.this);
                    if ("custom".equals(prefs.layoutStyle)) {
                        refreshNotification();
                    }
                    mainHandler.postDelayed(this, 850);
                    return;
                }
            }
            mainHandler.postDelayed(this, 1600);
        }
    };

    public static AuraPlaybackService getInstance() {
        return instance;
    }

    public static void setStateListener(StateListener listener) {
        stateListener = listener;
        AuraPlaybackService svc = instance;
        if (svc != null) {
            svc.notifyStateListener();
        }
    }

    @Override
    public void onCreate() {
        super.onCreate();
        instance = this;

        setMediaNotificationProvider(new AuraNotificationProvider(this));

        AudioAttributes audioAttributes = new AudioAttributes.Builder()
                .setContentType(C.AUDIO_CONTENT_TYPE_MUSIC)
                .setUsage(C.USAGE_MEDIA)
                .build();

        player = new ExoPlayer.Builder(this)
                .setAudioAttributes(audioAttributes, true)
                .setHandleAudioBecomingNoisy(true)
                .setWakeMode(C.WAKE_MODE_LOCAL)
                .build();

        player.setRepeatMode(Player.REPEAT_MODE_ALL);
        player.addListener(new Player.Listener() {
            @Override
            public void onIsPlayingChanged(boolean isPlaying) {
                refreshNotification();
                notifyStateListener();
            }

            @Override
            public void onPlaybackStateChanged(int playbackState) {
                refreshNotification();
                notifyStateListener();
            }

            @Override
            public void onMediaItemTransition(@Nullable MediaItem mediaItem, int reason) {
                refreshNotification();
                notifyStateListener();
            }

            @Override
            public void onShuffleModeEnabledChanged(boolean shuffleModeEnabled) {
                refreshNotification();
                notifyStateListener();
            }

            @Override
            public void onRepeatModeChanged(int repeatMode) {
                refreshNotification();
                notifyStateListener();
            }
        });

        Intent openIntent = new Intent(this, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        int piFlags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            piFlags |= PendingIntent.FLAG_IMMUTABLE;
        }
        PendingIntent sessionActivity = PendingIntent.getActivity(this, 0, openIntent, piFlags);

        mediaSession = new MediaSession.Builder(this, player)
                .setSessionActivity(sessionActivity)
                .setCallback(new MediaSession.Callback() {
                    @NonNull
                    @Override
                    public MediaSession.ConnectionResult onConnect(
                            @NonNull MediaSession session,
                            @NonNull MediaSession.ControllerInfo controller
                    ) {
                        MediaSession.ConnectionResult.AcceptedResultBuilder builder =
                                new MediaSession.ConnectionResult.AcceptedResultBuilder(session);
                        builder.setAvailableSessionCommands(
                                MediaSession.ConnectionResult.DEFAULT_SESSION_COMMANDS.buildUpon()
                                        .add(new SessionCommand(ACTION_FAVORITE, Bundle.EMPTY))
                                        .add(new SessionCommand(ACTION_SHUFFLE, Bundle.EMPTY))
                                        .add(new SessionCommand(ACTION_REPEAT, Bundle.EMPTY))
                                        .add(new SessionCommand(ACTION_REWIND_10, Bundle.EMPTY))
                                        .add(new SessionCommand(ACTION_FORWARD_10, Bundle.EMPTY))
                                        .add(new SessionCommand(ACTION_CLOSE, Bundle.EMPTY))
                                        .add(new SessionCommand(ACTION_REFRESH_NOTIFICATION, Bundle.EMPTY))
                                        .build()
                        );
                        return builder.build();
                    }

                    @NonNull
                    @Override
                    public ListenableFuture<SessionResult> onCustomCommand(
                            @NonNull MediaSession session,
                            @NonNull MediaSession.ControllerInfo controller,
                            @NonNull SessionCommand customCommand,
                            @NonNull Bundle args
                    ) {
                        handleActionString(customCommand.customAction);
                        return Futures.immediateFuture(new SessionResult(SessionResult.RESULT_SUCCESS));
                    }
                })
                .build();

        if (pendingItems != null && !pendingItems.isEmpty()) {
            List<MediaItem> items = pendingItems;
            int idx = pendingStartIndex;
            boolean play = pendingAutoPlay;
            pendingItems = null;
            setQueueAndPlay(items, idx, play);
        }

        mainHandler.post(progressTicker);
    }

    public static void setPendingQueue(List<MediaItem> items, int startIndex, boolean autoPlay) {
        pendingItems = items;
        pendingStartIndex = Math.max(0, startIndex);
        pendingAutoPlay = autoPlay;
    }

    @Override
    public int onStartCommand(@Nullable Intent intent, int flags, int startId) {
        if (intent != null && intent.getAction() != null) {
            handleActionString(intent.getAction());
        }
        return super.onStartCommand(intent, flags, startId);
    }

    public void handleActionString(String action) {
        if (player == null || action == null) return;
        switch (action) {
            case ACTION_PLAY_PAUSE:
                if (player.isPlaying()) {
                    player.pause();
                } else {
                    if (player.getPlaybackState() == Player.STATE_ENDED) {
                        player.seekTo(0);
                    }
                    player.play();
                }
                refreshNotification();
                break;
            case ACTION_PREV:
                if (player.getCurrentPosition() > 3000) {
                    player.seekTo(0);
                } else if (player.hasPreviousMediaItem()) {
                    player.seekToPreviousMediaItem();
                } else if (player.getMediaItemCount() > 0) {
                    player.seekTo(player.getMediaItemCount() - 1, 0);
                }
                refreshNotification();
                break;
            case ACTION_NEXT:
                if (player.hasNextMediaItem()) {
                    player.seekToNextMediaItem();
                } else if (player.getMediaItemCount() > 0) {
                    player.seekTo(0, 0);
                }
                refreshNotification();
                break;
            case ACTION_REWIND_10:
                player.seekTo(Math.max(0L, player.getCurrentPosition() - 10_000L));
                notifyStateListener();
                break;
            case ACTION_FORWARD_10:
                long dur = Math.max(0L, player.getDuration());
                long target = player.getCurrentPosition() + 10_000L;
                player.seekTo(dur > 0 ? Math.min(dur, target) : target);
                notifyStateListener();
                break;
            case ACTION_SHUFFLE:
                player.setShuffleModeEnabled(!player.getShuffleModeEnabled());
                refreshNotification();
                break;
            case ACTION_REPEAT:
                int rm = player.getRepeatMode();
                if (rm == Player.REPEAT_MODE_OFF) {
                    player.setRepeatMode(Player.REPEAT_MODE_ALL);
                } else if (rm == Player.REPEAT_MODE_ALL) {
                    player.setRepeatMode(Player.REPEAT_MODE_ONE);
                } else {
                    player.setRepeatMode(Player.REPEAT_MODE_OFF);
                }
                refreshNotification();
                break;
            case ACTION_FAVORITE:
                MediaItem cur = player.getCurrentMediaItem();
                if (cur != null && !cur.mediaId.isEmpty()) {
                    AuraPrefs.toggleFavorite(this, cur.mediaId);
                    refreshNotification();
                    notifyStateListener();
                }
                break;
            case ACTION_REFRESH_NOTIFICATION:
                refreshNotification();
                break;
            case ACTION_CLOSE:
                player.pause();
                player.stop();
                player.clearMediaItems();
                stopForeground(STOP_FOREGROUND_REMOVE);
                stopSelf();
                notifyStateListener();
                break;
        }
    }

    public void setQueueAndPlay(List<MediaItem> items, int startIndex, boolean autoPlay) {
        if (player == null) return;
        mainHandler.post(() -> {
            player.setMediaItems(items, Math.max(0, startIndex), 0L);
            player.prepare();
            player.setPlayWhenReady(autoPlay);
            refreshNotification();
            notifyStateListener();
        });
    }

    public void setSpeed(float speed) {
        if (player == null) return;
        mainHandler.post(() -> {
            float safe = Math.max(0.5f, Math.min(2.0f, speed));
            player.setPlaybackParameters(new PlaybackParameters(safe));
            notifyStateListener();
        });
    }

    public void setVolumeLevel(float volume) {
        if (player == null) return;
        mainHandler.post(() -> player.setVolume(Math.max(0f, Math.min(1f, volume))));
    }

    public void seekToMs(long ms) {
        if (player == null) return;
        mainHandler.post(() -> {
            player.seekTo(Math.max(0L, ms));
            notifyStateListener();
        });
    }

    public void setShuffle(boolean enabled) {
        if (player == null) return;
        mainHandler.post(() -> {
            player.setShuffleModeEnabled(enabled);
            refreshNotification();
        });
    }

    public void setRepeatModeString(String mode) {
        if (player == null) return;
        mainHandler.post(() -> {
            if ("one".equals(mode)) {
                player.setRepeatMode(Player.REPEAT_MODE_ONE);
            } else if ("all".equals(mode)) {
                player.setRepeatMode(Player.REPEAT_MODE_ALL);
            } else {
                player.setRepeatMode(Player.REPEAT_MODE_OFF);
            }
            refreshNotification();
        });
    }

    public void refreshNotification() {
        if (mediaSession == null || player == null) return;
        mainHandler.post(() -> {
            try {
                AuraPrefs prefs = AuraPrefs.load(this);
                boolean keepFg = player.isPlaying() || player.getPlayWhenReady() || prefs.keepWhenPaused;
                onUpdateNotification(mediaSession, keepFg);
            } catch (Exception e) {
                try {
                    onUpdateNotification(mediaSession, false);
                } catch (Exception ignored) {
                }
            }
        });
    }

    @Override
    public void onUpdateNotification(@NonNull MediaSession session, boolean startInForegroundRequired) {
        AuraPrefs prefs = AuraPrefs.load(this);
        boolean hasItems = player != null && player.getMediaItemCount() > 0;
        boolean forceForeground = startInForegroundRequired || (hasItems && prefs.keepWhenPaused);
        try {
            super.onUpdateNotification(session, forceForeground);
        } catch (Exception e) {
            try {
                super.onUpdateNotification(session, false);
            } catch (Exception ignored) {
            }
        }
    }

    @Nullable
    @Override
    public MediaSession onGetSession(@NonNull MediaSession.ControllerInfo controllerInfo) {
        return mediaSession;
    }

    @Override
    public void onTaskRemoved(@Nullable Intent rootIntent) {
        // Unstoppable background playback: keep service running when cleared from Recent Apps while playing
        if (player != null && player.getPlayWhenReady() && player.getMediaItemCount() > 0) {
            refreshNotification();
            return;
        }
        stopSelf();
    }

    @Override
    public void onDestroy() {
        mainHandler.removeCallbacks(progressTicker);
        instance = null;
        if (mediaSession != null) {
            mediaSession.release();
            mediaSession = null;
        }
        if (player != null) {
            player.release();
            player = null;
        }
        super.onDestroy();
    }

    public JSONObject buildStateJson() {
        JSONObject obj = new JSONObject();
        try {
            if (player == null) {
                obj.put("hasMedia", false);
                obj.put("isPlaying", false);
                return obj;
            }
            MediaItem item = player.getCurrentMediaItem();
            String mediaId = item != null ? item.mediaId : "";
            MediaMetadata meta = player.getMediaMetadata();
            String repeatStr = player.getRepeatMode() == Player.REPEAT_MODE_ONE
                    ? "one"
                    : player.getRepeatMode() == Player.REPEAT_MODE_ALL ? "all" : "off";

            obj.put("hasMedia", item != null);
            obj.put("mediaId", mediaId);
            obj.put("title", meta.title != null ? meta.title.toString() : "");
            obj.put("artist", meta.artist != null ? meta.artist.toString() : "");
            obj.put("isPlaying", player.isPlaying());
            obj.put("positionSec", Math.max(0.0, player.getCurrentPosition() / 1000.0));
            obj.put("durationSec", Math.max(0.0, player.getDuration() > 0 ? player.getDuration() / 1000.0 : 0.0));
            obj.put("shuffle", player.getShuffleModeEnabled());
            obj.put("repeat", repeatStr);
            obj.put("playbackRate", player.getPlaybackParameters().speed);
            obj.put("favorite", !mediaId.isEmpty() && AuraPrefs.getFavorites(this).contains(mediaId));
        } catch (Exception ignored) {
        }
        return obj;
    }

    private void notifyStateListener() {
        StateListener listener = stateListener;
        if (listener != null) {
            listener.onStateChanged(buildStateJson());
        }
    }

    public static MediaItem buildMediaItem(String id, String uriStr, String title, String artist, String album, @Nullable String artworkUri) {
        MediaMetadata.Builder meta = new MediaMetadata.Builder()
                .setTitle(title)
                .setArtist(artist)
                .setAlbumTitle(album);
        if (artworkUri != null && !artworkUri.isEmpty()) {
            meta.setArtworkUri(Uri.parse(artworkUri));
        }
        return new MediaItem.Builder()
                .setMediaId(id)
                .setUri(Uri.parse(uriStr))
                .setMediaMetadata(meta.build())
                .build();
    }
}
