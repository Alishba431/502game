// firebase.js — connects the app to Cloud Firestore (bonus task).
//
// The keys come from environment variables in a `.env` file (see .env.example).
// Expo makes any variable starting with EXPO_PUBLIC_ available in the app.
// If the keys are missing, `db` stays null and the app keeps history on the device only.
import { initializeApp, getApps } from 'firebase/app';
import { initializeFirestore, getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

export const isFirebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId);

let db = null;
if (isFirebaseConfigured) {
  try {
    const firstInit = getApps().length === 0;
    const app = firstInit ? initializeApp(firebaseConfig) : getApps()[0];
    // Long-polling auto-detection makes Firestore reliable on React Native networks.
    db = firstInit ? initializeFirestore(app, { experimentalAutoDetectLongPolling: true }) : getFirestore(app);
  } catch (e) {
    console.warn('Firebase could not start, using on-device history only:', e?.message);
    db = null;
  }
}

export { db };
