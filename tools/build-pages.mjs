#!/usr/bin/env node
// 페이지 조립: 공통 머리·푸터에 본문을 끼워 정적 HTML을 씁니다. 사용: node tools/build-pages.mjs
// 본문 카피는 web/docs/plan-v2.md 4절입니다. 빌드 결과(HTML)는 레포에 그대로 커밋합니다.
import { writeFileSync, mkdirSync, readFileSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { privacyBody } from './lib/privacy-body.mjs';
import { supportPages } from './lib/support-pages.mjs';
import { layout, pageHead, L, img, ORIGIN, EMAIL } from './lib/layout.mjs';
import { REDPILL, missing as rpMissing } from './lib/redpill.mjs';
import { STORIES, hasStory, storySrc, parseScreenplay } from './lib/screenplay.mjs';

const boardOn = /board:\s*true/.test(readFileSync(new URL('../assets/js/firebase-config.js', import.meta.url), 'utf8'));
const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ART = '/assets/games/gundraw/art';
const write = (p, html) => { const f = join(SITE, p); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, html); console.log('쓰기', p); };
// 2026-11-29 요청자: GunDraw는 웹 빌드 체험을 사이트에서 빼고 스토어 링크만 둠.
// GD_STORE가 비어 있으면 누를 수 없는 'Google Play 출시 예정' 글자 배지를 냅니다. 공개 출시되면 아래 주소를 넣으세요
// (로그인 없이 열리는지 먼저 확인. 내부 테스트 중에는 404). Google 공식 배지는 스토어 등록 페이지로 이어질 때만 쓸 수 있어 출시 전에는 글자 배지로 둡니다.
const GD_STORE = ''; // 'https://play.google.com/store/apps/details?id=com.jmkfamily.gundraw'
const gdStore = (cls = 'btn--play') => GD_STORE
  ? `<a class="btn ${cls}" href="${GD_STORE}" rel="noopener">${L('Google Play에서 받기 ↗', 'Get it on Google Play ↗')}</a>`
  : `<span class="store-soon">${L('Google Play 출시 예정', 'Coming to Google Play')}</span>`;

// 캐릭터 구역 데이터: 비어 있으면 구역을 출력하지 않습니다. 항목 { id, ko, en, lineKo, lineEn }. 원본: gamehub projects/gundraw/assets/v07/web/characters.json
const CAST = [
  { id: 'somi', ko: '소미', en: 'Somi', lineKo: '속을 알 수 없는 눈빛으로 분대원을 먼저 챙기는 사람', lineEn: 'Hard to read, yet always the first to look after her squad.' },
  { id: 'daon', ko: '다온', en: 'Daon', lineKo: '위험 앞에서도 웃으며 적을 도발하는 해결사', lineEn: 'She smirks at danger and dares the enemy to fire first.' },
  { id: 'bori', ko: '보리', en: 'Bori', lineKo: '작은 몸으로 겁 없이 가장 먼저 뛰어드는 돌격수', lineEn: 'Small, bright and fearless, she is first through the breach.' },
  { id: 'ari', ko: '아리', en: 'Ari', lineKo: '느긋하게 늘어져 있다가 농담 한마디로 판을 뒤집는 기술병', lineEn: 'Lazy and quick with a joke, yet she always gets the rig running.' },
];
// 컨셉아트: 캐릭터 → 그림 목록. 개수는 자유(1장이든 여러 장이든 목록에 넣은 만큼 나옴). 2026-12-04 요청자: 3장 고정 없앰.
// 항목 { f: 파일 이름 앞부분, ko, en: alt·확대 설명, w, h: 원본 크기(생략하면 900×1200 = 3:4) }
// 파일: assets/games/gundraw/art/<f>-900.webp(필수)·<f>-450.webp. 파일이 없는 항목은 건너뛰고, 그림이 하나도 없는 캐릭터는 탭에서 뺍니다.
// 배치: 폰은 1장이면 가운데 한 장, 2장 이상이면 가로로 넘김(다음 그림이 살짝 보임). 900부터 1~4장은 한 줄, 5장 이상은 3열로 줄바꿈.
const CONCEPT = {
  somi: [
    { f: 'concept-somi-1', ko: '복도에 정면으로 선 전투복 차림의 소미', en: 'Somi in her combat suit, standing in a corridor' },
    { f: 'concept-somi-2', ko: '휴게실 소파에서 커피를 든 니트 차림의 소미', en: 'Somi off duty in a knit sweater, holding a coffee on the lounge sofa' },
    { f: 'concept-somi-3', ko: '도시 야경이 보이는 옥상에서 뒤돌아보는 소미', en: 'Somi glancing back on a rooftop above the city at night' },
  ],
  daon: [
    { f: 'concept-daon-1', ko: '복도 벽에 기대 팔짱을 낀 다온', en: 'Daon leaning on a corridor wall, arms crossed' },
    { f: 'concept-daon-2', ko: '휴게실 바 의자에 다리를 꼬고 앉은 원피스 차림의 다온', en: 'Daon in a fitted dress, legs crossed on a lounge bar stool' },
    { f: 'concept-daon-3', ko: '실크 슬립 차림으로 침대에 팔꿈치를 괴고 누운 다온', en: 'Daon in a silk slip, propped on one elbow on the bed' },
  ],
  bori: [
    { f: 'concept-bori-1', ko: '총을 들고 복도를 뛰어오르는 보리', en: 'Bori leaping down a corridor, rifle in hand' },
    { f: 'concept-bori-2', ko: '거리에서 풍선껌을 불며 브이를 하는 후드 차림의 보리', en: 'Bori in a hoodie on the street, blowing a bubble and flashing a V' },
    { f: 'concept-bori-3', ko: '쪼그려 앉아 총을 끌어안은 보리', en: 'Bori crouching with her rifle hugged close' },
  ],
  ari: [
    { f: 'concept-ari-1', ko: '정비고 작업대 앞에서 공구를 든 아리', en: 'Ari holding a tool at the repair-bay workbench' },
    { f: 'concept-ari-2', ko: '부품이 널린 책상에 엎드려 잠든 아리', en: 'Ari asleep face-down on a desk covered in parts' },
    { f: 'concept-ari-3', ko: '벽에 기대 홀로그램 큐브를 띄우고 손을 흔드는 아리', en: 'Ari leaning on a wall, waving with a hologram cube in hand' },
  ],
};

