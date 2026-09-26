importScripts('https://www.gstatic.com/firebasejs/9.22.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/9.22.1/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: "AIzaSyB-Wcz12dca3OZY2km_83ZDUXGYbRr24gQ",
  authDomain: "gen-lang-client-0247273814.firebaseapp.com",
  projectId: "gen-lang-client-0247273814",
  storageBucket: "gen-lang-client-0247273814.firebasestorage.app",
  messagingSenderId: "747237070536",
  appId: "1:747237070536:web:67c84d6e7c7c7cc4ba77fd"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  console.log('[firebase-messaging-sw.js] Received background message ', payload);
  const notificationTitle = payload.notification.title;
  const notificationOptions = {
    body: payload.notification.body,
    icon: '/favicon.ico'
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});
