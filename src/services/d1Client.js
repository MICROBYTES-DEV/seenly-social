/**
 * @project Seenly Social
 * Drop-in Cloudflare D1 Client Adapter replacing blocked @supabase/supabase-js REST/Realtime calls.
 * Routes all database queries cleanly to `/api/db` (Cloudflare Pages Function -> D1 `seenly-db`),
 * media storage fallback calls to Cloudflare R2 (`/api/media/upload`),
 * and local/cross-tab realtime sync through BroadcastChannel + lightweight active chat polling.
 */

const DEFAULT_REMOTE_ORIGIN = 'https://www.seenly.social';
const uploadedUrlCache = new Map();
const localTableSubscribers = new Map();

function resolveDbEndpoint() {
  if (typeof window !== 'undefined' && window.location) {
    const origin = String(window.location.origin || '');
    if (origin.startsWith('http://') || origin.startsWith('https://')) {
      return `${origin}/api/db`;
    }
    return `${DEFAULT_REMOTE_ORIGIN}/api/db`;
  }
  return '/api/db';
}

function notifyTableChange(table, eventType, record) {
  const listeners = localTableSubscribers.get(table);
  const payload = {
    eventType,
    table,
    schema: 'public',
    new: eventType === 'DELETE' ? {} : (record || {}),
    old: eventType === 'DELETE' ? (record || {}) : {},
  };

  if (listeners) {
    listeners.forEach((cb) => {
      try { cb(payload); } catch (_) {}
    });
  }

  if (typeof BroadcastChannel !== 'undefined') {
    try {
      const bc = new BroadcastChannel('seenly_d1_table_changes');
      bc.postMessage(payload);
      bc.close();
    } catch (_) {}
  }
}

export class D1QueryBuilder {
  constructor(table, options = {}) {
    this.table = table;
    this._fetch = options.fetchImpl || (typeof fetch !== 'undefined' ? fetch.bind(globalThis) : null);
    this._endpoint = options.endpoint || resolveDbEndpoint();
    this._action = 'select';
    this._columns = '*';
    this._count = null;
    this._head = false;
    this._filters = [];
    this._order = [];
    this._limit = null;
    this._range = null;
    this._singleMode = null;
    this._rows = null;
    this._values = null;
    this._onConflict = '';
    this._returning = false;
    this._promise = null;
  }

  select(columns = '*', options = {}) {
    if (this._action === 'insert' || this._action === 'upsert' || this._action === 'update' || this._action === 'delete') {
      this._returning = true;
      this._columns = columns || '*';
    } else {
      this._action = 'select';
      this._columns = columns || '*';
    }
    if (options && typeof options === 'object') {
      if (options.count) this._count = options.count;
      if (options.head) this._head = Boolean(options.head);
    }
    return this;
  }

  insert(rows) {
    this._action = 'insert';
    this._rows = Array.isArray(rows) ? rows : [rows];
    return this;
  }

  upsert(rows, options = {}) {
    this._action = 'upsert';
    this._rows = Array.isArray(rows) ? rows : [rows];
    if (options?.onConflict) {
      this._onConflict = String(options.onConflict);
    }
    return this;
  }

  update(values) {
    this._action = 'update';
    this._values = values || {};
    return this;
  }

  delete() {
    this._action = 'delete';
    return this;
  }

  eq(col, val) { this._filters.push({ op: 'eq', col, val }); return this; }
  neq(col, val) { this._filters.push({ op: 'neq', col, val }); return this; }
  gt(col, val) { this._filters.push({ op: 'gt', col, val }); return this; }
  gte(col, val) { this._filters.push({ op: 'gte', col, val }); return this; }
  lt(col, val) { this._filters.push({ op: 'lt', col, val }); return this; }
  lte(col, val) { this._filters.push({ op: 'lte', col, val }); return this; }
  like(col, val) { this._filters.push({ op: 'like', col, val }); return this; }
  ilike(col, val) { this._filters.push({ op: 'ilike', col, val }); return this; }
  is(col, val) { this._filters.push({ op: 'is', col, val }); return this; }
  in(col, val) { this._filters.push({ op: 'in', col, val }); return this; }
  contains(col, val) { this._filters.push({ op: 'contains', col, val }); return this; }

  not(col, operator, val) {
    this._filters.push({ op: 'not', col, subOp: operator, val });
    return this;
  }

  filter(col, operator, val) {
    if (operator === 'in' && typeof val === 'string') {
      const cleaned = val.replace(/^\(|\)$/g, '').split(',').map((s) => s.trim()).filter(Boolean);
      this._filters.push({ op: 'in', col, val: cleaned });
    } else {
      this._filters.push({ op: operator, col, val });
    }
    return this;
  }

