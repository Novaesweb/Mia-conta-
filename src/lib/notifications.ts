import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Expense } from '../types';
import {
  formatBRL,
  IMPACT_AND_MOTIVATIONAL_PHRASES,
  MORNING_REMINDER_PHRASES,
} from './constants';

const ANDROID_NOTIF_CHANNEL_ID = 'contas_em_dia_lockscreen_v2';
let cachedNativePermission: NotificationPermission = 'default';
let nativeChannelReady = false;

async function ensureAndroidNotificationChannel(): Promise<void> {
  if (!Capacitor.isNativePlatform() || nativeChannelReady) return;
  try {
    await LocalNotifications.createChannel({
      id: ANDROID_NOTIF_CHANNEL_ID,
      name: 'Contas em Dia — Alertas e Vencimentos',
      description: 'Avisos na tela bloqueada, lembretes 3 dias antes e vencimentos do dia',
      importance: 5,
      visibility: 1,
      vibration: true,
      lights: true,
      lightColor: '#6332ec',
    });
    nativeChannelReady = true;
  } catch {
    // Ignore on platforms where channels are not supported
  }
}

export async function refreshNativeNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (typeof window === 'undefined') return 'unsupported';
  if (!Capacitor.isNativePlatform()) {
    return getNotificationPermissionStatus();
  }
  try {
    await ensureAndroidNotificationChannel();
    const status = await LocalNotifications.checkPermissions();
    cachedNativePermission =
      status.display === 'granted' ? 'granted' : status.display === 'denied' ? 'denied' : 'default';
    return cachedNativePermission;
  } catch {
    return cachedNativePermission;
  }
}

export async function getExactAlarmPermissionStatus(): Promise<'granted' | 'denied' | 'unsupported'> {
  if (typeof window === 'undefined' || !Capacitor.isNativePlatform()) return 'unsupported';
  try {
    const res = await LocalNotifications.checkExactNotificationSetting();
    return res.exact_alarm === 'granted' ? 'granted' : 'denied';
  } catch {
    return 'unsupported';
  }
}

export async function openExactAlarmSettings(): Promise<'granted' | 'denied' | 'unsupported'> {
  if (typeof window === 'undefined' || !Capacitor.isNativePlatform()) return 'unsupported';
  try {
    const res = await LocalNotifications.changeExactNotificationSetting();
    return res.exact_alarm === 'granted' ? 'granted' : 'denied';
  } catch {
    return 'unsupported';
  }
}

async function ensureNativePermissionGranted(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  await ensureAndroidNotificationChannel();
  const current = await refreshNativeNotificationPermission();
  if (current === 'granted') return true;
  try {
    const requested = await LocalNotifications.requestPermissions();
    cachedNativePermission = requested.display === 'granted' ? 'granted' : 'denied';
    return cachedNativePermission === 'granted';
  } catch {
    return false;
  }
}

if (typeof window !== 'undefined' && Capacitor.isNativePlatform()) {
  refreshNativeNotificationPermission();
}

const NOTIFIED_STORAGE_KEY_PREFIX = 'contas_notified_due_v1_';
const NOTIFICATION_PERMISSION_REQUESTED_KEY = 'contas_notif_requested_v1';
const MORNING_NOTIFIED_KEY_PREFIX = 'contas_morning_notified_v1_';

// Format YYYY-MM-DD to DD/MM/YYYY
export function formatDisplayDate(dateStr: string): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return dateStr;
}

// Calculate days between today and dueDate (0 = today, 3 = in 3 days, -1 = yesterday)
export function getDaysUntilDueDate(dueDateStr: string): number {
  if (!dueDateStr) return 999;
  const [year, month, day] = dueDateStr.split('-').map(Number);
  const due = new Date(year, month - 1, day);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffTime = due.getTime() - today.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

// Auto-register Service Worker & Periodic Background Sync for notifications even when app is closed
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  navigator.serviceWorker
    .register('/sw.js')
    .then(async (reg) => {
      // Try to register periodic sync if supported (Chromium / Android PWA)
      if ('periodicSync' in reg) {
        try {
          const periodicSync = (reg as unknown as { periodicSync: { register: (tag: string, options: { minInterval: number }) => Promise<void> } }).periodicSync;
          await periodicSync.register('check-due-bills', {
            minInterval: 12 * 60 * 60 * 1000, // 12 hours
          });
        } catch {
          // Periodic sync may require installed PWA or permission
        }
      }
    })
    .catch(() => {
      // Graceful fallback
    });
}

