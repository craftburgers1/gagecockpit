package com.craftburgers.storecockpit;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.view.View;
import android.widget.Toast;

import com.google.firebase.messaging.FirebaseMessaging;

/** 웹의 [홈 화면 팝업 카드 켜기 · 끄기]가 여는 곳. 권한이 없으면 까닭을 설명하고 묻는다. 등록까지 끝나야 켜진다. */
public class AutoBridgeActivity extends Activity {
    private static final String NOTIFY = "android.permission.POST_NOTIFICATIONS";
    private String uid, code;
    private boolean guiding, working;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        Uri u = getIntent().getData();
        if (u == null || !"gagecockpit".equals(u.getScheme()) || !"overlay".equals(u.getHost())) {
            finish();
            return;
        }
        uid = u.getQueryParameter("uid");
        code = u.getQueryParameter("code");
        if ("1".equals(u.getQueryParameter("off"))) {
            turnOff();
        } else if (!AutoConfig.isUid(uid) || !AutoConfig.isCode(code)) {
            finish();
        } else if (Settings.canDrawOverlays(this)) {
            turnOn();
        } else {
            guide();
        }
    }

    private void turnOff() {
        String was = AutoConfig.isOn(this) ? AutoConfig.uid(this) : uid;
        AutoConfig.turnOff(this); // 인터넷이 없어도 이 기기에서는 바로 꺼진다
        AutoNotify.cancel(this);
        FirebaseMessaging.getInstance().setAutoInitEnabled(false);
        if (AutoConfig.isUid(was)) AutoNet.unregister(was, null);
        say("홈 화면 팝업 카드를 껐어요");
        finish();
    }

    private void guide() {
        setContentView(R.layout.auto_guide);
        guiding = true;
        findViewById(R.id.auto_allow).setOnClickListener(v -> {
            try {
                startActivity(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + getPackageName())));
            } catch (RuntimeException e) { // 이 권한이 없는 휴대폰도 있다
                turnOn();
            }
        });
        findViewById(R.id.auto_plain).setOnClickListener(v -> turnOn());
        findViewById(R.id.auto_later).setOnClickListener(v -> finish()); // 꺼진 채로 둔다
    }

    @Override
    protected void onResume() { // 설정에서 허용하고 돌아왔다
        super.onResume();
        if (guiding && Settings.canDrawOverlays(this)) turnOn();
    }

    private void turnOn() {
        if (working) return;
        working = true;
        guiding = false;
        // 카드를 띄울 수 없을 때 대신 보내는 알림에도 권한이 필요하다(안드로이드 13부터)
        if (Build.VERSION.SDK_INT >= 33 && !canNotify()) requestPermissions(new String[] {NOTIFY}, 1);
        else register();
    }

    private boolean canNotify() {
        return Build.VERSION.SDK_INT < 33 || checkSelfPermission(NOTIFY) == PackageManager.PERMISSION_GRANTED;
    }

    @Override
    public void onRequestPermissionsResult(int request, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(request, permissions, results);
        register();
    }

    private void register() {
        boolean card = Settings.canDrawOverlays(this);
        if (!card && !canNotify()) { // 카드도 알림도 못 띄우는데 켜졌다고 하지 않는다
            say("알림이 막혀 있어 켤 수 없어요. 휴대폰 설정에서 가게콕핏 알림을 허용해 주세요");
            finish();
            return;
        }
        AutoNet.register(this, uid, code, ok -> {
            if (ok) {
                AutoConfig.turnOn(this, uid, code);
                FirebaseMessaging.getInstance().setAutoInitEnabled(true); // 토큰이 바뀌면 onNewToken이 불리게
            }
            say(!ok ? "켜지 못했어요. 인터넷을 확인하고 가게콕핏 설정에서 다시 눌러 주세요" : card ? "홈 화면 팝업 카드를 켰어요" : "자동 등록 소식을 일반 알림으로 보내 드릴게요");
            finish();
        });
    }

    private void say(String s) {
        Toast.makeText(getApplicationContext(), s, Toast.LENGTH_LONG).show();
    }
}
