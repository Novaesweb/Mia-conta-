import { Expense } from '../types';
import { formatBRL } from './constants';

const NOTIFIED_STORAGE_KEY_PREFIX = 'contas_notified_due_v1_';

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

// Generate pleasant synthesized Web Audio chime (no external MP3 needed)
export function playNotificationSound(type: 'success' | 'alert' = 'success') {
  try {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();

    if (type === 'success') {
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

// Request Browser Notification Permission
export async function requestBrowserNotificationPermission(): Promise<NotificationPermission> {
  if (!('Notification' in window)) {
    return 'denied';
  }
  try {
    const permission = await Notification.requestPermission();
    return permission;
  } catch {
    return 'denied';
  }
}

export function getNotificationPermissionStatus(): NotificationPermission | 'unsupported' {
  if (!('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

// Send a System Browser Notification
export function sendBrowserNotification(title: string, options?: NotificationOptions): Notification | null {
  if (!('Notification' in window)) return null;

  if (Notification.permission === 'granted') {
    try {
      return new Notification(title, {
        icon: '/favicon.ico',
        badge: '/favicon.ico',
        ...options,
      });
    } catch {
      return null;
    }
  }
  return null;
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

  let title = '✅ Nova Conta Cadastrada!';
  let body = `${params.description} no valor de ${formatBRL(params.amount)}`;
  if (params.dueDate) {
    body += ` com vencimento em ${formatDisplayDate(params.dueDate)}.`;
  }
  if (params.type === 'installment' && params.installmentsCount) {
    title = `💳 Compra Parcelada em ${params.installmentsCount}x Cadastrada!`;
  } else if (params.type === 'recurring') {
    title = '🔄 Conta Fixa Mensal Adicionada!';
  }

  sendBrowserNotification(title, {
    body,
    tag: `bill-added-${Date.now()}`,
  });
}

export interface DueReminderResult {
  dueIn3Days: Expense[];
  dueTodayOrTomorrow: Expense[];
  overdue: Expense[];
  totalUpcomingCount: number;
}

// 2. Check and get upcoming due bills, particularly those due in 3 days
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

// Trigger automatic notification when bills are due in 3 days (daily deduplicated)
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
