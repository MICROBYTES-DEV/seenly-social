/**
 * @project Seenly Social
 * Allowlisted Schema Registry, Data Integrity Validators, & Parameterized SQL Builder for Cloudflare D1 (SQLite).
 * Zero raw SQL interpolation from client inputs.
 */

export const BANNED_DISPLAY_NAMES = new Set([
  'seenly creator',
  'anonymous',
  'anonymous creator',
  'scholarly creator',
  'seen.ly demo',
  'seenly demo',
  'seen.ly boy',
  'seen.ly girl',
  'seen.ly scribe',
  'demo creator',
  'guest user',
  'loading...',
  'test_name',
]);

const RESERVED_USER_IDS = new Set([
  'anonymous',
  'guest',
  'system',
  'unknown',
  'null',
  'undefined',
  'user',
  'admin',
  'administrator',
  'seenly',
  'root',
  'root_admin',
  'creator',
  'default',
  'test_author',
]);

const FAKE_ID_PREFIX_RE = /^(anon|anonymous|custom|dev|usr|creator|fake|demo|temp|test|guest|placeholder)[_-]/i;
const CANONICAL_ID_RE = /^[A-Za-z0-9_-]{8,128}$/;
const BANNED_MEDIA_URL_RE = /^(blob:|javascript:|data:)/i;

export function isCanonicalUserId(uid) {
  if (typeof uid !== 'string') return false;
  const trimmed = uid.trim();
  if (!CANONICAL_ID_RE.test(trimmed)) return false;
  if (RESERVED_USER_IDS.has(trimmed.toLowerCase())) return false;
  if (FAKE_ID_PREFIX_RE.test(trimmed)) return false;
  return true;
}

export function isBannedDisplayName(name) {
  const lower = String(name || '').trim().toLowerCase();
  return BANNED_DISPLAY_NAMES.has(lower);
}

export function hasForbiddenMediaUrl(url) {
  if (!url) return false;
  return BANNED_MEDIA_URL_RE.test(String(url).trim());
}

/**
 * Exact allowlisted schema metadata matching d1/schema.sql.
 */