// Sync current pending bills to the Service Worker & Native Android LocalNotifications
export function syncUpcomingBillsToServiceWorker(expenses: Expense[]) {
  if (typeof window === 'undefined') return;

  const pendingBills = expenses
    .filter((e) => e.status === 'pending')
    .map((e) => ({
      id: e.id,
      description: e.description,
      amount: e.amount,
      dueDate: e.dueDate,
      status: e.status,
    }));

  // Native Android: schedule real OS-level notifications (3 days before at 09:00 and on due day at 08:30)
  if (Capacitor.isNativePlatform() && cachedNativePermission === 'granted') {
    (async () => {
      try {
        await ensureAndroidNotificationChannel();
        const pending = await LocalNotifications.getPending();
        const toCancel = pending.notifications.filter((n) => n.id >= 10000 && n.id < 20000);
        if (toCancel.length > 0) {
          await LocalNotifications.cancel({ notifications: toCancel.map((n) => ({ id: n.id })) });
        }

        const nowMs = Date.now();
        const toSchedule: Array<{
          id: number;
          title: string;
          body: string;
          channelId: string;
          smallIcon: string;
          iconColor: string;
          sound: string;
          schedule: { at: Date; allowWhileIdle: boolean };
        }> = [];

        let seqId = 10001;
        const sortedBills = [...pendingBills]
          .filter((b) => Boolean(b.dueDate))
          .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

        for (const bill of sortedBills) {
          if (toSchedule.length >= 28) break;
          const [y, m, d] = bill.dueDate.split('-').map(Number);
          if (!y || !m || !d) continue;

          // 3 days before at 09:00
          const threeDaysBefore = new Date(y, m - 1, d - 3, 9, 0, 0);
          if (threeDaysBefore.getTime() > nowMs + 60_000) {
            toSchedule.push({
              id: seqId++,
              title: `⏰ Falta 3 dias: ${bill.description}`,
              body: `Valor de ${formatBRL(bill.amount)} vence em ${formatDisplayDate(bill.dueDate)}. Organize-se para pagar sem juros!`,
              channelId: ANDROID_NOTIF_CHANNEL_ID,
              smallIcon: 'ic_stat_contas',
              iconColor: '#6332ec',
              sound: '',
              schedule: { at: threeDaysBefore, allowWhileIdle: true },
            });
          }

          // Due date at 08:30
          const dueDayMorning = new Date(y, m - 1, d, 8, 30, 0);
          if (dueDayMorning.getTime() > nowMs + 60_000 && toSchedule.length < 30) {
            toSchedule.push({
              id: seqId++,
              title: `🚨 Vence HOJE: ${bill.description}`,
              body: `Lembrete: ${bill.description} (${formatBRL(bill.amount)}) vence hoje. Toque para conferir no Contas em Dia!`,
              channelId: ANDROID_NOTIF_CHANNEL_ID,
              smallIcon: 'ic_stat_contas',
              iconColor: '#6332ec',
              sound: '',
              schedule: { at: dueDayMorning, allowWhileIdle: true },
            });
          }
        }

        if (toSchedule.length > 0) {
          await LocalNotifications.schedule({ notifications: toSchedule });
        }
      } catch {
        // Ignore scheduling errors
      }
    })();
  }

  if (!('serviceWorker' in navigator)) return;

  navigator.serviceWorker.ready
    .then((reg) => {
      if (reg.active) {
        reg.active.postMessage({
          type: 'SYNC_PENDING_BILLS',
          bills: pendingBills,
        });
      }
    })
    .catch(() => {});
}

