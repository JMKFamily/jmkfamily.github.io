// 문의 게시판 공통: Firebase 고정 버전 CDN 모듈, 한·영 도우미, 표시용 도우미.
import cfg from './firebase-config.js';

export const V = '11.10.0';
const CDN = `https://www.gstatic.com/firebasejs/${V}/`;
const ok = !!(cfg.firebase.projectId && cfg.firebase.apiKey);
export const enabled = ok && !!cfg.board;
export const adminEnabled = ok && !!cfg.admin;

export const lang = () => (document.documentElement.getAttribute('data-lang') === 'en' ? 'en' : 'ko');
export const T = (ko, en) => (lang() === 'en' ? en : ko);
export const $ = (s, r = document) => r.querySelector(s);
export const onLang = (fn) => new MutationObserver(fn).observe(document.documentElement, { attributes: true, attributeFilter: ['data-lang'] });

export const CATEGORIES = { bug: ['버그·오류', 'Bug'], account: ['계정·데이터', 'Account / data'], payment: ['결제', 'Payment'], suggestion: ['건의', 'Suggestion'], privacy: ['개인정보', 'Privacy'], other: ['기타', 'Other'] };
export const catName = (k) => (CATEGORIES[k] ? T(...CATEGORIES[k]) : k);
export const statusName = (s) => (s === 'answered' ? T('답변 완료', 'Answered') : T('접수', 'Received'));
export const fmtDate = (ts) => { try { const d = ts.toDate(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; } catch (e) { return ''; } };

// 접수 번호: 헷갈리는 글자(0 O 1 I L) 제외 31종 x 10자
const ALPHA = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
export function newReceipt() {
  const out = []; const buf = new Uint8Array(40); crypto.getRandomValues(buf);
  for (const b of buf) { if (b < 248) out.push(ALPHA[b % 31]); if (out.length === 10) break; } // 248 = 31 x 8 (치우침 방지)
  return out.length === 10 ? out.join('') : newReceipt();
}
export const normReceipt = (s) => String(s || '').toUpperCase().replace(/[^A-Z2-9]/g, '');
export const showReceipt = (r) => `${r.slice(0, 5)}-${r.slice(5)}`;

// 문서 ID = PBKDF2-SHA256(비밀번호, salt "jmk-cs:"+접수번호, 15만 회) 16진수 64자
export async function ticketId(receipt, password) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(password.normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('jmk-cs:' + receipt), iterations: 150000 }, key, 256);
  return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

let fb;
export async function firebase() {
  if (fb) return fb;
  fb = (async () => {
    const [app, auth, fs] = await Promise.all([import(CDN + 'firebase-app.js'), import(CDN + 'firebase-auth.js'), import(CDN + 'firebase-firestore.js')]);
    const a = app.initializeApp(cfg.firebase);
    return { app: a, auth: auth.getAuth(a), db: fs.getFirestore(a), A: auth, F: fs };
  })();
  return fb;
}
export async function ensureUser() {
  const f = await firebase();
  if (f.auth.currentUser) return f.auth.currentUser;
  return (await f.A.signInAnonymously(f.auth)).user;
}
export const errText = (e) => (e && e.code === 'permission-denied') ? T('권한이 없거나 접수 번호·비밀번호가 맞지 않습니다.', 'No permission, or the receipt number / password is wrong.')
  : (e && e.code === 'unavailable') ? T('연결할 수 없습니다. 잠시 뒤 다시 시도해 주세요.', 'Cannot connect. Please try again shortly.')
  : T('문제가 생겼습니다. 잠시 뒤 다시 시도해 주세요.', 'Something went wrong. Please try again shortly.');

