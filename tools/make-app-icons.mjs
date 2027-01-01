#!/usr/bin/env node
// 앱 게임 아이콘: tools/game-assets.json apps의 icon(게임 팀이 쓰는 512 또는 192 PNG)을 192px webp로 줄여 <art>/icon-192.webp에 씁니다. 새로 그리는 것 없음.
// 사용: node tools/make-app-icons.mjs [key ...]  (없으면 전부)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchChrome, convertImage } from './lib/cdp.mjs';
const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const keys = process.argv.slice(2);
const apps = JSON.parse(readFileSync(join(SITE, 'tools/game-assets.json'), 'utf8')).apps.filter((a) => a.icon && (!keys.length || keys.includes(a.key)));
const b = await launchChrome(); const p = await b.newPage();
try {
  for (const a of apps) {
    const out = join(SITE, a.art.slice(1)); mkdirSync(out, { recursive: true });
    const o = await convertImage(p, readFileSync(a.icon), { width: 192, quality: 90 });
    writeFileSync(join(out, 'icon-192.webp'), o); console.log(a.key, `${(o.length / 1024).toFixed(0)}KB`);
  }
} finally { await b.close(); }
