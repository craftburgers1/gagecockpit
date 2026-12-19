package kr.gagecockpit.helper;

import android.Manifest;
import android.app.Activity;
import android.app.NotificationManager;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import java.util.ArrayList;
import java.util.List;

/**
 * 가게콕핏 아이콘. 누르면 모아 둔 카드 문자를 실어 가게콕핏을 바로 열어요.
 * 처음 한 번만 문자 권한을 여쭤요.
 */
public class MainActivity extends Activity {
    static final String ACTION_OPEN = "kr.gagecockpit.helper.OPEN";
    private static final int REQ = 1;
    private static final String PREF = "app";

    private TextView status;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        boolean asked = getSharedPreferences(PREF, MODE_PRIVATE).getBoolean("asked", false);
        if (hasSms() && asked) { openApp(); return; }
        buildScreen();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (status != null) refresh();
    }

    private boolean hasSms() {
        return checkSelfPermission(Manifest.permission.RECEIVE_SMS) == PackageManager.PERMISSION_GRANTED;
    }

    private void openApp() {
        String url = Inbox.openUrl(this, BuildConfig.APP_URL);
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (nm != null) nm.cancel(SmsReceiver.NOTE_ID);
        try {
            // 가게콕핏을 홈 화면에 설치해 두셨으면 그 앱으로, 아니면 크롬으로 열려요.
            startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        } catch (Exception e) {
            Toast.makeText(this, "인터넷 브라우저를 찾지 못했어요", Toast.LENGTH_LONG).show();
        }
        finish();
    }

    private void askPermissions() {
        getSharedPreferences(PREF, MODE_PRIVATE).edit().putBoolean("asked", true).apply();
        List<String> need = new ArrayList<>();
        need.add(Manifest.permission.RECEIVE_SMS);
        if (Build.VERSION.SDK_INT >= 33) need.add(Manifest.permission.POST_NOTIFICATIONS);
        requestPermissions(need.toArray(new String[0]), REQ);
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] res) {
        super.onRequestPermissionsResult(code, perms, res);
        refresh();
        if (hasSms()) Toast.makeText(this, "이제 카드 문자가 오면 알려 드릴게요", Toast.LENGTH_LONG).show();
    }

    private void refresh() {
        int n = Inbox.unsent(this);
        status.setText(hasSms()
                ? "연결돼 있어요. 카드 승인 문자가 오면 알림으로 알려 드리고, 누르시면 장부에 바로 들어가요." + (n > 0 ? "\n\n지금 넣을 문자 " + n + "건이 있어요." : "")
                : "카드 승인 문자를 받으려면 문자 권한이 필요해요. 인증번호나 다른 문자는 담지 않고, 이 휴대폰 밖으로 따로 보내지도 않아요.");
    }

    private void buildScreen() {
        int pad = dp(28);
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setPadding(pad, dp(72), pad, pad);
        root.setBackgroundColor(Color.parseColor("#F6F2EA"));

        TextView mark = text("콕", 44, "#8A6D3B", true);
        mark.setGravity(Gravity.CENTER);
        root.addView(mark);

        TextView title = text("카드 문자 자동 연결", 26, "#2B2620", true);
        title.setGravity(Gravity.CENTER);
        title.setPadding(0, dp(18), 0, dp(10));
        root.addView(title);

        status = text("", 17, "#4A4339", false);
        status.setLineSpacing(0, 1.35f);
        status.setPadding(0, dp(6), 0, dp(28));
        root.addView(status);

        Button allow = button("문자 권한 켜기", true);
        allow.setOnClickListener(v -> askPermissions());
        root.addView(allow);

        Button open = button("가게콕핏 열기", false);
        open.setOnClickListener(v -> openApp());
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, dp(56));
        lp.topMargin = dp(12);
        root.addView(open, lp);

        TextView fine = text("다음부터는 이 아이콘을 누르면 가게콕핏이 바로 열려요.", 14, "#8C8273", false);
        fine.setGravity(Gravity.CENTER);
        fine.setPadding(0, dp(22), 0, 0);
        root.addView(fine);

        setContentView(root);
        refresh();
    }

    private TextView text(String s, int sp, String color, boolean serifBold) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextSize(sp);
        t.setTextColor(Color.parseColor(color));
        if (serifBold) t.setTypeface(Typeface.create(Typeface.SERIF, Typeface.BOLD));
        return t;
    }

    private Button button(String s, boolean primary) {
        Button btn = new Button(this);
        btn.setText(s);
        btn.setTextSize(17);
        btn.setAllCaps(false);
        btn.setTextColor(Color.parseColor(primary ? "#F6F2EA" : "#2B2620"));
        GradientDrawable g = new GradientDrawable();
        g.setCornerRadius(dp(16));
        g.setColor(Color.parseColor(primary ? "#2B2620" : "#FFFFFF"));
        if (!primary) g.setStroke(dp(1), Color.parseColor("#D9D0C1"));
        btn.setBackground(g);
        btn.setLayoutParams(new LinearLayout.LayoutParams(-1, dp(56)));
        return btn;
    }

    private int dp(int v) {
        return Math.round(v * getResources().getDisplayMetrics().density);
    }
}