// Global AudioContext holder with auto-unlocking on first interaction
let sharedAudioContext: AudioContext | null = null;

function getOrCreateAudioContext(): AudioContext | null {
  try {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return null;
    if (!sharedAudioContext || sharedAudioContext.state === 'closed') {
      sharedAudioContext = new AudioContextClass();
    }
    if (sharedAudioContext.state === 'suspended') {
      sharedAudioContext.resume().catch(() => {});
    }
    return sharedAudioContext;
  } catch {
    return null;
  }
}

// Automatically listen for first user click/touch to unlock Web Audio for mobile browsers
if (typeof window !== 'undefined') {
  const unlockAudio = () => {
    const ctx = getOrCreateAudioContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  };
  window.addEventListener('click', unlockAudio, { passive: true });
  window.addEventListener('touchstart', unlockAudio, { passive: true });
  window.addEventListener('keydown', unlockAudio, { passive: true });
}

// Generate pleasant synthesized Web Audio chime with support for morning melody
export function playNotificationSound(type: 'success' | 'alert' | 'morning' = 'success') {
  try {
    const ctx = getOrCreateAudioContext();
    if (!ctx) return;

    if (type === 'morning') {
      // 4-Note Ascending Morning Sun Chime (C5 -> E5 -> G5 -> C6)
      const notes = [523.25, 659.25, 783.99, 1046.50];
      const start = ctx.currentTime;

      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start + idx * 0.1);

        gain.gain.setValueAtTime(0.001, start + idx * 0.1);
        gain.gain.exponentialRampToValueAtTime(0.18, start + idx * 0.1 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, start + idx * 0.1 + 0.35);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(start + idx * 0.1);
        osc.stop(start + idx * 0.1 + 0.38);
      });
    } else if (type === 'success') {
      // High-pitched pleasant dual chime
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc1.type = 'sine';
      osc2.type = 'triangle';

      osc1.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
      osc1.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.15); // A5

      osc2.frequency.setValueAtTime(880, ctx.currentTime + 0.15);
      osc2.frequency.exponentialRampToValueAtTime(1174.66, ctx.currentTime + 0.35); // D6

      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);

      osc1.start(ctx.currentTime);
      osc2.start(ctx.currentTime + 0.15);
      osc1.stop(ctx.currentTime + 0.2);
      osc2.stop(ctx.currentTime + 0.4);
    } else {
      // Alert chime for 3-day reminder
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(659.25, ctx.currentTime); // E5
      osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.12); // G5
      osc.frequency.setValueAtTime(987.77, ctx.currentTime + 0.24); // B5

      gain.gain.setValueAtTime(0.18, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.5);
    }
  } catch {
    // Ignore audio context errors in restricted contexts
  }
}

// Request Browser or Native Android Notification Permission
export async function requestBrowserNotificationPermission(): Promise<NotificationPermission> {
  if (typeof window === 'undefined') return 'denied';

  if (Capacitor.isNativePlatform()) {
    try {
      await ensureAndroidNotificationChannel();
      const status = await LocalNotifications.requestPermissions();
      const granted = status.display === 'granted';
      cachedNativePermission = granted ? 'granted' : 'denied';
      localStorage.setItem(NOTIFICATION_PERMISSION_REQUESTED_KEY, 'true');
      if (granted) {
        const phrase = getRandomPhrase();
        playNotificationSound('morning');
        sendBrowserNotification('🔔 Notificações Ativadas com Sucesso!', {
          body: `Você receberá o Bom Dia diário e avisos 3 dias antes de vencer no seu Android!\n"${phrase.text}"`,
          tag: 'welcome-notification',
        });
      }
      return cachedNativePermission;
    } catch {
      return 'denied';
    }
  }

  if (!('Notification' in window)) {
    return 'denied';
  }
  try {
    const permission = await Notification.requestPermission();
    localStorage.setItem(NOTIFICATION_PERMISSION_REQUESTED_KEY, 'true');
    if (permission === 'granted') {
      const phrase = getRandomPhrase();
      playNotificationSound('morning');
      sendBrowserNotification('🔔 Notificações Ativadas com Sucesso!', {
        body: `Você receberá o Bom Dia diário, avisos 3 dias antes de vencer e confirmações com a tela bloqueada!\n"${phrase.text}"`,
        tag: 'welcome-notification',
      });
    }
    return permission;
  } catch {
    return 'denied';
  }
}