// ---------- 그림 자리 (plan-v2 6.2): 파일이 있으면 출력, 없으면 빈 문자열 ----------
// main: 기본 파일(큰 폭부터), alt: 좁은 화면용 다른 크롭(<picture> source). 파일명은 ${base}-${폭}.webp
const SLOTS = {
  hero: { main: { base: 'hero', widths: [1000, 640], w: 1000, h: 1250, sizes: '(max-width: 1199px) 46vw, 540px' }, narrow: { base: 'hero-sq', widths: [768, 480], max: 899, sizes: '(max-width: 600px) 92vw, 560px' }, high: true },
  story: { main: { base: 'story', widths: [1024, 768, 480], w: 1024, h: 683, sizes: '(max-width: 899px) 92vw, 520px' } },
  // 2026-12-04 GunDraw 히어로 배너(gamehub 9e398c114 scene-1-hero-banner.png, 3168×1258): 600 이상은 원본 비율 그대로.
  //   폰(599 이하)은 세로 분대 전투 포스터(7927e82f9 scene-2-squad-battle.png 1852×2304)를 4:5로 쓴 banner-m
  banner: { main: { base: 'banner', widths: [1600, 960], w: 1600, h: 635, sizes: '(max-width: 1199px) 92vw, 1080px' }, narrow: { base: 'banner-m', widths: [900, 600], max: 599, sizes: '92vw' }, high: true },
  card: { main: { base: 'card', widths: [1280, 960, 480], w: 1280, h: 720, sizes: '(max-width: 899px) 92vw, 880px' } },
};
const has = (rel) => existsSync(join(SITE, 'assets/games/gundraw/art', rel));
const setOf = (m) => { const f = m.widths.filter((w) => has(`${m.base}-${w}.webp`)); return { f, srcset: f.map((w) => `${ART}/${m.base}-${w}.webp ${w}w`).join(', ') }; };
// 라이트박스(site.js): 누르면 검은 화면에 크게. 같은 group끼리 좌우로 넘김. 설명은 data-cap(KO)·data-cap-en
const zoomAttr = (group, ko, en, capKo = ko, capEn = en) => ` data-zoom="${group}" data-cap="${capKo}" data-cap-en="${capEn}" tabindex="0" role="button" aria-label="${ko} 크게 보기" data-en-label="View larger: ${en}"`;
function visual(slot, { alt = '', altEn = '', cls = '', zoom = false } = {}) {
  const s = SLOTS[slot], m = setOf(s.main);
  if (!m.f.length) return '';
  const tag = img(`${ART}/${s.main.base}-${m.f[0]}.webp`, s.main.w, s.main.h, { alt, altEn, srcset: m.srcset, sizes: s.main.sizes, high: !!s.high, lazy: !s.high });
  const n = s.narrow && setOf(s.narrow);
  const pic = n && n.f.length ? `<picture><source media="(max-width: ${s.narrow.max}px)" srcset="${n.srcset}" sizes="${s.narrow.sizes}">${tag}</picture>` : tag;
  return `<figure class="visual visual--${slot}${cls}"${zoom ? zoomAttr(slot, alt, altEn) : ''}>${pic}</figure>`;
}

// ---------- 공통 조각 ----------
const HERO_ALT = { zoom: true, alt: '밤의 기지에서 몰려드는 외계 벌레 떼를 향해 총을 쏘는 요원 네 명', altEn: 'Four agents firing at a swarm of alien bugs at a base at night' };
const GENRE = ['외계인 슈팅', 'Alien shooter'];
const heroBlock = (compact) => {
  const vis = visual('banner', HERO_ALT);
  return `<section class="hero${compact ? ' hero--compact' : ''}${vis ? ' hero--banner' : ''}">
  <div class="wrap hero__in">
    <div class="hero__copy">
      <p class="hero__tag">${compact ? L(...GENRE) : L('GunDraw · ' + GENRE[0], 'GunDraw · ' + GENRE[1])}</p>
      ${compact ? '<h1 class="hero__title">GunDraw</h1>' : `<h1 class="hero__title">${L('꿈속에<br>갇혔다.', 'Trapped<br>in a dream.')}</h1>`}
      <p class="hero__lead">${compact ? L('외계 보스 코텍스에게 진 분대가 꿈속에 갇혔습니다. 총을 뽑아 무장하고, 외계인을 물리치며 빠져나가세요.', 'Beaten by the alien boss Cortex, the squad is trapped in a dream. Pull guns, gear up and fight your way out.') : L('총을 뽑아 무장하고, 외계인을 물리치며 꿈에서 빠져나가세요.', 'Pull guns, gear up and fight your way out of the dream.')}</p>
      <div class="hero__cta">
        ${gdStore()}${compact ? '' : `
        <a class="text-link" href="/games/gundraw/">${L('게임 자세히 보기 ›', 'About the game ›')}</a>`}
      </div>
    </div>${vis ? '\n    ' + vis : ''}
  </div>
</section>`;
};

const step = (n, ko, en, dko, den) => `<article class="step reveal" style="--i:${Math.min(n - 1, 6)}">
        <span class="step__num" aria-hidden="true">${n}</span>
        <div class="step__body"><h3 class="step__title">${L(ko, en)}</h3><p>${L(dko, den)}</p></div>
      </article>`;

const stepsBlock = () => {
  return `<section class="section section--alt">
  <div class="wrap">
    <header class="section__head">
      <h2 class="section__title">${L('게임 소개', 'How it plays')}</h2>
    </header>
    <div class="steps">
      ${step(1, '나아간다', 'Push on', '외계인을 물리치며 꿈속 스테이지를 하나씩 넘습니다.', 'Beat the aliens and clear the dream one stage at a time.')}
      ${step(2, '뽑는다', 'Pull', '뽑기로 얻은 총을 분대원에게 장착합니다. 같은 총을 또 얻으면 그 총이 강해집니다.', 'Pull guns and hand them to your squad. Land the same gun again and it gets stronger.')}
      ${step(3, '찾는다', 'Find', '추락한 비행선에서 흩어진 분대원을 찾으면 분대에 다시 합류합니다.', 'Find scattered squadmates in crashed ships and bring them back.')}
      ${step(4, '다이브한다', 'Dive', '더 깊은 꿈으로 다이브하면 외계인이 강해지는 만큼 보상도 커집니다.', 'Dive deeper into the dream. Tougher aliens, bigger rewards.')}
    </div>
  </div>
</section>`;
};