export const TABLES = {
  profiles: {
    pk: 'id',
    cols: ['id', 'username', 'display_name', 'avatar_url', 'status', 'last_seen', 'created_at'],
    jsonCols: new Set(),
    boolCols: new Set(),
    hasCreatedAt: true,
    hasUpdatedAt: false,
  },
  collections: {
    pk: 'id',
    cols: ['id', 'collection_name', 'document', 'created_at', 'updated_at'],
    jsonCols: new Set(['document']),
    boolCols: new Set(),
    hasCreatedAt: true,
    hasUpdatedAt: true,
  },
  posts: {
    pk: 'id',
    cols: [
      'id', 'kind', 'author_id', 'author_handle', 'author_name', 'author_avatar',
      'title', 'caption', 'media_url', 'cover_url', 'media_object_id',
      'storage_provider', 'storage_bucket', 'storage_key',
      'likes_count', 'comments_count', 'saves_count', 'shares_count', 'views_count',
      'metadata', 'created_at', 'updated_at',
    ],
    jsonCols: new Set(['metadata']),
    boolCols: new Set(),
    hasCreatedAt: true,
    hasUpdatedAt: true,
  },
  media_objects: {
    pk: 'id',
    cols: ['id', 'post_id', 'owner_id', 'provider', 'bucket', 'object_key', 'url', 'mime_type', 'size_bytes', 'metadata', 'created_at'],
    jsonCols: new Set(['metadata']),
    boolCols: new Set(),
    hasCreatedAt: true,
    hasUpdatedAt: false,
  },
  pyq_documents: {
    pk: 'id',
    cols: ['id', 'dept', 'course', 'subject', 'keywords', 'file_url', 'file_name', 'downloads_count', 'shares_count', 'uploaded_by', 'created_at'],
    jsonCols: new Set(),
    boolCols: new Set(),
    hasCreatedAt: true,
    hasUpdatedAt: false,
  },
  post_likes: {
    pk: 'id',
    cols: ['id', 'post_id', 'target_type', 'user_id', 'created_at'],
    jsonCols: new Set(),
    boolCols: new Set(),
    hasCreatedAt: true,
    hasUpdatedAt: false,
  },
  post_comments: {
    pk: 'id',
    cols: ['id', 'post_id', 'target_type', 'parent_id', 'user_id', 'author_name', 'author_handle', 'author_avatar', 'content', 'likes', 'created_at'],
    jsonCols: new Set(),
    boolCols: new Set(),
    hasCreatedAt: true,
    hasUpdatedAt: false,
  },
  chats: {
    pk: 'id',
    cols: ['id', 'is_group', 'created_at'],
    jsonCols: new Set(),
    boolCols: new Set(['is_group']),
    hasCreatedAt: true,
    hasUpdatedAt: false,
  },
  chat_participants: {
    pk: 'chat_id,user_id',
    cols: ['chat_id', 'user_id'],
    jsonCols: new Set(),
    boolCols: new Set(),
    hasCreatedAt: false,
    hasUpdatedAt: false,
  },
  messages: {
    pk: 'id',
    cols: ['id', 'chat_id', 'sender_id', 'content', 'is_e2ee', 'status', 'created_at'],
    jsonCols: new Set(),
    boolCols: new Set(['is_e2ee']),
    hasCreatedAt: true,
    hasUpdatedAt: false,
  },
  atoms: {
    pk: 'id',
    cols: ['id', 'post_id', 'parent_id', 'author_id', 'author_name', 'author_handle', 'avatar_url', 'content', 'created_at', 'likes', 'root_id', 'depth', 'reply_count', 'client_trace_id'],
    jsonCols: new Set(),
    boolCols: new Set(),
    hasCreatedAt: true,
    hasUpdatedAt: false,
  },
  atom_likes: {
    pk: 'id',
    cols: ['id', 'atom_id', 'user_id', 'created_at'],
    jsonCols: new Set(),
    boolCols: new Set(),
    hasCreatedAt: true,
    hasUpdatedAt: false,
  },
  hashtags: {
    pk: 'id',
    cols: ['id', 'name', 'display_name', 'count', 'clicks_count', 'velocity_score', 'is_banned', 'last_used_at', 'created_at'],
    jsonCols: new Set(),
    boolCols: new Set(['is_banned']),
    hasCreatedAt: true,
    hasUpdatedAt: false,
  },
  post_hashtags: {
    pk: 'id',
    cols: ['id', 'post_id', 'target_type', 'hashtag_name', 'author_id', 'created_at'],
    jsonCols: new Set(),
    boolCols: new Set(),
    hasCreatedAt: true,
    hasUpdatedAt: false,
  },
  user_follows: {
    pk: 'id',
    cols: ['id', 'follower_id', 'following_id', 'follower_handle', 'following_handle', 'created_at'],
    jsonCols: new Set(),
    boolCols: new Set(),
    hasCreatedAt: true,
    hasUpdatedAt: false,
  },
  saved_music: {
    pk: 'id',
    cols: ['id', 'user_id', 'track_id', 'title', 'artist', 'audio_url', 'cover_url', 'storage_source', 'created_at'],
    jsonCols: new Set(),
    boolCols: new Set(),
    hasCreatedAt: true,
    hasUpdatedAt: false,
  },
  saved_reels: {
    pk: 'id',
    cols: ['id', 'user_id', 'reel_id', 'reel_data', 'storage_source', 'created_at'],
    jsonCols: new Set(['reel_data']),
    boolCols: new Set(),
    hasCreatedAt: true,
    hasUpdatedAt: false,
  },
  archived_posts: {
    pk: 'id',
    cols: ['id', 'user_id', 'post_id', 'post_data', 'archived_at'],
    jsonCols: new Set(['post_data']),
    boolCols: new Set(),
    hasCreatedAt: false,
    hasUpdatedAt: false,
  },
  user_account_settings: {
    pk: 'user_id',
    cols: ['user_id', 'username', 'privacy_mode', 'save_watch_history', 'auto_play_reels', 'high_quality_media', 'preferred_storage', 'notifications_enabled', 'updated_at'],
    jsonCols: new Set(),
    boolCols: new Set(['save_watch_history', 'auto_play_reels', 'high_quality_media', 'notifications_enabled']),
    hasCreatedAt: false,
    hasUpdatedAt: true,
  },
  storage_management_configs: {
    pk: 'id',
    cols: ['id', 'active_storage_provider', 'r2_bucket', 'r2_public_url', 'max_clip_size_mb', 'max_music_size_mb', 'max_image_size_mb', 'storage_quotas', 'updated_at'],
    jsonCols: new Set(['storage_quotas']),
    boolCols: new Set(),
    hasCreatedAt: false,
    hasUpdatedAt: true,
  },
  user_login_records: {
    pk: 'id',
    cols: ['id', 'user_id', 'username', 'ip_address', 'device_info', 'user_agent', 'login_status', 'created_at'],
    jsonCols: new Set(),
    boolCols: new Set(),
    hasCreatedAt: true,
    hasUpdatedAt: false,
  },
  feature_activity_logs: {
    pk: 'id',
    cols: ['id', 'user_id', 'username', 'feature_name', 'action', 'details', 'ip_address', 'device', 'created_at'],
    jsonCols: new Set(['details']),
    boolCols: new Set(),
    hasCreatedAt: true,
    hasUpdatedAt: false,
  },
  audit_traces: {
    pk: 'id',
    cols: ['id', 'actor_id', 'entity_type', 'entity_id', 'action', 'details', 'created_at'],
    jsonCols: new Set(['details']),
    boolCols: new Set(),
    hasCreatedAt: true,
    hasUpdatedAt: false,
  },
  media_filter_presets: {
    pk: 'id',
    cols: ['id', 'code', 'name', 'category', 'css_filter', 'color_matrix', 'default_intensity', 'is_active', 'sort_order', 'created_at'],
    jsonCols: new Set(['color_matrix']),
    boolCols: new Set(['is_active']),
    hasCreatedAt: true,
    hasUpdatedAt: false,
  },
  media_render_records: {
    pk: 'id',
    cols: [
      'id', 'post_id', 'owner_id', 'media_type', 'render_strategy', 'fit_mode', 'aspect_ratio',
      'source_width', 'source_height', 'duration_sec',
      'filter_id', 'filter_code', 'filter_css', 'filter_intensity',
      'music_track_id', 'music_title', 'music_artist', 'music_url', 'music_start_time',
      'music_volume', 'video_volume', 'text_overlays', 'render_payload',
      'storage_provider', 'storage_bucket', 'media_url', 'cover_url', 'size_bytes',
      'created_at', 'updated_at',
    ],
    jsonCols: new Set(['text_overlays', 'render_payload']),
    boolCols: new Set(),
    hasCreatedAt: true,
    hasUpdatedAt: true,
  },
  music_library: {
    pk: 'id',
    cols: ['id', 'title', 'artist', 'audio_url', 'cover_image_url', 'duration', 'category', 'source', 'created_at', 'updated_at'],
    jsonCols: new Set(),
    boolCols: new Set(),
    hasCreatedAt: true,
    hasUpdatedAt: true,
  },
  reels: {
    pk: 'id',
    cols: ['id', 'author_id', 'caption', 'video_url', 'cover_image_url', 'created_at', 'updated_at'],
    jsonCols: new Set(),
    boolCols: new Set(),
    hasCreatedAt: true,
    hasUpdatedAt: true,
  },
  music: {
    pk: 'id',
    cols: ['id', 'title', 'artist', 'audio_url', 'created_at'],
    jsonCols: new Set(),
    boolCols: new Set(),
    hasCreatedAt: true,
    hasUpdatedAt: false,
  },
};

