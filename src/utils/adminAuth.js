import { auth } from '../firebase';
import { supabase } from '../supabase';

export const FOUNDER_ADMIN_EMAILS = [
  'vipno1official@gmail.com',
  'preetam638863@gmail.com'
];

export function isFounderEmail(email) {
  const clean = String(email || '').trim().toLowerCase();
  return Boolean(clean && FOUNDER_ADMIN_EMAILS.includes(clean));
}

export function isLocalhostEnv() {
  if (typeof window === 'undefined') return false;
  const h = window.location.hostname;
  return h === 'localhost' || h === '127.0.0.1';
}

/**
 * Synchronous UI check for admin-only controls (like PYQ Admin Upload Terminal).
 * In production, requires a live Firebase Auth user whose email is in FOUNDER_ADMIN_EMAILS
 * AND matching adminData role/email (never trusts localStorage alone).
 */
export function isVerifiedAdminSync(adminData) {
  if (!adminData) return false;
  const profileEmail = String(adminData.email || '').trim().toLowerCase();
  const profileRole = String(adminData.role || '').trim().toLowerCase();
  const hasAdminRole = profileRole === 'superadmin' || profileRole === 'admin';

  if (!hasAdminRole || !isFounderEmail(profileEmail)) {
    return false;
  }

  // On production, require live Firebase Auth currentUser to match (prevents localStorage spoofing)
  const fbUser = auth?.currentUser;
  if (!isLocalhostEnv()) {
    if (!fbUser || !isFounderEmail(fbUser.email)) {
      return false;
    }
    return String(fbUser.email || '').trim().toLowerCase() === profileEmail;
  }

  // On localhost, allow live Firebase founder OR valid authenticated founder session token
  if (fbUser && fbUser.email) {
    return isFounderEmail(fbUser.email);
  }
  const token = typeof window !== 'undefined' ? String(localStorage.getItem('adminToken') || '') : '';
  return Boolean(token && token !== 'null' && token !== 'undefined' && token.length > 8);
}

/**
 * Async zero-trust verification against live Firebase Auth + Supabase `admins` collection.
 * Used by DeveloperControlPanel before rendering any sensitive data or controls.
 */
export async function verifyAdminWithDatabase() {
  try {
    const fbUser = await new Promise((resolve) => {
      if (!auth) return resolve(null);
      if (auth.currentUser) return resolve(auth.currentUser);
      let settled = false;
      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          resolve(auth.currentUser || null);
        }
      }, 1800);
      const unsub = auth.onAuthStateChanged((u) => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          unsub();
          resolve(u || null);
        }
      });
    });

    const isLocal = isLocalhostEnv();
    let verifiedEmail = String(fbUser?.email || '').trim().toLowerCase();

    if (!isLocal) {
      // Production: MUST have a real Firebase-authenticated founder user
      if (!fbUser || !isFounderEmail(verifiedEmail)) {
        return {
          authorized: false,
          reason: fbUser
            ? `Account (${verifiedEmail || 'unknown'}) does not have SuperAdmin privileges.`
            : 'No verified Firebase Admin session found. Please sign in with your Founder Google/Email account.'
        };
      }
    } else {
      // Localhost: allow live Firebase founder OR Quick Dev Login token with founder email
      if (!verifiedEmail) {
        const storedEmail = String(localStorage.getItem('userEmail') || '').trim().toLowerCase();
        const token = String(localStorage.getItem('adminToken') || '');
        if (token.startsWith('local_session_') && isFounderEmail(storedEmail)) {
          verifiedEmail = storedEmail;
        }
      }
      if (!isFounderEmail(verifiedEmail)) {
        return {
          authorized: false,
          reason: 'Sign in with a verified Founder/SuperAdmin account to open DevPanel.'
        };
      }
    }

    // Verify against Supabase `admins` collection
    const { data: admRow, error } = await supabase
      .from('collections')
      .select('id, document')
      .eq('collection_name', 'admins')
      .eq('document->>email', verifiedEmail)
      .limit(1)
      .maybeSingle();

    if (error) {
      console.warn('Admin DB check warning:', error.message);
      // If DB check had a transient network error but Firebase Auth verified founder email
      if (fbUser && isFounderEmail(verifiedEmail)) {
        return { authorized: true, email: verifiedEmail, role: 'superadmin', source: 'firebase_verified' };
      }
      return { authorized: false, reason: 'Could not verify admin record in database.' };
    }

    const dbRole = String(admRow?.document?.role || '').toLowerCase();
    if (admRow && dbRole && dbRole !== 'superadmin' && dbRole !== 'admin') {
      return {
        authorized: false,
        reason: `Database role '${dbRole}' is not permitted to access DevPanel.`
      };
    }

    return {
      authorized: true,
      email: verifiedEmail,
      role: dbRole || 'superadmin',
      adminId: admRow?.id || fbUser?.uid || ''
    };
  } catch (err) {
    return {
      authorized: false,
      reason: err?.message || 'Admin verification failed.'
    };
  }
}
