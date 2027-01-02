# 문의 게시판 → CS 메일 알림 켜기 (PC에서, 약 10분)

홈페이지 문의 게시판에 새 글이 오면 10분 안에 jmkfamilysupport@gmail.com 으로 메일이 옵니다. 돈은 들지 않습니다(구글 무료 기능).
게시판을 읽기만 하고, 메일은 이 주소 하나로만 보냅니다. 비밀번호나 키 파일은 만들지 않습니다.

준비: PC의 Chrome. 1부는 Firebase 프로젝트(jmkfamily-site)를 관리하는 계정으로, 2부는 jmkfamilysupport@gmail.com 계정으로 합니다.

## 1부. CS 계정에 게시판 읽기 권한 주기 (관리 계정으로)

1. Chrome 주소창에 아래 주소를 넣고 엽니다. 오른쪽 위 프로필이 Firebase 관리 계정인지 확인합니다.
   https://console.cloud.google.com/iam-admin/iam?project=jmkfamily-site
2. 위쪽의 **액세스 권한 부여** 단추를 누릅니다. (영어 화면이면 **Grant access**)
3. **새 주 구성원** 칸에 `jmkfamilysupport@gmail.com` 을 넣습니다.
4. **역할 선택**을 누르고 검색 칸에 `Cloud Datastore 뷰어` 를 넣어 고릅니다. (영어: Cloud Datastore Viewer)
5. **다른 역할 추가**를 누르고 `서비스 사용량 소비자` 를 넣어 고릅니다. (영어: Service Usage Consumer)
6. **저장**을 누릅니다.

두 역할 모두 읽기와 사용량 집계만 되는 가장 좁은 권한입니다. 글을 고치거나 지울 수 없습니다.

## 2부. 알림 설치 (CS 계정으로)

1. jmkfamilysupport@gmail.com 으로 로그인한 Chrome 창에서 https://script.google.com 을 엽니다. 다른 계정이 섞이지 않게 CS 계정 전용 프로필 창을 쓰면 좋습니다.
2. 왼쪽 위 **새 프로젝트**를 누릅니다.
3. 왼쪽 위 **제목 없는 프로젝트**를 눌러 `문의 알림` 으로 바꾸고 **이름 바꾸기**를 누릅니다.
4. 왼쪽 끝 톱니바퀴 **프로젝트 설정**을 누르고, **편집기에서 "appsscript.json" 매니페스트 파일 표시**에 체크합니다.
5. 왼쪽 끝 **<>** (편집기)를 누릅니다. 파일 목록에 **appsscript.json** 이 생겼습니다. 눌러서 안의 글을 모두 지우고(Ctrl+A, Delete) 아래 **코드 1**을 붙여 넣습니다.
6. 파일 목록의 **Code.gs** 를 눌러 안의 글을 모두 지우고 아래 **코드 2**를 붙여 넣습니다.
7. Ctrl+S 로 저장합니다(위쪽 디스크 모양 **프로젝트 저장**도 같습니다).
8. 위쪽 함수 고르는 칸에서 **setup** 을 고르고 **실행**을 누릅니다.
9. **승인 필요** 창이 뜨면:
   1. **권한 검토**를 누르고 jmkfamilysupport@gmail.com 을 고릅니다.
   2. **Google에서 확인하지 않은 앱** 화면이 나오면 왼쪽 아래 **고급** → **문의 알림(으)로 이동(안전하지 않음)** 을 누릅니다. 직접 만든 스크립트라 이 화면이 나오는 것이 정상입니다.
   3. 권한 목록이 나오면 확인하고 **허용**을 누릅니다. 항목마다 체크 칸이 있으면 **모두 선택**을 체크한 뒤 **계속**을 누릅니다.
10. 아래 **실행 로그**에 `설치 완료` 가 보이고, CS 메일함에 "[문의 알림] 설치 완료" 메일이 오면 끝입니다. 창은 닫아도 됩니다. 10분마다 저절로 돕니다.

**끝나면 채팅에 알려 주세요:** "설치 완료 메일 왔음" 또는 실행 로그에 나온 빨간 오류 문구 그대로. 알려 주시면 웹팀이 시험 문의를 하나 올려 메일이 오는지 함께 확인하고 시험 글은 지웁니다.