export function getTableMeta(tableName) {
  const clean = String(tableName || '').trim();
  const meta = TABLES[clean];
  if (!meta) {
    throw new Error(`Unsupported table: ${clean}`);
  }
  return { name: clean, ...meta, colSet: new Set(meta.cols) };
}

/**
 * Resolves an allowlisted column name or JSON path (e.g., document->>email) to safe SQLite expression.
 */
export function resolveColumnExpr(tableMeta, colRaw) {
  const raw = String(colRaw || '').trim();
  const jsonMatch = raw.match(/^([a-zA-Z0-9_]+)->>([a-zA-Z0-9_]+)$/);
  if (jsonMatch) {
    const [, col, field] = jsonMatch;
    if (!tableMeta.jsonCols.has(col)) {
      throw new Error(`JSON extraction not allowed on column "${col}"`);
    }
    return `json_extract("${col}", '$.${field}')`;
  }
  if (!tableMeta.colSet.has(raw)) {
    throw new Error(`Column "${raw}" is not allowed on table "${tableMeta.name}"`);
  }
  return `"${raw}"`;
}

/**
 * Splits a PostgREST select list at top-level commas, preserving embedded joins like profiles(display_name, username).
 */
export function parseSelectSpec(tableMeta, selectStr = '*') {
  const raw = String(selectStr || '*').trim();
  if (!raw || raw === '*') {
    return { columnsSql: '*', selectedCols: null, joins: [] };
  }

  const tokens = [];
  let buf = '';
  let depth = 0;
  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    if (ch === '(') depth += 1;
    else if (ch === ')') depth = Math.max(0, depth - 1);
    if (ch === ',' && depth === 0) {
      if (buf.trim()) tokens.push(buf.trim());
      buf = '';
    } else {
      buf += ch;
    }
  }
  if (buf.trim()) tokens.push(buf.trim());

  const cols = [];
  const joins = [];
  let includeAll = false;

  for (const tok of tokens) {
    if (tok === '*') {
      includeAll = true;
      continue;
    }
    const joinMatch = tok.match(/^([a-zA-Z0-9_]+)\(([^)]+)\)$/);
    if (joinMatch) {
      const joinTable = joinMatch[1].trim();
      const joinMeta = getTableMeta(joinTable);
      const joinCols = joinMatch[2]
        .split(',')
        .map((c) => c.trim())
        .filter((c) => c === '*' || joinMeta.colSet.has(c));
      joins.push({ table: joinTable, cols: joinCols.length ? joinCols : ['id'] });
      if (tableMeta.name === 'chat_participants' && !cols.includes('user_id')) {
        cols.push('user_id');
      }
      continue;
    }
    if (!tableMeta.colSet.has(tok)) {
      throw new Error(`Invalid select column "${tok}" on "${tableMeta.name}"`);
    }
    cols.push(tok);
  }

  if (includeAll || cols.length === 0) {
    return { columnsSql: '*', selectedCols: null, joins };
  }
  return {
    columnsSql: cols.map((c) => `"${c}"`).join(', '),
    selectedCols: cols,
    joins,
  };
}

