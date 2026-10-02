// Contas em Dia Service Worker - Background Notifications & PWA
const CACHE_NAME = 'contas-em-dia-v2';
const DB_NAME = 'contas_em_dia_bg_db';
const DB_VERSION = 1;
const STORE_NAME = 'pending_bills';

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

// Background check for upcoming due bills (even when app is closed)
async function checkDueBillsInBackground() {
  const bills = await getBillsFromDB();
  if (!bills || bills.length === 0) return;

  const todayKey = new Date().toISOString().slice(0, 10);

  for (const bill of bills) {
    if (bill.status === 'paid') continue;
    const days = calculateDaysUntil(bill.dueDate);

    // If exactly 3 days away, notify!
    if (days === 3) {
      const tag = `due-3days-${bill.id}-${todayKey}`;
      await self.registration.showNotification(`⏰ Falta 3 dias para vencer: ${bill.description}`, {
        body: `A conta "${bill.description}" no valor de ${formatMoney(bill.amount)} vence em 3 dias (${formatDateBR(bill.dueDate)}). Toque para abrir o app!`,
        icon: '/app-logo.jpg',
        badge: '/app-logo.jpg',
        tag: tag,
        vibrate: [200, 100, 200],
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
      // Initial check on activation
      checkDueBillsInBackground(),
    ])
  );
});

// Periodic Sync (Runs periodically in background on Chromium / Android PWA even when closed)
self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'check-due-bills') {
    event.waitUntil(checkDueBillsInBackground());
  }
});

// Background Sync (Runs when connection is restored or on background wake)
self.addEventListener('sync', (event) => {
  if (event.tag === 'check-due-bills-sync') {
    event.waitUntil(checkDueBillsInBackground());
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
        icon: data.icon || '/app-logo.jpg',
        badge: '/app-logo.jpg',
        vibrate: [200, 100, 200],
        data: data.url || '/',
        tag: data.tag || `push-${Date.now()}`,
      };
      event.waitUntil(self.registration.showNotification(title, options));
    } catch {
      const title = '🔔 Contas em Dia';
      const options = {
        body: event.data.text(),
        icon: '/app-logo.jpg',
        badge: '/app-logo.jpg',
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
      icon: '/app-logo.jpg',
      badge: '/app-logo.jpg',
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
  }
});
