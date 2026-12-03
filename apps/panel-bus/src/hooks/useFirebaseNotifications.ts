// src/hooks/useFirebaseNotifications.ts
import { useEffect, useRef } from 'react';
import { getToken, onMessage } from 'firebase/messaging';
import { firebaseConfig, messaging } from '../firebase/firebase';
import { tokenfcmwebservice } from '../services/tokenWeb.service';

const VAPID_KEY =
  'BGalnmcthFf-xgujrqKbnZlJzkMqb2mrY2-jAJaKLqvnGQxhaLpxFM9IVEooO1hvFxYJD0Ir96Yy2XVBMuQibdE';

async function registerNotifications() {
  if (!('serviceWorker' in navigator) || !('Notification' in window)) return;

  try {
    // La configuración de Firebase viaja como parámetros de la URL del SW,
    // porque public/firebase-messaging-sw.js no pasa por Vite y no puede leer import.meta.env.
    const serviceWorkerUrl = new URL('/firebase-messaging-sw.js', window.location.origin);
    serviceWorkerUrl.search = new URLSearchParams({
      apiKey: firebaseConfig.apiKey ?? '',
      authDomain: firebaseConfig.authDomain ?? '',
      projectId: firebaseConfig.projectId ?? '',
      storageBucket: firebaseConfig.storageBucket ?? '',
      messagingSenderId: firebaseConfig.messagingSenderId ?? '',
      appId: firebaseConfig.appId ?? '',
    }).toString();

    // Reutiliza el SW si ya está registrado con la misma URL, en vez de registrar otro en paralelo.
    // Si la URL cambió (versión anterior sin parámetros o configuración distinta), se vuelve a registrar.
    let registration = await navigator.serviceWorker.getRegistration('/');
    const activeUrl =
      registration?.active?.scriptURL ??
      registration?.waiting?.scriptURL ??
      registration?.installing?.scriptURL;

    if (!registration || activeUrl !== serviceWorkerUrl.href) {
      registration = await navigator.serviceWorker.register(serviceWorkerUrl.href);
    }

    // Espera a que el SW esté realmente activo antes de pedir el token
    await navigator.serviceWorker.ready;

    const permission = await Notification.requestPermission();

    if (permission !== 'granted') {
      console.warn('⚠️ Permiso de notificación denegado');
      return;
    }

    const token = await getToken(messaging, {
      vapidKey: VAPID_KEY,
      serviceWorkerRegistration: registration,
    });

    if (!token) {
      console.warn('⚠️ No se obtuvo token');
      return;
    }

    console.log('✅ Token FCM:', token);
    await tokenfcmwebservice({ fcmToken: token });
    return token;
  } catch (error) {
    console.error('❌ Error configurando notificaciones:', error);
  }
}

export function useFirebaseNotifications() {
  const initialized = useRef(false);

  useEffect(() => {
    // Evita doble ejecución en React StrictMode (dev) que puede
    // disparar dos getToken() en paralelo y abortar el primero
    if (initialized.current) return;
    initialized.current = true;

    registerNotifications();

    const unsubscribe = onMessage(messaging, (payload) => {
      console.log('📲 Notificación en primer plano:', payload);

      const notification = payload.notification;
      if (!notification) return;

      new Notification(notification.title ?? 'Nueva notificación', {
        body: notification.body,
        icon: notification.icon,
      });
    });

    return unsubscribe;
  }, []);
}