function coerceScalarParam(tableMeta, colName, val) {
  if (val === undefined) return null;
  if (val === null) return null;
  if (tableMeta.boolCols.has(colName)) {
    if (typeof val === 'boolean') return val ? 1 : 0;
    if (val === 'true' || val === 1 || val === '1') return 1;
    if (val === 'false' || val === 0 || val === '0') return 0;
  }
  if (typeof val === 'boolean') return val ? 1 : 0;
  if (tableMeta.jsonCols.has(colName) && typeof val === 'object') {
    return JSON.stringify(val);
  }
  return val;
}

function parseOrToken(rawVal) {
  if (rawVal === 'null') return null;
  if (rawVal === 'true') return true;
  if (rawVal === 'false') return false;
  if ((rawVal.startsWith('"') && rawVal.endsWith('"')) || (rawVal.startsWith("'") && rawVal.endsWith("'"))) {
    return rawVal.slice(1, -1);
  }
  return rawVal;
}

function splitTopLevelOrClauses(expr) {
  const parts = [];
  let buf = '';
  let depth = 0;
  for (let i = 0; i < expr.length; i += 1) {
    const ch = expr[i];
    if (ch === '(') depth += 1;
    else if (ch === ')') depth = Math.max(0, depth - 1);
    if (ch === ',' && depth === 0) {
      if (buf.trim()) parts.push(buf.trim());
      buf = '';
    } else {
      buf += ch;
    }
  }
  if (buf.trim()) parts.push(buf.trim());
  return parts;
}