  match(obj = {}) {
    if (obj && typeof obj === 'object') {
      for (const [k, v] of Object.entries(obj)) {
        this._filters.push({ op: 'eq', col: k, val: v });
      }
    }
    return this;
  }

  or(expr) {
    this._filters.push({ op: 'or', expr });
    return this;
  }

  order(column, options = {}) {
    this._order.push({
      column,
      ascending: options?.ascending !== false,
    });
    return this;
  }

  limit(n) {
    this._limit = Number(n);
    return this;
  }

  range(from, to) {
    this._range = [Number(from), Number(to)];
    return this;
  }

  single() {
    this._singleMode = 'single';
    return this;
  }

  maybeSingle() {
    this._singleMode = 'maybeSingle';
    return this;
  }

  toPayload() {
    return {
      action: this._action,
      table: this.table,
      columns: this._columns,
      count: this._count,
      head: this._head,
      filters: this._filters,
      order: this._order,
      limit: this._limit,
      range: this._range,
      singleMode: this._singleMode,
      rows: this._rows,
      values: this._values,
      onConflict: this._onConflict,
      returning: this._returning,
    };
  }

  async _run() {
    if (!this._fetch) {
      return { data: null, error: { message: 'Fetch API is unavailable' }, count: null, status: 500 };
    }

    try {
      const payload = this.toPayload();
      const res = await this._fetch(this._endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const json = await res.json().catch(() => null);
      if (!json || typeof json !== 'object') {
        return {
          data: null,
          error: { message: `Invalid D1 response (HTTP ${res.status})`, code: String(res.status) },
          count: null,
          status: res.status,
        };
      }

      if (!json.error && this._action !== 'select') {
        const eventType = this._action === 'delete' ? 'DELETE' : (this._action === 'update' ? 'UPDATE' : 'INSERT');
        const firstRec = Array.isArray(json.data) ? json.data[0] : (json.data || (this._rows?.[0] || this._values || {}));
        notifyTableChange(this.table, eventType, firstRec);
      }

      return {
        data: json.data ?? null,
        error: json.error ?? null,
        count: json.count ?? null,
        status: json.status || res.status,
      };
    } catch (err) {
      return {
        data: null,
        error: { message: err?.message || 'D1 network request failed', code: 'NETWORK_ERROR' },
        count: null,
        status: 500,
      };
    }
  }

  _execute() {
    if (!this._promise) {
      this._promise = this._run();
    }
    return this._promise;
  }

  then(onFulfilled, onRejected) {
    return this._execute().then(onFulfilled, onRejected);
  }

  catch(onRejected) {
    return this._execute().catch(onRejected);
  }

  finally(onFinally) {
    return this._execute().finally(onFinally);
  }
}

class D1RealtimeChannel {
  constructor(name, options = {}, client = null) {
    this.name = name;
    this.options = options;
    this.client = client;
    this._handlers = [];
    this._bc = null;
    this._tableBc = null;
    this._presence = {};
    this._pollTimer = null;
    this._lastSeenMsgKey = '';
  }

  on(type, filter, callback) {
    this._handlers.push({ type, filter: filter || {}, callback });
    return this;
  }

  _dispatchBroadcast(event, payload) {
    for (const h of this._handlers) {
      if (h.type === 'broadcast' && (!h.filter?.event || h.filter.event === event)) {
        try { h.callback({ event, payload }); } catch (_) {}
      }
    }
  }

  _dispatchTable(payload) {
    for (const h of this._handlers) {
      if (h.type === 'postgres_changes') {
        const targetTable = h.filter?.table;
        if (!targetTable || targetTable === payload.table) {
          const ev = h.filter?.event;
          if (!ev || ev === '*' || ev === payload.eventType) {
            try { h.callback(payload); } catch (_) {}
          }
        }
      }
    }
  }

  subscribe(statusCb) {
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        this._bc = new BroadcastChannel(`seenly_rt_${this.name}`);
        this._bc.onmessage = (e) => {
          if (e?.data?.kind === 'broadcast') {
            this._dispatchBroadcast(e.data.event, e.data.payload);
          }
        };
      } catch (_) {}

      try {
        this._tableBc = new BroadcastChannel('seenly_d1_table_changes');
        this._tableBc.onmessage = (e) => {
          if (e?.data?.table) {
            this._dispatchTable(e.data);
          }
        };
      } catch (_) {}
    }

    for (const h of this._handlers) {
      if (h.type === 'postgres_changes' && h.filter?.table) {
        const tbl = h.filter.table;
        if (!localTableSubscribers.has(tbl)) {
          localTableSubscribers.set(tbl, new Set());
        }
        const listener = (payload) => this._dispatchTable(payload);
        h._localListener = listener;
        localTableSubscribers.get(tbl).add(listener);
      }
    }

