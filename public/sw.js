// Contas em Dia Service Worker - Background Notifications & Lock Screen Alerts
const CACHE_NAME = 'contas-em-dia-v3';
const DB_NAME = 'contas_em_dia_bg_db';
const DB_VERSION = 1;
const STORE_NAME = 'pending_bills';

// 20 Morning reminder phrases for background lock screen delivery
const SW_MORNING_PHRASES = [
  '☕ Bom dia! Café tomado e contas organizadas: comece o dia no controle total!',
  '☀️ Bom dia! Mais um dia para vencer suas metas financeiras com o Contas em Dia!',
  '🌅 Bom dia! Nada melhor do que começar a manhã com a tranquilidade de quem planeja!',
  '🥐 Bom dia! Pão quente na mesa e boletos em dia: a verdadeira definição de paz!',
  '✨ Bom dia! Dê uma olhadinha nas contas do dia e liquide tudo com tranquilidade!',
  '🌤️ Bom dia! Acordou disposto? Aproveite a energia para zerar as pendências de hoje!',
  '🚀 Bom dia! Quem organiza as finanças cedo não passa aperto no fim do mês!',
  '🌞 Bom dia! Mais um dia novinho em folha para mostrar quem manda no seu dinheiro!',
  '💪 Bom dia! Respire fundo, foco na disciplina e um ótimo dia produtivo!',
  '🌻 Bom dia! Que o seu dia seja leve, produtivo e com todas as contas no verde!',
];

// Helper to open IndexedDB in Service Worker
function openBillsDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// Store pending bills into IndexedDB
async function saveBillsToDB(bills) {
  try {
    const db = await openBillsDB();
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.clear();
    for (const b of bills) {
      store.put(b);
    }
    return new Promise((resolve) => {
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
  } catch (err) {
    return false;
  }
}

// Read pending bills from IndexedDB
async function getBillsFromDB() {
  try {
    const db = await openBillsDB();
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const request = store.getAll();
    return new Promise((resolve) => {
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => resolve([]);
    });
  } catch (err) {
    return [];
  }
}

// Format date to DD/MM/YYYY
function formatDateBR(dateStr) {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
  return dateStr;
}

// Check how many days until due date
function calculateDaysUntil(dueDateStr) {
  if (!dueDateStr) return 999;
  const parts = dueDateStr.split('-').map(Number);
  if (parts.length !== 3) return 999;
  const due = new Date(parts[0], parts[1] - 1, parts[2]);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffTime = due.getTime() - today.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

// Format BRL
function formatMoney(amount) {
  try {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(amount || 0);
  } catch {
    return `R$ ${(amount || 0).toFixed(2)}`;
  }
}

// Morning greeting check even when app is closed / screen is locked
let lastMorningNotifiedDate = '';
async function checkMorningGreetingInBackground() {
  const now = new Date();
  const hour = now.getHours();
  const todayKey = now.toISOString().slice(0, 10);

  // Only trigger in the morning between 6:00 and 11:30
  if (hour < 6 || hour >= 12) return;
  if (lastMorningNotifiedDate === todayKey) return;

  const bills = await getBillsFromDB();
  const pending = bills.filter((b) => b.status === 'pending');
  const pendingCount = pending.length;
  const pendingTotal = pending.reduce((sum, b) => sum + (Number(b.amount) || 0), 0);

  const phraseIndex = Math.floor(Math.random() * SW_MORNING_PHRASES.length);
  const phrase = SW_MORNING_PHRASES[phraseIndex];

  let title = '☀️ Bom Dia! Lembrete do Contas em Dia';
  let body = phrase;

  if (pendingCount > 0) {
    title = `☀️ Bom Dia! Você tem ${pendingCount} conta${pendingCount > 1 ? 's' : ''} a pagar`;
    body = `${phrase}\nTotal pendente: ${formatMoney(pendingTotal)}. Toque para conferir!`;
  }

  lastMorningNotifiedDate = todayKey;

  await self.registration.showNotification(title, {
    body,
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    tag: `morning-reminder-${todayKey}`,
    renotify: true,
    requireInteraction: true, // Crucial: Keeps notification persistent on phone lock screen!
    silent: false,
    vibrate: [300, 100, 300, 100, 300], // Vibration pattern on mobile lock screen
    data: { url: '/', type: 'morning-reminder' },
  });
}

// Background check for upcoming due bills (even when screen is locked)
async function checkDueBillsInBackground() {
  const bills = await getBillsFromDB();
  if (!bills || bills.length === 0) return;

  const todayKey = new Date().toISOString().slice(0, 10);

  for (const bill of bills) {
    if (bill.status === 'paid') continue;
    const days = calculateDaysUntil(bill.dueDate);

    // If exactly 3 days away, notify on lock screen!
    if (days === 3) {
      const tag = `due-3days-${bill.id}-${todayKey}`;
      await self.registration.showNotification(`⏰ Falta 3 dias para vencer: ${bill.description}`, {
        body: `A conta "${bill.description}" no valor de ${formatMoney(bill.amount)} vence em 3 dias (${formatDateBR(bill.dueDate)}). Toque para abrir!`,
        icon: '/pwa-192x192.png',
        badge: '/pwa-192x192.png',
        tag: tag,
        renotify: true,
        requireInteraction: true,
        silent: false,
        vibrate: [300, 100, 300, 100, 300],
        data: { url: '/', billId: bill.id },
      });
    }

    // If due today (0 days)
    if (days === 0) {
      const tag = `due-today-${bill.id}-${todayKey}`;
      await self.registration.showNotification(`⚠️ VENCE HOJE: ${bill.description}`, {
        body: `Atenção: A conta "${bill.description}" de ${formatMoney(bill.amount)} vence hoje (${formatDateBR(bill.dueDate)})!`,
        icon: '/pwa-192x192.png',
        badge: '/pwa-192x192.png',
        tag: tag,
        renotify: true,
        requireInteraction: true,
        silent: false,
        vibrate: [400, 150, 400],
        data: { url: '/', billId: bill.id },
      });
    }
  }
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    Promise.all([
      self.clients.claim(),
      checkDueBillsInBackground(),
      checkMorningGreetingInBackground(),
    ])
  );

  // Set recurring background check interval in Service Worker
  setInterval(() => {
    checkDueBillsInBackground();
    checkMorningGreetingInBackground();
  }, 30 * 60 * 1000); // Every 30 minutes
});

// Periodic Sync (Runs periodically in background on Chromium / Android PWA even when phone is locked)
self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'check-due-bills' || event.tag === 'morning-reminder') {
    event.waitUntil(
      Promise.all([
        checkDueBillsInBackground(),
        checkMorningGreetingInBackground(),
      ])
    );
  }
});