function compileSingleFilter(tableMeta, f, params) {
  const op = String(f?.op || f?.type || '').trim();

  if (op === 'or') {
    const rawExpr = String(f?.expr || f?.val || '').trim();
    if (!rawExpr) return '1 = 1';
    const clauses = splitTopLevelOrClauses(rawExpr);
    if (!clauses.length) return '1 = 1';

    const subSqls = [];
    for (const clause of clauses) {
      const m = clause.match(/^([a-zA-Z0-9_]+(?:->>[a-zA-Z0-9_]+)?)\.([a-zA-Z0-9_]+)\.(.*)$/s);
      if (!m) {
        throw new Error(`Invalid OR clause: ${clause}`);
      }
      const [, col, subOp, rawVal] = m;
      const val = subOp === 'in'
        ? rawVal.replace(/^\(|\)$/g, '').split(',').map((s) => parseOrToken(s.trim())).filter((v) => v !== '')
        : parseOrToken(rawVal);
      subSqls.push(compileSingleFilter(tableMeta, { col, op: subOp, val }, params));
    }
    return `(${subSqls.join(' OR ')})`;
  }

  if (op === 'not') {
    const subOp = String(f?.subOp || f?.operator || 'eq').trim();
    const expr = resolveColumnExpr(tableMeta, f.col);
    const baseCol = String(f.col || '').split('->>')[0];
    if (subOp === 'is' && f.val === null) {
      return `${expr} IS NOT NULL`;
    }
    if (subOp === 'ilike') {
      params.push(String(f.val ?? ''));
      return `(${expr} IS NULL OR LOWER(${expr}) NOT LIKE LOWER(?))`;
    }
    if (subOp === 'eq') {
      params.push(coerceScalarParam(tableMeta, baseCol, f.val));
      return `(${expr} IS NULL OR ${expr} != ?)`;
    }
    const innerParams = [];
    const innerSql = compileSingleFilter(tableMeta, { col: f.col, op: subOp, val: f.val }, innerParams);
    params.push(...innerParams);
    return `NOT (${innerSql})`;
  }

  const expr = resolveColumnExpr(tableMeta, f.col);
  const baseCol = String(f.col || '').split('->>')[0];

  switch (op) {
    case 'eq': {
      if (f.val === null) return `${expr} IS NULL`;
      params.push(coerceScalarParam(tableMeta, baseCol, f.val));
      return `${expr} = ?`;
    }
    case 'neq': {
      if (f.val === null) return `${expr} IS NOT NULL`;
      params.push(coerceScalarParam(tableMeta, baseCol, f.val));
      return `(${expr} IS NULL OR ${expr} != ?)`;
    }
    case 'gt':
      params.push(coerceScalarParam(tableMeta, baseCol, f.val));
      return `${expr} > ?`;
    case 'gte':
      params.push(coerceScalarParam(tableMeta, baseCol, f.val));
      return `${expr} >= ?`;
    case 'lt':
      params.push(coerceScalarParam(tableMeta, baseCol, f.val));
      return `${expr} < ?`;
    case 'lte':
      params.push(coerceScalarParam(tableMeta, baseCol, f.val));
      return `${expr} <= ?`;
    case 'like':
      params.push(String(f.val ?? ''));
      return `${expr} LIKE ?`;
    case 'ilike':
      params.push(String(f.val ?? ''));
      return `LOWER(${expr}) LIKE LOWER(?)`;
    case 'is':
      if (f.val === null) return `${expr} IS NULL`;
      params.push(coerceScalarParam(tableMeta, baseCol, f.val));
      return `${expr} IS ?`;
    case 'in': {
      const arr = Array.isArray(f.val) ? f.val : [];
      if (arr.length === 0) return '1 = 0';
      const placeholders = arr.map((item) => {
        params.push(coerceScalarParam(tableMeta, baseCol, item));
        return '?';
      });
      return `${expr} IN (${placeholders.join(', ')})`;
    }
    case 'contains': {
      const needle = typeof f.val === 'string' ? f.val : JSON.stringify(f.val ?? '');
      params.push(`%${needle}%`);
      return `${expr} LIKE ?`;
    }
    default:
      throw new Error(`Unsupported filter operator: ${op}`);
  }
}

