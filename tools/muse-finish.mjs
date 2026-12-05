// 수아 초안(가게 찾기용) 마지막 단계를 한 번에: 점검 → 커밋할 파일 고르기 → 커밋 (2026-12-01 캡틴 가-2, 피자 4P's 213만 건)
//
//   node tools/muse-finish.mjs <가게id> ["커밋 메시지 첫 줄"]
//
// 1) muse-photo-check(수아 사진이 menu.js 에 전부 들어갔나) + check-shop <가게id> — 실패면 멈춤
// 2) 바뀐 파일을 나눈다
//    - 내 가게: restaurants/<가게id>/ · tools/muse-config/<가게id>.json · sales/img/*-<가게id>.*
//    - 등록 도구(register-shop·seo·game-data)가 바꾸는 공통 파일(아래 SHARED) — 지운 줄 수만큼 <가게id> 가 든 새 줄이 있어야 한다
//      (다른 작업이 섞여 지운 줄이 더 많으면 멈춘다)
//    - 다른 가게 폴더(restaurants/<다른 가게>/)가 바뀌어 있으면 멈춘다(도구가 남의 가게를 건드린 것)
//    - 그 밖의 파일(대시보드 등 다른 세션 작업)은 커밋하지 않고 이름만 보여 준다
// 3) git commit -- <고른 파일> (스테이지에 다른 파일이 있어도 고른 파일만 커밋). push 는 하지 않는다.
//
// 왜: 비서실장이 git status·diff·add 를 손으로 3~4번 왕복하며 확인했다(왕복마다 대화 전체를 다시 읽음).
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { shopLock } from './muse-stop.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(ROOT);
const [ID, MSG] = process.argv.slice(2);
const die = (m) => { console.error('멈춤: ' + m); process.exit(1); };
if (!/^[a-z][a-z0-9]*$/.test(ID || '') || !fs.existsSync(`restaurants/${ID}/index.html`)) die('사용법: node tools/muse-finish.mjs <가게id> ["커밋 메시지 첫 줄"]');
shopLock(ID); // 같은 가게를 두 곳에서 동시에 돌리면 멈춤(2026-12-05 한라궁 건)

const SHARED = new Set([
  'restaurants/_shared/sync-dasan.sh', 'restaurants/_shared/sync-lang.sh', 'restaurants/_shared/sync-stores.sh',
  'sales/content.js', 'sales/sitemap.xml', 'sales/stores/data.js', 'sales/stores/game-data.js',
  'sales/stores/menu-search.js', 'sales/stores/menu-search-ja.js', 'sales/stores/menu-search-zh.js',
  'tools/export.sh', 'tools/seo.mjs', 'docs/stores.md', 'docs/todo.md',
]);
const git = (...a) => {
  try { return execFileSync('git', a, { encoding: 'utf8', maxBuffer: 256 << 20, stdio: ['ignore', 'pipe', 'pipe'] }); }
  catch (e) { die(`git ${a[0]} 실패: ` + String(e.stderr || e.message).trim().split('\n').slice(0, 3).join(' / ')); }
};

// 1) 점검 — 수아 사진 먼저(빠지면 멈춤, 2026-12-01 캡틴 가-1 Maii Bistro 건)
{ const ph = spawnSync('node', ['tools/muse-photo-check.mjs', ID], { encoding: 'utf8' });
  console.log('■ ' + String(ph.stdout + ph.stderr).trim());
  if (ph.status) die('수아 사진 점검 실패 — 고친 뒤 다시'); }
const chk = spawnSync('node', ['tools/check-shop.mjs', ID], { encoding: 'utf8', maxBuffer: 64 << 20 });
const chkLines = String(chk.stdout + chk.stderr).split('\n').filter((l) => /결과|✘|실패|통과/.test(l)).slice(-6);
console.log('■ check-shop:\n' + chkLines.map((l) => '  ' + l.slice(0, 200)).join('\n'));
if (chk.status) die('check-shop 실패 — 고친 뒤 다시');

