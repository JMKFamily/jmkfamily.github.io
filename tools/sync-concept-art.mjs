#!/usr/bin/env node
// GunDraw 컨셉아트 동기화: tools/game-assets.json의 conceptArt 목록대로 gamehub 커밋에서 PNG를 git show로 꺼내
// assets/games/gundraw/art/에 webp(900·450 폭)로 씁니다(gamehub 작업 트리는 건드리지 않음).
// 사용: node tools/sync-concept-art.mjs [--ref <커밋>] [--dry]
//   항목 { src: 원본 파일 이름(dir 기준), dest: 사이트 파일 이름 앞부분, crop: 'top-3x4'(위에서 3:4로 자름, 캐릭터 카드용) }
//   목록에 없는 옛 concept-*.webp 파일은 지웁니다. 화면에 넣을 그림·설명은 build-pages.mjs의 CONCEPT 목록에서 정합니다.
import { readFileSync, writeFileSync, readdirSync, rmSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { launchChrome, convertImage } from './lib/cdp.mjs';

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const val = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
const cfg = JSON.parse(readFileSync(join(SITE, 'tools/game-assets.json'), 'utf8'));
const C = cfg.conceptArt; const DRY = args.includes('--dry');
const ROOT = resolve(cfg.gamehubRoot);
const git = (...a) => execFileSync('git', ['-C', ROOT, ...a], { maxBuffer: 64 << 20 });
try { git('fetch', '-q', 'origin'); } catch { console.error('git fetch 실패(있는 ref로 계속)'); }
const ref = val('--ref') || C.ref;
const commit = git('rev-parse', '--short=9', ref + '^{commit}').toString().trim();
const OUT = join(SITE, 'assets/games/gundraw/art');
const size = (b) => [b.readUInt32BE(16), b.readUInt32BE(20)];
const b = await launchChrome(); const page = await b.newPage(); await page.goto('about:blank', 200);
const written = new Set();
try {
  for (const it of C.items) {
    const png = git('show', `${commit}:${C.dir}/${it.src}`);
    const [w, h] = size(png);
    const crop = it.crop === 'top-3x4' ? [0, 0, w, Math.round(w * 4 / 3)] : null;
    for (const ow of [900, 450]) {
      const out = await convertImage(page, png, { crop, width: ow, quality: it.quality || 86 });
      const f = `${it.dest}-${ow}.webp`; written.add(f);
      if (!DRY) writeFileSync(join(OUT, f), out);
      console.log(`${it.src} (${w}×${h}) → ${f} ${(out.length / 1024).toFixed(0)}KB`);
    }
  }
} finally { await b.close(); }
for (const f of readdirSync(OUT)) if (/^concept-.*\.webp$/.test(f) && !written.has(f)) { console.log('지움', f); if (!DRY) rmSync(join(OUT, f)); }
if (!DRY) { cfg.conceptArt.synced = commit; writeFileSync(join(SITE, 'tools/game-assets.json'), JSON.stringify(cfg, null, 1) + '\n'); }
console.log(`${DRY ? '[dry] ' : ''}컨셉아트 ${C.items.length}건 (${commit})`);
