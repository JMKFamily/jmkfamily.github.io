// 에뮬레이터 시험: cs-notify.gs의 runQuery 요청 모양이 실제 Firestore REST에서 통하는지 확인. firebase emulators:exec 로 돌림.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const H = 'http://127.0.0.1:8941', P = 'jmkfamily-site';
const base = `${H}/v1/projects/${P}/databases/(default)/documents`;
const put = (id, t) => fetch(`${base}/tickets/${id}`, { method: 'PATCH', headers: { Authorization: 'Bearer owner', 'content-type': 'application/json' },
  body: JSON.stringify({ fields: { title: { stringValue: '[체인블록] ' + id }, body: { stringValue: 'b' }, category: { stringValue: 'bug' }, status: { stringValue: 'open' }, indexId: { stringValue: 'x' }, state: { stringValue: '{"v":1,"app":"chainblock"}' }, createdAt: { timestampValue: t } } }) });
for (const [id, t] of [['a', '2026-12-27T01:00:00Z'], ['b', '2026-12-27T02:00:00.500Z'], ['c', '2026-12-27T03:00:00Z']]) assert.equal((await put(id, t)).status, 200);
const src = readFileSync(new URL('./cs-notify.gs', import.meta.url), 'utf8').replace("'https://firestore.googleapis.com/v1/projects/'", `'${H}/v1/projects/'`);
let sync;
const ctx = { console, JSON, Date, Object, String, Array, Math, Error, ScriptApp: { getOAuthToken: () => 'owner' },
  UrlFetchApp: { fetch: (url, o) => sync(url, o) } };
// UrlFetchApp는 동기라 미리 응답을 받아 둠
const q = (cursor, limit) => fetch(`${base}:runQuery`.replace('/documents:runQuery', '/documents:runQuery'), { method: 'POST', headers: { Authorization: 'Bearer owner', 'content-type': 'application/json', 'x-goog-user-project': P },
  body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'tickets' }], where: { fieldFilter: { field: { fieldPath: 'createdAt' }, op: 'GREATER_THAN_OR_EQUAL', value: { timestampValue: cursor } } }, orderBy: [{ field: { fieldPath: 'createdAt' }, direction: 'ASCENDING' }], limit } }) });
vm.createContext(ctx); vm.runInContext(src, ctx);
// gs가 만드는 요청 본문을 잡아 그대로 에뮬레이터에 보냄
let captured; ctx.UrlFetchApp.fetch = (url, o) => { captured = { url, o }; throw new Error('captured'); };
try { ctx.readTickets_('2026-12-27T02:00:00Z', 50); } catch (e) { if (e.message !== 'captured') throw e; }
const r = await fetch(captured.url, { method: 'POST', headers: { ...captured.o.headers, 'content-type': captured.o.contentType }, body: captured.o.payload });
const text = await r.text(); assert.equal(r.status, 200, text.slice(0, 300));
sync = () => ({ getResponseCode: () => 200, getContentText: () => text });
ctx.UrlFetchApp.fetch = (u, o) => sync(u, o);
const got = ctx.readTickets_('2026-12-27T02:00:00Z', 50);
assert.deepEqual(got.map((t) => t.id), ['b', 'c']); assert.equal(got[0].title, '[체인블록] b'); assert.match(got[0].createdAt, /^2026-12-27T02:00:00\.5/);
console.log('에뮬레이터 runQuery 통과', got.map((t) => t.id + ' ' + t.createdAt).join(', '));
