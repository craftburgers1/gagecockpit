package kr.gagecockpit.helper;

import android.content.Context;
import android.content.SharedPreferences;
import android.util.Base64;

import org.json.JSONArray;
import org.json.JSONObject;

import java.nio.charset.StandardCharsets;
import java.util.regex.Pattern;

/** 카드 승인 문자를 잠깐 모아 두는 곳. 이 기기 안에만 있고, 3일 지나면 지워요. */
final class Inbox {
    private static final String PREF = "inbox";
    private static final String KEY = "q";
    private static final long KEEP_MS = 3L * 24 * 60 * 60 * 1000;
    private static final int MAX = 300;

    // 결제 문자처럼 보이는지: 금액 + 승인/취소/출금 같은 말. 인증번호 · 비밀번호 문자는 절대 담지 않아요.
    private static final Pattern PAY = Pattern.compile("(승인|취소|출금|결제|사용|일시불|할부)");
    private static final Pattern MONEY = Pattern.compile("[0-9][0-9,]{2,}\\s*원|(출금|승인|결제)\\s*[0-9][0-9,]{2,}");
    private static final Pattern SECRET = Pattern.compile("(인증\\s*번호|인증\\s*코드|인증요청|OTP|비밀번호|보안\\s*코드|확인\\s*코드|본인\\s*확인|verification|code)", Pattern.CASE_INSENSITIVE);

    private Inbox() {}

    static boolean looksLikeCard(String text) {
        if (text == null) return false;
        if (SECRET.matcher(text).find()) return false;
        return PAY.matcher(text).find() && MONEY.matcher(text).find();
    }

    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(PREF, Context.MODE_PRIVATE);
    }

    static synchronized JSONArray load(Context c) {
        try {
            JSONArray all = new JSONArray(prefs(c).getString(KEY, "[]"));
            JSONArray keep = new JSONArray();
            long now = System.currentTimeMillis();
            int start = Math.max(0, all.length() - MAX);
            for (int i = start; i < all.length(); i++) {
                JSONObject o = all.getJSONObject(i);
                if (now - o.optLong("at") < KEEP_MS) keep.put(o);
            }
            return keep;
        } catch (Exception e) {
            return new JSONArray();
        }
    }

    private static void save(Context c, JSONArray a) {
        prefs(c).edit().putString(KEY, a.toString()).apply();
    }

    /** 새 문자 추가. 같은 문자가 두 번 오면 한 번만. 반환: 아직 장부에 안 넘긴 개수 */
    static synchronized int add(Context c, String text, long at) {
        JSONArray a = load(c);
        try {
            for (int i = 0; i < a.length(); i++) {
                if (text.equals(a.getJSONObject(i).optString("t"))) return unsent(a);
            }
            JSONObject o = new JSONObject();
            o.put("t", text);
            o.put("at", at);
            o.put("sent", false);
            a.put(o);
        } catch (Exception ignored) { }
        save(c, a);
        return unsent(a);
    }

    static int unsent(JSONArray a) {
        int n = 0;
        for (int i = 0; i < a.length(); i++) if (!a.optJSONObject(i).optBoolean("sent")) n++;
        return n;
    }

    static synchronized int unsent(Context c) {
        return unsent(load(c));
    }

    /**
     * 가게콕핏을 열 주소. 최근 3일 문자를 모두 실어 보내요(가게콕핏이 겹친 것은 알아서 걸러요).
     * 실어 보낸 것은 sent 로 표시만 하고, 혹시 못 넘어갔을 때를 위해 3일은 남겨 둬요.
     */
    static synchronized String openUrl(Context c, String base) {
        JSONArray a = load(c);
        if (a.length() == 0) return base;
        JSONArray out = new JSONArray();
        try {
            for (int i = 0; i < a.length(); i++) {
                JSONObject o = a.getJSONObject(i);
                JSONObject x = new JSONObject();
                x.put("t", o.optString("t"));
                x.put("at", o.optLong("at"));
                out.put(x);
                o.put("sent", true);
            }
        } catch (Exception ignored) { }
        save(c, a);
        String b64 = Base64.encodeToString(out.toString().getBytes(StandardCharsets.UTF_8),
                Base64.URL_SAFE | Base64.NO_WRAP | Base64.NO_PADDING);
        return base + "#inbox=" + b64;
    }
}
