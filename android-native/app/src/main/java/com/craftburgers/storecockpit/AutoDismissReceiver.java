package com.craftburgers.storecockpit;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** 알림의 [닫기]. */
public class AutoDismissReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent intent) {
        AutoNotify.cancel(c);
    }
}
