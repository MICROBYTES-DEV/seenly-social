/**
 * @project Seenly Social
 * Cloudflare D1 Gateway (Cloudflare Pages Function -> env.DB)
 * Executes allowlisted, parameterized SQL operations with PostgREST-compatible responses.
 */

import {
  getTableMeta,
  buildSelectSql,
  buildCountSql,
  prepareRowForWrite,
  buildInsertOrUpsertSql,
  buildUpdateSql,
  buildDeleteSql,
  coerceRowForRead,
} from '../_lib/d1SqlBuilder.js';

function getCorsHeaders(request) {
  const origin = request.headers.get('Origin') || '';
  const allowOrigin = origin && (
    origin.startsWith('https://seenly.social') ||
    origin.startsWith('https://www.seenly.social') ||
    origin.endsWith('.seenly-social.pages.dev') ||
    origin.startsWith('http://localhost:') ||
    origin.startsWith('http://127.0.0.1:')
  )
    ? origin
    : '*';

  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Firebase-Token, X-D1-Seed-Token',
    'Vary': 'Origin',
  };
}

function jsonOut(request, payload, status = 200) {
  return Response.json(payload, {
    status,
    headers: {
      'Cache-Control': 'no-store',
      ...getCorsHeaders(request),
    },
  });
}

function constantTimeEqual(a = '', b = '') {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function attachEmbeddedJoins(db, tableMeta, rows, selectSpec) {
  if (!Array.isArray(rows) || rows.length === 0 || !selectSpec?.joins?.length) {
    return rows;
  }

  for (const join of selectSpec.joins) {
    if (tableMeta.name === 'chat_participants' && join.table === 'profiles') {
      const userIds = Array.from(new Set(rows.map((r) => r.user_id).filter(Boolean)));
      if (userIds.length === 0) {
        rows.forEach((r) => { r.profiles = null; });
        continue;
      }
      const joinMeta = getTableMeta('profiles');
      const cols = join.cols.includes('*') ? ['*'] : join.cols;
      const colList = cols[0] === '*'
        ? '*'
        : Array.from(new Set(['id', ...cols])).map((c) => `"${c}"`).join(', ');
      const placeholders = userIds.map(() => '?').join(', ');
      const sql = `SELECT ${colList} FROM "profiles" WHERE "id" IN (${placeholders})`;
      const res = await db.prepare(sql).bind(...userIds).all();
      const profMap = new Map();
      for (const p of res.results || []) {
        const coerced = coerceRowForRead(joinMeta, p);
        profMap.set(coerced.id, coerced);
      }
      for (const row of rows) {
        row.profiles = profMap.get(row.user_id) || null;
      }
    }
  }

  return rows;
}

function applySingleMode(rows, singleMode, status = 200) {
  if (singleMode === 'maybeSingle') {
    return { data: rows[0] ?? null, error: null, status };
  }
  if (singleMode === 'single') {
    if (!rows.length) {
      return {
        data: null,
        error: { message: 'JSON object requested, multiple (or no) rows returned (0 rows)', code: 'PGRST116' },
        status: 406,
      };
    }
    if (rows.length > 1) {
      return {
        data: null,
        error: { message: `JSON object requested, multiple (or no) rows returned (${rows.length} rows)`, code: 'PGRST116' },
        status: 406,
      };
    }
    return { data: rows[0], error: null, status };
  }
  return { data: rows, error: null, status };
}

export async function onRequestOptions({ request }) {
  return new Response(null, {
    status: 204,
    headers: getCorsHeaders(request),
  });
}

export async function onRequestGet({ request, env }) {
  if (!env?.DB) {
    return jsonOut(request, { ok: false, error: 'D1 binding env.DB is missing' }, 500);
  }

  const url = new URL(request.url);
  if (url.searchParams.get('health') === '1' || !url.searchParams.get('table')) {
    try {
      const [pyqRes, postsRes, profRes] = await env.DB.batch([
        env.DB.prepare('SELECT COUNT(*) AS cnt FROM pyq_documents'),
        env.DB.prepare('SELECT COUNT(*) AS cnt FROM posts'),
        env.DB.prepare('SELECT COUNT(*) AS cnt FROM profiles'),
      ]);
      return jsonOut(request, {
        ok: true,
        backend: 'cloudflare-d1',
        database: 'seenly-db',
        counts: {
          pyq_documents: pyqRes?.results?.[0]?.cnt ?? 0,
          posts: postsRes?.results?.[0]?.cnt ?? 0,
          profiles: profRes?.results?.[0]?.cnt ?? 0,
        },
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      return jsonOut(request, { ok: false, error: err?.message || 'D1 health query failed' }, 500);
    }
  }

  try {
    const tableMeta = getTableMeta(url.searchParams.get('table'));
    const columns = url.searchParams.get('select') || '*';
    const limit = Number(url.searchParams.get('limit') || 500);
    const offset = Number(url.searchParams.get('offset') || 0);
    const orderParam = url.searchParams.get('order') || '';
    const order = [];
    if (orderParam) {
      const [col, dir] = orderParam.split('.');
      order.push({ column: col, ascending: dir !== 'desc' });
    }
    const filters = [];
    const collectionName = url.searchParams.get('collection_name');
    if (collectionName) {
      filters.push({ op: 'eq', col: 'collection_name', val: collectionName });
    }
    const collectionIn = url.searchParams.get('collection_name_in');
    if (collectionIn) {
      filters.push({ op: 'in', col: 'collection_name', val: collectionIn.split(',').map((s) => s.trim()).filter(Boolean) });
    }
    const eqId = url.searchParams.get('id');
    if (eqId) {
      filters.push({ op: 'eq', col: 'id', val: eqId });
    }

    const { sql, params, selectSpec } = buildSelectSql(tableMeta, {
      columns,
      filters,
      order,
      range: [offset, offset + Math.max(1, limit) - 1],
    });
    const res = await env.DB.prepare(sql).bind(...params).all();
    const coerced = (res.results || []).map((r) => coerceRowForRead(tableMeta, r));
    await attachEmbeddedJoins(env.DB, tableMeta, coerced, selectSpec);
    return jsonOut(request, { data: coerced, count: coerced.length, error: null });
  } catch (err) {
    return jsonOut(request, { data: null, error: { message: err?.message || 'D1 GET query failed' } }, 400);
  }
}

export async function onRequestPost({ request, env }) {
  if (!env?.DB) {
    return jsonOut(request, { data: null, error: { message: 'D1 binding env.DB is missing' } }, 500);
  }

  let body = {};
  try {
    body = await request.json();
  } catch {
    return jsonOut(request, { data: null, error: { message: 'Invalid JSON request body' } }, 400);
  }

  const action = String(body?.action || 'select').trim().toLowerCase();

  if (action === 'seed_batch') {
    const expectedToken = String(env?.D1_SEED_TOKEN || '');
    const suppliedToken = String(request.headers.get('X-D1-Seed-Token') || '');
    if (expectedToken.length < 16 || !constantTimeEqual(suppliedToken, expectedToken)) {
      return jsonOut(request, { ok: false, error: 'Forbidden: invalid or disabled seed token' }, 403);
    }

    try {
      const tableMeta = getTableMeta(body.table);
      const rawRows = Array.isArray(body.rows) ? body.rows : [];
      if (rawRows.length === 0) {
        return jsonOut(request, { ok: true, inserted: 0 });
      }
      const stmts = rawRows.map((rawRow) => {
        const clean = {};
        for (const col of tableMeta.cols) {
          if (Object.prototype.hasOwnProperty.call(rawRow, col) && rawRow[col] !== undefined) {
            let v = rawRow[col];
            if (tableMeta.boolCols.has(col)) v = v ? 1 : 0;
            else if (typeof v === 'boolean') v = v ? 1 : 0;
            else if (tableMeta.jsonCols.has(col) && v !== null && typeof v === 'object') v = JSON.stringify(v);
            clean[col] = v;
          }
        }
        const { sql, params } = buildInsertOrUpsertSql(tableMeta, clean, {
          upsert: true,
          onConflict: tableMeta.pk,
          returning: false,
        });
        return env.DB.prepare(sql).bind(...params);
      });
      await env.DB.batch(stmts);
      return jsonOut(request, { ok: true, inserted: rawRows.length });
    } catch (err) {
      return jsonOut(request, { ok: false, error: err?.message || 'Seed batch failed' }, 400);
    }
  }

  try {
    const tableMeta = getTableMeta(body.table);

    if (action === 'select') {
      const wantCount = body.count === 'exact';
      const headOnly = Boolean(body.head);
      let countVal = null;

      if (wantCount) {
        const countQuery = buildCountSql(tableMeta, body.filters || []);
        if (headOnly) {
          const countRes = await env.DB.prepare(countQuery.sql).bind(...countQuery.params).first();
          return jsonOut(request, {
            data: null,
            count: Number(countRes?.cnt ?? 0),
            error: null,
            status: 200,
          });
        }

        const selectQuery = buildSelectSql(tableMeta, body);
        const [rowsRes, countRes] = await env.DB.batch([
          env.DB.prepare(selectQuery.sql).bind(...selectQuery.params),
          env.DB.prepare(countQuery.sql).bind(...countQuery.params),
        ]);
        countVal = Number(countRes?.results?.[0]?.cnt ?? 0);
        const rows = (rowsRes?.results || []).map((r) => coerceRowForRead(tableMeta, r));
        await attachEmbeddedJoins(env.DB, tableMeta, rows, selectQuery.selectSpec);
        const finalRes = applySingleMode(rows, body.singleMode, 200);
        return jsonOut(request, { ...finalRes, count: countVal }, finalRes.status);
      }

      const selectQuery = buildSelectSql(tableMeta, body);
      const rowsRes = await env.DB.prepare(selectQuery.sql).bind(...selectQuery.params).all();
      const rows = (rowsRes?.results || []).map((r) => coerceRowForRead(tableMeta, r));
      await attachEmbeddedJoins(env.DB, tableMeta, rows, selectQuery.selectSpec);
      const finalRes = applySingleMode(rows, body.singleMode, 200);
      return jsonOut(request, { ...finalRes, count: null }, finalRes.status);
    }

    if (action === 'insert' || action === 'upsert') {
      const rawRows = Array.isArray(body.rows) ? body.rows : (body.rows ? [body.rows] : []);
      if (rawRows.length === 0) {
        return jsonOut(request, { data: [], error: null, status: 200 });
      }
      const wantReturn = Boolean(body.returning || body.columns || body.singleMode);
      const preparedList = rawRows.map((r) => prepareRowForWrite(tableMeta, r, { isInsert: true }));

      let outRows = [];
      if (preparedList.length === 1) {
        const { sql, params } = buildInsertOrUpsertSql(tableMeta, preparedList[0], {
          upsert: action === 'upsert',
          onConflict: body.onConflict || '',
          returning: wantReturn,
        });
        const res = await env.DB.prepare(sql).bind(...params).all();
        outRows = (res.results || []).map((r) => coerceRowForRead(tableMeta, r));
      } else {
        const stmts = preparedList.map((row) => {
          const { sql, params } = buildInsertOrUpsertSql(tableMeta, row, {
            upsert: action === 'upsert',
            onConflict: body.onConflict || '',
            returning: wantReturn,
          });
          return env.DB.prepare(sql).bind(...params);
        });
        const batchResults = await env.DB.batch(stmts);
        for (const br of batchResults) {
          for (const r of br.results || []) {
            outRows.push(coerceRowForRead(tableMeta, r));
          }
        }
      }

      const finalRes = body.singleMode
        ? applySingleMode(outRows, body.singleMode, action === 'insert' ? 201 : 200)
        : { data: wantReturn ? outRows : null, error: null, status: action === 'insert' ? 201 : 200 };
      return jsonOut(request, finalRes, finalRes.status);
    }

    if (action === 'update') {
      const wantReturn = Boolean(body.returning || body.columns || body.singleMode);
      const { sql, params } = buildUpdateSql(tableMeta, body.values || {}, body.filters || [], {
        returning: wantReturn,
      });
      const res = await env.DB.prepare(sql).bind(...params).all();
      const outRows = (res.results || []).map((r) => coerceRowForRead(tableMeta, r));
      const finalRes = body.singleMode
        ? applySingleMode(outRows, body.singleMode, 200)
        : { data: wantReturn ? outRows : null, error: null, status: 200 };
      return jsonOut(request, finalRes, finalRes.status);
    }

    if (action === 'delete') {
      const wantReturn = Boolean(body.returning || body.columns || body.singleMode);
      const { sql, params } = buildDeleteSql(tableMeta, body.filters || [], {
        returning: wantReturn,
      });
      const res = await env.DB.prepare(sql).bind(...params).all();
      const outRows = (res.results || []).map((r) => coerceRowForRead(tableMeta, r));
      const finalRes = body.singleMode
        ? applySingleMode(outRows, body.singleMode, 200)
        : { data: wantReturn ? outRows : null, error: null, status: 200 };
      return jsonOut(request, finalRes, finalRes.status);
    }

    return jsonOut(request, { data: null, error: { message: `Unknown action: ${action}` } }, 400);
  } catch (err) {
    const msg = err?.message || 'Cloudflare D1 operation failed';
    const isClientErr = msg.startsWith('DB_') || msg.startsWith('Unsupported') || msg.startsWith('Column') || msg.startsWith('Invalid') || msg.startsWith('No valid') || msg.startsWith('Update on') || msg.startsWith('Delete on');
    return jsonOut(
      request,
      { data: null, error: { message: msg, code: isClientErr ? '400' : '500' } },
      isClientErr ? 400 : 500
    );
  }
}
