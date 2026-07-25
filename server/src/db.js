import bcrypt from 'bcryptjs';
import { createClient } from '@supabase/supabase-js';
import ws from 'ws';

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://bpjqyonuxemikswnakki.supabase.co';
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || '';

export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    persistSession: false
  },
  realtime: {
    websocket: ws
  }
});

export let useOfflineFallback = false; 

// Mock ID utility to match Appwrite's interface
export const ID = {
  unique: () => Math.random().toString(36).substring(2, 12) + Math.random().toString(36).substring(2, 12)
};

// Generic database helpers to query the collections table in Supabase
async function getDocs(collectionName) {
  const { data, error } = await supabase
    .from('collections')
    .select('document')
    .eq('collection_name', collectionName);
  
  if (error) {
    console.error(`Error loading collections for ${collectionName}:`, error);
    return [];
  }
  return data ? data.map(row => row.document) : [];
}

async function writeDoc(id, collectionName, document) {
  const { error } = await supabase
    .from('collections')
    .upsert({
      id: id,
      collection_name: collectionName,
      document: document,
      updated_at: new Date().toISOString()
    });
  
  if (error) {
    console.error(`Error writing document ${id} to ${collectionName}:`, error);
    throw error;
  }
}

async function deleteDoc(id) {
  const { error } = await supabase
    .from('collections')
    .delete()
    .eq('id', id);
  
  if (error) {
    console.error(`Error deleting document ${id}:`, error);
    throw error;
  }
}

export const mapFallbackDoc = (doc) => {
  if (!doc) return null;
  const id = doc.id || doc._id || doc.$id || Math.random().toString(36).substring(2, 11);
  return {
    ...doc,
    $id: id,
    _id: id,
    id: id,
    $createdAt: doc.created_at || doc.$createdAt || new Date().toISOString(),
    $updatedAt: doc.updated_at || doc.$updatedAt || new Date().toISOString(),
  };
};

const matchesQuery = (doc, query) => {
  if (!query || Object.keys(query).length === 0) return true;
  
  for (const [k, v] of Object.entries(query)) {
    if (k === '$or' && Array.isArray(v)) {
      const matched = v.some(subQuery => matchesQuery(doc, subQuery));
      if (!matched) return false;
    } else if (k !== '$or') {
      const field = normalizeFieldName(k);
      const val = doc[field];
      
      if (v instanceof RegExp) {
        if (!val || !v.test(String(val))) return false;
      } else if (Array.isArray(v)) {
        if (!v.includes(val)) return false;
      } else if (typeof v === 'object' && v !== null) {
        if (v.$in && Array.isArray(v.$in)) {
          if (!v.$in.includes(val)) return false;
        }
        if (v.$regex) {
          const regex = new RegExp(v.$regex, v.$options || '');
          if (!val || !regex.test(String(val))) return false;
        }
      } else {
        if (val !== v) return false;
      }
    }
  }
  return true;
};

const timestampNow = () => new Date().toISOString();

const normalizeFieldName = (key) => {
  if (key === '$createdAt') return 'created_at';
  if (key === '$updatedAt') return 'updated_at';
  return key;
};

const normalizeSettingsPayload = (payload = {}) => {
  const next = { ...payload };
  const campaign = next.campaign && typeof next.campaign === 'object' ? next.campaign : null;

  if (campaign) {
    next.campaign_enabled = campaign.enabled ?? false;
    next.campaign_mode = campaign.mode ?? 'banner';
    next.campaign_title = campaign.title ?? '';
    next.campaign_subtitle = campaign.subtitle ?? '';
    next.campaign_description = campaign.description ?? '';
    next.campaign_ctaText = campaign.ctaText ?? '';
    next.campaign_ctaUrl = campaign.ctaUrl ?? '';
    next.campaign_mediaType = campaign.mediaType ?? 'none';
    next.campaign_mediaUrl = campaign.mediaUrl ?? '';
    next.campaign_startAt = campaign.startAt ?? '';
    next.campaign_endAt = campaign.endAt ?? '';
    next.campaign_dismissHours = campaign.dismissHours ?? 24;
    next.campaign_allowDismiss = campaign.allowDismiss ?? true;
    next.campaign_openInNewTab = campaign.openInNewTab ?? true;
    delete next.campaign;
  }

  return next;
};