// Background Sync (Runs when connection is restored or on background wake)
self.addEventListener('sync', (event) => {
  if (event.tag === 'check-due-bills-sync' || event.tag === 'morning-sync') {
    event.waitUntil(
      Promise.all([
        checkDueBillsInBackground(),
        checkMorningGreetingInBackground(),
      ])
    );
  }
});

// Handle incoming background push notifications (Push API)
self.addEventListener('push', (event) => {
  if (event.data) {
    try {
      const data = event.data.json();
      const title = data.title || '🔔 Contas em Dia';
      const options = {
        body: data.body || 'Você tem notificações pendentes em suas contas.',
        icon: '/pwa-192x192.png',
        badge: '/pwa-192x192.png',
        vibrate: [300, 100, 300, 100, 300],
        requireInteraction: true,
        renotify: true,
        silent: false,
        data: data.url || '/',
        tag: data.tag || `push-${Date.now()}`,
      };
      event.waitUntil(self.registration.showNotification(title, options));
    } catch {
      const title = '🔔 Contas em Dia';
      const options = {
        body: event.data.text(),
        icon: '/pwa-192x192.png',
        badge: '/pwa-192x192.png',
        vibrate: [300, 100, 300, 100, 300],
        requireInteraction: true,
        silent: false,
      };
      event.waitUntil(self.registration.showNotification(title, options));
    }
  }
});

// Handle notification click: focus app window or open it
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url && 'focus' in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow('/');
      }
    })
  );
});

// Message listener from React client
self.addEventListener('message', (event) => {
  if (!event.data) return;

  if (event.data.type === 'SHOW_NOTIFICATION') {
    const { title, options } = event.data;
    self.registration.showNotification(title, {
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      vibrate: [300, 100, 300, 100, 300],
      requireInteraction: true,
      renotify: true,
      silent: false,
      ...options,
    });
  } else if (event.data.type === 'SYNC_PENDING_BILLS') {
    if (Array.isArray(event.data.bills)) {
      saveBillsToDB(event.data.bills).then(() => {
        checkDueBillsInBackground();
      });
    }
  } else if (event.data.type === 'CHECK_DUE_BILLS_NOW') {
    checkDueBillsInBackground();
    checkMorningGreetingInBackground();
  } else if (event.data.type === 'SCHEDULE_LOCK_SCREEN_TEST') {
    const delay = event.data.delayMs || 5000;
    setTimeout(async () => {
      await self.registration.showNotification('☀️ Bom Dia! (Teste de Tela Bloqueada)', {
        body: '☕ Sua notificação com som e vibração está funcionando perfeitamente mesmo com a tela bloqueada!',
        icon: '/pwa-192x192.png',
        badge: '/pwa-192x192.png',
        tag: 'lockscreen-test',
        renotify: true,
        requireInteraction: true,
        silent: false,
        vibrate: [400, 150, 400, 150, 400],
        data: { url: '/', test: true },
      });
    }, delay);
  }
});
