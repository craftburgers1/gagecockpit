package com.craftburgers.storecockpit;

import android.content.Context;
import android.content.SharedPreferences;

/** 팝업 카드 설정. 토큰 등록까지 끝났을 때만 켜진 것으로 적는다. */
final class AutoConfig {
    private AutoConfig() {}

    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("auto_card_v1", Context.MODE_PRIVATE);
    }

    static boolean isOn(Context c) {
        return prefs(c).getBoolean("enabled", false);
    }

    static String uid(Context c) {
        return prefs(c).getString("uid", "");
    }

    static String code(Context c) {
        return prefs(c).getString("code", "");
    }

    static void turnOn(Context c, String uid, String code) {
        prefs(c).edit().putString("uid", uid).putString("code", code).putBoolean("enabled", true).apply();
    }

    static void turnOff(Context c) {
        prefs(c).edit().clear().apply();
    }

    // gagecockpit:// 주소는 다른 앱이나 웹도 열 수 있어, 모양이 맞는 값만 받는다(functions/push.js 와 같은 규칙)
    static boolean isUid(String s) {
        return s != null && s.matches("[A-Za-z0-9]{10,40}");
    }

    static boolean isCode(String s) {
        return s != null && s.matches("[0-9a-f]{32}");
    }
}
