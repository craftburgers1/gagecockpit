package com.craftburgers.storecockpit;

import android.content.Context;
import android.os.Handler;
import android.os.Looper;

import com.google.firebase.messaging.FirebaseMessaging;

import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;

import org.json.JSONObject;

/** 이 기기의 FCM 토큰을 서버(functions/push.js)에 맡기고 거둔다. 토큰과 코드는 로그에 남기지 않는다. */
final class AutoNet {
    private static final String BASE = "https://asia-northeast3-alluser-77808.cloudfunctions.net/";

    /** 메인 스레드에서 불린다. */
    interface Done {
        void done(boolean ok);
    }

    private AutoNet() {}

    static void register(Context context, final String uid, final String code, Done done) {
        final Context c = context.getApplicationContext();
        final String before = AutoConfig.isOn(c) ? AutoConfig.uid(c) : uid;
        withToken(new Work() {
            @Override
            public boolean run(String token) throws Exception {
                if (!post("registerNativePush", new JSONObject().put("uid", uid).put("code", code).put("token", token))) return false;
                // 계정을 바꿔 켰으면 앞 계정에서는 거둔다. 두면 앞 계정의 장부 알림이 이 기기로 계속 온다
                if (!before.equals(uid)) post("unregisterNativePush", new JSONObject().put("uid", before).put("token", token));
                return true;
            }
        }, done);
    }

    static void unregister(final String uid, Done done) {
        withToken(new Work() {
            @Override
            public boolean run(String token) throws Exception {
                return post("unregisterNativePush", new JSONObject().put("uid", uid).put("token", token));
            }
        }, done);
    }

    private interface Work {
        boolean run(String token) throws Exception;
    }

    private static void withToken(final Work work, final Done done) {
        final Handler main = new Handler(Looper.getMainLooper());
        FirebaseMessaging.getInstance().getToken().addOnCompleteListener(task -> {
            final String token = task.isSuccessful() ? task.getResult() : null;
            new Thread(() -> {
                boolean ok = false;
                try {
                    ok = token != null && work.run(token);
                } catch (Exception e) { /* 인터넷이 없거나 서버가 답하지 않음: 실패로 알린다 */ }
                final boolean result = ok;
                if (done != null) main.post(() -> done.done(result));
            }, "auto-card-net").start();
        });
    }

    private static boolean post(String name, JSONObject body) throws Exception {
        HttpURLConnection h = (HttpURLConnection) new URL(BASE + name).openConnection();
        try {
            h.setConnectTimeout(10000);
            h.setReadTimeout(15000);
            h.setRequestMethod("POST");
            h.setRequestProperty("Content-Type", "application/json; charset=utf-8");
            h.setDoOutput(true);
            try (OutputStream out = h.getOutputStream()) {
                out.write(body.toString().getBytes("UTF-8"));
            }
            return h.getResponseCode() == 200;
        } finally {
            h.disconnect();
        }
    }
}
