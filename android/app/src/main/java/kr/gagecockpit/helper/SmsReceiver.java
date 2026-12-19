package kr.gagecockpit.helper;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.provider.Telephony;
import android.telephony.SmsMessage;

import java.util.LinkedHashMap;
import java.util.Map;

/** 문자가 오면 카드 승인 문자만 골라 모아 두고, 알림으로 알려 드려요. 다른 문자는 읽고 바로 버려요. */
public class SmsReceiver extends BroadcastReceiver {
    static final String CHANNEL = "cards";
    static final int NOTE_ID = 7;

    @Override
    public void onReceive(Context context, Intent intent) {
        if (!Telephony.Sms.Intents.SMS_RECEIVED_ACTION.equals(intent.getAction())) return;
        SmsMessage[] parts = Telephony.Sms.Intents.getMessagesFromIntent(intent);
        if (parts == null || parts.length == 0) return;
        // 긴 문자는 여러 조각으로 오니까 보낸 번호별로 이어 붙여요.
        Map<String, StringBuilder> bySender = new LinkedHashMap<>();
        long at = System.currentTimeMillis();
        for (SmsMessage p : parts) {
            if (p == null) continue;
            String from = String.valueOf(p.getDisplayOriginatingAddress());
            StringBuilder sb = bySender.get(from);
            if (sb == null) { sb = new StringBuilder(); bySender.put(from, sb); }
            sb.append(p.getDisplayMessageBody());
            if (p.getTimestampMillis() > 0) at = p.getTimestampMillis();
        }
        int unsent = -1;
        for (StringBuilder sb : bySender.values()) {
            String text = sb.toString().trim();
            if (Inbox.looksLikeCard(text)) unsent = Inbox.add(context, text, at);
        }
        if (unsent > 0) notify(context, unsent);
    }

    static void notify(Context c, int n) {
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel ch = new NotificationChannel(CHANNEL, "카드 문자", NotificationManager.IMPORTANCE_DEFAULT);
            ch.setDescription("카드 승인 문자가 오면 장부에 넣으라고 알려 드려요");
            nm.createNotificationChannel(ch);
        }
        Intent open = new Intent(c, MainActivity.class).setAction(MainActivity.ACTION_OPEN)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
        PendingIntent pi = PendingIntent.getActivity(c, 0, open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(c, CHANNEL) : new Notification.Builder(c);
        b.setSmallIcon(R.drawable.ic_note)
                .setContentTitle("카드 문자 " + n + "건이 들어왔어요")
                .setContentText("누르시면 가게콕핏 장부에 바로 들어가요")
                .setContentIntent(pi)
                .setAutoCancel(true)
                .setOnlyAlertOnce(true);
        try { nm.notify(NOTE_ID, b.build()); } catch (SecurityException ignored) { }
    }
}
