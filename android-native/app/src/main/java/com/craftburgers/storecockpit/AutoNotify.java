package com.craftburgers.storecockpit;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;

/** 알림 채널과 일반 알림. 카드를 띄울 수 없을 때, 그리고 카드를 못 보고 지나갔을 때 쓴다. */
final class AutoNotify {
    static final String TITLE = "하루를 돌아볼 시간이에요", BODY = "자동으로 등록된 내역이 있어요";
    private static final String CHANNEL = "auto_card_v1";
    private static final int ID = 5301;

    private AutoNotify() {}

    private static NotificationManager manager(Context c) {
        return (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
    }

    static void ensureChannel(Context c) {
        NotificationManager m = manager(c);
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O || m == null) return;
        NotificationChannel a = new NotificationChannel(CHANNEL, "자동 등록 알림", NotificationManager.IMPORTANCE_HIGH);
        a.setDescription("매출·지출이 자동으로 등록되면 알려 드려요");
        m.createNotificationChannel(a);
    }

    /** 장부를 여는 주소. 브라우저가 아니라 이 앱이 연다. */
    static Intent open(Context c) {
        return new Intent(Intent.ACTION_VIEW, Uri.parse("https://gagecockpit.com/")).setPackage(c.getPackageName()).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
    }

    @SuppressWarnings("deprecation") // 안드로이드 7은 채널이 없어 알림마다 소리와 중요도를 정한다
    static void show(Context c, String title, String body, boolean alert) {
        NotificationManager m = manager(c);
        if (m == null) return;
        ensureChannel(c);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
        PendingIntent close = PendingIntent.getBroadcast(c, ID, new Intent(c, AutoDismissReceiver.class), flags);
        Notification.Builder b;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            b = new Notification.Builder(c, CHANNEL);
            if (!alert) b.setGroup("quiet").setGroupAlertBehavior(Notification.GROUP_ALERT_SUMMARY); // 같은 채널에서 이 한 장만 소리 없이
        } else {
            b = new Notification.Builder(c).setPriority(alert ? Notification.PRIORITY_HIGH : Notification.PRIORITY_LOW);
            if (alert) b.setDefaults(Notification.DEFAULT_SOUND);
        }
        b.setSmallIcon(R.drawable.ic_notification_icon)
                .setColor(0xFF1E1C18)
                .setContentTitle(title)
                .setContentText(body)
                .setStyle(new Notification.BigTextStyle().bigText(body))
                .setContentIntent(PendingIntent.getActivity(c, ID, open(c), flags))
                .addAction(new Notification.Action.Builder(null, "닫기", close).build())
                .setAutoCancel(true);
        try {
            m.notify(ID, b.build()); // 알림 권한이 없으면 시스템이 조용히 버린다
        } catch (RuntimeException e) { /* 알림을 못 보내도 장부는 이미 적혀 있다 */ }
    }

    static void cancel(Context c) {
        NotificationManager m = manager(c);
        if (m != null) m.cancel(ID);
    }
}
