// OPTM Patient App — Firebase client (Auth + Firestore)
// Initialize once and share across the app.
//
// Config values come from Vite env (VITE_FIREBASE_*). Copy .env.example to
// .env.local and fill in the values from Firebase Console >
// Project Settings > General > Your apps > (your web app) > Config.
//
// The module loads defensively: if Firebase isn't configured yet, auth/db are
// null and the app keeps working with localStorage until the user supplies
// config and signs in.

import { initializeApp } from 'firebase/app';
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

let app;
try {
  const hasConfig = Object.values(firebaseConfig).every((v) => v);
  app = hasConfig ? initializeApp(firebaseConfig) : null;
} catch (e) {
  console.warn('[Firebase] Initialization failed; Auth/Firestore disabled.', e);
  app = null;
}

export const auth = app ? getAuth(app) : null;
export const db = app ? getFirestore(app) : null;
export const isConfigured = !!app;

// Auth helpers (email/password) — no-ops when Firebase isn't configured.
export function signUp(email, password) {
  if (!auth) throw new Error('Firebase is not configured. Set VITE_FIREBASE_* env vars.');
  return createUserWithEmailAndPassword(auth, email, password);
}

export function signIn(email, password) {
  if (!auth) throw new Error('Firebase is not configured. Set VITE_FIREBASE_* env vars.');
  return signInWithEmailAndPassword(auth, email, password);
}

export function logOut() {
  if (!auth) throw new Error('Firebase is not configured. Set VITE_FIREBASE_* env vars.');
  return signOut(auth);
}

export function onAuthState(listener) {
  if (!auth) {
    listener(null);
    return () => {};
  }
  return onAuthStateChanged(auth, listener);
}

export default app;