// 캐릭터 구역: CAST가 비면(또는 그림이 없으면) 출력하지 않음
const castBlock = () => {
  const list = CAST.filter((c) => has(`cast-${c.id}-900.webp`));
  if (!list.length) return '';
  const fig = (c) => {
    const ws = [900, 450].filter((w) => has(`cast-${c.id}-${w}.webp`));
    return `<figure class="cast__art"${zoomAttr('cast', c.ko, c.en, `${c.ko} · ${c.lineKo}`, `${c.en} · ${c.lineEn}`)}>${img(`${ART}/cast-${c.id}-${ws[0]}.webp`, 900, 1200, { alt: '', srcset: ws.map((w) => `${ART}/cast-${c.id}-${w}.webp ${w}w`).join(', '), sizes: '(max-width: 899px) 45vw, 260px' })}</figure>`;
  };
  const one = list.length === 1;
  return `<section class="section cast${one ? ' cast--solo' : ''}">
  <div class="wrap">
    <header class="section__head">
      <h2 class="section__title">${L('캐릭터', 'Characters')}</h2>
    </header>
    <div class="cast__grid">
      ${list.map((c) => `<article class="cast__card reveal">${fig(c)}<div><h3 class="cast__name">${L(c.ko, c.en)}</h3><p class="cast__line">${L(c.lineKo, c.lineEn)}</p></div></article>`).join('\n      ')}
    </div>
  </div>
</section>`;
};

// 컨셉아트: 캐릭터 탭 + 그림 n장(CONCEPT 목록). JS 없으면 캐릭터별로 차례로 모두 보임
const conceptBlock = () => {
  const list = CAST.map((c) => ({ ...c, cuts: (CONCEPT[c.id] || []).filter((a) => has(`${a.f}-900.webp`)) })).filter((c) => c.cuts.length);
  if (!list.length) return '';
  const tabs = list.length > 1;
  const cut = (c, a, solo) => {
    const w = a.w || 900, h = a.h || 1200, ratio = w * 4 === h * 3 ? '' : ` style="aspect-ratio: ${w} / ${h}"`;
    const ws = [900, 450].filter((x) => has(`${a.f}-${x}.webp`));
    return `<figure class="cast__art concept__cut"${ratio}${zoomAttr(`concept-${c.id}`, a.ko, a.en)}>${img(`${ART}/${a.f}-${ws[0]}.webp`, w, h, { alt: a.ko, altEn: a.en, srcset: ws.map((x) => `${ART}/${a.f}-${x}.webp ${x}w`).join(', '), sizes: solo ? '(max-width: 599px) 86vw, 400px' : '(max-width: 599px) 72vw, (max-width: 899px) 44vw, 340px' })}</figure>`;
  };
  const tab = (c, i) => `<button type="button" class="concept__tab" role="tab" id="concept-tab-${c.id}" aria-controls="concept-${c.id}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}"><span class="concept__face"><img src="${ART}/cast-${c.id}-450.webp" alt="" width="450" height="600" loading="lazy" decoding="async"></span><span>${L(c.ko, c.en)}</span></button>`;
  const panel = (c) => `<div class="concept__panel"${tabs ? ` role="tabpanel" id="concept-${c.id}" aria-labelledby="concept-tab-${c.id}"` : ''}>
        <h3 class="concept__name">${L(c.ko, c.en)}</h3>
        <div class="concept__row" data-n="${Math.min(c.cuts.length, 5)}"${c.cuts.length > 1 ? ` tabindex="0" aria-label="${c.ko} 아트 ${c.cuts.length}장" data-en-label="${c.en} art, ${c.cuts.length} images"` : ''}>
          ${c.cuts.map((a) => cut(c, a, c.cuts.length === 1)).join('\n          ')}
        </div>
      </div>`;
  return `<section class="section section--alt concept" id="concept-art">
  <div class="wrap">
    <header class="section__head">
      <h2 class="section__title">${L('아트', 'Art')}</h2>
    </header>
    <div class="concept__box reveal" data-js="concept">${tabs ? `
      <div class="concept__tabs" role="tablist" aria-label="캐릭터 고르기" data-en-label="Pick a character">
        ${list.map(tab).join('\n        ')}
      </div>` : ''}
      ${list.map(panel).join('\n      ')}
    </div>
  </div>
</section>`;
};

// 플레이 화면: shots 파일이 없으면 구역을 출력하지 않음 (새 화면 재촬영 뒤 파일이 오면 자동 표시)
const SHOTS = [['title', 'GunDraw 시작 화면', 'GunDraw start screen'], ['new-gun', '뽑기로 새 총을 얻는 화면', 'Getting a new gun from a pull'], ['battle', '외계인을 막는 전투 화면', 'Battle screen: holding off the aliens']];
// 2026-11-27 요청자 결정: 지금 플레이 화면은 예전 파스텔 UI라 구역을 끔. v0.8 화면을 다시 찍으면 true로 되돌림
const SHOTS_ON = false;
const shotsBlock = () => {
  if (!SHOTS_ON) return '';
  const G = '/assets/games/gundraw';
  const list = SHOTS.filter(([n]) => existsSync(join(SITE, G, 'shots', n + '.webp')));
  if (!list.length) return '';
  return `<section class="section section--tight">
  <div class="wrap">
    <header class="section__head">
      <p class="section__eyebrow">${L('플레이 화면', 'Gameplay')}</p>
    </header>
    <div class="shots reveal" tabindex="0" aria-label="플레이 화면" data-en-label="Gameplay screens">
      ${list.map(([n, ko, en]) => `<figure class="shot">${img(`${G}/shots/${n}.webp`, 720, 1340, { alt: ko, altEn: en, srcset: `${G}/shots/${n}-360w.webp 360w, ${G}/shots/${n}.webp 720w`, sizes: '(max-width: 700px) 62vw, 260px' })}</figure>`).join('\n      ')}
    </div>
  </div>
</section>`;
};

