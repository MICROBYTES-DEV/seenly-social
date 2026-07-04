import { initializeApp, getApps } from "firebase/app";
import { getAuth, initializeAuth, browserLocalPersistence, GoogleAuthProvider, PhoneAuthProvider } from "firebase/auth";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyBa-APf7WF-UELWwz7THC9yxx46fvIzHb8",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "seenlysocial.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "seenlysocial",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "seenlysocial.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "1085904681068",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:1085904681068:web:d51785d0466d1c28808049"
};

let app = null;
let auth = null;
let isConfigured = false;

console.log("🔥 Firebase Config Loaded:", firebaseConfig);

// Only initialize if we have the API key configured
if (firebaseConfig.apiKey && firebaseConfig.apiKey !== "YOUR_FIREBASE_API_KEY") {
  try {
    if (getApps().length === 0) {
      app = initializeApp(firebaseConfig);
      // Force LocalStorage to prevent IndexedDB crash on some mobile browsers
      auth = initializeAuth(app, {
        persistence: browserLocalPersistence
      });
    } else {
      app = getApps()[0];
      auth = getAuth(app);
    }
    isConfigured = true;
    console.log("🔥 Firebase initialized successfully!");
  } catch (error) {
    console.error("🔥 Firebase initialization failed:", error);
  }
} else {
  console.log("🔥 Firebase: API Key not found. Falling back to Auth Simulator Mode.");
}

export { auth, GoogleAuthProvider, PhoneAuthProvider, isConfigured };