export function compileWhere(tableMeta, filters = []) {
  if (!Array.isArray(filters) || filters.length === 0) {
    return { whereSql: '', params: [] };
  }
  const params = [];
  const clauses = filters.map((f) => compileSingleFilter(tableMeta, f, params));
  return {
    whereSql: `WHERE ${clauses.join(' AND ')}`,
    params,
  };
}

export function compileOrderBy(tableMeta, orders = []) {
  if (!Array.isArray(orders) || orders.length === 0) return '';
  const parts = [];
  for (const ord of orders) {
    const col = String(ord?.column || '').trim();
    if (!col || !tableMeta.colSet.has(col)) continue;
    const dir = ord?.ascending === false ? 'DESC' : 'ASC';
    parts.push(`"${col}" ${dir}`);
  }
  return parts.length ? `ORDER BY ${parts.join(', ')}` : '';
}

export function buildSelectSql(tableMeta, querySpec = {}) {
  const selectSpec = parseSelectSpec(tableMeta, querySpec.columns || '*');
  const { whereSql, params } = compileWhere(tableMeta, querySpec.filters);
  const orderSql = compileOrderBy(tableMeta, querySpec.order);

  let limit = 2000;
  let offset = 0;
  if (Array.isArray(querySpec.range) && querySpec.range.length === 2) {
    const from = Math.max(0, Number(querySpec.range[0]) || 0);
    const to = Math.max(from, Number(querySpec.range[1]) || from);
    limit = Math.min(2500, to - from + 1);
    offset = from;
  } else if (Number.isFinite(Number(querySpec.limit)) && Number(querySpec.limit) > 0) {
    limit = Math.min(2500, Number(querySpec.limit));
  }

  const sql = `SELECT ${selectSpec.columnsSql} FROM "${tableMeta.name}" ${whereSql} ${orderSql} LIMIT ? OFFSET ?`
    .replace(/\s+/g, ' ')
    .trim();

  return {
    sql,
    params: [...params, limit, offset],
    selectSpec,
  };
}

export function buildCountSql(tableMeta, filters = []) {
  const { whereSql, params } = compileWhere(tableMeta, filters);
  const sql = `SELECT COUNT(*) AS cnt FROM "${tableMeta.name}" ${whereSql}`.replace(/\s+/g, ' ').trim();
  return { sql, params };
}

