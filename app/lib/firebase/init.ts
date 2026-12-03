import { getApps, initializeApp } from "@react-native-firebase/app";

// En Android/iOS, @react-native-firebase inicializa la app por defecto desde
// google-services.json / GoogleService-Info.plist (no versionados). Este respaldo
// en JS solo se usa si eso no ocurrió, y lee la configuración de variables de
// entorno EXPO_PUBLIC_FIREBASE_* (ver app/.env.example): nunca del código.
const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY ?? "",
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID ?? "",
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ?? "",
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? "",
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET ?? "",
  databaseURL: process.env.EXPO_PUBLIC_FIREBASE_DATABASE_URL ?? "",
};

export function initFirebase() {
  if (getApps().length > 0) return;

  if (!firebaseConfig.apiKey || !firebaseConfig.appId || !firebaseConfig.projectId) {
    console.warn(
      "Firebase no inicializado: falta google-services.json o las variables EXPO_PUBLIC_FIREBASE_*.",
    );
    return;
  }

  initializeApp(firebaseConfig);
  console.log("✅ Firebase inicializado");
}
