package com.auraplay.music;

import android.Manifest;
import android.content.ContentResolver;
import android.content.ContentUris;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.MediaStore;
import android.provider.Settings;

import androidx.core.content.ContextCompat;
import androidx.media3.common.MediaItem;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@CapacitorPlugin(
        name = "AuraNative",
        permissions = {
                @Permission(
                        alias = "audio",
                        strings = { Manifest.permission.READ_MEDIA_AUDIO }
                ),
                @Permission(
                        alias = "video",
                        strings = { Manifest.permission.READ_MEDIA_VIDEO }
                ),
                @Permission(
                        alias = "storage",
                        strings = { Manifest.permission.READ_EXTERNAL_STORAGE }
                ),
                @Permission(
                        alias = "notifications",
                        strings = { Manifest.permission.POST_NOTIFICATIONS }
                )
        }
)
public class AuraNativePlugin extends Plugin {
    private final ExecutorService executor = Executors.newSingleThreadExecutor();

    @Override
    public void load() {
        super.load();
        AuraPlaybackService.setStateListener(state -> {
            if (getActivity() == null) return;
            try {
                JSObject obj = new JSObject(state.toString());
                notifyListeners("playbackState", obj);
            } catch (Exception ignored) {
            }
        });
    }

    private boolean isGranted(String permission) {
        return ContextCompat.checkSelfPermission(getContext(), permission) == PackageManager.PERMISSION_GRANTED;
    }

    private JSObject buildPermissionStatus() {
        JSObject ret = new JSObject();
        int sdk = Build.VERSION.SDK_INT;
        boolean audioGranted;
        boolean videoGranted;
        boolean notifGranted;

        if (sdk >= Build.VERSION_CODES.TIRAMISU) {
            audioGranted = isGranted(Manifest.permission.READ_MEDIA_AUDIO);
            videoGranted = isGranted(Manifest.permission.READ_MEDIA_VIDEO);
            notifGranted = isGranted(Manifest.permission.POST_NOTIFICATIONS);
        } else {
            boolean legacy = isGranted(Manifest.permission.READ_EXTERNAL_STORAGE);
            audioGranted = legacy;
            videoGranted = legacy;
            notifGranted = true;
        }

        ret.put("sdkInt", sdk);
        ret.put("audioGranted", audioGranted);
        ret.put("videoGranted", videoGranted);
        ret.put("notificationsGranted", notifGranted);
        ret.put("allMediaGranted", audioGranted && videoGranted);
        return ret;
    }

    @PluginMethod
    public void checkMediaPermissions(PluginCall call) {
        call.resolve(buildPermissionStatus());
    }

