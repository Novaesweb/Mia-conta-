import { getToken } from 'firebase/messaging';
import { messaging } from './firebase';

const VAPID_KEY = 'BOhlSFKOfkOGMZBptteWB6ZAda_3OYoLr-TwKLcnTHt3IhZdVE2LLvMOqOYPXirXkup2n2p0orbRKVgBx7-sXxY';

export async function requestNotificationPermission() {
  try {
    const messagingInstance = await messaging();
    if (!messagingInstance) {
      console.warn('Messaging not supported in this browser');
      return null;
    }

    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      const token = await getToken(messagingInstance, {
        vapidKey: VAPID_KEY
      });
      console.log('FCM Token:', token);
      // Here you would typically send the token to your server or save it to Firestore
      return token;
    } else {
      console.warn('Notification permission denied');
      return null;
    }
  } catch (error) {
    console.error('Error requesting notification permission:', error);
    return null;
  }
}