// ---- 게임에서 넘어온 상태(주소 #cs=<base64url JSON>) ----
// 형식(공용 셸 팀과 맞춤): 한 단계 객체, 키 [a-z0-9_]{1,16} 최대 40개, 값은 120자 이하 문자열 또는 유한한 숫자.
// 필수 v=1, app=[a-z0-9]{2,24}. 검사를 통과한 값만 다시 JSON으로 만들어(2,000자 이하) 글과 함께 저장합니다.
// 키는 셸의 game_id(패키지 끝 이름과 다를 수 있음). 모르는 값은 그대로 보여 줌.
export const GAMES = { chainblock: ['체인블록', 'Chain Block'], linkthebomb: ['링크 크래시', 'Link the Bomb'], slidecrash: ['Slap the Arrow', 'Slap the Arrow'], hero21: ['21용사', '21Hero'], sneakytower: ['조용한 타워', 'Sneaky Tower'], paperfold: ['종이접기 퍼즐', 'Fold Shelf'], whirlpool: ['소용돌이 키우기', 'Guuuuulp!'] };
export const gameName = (app) => (GAMES[app] ? T(...GAMES[app]) : app);
export const STATE_MAX = 2000;
export function parseCsState(hash) {
  const m = /^#cs=([A-Za-z0-9_-]{8,2400})$/.exec(hash || '');
  if (!m) return null;
  try {
    const b64 = m[1].replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
    const raw = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const out = {};
    for (const [k, v] of Object.entries(raw)) {
      if (Object.keys(out).length >= 40) break;
      if (!/^[a-z0-9_]{1,16}$/.test(k)) continue;
      if (typeof v === 'number' && Number.isFinite(v)) out[k] = v;
      else if (typeof v === 'string') { const s = v.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 120); if (s) out[k] = s; }
    }
    if (out.v !== 1 || typeof out.app !== 'string' || !/^[a-z0-9]{2,24}$/.test(out.app)) return null;
    let json = JSON.stringify(out);
    while (json.length > STATE_MAX) { const ks = Object.keys(out); if (ks.length <= 2) return null; delete out[ks[ks.length - 1]]; json = JSON.stringify(out); }
    return { app: out.app, data: out, json };
  } catch (e) { return null; }
}
// 운영자 화면 표시용: 저장된 JSON을 [이름, 값] 줄로. 해석 실패 시 원문 한 줄.
const STATE_LABELS = { app: ['게임', 'Game'], ver: ['앱 버전', 'App version'], guest: ['게스트 번호', 'Guest number'], lvl: ['레벨', 'Level'], gems: ['보석', 'Gems'], hearts: ['하트', 'Hearts'], coins: ['코인', 'Coins'], adfree: ['광고 제거', 'Ad-free'], signin: ['로그인', 'Sign-in'], lang: ['언어', 'Language'], os: ['OS', 'OS'], model: ['기기', 'Device'], ram: ['메모리(MB)', 'RAM (MB)'], disk: ['남은 저장 공간(MB)', 'Free storage (MB)'], scr: ['화면', 'Screen'], fps: ['FPS', 'FPS'], err: ['마지막 오류', 'Last error'], t: ['보낸 시각', 'Sent at'],
  shell: ['셸 버전', 'Shell version'], pkg: ['패키지', 'Package'], store: ['설치 경로', 'Installed from'], tz: ['시간대', 'Time zone'], ram_free: ['남은 메모리(MB)', 'Free RAM (MB)'], gpu: ['GPU', 'GPU'], net: ['네트워크', 'Network'], game: ['게임 상태', 'Game status'], plays: ['최근 판', 'Recent plays'],
  buy1: ['구매 1', 'Purchase 1'], buy2: ['구매 2', 'Purchase 2'], buy3: ['구매 3', 'Purchase 3'], back1: ['환불 회수 1', 'Refund clawback 1'], back2: ['환불 회수 2', 'Refund clawback 2'], saved: ['마지막 서버 저장', 'Last server save'], save_err: ['저장 오류', 'Save error'], ad_err: ['광고 오류', 'Ad error'],
  err1: ['오류 1', 'Error 1'], err2: ['오류 2', 'Error 2'], err3: ['오류 3', 'Error 3'], note: ['메모', 'Note'] };
export function stateRows(json) {
  try {
    const o = JSON.parse(json); if (!o || typeof o !== 'object' || Array.isArray(o)) throw new Error('shape');
    // 셸은 키를 알파벳순으로 보냄: 보기 쉽게 STATE_LABELS에 적은 순서로 세우고, 모르는 키는 뒤에 둠
    const ORDER = ['app', 'ver', 'guest', 'signin', 'store', 'pkg', 'shell', 'lvl', 'gems', 'hearts', 'coins', 'adfree', 'game', 'plays', 'buy1', 'buy2', 'buy3', 'back1', 'back2', 'saved', 'save_err', 'ad_err', 'err', 'err1', 'err2', 'err3', 'os', 'model', 'ram', 'ram_free', 'disk', 'gpu', 'scr', 'net', 'lang', 'tz', 'fps', 't', 'note'];
    const rank = (k) => { const i = ORDER.indexOf(k); return i < 0 ? ORDER.length : i; };
    return Object.entries(o).filter(([k]) => k !== 'v').sort((x, y) => rank(x[0]) - rank(y[0])).map(([k, v]) => [STATE_LABELS[k] ? T(...STATE_LABELS[k]) : k, k === 'app' ? gameName(String(v)) : String(v)]);
  } catch (e) { return [[T('원문', 'Raw'), String(json)]]; }
}