export function validateRowIntegrity(tableMeta, row) {
  if (!row || typeof row !== 'object') return;
  const table = tableMeta.name;

  if (table === 'profiles') {
    if (row.id !== undefined && !isCanonicalUserId(String(row.id))) {
      throw new Error(`DB_FAKE_ID_REJECTED: invalid profile id "${row.id}"`);
    }
    if (row.display_name !== undefined && isBannedDisplayName(row.display_name)) {
      throw new Error(`DB_BANNED_NAME_REJECTED: "${row.display_name}"`);
    }
  } else if (table === 'posts') {
    if (row.author_id !== undefined && !isCanonicalUserId(String(row.author_id))) {
      throw new Error(`DB_FAKE_ID_REJECTED: invalid author_id "${row.author_id}"`);
    }
    if (row.author_name !== undefined && isBannedDisplayName(row.author_name)) {
      throw new Error(`DB_BANNED_NAME_REJECTED: "${row.author_name}"`);
    }
    if (hasForbiddenMediaUrl(row.media_url) || hasForbiddenMediaUrl(row.cover_url)) {
      throw new Error('DB_INVALID_MEDIA_URL: blob/javascript media URL forbidden');
    }
  } else if (table === 'media_objects' || table === 'media_render_records') {
    if (row.owner_id !== undefined && !isCanonicalUserId(String(row.owner_id))) {
      throw new Error(`DB_FAKE_ID_REJECTED: invalid owner_id "${row.owner_id}"`);
    }
    if (hasForbiddenMediaUrl(row.url) || hasForbiddenMediaUrl(row.media_url) || hasForbiddenMediaUrl(row.cover_url)) {
      throw new Error('DB_INVALID_MEDIA_URL: temporary blob/javascript URL forbidden');
    }
  } else if (table === 'post_comments' || table === 'post_likes' || table === 'atom_likes') {
    if (row.user_id !== undefined && !isCanonicalUserId(String(row.user_id))) {
      throw new Error(`DB_FAKE_USER_REJECTED: invalid user_id "${row.user_id}"`);
    }
  } else if (table === 'collections') {
    const colName = String(row.collection_name || '').trim().toLowerCase();
    const doc = typeof row.document === 'string' ? safeJsonParse(row.document, {}) : (row.document || {});
    if (colName === 'news' || colName === 'reels') {
      const uid = String(doc.author_id || doc.creator_id || doc.user_id || '').trim();
      if (uid && !isCanonicalUserId(uid)) {
        throw new Error(`DB_FAKE_ID_REJECTED: invalid collection author "${uid}"`);
      }
      const authorName = doc.author_name || doc.creator_name || '';
      if (authorName && isBannedDisplayName(authorName)) {
        throw new Error(`DB_BANNED_NAME_REJECTED: "${authorName}"`);
      }
      if (hasForbiddenMediaUrl(doc.video_url) || hasForbiddenMediaUrl(doc.media_url) || hasForbiddenMediaUrl(doc.image_url)) {
        throw new Error('DB_INVALID_MEDIA_URL: blob URL forbidden in collection');
      }
    }
  } else if (table === 'pyq_documents') {
    if (hasForbiddenMediaUrl(row.file_url)) {
      throw new Error('DB_INVALID_MEDIA_URL: blob file_url forbidden');
    }
  }
}

export function prepareRowForWrite(tableMeta, rawRow, { isInsert = true, generateId = () => crypto.randomUUID() } = {}) {
  const nowIso = new Date().toISOString();
  const clean = {};

  for (const col of tableMeta.cols) {
    if (Object.prototype.hasOwnProperty.call(rawRow, col) && rawRow[col] !== undefined) {
      clean[col] = coerceScalarParam(tableMeta, col, rawRow[col]);
    }
  }

  if (isInsert) {
    if (tableMeta.pk === 'id' && tableMeta.colSet.has('id') && !clean.id) {
      clean.id = generateId();
    }
    if (tableMeta.hasCreatedAt && !clean.created_at) {
      clean.created_at = nowIso;
    }
  }
  if (tableMeta.hasUpdatedAt && !clean.updated_at) {
    clean.updated_at = nowIso;
  }

  validateRowIntegrity(tableMeta, rawRow);
  return clean;
}