// 2) 바뀐 파일 나누기 (-z: 한글 파일 이름이 따옴표로 바뀌지 않게)
const entries = git('status', '--porcelain', '-z', '--untracked-files=all').split('\0').filter(Boolean);
const mine = [], shared = [], other = [], stop = [];
for (let i = 0; i < entries.length; i++) {
  const st = entries[i].slice(0, 2), f = entries[i].slice(3);
  if (st[0] === 'R' || st[0] === 'C') i++; // 이름 바꾸기는 다음 칸이 옛 이름
  if (f.startsWith(`restaurants/${ID}/`) || f === `tools/muse-config/${ID}.json` || new RegExp(`^sales/img/[^/]*-${ID}\\.[a-z]+$`).test(f)) mine.push(f);
  else if (SHARED.has(f)) shared.push(f);
  else if (/^restaurants\/[^/_][^/]*\//.test(f) && st !== '??') stop.push(f);
  else other.push(f);
}
if (stop.length) die('다른 가게 파일이 바뀌어 있음(내가 만든 게 아니면 손대지 말고 보고): ' + stop.join(', '));
if (!mine.length) die(`restaurants/${ID} 쪽에 바뀐 파일이 없음`);

// 공통 파일: 줄을 더하기만 해야 한다. 지운 줄은 '그 줄에 내 가게 id 를 끼운 줄'로 바뀐 것만 허용(SHOPS="... <가게id> ..." 같은 목록 줄).
// 메뉴 검색·게임 데이터(GEN)는 모든 가게 menu.js 로 통째로 다시 만드는 한 줄짜리 파일이라 이 검사를 하지 않는다.
const brand = (() => { try { return JSON.parse(fs.readFileSync(`tools/muse-config/${ID}.json`, 'utf8')).brand?.ko || ID; } catch { return ID; } })();
const GEN = new Set(['sales/stores/game-data.js', 'sales/stores/menu-search.js', 'sales/stores/menu-search-ja.js', 'sales/stores/menu-search-zh.js']);
const strip = (s) => s.slice(1).replace(new RegExp(`,?\\s*(["'])${ID}\\1|\\s*\\b${ID}\\b`, 'g'), ''); // "id", 또는 앞 칸+id 만 뺀다
const sharedOk = [];
for (const f of shared) {
  const d = git('diff', '--ignore-cr-at-eol', '-U0', '--', f).split('\n');
  const minus = d.filter((l) => /^-(?!--)/.test(l)), plus = d.filter((l) => /^\+(?!\+\+)/.test(l));
  if (f === 'docs/todo.md') { // 할 일 기록은 내 가게 줄만
    const foreign = [...minus, ...plus].filter((l) => !(l.includes(ID) || l.includes(brand)));
    if (foreign.length) { other.push(f + '(다른 가게 줄이 섞여 커밋 안 함)'); continue; }
  } else if (!GEN.has(f)) {
    const odd = minus.filter((r) => !plus.some((a) => a.includes(ID) && strip(a) === r.slice(1)));
    if (odd.length) die(`${f}: 내 가게와 상관없이 바뀐 줄 ${odd.length}개(다른 작업이 섞임) — 예: ${odd[0].slice(0, 100)}`);
  }
  sharedOk.push(f);
}

// 3) 커밋
const files = [...mine, ...sharedOk];
const nMenu = (() => { try { const sb = { window: {} }; vm.runInNewContext(fs.readFileSync(`restaurants/${ID}/menu.js`, 'utf8'), sb); return sb.window.MENU.reduce((s, x) => s + x.items.length, 0); } catch { return '?'; } })();
const msg = (MSG || `${brand} 가게 찾기용 새 메뉴판(수아 초안, 메뉴 ${nMenu}개)`) + '\n\nCo-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>\n';
const untracked = files.filter((f) => entries.some((e) => e.startsWith('?? ') && e.slice(3) === f));
if (untracked.length) git('add', '--', ...untracked);
const r = spawnSync('git', ['commit', '-q', '-F', '-', '--', ...files], { input: msg, encoding: 'utf8' });
if (r.status) die('커밋 실패: ' + String(r.stderr || r.stdout).trim().split('\n').slice(-3).join(' / '));
console.log(`■ 커밋: ${git('log', '-1', '--format=%h %s').trim()} (파일 ${files.length}개: 내 가게 ${mine.length} · 등록 공통 ${sharedOk.length})`);
if (other.length) console.log(`■ 커밋 안 한 파일(다른 작업): ${other.length}개 — ${other.slice(0, 6).join(', ')}${other.length > 6 ? ' …' : ''}`);
console.log('■ push 는 하지 않았음. 끝 보고 마지막 줄: 배포준비: ' + ID);
