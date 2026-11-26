import { GoogleAuthProvider, signInWithCredential } from 'firebase/auth';
import { auth, isConfigured } from '../firebase';

const GOOGLE_CLIENT_ID =
  import.meta.env.VITE_GOOGLE_CLIENT_ID ||
  '1085904681068-kmmog0078knl4seu3l030rv279elc69u.apps.googleusercontent.com';

let gsiLoadPromise = null;

function loadGoogleGsiScript() {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.google?.accounts?.id) return Promise.resolve(true);
  if (gsiLoadPromise) return gsiLoadPromise;

  gsiLoadPromise = new Promise((resolve) => {
    const existing = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(window.google?.accounts?.id)));
      existing.addEventListener('error', () => resolve(false));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(Boolean(window.google?.accounts?.id));
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });

  return gsiLoadPromise;
}

/**
 * Triggers Google One-Tap / Auto Sign-In in the browser.
 * When the user selects (or auto-selects) their Google account, signs into Firebase immediately.
 */
export async function triggerGoogleOneTap({ onUserSignedIn, onError } = {}) {
  if (!isConfigured || !auth || typeof window === 'undefined') return;
  if (window.Capacitor?.isNativePlatform?.()) return;

  const loaded = await loadGoogleGsiScript();
  if (!loaded || !window.google?.accounts?.id) return;

  try {
    window.google.accounts.id.initialize({
      client_id: GOOGLE_CLIENT_ID,
      auto_select: true,
      cancel_on_tap_outside: false,
      itp_support: true,
      use_fedcm_for_prompt: true,
      callback: async (response) => {
        try {
          if (!response?.credential) return;
          const cred = GoogleAuthProvider.credential(response.credential);
          const result = await signInWithCredential(auth, cred);
          if (result?.user && typeof onUserSignedIn === 'function') {
            await onUserSignedIn(result.user);
          }
        } catch (err) {
          console.warn('Google One-Tap signInWithCredential error:', err?.message || err);
          if (typeof onError === 'function') onError(err);
        }
      }
    });

    window.google.accounts.id.prompt();
  } catch (err) {
    console.warn('Google One-Tap prompt notice:', err?.message || err);
  }
}