    @PluginMethod
    public void requestMediaPermissions(PluginCall call) {
        List<String> aliases = new ArrayList<>();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (getPermissionState("audio") != PermissionState.GRANTED) aliases.add("audio");
            if (getPermissionState("video") != PermissionState.GRANTED) aliases.add("video");
            if (getPermissionState("notifications") != PermissionState.GRANTED) aliases.add("notifications");
        } else {
            if (getPermissionState("storage") != PermissionState.GRANTED) aliases.add("storage");
        }
        if (aliases.isEmpty()) {
            call.resolve(buildPermissionStatus());
            return;
        }
        requestPermissionForAliases(aliases.toArray(new String[0]), call, "mediaPermissionsCallback");
    }

    @PermissionCallback
    private void mediaPermissionsCallback(PluginCall call) {
        call.resolve(buildPermissionStatus());
    }

    @PluginMethod
    public void requestNotificationPermission(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
                getPermissionState("notifications") != PermissionState.GRANTED) {
            requestPermissionForAlias("notifications", call, "mediaPermissionsCallback");
            return;
        }
        call.resolve(buildPermissionStatus());
    }

    @PluginMethod
    public void isIgnoringBatteryOptimizations(PluginCall call) {
        boolean ignoring = true;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            PowerManager pm = (PowerManager) getContext().getSystemService(Context.POWER_SERVICE);
            ignoring = pm == null || pm.isIgnoringBatteryOptimizations(getContext().getPackageName());
        }
        JSObject ret = new JSObject();
        ret.put("ignoring", ignoring);
        call.resolve(ret);
    }

    @PluginMethod
    public void requestIgnoreBatteryOptimizations(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            Context ctx = getContext();
            try {
                Intent intent = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS);
                intent.setData(Uri.parse("package:" + ctx.getPackageName()));
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(intent);
            } catch (Exception e) {
                try {
                    Intent fallback = new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS);
                    fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    ctx.startActivity(fallback);
                } catch (Exception ignored) {
                }
            }
        }
        JSObject ret = new JSObject();
        ret.put("opened", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void scanDeviceMedia(PluginCall call) {
        JSObject perms = buildPermissionStatus();
        if (!perms.optBoolean("audioGranted", false) && !perms.optBoolean("videoGranted", false)) {
            call.reject("MEDIA_PERMISSION_DENIED");
            return;
        }

        final Context appCtx = getContext().getApplicationContext();
        executor.execute(() -> {
            JSArray results = new JSArray();
            Set<String> favs = AuraPrefs.getFavorites(appCtx);
            ContentResolver cr = appCtx.getContentResolver();

            if (perms.optBoolean("audioGranted", false)) {
                String[] audioCols = {
                        MediaStore.Audio.Media._ID,
                        MediaStore.Audio.Media.TITLE,
                        MediaStore.Audio.Media.ARTIST,
                        MediaStore.Audio.Media.ALBUM,
                        MediaStore.Audio.Media.ALBUM_ID,
                        MediaStore.Audio.Media.DURATION,
                        MediaStore.Audio.Media.SIZE,
                        MediaStore.Audio.Media.MIME_TYPE,
                        MediaStore.Audio.Media.DATE_ADDED
                };
                String selection = MediaStore.Audio.Media.DURATION + " > 3000";
                try (Cursor cursor = cr.query(
                        MediaStore.Audio.Media.EXTERNAL_CONTENT_URI,
                        audioCols,
                        selection,
                        null,
                        MediaStore.Audio.Media.DATE_ADDED + " DESC"
                )) {
                    if (cursor != null) {
                        int idCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media._ID);
                        int titleCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.TITLE);
                        int artistCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.ARTIST);
                        int albumCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.ALBUM);
                        int albumIdCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.ALBUM_ID);
                        int durCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.DURATION);
                        int sizeCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.SIZE);
                        int mimeCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.MIME_TYPE);
                        int dateCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.DATE_ADDED);

                        while (cursor.moveToNext()) {
                            long id = cursor.getLong(idCol);
                            long albumId = cursor.getLong(albumIdCol);
                            String mediaId = "dev-audio-" + id;
                            Uri contentUri = ContentUris.withAppendedId(MediaStore.Audio.Media.EXTERNAL_CONTENT_URI, id);
                            Uri artUri = ContentUris.withAppendedId(Uri.parse("content://media/external/audio/albumart"), albumId);

                            String artist = cursor.getString(artistCol);
                            if (artist == null || artist.trim().isEmpty() || "<unknown>".equalsIgnoreCase(artist)) {
                                artist = "অজানা শিল্পী";
                            }
                            String album = cursor.getString(albumCol);
                            if (album == null || album.trim().isEmpty()) {
                                album = "ফোনের অডিও";
                            }

                            JSObject item = new JSObject();
                            item.put("id", mediaId);
                            item.put("uri", contentUri.toString());
                            item.put("artworkUri", artUri.toString());
                            item.put("title", cursor.getString(titleCol));
                            item.put("artist", artist);
                            item.put("album", album);
                            item.put("duration", cursor.getLong(durCol) / 1000.0);
                            item.put("sizeBytes", cursor.getLong(sizeCol));
                            item.put("mimeType", cursor.getString(mimeCol));
                            item.put("addedAt", cursor.getLong(dateCol) * 1000L);
                            item.put("mediaKind", "audio");
                            item.put("favorite", favs.contains(mediaId));
                            results.put(item);
                        }
                    }
                } catch (Exception ignored) {
                }
            }

            if (perms.optBoolean("videoGranted", false)) {
                String[] videoCols = {
                        MediaStore.Video.Media._ID,
                        MediaStore.Video.Media.TITLE,
                        MediaStore.Video.Media.DURATION,
                        MediaStore.Video.Media.SIZE,
                        MediaStore.Video.Media.MIME_TYPE,
                        MediaStore.Video.Media.DATE_ADDED
                };
                try (Cursor cursor = cr.query(
                        MediaStore.Video.Media.EXTERNAL_CONTENT_URI,
                        videoCols,
                        null,
                        null,
                        MediaStore.Video.Media.DATE_ADDED + " DESC"
                )) {
                    if (cursor != null) {
                        int idCol = cursor.getColumnIndexOrThrow(MediaStore.Video.Media._ID);
                        int titleCol = cursor.getColumnIndexOrThrow(MediaStore.Video.Media.TITLE);
                        int durCol = cursor.getColumnIndexOrThrow(MediaStore.Video.Media.DURATION);
                        int sizeCol = cursor.getColumnIndexOrThrow(MediaStore.Video.Media.SIZE);
                        int mimeCol = cursor.getColumnIndexOrThrow(MediaStore.Video.Media.MIME_TYPE);
                        int dateCol = cursor.getColumnIndexOrThrow(MediaStore.Video.Media.DATE_ADDED);

                        while (cursor.moveToNext()) {
                            long id = cursor.getLong(idCol);
                            String mediaId = "dev-video-" + id;
                            Uri contentUri = ContentUris.withAppendedId(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, id);

                            JSObject item = new JSObject();
                            item.put("id", mediaId);
                            item.put("uri", contentUri.toString());
                            item.put("title", cursor.getString(titleCol));
                            item.put("artist", "ফোনের ভিডিও");
                            item.put("album", "ভিডিও গ্যালারি");
                            item.put("duration", cursor.getLong(durCol) / 1000.0);
                            item.put("sizeBytes", cursor.getLong(sizeCol));
                            item.put("mimeType", cursor.getString(mimeCol));
                            item.put("addedAt", cursor.getLong(dateCol) * 1000L);
                            item.put("mediaKind", "video");
                            item.put("favorite", favs.contains(mediaId));
                            results.put(item);
                        }
                    }
                } catch (Exception ignored) {
                }
            }

            JSObject ret = new JSObject();
            ret.put("items", results);
            call.resolve(ret);
        });
    }

    @PluginMethod
    public void getNotificationConfig(PluginCall call) {
        try {
            JSONObject obj = AuraPrefs.load(getContext()).toJson();
            call.resolve(new JSObject(obj.toString()));
        } catch (Exception e) {
            call.resolve(new JSObject());
        }
    }

    @PluginMethod
    public void updateNotificationConfig(PluginCall call) {
        AuraPrefs.saveFromJson(getContext(), call.getData());
        AuraPlaybackService svc = AuraPlaybackService.getInstance();
        if (svc != null) {
            svc.refreshNotification();
        } else {
            try {
                Intent refreshIntent = new Intent(getContext(), AuraPlaybackService.class);
                refreshIntent.setAction(AuraPlaybackService.ACTION_REFRESH_NOTIFICATION);
                getContext().startService(refreshIntent);
            } catch (Exception ignored) {
            }
        }
        call.resolve();
    }

    private void ensureServiceStarted() {
        Intent svcIntent = new Intent(getContext(), AuraPlaybackService.class);
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                ContextCompat.startForegroundService(getContext(), svcIntent);
            } else {
                getContext().startService(svcIntent);
            }
        } catch (Exception e) {
            try {
                getContext().startService(svcIntent);
            } catch (Exception ignored) {
            }
        }
    }

    @PluginMethod
    public void playQueue(PluginCall call) {
        JSONArray queue = call.getArray("items");
        int startIndex = call.getInt("startIndex", 0);
        boolean autoPlay = Boolean.TRUE.equals(call.getBoolean("autoPlay", true));
        boolean openVideo = Boolean.TRUE.equals(call.getBoolean("openVideo", false));

        if (queue == null || queue.length() == 0) {
            call.reject("EMPTY_QUEUE");
            return;
        }

        List<MediaItem> mediaItems = new ArrayList<>();
        for (int i = 0; i < queue.length(); i++) {
            JSONObject o = queue.optJSONObject(i);
            if (o == null) continue;
            String id = o.optString("id", "item-" + i);
            String uri = o.optString("uri", "");
            if (uri.isEmpty()) continue;
            mediaItems.add(AuraPlaybackService.buildMediaItem(
                    id,
                    uri,
                    o.optString("title", "Aura Play"),
                    o.optString("artist", "ওরা প্লে"),
                    o.optString("album", "ওরা প্লে"),
                    o.optString("artworkUri", null)
            ));
        }

        if (mediaItems.isEmpty()) {
            call.reject("NO_VALID_URIS");
            return;
        }

        AuraPlaybackService existing = AuraPlaybackService.getInstance();
        if (existing == null) {
            AuraPlaybackService.setPendingQueue(mediaItems, startIndex, autoPlay);
        }
        ensureServiceStarted();

        getActivity().runOnUiThread(() -> {
            AuraPlaybackService svc = AuraPlaybackService.getInstance();
            if (svc != null && existing != null) {
                svc.setQueueAndPlay(mediaItems, startIndex, autoPlay);
            }
            if (openVideo) {
                Intent vi = new Intent(getContext(), AuraVideoActivity.class);
                getActivity().startActivity(vi);
            }
            call.resolve();
        });
    }

    @PluginMethod
    public void openVideoPlayer(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            Intent vi = new Intent(getContext(), AuraVideoActivity.class);
            getActivity().startActivity(vi);
            call.resolve();
        });
    }

    @PluginMethod
    public void togglePlayPause(PluginCall call) {
        AuraPlaybackService svc = AuraPlaybackService.getInstance();
        if (svc != null) svc.handleActionString(AuraPlaybackService.ACTION_PLAY_PAUSE);
        call.resolve();
    }

    @PluginMethod
    public void nextTrack(PluginCall call) {
        AuraPlaybackService svc = AuraPlaybackService.getInstance();
        if (svc != null) svc.handleActionString(AuraPlaybackService.ACTION_NEXT);
        call.resolve();
    }

    @PluginMethod
    public void prevTrack(PluginCall call) {
        AuraPlaybackService svc = AuraPlaybackService.getInstance();
        if (svc != null) svc.handleActionString(AuraPlaybackService.ACTION_PREV);
        call.resolve();
    }

    @PluginMethod
    public void seekTo(PluginCall call) {
        double sec = call.getDouble("seconds", 0.0);
        AuraPlaybackService svc = AuraPlaybackService.getInstance();
        if (svc != null) svc.seekToMs((long) (sec * 1000.0));
        call.resolve();
    }

    @PluginMethod
    public void seekRelative(PluginCall call) {
        double delta = call.getDouble("deltaSeconds", 0.0);
        AuraPlaybackService svc = AuraPlaybackService.getInstance();
        if (svc != null) {
            svc.handleActionString(delta < 0 ? AuraPlaybackService.ACTION_REWIND_10 : AuraPlaybackService.ACTION_FORWARD_10);
        }
        call.resolve();
    }

    @PluginMethod
    public void setShuffle(PluginCall call) {
        boolean enabled = Boolean.TRUE.equals(call.getBoolean("enabled", false));
        AuraPlaybackService svc = AuraPlaybackService.getInstance();
        if (svc != null) svc.setShuffle(enabled);
        call.resolve();
    }

    @PluginMethod
    public void setRepeat(PluginCall call) {
        String mode = call.getString("mode", "all");
        AuraPlaybackService svc = AuraPlaybackService.getInstance();
        if (svc != null) svc.setRepeatModeString(mode);
        call.resolve();
    }

    @PluginMethod
    public void setPlaybackSpeed(PluginCall call) {
        float speed = call.getFloat("speed", 1.0f);
        AuraPlaybackService svc = AuraPlaybackService.getInstance();
        if (svc != null) svc.setSpeed(speed);
        call.resolve();
    }

    @PluginMethod
    public void setVolume(PluginCall call) {
        float vol = call.getFloat("volume", 1.0f);
        AuraPlaybackService svc = AuraPlaybackService.getInstance();
        if (svc != null) svc.setVolumeLevel(vol);
        call.resolve();
    }

    @PluginMethod
    public void setFavorite(PluginCall call) {
        String mediaId = call.getString("mediaId", "");
        boolean fav = Boolean.TRUE.equals(call.getBoolean("favorite", false));
        if (!mediaId.isEmpty()) {
            AuraPrefs.setFavorite(getContext(), mediaId, fav);
            AuraPlaybackService svc = AuraPlaybackService.getInstance();
            if (svc != null) svc.refreshNotification();
        }
        call.resolve();
    }

    @PluginMethod
    public void stopPlayback(PluginCall call) {
        AuraPlaybackService svc = AuraPlaybackService.getInstance();
        if (svc != null) svc.handleActionString(AuraPlaybackService.ACTION_CLOSE);
        call.resolve();
    }

    @PluginMethod
    public void getPlaybackState(PluginCall call) {
        AuraPlaybackService svc = AuraPlaybackService.getInstance();
        if (svc != null) {
            try {
                call.resolve(new JSObject(svc.buildStateJson().toString()));
                return;
            } catch (Exception ignored) {
            }
        }
        JSObject empty = new JSObject();
        empty.put("hasMedia", false);
        empty.put("isPlaying", false);
        call.resolve(empty);
    }

    @Override
    protected void handleOnDestroy() {
        executor.shutdownNow();
        AuraPlaybackService.setStateListener(null);
        super.handleOnDestroy();
    }
}