// 개발 이야기: 허브·개발실 링크가 둘 다 꺼지면 구역은 숨김 상태 그대로(site.js가 하나라도 켜지면 표시)
const storyBlock = ({ home = false } = {}) => {
  const vis = visual('story', { alt: '작전실 홀로그램 테이블에 모여 작전을 짜는 요원 네 명', altEn: 'The four agents planning around a holographic table in the ops room', cls: ' reveal', zoom: true });
  return `<section class="section section--alt story${vis ? ' story--has-visual' : ''}" data-js="story" hidden>
  <div class="wrap story__in">
    <div class="story__copy">
      <p class="section__eyebrow">${L('개발 이야기', 'Dev story')}</p>
      <h2 class="section__title">${L('만드는 과정을 그대로 공개합니다.', 'Built in the open.')}</h2>
      <p class="section__lead">${home ? L('기획부터 그림, 테스트까지 게임이 만들어지는 과정을 볼 수 있습니다.', 'Follow each game from design to art to testing.') : L('GunDraw는 지금도 만들어지는 중입니다. 기획부터 그림, 테스트까지 과정을 볼 수 있습니다.', 'GunDraw is still in the making. Follow it from design to art to testing.')}</p>
      <p class="story__links">
        <a class="text-link" data-js="hub-link" href="#" rel="nofollow noopener" target="_blank" hidden>${L('개발 로그 ›', 'Development log ›')}</a>
        <a class="text-link" data-js="office-link" href="#" rel="nofollow noopener" target="_blank" hidden>${L('개발실 구경 ↗', 'Visit the dev office ↗')}</a>
      </p>
    </div>${vis ? '\n    ' + vis : ''}
  </div>
</section>`;
};

const SOON = [['썰물 영장 Ebbwrit', '카드 결투', 'Card duel'], ['Pairpaint 짝꿍색칠', '퍼즐', 'Puzzle'], ['Reverbound', '리듬 러너', 'Rhythm runner'], ['Tickadrum', '리듬', 'Rhythm'], ['Tossaloft 높이통통', '리듬', 'Rhythm']];
const CARD_ALT = ['밤의 기지 방벽에서 다가오는 외계 생물을 향해 사격하는 분대 네 명', 'A four-member squad firing at incoming aliens on a base wall at night'];
const featuredCard = (descHtml, cls = '', style = '') => `<a class="game-card${cls}" href="/games/gundraw/"${style}>
        <div class="game-card__art">${visual('card', { alt: CARD_ALT[0], altEn: CARD_ALT[1] }) || '<span aria-hidden="true">GunDraw</span>'}</div>
        <div class="game-card__body">
          <h3 class="game-card__title">GunDraw</h3>
          <p class="game-card__desc">${descHtml}</p>
          <p class="tag-list"><span class="tag tag--web">${GD_STORE ? 'Google Play' : L('Google Play 출시 예정', 'Coming to Google Play')}</span><span class="tag">Android</span></p>
          <span class="game-card__more text-link">${L('게임 자세히 보기 ›', 'About the game ›')}</span>
        </div>
      </a>`;
// ---------- RedPill(두 번째 게임, 프로토타입) — 내용은 tools/lib/redpill.mjs. 필수 문구와 카드 그림이 다 있어야 켜짐 ----------
const RP = REDPILL;
const rpSet = (base, ws) => ws.filter((w) => existsSync(join(SITE, RP.art.slice(1), `${base}-${w}.webp`)));
const RP_CARD = rpSet('card', [1280, 960, 640]);
const RP_MISS = [...rpMissing(), ...(RP_CARD.length ? [] : ['card 그림'])];
const RP_ON = !RP_MISS.length;
console.log(RP_ON ? 'RedPill 켜짐' : `RedPill 꺼짐 (비어 있음: ${RP_MISS.join(', ')})`);
const rpTags = () => `<p class="tag-list"><span class="tag">${L('웹 데모', 'Web demo')}</span><span class="tag">${L('PC 출시 예정', 'Coming to PC')}</span></p>`;
const rpFull = (cls = 'btn--ghost') => RP.full ? `<a class="btn ${cls}" href="${RP.full}" rel="noopener">${L('풀버전', 'Full version')}<span class="btn__tag">${L('개발 중', 'In development')}</span></a>` : '';
const rpCard = (cls = '', style = '') => !RP_ON ? '' : `<a class="game-card game-card--pixel${cls}" href="${RP.href}"${style}>
        <div class="game-card__art">${img(`${RP.art}/card-${RP_CARD[0]}.webp`, 1280, 720, { alt: RP.cardAlt[0], altEn: RP.cardAlt[1], srcset: RP_CARD.map((w) => `${RP.art}/card-${w}.webp ${w}w`).join(', '), sizes: SLOTS.card.main.sizes })}</div>
        <div class="game-card__body">
          <h3 class="game-card__title">${RP.name}</h3>
          <p class="game-card__desc">${L(...RP.card)}</p>
          ${rpTags()}
          <span class="game-card__more text-link">${L('게임 자세히 보기 ›', 'About the game ›')}</span>
        </div>
      </a>`;

const gameGrid = () => `<div class="game-grid">
      ${featuredCard(L(...GENRE), ' enter', ' style="--d:120ms"')}${RP_ON ? '\n      ' + rpCard(' enter', ' style="--d:140ms"') : ''}
      ${SOON.map(([n, ko, en], i) => `<div class="game-soon enter" style="--d:160ms;--i:${i}">
        <span class="game-soon__name">${n}</span>
        <span class="game-soon__genre">${L(ko, en)}</span>
        <span class="game-soon__badge">${L('준비 중', 'In the works')}</span>
      </div>`).join('\n      ')}
    </div>`;

const gamesBlock = () => `<section class="section">
  <div class="wrap">
    <header class="section__head">
      <p class="section__eyebrow">${L('게임', 'Games')}</p>
      <h2 class="section__title">${L('JmkFamily의 게임', 'Games by JmkFamily')}</h2>
      <p class="section__lead">${L('짧고 손맛 좋은 모바일 게임.', 'Short, tight mobile games.')}</p>
    </header>
    ${gameGrid()}
  </div>
</section>`;

const playBand = (related = '') => `<section class="section section--band play-band">
  <div class="wrap">
    <h2 class="section__title">${GD_STORE ? L('Google Play에서 받으세요.', 'Get it on Google Play.') : L('Google Play 출시를 준비하고 있습니다.', 'Getting ready for Google Play.')}</h2>
    ${gdStore('btn--dark btn--play')}
    <p class="play-band__note">${L('GunDraw는 Android용으로 나옵니다.', 'GunDraw is made for Android.')}</p>${related}
  </div>
</section>`;