const normalizePayloadValues = (value) => {
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(normalizePayloadValues).filter((entry) => entry !== undefined);
  if (!value || typeof value !== 'object') return value;

  return Object.fromEntries(
    Object.entries(value)
      .map(([key, entry]) => [key, normalizePayloadValues(entry)])
      .filter(([, entry]) => entry !== undefined)
  );
};

const stripDocumentMeta = (doc) => {
  const payload = { ...doc };
  delete payload._id;
  delete payload.id;
  delete payload.toJSON;
  delete payload.save;
  delete payload.deleteOne;
  delete payload.select;
  delete payload.lean;
  delete payload.$id;
  delete payload.$collectionId;
  delete payload.$databaseId;
  delete payload.$createdAt;
  delete payload.$updatedAt;
  delete payload.$permissions;
  return payload;
};

const buildSettingsDocument = (doc) => {
  const mapped = toDocument(doc);
  if (!mapped) return null;

  mapped.campaign = {
    enabled: mapped.campaign_enabled ?? false,
    mode: mapped.campaign_mode ?? 'banner',
    title: mapped.campaign_title ?? '',
    subtitle: mapped.campaign_subtitle ?? '',
    description: mapped.campaign_description ?? '',
    ctaText: mapped.campaign_ctaText ?? '',
    ctaUrl: mapped.campaign_ctaUrl ?? '',
    mediaType: mapped.campaign_mediaType ?? 'none',
    mediaUrl: mapped.campaign_mediaUrl ?? '',
    startAt: mapped.campaign_startAt ?? '',
    endAt: mapped.campaign_endAt ?? '',
    dismissHours: mapped.campaign_dismissHours ?? 24,
    allowDismiss: mapped.campaign_allowDismiss ?? true,
    openInNewTab: mapped.campaign_openInNewTab ?? true,
  };

  return mapped;
};

const prepareCreatePayload = (collectionId, data) => {
  let payload = stripDocumentMeta(data);
  if (collectionId === 'settings') payload = normalizeSettingsPayload(payload);
  payload = normalizePayloadValues(payload);
  const now = timestampNow();
  payload.created_at = payload.created_at || now;
  payload.updated_at = payload.updated_at || now;
  return payload;
};

const prepareUpdatePayload = (collectionId, data) => {
  let payload = stripDocumentMeta(data);
  if (collectionId === 'settings') payload = normalizeSettingsPayload(payload);
  payload = normalizePayloadValues(payload);
  payload.updated_at = timestampNow();
  if (!payload.created_at && data?.created_at) payload.created_at = data.created_at;
  return payload;
};

const toDocument = (doc) => {
  if (!doc) return null;
  return {
    ...doc,
    _id: doc.id || doc._id || doc.$id,
    id: doc.id || doc._id || doc.$id,
    $id: doc.id || doc._id || doc.$id,
    created_at: doc.created_at ?? doc.$createdAt,
    updated_at: doc.updated_at ?? doc.$updatedAt,
    toJSON: function () {
      const payload = stripDocumentMeta(this);
      payload.id = this.id || this._id || this.$id;
      return payload;
    }
  };
};

const attachDocumentMethods = (collectionId, doc) => {
  if (!doc) return null;
  doc.save = async () => {
    const payload = prepareUpdatePayload(collectionId, doc);
    const updatedDoc = { ...doc, ...payload, updated_at: new Date().toISOString() };
    await writeDoc(doc.$id, collectionId, updatedDoc);
  };
  doc.deleteOne = async () => {
    await deleteDoc(doc.$id);
    return true;
  };
  doc.select = () => doc;
  doc.lean = () => doc;
  return doc;
};

class Model {
  constructor(collectionId) {
    this.collectionId = collectionId;
  }

  _map(doc) {
    const mapped = this.collectionId === 'settings' ? buildSettingsDocument(doc) : toDocument(doc);
    return attachDocumentMethods(this.collectionId, mapped);
  }

  async findOne(query = {}) {
    const list = await getDocs(this.collectionId);
    for (const doc of list) {
      const mapped = mapFallbackDoc(doc);
      if (matchesQuery(mapped, query)) {
        return this._map(mapped);
      }
    }
    return null;
  }

