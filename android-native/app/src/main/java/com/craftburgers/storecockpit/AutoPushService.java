package com.craftburgers.storecockpit;

import android.os.SystemClock;
import android.provider.Settings;

import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;

import java.util.Map;

/** 서버가 보낸 자동 등록 소식(FCM data). 카드를 띄우고, 띄울 수 없으면 일반 알림을 보낸다. */
public class AutoPushService extends FirebaseMessagingService {
    @Override
    public void onMessageReceived(RemoteMessage msg) {
        if (!AutoConfig.isOn(this)) return;
        Map<String, String> d = msg.getData();
        String title = or(d.get("title"), AutoNotify.TITLE), body = or(d.get("body"), AutoNotify.BODY);
        if (!Settings.canDrawOverlays(this)) {
            AutoNotify.show(this, title, body, true);
            return;
        }
        long asked = SystemClock.elapsedRealtime();
        try {
            startActivity(AutoOverlayActivity.intent(this, title, body));
            // 시스템이 배경에서 띄우는 것을 막으면 아무 오류도 오지 않는다. 정말 떴는지 보고, 아니면 알림으로 보낸다 (여기는 작업 스레드라 기다려도 된다)
            Thread.sleep(2000);
        } catch (RuntimeException e) { /* 아래에서 알림으로 */
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
        if (AutoOverlayActivity.shownAt < asked) AutoNotify.show(this, title, body, true);
    }

    @Override
    public void onNewToken(String token) {
        if (AutoConfig.isOn(this)) AutoNet.register(this, AutoConfig.uid(this), AutoConfig.code(this), null);
    }

    private static String or(String s, String other) {
        return s == null || s.trim().isEmpty() ? other : s;
    }
}
