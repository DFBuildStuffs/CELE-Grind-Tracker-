export interface PushNotificationOptions {
  id?: string;
  body?: string;
  icon?: string;
  badge?: string;
  tag?: string;
  renotify?: boolean;
  vibrate?: number[];
  silent?: boolean;
  data?: any;
  actions?: Array<{ action: string; title: string; icon?: string }>;
}

export class NotificationService {
  public static isSupported(): boolean {
    return (
      typeof window !== 'undefined' &&
      ('Notification' in window || ('serviceWorker' in navigator && 'PushManager' in window))
    );
  }

  public static getPermissionStatus(): NotificationPermission {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'denied';
    return Notification.permission;
  }

  public static async requestPermission(): Promise<boolean> {
    if (typeof window === 'undefined') return false;

    if ('Notification' in window && typeof Notification.requestPermission === 'function') {
      try {
        let permission = await Notification.requestPermission();
        if (!permission && typeof (Notification as any).requestPermission === 'function') {
          permission = await new Promise((resolve) =>
            (Notification as any).requestPermission(resolve)
          );
        }
        return permission === 'granted';
      } catch (err) {
        console.warn('Error requesting notification permission:', err);
      }
    }
    return false;
  }

  /**
   * Retrieve active Service Worker Registration (Required for Tablet & Mobile System Notifications)
   */
  public static async getServiceWorkerRegistration(): Promise<ServiceWorkerRegistration | null> {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
      return null;
    }
    try {
      let reg = await navigator.serviceWorker.getRegistration('/sw.js');
      if (!reg) {
        reg = await navigator.serviceWorker.ready;
      }
      return reg;
    } catch (e) {
      console.warn('Could not acquire Service Worker registration:', e);
      return null;
    }
  }

  /**
   * Sends a system notification that displays in notification shade
   */
  public static async sendPushNotification(
    title: string,
    options?: PushNotificationOptions
  ): Promise<boolean> {
    const notifId = options?.id || 'notif-' + Date.now();
    const defaultIcon = '/assets/icon.svg';

    const notifOptions: any = {
      body: options?.body || 'CELE Grind Tracker update',
      icon: options?.icon || defaultIcon,
      badge: options?.badge || defaultIcon,
      tag: options?.tag || `cele-${notifId}`,
      renotify: options?.renotify ?? true,
      vibrate: options?.vibrate || [200, 100, 200, 100, 200],
      silent: options?.silent ?? false,
      data: {
        id: notifId,
        timestamp: Date.now(),
        ...(options?.data || {}),
      },
      actions: options?.actions || [
        { action: 'mark-read', title: '✓ Mark as Read' },
        { action: 'open-app', title: 'Open App' },
      ],
    };

    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'default') {
        try {
          await this.requestPermission();
        } catch {}
      }
    }

    try {
      const reg = await this.getServiceWorkerRegistration();
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, notifOptions);
        return true;
      }
    } catch (swErr) {
      console.warn('Service Worker showNotification encountered error:', swErr);
    }

    if (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission === 'granted'
    ) {
      try {
        const sysNotif = new Notification(title, {
          body: notifOptions.body,
          icon: notifOptions.icon,
          tag: notifOptions.tag,
        });
        sysNotif.onclick = () => {
          window.focus();
          sysNotif.close();
        };
        return true;
      } catch (err) {
        console.warn('Fallback new Notification() constructor blocked or failed:', err);
      }
    }

    return false;
  }

  // Play an audible pleasant notification chime using Web Audio
  public static playChime(type: 'success' | 'alert' | 'pomodoro' = 'success') {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.connect(gain);
      gain.connect(ctx.destination);

      const now = ctx.currentTime;

      if (type === 'success') {
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.15);
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
        osc.start(now);
        osc.stop(now + 0.4);
      } else if (type === 'pomodoro') {
        osc.frequency.setValueAtTime(659.25, now);
        gain.gain.setValueAtTime(0.25, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
        osc.start(now);
        osc.stop(now + 0.5);
      } else {
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.exponentialRampToValueAtTime(330, now + 0.2);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
        osc.start(now);
        osc.stop(now + 0.3);
      }
    } catch {}
  }
}