// ---------- 홈 ----------
const GAME_DESC_KO = '외계 보스에게 져서 꿈속에 갇힌 분대. 총을 뽑아 무장하고 외계인을 물리치며 빠져나가는 슈팅 게임, GunDraw. Google Play 출시 예정.';
const GAME_DESC_EN = 'GunDraw: beaten by an alien boss, your squad is trapped in a dream. Pull guns, gear up and fight your way out. Coming to Google Play.';
const GAME_OG = ORIGIN + '/assets/games/gundraw/og-1200x630.jpg';
const HOME_DESC_KO = 'JmkFamily는 AI와 함께 게임을 만드는 개인 개발자입니다. 대표 게임 GunDraw는 Google Play 출시를 준비하고 있습니다.';
const HOME_DESC_EN = 'JmkFamily is a solo developer making games with AI. The featured game, GunDraw, is coming to Google Play.';

const brandHero = () => {
  const vis = visual('banner', HERO_ALT);
  return `<section class="hero${vis ? ' hero--banner' : ''}">
  <div class="wrap hero__in">
    <div class="hero__copy">
      <img class="hero__mark" src="/assets/brand/jmkfamily-symbol.svg" alt="" width="136" height="136">
      <p class="hero__tag">JmkFamily</p>
      <h1 class="hero__title">${L('재미있는<br>게임을 만듭니다.', 'I make<br>fun games.')}</h1>
      <p class="hero__lead">${L('JmkFamily는 AI와 함께 게임을 만드는 개인 개발자입니다. 다듬은 게임은 모바일과 PC로 내놓습니다.', 'JmkFamily is a solo developer who makes games with AI and ships the polished ones on mobile and PC.')}</p>
      <div class="hero__cta">
        <a class="btn btn--play" href="/games/">${L('게임 보기', 'See the games')}</a>
        <a class="text-link" href="/contact/">${L('문의하기 ›', 'Contact ›')}</a>
      </div>
    </div>${vis ? '\n    ' + vis : ''}
  </div>
</section>`;
};

const aboutBlock = () => `<section class="section section--alt">
  <div class="wrap">
    <header class="section__head">
      <p class="section__eyebrow">${L('소개', 'About')}</p>
      <h2 class="section__title">${L('AI를 도구로 씁니다.', 'AI is part of the toolkit.')}</h2>
      <p class="section__lead">${L('기획, 아트, 개발, 테스트에 AI 에이전트와 AI 이미지 생성을 씁니다. 무엇을 만들고 무엇을 내놓을지는 개발자가 정합니다. 만드는 과정은 개발 로그로 공개합니다.', 'AI agents and AI image generation help with design, art, code and testing. The developer decides what to make and what ships. The process is shared in the dev log.')}</p>
    </header>
    <div class="steps">
      ${step(1, '웹에서 먼저 시험', 'Tested on the web first', '만드는 중인 게임은 웹에서 먼저 시험합니다. 다듬은 뒤에는 모바일 앱이나 PC 게임으로 냅니다.', 'Games in progress are tried out on the web first. Once polished, they ship as mobile apps or PC games.')}
      ${step(2, '만드는 중에도 공개', 'Open while in progress', '완성 전 빌드도 개발 중이라고 밝히고 올립니다.', 'Unfinished builds go up too, marked as work in progress.')}
      ${step(3, '문의는 운영자에게', 'Questions go to the operator', '이메일로 받아 운영자가 읽고 답합니다.', 'Email goes to the operator, who reads and answers it.')}
    </div>
  </div>
</section>`;

const featuredBlock = () => `<section class="section" id="featured">
  <div class="wrap">
    <header class="section__head">
      <p class="section__eyebrow">${RP_ON ? L('대표 게임', 'Featured games') : L('대표 게임', 'Featured game')}</p>
      <h2 class="section__title">${L('지금 만들고 있는 게임', 'What I am making now')}</h2>
    </header>
    <div class="game-grid game-grid--featured reveal">
      ${featuredCard(L('총을 뽑아 분대를 무장하고, 외계인을 물리치며 꿈에서 빠져나가는 게임', 'Pull guns, arm your squad and fight your way out of an alien dream.'))}${RP_ON ? '\n      ' + rpCard() : ''}
    </div>
    <p class="hero__cta">
      ${GD_STORE ? gdStore() : ''}${RP_ON ? `
      <a class="btn btn--ghost" href="${RP.play}" rel="noopener">${L('RedPill 데모 체험', 'Try the RedPill demo')}</a>${RP.full ? '\n      ' + rpFull() : ''}` : ''}
      <a class="text-link" href="/games/">${L('게임 전체 보기 ›', 'All games ›')}</a>
    </p>
  </div>
</section>`;

const contactBand = () => `<section class="section section--band play-band">
  <div class="wrap">
    <h2 class="section__title">${L('궁금한 점은 운영자에게 물어보세요.', 'Send your questions to the operator.')}</h2>
    <a class="btn btn--dark" href="/contact/">${L('문의하기', 'Contact')}</a>
    <p class="play-band__note"><a href="mailto:${EMAIL}">${EMAIL}</a></p>
  </div>
</section>`;

write('index.html', layout({
  path: '/', current: 'home', titleKo: 'JmkFamily — AI와 함께 게임을 만드는 개인 개발자', titleEn: 'JmkFamily — Solo developer making games with AI', descKo: HOME_DESC_KO, descEn: HOME_DESC_EN,
  body: [brandHero(), aboutBlock(), featuredBlock(), castBlock(), storyBlock({ home: true }), contactBand()].join('\n\n'),
}));

// ---------- 게임 목록 ----------
write('games/index.html', layout({
  path: '/games/', current: 'games', titleKo: '게임 — JmkFamily', titleEn: 'Games — JmkFamily', descKo: 'JmkFamily가 만든 게임 목록.', descEn: 'Games by JmkFamily.',
  body: `${pageHead(L('게임', 'Games'), L('JmkFamily의 게임', 'Games by JmkFamily'), L('지금 해 볼 수 있는 게임과 준비 중인 게임을 모았습니다.', 'Games you can play now, and games in the works.'))}
<section class="section section--tight">
  <div class="wrap">
    ${gameGrid()}
  </div>
</section>`,
}));

