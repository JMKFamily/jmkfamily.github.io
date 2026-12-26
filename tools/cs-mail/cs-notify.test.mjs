// 로컬 시험: Apps Script 서비스를 흉내 내고 가짜 Firestore 응답으로 cs-notify.gs를 돌림.  node tools/cs-mail/cs-notify.test.mjs
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const src = readFileSync(new URL('./cs-notify.gs', import.meta.url), 'utf8');
const state = JSON.stringify({ adfree: 0, app: 'chainblock', back1: '보석 120 회수 12-26', buy1: '보석 300개 12-25 21:10', disk: 23450, err1: 'NullRef at http://evil.example/x', game: '레벨 1, 깬 판 0, 보석 -120', gems: -120, gpu: 'Adreno (TM) 740', guest: 'u1', lvl: 1, model: 'samsung SM-S911N', net: 'wifi', os: 'Android 14', saved: '12-27 02:47', shell: '0.3.39', signin: 'anon', store: 'play', tz: 'UTC+9', v: 1, ver: '1.59', zz_new: '새 키' });
let db = [];
const doc = (id, t, f) => ({ document: { name: `projects/jmkfamily-site/databases/(default)/documents/tickets/${id}`, fields: Object.fromEntries(Object.entries({ ...f, createdAt: undefined }).filter(([, v]) => v !== undefined).map(([k, v]) => [k, { stringValue: v }]).concat([['createdAt', { timestampValue: t }]])) } });
function makeCtx(quota = 100) {
  const props = {}, mails = [], triggers = [], calls = [];
  const ctx = {
    console, JSON, Date, Object, String, Array, Math, Error,
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); } }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock: () => {} }) },
    ScriptApp: { getOAuthToken: () => 'TOKEN', getProjectTriggers: () => triggers.slice(), deleteTrigger: (t) => triggers.splice(triggers.indexOf(t), 1),
      newTrigger: (fn) => ({ timeBased: () => ({ everyMinutes: (n) => ({ create: () => triggers.push({ fn, n }) }) }) }) },
    MailApp: { getRemainingDailyQuota: () => quota - mails.length, sendEmail: (...a) => { assert.equal(a.length, 3, '글자 메일(세 인자)만'); mails.push({ to: a[0], subject: a[1], body: a[2] }); } },
    Utilities: { formatDate: (d) => d.toISOString().slice(0, 16).replace('T', ' ') },
    UrlFetchApp: { fetch: (url, o) => {
      calls.push({ url, o }); const q = JSON.parse(o.payload).structuredQuery;
      const from = q.where.fieldFilter.value.timestampValue;
      const rows = db.filter((d) => d.document.fields.createdAt.timestampValue >= from).sort((a, b) => a.document.fields.createdAt.timestampValue.localeCompare(b.document.fields.createdAt.timestampValue)).slice(0, q.limit);
      const body = rows.length ? rows : [{ readTime: 'x' }];
      return { getResponseCode: () => 200, getContentText: () => JSON.stringify(body) };
    } },
  };
  vm.createContext(ctx); vm.runInContext(src, ctx);
  return { ctx, props, mails, triggers, calls };
}
// 1. 설치: 트리거 하나, 확인 메일, 커서=지금
db = [doc('old', '2020-01-01T00:00:00Z', { title: '옛 글', body: 'x', category: 'bug', status: 'open' })];
const A = makeCtx();
A.ctx.setup();
assert.equal(A.triggers.length, 1); assert.equal(A.triggers[0].n, 10); assert.equal(A.mails.length, 1); assert.equal(A.mails[0].to, 'jmkfamilysupport@gmail.com');
assert.equal(A.calls[0].o.headers['x-goog-user-project'], 'jmkfamily-site');
A.ctx.setup(); assert.equal(A.triggers.length, 1, '다시 실행해도 트리거 하나');
// 2. 커서를 과거로 두고 새 글 두 건 → 글마다 한 통, 옛 글은 커서 앞이라 빠짐
A.props.cursor = '2026-12-27T00:00:00Z'; A.mails.length = 0;
db.push(doc('g1', '2026-12-27T01:00:00.100Z', { title: '[체인블록] 하트가 <b>안</b> 차요', body: '<script>alert(1)</script>\n내 메일 me@evil.com 그리고 www.evil.com 링크 https://evil.com', category: 'bug', email: 'me@example.com', state, status: 'open' }));
db.push(doc('w1', '2026-12-27T01:00:00.100Z', { title: '웹에서 쓴 글', body: '안녕하세요', category: 'other', status: 'open' }));
A.ctx.checkNewTickets();
assert.equal(A.mails.length, 2);
const g = A.mails.find((m) => m.subject.startsWith('[체인블록]'));
assert.equal(g.subject, '[체인블록] 하트가 <b>안</b> 차요'); // 글자 메일이라 태그는 글자로 보임
assert.ok(A.mails.some((m) => m.subject === '[홈페이지] 웹에서 쓴 글'));
assert.ok(!/https:\/\/evil/.test(g.body) && !/me@evil/.test(g.body) && !/www\.evil/.test(g.body), '링크 끊김');
const order = ['- 게임', '- 계정', '- 게임 상태', '- 구매', '- 오류', '- 기기', '- 그 밖'].map((h) => g.body.indexOf(h));
assert.ok(order.every((x, i) => x > 0 && (i === 0 || x > order[i - 1])), '상태 순서 ' + order);
assert.ok(g.body.includes('보석: -120') && g.body.includes('zz_new: 새 키') && g.body.includes('https://jmkfamily.github.io/support/admin/'));
// 3. 다시 돌려도 같은 글은 안 보냄(같은 시각 글 포함)
A.ctx.checkNewTickets(); assert.equal(A.mails.length, 2, '중복 없음');
// 4. 한 번에 여섯 건 → 한 통으로 묶음
for (let i = 0; i < 6; i++) db.push(doc('b' + i, `2026-12-27T02:00:0${i}Z`, { title: `글 ${i}`, body: 'b', category: 'bug', status: 'open' }));
A.ctx.checkNewTickets(); assert.equal(A.mails.length, 3); assert.equal(A.mails[2].subject, '[문의 알림] 새 문의 6건');
// 5. 한도가 거의 찼으면 두 건이어도 한 통
const B = makeCtx(15); B.props.cursor = '2026-12-27T02:00:00Z'; B.props.sent = '[]';
B.ctx.checkNewTickets(); assert.equal(B.mails.length, 1); assert.match(B.mails[0].subject, /새 문의 6건/);
// 6. 한도 0이면 보내지 않고 기억도 그대로(다음 날 보냄)
const C = makeCtx(0); C.props.cursor = '2026-12-27T02:00:00Z'; C.props.sent = '[]';
C.ctx.checkNewTickets(); assert.equal(C.mails.length, 0); assert.equal(C.props.cursor, '2026-12-27T02:00:00Z'); assert.equal(C.props.sent, '[]');
// 7. 받는 주소는 늘 하나
for (const m of [...A.mails, ...B.mails]) assert.equal(m.to, 'jmkfamilysupport@gmail.com');
console.log('통과 7/7'); console.log('---- 예시 메일 ----\n' + g.subject + '\n' + g.body);