  async findById(id) {
    if (!id) return null;
    const list = await getDocs(this.collectionId);
    const found = list.find(item => item.id === id || item._id === id || item.$id === id);
    return found ? this._map(mapFallbackDoc(found)) : null;
  }

  find(query = {}) {
    const that = this;
    const qBuilder = {
      _limit: null,
      _sort: null,
      _skip: null,
      select: function() { return this; },
      sort: function(conf) { this._sort = conf; return this; },
      limit: function(l) { this._limit = l; return this; },
      skip: function(s) { this._skip = s; return this; },
      lean: function() { return this; },
      then: async function(resolve, reject) {
        try {
          let list = (await getDocs(that.collectionId)).map(mapFallbackDoc);
          if (query && typeof query === 'object') {
            list = list.filter(doc => matchesQuery(doc, query));
          }
          if (this._sort) {
            const sortFields = Object.entries(this._sort);
            list.sort((a, b) => {
              for (const [key, dir] of sortFields) {
                const field = normalizeFieldName(key);
                const valA = a[field];
                const valB = b[field];
                if (valA < valB) return dir === -1 || dir === 'desc' ? 1 : -1;
                if (valA > valB) return dir === -1 || dir === 'desc' ? -1 : 1;
              }
              return 0;
            });
          } else {
            list.sort((a, b) => {
              const timeA = new Date(a.created_at || a.$createdAt || 0).getTime();
              const timeB = new Date(b.created_at || b.$createdAt || 0).getTime();
              return timeB - timeA;
            });
          }
          const skip = this._skip || 0;
          const limit = this._limit || list.length;
          const sliced = list.slice(skip, skip + limit);
          resolve(sliced.map(d => that._map(d)));
        } catch (err) {
          if (reject) reject(err);
        }
      }
    };
    return qBuilder;
  }

  async search(fields = [], value = '', options = {}) {
    const searchTerm = typeof value === 'string' ? value.toLowerCase().trim() : '';
    if (searchTerm.length < 3 || !Array.isArray(fields) || fields.length === 0) {
      return [];
    }
    let list = (await getDocs(this.collectionId)).map(mapFallbackDoc);
    list = list.filter(doc => {
      return fields.some(field => {
        const val = doc[normalizeFieldName(field)];
        return val && String(val).toLowerCase().includes(searchTerm);
      });
    });
    if (options.sort) {
      const sortFields = Object.entries(options.sort);
      list.sort((a, b) => {
        for (const [key, dir] of sortFields) {
          const field = normalizeFieldName(key);
          const valA = a[field];
          const valB = b[field];
          if (valA < valB) return dir === -1 || dir === 'desc' ? 1 : -1;
          if (valA > valB) return dir === -1 || dir === 'desc' ? -1 : 1;
        }
        return 0;
      });
    }
    const limit = Math.min(Number(options.limit) || 20, 100);
    const sliced = list.slice(0, limit);
    return sliced.map(doc => this._map(doc));
  }

  async findByIdAndUpdate(id, data, opts) {
    const list = (await getDocs(this.collectionId)).map(mapFallbackDoc);
    const idx = list.findIndex(item => item.id === id || item._id === id || item.$id === id);
    if (idx === -1) return null;

    let doc = list[idx];
    let mergedPayload = stripDocumentMeta(doc);
    if (this.collectionId === 'settings') mergedPayload = normalizeSettingsPayload(mergedPayload);

    let payload = { ...data };
    if (payload.$set && typeof payload.$set === 'object') {
      Object.assign(mergedPayload, payload.$set);
    }
    if (payload.$inc && typeof payload.$inc === 'object') {
      for (const [field, amount] of Object.entries(payload.$inc)) {
        mergedPayload[field] = Number(mergedPayload[field] || 0) + Number(amount || 0);
      }
    }
    if (payload.$addToSet && typeof payload.$addToSet === 'object') {
      for (const [field, value] of Object.entries(payload.$addToSet)) {
        const currentValues = Array.isArray(mergedPayload[field]) ? [...mergedPayload[field]] : [];
        const valuesToAdd = Array.isArray(value) ? value : [value];
        for (const item of valuesToAdd) {
          if (!currentValues.includes(item)) currentValues.push(item);
        }
        mergedPayload[field] = currentValues;
      }
    }
    if (payload.$unset && typeof payload.$unset === 'object') {
      for (const field of Object.keys(payload.$unset)) {
        delete mergedPayload[field];
      }
    }
    for (const [field, value] of Object.entries(payload)) {
      if (field.startsWith('$')) continue;
      mergedPayload[field] = value;
    }

    const now = new Date().toISOString();
    const updatedDoc = {
      ...doc,
      ...mergedPayload,
      updated_at: now,
    };

    await writeDoc(id, this.collectionId, updatedDoc);
    return this._map(updatedDoc);
  }