// ---------- 스토리(대본집) ----------
// 원고(content/story/<slug>.md)가 있을 때만 상세 페이지에 '스토리' 구역을 넣고 /games/<slug>/story/를 씁니다.
const storyBook = (slug) => hasStory(SITE, slug) ? parseScreenplay(readFileSync(storySrc(SITE, slug), 'utf8')) : null;
const BOOK = Object.fromEntries(Object.keys(STORIES).map((k) => [k, storyBook(k)]));
const sceneCount = (b) => b.blocks.filter((x) => x.t === 'scene').length;
const storySection = (slug) => {
  const b = BOOK[slug], g = STORIES[slug]; if (!b) return '';
  return `<section class="section" id="screenplay">
  <div class="wrap wrap--narrow">
    <header class="section__head">
      <h2 class="section__title">${L('스토리', 'Story')}</h2>
      <p class="section__lead">${g.warn ? L('게임 속 이야기를 영화 대본 형식으로 처음부터 끝까지 읽을 수 있습니다. 결말까지 들어 있으니 데모를 먼저 해 보는 것을 권합니다.', 'Read the whole story as a film-style screenplay. It includes the ending, so you may want to play the demo first.') : L('게임 속 이야기를 영화 대본 형식으로 처음부터 끝까지 읽을 수 있습니다.', 'Read the whole story from start to finish as a film-style screenplay.')}</p>
    </header>
    <p class="story-cta">
      <a class="btn btn--dark" href="/games/${slug}/story/">${L('대본집 읽기', 'Read the screenplay')}</a>
      <span class="soon-badge">${L(`씬 ${sceneCount(b)}개 · 화면을 누르면 한 장씩 넘어갑니다`, `${sceneCount(b)} scenes · Korean only`)}</span>
    </p>
  </div>
</section>`;
};
function writeStoryPage(slug, { playHref, playKo, playEn }) {
  const b = BOOK[slug], g = STORIES[slug]; if (!b) return;
  const data = JSON.stringify({ slug, title: b.title, blocks: b.blocks }).replace(/</g, '\\u003c'); // </script> 차단
  const warn = g.warn ? `
        <p class="cover__warn"><strong>${L('결말이 포함되어 있습니다.', 'This screenplay includes the ending.')}</strong> ${L('게임을 먼저 해 보시길 권합니다.', 'Playing the game first is recommended.')}</p>` : '';
  const btns = g.warn ? `
        <p class="cover__btns"><a class="btn btn--play" href="${playHref}" rel="noopener">${L(playKo, playEn)}</a> <button class="btn btn--ghost" type="button" data-act="next">${L('계속 읽기', 'Keep reading')}</button></p>` : `
        <p class="cover__btns"><button class="btn btn--dark" type="button" data-act="next">${L('읽기 시작', 'Start reading')}</button></p>`;
  write(`games/${slug}/story/index.html`, layout({
    path: `/games/${slug}/story/`, current: 'games', bodyClass: 'is-reader', scripts: ['/assets/js/story.js'],
    titleKo: `${g.name} 대본집 — JmkFamily`, titleEn: `${g.name} screenplay — JmkFamily`,
    descKo: `${g.name}의 이야기를 영화 대본 형식으로 한 장씩 넘겨 읽습니다.`, descEn: `Read the story of ${g.name} as a screenplay, one page at a time (Korean).`,
    ...(g.noindex ? { robots: 'noindex' } : {}),
    body: `<section class="reader" data-js="reader" data-slug="${slug}">
  <div class="reader__bar">
    <a class="reader__back" href="/games/${slug}/">‹ ${g.name}</a>
    <h1 class="reader__title">${L(g.name + ' 대본집', g.name + ' screenplay')}</h1>
    <div class="reader__tools">
      <button class="reader__tool" type="button" data-act="first">${L('처음', 'Start')}</button>
      <button class="reader__tool" type="button" data-act="toc" aria-expanded="false" aria-controls="reader-toc">${L('목차', 'Contents')}</button>
    </div>
  </div>
  <p class="reader__en" data-l="en" lang="en">This screenplay is written in Korean. There is no English version yet.</p>
  <div class="reader__stage" data-js="stage">
    <article class="sheet" data-js="sheet" aria-live="polite" aria-roledescription="${'page'}">
      <div class="cover" data-js="cover">
        <p class="cover__eyebrow">${L('대본집', 'Screenplay')}</p>
        <p class="cover__title">${g.name}</p>
        <p class="cover__meta">${L(`씬 ${sceneCount(b)}개 · 한국어 원고`, `${sceneCount(b)} scenes · Korean manuscript`)}</p>${warn}${b.intro ? `
        <div class="cover__intro" lang="ko">${b.intro}</div>` : ''}${btns}
        <p class="cover__hint">${L('화면을 누르면 다음 장, 왼쪽 가장자리를 누르면 이전 장으로 갑니다. 키보드는 → 또는 Space로 다음, ←로 이전.', 'Tap to turn the page; tap the left edge to go back. Keyboard: → or Space for next, ← for previous.')}</p>
      </div>
      <noscript><p>${L('한 장씩 넘겨 읽으려면 자바스크립트를 켜 주세요.', 'Turn on JavaScript to read page by page.')}</p></noscript>
    </article>
  </div>
  <div class="reader__foot">
    <button class="reader__nav" type="button" data-act="prev" aria-label="이전 장" data-en-label="Previous page">‹</button>
    <div class="reader__pos"><span class="reader__no" data-js="pageno">1 / 1</span><span class="reader__bar-track" aria-hidden="true"><span class="reader__bar-fill" data-js="progress"></span></span></div>
    <button class="reader__nav" type="button" data-act="next" aria-label="다음 장" data-en-label="Next page">›</button>
  </div>
  <div class="reader__toc" id="reader-toc" data-js="toc" role="dialog" aria-modal="true" aria-label="목차" data-en-label="Contents" hidden>
    <div class="reader__toc-in">
      <div class="reader__toc-head"><h2 class="reader__toc-title">${L('목차', 'Contents')}</h2><button class="reader__tool" type="button" data-act="close">${L('닫기', 'Close')}</button></div>
      <ol class="reader__toc-list" data-js="toc-list"></ol>
    </div>
  </div>
</section>
<script type="application/json" id="story-data">${data}</script>`,
  }));
}

