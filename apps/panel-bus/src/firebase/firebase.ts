// src/firebase/firebase.ts
// La configuración de Firebase se lee de variables de entorno (ver .env.example):
// nunca se escribe en el código.
import { getAnalytics } from 'firebase/analytics';
import { initializeApp } from 'firebase/app';
import { getMessaging } from 'firebase/messaging';

export const firebaseConfig = {
  apiKey: import.meta.env.VITE_API_KEY,
  authDomain: import.meta.env.VITE_AUTH_DOMAIN,
  databaseURL: import.meta.env.VITE_DATABASE_URL,
  projectId: import.meta.env.VITE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_APP_ID,
  measurementId: import.meta.env.VITE_MEASUREMENT_ID,
};

const app = initializeApp(firebaseConfig);

// getAnalytics puede fallar en SSR o si está bloqueado por un adblocker
if (firebaseConfig.measurementId) {
  try {
    getAnalytics(app);
  } catch (e) {
    console.warn('Analytics no disponible:', e);
  }
}

export const messaging = getMessaging(app);
export default app;