export function hasAskedNotificationPermission(): boolean {
  if (typeof window === 'undefined') return true;
  if (localStorage.getItem(NOTIFICATION_PERMISSION_REQUESTED_KEY) === 'true') {
    return true;
  }
  if (Capacitor.isNativePlatform()) {
    return cachedNativePermission !== 'default';
  }
  if (!('Notification' in window)) return true;
  return Notification.permission !== 'default';
}

export function markNotificationPromptHandled(): void {
  try {
    localStorage.setItem(NOTIFICATION_PERMISSION_REQUESTED_KEY, 'true');
  } catch {
    // Ignore storage issues
  }
}

export function getNotificationPermissionStatus(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined') return 'unsupported';
  if (Capacitor.isNativePlatform()) {
    return cachedNativePermission;
  }
  if (!('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export interface ExtendedNotificationOptions extends NotificationOptions {
  vibrate?: number[];
  renotify?: boolean;
  requireInteraction?: boolean;
  silent?: boolean;
}

// Send a System Browser or Native Android Notification
export function sendBrowserNotification(title: string, options?: ExtendedNotificationOptions): void {
  if (typeof window === 'undefined') return;

  if (Capacitor.isNativePlatform()) {
    const notifId = Math.floor(Date.now() % 2147483000);
    ensureNativePermissionGranted()
      .then((granted) => {
        if (!granted) return;
        return LocalNotifications.schedule({
          notifications: [
            {
              id: notifId,
              title,
              body: options?.body || '',
              channelId: ANDROID_NOTIF_CHANNEL_ID,
              smallIcon: 'ic_stat_contas',
              iconColor: '#6332ec',
              sound: '',
              schedule: { at: new Date(Date.now() + 400), allowWhileIdle: true },
            },
          ],
        });
      })
      .catch(() => {});
    return;
  }

  if (!('Notification' in window)) return;

  if (Notification.permission === 'granted') {
    const notificationOptions: ExtendedNotificationOptions = {
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      vibrate: [300, 100, 300, 100, 300], // Vibration pattern on mobile
      requireInteraction: true,           // Keeps notification visible on mobile lock screen
      renotify: true,
      silent: false,
      ...options,
    };

    // If Service Worker is ready, use it so notification works even when phone is locked
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready
        .then((reg) => {
          reg.showNotification(title, notificationOptions as NotificationOptions);
        })
        .catch(() => {
          try {
            new Notification(title, notificationOptions as NotificationOptions);
          } catch {
            // Ignore
          }
        });
    } else {
      try {
        new Notification(title, notificationOptions as NotificationOptions);
      } catch {
        // Ignore
      }
    }
  }
}

// Schedule a 5-second test notification so the user can lock their phone screen and test!
export function scheduleLockScreenTest(delaySeconds: number = 5): Promise<void> {
  if (typeof window !== 'undefined' && Capacitor.isNativePlatform()) {
    const notifId = Math.floor(Date.now() % 2147483000);
    return ensureNativePermissionGranted()
      .then((granted) => {
        if (!granted) return;
        return LocalNotifications.schedule({
          notifications: [
            {
              id: notifId,
              title: '📲 Contas em Dia — Tela Bloqueada OK!',
              body: 'Notificação nativa recebida com sucesso mesmo com o celular bloqueado! 🔔',
              channelId: ANDROID_NOTIF_CHANNEL_ID,
              smallIcon: 'ic_stat_contas',
              iconColor: '#6332ec',
              sound: '',
              schedule: { at: new Date(Date.now() + delaySeconds * 1000), allowWhileIdle: true },
            },
          ],
        });
      })
      .then(() => {})
      .catch(() => {});
  }

  return new Promise((resolve) => {
    // 1. Tell the service worker to schedule the notification from the background thread
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.ready
        .then((reg) => {
          if (reg.active) {
            reg.active.postMessage({
              type: 'SCHEDULE_LOCK_SCREEN_TEST',
              delayMs: delaySeconds * 1000,
            });
          }
        })
        .catch(() => {});
    }

    // 2. Also schedule client fallback with audio
    setTimeout(() => {
      playNotificationSound('morning');
      sendBrowserNotification('☀️ Bom Dia! (Teste de Tela Bloqueada)', {
        body: '☕ Sua notificação com som e vibração está funcionando perfeitamente mesmo com a tela bloqueada!',
        tag: 'lockscreen-test',
        requireInteraction: true,
        vibrate: [400, 150, 400, 150, 400],
      });
      resolve();
    }, delaySeconds * 1000);
  });
}