  async findOneAndUpdate(query, data) {
    const doc = await this.findOne(query);
    if (!doc) return null;
    return this.findByIdAndUpdate(doc.$id, data);
  }

  async findByIdAndDelete(id) {
    if (!id) return false;
    await deleteDoc(id);
    return true;
  }

  async deleteMany(query) {
    try {
      const docs = await this.find(query);
      let count = 0;
      for (const doc of docs) {
        if (doc) {
          await deleteDoc(doc.$id);
          count++;
        }
      }
      return { deletedCount: count };
    } catch (err) {
      console.error('deleteMany error:', err);
      return { deletedCount: 0 };
    }
  }

  async create(data) {
    const payload = prepareCreatePayload(this.collectionId, data);
    const newId = data.id || data._id || data.$id || ID.unique();
    const doc = {
      ...payload,
      $id: newId,
      _id: newId,
      id: newId,
      $createdAt: payload.created_at || new Date().toISOString(),
      $updatedAt: payload.updated_at || new Date().toISOString(),
    };

    if (this.collectionId === 'news' || this.collectionId === 'reels') {
      if (!doc.published_at) doc.published_at = new Date().toISOString();
      if (doc.views === undefined) doc.views = 0;
    }

    await writeDoc(newId, this.collectionId, doc);
    return this._map(doc);
  }

  async aggregate(pipes) {
    const list = (await getDocs(this.collectionId)).map(mapFallbackDoc);
    const tagsObj = {};
    list.forEach(d => {
      if (d.tags && Array.isArray(d.tags)) {
        d.tags.forEach(t => {
          tagsObj[t] = (tagsObj[t] || 0) + 1;
        });
      }
    });
    return Object.entries(tagsObj).sort((a,b) => b[1] - a[1]).slice(0, 10).map(kv => ({ _id: kv[0], count: kv[1] }));
  }
}

export const Admin = new Model('admins');
export const News = new Model('news');
export const Reel = new Model('reels');
export const Status = new Model('status');
export const SiteSettings = new Model('settings');
export const ReelComment = new Model('comments');
export const SavedReel = new Model('saved_reels');
export const UserProfile = new Model('profiles');
export const Report = new Model('reports');
export const AnalyticsEvent = new Model('analytics_events');
export const AnalyticsError = new Model('analytics_errors');
export const DeveloperReport = new Model('developer_reports');
export const Pyq = new Model('pyq');
export const Interaction = new Model('interactions');
export const Follow = new Model('follows');
export const MusicTrack = new Model('music_tracks');
export const VisitLog = new Model('visit_logs');
export const ReservedUsername = new Model('reserved_usernames');

export const initDb = async () => {
  console.log('🚀 Supabase DB Wrapper initialized successfully!');

  // Preetam's testing details
  const preetamId = '69d663c300013ae31bb4';
  const preetamName = 'Preetam Singh Yadav ';
  const preetamHandle = 'vipno1official';
  const preetamEmail = 'vipno1official@gmail.com';

  try {
    const existingAdmin = await Admin.findOne({ email: preetamEmail });
    if (!existingAdmin) {
      console.log('No Preetam admin found in Supabase, seeding...');
      await Admin.create({
        name: preetamName,
        email: preetamEmail,
        password_hash: "$2a$10$WLOxEmru4/v2RFpMp1XyBuB.lwFbBIu/ikRFb.Ulct9/b9B5Ffj7q", // admin123
        role: "superadmin",
        status: "active",
        bio: "Admin of DenceWance",
        avatar_url: "https://pub-f318f227f2464969905ca4cee570d998.r2.dev/users/avatars/1784517782444-873386971.png",
        id: preetamId,
        username: preetamHandle,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });
      console.log('✅ Default superadmin configured in Supabase');
    }
  } catch (error) {
    console.error('Error in Supabase initDb:', error);
  }
};
