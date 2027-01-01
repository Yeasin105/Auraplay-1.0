package com.auraplay.music;

import android.content.ComponentName;
import android.content.pm.ActivityInfo;
import android.content.res.Configuration;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.View;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import android.widget.ImageButton;
import android.widget.SeekBar;
import android.widget.TextView;

import androidx.activity.OnBackPressedCallback;
import androidx.annotation.NonNull;
import androidx.annotation.OptIn;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.content.ContextCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import androidx.media3.common.MediaItem;
import androidx.media3.common.MediaMetadata;
import androidx.media3.common.Player;
import androidx.media3.common.util.UnstableApi;
import androidx.media3.session.MediaController;
import androidx.media3.session.SessionToken;
import androidx.media3.ui.AspectRatioFrameLayout;
import androidx.media3.ui.PlayerView;

import com.google.common.util.concurrent.ListenableFuture;

import java.util.Locale;

@OptIn(markerClass = UnstableApi.class)
public class AuraVideoActivity extends AppCompatActivity {
    private PlayerView playerView;
    private FrameLayout videoContainer;
    private View controlsOverlay;
    private TextView tvTitle;
    private TextView tvPos;
    private TextView tvDur;
    private SeekBar seekBar;
    private ImageButton btnPlay;
    private ImageButton btnFullscreen;

    private ListenableFuture<MediaController> controllerFuture;
    private MediaController controller;

    private boolean isFullscreen = false;
    private boolean isDraggingSeek = false;
    private boolean controlsVisible = true;

    private final Handler handler = new Handler(Looper.getMainLooper());

    private final Runnable hideControlsRunnable = () -> {
        if (controller != null && controller.isPlaying()) {
            controlsVisible = false;
            controlsOverlay.setVisibility(View.GONE);
        }
    };

    private final Runnable progressUpdater = new Runnable() {
        @Override
        public void run() {
            updateUiFromPlayer();
            handler.postDelayed(this, 500);
        }
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_aura_video);

        playerView = findViewById(R.id.aura_player_view);
        videoContainer = findViewById(R.id.video_container_16_9);
        controlsOverlay = findViewById(R.id.video_controls_overlay);
        tvTitle = findViewById(R.id.tv_video_title);
        tvPos = findViewById(R.id.tv_video_pos);
        tvDur = findViewById(R.id.tv_video_dur);
        seekBar = findViewById(R.id.video_seekbar);
        btnPlay = findViewById(R.id.btn_video_play);
        btnFullscreen = findViewById(R.id.btn_video_fullscreen);

        playerView.setResizeMode(AspectRatioFrameLayout.RESIZE_MODE_FIT);
        applyVideoContainerLayout(getResources().getConfiguration().orientation);

        View root = findViewById(R.id.video_root);
        root.setOnClickListener(v -> toggleControls());

        findViewById(R.id.btn_video_back).setOnClickListener(v -> handleBackAction());
        btnFullscreen.setOnClickListener(v -> toggleFullscreen());
        btnPlay.setOnClickListener(v -> {
            if (controller == null) return;
            if (controller.isPlaying()) {
                controller.pause();
            } else {
                controller.play();
            }
            scheduleAutoHide();
        });
        findViewById(R.id.btn_video_prev).setOnClickListener(v -> {
            if (controller != null) controller.seekToPrevious();
            scheduleAutoHide();
        });
        findViewById(R.id.btn_video_next).setOnClickListener(v -> {
            if (controller != null) controller.seekToNext();
            scheduleAutoHide();
        });
        findViewById(R.id.btn_video_rew).setOnClickListener(v -> {
            if (controller != null) controller.seekTo(Math.max(0L, controller.getCurrentPosition() - 10_000L));
            scheduleAutoHide();
        });
        findViewById(R.id.btn_video_fwd).setOnClickListener(v -> {
            if (controller != null) {
                long dur = Math.max(0L, controller.getDuration());
                long next = controller.getCurrentPosition() + 10_000L;
                controller.seekTo(dur > 0 ? Math.min(dur, next) : next);
            }
            scheduleAutoHide();
        });