// ---------- GunDraw 상세 ----------
const docsJson = join(SITE, 'assets/data/docs.json');
const extraDocs = existsSync(docsJson) ? JSON.parse(readFileSync(docsJson, 'utf8')).filter((d) => d.url !== '/privacy.html') : [];
const related = `\n    <p class="play-band__note">${L('관련 문서', 'Related')}: <a class="text-link" href="/privacy.html">${L('개인정보처리방침', 'Privacy Policy')}</a>${extraDocs.map((d) => ` · <a class="text-link" href="${d.url}">${L(d.titleKo, d.titleEn)}</a>`).join('')}</p>`;
const ld = JSON.stringify({ '@context': 'https://schema.org', '@type': 'VideoGame', name: 'GunDraw', alternateName: '건드로우', genre: GENRE[1], gamePlatform: 'Android', operatingSystem: 'Android', url: ORIGIN + '/games/gundraw/', image: GAME_OG, inLanguage: ['ko', 'en'], ...(GD_STORE ? { installUrl: GD_STORE } : {}) });
write('games/gundraw/index.html', layout({
  path: '/games/gundraw/', current: 'games', titleKo: 'GunDraw — JmkFamily', titleEn: 'GunDraw — JmkFamily',
  descKo: GAME_DESC_KO, descEn: GAME_DESC_EN, jsonld: ld, ogImage: GAME_OG,
  body: [heroBlock(true), stepsBlock(), castBlock(), conceptBlock(), shotsBlock(), storySection('gundraw'), storyBlock(), playBand(related)].filter(Boolean).join('\n\n'),
}));
writeStoryPage('gundraw', {}); // 안내 장이 없어 표지에 플레이 버튼을 두지 않음

// ---------- RedPill 상세(켜졌을 때만 씀) ----------
if (RP_ON) {
  const hero = rpSet('hero', [1040, 520]);
  const vis = hero.length ? `<figure class="visual visual--hero visual--pixel"${zoomAttr('rp-hero', RP.cardAlt[0], RP.cardAlt[1])}>${img(`${RP.art}/hero-${hero[0]}.webp`, 1040, 1300, { alt: RP.cardAlt[0], altEn: RP.cardAlt[1], srcset: hero.map((w) => `${RP.art}/hero-${w}.webp ${w}w`).join(', '), sizes: SLOTS.hero.main.sizes, high: true, lazy: false })}</figure>` : '';
  const og = existsSync(join(SITE, RP.art.slice(1), 'og-1200x630.png')) ? ORIGIN + RP.art + '/og-1200x630.png' : undefined;
  const store = RP.store ? `
        <a class="btn btn--ghost" href="${RP.store}" rel="noopener">${L('스토어 페이지 ↗', 'Store page ↗')}</a>` : '';
  const rpHero = `<section class="hero hero--compact${vis ? ' hero--has-visual' : ''}">
  <div class="wrap hero__in">
    <div class="hero__copy">
      <p class="hero__tag">${L(RP.name + ' · ' + RP.genre[0], RP.name + ' · ' + RP.genre[1])}</p>
      <h1 class="hero__title">${L(...RP.title)}</h1>
      <p class="hero__lead">${L(...RP.lead)}</p>
      <div class="hero__cta">
        <a class="btn btn--play" href="${RP.play}" rel="noopener">${L('데모 체험', 'Try the demo')}</a>${RP.full ? '\n        ' + rpFull() : ''}${store}
        <span class="soon-badge">${L('프로토타입 · 프롤로그 데모', 'Prototype · Prologue demo')}</span>
      </div>
    </div>${vis ? '\n    ' + vis : ''}
  </div>
</section>`;
  const rpSteps = RP.points.length ? `<section class="section section--alt">
  <div class="wrap">
    <header class="section__head">
      <h2 class="section__title">${L('게임 소개', 'How it plays')}</h2>
    </header>
    <div class="steps">
      ${RP.points.map(([ko, en, dko, den], i) => step(i + 1, ko, en, dko, den)).join('\n      ')}
    </div>
  </div>
</section>` : '';
  // 게임 소개(이야기): 사이트 안내문(~합니다)과 섞이지 않게 따로 구분된 산문 블록
  const rpStory = RP.story && RP.story.length ? `<section class="section section--alt">
  <div class="wrap wrap--narrow">
    <header class="section__head">
      <h2 class="section__title">${L('게임 소개', 'The story')}</h2>
    </header>
    <div class="tale reveal">
      ${RP.story.map(([ko, en]) => `<p>${L(ko, en)}</p>`).join('\n      ')}
    </div>
  </div>
</section>` : '';
  const rpNotice = `<section class="section section--tight">
  <div class="wrap wrap--narrow">
    <p class="notice">${L('웹에서는 프롤로그까지 담은 데모를 할 수 있습니다. 정식 버전은 PC용으로 만들고 있고, 화면과 내용은 바뀔 수 있습니다.', 'On the web you can play a demo of the prologue. The full game is being made for PC, and screens and content may change.')}</p>
  </div>
</section>`;
  const rpBand = `<section class="section section--band play-band">
  <div class="wrap">
    <h2 class="section__title">${L('설치 없이, 프롤로그부터.', 'No install. Start with the prologue.')}</h2>
    <p class="play-band__btns">
      <a class="btn btn--dark btn--play" href="${RP.play}" rel="noopener">${L('RedPill 데모 체험', 'Try the RedPill demo')}</a>${RP.full ? '\n      ' + rpFull() : ''}
    </p>
    <p class="play-band__note">${L('관련 문서', 'Related')}: <a class="text-link" href="/privacy.html">${L('개인정보처리방침', 'Privacy Policy')}</a></p>
  </div>
</section>`;
  const rpLd = JSON.stringify({ '@context': 'https://schema.org', '@type': 'VideoGame', name: RP.name, genre: RP.genre[1], gamePlatform: ['Web browser', 'PC'], url: ORIGIN + RP.href, ...(og ? { image: og } : {}), inLanguage: ['ko', 'en'], potentialAction: { '@type': 'PlayAction', target: RP.play } });
  write('games/redpill/index.html', layout({
    path: RP.href, current: 'games', titleKo: 'RedPill — JmkFamily', titleEn: 'RedPill — JmkFamily',
    descKo: RP.desc[0] + ' 프로토타입 웹 데모입니다.', descEn: RP.desc[1] + ' The web demo is a prototype.', jsonld: rpLd, ...(og ? { ogImage: og } : {}),
    body: [rpHero, rpStory, storySection('redpill'), rpSteps, rpNotice, rpBand].filter(Boolean).join('\n\n'),
  }));
}