// Get a random phrase from the 90+ list
export function getRandomPhrase(preferredType?: 'funny' | 'motivational') {
  const list = preferredType
    ? IMPACT_AND_MOTIVATIONAL_PHRASES.filter((p) => p.type === preferredType)
    : IMPACT_AND_MOTIVATIONAL_PHRASES;
  const pool = list.length > 0 ? list : IMPACT_AND_MOTIVATIONAL_PHRASES;
  return pool[Math.floor(Math.random() * pool.length)];
}

// 1. Notification when a bill is added
export function notifyBillAdded(params: {
  description: string;
  amount: number;
  dueDate?: string;
  type?: 'single' | 'installment' | 'recurring';
  installmentsCount?: number;
}) {
  playNotificationSound('success');
  const phrase = getRandomPhrase();

  let title = '✅ Nova Conta Cadastrada!';
  let details = `${params.description} no valor de ${formatBRL(params.amount)}`;
  if (params.dueDate) {
    details += ` (vencimento: ${formatDisplayDate(params.dueDate)})`;
  }
  if (params.type === 'installment' && params.installmentsCount) {
    title = `💳 Compra em ${params.installmentsCount}x Cadastrada!`;
  } else if (params.type === 'recurring') {
    title = '🔄 Conta Fixa Mensal Adicionada!';
  }

  sendBrowserNotification(title, {
    body: `${details}\n💡 "${phrase.text}"`,
    tag: `bill-added-${Date.now()}`,
  });
}

// 2. Notification when a debt / bill is paid
export function notifyBillPaid(params: {
  description: string;
  amount: number;
}) {
  playNotificationSound('success');
  const phrase = getRandomPhrase();

  const title = '🎉 Dívida Quitada com Sucesso!';
  const body = `A conta "${params.description}" de ${formatBRL(params.amount)} foi paga! Menos um boleto para se preocupar! 💸✨\n\n"${phrase.text}"`;

  sendBrowserNotification(title, {
    body,
    tag: `bill-paid-${Date.now()}`,
  });
}

// 3. Notification of Funny / Motivational Phrase (Over 85 phrases)
export function notifyFunnyOrMotivationalPhrase(preferredType?: 'funny' | 'motivational'): string {
  const item = getRandomPhrase(preferredType);
  const isFunny = item.type === 'funny';

  const title = isFunny ? '😂 Dica do PingDin Finanças' : '🚀 Motivação do Dia';

  sendBrowserNotification(title, {
    body: item.text,
    tag: `phrase-${Date.now()}`,
  });

  playNotificationSound('success');
  return item.text;
}

export interface DueReminderResult {
  dueIn3Days: Expense[];
  dueTodayOrTomorrow: Expense[];
  overdue: Expense[];
  totalUpcomingCount: number;
}