    // Lightweight visible-tab polling ONLY for active chat `messages` subscriptions
    const msgHandler = this._handlers.find((h) => h.type === 'postgres_changes' && h.filter?.table === 'messages');
    if (msgHandler && this.client && typeof setInterval !== 'undefined' && typeof document !== 'undefined') {
      this._pollTimer = setInterval(async () => {
        if (document.visibilityState !== 'visible') return;
        try {
          const { data } = await this.client
            .from('messages')
            .select('id, chat_id, sender_id, content, is_e2ee, status, created_at')
            .order('created_at', { ascending: false })
            .limit(1);
          const latest = Array.isArray(data) ? data[0] : null;
          if (!latest?.id) return;
          const key = `${latest.id}:${latest.status}`;
          if (this._lastSeenMsgKey && this._lastSeenMsgKey !== key) {
            this._dispatchTable({
              eventType: 'INSERT',
              table: 'messages',
              schema: 'public',
              new: latest,
              old: {},
            });
          }
          this._lastSeenMsgKey = key;
        } catch (_) {}
      }, 6000);
    }

    if (typeof statusCb === 'function') {
      setTimeout(() => {
        try { statusCb('SUBSCRIBED'); } catch (_) {}
      }, 0);
    }
    return this;
  }

  async send(msg = {}) {
    if (msg.type === 'broadcast' && this._bc) {
      try {
        this._bc.postMessage({ kind: 'broadcast', event: msg.event, payload: msg.payload });
      } catch (_) {}
    }
    return 'ok';
  }

  async track(state = {}) {
    const key = this.options?.config?.presence?.key || 'self';
    this._presence[key] = [{ ...state }];
    for (const h of this._handlers) {
      if (h.type === 'presence') {
        try { h.callback({ event: 'sync' }); } catch (_) {}
      }
    }
    return 'ok';
  }

  presenceState() {
    return this._presence;
  }

  unsubscribe() {
    if (this._pollTimer) {
      clearInterval(this._pollTimer);
      this._pollTimer = null;
    }
    try { this._bc?.close(); } catch (_) {}
    try { this._tableBc?.close(); } catch (_) {}
    this._bc = null;
    this._tableBc = null;
    for (const h of this._handlers) {
      if (h._localListener && h.filter?.table) {
        localTableSubscribers.get(h.filter.table)?.delete(h._localListener);
      }
    }
    return Promise.resolve('ok');
  }
}

export function createD1Client(options = {}) {
  const client = {
    from(table) {
      return new D1QueryBuilder(table, options);
    },
    channel(name, chanOptions = {}) {
      return new D1RealtimeChannel(name, chanOptions, client);
    },
    removeChannel(channel) {
      if (channel && typeof channel.unsubscribe === 'function') {
        return channel.unsubscribe();
      }
      return Promise.resolve('ok');
    },
    rpc(fnName, params = {}) {
      return Promise.resolve({
        data: null,
        error: { message: `RPC "${fnName}" is handled natively via D1 queries`, params },
      });
    },
    storage: {
      from(bucket = 'media') {
        const mappedBucket = bucket === 'pyq' ? 'pyq' : 'videostories';
        return {
          async upload(path, file) {
            try {
              const fd = new FormData();
              fd.append('file', file);
              fd.append('bucket', mappedBucket);
              fd.append('folder', String(path || 'uploads').split('/')[0] || 'uploads');
              const uploadUrl = typeof window !== 'undefined' && window.location?.origin?.startsWith('http')
                ? `${window.location.origin}/api/media/upload`
                : `${DEFAULT_REMOTE_ORIGIN}/api/media/upload`;
              const res = await fetch(uploadUrl, { method: 'POST', body: fd });
              const json = await res.json().catch(() => null);
              if (!res.ok || !json?.success || !json?.data) {
                return { data: null, error: new Error(json?.error || `Upload failed (${res.status})`) };
              }
              const key = json.data.key || path;
              const pubUrl = json.data.public_url || json.data.url;
              if (pubUrl) uploadedUrlCache.set(key, pubUrl);
              return { data: { path: key, publicUrl: pubUrl }, error: null };
            } catch (err) {
              return { data: null, error: err };
            }
          },
          getPublicUrl(path) {
            const cached = uploadedUrlCache.get(path);
            const fallback = /^https?:\/\//i.test(String(path || ''))
              ? path
              : `/api/media/file?bucket=${encodeURIComponent(mappedBucket)}&key=${encodeURIComponent(path)}`;
            return { data: { publicUrl: cached || fallback } };
          },
          async remove() {
            return { data: [], error: null };
          },
        };
      },
    },
  };
  return client;
}
