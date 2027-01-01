#!/usr/bin/env node
// 앱 게임 카드 그림과 아이콘 만들기: tools/game-assets.json의 apps에서 key가 같은 항목의 card 설정(원본 폴더, 파일 이름)에서 세로 게임 화면 3장을 읽어
// 16:9 카드(가운데 main이 조금 크게, 양옆 left·right)로 합쳐 <out>/card-1280|960|480.webp로 씁니다. 여기서 새로 그리는 것은 없습니다.
// 사용: node tools/make-tickring-card.mjs <key>   (예: hero21, chainblock). icon(512 PNG 경로)이 있으면 icon-192.webp도 씀
// 파일 이름 대신 절대 경로를 적으면 dir과 상관없이 그 파일을 씀
// 선택 값: bg(바탕), heights [가운데, 양옆], crop {size:[원본 폭, 높이], top, bottom}(위·아래에서 잘라 낼 픽셀), y {left|main|right: 0~100}(그 칸만 자르는 위치, 0 위쪽·100 아래쪽)
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchChrome, convertImage } from './lib/cdp.mjs';

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const G = (JSON.parse(readFileSync(join(SITE, 'tools/game-assets.json'), 'utf8')).apps || []).find((a) => a.key === process.argv[2]);
if (!G || !G.card) { console.error('사용: node tools/make-tickring-card.mjs <apps의 key>'); process.exit(2); }
const C = { ...G.card, out: G.art.slice(1) };
const [HM, HS] = C.heights || [680, 600];
const crop = C.crop ? { ratio: `${C.crop.size[0]}/${C.crop.size[1] - C.crop.top - C.crop.bottom}`, y: 100 * C.crop.top / (C.crop.top + C.crop.bottom) } : { ratio: '1080/1920', y: 50 };
const uri = (f) => `data:image/${/\.jpe?g$/i.test(f) ? 'jpeg' : 'png'};base64,` + readFileSync(resolve(C.dir || '.', f)).toString('base64');
const panel = (f, h, y = crop.y) => `<div style="height:${h}px;aspect-ratio:${crop.ratio};border-radius:20px;overflow:hidden;box-shadow:0 10px 30px #000a;flex:none"><img src="${uri(f)}" style="width:100%;height:100%;object-fit:cover;object-position:50% ${y}%;display:block"></div>`;
const html = `<html><body style="margin:0;width:1280px;height:720px;overflow:hidden;background:${C.bg || 'radial-gradient(ellipse at 50% 45%,#1f4a2c,#0b1710 75%)'};display:flex;align-items:center;justify-content:center;gap:30px">${panel(C.left, HS, C.y?.left)}${panel(C.main, HM, C.y?.main)}${panel(C.right, HS, C.y?.right)}</body></html>`;
const OUT = join(SITE, C.out); mkdirSync(OUT, { recursive: true });
const b = await launchChrome(); const p = await b.newPage();
try {
  await p.viewport(1280, 720, 2);
  const tmp = join(tmpdir(), 'jmk-game-card.html'); writeFileSync(tmp, html); // data: 주소는 너무 길어 빈 화면이 됨
  await p.goto('file:///' + tmp.split('\\').join('/'), 2000); rmSync(tmp);
  const png = await p.shot();
  if (G.icon) { const ic = await convertImage(p, readFileSync(G.icon), { width: 192, quality: 90 }); writeFileSync(join(OUT, 'icon-192.webp'), ic); console.log(`icon-192.webp ${(ic.length / 1024).toFixed(0)}KB`); }
  for (const w of [1280, 960, 480]) { const o = await convertImage(p, png, { width: w, quality: 86 }); writeFileSync(join(OUT, `card-${w}.webp`), o); console.log(`card-${w}.webp ${(o.length / 1024).toFixed(0)}KB`); }
} finally { await b.close(); }