// 4. Check and get upcoming due bills, particularly those due in 3 days
export function getUpcomingDueBills(expenses: Expense[]): DueReminderResult {
  const pending = expenses.filter((e) => e.status === 'pending');

  const dueIn3Days: Expense[] = [];
  const dueTodayOrTomorrow: Expense[] = [];
  const overdue: Expense[] = [];

  for (const exp of pending) {
    const days = getDaysUntilDueDate(exp.dueDate);
    if (days === 3) {
      dueIn3Days.push(exp);
    } else if (days >= 0 && days <= 2) {
      dueTodayOrTomorrow.push(exp);
    } else if (days < 0) {
      overdue.push(exp);
    }
  }

  return {
    dueIn3Days,
    dueTodayOrTomorrow,
    overdue,
    totalUpcomingCount: dueIn3Days.length + dueTodayOrTomorrow.length + overdue.length,
  };
}

// 5. Trigger automatic notification when bills are due in 3 days (daily deduplicated)
export function checkAndNotify3DaysDue(expenses: Expense[]): Expense[] {
  const todayKey = new Date().toISOString().slice(0, 10);
  const { dueIn3Days } = getUpcomingDueBills(expenses);

  const newlyNotified: Expense[] = [];

  for (const exp of dueIn3Days) {
    const storageKey = `${NOTIFIED_STORAGE_KEY_PREFIX}${todayKey}_${exp.id}`;
    const alreadyNotified = localStorage.getItem(storageKey);

    if (!alreadyNotified) {
      newlyNotified.push(exp);
      localStorage.setItem(storageKey, 'true');

      // Send browser notification
      sendBrowserNotification(`⏰ Falta 3 dias para vencer: ${exp.description}`, {
        body: `A conta "${exp.description}" de ${formatBRL(exp.amount)} vence no dia ${formatDisplayDate(
          exp.dueDate
        )} (em 3 dias). Não se esqueça de pagar!`,
        tag: `due-3days-${exp.id}`,
      });
    }
  }

  if (newlyNotified.length > 0) {
    playNotificationSound('alert');
  }

  return newlyNotified;
}

// 6. Get a random morning reminder phrase (from the 25 phrases)
export function getRandomMorningPhrase(): string {
  const index = Math.floor(Math.random() * MORNING_REMINDER_PHRASES.length);
  return MORNING_REMINDER_PHRASES[index];
}

// 7. Send a cheerful morning notification with bill reminder
export function notifyMorningReminder(pendingCount?: number, pendingTotal?: number): string {
  const phrase = getRandomMorningPhrase();
  playNotificationSound('morning');

  let title = '☀️ Bom Dia! Lembrete do Contas em Dia';
  let body = phrase;

  if (pendingCount && pendingCount > 0 && pendingTotal) {
    title = `☀️ Bom Dia! Você tem ${pendingCount} conta${pendingCount > 1 ? 's' : ''} a pagar`;
    body = `${phrase}\nTotal a pagar no mês: ${formatBRL(pendingTotal)}. Toque para conferir!`;
  }

  const todayKey = new Date().toISOString().slice(0, 10);
  sendBrowserNotification(title, {
    body,
    tag: `morning-reminder-${todayKey}`,
    requireInteraction: true,
    renotify: true,
    vibrate: [300, 100, 300, 100, 300],
  });

  return phrase;
}

// 8. Automatic Morning Check: fires in the morning (5am - 12pm) once per day if user has pending bills
export function checkAndNotifyMorningGreeting(expenses: Expense[]): string | null {
  const now = new Date();
  const currentHour = now.getHours();

  // Only run during morning hours (5h to 12h)
  if (currentHour < 5 || currentHour >= 12) {
    return null;
  }

  const todayKey = now.toISOString().slice(0, 10);
  const storageKey = `${MORNING_NOTIFIED_KEY_PREFIX}${todayKey}`;
  const alreadyNotifiedToday = localStorage.getItem(storageKey);

  if (alreadyNotifiedToday) {
    return null;
  }

  const pending = expenses.filter((e) => e.status === 'pending');
  if (pending.length === 0) {
    return null;
  }

  localStorage.setItem(storageKey, 'true');
  const pendingTotal = pending.reduce((sum, e) => sum + e.amount, 0);
  return notifyMorningReminder(pending.length, pendingTotal);
}