        seekBar.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener() {
            @Override
            public void onProgressChanged(SeekBar sb, int progress, boolean fromUser) {
                if (fromUser && controller != null && controller.getDuration() > 0) {
                    long target = (controller.getDuration() * progress) / 1000L;
                    tvPos.setText(formatMs(target));
                }
            }

            @Override
            public void onStartTrackingTouch(SeekBar sb) {
                isDraggingSeek = true;
                handler.removeCallbacks(hideControlsRunnable);
            }

            @Override
            public void onStopTrackingTouch(SeekBar sb) {
                isDraggingSeek = false;
                if (controller != null && controller.getDuration() > 0) {
                    long target = (controller.getDuration() * sb.getProgress()) / 1000L;
                    controller.seekTo(target);
                }
                scheduleAutoHide();
            }
        });

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                handleBackAction();
            }
        });

        SessionToken token = new SessionToken(this, new ComponentName(this, AuraPlaybackService.class));
        controllerFuture = new MediaController.Builder(this, token).buildAsync();
        controllerFuture.addListener(() -> {
            try {
                controller = controllerFuture.get();
                playerView.setPlayer(controller);
                controller.addListener(new Player.Listener() {
                    @Override
                    public void onIsPlayingChanged(boolean isPlaying) {
                        updateUiFromPlayer();
                        if (isPlaying) scheduleAutoHide();
                    }

                    @Override
                    public void onMediaItemTransition(MediaItem mediaItem, int reason) {
                        updateUiFromPlayer();
                    }
                });
                updateUiFromPlayer();
                scheduleAutoHide();
            } catch (Exception ignored) {
            }
        }, ContextCompat.getMainExecutor(this));

        handler.post(progressUpdater);
    }

    private void applyVideoContainerLayout(int orientation) {
        if (videoContainer == null) return;
        videoContainer.post(() -> {
            ViewGroup.LayoutParams lp = videoContainer.getLayoutParams();
            if (orientation == Configuration.ORIENTATION_LANDSCAPE || isFullscreen) {
                lp.width = ViewGroup.LayoutParams.MATCH_PARENT;
                lp.height = ViewGroup.LayoutParams.MATCH_PARENT;
            } else {
                int screenW = getResources().getDisplayMetrics().widthPixels;
                lp.width = ViewGroup.LayoutParams.MATCH_PARENT;
                lp.height = Math.round(screenW * 9f / 16f);
            }
            videoContainer.setLayoutParams(lp);
        });
    }

    private void toggleFullscreen() {
        isFullscreen = !isFullscreen;
        WindowInsetsControllerCompat insets = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        if (isFullscreen) {
            setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE);
            insets.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            insets.hide(WindowInsetsCompat.Type.systemBars());
            btnFullscreen.setImageResource(R.drawable.ic_aura_fullscreen_exit);
        } else {
            setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
            insets.show(WindowInsetsCompat.Type.systemBars());
            btnFullscreen.setImageResource(R.drawable.ic_aura_fullscreen);
        }
        applyVideoContainerLayout(isFullscreen ? Configuration.ORIENTATION_LANDSCAPE : Configuration.ORIENTATION_PORTRAIT);
        scheduleAutoHide();
    }

    private void handleBackAction() {
        if (isFullscreen) {
            toggleFullscreen();
        } else {
            setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
            finish();
        }
    }

    private void toggleControls() {
        controlsVisible = !controlsVisible;
        controlsOverlay.setVisibility(controlsVisible ? View.VISIBLE : View.GONE);
        if (controlsVisible) {
            scheduleAutoHide();
        } else {
            handler.removeCallbacks(hideControlsRunnable);
        }
    }

    private void scheduleAutoHide() {
        handler.removeCallbacks(hideControlsRunnable);
        if (controller != null && controller.isPlaying()) {
            handler.postDelayed(hideControlsRunnable, 3200);
        }
    }

    private void updateUiFromPlayer() {
        if (controller == null) return;
        MediaMetadata meta = controller.getMediaMetadata();
        if (meta.title != null && meta.title.length() > 0) {
            tvTitle.setText(meta.title);
        }
        btnPlay.setImageResource(controller.isPlaying() ? R.drawable.ic_aura_pause : R.drawable.ic_aura_play);

        long pos = Math.max(0L, controller.getCurrentPosition());
        long dur = Math.max(0L, controller.getDuration());
        tvDur.setText(formatMs(dur));
        if (!isDraggingSeek) {
            tvPos.setText(formatMs(pos));
            if (dur > 0) {
                seekBar.setProgress((int) Math.min(1000L, (pos * 1000L) / dur));
            }
        }
    }

    private String formatMs(long ms) {
        long totalSec = Math.max(0L, ms / 1000L);
        long min = totalSec / 60L;
        long sec = totalSec % 60L;
        return String.format(Locale.US, "%d:%02d", min, sec);
    }

    @Override
    public void onConfigurationChanged(@NonNull Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
        isFullscreen = newConfig.orientation == Configuration.ORIENTATION_LANDSCAPE;
        btnFullscreen.setImageResource(isFullscreen ? R.drawable.ic_aura_fullscreen_exit : R.drawable.ic_aura_fullscreen);
        WindowInsetsControllerCompat insets = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        if (isFullscreen) {
            insets.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            insets.hide(WindowInsetsCompat.Type.systemBars());
        } else {
            insets.show(WindowInsetsCompat.Type.systemBars());
        }
        applyVideoContainerLayout(newConfig.orientation);
    }

    @Override
    protected void onDestroy() {
        handler.removeCallbacksAndMessages(null);
        setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
        playerView.setPlayer(null);
        if (controllerFuture != null) {
            MediaController.releaseFuture(controllerFuture);
            controllerFuture = null;
        }
        controller = null;
        super.onDestroy();
    }
}
