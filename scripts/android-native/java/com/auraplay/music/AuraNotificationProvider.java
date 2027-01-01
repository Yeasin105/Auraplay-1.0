package com.auraplay.music;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.widget.RemoteViews;

import androidx.annotation.NonNull;
import androidx.annotation.OptIn;
import androidx.core.app.NotificationCompat;
import androidx.media3.common.MediaMetadata;
import androidx.media3.common.Player;
import androidx.media3.common.util.UnstableApi;
import androidx.media3.session.CommandButton;
import androidx.media3.session.MediaNotification;
import androidx.media3.session.MediaSession;
import androidx.media3.session.MediaStyleNotificationHelper;

import com.google.common.collect.ImmutableList;

import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;

@OptIn(markerClass = UnstableApi.class)
public class AuraNotificationProvider implements MediaNotification.Provider {
    public static final String CHANNEL_ID = "aura_play_playback";
    public static final int NOTIFICATION_ID = 1001;

    private final Context context;
    private String cachedArtUri = null;
    private Bitmap cachedArtBitmap = null;
    private Bitmap fallbackBitmap = null;

    public AuraNotificationProvider(Context context) {
        this.context = context.getApplicationContext();
        ensureChannel();
    }

    private void ensureChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;
            NotificationChannel existing = nm.getNotificationChannel(CHANNEL_ID);
            if (existing == null) {
                NotificationChannel ch = new NotificationChannel(
                        CHANNEL_ID,
                        "Aura Play Media Controls",
                        NotificationManager.IMPORTANCE_LOW
                );
                ch.setDescription("Lock screen & notification media playback controls");
                ch.setShowBadge(false);
                ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
                nm.createNotificationChannel(ch);
            }
        }
    }

    private PendingIntent serviceActionIntent(String action, int requestCode) {
        Intent intent = new Intent(context, AuraPlaybackService.class);
        intent.setAction(action);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            flags |= PendingIntent.FLAG_IMMUTABLE;
        }
        return PendingIntent.getService(context, requestCode, intent, flags);
    }

    private PendingIntent openAppIntent() {
        Intent intent = new Intent(context, MainActivity.class);
        intent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            flags |= PendingIntent.FLAG_IMMUTABLE;
        }
        return PendingIntent.getActivity(context, 900, intent, flags);
    }

    private Bitmap getFallbackBitmap() {
        if (fallbackBitmap == null || fallbackBitmap.isRecycled()) {
            try {
                fallbackBitmap = BitmapFactory.decodeResource(context.getResources(), R.mipmap.ic_launcher);
            } catch (Exception ignored) {
            }
        }
        return fallbackBitmap;
    }

    private Bitmap loadArtworkBitmap(Uri uri) {
        if (uri == null) return getFallbackBitmap();
        String key = uri.toString();
        if (key.equals(cachedArtUri) && cachedArtBitmap != null && !cachedArtBitmap.isRecycled()) {
            return cachedArtBitmap;
        }
        try (InputStream is = context.getContentResolver().openInputStream(uri)) {
            if (is != null) {
                BitmapFactory.Options opts = new BitmapFactory.Options();
                opts.inSampleSize = 2;
                Bitmap raw = BitmapFactory.decodeStream(is, null, opts);
                if (raw != null) {
                    int max = 256;
                    if (raw.getWidth() > max || raw.getHeight() > max) {
                        float scale = Math.min((float) max / raw.getWidth(), (float) max / raw.getHeight());
                        Bitmap scaled = Bitmap.createScaledBitmap(
                                raw,
                                Math.max(1, Math.round(raw.getWidth() * scale)),
                                Math.max(1, Math.round(raw.getHeight() * scale)),
                                true
                        );
                        if (scaled != raw) raw.recycle();
                        raw = scaled;
                    }
                    cachedArtUri = key;
                    cachedArtBitmap = raw;
                    return raw;
                }
            }
        } catch (Exception ignored) {
        }
        return getFallbackBitmap();
    }

    @NonNull
    @Override
    public MediaNotification createNotification(
            @NonNull MediaSession mediaSession,
            @NonNull ImmutableList<CommandButton> customLayout,
            @NonNull MediaNotification.ActionFactory actionFactory,
            @NonNull MediaNotification.Provider.Callback onNotificationChangedCallback
    ) {
        ensureChannel();
        AuraPrefs prefs = AuraPrefs.load(context);
        Player player = mediaSession.getPlayer();
        MediaMetadata meta = player.getMediaMetadata();

        String title = meta.title != null && meta.title.length() > 0 ? meta.title.toString() : "ওরা প্লে (Aura Play)";
        String artist = meta.artist != null && meta.artist.length() > 0 ? meta.artist.toString() : "অফলাইন মিডিয়া";
        String mediaId = player.getCurrentMediaItem() != null ? player.getCurrentMediaItem().mediaId : "";
        boolean isPlaying = player.isPlaying() || player.getPlayWhenReady();
        boolean isFav = !mediaId.isEmpty() && AuraPrefs.getFavorites(context).contains(mediaId);
        boolean shuffleOn = player.getShuffleModeEnabled();
        int repeatMode = player.getRepeatMode();
        int accentColor = prefs.parseAccentColor();
        Bitmap art = prefs.showAlbumArt ? loadArtworkBitmap(meta.artworkUri) : null;

        long dur = Math.max(0L, player.getDuration());
        long pos = Math.max(0L, player.getCurrentPosition());
        int progress = dur > 0 ? (int) Math.min(1000L, (pos * 1000L) / dur) : 0;

        NotificationCompat.Builder builder = new NotificationCompat.Builder(context, CHANNEL_ID)
                .setSmallIcon(R.drawable.ic_aura_notif)
                .setContentTitle(title)
                .setContentText(prefs.showArtist ? artist : null)
                .setContentIntent(openAppIntent())
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setPriority(NotificationCompat.PRIORITY_LOW)
                .setCategory(NotificationCompat.CATEGORY_TRANSPORT)
                .setOnlyAlertOnce(true)
                .setShowWhen(false)
                .setColor(accentColor)
                .setOngoing(isPlaying || prefs.keepWhenPaused)
                .setDeleteIntent(serviceActionIntent(AuraPlaybackService.ACTION_CLOSE, 999));

        if ("custom".equals(prefs.layoutStyle)) {
            buildCustomRemoteViews(builder, prefs, title, artist, art, isPlaying, isFav, shuffleOn, repeatMode, accentColor, progress);
        } else {
            buildStandardMediaStyle(builder, mediaSession, prefs, art, isPlaying, isFav, shuffleOn, repeatMode);
        }

        return new MediaNotification(NOTIFICATION_ID, builder.build());
    }

    private void buildStandardMediaStyle(
            NotificationCompat.Builder builder,
            MediaSession mediaSession,
            AuraPrefs prefs,
            Bitmap art,
            boolean isPlaying,
            boolean isFav,
            boolean shuffleOn,
            int repeatMode
    ) {
        if (prefs.showAlbumArt && art != null) {
            builder.setLargeIcon(art);
        }

        List<Integer> compactIdx = new ArrayList<>();
        int idx = 0;

        if (prefs.showShuffle) {
            builder.addAction(
                    R.drawable.ic_aura_shuffle,
                    shuffleOn ? "Shuffle On" : "Shuffle",
                    serviceActionIntent(AuraPlaybackService.ACTION_SHUFFLE, 101)
            );
            idx++;
        }

        if (prefs.showRewind10) {
            builder.addAction(
                    R.drawable.ic_aura_rew_10,
                    "-10s",
                    serviceActionIntent(AuraPlaybackService.ACTION_REWIND_10, 102)
            );
            idx++;
        }

        builder.addAction(
                R.drawable.ic_aura_prev,
                "Previous",
                serviceActionIntent(AuraPlaybackService.ACTION_PREV, 103)
        );
        compactIdx.add(idx++);

        builder.addAction(
                isPlaying ? R.drawable.ic_aura_pause : R.drawable.ic_aura_play,
                isPlaying ? "Pause" : "Play",
                serviceActionIntent(AuraPlaybackService.ACTION_PLAY_PAUSE, 104)
        );
        compactIdx.add(idx++);

        builder.addAction(
                R.drawable.ic_aura_next,
                "Next",
                serviceActionIntent(AuraPlaybackService.ACTION_NEXT, 105)
        );
        compactIdx.add(idx++);

        if (prefs.showForward10) {
            builder.addAction(
                    R.drawable.ic_aura_fwd_10,
                    "+10s",
                    serviceActionIntent(AuraPlaybackService.ACTION_FORWARD_10, 106)
            );
            idx++;
        }

        if (prefs.showRepeat) {
            int repIcon = repeatMode == Player.REPEAT_MODE_ONE
                    ? R.drawable.ic_aura_repeat_one
                    : R.drawable.ic_aura_repeat;
            builder.addAction(
                    repIcon,
                    "Repeat",
                    serviceActionIntent(AuraPlaybackService.ACTION_REPEAT, 107)
            );
            idx++;
        }

        if (prefs.showFavorite) {
            builder.addAction(
                    isFav ? R.drawable.ic_aura_heart_filled : R.drawable.ic_aura_heart,
                    "Favorite",
                    serviceActionIntent(AuraPlaybackService.ACTION_FAVORITE, 108)
            );
            idx++;
        }

        if (prefs.showClose) {
            builder.addAction(
                    R.drawable.ic_aura_close,
                    "Close",
                    serviceActionIntent(AuraPlaybackService.ACTION_CLOSE, 109)
            );
            idx++;
        }

        int[] compact = new int[compactIdx.size()];
        for (int i = 0; i < compactIdx.size(); i++) {
            compact[i] = compactIdx.get(i);
        }

        MediaStyleNotificationHelper.MediaStyle style =
                new MediaStyleNotificationHelper.MediaStyle(mediaSession);
        style.setShowActionsInCompactView(compact);
        builder.setStyle(style);
    }

    private void buildCustomRemoteViews(
            NotificationCompat.Builder builder,
            AuraPrefs prefs,
            String title,
            String artist,
            Bitmap art,
            boolean isPlaying,
            boolean isFav,
            boolean shuffleOn,
            int repeatMode,
            int accentColor,
            int progress
    ) {
        String pkg = context.getPackageName();
        int white = Color.WHITE;
        int dim = Color.parseColor("#94A3B8");

        RemoteViews compact = new RemoteViews(pkg, R.layout.notification_aura_compact);
        compact.setTextViewText(R.id.notif_title, title);
        compact.setTextViewText(R.id.notif_artist, artist);
        compact.setViewVisibility(R.id.notif_artist, prefs.showArtist ? View.VISIBLE : View.GONE);
        compact.setViewVisibility(R.id.notif_art, prefs.showAlbumArt ? View.VISIBLE : View.GONE);
        if (prefs.showAlbumArt && art != null) {
            compact.setImageViewBitmap(R.id.notif_art, art);
        }
        compact.setImageViewResource(R.id.notif_btn_play, isPlaying ? R.drawable.ic_aura_pause : R.drawable.ic_aura_play);
        compact.setInt(R.id.notif_btn_play, "setColorFilter", accentColor);
        compact.setViewVisibility(R.id.notif_btn_close, prefs.showClose ? View.VISIBLE : View.GONE);
        compact.setOnClickPendingIntent(R.id.notif_btn_prev, serviceActionIntent(AuraPlaybackService.ACTION_PREV, 201));
        compact.setOnClickPendingIntent(R.id.notif_btn_play, serviceActionIntent(AuraPlaybackService.ACTION_PLAY_PAUSE, 202));
        compact.setOnClickPendingIntent(R.id.notif_btn_next, serviceActionIntent(AuraPlaybackService.ACTION_NEXT, 203));
        compact.setOnClickPendingIntent(R.id.notif_btn_close, serviceActionIntent(AuraPlaybackService.ACTION_CLOSE, 204));

        RemoteViews expanded = new RemoteViews(pkg, R.layout.notification_aura_expanded);
        expanded.setTextViewText(R.id.notif_title_exp, title);
        expanded.setTextViewText(R.id.notif_artist_exp, artist);
        expanded.setTextColor(R.id.notif_badge_exp, accentColor);
        expanded.setViewVisibility(R.id.notif_artist_exp, prefs.showArtist ? View.VISIBLE : View.GONE);
        expanded.setViewVisibility(R.id.notif_art_exp, prefs.showAlbumArt ? View.VISIBLE : View.GONE);
        if (prefs.showAlbumArt && art != null) {
            expanded.setImageViewBitmap(R.id.notif_art_exp, art);
        }
        expanded.setProgressBar(R.id.notif_progress_exp, 1000, progress, false);

        expanded.setImageViewResource(R.id.notif_btn_play_exp, isPlaying ? R.drawable.ic_aura_pause : R.drawable.ic_aura_play);
        expanded.setInt(R.id.notif_btn_play_exp, "setColorFilter", accentColor);

        expanded.setViewVisibility(R.id.notif_btn_shuffle_exp, prefs.showShuffle ? View.VISIBLE : View.GONE);
        expanded.setInt(R.id.notif_btn_shuffle_exp, "setColorFilter", shuffleOn ? accentColor : dim);

        expanded.setViewVisibility(R.id.notif_btn_rew_exp, prefs.showRewind10 ? View.VISIBLE : View.GONE);
        expanded.setInt(R.id.notif_btn_rew_exp, "setColorFilter", white);

        expanded.setViewVisibility(R.id.notif_btn_fwd_exp, prefs.showForward10 ? View.VISIBLE : View.GONE);
        expanded.setInt(R.id.notif_btn_fwd_exp, "setColorFilter", white);

        expanded.setViewVisibility(R.id.notif_btn_repeat_exp, prefs.showRepeat ? View.VISIBLE : View.GONE);
        expanded.setImageViewResource(
                R.id.notif_btn_repeat_exp,
                repeatMode == Player.REPEAT_MODE_ONE ? R.drawable.ic_aura_repeat_one : R.drawable.ic_aura_repeat
        );
        expanded.setInt(
                R.id.notif_btn_repeat_exp,
                "setColorFilter",
                repeatMode != Player.REPEAT_MODE_OFF ? accentColor : dim
        );

        expanded.setViewVisibility(R.id.notif_btn_fav_exp, prefs.showFavorite ? View.VISIBLE : View.GONE);
        expanded.setImageViewResource(
                R.id.notif_btn_fav_exp,
                isFav ? R.drawable.ic_aura_heart_filled : R.drawable.ic_aura_heart
        );
        expanded.setInt(R.id.notif_btn_fav_exp, "setColorFilter", isFav ? accentColor : white);

        expanded.setViewVisibility(R.id.notif_btn_close_exp, prefs.showClose ? View.VISIBLE : View.GONE);

        expanded.setOnClickPendingIntent(R.id.notif_btn_shuffle_exp, serviceActionIntent(AuraPlaybackService.ACTION_SHUFFLE, 301));
        expanded.setOnClickPendingIntent(R.id.notif_btn_rew_exp, serviceActionIntent(AuraPlaybackService.ACTION_REWIND_10, 302));
        expanded.setOnClickPendingIntent(R.id.notif_btn_prev_exp, serviceActionIntent(AuraPlaybackService.ACTION_PREV, 303));
        expanded.setOnClickPendingIntent(R.id.notif_btn_play_exp, serviceActionIntent(AuraPlaybackService.ACTION_PLAY_PAUSE, 304));
        expanded.setOnClickPendingIntent(R.id.notif_btn_next_exp, serviceActionIntent(AuraPlaybackService.ACTION_NEXT, 305));
        expanded.setOnClickPendingIntent(R.id.notif_btn_fwd_exp, serviceActionIntent(AuraPlaybackService.ACTION_FORWARD_10, 306));
        expanded.setOnClickPendingIntent(R.id.notif_btn_repeat_exp, serviceActionIntent(AuraPlaybackService.ACTION_REPEAT, 307));
        expanded.setOnClickPendingIntent(R.id.notif_btn_fav_exp, serviceActionIntent(AuraPlaybackService.ACTION_FAVORITE, 308));
        expanded.setOnClickPendingIntent(R.id.notif_btn_close_exp, serviceActionIntent(AuraPlaybackService.ACTION_CLOSE, 309));

        builder.setCustomContentView(compact);
        builder.setCustomBigContentView(expanded);
        builder.setColorized(true);
        builder.setStyle(new androidx.media.app.NotificationCompat.DecoratedMediaCustomViewStyle());
    }

    @Override
    public boolean handleCustomCommand(@NonNull MediaSession session, @NonNull String action, @NonNull Bundle extras) {
        return false;
    }
}
