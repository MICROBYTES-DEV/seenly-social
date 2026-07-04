import { initializeApp, getApps } from "firebase/app";
import { getAuth, GoogleAuthProvider, PhoneAuthProvider } from "firebase/auth";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyCCrGKUI4VFHtKxMoPlL2YBEWmiqBnD5ak",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "yduvanshibalak.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "yduvanshibalak",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "yduvanshibalak.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "627601579485",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:627601579485:web:7a7f1585953de65c35aa34"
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
    } else {
      app = getApps()[0];
    }
    auth = getAuth(app);
    isConfigured = true;
    console.log("🔥 Firebase initialized successfully!");
  } catch (error) {
    console.error("🔥 Firebase initialization failed:", error);
  }
} else {
  console.log("🔥 Firebase: API Key not found. Falling back to Auth Simulator Mode.");
}

export { auth, GoogleAuthProvider, PhoneAuthProvider, isConfigured };
