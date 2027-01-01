package com.auraplay.music;

import android.content.Context;
import android.content.SharedPreferences;
import android.graphics.Color;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.HashSet;
import java.util.Set;

public final class AuraPrefs {
    private static final String PREF_NAME = "aura_play_notif_prefs";
    private static final String FAV_KEY = "favorite_media_ids";

    public String layoutStyle = "standard"; // "standard" or "custom"
    public String accentHex = "#38BDF8";
    public boolean showShuffle = true;
    public boolean showRepeat = true;
    public boolean showFavorite = true;
    public boolean showRewind10 = false;
    public boolean showForward10 = false;
    public boolean showClose = true;
    public boolean showAlbumArt = true;
    public boolean showArtist = true;
    public boolean keepWhenPaused = true;

    public static AuraPrefs load(Context context) {
        SharedPreferences sp = context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE);
        AuraPrefs p = new AuraPrefs();
        p.layoutStyle = sp.getString("layoutStyle", "standard");
        p.accentHex = sp.getString("accentHex", "#38BDF8");
        p.showShuffle = sp.getBoolean("showShuffle", true);
        p.showRepeat = sp.getBoolean("showRepeat", true);
        p.showFavorite = sp.getBoolean("showFavorite", true);
        p.showRewind10 = sp.getBoolean("showRewind10", false);
        p.showForward10 = sp.getBoolean("showForward10", false);
        p.showClose = sp.getBoolean("showClose", true);
        p.showAlbumArt = sp.getBoolean("showAlbumArt", true);
        p.showArtist = sp.getBoolean("showArtist", true);
        p.keepWhenPaused = sp.getBoolean("keepWhenPaused", true);
        return p;
    }

    public static void saveFromJson(Context context, JSONObject obj) {
        if (obj == null) return;
        SharedPreferences.Editor ed = context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE).edit();
        if (obj.has("layoutStyle")) ed.putString("layoutStyle", obj.optString("layoutStyle", "standard"));
        if (obj.has("accentHex")) ed.putString("accentHex", obj.optString("accentHex", "#38BDF8"));
        if (obj.has("showShuffle")) ed.putBoolean("showShuffle", obj.optBoolean("showShuffle", true));
        if (obj.has("showRepeat")) ed.putBoolean("showRepeat", obj.optBoolean("showRepeat", true));
        if (obj.has("showFavorite")) ed.putBoolean("showFavorite", obj.optBoolean("showFavorite", true));
        if (obj.has("showRewind10")) ed.putBoolean("showRewind10", obj.optBoolean("showRewind10", false));
        if (obj.has("showForward10")) ed.putBoolean("showForward10", obj.optBoolean("showForward10", false));
        if (obj.has("showClose")) ed.putBoolean("showClose", obj.optBoolean("showClose", true));
        if (obj.has("showAlbumArt")) ed.putBoolean("showAlbumArt", obj.optBoolean("showAlbumArt", true));
        if (obj.has("showArtist")) ed.putBoolean("showArtist", obj.optBoolean("showArtist", true));
        if (obj.has("keepWhenPaused")) ed.putBoolean("keepWhenPaused", obj.optBoolean("keepWhenPaused", true));
        ed.apply();
    }

    public JSONObject toJson() {
        JSONObject obj = new JSONObject();
        try {
            obj.put("layoutStyle", layoutStyle);
            obj.put("accentHex", accentHex);
            obj.put("showShuffle", showShuffle);
            obj.put("showRepeat", showRepeat);
            obj.put("showFavorite", showFavorite);
            obj.put("showRewind10", showRewind10);
            obj.put("showForward10", showForward10);
            obj.put("showClose", showClose);
            obj.put("showAlbumArt", showAlbumArt);
            obj.put("showArtist", showArtist);
            obj.put("keepWhenPaused", keepWhenPaused);
        } catch (Exception ignored) {
        }
        return obj;
    }

    public int parseAccentColor() {
        try {
            return Color.parseColor(accentHex);
        } catch (Exception e) {
            return Color.parseColor("#38BDF8");
        }
    }

    public static Set<String> getFavorites(Context context) {
        SharedPreferences sp = context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE);
        Set<String> set = new HashSet<>();
        try {
            String raw = sp.getString(FAV_KEY, "[]");
            JSONArray arr = new JSONArray(raw);
            for (int i = 0; i < arr.length(); i++) {
                set.add(arr.getString(i));
            }
        } catch (Exception ignored) {
        }
        return set;
    }

    public static boolean toggleFavorite(Context context, String mediaId) {
        Set<String> favs = getFavorites(context);
        boolean nowFav;
        if (favs.contains(mediaId)) {
            favs.remove(mediaId);
            nowFav = false;
        } else {
            favs.add(mediaId);
            nowFav = true;
        }
        saveFavorites(context, favs);
        return nowFav;
    }

    public static void setFavorite(Context context, String mediaId, boolean fav) {
        Set<String> favs = getFavorites(context);
        if (fav) {
            favs.add(mediaId);
        } else {
            favs.remove(mediaId);
        }
        saveFavorites(context, favs);
    }

    private static void saveFavorites(Context context, Set<String> favs) {
        JSONArray arr = new JSONArray();
        for (String id : favs) {
            arr.put(id);
        }
        context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
                .edit()
                .putString(FAV_KEY, arr.toString())
                .apply();
    }
}
