package com.craftburgers.storecockpit;

import android.app.Activity;
import android.app.KeyguardManager;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.view.View;
import android.view.WindowManager;
import android.widget.TextView;

/** 다른 앱이나 홈 화면 위에 뜨는 자동 등록 카드. */
public class AutoOverlayActivity extends Activity {
    static volatile long shownAt = -1; // 마지막으로 뜬 때. AutoPushService가 정말 떴는지 확인한다
    private static final String TITLE = "title", BODY = "body";
    private final Handler timer = new Handler(Looper.getMainLooper());
    private final Runnable timeout = () -> {
        AutoNotify.show(this, text(TITLE, AutoNotify.TITLE), text(BODY, AutoNotify.BODY), false); // 못 보고 지나갔을 수 있으니 소리 없는 알림으로 남긴다
        finish();
    };

    static Intent intent(Context c, String title, String body) {
        return new Intent(c, AutoOverlayActivity.class).putExtra(TITLE, title).putExtra(BODY, body).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
    }

    @Override
    @SuppressWarnings("deprecation")
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true);
            setTurnScreenOn(true);
        } else {
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
        }
        setContentView(R.layout.auto_overlay);
        findViewById(R.id.auto_card).setClipToOutline(true);
        View.OnClickListener close = v -> finish();
        findViewById(R.id.auto_close).setOnClickListener(close);
        findViewById(R.id.auto_outside).setOnClickListener(close);
        findViewById(R.id.auto_open).setOnClickListener(v -> unlockAndOpen());
        bind();
    }

    @Override
    protected void onNewIntent(Intent intent) { // 앞의 카드가 떠 있는 채로 새 소식이 왔다
        super.onNewIntent(intent);
        setIntent(intent);
        bind();
    }

    private String text(String key, String other) {
        String s = getIntent().getStringExtra(key);
        return s == null ? other : s;
    }

    private void bind() {
        shownAt = SystemClock.elapsedRealtime();
        AutoNotify.cancel(this);
        ((TextView) findViewById(R.id.auto_title)).setText(text(TITLE, AutoNotify.TITLE));
        ((TextView) findViewById(R.id.auto_body)).setText(text(BODY, AutoNotify.BODY));
        timer.removeCallbacks(timeout);
        timer.postDelayed(timeout, 60000);
    }

    private void unlockAndOpen() {
        KeyguardManager k = (KeyguardManager) getSystemService(KEYGUARD_SERVICE);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && k != null && k.isKeyguardLocked()) {
            k.requestDismissKeyguard(this, new KeyguardManager.KeyguardDismissCallback() { // 잠금을 푼 뒤에 연다
                @Override
                public void onDismissSucceeded() {
                    open();
                }
            });
        } else {
            open();
        }
    }

    private void open() {
        Intent app = AutoNotify.open(this);
        try {
            startActivity(app);
        } catch (RuntimeException e) {
            try {
                startActivity(app.setPackage(null)); // 앱으로 못 열면 브라우저로
            } catch (RuntimeException none) { /* 열 수 있는 것이 없음 */ }
        }
        finish();
    }

    @Override
    protected void onDestroy() {
        timer.removeCallbacks(timeout);
        super.onDestroy();
    }
}