export function buildInsertOrUpsertSql(tableMeta, preparedRow, { upsert = false, onConflict = '', returning = false } = {}) {
  const cols = Object.keys(preparedRow).filter((c) => tableMeta.colSet.has(c));
  if (cols.length === 0) {
    throw new Error(`No valid columns provided for write on "${tableMeta.name}"`);
  }
  const placeholders = cols.map(() => '?').join(', ');
  const params = cols.map((c) => preparedRow[c]);
  const colsSql = cols.map((c) => `"${c}"`).join(', ');

  let conflictClause = '';
  if (upsert) {
    const rawTarget = String(onConflict || tableMeta.pk || 'id');
    const conflictCols = rawTarget
      .split(',')
      .map((s) => s.trim())
      .filter((s) => tableMeta.colSet.has(s));

    if (conflictCols.length > 0) {
      const targetSet = new Set(conflictCols);
      const updateCols = cols.filter((c) => !targetSet.has(c));
      const targetSql = conflictCols.map((c) => `"${c}"`).join(', ');
      if (updateCols.length > 0) {
        const setSql = updateCols.map((c) => `"${c}" = excluded."${c}"`).join(', ');
        conflictClause = ` ON CONFLICT(${targetSql}) DO UPDATE SET ${setSql}`;
      } else {
        conflictClause = ` ON CONFLICT(${targetSql}) DO NOTHING`;
      }
    }
  }

  const returningSql = returning ? ' RETURNING *' : '';
  return {
    sql: `INSERT INTO "${tableMeta.name}" (${colsSql}) VALUES (${placeholders})${conflictClause}${returningSql}`,
    params,
  };
}

export function buildUpdateSql(tableMeta, values, filters, { returning = false } = {}) {
  const prepared = prepareRowForWrite(tableMeta, values, { isInsert: false });
  const cols = Object.keys(prepared);
  if (cols.length === 0) {
    throw new Error(`No valid columns provided for update on "${tableMeta.name}"`);
  }
  const setParts = cols.map((c) => `"${c}" = ?`);
  const setParams = cols.map((c) => prepared[c]);
  const { whereSql, params: whereParams } = compileWhere(tableMeta, filters);
  if (!whereSql) {
    throw new Error(`Update on "${tableMeta.name}" requires at least one filter`);
  }
  const returningSql = returning ? ' RETURNING *' : '';
  return {
    sql: `UPDATE "${tableMeta.name}" SET ${setParts.join(', ')} ${whereSql}${returningSql}`.replace(/\s+/g, ' ').trim(),
    params: [...setParams, ...whereParams],
  };
}

export function buildDeleteSql(tableMeta, filters, { returning = false } = {}) {
  const { whereSql, params } = compileWhere(tableMeta, filters);
  if (!whereSql) {
    throw new Error(`Delete on "${tableMeta.name}" requires at least one filter`);
  }
  const returningSql = returning ? ' RETURNING *' : '';
  return {
    sql: `DELETE FROM "${tableMeta.name}" ${whereSql}${returningSql}`.replace(/\s+/g, ' ').trim(),
    params,
  };
}

function safeJsonParse(val, fallback) {
  if (typeof val !== 'string') return val ?? fallback;
  try {
    return JSON.parse(val);
  } catch {
    return fallback;
  }
}

export function coerceRowForRead(tableMeta, row) {
  if (!row || typeof row !== 'object') return row;
  const out = { ...row };
  for (const col of tableMeta.jsonCols) {
    if (Object.prototype.hasOwnProperty.call(out, col) && typeof out[col] === 'string') {
      out[col] = safeJsonParse(out[col], {});
    }
  }
  for (const col of tableMeta.boolCols) {
    if (Object.prototype.hasOwnProperty.call(out, col) && out[col] !== null && out[col] !== undefined) {
      out[col] = Boolean(out[col]);
    }
  }
  return out;
}
