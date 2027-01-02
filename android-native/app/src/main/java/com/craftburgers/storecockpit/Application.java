package com.craftburgers.storecockpit;

/** bubblewrap이 만든 Application의 교체본. */
public class Application extends android.app.Application {
    @Override
    public void onCreate() {
        super.onCreate();
        try {
            AutoNotify.ensureChannel(this);
        } catch (RuntimeException e) { /* 알림 때문에 앱이 안 열려서는 안 된다 */ }
    }
}
