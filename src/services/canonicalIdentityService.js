import { supabase } from '../supabase';
import { isFounderEmail } from '../utils/adminAuth';

/**
 * Single Source of Truth for Seenly User Identity.
 * Resolves strictly from Supabase (email_identity_map -> admins -> profiles)
 * so legacy Render /api/profiles or provider UIDs never split or overwrite a user's username/DP.
 */
export async function resolveCanonicalUser({ uid = '', email = '', displayName = '', photoURL = '', phoneNumber = '' } = {}) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanUid = String(uid || '').trim();
  let canonicalId = '';
  let adminDoc = null;
  let mapDoc = null;

  try {
    // 1. Email-first lookup in email_identity_map
    if (cleanEmail) {
      const { data: mapRow } = await supabase
        .from('collections')
        .select('document')
        .eq('collection_name', 'email_identity_map')
        .eq('id', `email_${cleanEmail}`)
        .maybeSingle();

      if (mapRow?.document) {
        mapDoc = mapRow.document;
        canonicalId = String(mapRow.document.canonical_user_id || '').trim();
      }
    }

    // 2. Fetch canonical admin/user document by canonicalId
    if (canonicalId) {
      const { data: admRow } = await supabase
        .from('collections')
        .select('id, document')
        .eq('collection_name', 'admins')
        .eq('id', canonicalId)
        .maybeSingle();
      if (admRow?.document) {
        adminDoc = { ...admRow.document, id: admRow.id, _id: admRow.id };
      }
    }

    // 3. Fallback: search admins by email, then by uid
    if (!adminDoc && cleanEmail) {
      const { data: admByEmail } = await supabase
        .from('collections')
        .select('id, document')
        .eq('collection_name', 'admins')
        .eq('document->>email', cleanEmail)
        .limit(1)
        .maybeSingle();
      if (admByEmail?.document) {
        canonicalId = admByEmail.id;
        adminDoc = { ...admByEmail.document, id: admByEmail.id, _id: admByEmail.id };
      }
    }

    if (!adminDoc && cleanUid) {
      const { data: admByUid } = await supabase
        .from('collections')
        .select('id, document')
        .eq('collection_name', 'admins')
        .eq('id', cleanUid)
        .maybeSingle();
      if (admByUid?.document) {
        canonicalId = admByUid.id;
        adminDoc = { ...admByUid.document, id: admByUid.id, _id: admByUid.id };
      }
    }

    // 4. Merge authoritative fields from profiles table for the same canonicalId
    const targetId = canonicalId || cleanUid;
    let profileRow = null;
    if (targetId) {
      const { data: pRow } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', targetId)
        .maybeSingle();
      if (pRow) profileRow = pRow;
    }

    const isOwner = isFounderEmail(cleanEmail || adminDoc?.email);
    const resolvedName =
      adminDoc?.name ||
      profileRow?.display_name ||
      mapDoc?.name ||
      displayName ||
      (cleanEmail ? cleanEmail.split('@')[0] : 'Seenly User');

    const resolvedUsername = String(
      adminDoc?.username ||
      profileRow?.username ||
      mapDoc?.username ||
      (cleanEmail ? cleanEmail.split('@')[0] : `user_${targetId.slice(0, 6)}`)
    )
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, '');

    const resolvedAvatar =
      adminDoc?.avatar_url ||
      profileRow?.avatar_url ||
      mapDoc?.avatar_url ||
      photoURL ||
      '';

    const resolvedRole = isOwner
      ? 'superadmin'
      : (adminDoc?.role || mapDoc?.role || 'user');

    const finalProfile = {
      ...(adminDoc || {}),
      id: targetId,
      _id: targetId,
      uid: targetId,
      email: cleanEmail || adminDoc?.email || mapDoc?.email || '',
      phoneNumber: phoneNumber || adminDoc?.phoneNumber || '',
      name: resolvedName,
      username: resolvedUsername,
      avatar_url: resolvedAvatar,
      role: resolvedRole,
      bio: adminDoc?.bio || (isOwner ? 'Creator & Founder of Seenly Social' : '')
    };

    // 5. Ensure email_identity_map is locked to this canonical profile
    if (cleanEmail && targetId) {
      const nowIso = new Date().toISOString();
      try {
        await supabase.from('collections').upsert(
          [
            {
              id: `email_${cleanEmail}`,
              collection_name: 'email_identity_map',
              document: {
                email: cleanEmail,
                canonical_user_id: targetId,
                username: finalProfile.username,
                name: finalProfile.name,
                avatar_url: finalProfile.avatar_url,
                role: finalProfile.role,
                updated_at: nowIso
              },
              updated_at: nowIso
            }
          ],
          { onConflict: 'id' }
        );
      } catch (_) {}
    }

    return finalProfile;
  } catch (err) {
    console.warn('resolveCanonicalUser fallback:', err);
    return null;
  }
}

/**
 * Atomically syncs username/name/avatar updates across admins, profiles, and email_identity_map
 * so no stale table ever serves an old username.
 */
export async function syncCanonicalUserFields(userId, fields = {}) {
  const id = String(userId || '').trim();
  if (!id) return;
  const nowIso = new Date().toISOString();
  const cleanEmail = String(fields.email || '').trim().toLowerCase();

  try {
    const { data: existingAdm } = await supabase
      .from('collections')
      .select('document')
      .eq('collection_name', 'admins')
      .eq('id', id)
      .maybeSingle();

    const mergedDoc = {
      ...(existingAdm?.document || {}),
      ...fields,
      id,
      updated_at: nowIso
    };

    await supabase.from('collections').upsert(
      [{ id, collection_name: 'admins', document: mergedDoc, updated_at: nowIso }],
      { onConflict: 'id' }
    );

    await supabase.from('profiles').upsert(
      [
        {
          id,
          username: mergedDoc.username,
          display_name: mergedDoc.name,
          avatar_url: mergedDoc.avatar_url || '',
          last_seen: nowIso
        }
      ],
      { onConflict: 'id' }
    );

    const emailToSync = cleanEmail || String(mergedDoc.email || '').trim().toLowerCase();
    if (emailToSync) {
      await supabase.from('collections').upsert(
        [
          {
            id: `email_${emailToSync}`,
            collection_name: 'email_identity_map',
            document: {
              email: emailToSync,
              canonical_user_id: id,
              username: mergedDoc.username,
              name: mergedDoc.name,
              avatar_url: mergedDoc.avatar_url || '',
              role: mergedDoc.role || 'user',
              updated_at: nowIso
            },
            updated_at: nowIso
          }
        ],
        { onConflict: 'id' }
      );
    }
  } catch (err) {
    console.warn('syncCanonicalUserFields notice:', err);
  }
}
