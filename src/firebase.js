/**
 * @project Seenly Social (Dencewance) Open Source Client
 * @license GPL-3.0
 * @copyright (c) 2026 Microbytes / Seenly Social.
 * @notice The core backend services, algorithms, and databases are proprietary.
 * This client is designed to interface exclusively with the official Seenly infrastructure.
 */

import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth, initializeAuth, browserLocalPersistence, indexedDBLocalPersistence, browserSessionPersistence, inMemoryPersistence, browserPopupRedirectResolver, GoogleAuthProvider, PhoneAuthProvider } from "firebase/auth";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyBa-APf7WF-UELWwz7THC9yxx46fvIzHb8",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "seenlysocial.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "seenlysocial",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "seenlysocial.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "1085904681068",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:1085904681068:web:d51785d0466d1c28808049"
};

let app;
let auth;
let isConfigured = false;

if (firebaseConfig.apiKey && firebaseConfig.apiKey !== "YOUR_FIREBASE_API_KEY") {
  try {
    if (getApps().length === 0) {
      app = initializeApp(firebaseConfig);
      try {
        auth = initializeAuth(app, { 
          persistence: [indexedDBLocalPersistence, browserLocalPersistence, browserSessionPersistence, inMemoryPersistence],
          popupRedirectResolver: browserPopupRedirectResolver
        });
      } catch(initAuthErr) {
        auth = getAuth(app);
      }
    } else {
      app = getApp();
      auth = getAuth(app);
    }
    isConfigured = true;
    console.log("🔥 Firebase initialized successfully with persistent session!");
  } catch (error) {
    console.error("🔥 Firebase init error:", error);
  }
}

export { auth, GoogleAuthProvider, PhoneAuthProvider, isConfigured };
