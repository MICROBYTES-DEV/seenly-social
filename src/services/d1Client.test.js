import test from 'node:test';
import assert from 'node:assert/strict';

import {
  getTableMeta,
  buildSelectSql,
  buildCountSql,
  prepareRowForWrite,
  buildInsertOrUpsertSql,
  buildUpdateSql,
  buildDeleteSql,
  coerceRowForRead,
  isCanonicalUserId,
} from '../../functions/_lib/d1SqlBuilder.js';
import { createD1Client } from './d1Client.js';

test('d1SqlBuilder rejects unallowlisted tables and columns cleanly', () => {
  assert.throws(() => getTableMeta('users_secret; DROP TABLE posts'), /Unsupported table/);
  const meta = getTableMeta('posts');
  assert.throws(
    () => buildSelectSql(meta, { columns: 'id, evil_col', filters: [] }),
    /Invalid select column/
  );
  assert.throws(
    () => buildSelectSql(meta, { columns: 'id', filters: [{ op: 'eq', col: 'bad_col', val: 'x' }] }),
    /not allowed/
  );
});

test('d1SqlBuilder compiles PostgREST OR, NOT, ILIKE, JSON path, range, and join queries cleanly', () => {
  const profilesMeta = getTableMeta('profiles');
  const q1 = buildSelectSql(profilesMeta, {
    columns: 'id, username, display_name, avatar_url',
    filters: [
      { op: 'or', expr: 'username.ilike.%preet%,display_name.ilike.%preet%' },
      { op: 'not', col: 'username', subOp: 'ilike', val: 'user_%' },
      { op: 'neq', col: 'id', val: 'user_self_123' },
    ],
    limit: 10,
  });

  assert.match(q1.sql, /^SELECT "id", "username", "display_name", "avatar_url" FROM "profiles" WHERE/);
  assert.match(q1.sql, /LOWER\("username"\) LIKE LOWER\(\?\) OR LOWER\("display_name"\) LIKE LOWER\(\?\)/);
  assert.match(q1.sql, /LOWER\("username"\) NOT LIKE LOWER\(\?\)/);
  assert.deepEqual(q1.params, ['%preet%', '%preet%', 'user_%', 'user_self_123', 10, 0]);

  const cpMeta = getTableMeta('chat_participants');
  const q2 = buildSelectSql(cpMeta, {
    columns: 'chat_id, user_id, profiles(display_name, username, avatar_url)',
    filters: [{ op: 'in', col: 'chat_id', val: ['c1', 'c2'] }],
    range: [0, 999],
  });
  assert.equal(q2.selectSpec.joins.length, 1);
  assert.equal(q2.selectSpec.joins[0].table, 'profiles');
  assert.deepEqual(q2.params, ['c1', 'c2', 1000, 0]);
});

test('d1SqlBuilder enforces canonical user IDs and blocks blob URLs on write', () => {
  assert.equal(isCanonicalUserId('69d663c300013ae31bb4'), true);
  assert.equal(isCanonicalUserId('guest_12345'), false);
  assert.equal(isCanonicalUserId('anonymous'), false);

  const postsMeta = getTableMeta('posts');
  assert.throws(
    () =>
      prepareRowForWrite(postsMeta, {
        id: 'p1',
        author_id: 'fake_user_99',
        author_name: 'Valid Name',
        media_url: 'https://cdn.example.com/v.mp4',
      }),
    /DB_FAKE_ID_REJECTED/
  );
  assert.throws(
    () =>
      prepareRowForWrite(postsMeta, {
        id: 'p1',
        author_id: '69d663c300013ae31bb4',
        author_name: 'Seenly Creator',
        media_url: 'blob:https://seenly.social/abc',
      }),
    /DB_BANNED_NAME_REJECTED/
  );

  const row = prepareRowForWrite(postsMeta, {
    id: 'p_valid',
    author_id: '69d663c300013ae31bb4',
    author_name: 'Preetam Yadav',
    media_url: 'https://pub.example.com/v.mp4',
    metadata: { fit: 'contain' },
  });
  const upsert = buildInsertOrUpsertSql(postsMeta, row, { upsert: true, onConflict: 'id', returning: true });
  assert.match(upsert.sql, /ON CONFLICT\("id"\) DO UPDATE SET/);
  assert.match(upsert.sql, /RETURNING \*$/);

  const coerced = coerceRowForRead(postsMeta, { id: 'p_valid', metadata: '{"fit":"contain"}' });
  assert.deepEqual(coerced.metadata, { fit: 'contain' });
});

test('d1SqlBuilder builds safe update, delete, and count statements', () => {
  const meta = getTableMeta('post_likes');
  const cnt = buildCountSql(meta, [{ op: 'eq', col: 'post_id', val: 'post_1' }]);
  assert.equal(cnt.sql, 'SELECT COUNT(*) AS cnt FROM "post_likes" WHERE "post_id" = ?');
  assert.deepEqual(cnt.params, ['post_1']);

  const upd = buildUpdateSql(getTableMeta('posts'), { likes_count: 5 }, [{ op: 'eq', col: 'id', val: 'post_1' }]);
  assert.match(upd.sql, /^UPDATE "posts" SET "likes_count" = \?, "updated_at" = \? WHERE "id" = \?$/);

  const del = buildDeleteSql(meta, [{ op: 'eq', col: 'post_id', val: 'post_1' }]);
  assert.equal(del.sql, 'DELETE FROM "post_likes" WHERE "post_id" = ?');
});

test('createD1Client chains PostgREST filters and dispatches structured payload cleanly', async () => {
  let captured = null;
  const mockFetch = async (url, init) => {
    captured = { url, body: JSON.parse(init.body) };
    return new Response(JSON.stringify({ data: [{ id: 'paper_1', subject: 'Physics' }], count: 1, error: null, status: 200 }));
  };

  const sb = createD1Client({ endpoint: 'https://test.local/api/db', fetchImpl: mockFetch });
  const { data, count, error } = await sb
    .from('pyq_documents')
    .select('*', { count: 'exact' })
    .eq('dept', 'PHYSICS')
    .order('created_at', { ascending: false })
    .range(0, 999);

  assert.equal(error, null);
  assert.equal(count, 1);
  assert.equal(data[0].id, 'paper_1');
  assert.equal(captured.url, 'https://test.local/api/db');
  assert.equal(captured.body.action, 'select');
  assert.equal(captured.body.table, 'pyq_documents');
  assert.deepEqual(captured.body.range, [0, 999]);
  assert.deepEqual(captured.body.filters, [{ op: 'eq', col: 'dept', val: 'PHYSICS' }]);
});