- 권한 목록에 "Google Cloud Datastore의 데이터 보기 및 관리"가 보이는데, 구글이 읽기 전용 항목을 따로 두지 않아서입니다. 실제로는 1부에서 준 읽기 역할만 쓸 수 있어 글을 고칠 수 없습니다.
- 끄려면: 같은 화면에서 함수 칸을 **stop** 으로 고르고 **실행**.
- 한 번에 여러 건이 오거나 하루 메일 한도(100통)에 가까우면 여러 건을 한 통으로 묶어 보냅니다. 설치한 뒤에 온 글부터 보냅니다.
- 메일 속 유저 글의 주소와 메일 주소는 눌리지 않게 끊어 둡니다. 답변 받을 주소를 복사할 때는 운영자 화면을 써 주세요.

## 코드 1 (appsscript.json)

```json
{
  "timeZone": "Asia/Seoul",
  "runtimeVersion": "V8",
  "exceptionLogging": "STACKDRIVER",
  "oauthScopes": [
    "https://www.googleapis.com/auth/datastore",
    "https://www.googleapis.com/auth/script.external_request",
    "https://www.googleapis.com/auth/script.send_mail",
    "https://www.googleapis.com/auth/script.scriptapp"
  ]
}
```

## 코드 2 (Code.gs)

