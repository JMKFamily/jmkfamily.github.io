#!/usr/bin/env node
// 스핀매치(Spin Match) 카드 그림 만들기: tools/game-assets.json의 tickringArt(원본 폴더·파일 이름)에서 세로 게임 화면 3장을 읽어
// 16:9 카드(가운데 main이 조금 크게, 양옆 left·right)로 합쳐 <out>/card-1280|960|480.webp로 씁니다. AI 생성 없음, 실제 화면만.
// 사용: node tools/make-tickring-card.mjs
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchChrome, convertImage } from './lib/cdp.mjs';

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const C = JSON.parse(readFileSync(join(SITE, 'tools/game-assets.json'), 'utf8')).tickringArt;
const uri = (f) => 'data:image/png;base64,' + readFileSync(join(C.dir, f)).toString('base64');
const panel = (f, h) => `<div style="height:${h}px;aspect-ratio:1080/1920;border-radius:20px;overflow:hidden;box-shadow:0 10px 30px #000a;flex:none"><img src="${uri(f)}" style="width:100%;height:100%;object-fit:cover;display:block"></div>`;
const html = `<html><body style="margin:0;width:1280px;height:720px;overflow:hidden;background:radial-gradient(ellipse at 50% 45%,#1f4a2c,#0b1710 75%);display:flex;align-items:center;justify-content:center;gap:30px">${panel(C.left, 600)}${panel(C.main, 680)}${panel(C.right, 600)}</body></html>`;
const OUT = join(SITE, C.out); mkdirSync(OUT, { recursive: true });
const b = await launchChrome(); const p = await b.newPage();
try {
  await p.viewport(1280, 720, 2);
  const tmp = join(tmpdir(), 'tickring-card.html'); writeFileSync(tmp, html); // data: 주소는 너무 길어 빈 화면이 됨
  await p.goto('file:///' + tmp.split('\\').join('/'), 2000); rmSync(tmp);
  const png = await p.shot();
  for (const w of [1280, 960, 480]) { const o = await convertImage(p, png, { width: w, quality: 86 }); writeFileSync(join(OUT, `card-${w}.webp`), o); console.log(`card-${w}.webp ${(o.length / 1024).toFixed(0)}KB`); }
} finally { await b.close(); }