if (RP_ON) writeStoryPage('redpill', { playHref: RP.play, playKo: '데모 체험', playEn: 'Try the demo' });

// ---------- 약관·정책 ----------
const docs = [{ url: '/privacy.html', titleKo: '개인정보처리방침', titleEn: 'Privacy Policy', date: '2026-11-27' }, ...extraDocs];
write('docs/index.html', layout({
  path: '/docs/', current: 'docs', titleKo: '약관·정책 — JmkFamily', titleEn: 'Policies — JmkFamily', descKo: '개인정보처리방침 등 약관·정책.', descEn: 'Privacy policy and other policies.',
  body: `${pageHead(L('JmkFamily', 'JmkFamily'), L('약관·정책', 'Policies'))}
<section class="section section--tight">
  <div class="wrap wrap--narrow">
    <ul class="doc-list">
${docs.map((d, i) => `      <li class="doc-list__item enter" style="--d:120ms;--i:${Math.min(i, 6)}"><a class="doc-list__link" href="${d.url}"><span class="doc-list__title">${d.titleKo} · ${d.titleEn}</span><span class="doc-list__date">${d.updated ? L('갱신', 'Updated') : L('시행', 'Effective')} ${d.date}</span></a></li>`).join('\n')}
    </ul>
    <p class="u-mt">${L('문서에 대한 문의', 'Questions about these documents')}: <a href="mailto:${EMAIL}">${EMAIL}</a></p>
  </div>
</section>`,
}));

// ---------- 문의 ----------
write('contact/index.html', layout({
  path: '/contact/', current: 'contact', titleKo: '문의 — JmkFamily', titleEn: 'Contact — JmkFamily', descKo: '운영자 문의 안내.', descEn: 'How to contact the operator.',
  body: `${pageHead(L('JmkFamily', 'JmkFamily'), L('문의', 'Contact'))}
<section class="section section--tight">
  <div class="wrap wrap--narrow">
    ${boardOn ? `<p class="contact-board enter" style="--d:120ms"><a class="btn btn--dark" href="/support/">${L('문의 게시판 (비밀글)', 'Support board (private)')}</a></p>` : ''}
    <div class="contact-card enter" style="--d:${boardOn ? 160 : 120}ms">
      <h2 class="contact-card__title">${L('운영자에게 이메일로 문의', 'Email the operator')}</h2>
      <p class="contact-card__mail"><a href="mailto:${EMAIL}">${EMAIL}</a></p>
      <p>${L('적어 주면 좋은 것', 'Helpful to include')}:</p>
      <ul class="contact-card__list"><li>${L('게임 이름', 'Game name')}</li><li>${L('기기·브라우저', 'Device and browser')}</li><li>${L('겪은 일', 'What happened')}</li></ul>
      ${boardOn ? `<a class="btn btn--play" href="/support/">${L('문의 게시판 (비밀글)', 'Support board (private)')}</a> <a class="btn btn--ghost" href="mailto:${EMAIL}">${L('메일 쓰기', 'Write an email')}</a>` : `<a class="btn btn--play" href="mailto:${EMAIL}">${L('메일 쓰기', 'Write an email')}</a>`}
    </div>
    <p class="u-mt">${L('개인정보 관련 문의도 같은 주소로 받습니다.', 'Privacy questions go to the same address.')}</p>
  </div>
</section>`,
}));

// ---------- 문의 게시판 ----------
const supp = supportPages();
write("support/index.html", supp.board);
write("support/admin/index.html", supp.admin);

// ---------- 404 ----------
write('404.html', layout({
  path: '/404.html', titleKo: '페이지를 찾을 수 없습니다 — JmkFamily', titleEn: 'Page not found — JmkFamily', descKo: '없는 주소입니다.', descEn: 'This page does not exist.', robots: 'noindex', canonical: false,
  body: `<section class="not-found"><div class="wrap enter">
  <p class="not-found__code" aria-hidden="true">404</p>
  <h1 class="not-found__title">${L('페이지를 찾을 수 없습니다', 'Page not found')}</h1>
  <p>${L('없는 주소입니다. 홈이나 게임 목록에서 다시 찾아보세요.', 'This address does not exist. Try the home page or the game list.')}</p>
  <p class="not-found__links"><a class="btn btn--play" href="/">${L('홈으로', 'Home')}</a> <a class="btn btn--ghost" href="/games/">${L('게임 보기', 'Games')}</a></p>
</div></section>`,
}));

// ---------- 개인정보처리방침(손으로 옮긴 판; 생성본이 이미 덮었으면 건드리지 않음) ----------
const pp = join(SITE, 'privacy.html');
if (existsSync(pp) && readFileSync(pp, 'utf8').includes('data-generated="docs"')) console.log('건너뜀 privacy.html (생성본 사용 중)');
else write('privacy.html', layout({ path: '/privacy.html', current: '', titleKo: '개인정보처리방침 · Privacy Policy — JmkFamily', titleEn: 'Privacy Policy — JmkFamily', descKo: 'JmkFamily 게임의 개인정보처리방침.', descEn: 'Privacy policy for games by JmkFamily.', bilingual: true, body: privacyBody }));

// ---------- robots / sitemap / app-ads ----------
write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${ORIGIN}/sitemap.xml\n`);
const storyUrls = Object.values(STORIES).filter((g) => BOOK[g.slug] && !g.noindex && (g.slug !== 'redpill' || RP_ON)).map((g) => `/games/${g.slug}/story/`);
const urls = ['/', '/games/', '/games/gundraw/', ...(RP_ON ? [RP.href] : []), ...storyUrls, '/docs/', '/privacy.html', '/contact/', ...(boardOn ? ['/support/'] : []), ...extraDocs.map((d) => d.url)];
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${ORIGIN}${u}</loc><lastmod>2026-11-27</lastmod></url>`).join('\n')}\n</urlset>\n`);
write('app-ads.txt', `# app-ads.txt for JmkFamily
google.com, pub-8168028625158196, DIRECT, f08c47fec0942fa0
`);
write('.nojekyll', '');