```javascript
/**
 * JmkFamilyGames 문의 게시판 → CS 메일 알림 (Google Apps Script, 무료)
 *
 * CS 메일 계정에서 돌립니다. 10분마다 문의 게시판(Firestore tickets)에서 새 글만 읽어
 * 그 계정 자신(TO)에게 메일로 보냅니다. 받는 주소는 아래 TO 하나로 고정입니다.
 * - 읽기만 합니다(Firestore에 쓰지 않음). 권한은 Google Cloud에서 이 계정에 준
 *   "Cloud Datastore 뷰어" 역할이 막아 줍니다.
 * - 비밀값·키 파일 없음. 이 계정의 로그인으로 읽습니다.
 * - 메일은 글자(plain text)로만 보냅니다. 유저가 쓴 글 속 주소는 눌리는 링크가 되지 않게 끊어 둡니다.
 * - 같은 문의는 두 번 보내지 않습니다(마지막으로 본 시각과 보낸 글 번호를 기억).
 * - 하루 메일 한도(무료 100통)에 가까워지면 여러 건을 한 통으로 묶습니다.
 *
 * 처음 한 번: 위 메뉴에서 함수 "setup"을 골라 [실행]. 그 뒤로는 10분마다 저절로 돕니다.
 * 멈추려면: 함수 "stop"을 골라 [실행].
 */

var TO = 'jmkfamilysupport@gmail.com';
var PROJECT = 'jmkfamily-site';
var ADMIN_URL = 'https://jmkfamily.github.io/support/admin/';
var PAGE = 50;            // 한 번에 읽는 글 수
var DIGEST_AT = 5;        // 한 번에 이만큼 넘게 오면 한 통으로 묶음
var LOW_QUOTA = 20;       // 남은 하루 한도가 이 아래면 한 통으로 묶음
var KEEP_IDS = 300;       // 기억해 두는 보낸 글 번호 수

var GAMES = { chainblock: '체인블록', linkthebomb: '링크 크래시', slidecrash: 'Slap the Arrow', wayfinder: 'Slap the Arrow', hero21: '21용사',
  sneakytower: '조용한 타워', quiettower: '조용한 타워', paperfold: '종이접기 퍼즐', whirlpool: '소용돌이 키우기' };
var CATEGORIES = { bug: '버그·오류', account: '계정·데이터', payment: '결제', suggestion: '건의', privacy: '개인정보', other: '기타' };
var LABELS = { app: '게임', ver: '앱 버전', pkg: '패키지', shell: '셸 버전', store: '설치 경로', guest: '게스트 번호', signin: '로그인',
  lvl: '레벨', gems: '보석', hearts: '하트', coins: '코인', adfree: '광고 제거', game: '게임 상태', plays: '최근 판', saved: '마지막 서버 저장',
  buy1: '구매 1', buy2: '구매 2', buy3: '구매 3', back1: '환불 회수 1', back2: '환불 회수 2',
  err: '마지막 오류', err1: '오류 1', err2: '오류 2', err3: '오류 3', save_err: '저장 오류', ad_err: '광고 오류',
  os: 'OS', model: '기기', ram: '메모리(MB)', ram_free: '남은 메모리(MB)', disk: '남은 저장 공간(MB)', gpu: 'GPU', scr: '화면', net: '네트워크',
  lang: '언어', tz: '시간대', fps: 'FPS', t: '보낸 시각', note: '메모' };
// 게임 → 계정 → 게임 상태 → 구매 → 오류 → 기기 순서
var GROUPS = [
  ['게임', ['app', 'ver', 'pkg', 'shell', 'store']],
  ['계정', ['guest', 'signin']],
  ['게임 상태', ['lvl', 'gems', 'hearts', 'coins', 'adfree', 'game', 'plays', 'saved']],
  ['구매', ['buy1', 'buy2', 'buy3', 'back1', 'back2']],
  ['오류', ['err', 'err1', 'err2', 'err3', 'save_err', 'ad_err']],
  ['기기', ['os', 'model', 'ram', 'ram_free', 'disk', 'gpu', 'scr', 'net', 'lang', 'tz', 'fps']],
];

/** 처음 한 번 실행: 읽기와 메일 권한을 묻고, 10분 트리거를 겁니다. 설치 이후에 온 글부터 보냅니다. */
function setup() {
  stop();
  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty('cursor')) props.setProperty('cursor', new Date().toISOString());
  if (!props.getProperty('sent')) props.setProperty('sent', '[]');
  readTickets_(props.getProperty('cursor'), 1); // 읽기 권한 확인(안 되면 여기서 까닭을 알려 줌)
  ScriptApp.newTrigger('checkNewTickets').timeBased().everyMinutes(10).create();
  MailApp.sendEmail(TO, '[문의 알림] 설치 완료', '문의 게시판 알림을 켰습니다. 이제부터 10분마다 새 문의를 이 주소로 보냅니다.\n\n운영자 화면: ' + ADMIN_URL + '\n');
  console.log('설치 완료. 확인 메일을 ' + TO + ' 로 보냈습니다.');
}

/** 알림 끄기: 이 프로젝트의 트리거를 모두 지웁니다. */
function stop() {
  ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); });
}

/** 10분마다 도는 함수 */
function checkNewTickets() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return; // 앞 회차가 아직 돌고 있음
  try {
    var props = PropertiesService.getScriptProperties();
    var cursor = props.getProperty('cursor') || new Date().toISOString();
    var sent = JSON.parse(props.getProperty('sent') || '[]');
    var seen = {}; sent.forEach(function (id) { seen[id] = true; });
    var fresh = readTickets_(cursor, PAGE).filter(function (t) { return !seen[t.id]; });
    if (!fresh.length) return;

    var quota = MailApp.getRemainingDailyQuota();
    if (quota < 1) return; // 오늘 한도를 다 씀: 기억을 그대로 두고 내일 보냄
    if (fresh.length > DIGEST_AT || quota <= LOW_QUOTA || fresh.length > quota) {
      MailApp.sendEmail(TO, '[문의 알림] 새 문의 ' + fresh.length + '건', fresh.map(ticketText_).join('\n\n==============================\n\n') + footer_());
    } else {
      fresh.forEach(function (t) { MailApp.sendEmail(TO, subject_(t), ticketText_(t) + footer_()); });
    }

    fresh.forEach(function (t) { sent.push(t.id); });
    props.setProperty('sent', JSON.stringify(sent.slice(-KEEP_IDS)));
    props.setProperty('cursor', fresh[fresh.length - 1].createdAt); // 같은 시각 글은 sent로 거름
  } finally {
    lock.releaseLock();
  }
}

/** Firestore REST로 createdAt >= cursor 인 글을 오래된 순으로 읽음(읽기만) */
function readTickets_(cursor, limit) {
  var url = 'https://firestore.googleapis.com/v1/projects/' + PROJECT + '/databases/(default)/documents:runQuery';
  var query = { structuredQuery: {
    from: [{ collectionId: 'tickets' }],
    where: { fieldFilter: { field: { fieldPath: 'createdAt' }, op: 'GREATER_THAN_OR_EQUAL', value: { timestampValue: cursor } } },
    orderBy: [{ field: { fieldPath: 'createdAt' }, direction: 'ASCENDING' }],
    limit: limit } };
  var res = UrlFetchApp.fetch(url, {
    method: 'post', contentType: 'application/json', payload: JSON.stringify(query), muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'x-goog-user-project': PROJECT } });
  var code = res.getResponseCode();
  if (code !== 200) {
    var hint = code === 403 ? ' (안내 2단계: Google Cloud에서 이 계정에 "Cloud Datastore 뷰어"와 "서비스 사용량 소비자" 역할을 줬는지 확인해 주세요)' : '';
    throw new Error('문의 게시판을 읽지 못했습니다. HTTP ' + code + hint + '\n' + String(res.getContentText()).slice(0, 300));
  }
  return JSON.parse(res.getContentText()).filter(function (r) { return r.document; }).map(function (r) {
    var f = r.document.fields || {};
    var s = function (k) { return f[k] && f[k].stringValue != null ? String(f[k].stringValue) : ''; };
    return { id: r.document.name.split('/').pop(), category: s('category'), title: s('title'), body: s('body'), email: s('email'),
      state: s('state'), status: s('status'), createdAt: f.createdAt ? f.createdAt.timestampValue : cursor };
  });
}

/** 유저가 쓴 글: 제어 문자를 빼고, 주소·메일 주소가 눌리는 링크가 되지 않게 보이지 않는 글자(U+200B)로 끊음 */
function plain_(v) {
  return String(v == null ? '' : v)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u202A-\u202E\u2066-\u2069]/g, '')
    .replace(/:\/\//g, ':/\u200B/')
    .replace(/@/g, '@\u200B')
    .replace(/([A-Za-z0-9])\.(?=[A-Za-z0-9])/g, '$1.\u200B');
}
function oneLine_(v) { return plain_(v).replace(/\s+/g, ' ').trim(); }

function parseState_(json) {
  if (!json) return null;
  try { var o = JSON.parse(json); return o && typeof o === 'object' && !Array.isArray(o) ? o : null; } catch (e) { return null; }
}
function gameOf_(t) {
  var st = parseState_(t.state);
  if (st && st.app) return GAMES[st.app] || String(st.app);
  var m = /^\[([^\]]{1,24})\]/.exec(t.title);
  return m ? m[1] : '홈페이지';
}
function subject_(t) {
  var title = oneLine_(t.title).replace(/^\[[^\]]{1,24}\]\s*/, '');
  return ('[' + oneLine_(gameOf_(t)) + '] ' + (title || '(제목 없음)')).slice(0, 200);
}
function stateText_(json) {
  var st = parseState_(json);
  if (!st) return json ? '\n[기기·게임 상태]\n' + plain_(json).slice(0, 2000) + '\n' : '';
  var used = { v: true }, out = ['', '[기기·게임 상태] (주소로 넘어온 값이라 누구나 꾸밀 수 있습니다. 본인 확인에 쓰지 마세요)'];
  GROUPS.forEach(function (g) {
    var rows = g[1].filter(function (k) { return k in st; }).map(function (k) {
      used[k] = true; return '  ' + LABELS[k] + ': ' + oneLine_(k === 'app' ? (GAMES[st[k]] || st[k]) : st[k]);
    });
    if (rows.length) out.push('- ' + g[0], rows.join('\n'));
  });
  var rest = Object.keys(st).filter(function (k) { return !used[k]; }).map(function (k) { return '  ' + oneLine_(LABELS[k] || k) + ': ' + oneLine_(st[k]); });
  if (rest.length) out.push('- 그 밖', rest.join('\n'));
  return out.join('\n') + '\n';
}
function ticketText_(t) {
  var when = Utilities.formatDate(new Date(t.createdAt), 'Asia/Seoul', 'yyyy-MM-dd HH:mm');
  return [
    '제목: ' + subject_(t),
    '유형: ' + (CATEGORIES[t.category] || oneLine_(t.category)),
    '접수: ' + when + ' (한국 시간)',
    '답변 받을 이메일: ' + (t.email ? oneLine_(t.email) + ' (복사는 운영자 화면에서)' : '없음(게시판에서 답변 확인)'),
    '',
    '[내용]',
    plain_(t.body).slice(0, 2100),
    stateText_(t.state),
  ].join('\n');
}
function footer_() {
  return '\n\n답변은 운영자 화면에서 남겨 주세요: ' + ADMIN_URL + '\n(이 메일은 문의 게시판 알림이 자동으로 보냈습니다)\n';
}
```

---
원본 파일: `tools/cs-mail/cs-notify.gs`, `tools/cs-mail/appsscript.json`. 고치면 이 안내의 코드도 다시 만듭니다. 로컬 시험: `node tools/cs-mail/cs-notify.test.mjs`, 에뮬레이터 시험: `firebase emulators:exec --only firestore --project demo-jmkfamily "node tools/cs-mail/cs-notify.emu.mjs"` (JDK 11 이상).
