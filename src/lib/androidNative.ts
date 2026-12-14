import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';

export async function initAndroidStatusBar(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await StatusBar.setOverlaysWebView({ overlay: false });
    await StatusBar.setBackgroundColor({ color: '#6332ec' });
    await StatusBar.setStyle({ style: Style.Dark });
  } catch {
    // Ignore on platforms where StatusBar is unavailable
  }
}

export function registerAndroidBackButton(onBackPress: () => boolean): () => void {
  if (!Capacitor.isNativePlatform()) {
    return () => {};
  }

  let removed = false;
  let listenerHandle: { remove: () => Promise<void> } | null = null;

  CapacitorApp.addListener('backButton', () => {
    const handled = onBackPress();
    if (!handled) {
      CapacitorApp.minimizeApp().catch(() => {
        CapacitorApp.exitApp();
      });
    }
  }).then((handle) => {
    if (removed) {
      handle.remove().catch(() => {});
    } else {
      listenerHandle = handle;
    }
  });

  return () => {
    removed = true;
    listenerHandle?.remove().catch(() => {});
  };
}

export function registerAndroidAppResume(onResume: () => void): () => void {
  if (!Capacitor.isNativePlatform()) {
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        onResume();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }

  let removed = false;
  let listenerHandle: { remove: () => Promise<void> } | null = null;

  CapacitorApp.addListener('appStateChange', ({ isActive }) => {
    if (isActive) {
      onResume();
    }
  }).then((handle) => {
    if (removed) {
      handle.remove().catch(() => {});
    } else {
      listenerHandle = handle;
    }
  });

  return () => {
    removed = true;
    listenerHandle?.remove().catch(() => {});
  };
}
