// 수아 사진이 menu.js 에 전부 들어갔는지 점검 — 하나라도 빠지면 종료 코드 1(멈춤) (2026-12-01 캡틴 가-1, Maii Bistro 건)
//   node tools/muse-photo-check.mjs <가게id>
// 왜: Olive & Basil·Maii Bistro 두 번 연속 수아가 고른 사진 대신 드라이브 사진이 올라갔다. 글 규칙 대신 도구로 막는다.
// 기준: .scratch/<가게id>/muse_data.json 의 GALLERY(muse-extract 가 변수 이름과 상관없이 찾은 수아 사진 전부)
//   → 각 사진의 메뉴가 menu.js 에서 photo 를 가져야 한다. 드라이브 사진은 수아 사진에 '더해서'만 허용(빼고 바꾸기 금지).
// muse-build --apply 와 muse-finish 가 부른다.
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { broken } from './muse-stop.mjs';
process.chdir(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'));
const ID = process.argv[2];
// 수아 사진·맨 위 그림이 안 붙는 것은 도구 고장으로 멈춘다(사진 연결은 도구 몫 — 비서실장이 손으로 옮기면 설정이 덮인다, 2026-12-04 캡틴 나-1)
const die = (m) => broken('수아 사진: ' + m);
if (!/^[a-z][a-z0-9]*$/.test(ID || '')) { console.error('사용법: node tools/muse-photo-check.mjs <가게id>'); process.exit(1); }
const DATA = `.scratch/${ID}/muse_data.json`, MENU = `restaurants/${ID}/menu.js`, CFG = `tools/muse-config/${ID}.json`;
if (!fs.existsSync(DATA)) { console.log(`수아 사진 점검: ${DATA} 없음 — 수아 초안 가게가 아니면 건너뜀`); process.exit(0); }
const D = JSON.parse(fs.readFileSync(DATA, 'utf8'));
if (D.HTML_PHOTOS === undefined) die(`${DATA} 가 옛 추출본(사진을 GALLERY 이름으로만 찾던 때) — node tools/muse-extract.mjs ${ID} "<수아 html>" 로 다시 뽑는다`);
// 수아가 넣은 맨 위 그림(로고·간판)이 메뉴판 맨 위에 그대로 있는지(2026-12-01 캡틴 가-1, 찹스 서호점 로고를 무시하고 드라이브 간판을 찾던 건)
if (D.TOP) {
  const used = `.scratch/${ID}/top/used.txt`; // muse-build 1단계가 정한 맨 위 파일(이름 없는 그림은 재서 로고·간판을 정함)
  if (!fs.existsSync(used)) die(`수아 맨 위 그림을 아직 안 넣음(${used} 없음) → node tools/muse-build.mjs ${ID} "<드라이브 폴더>" 1단계를 다시`);
  const want = fs.readFileSync(used, 'utf8').trim();
  const html = fs.existsSync(`restaurants/${ID}/index.html`) ? fs.readFileSync(`restaurants/${ID}/index.html`, 'utf8') : '';
  if (!new RegExp(`<img class="logo[^"]*" src="${want}"`).test(html)) die(`수아 맨 위 그림을 ${want} 로 넣었는데 index.html 맨 위가 ${want} 가 아님 → 가게 폴더를 new-shop 의 ${want.includes("logo") ? "logo" : "sign"} 방식으로 다시 만들거나 캡틴에게 묻는다(드라이브 간판으로 바꾸지 않는다)`);
  if (!fs.existsSync(`restaurants/${ID}/${want}`)) die(`${want} 파일 없음 → node tools/muse-build.mjs ${ID} "<드라이브 폴더>" 1단계를 다시(수아 맨 위 그림을 넣는다)`);
}
const G = D.GALLERY || [];
if (!G.length) { console.log(`수아 사진 점검: 수아 HTML 에 메뉴 사진 0장 — 통과`); process.exit(0); }
if (!fs.existsSync(MENU)) die(`${MENU} 없음`);
const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(MENU, 'utf8'), ctx);
const items = [];
const walk = (o) => { if (Array.isArray(o)) o.forEach(walk); else if (o && typeof o === 'object') { if (o.name && typeof o.name.ko === 'string' && 'price' in o) items.push(o); Object.values(o).forEach(walk); } };
walk(ctx.window.MENU); // 표준 menu.js = window.RESTAURANT(가게 정보) + window.MENU(분류·메뉴)
if (!items.length) die(`${MENU} 에서 메뉴를 하나도 못 읽음 — menu.js 모양이 표준(window.MENU)과 다름`);
const norm = (n) => String(n).replace(/[\s()（）·・,./\-]/g, '').toLowerCase();
const fix = fs.existsSync(CFG) ? JSON.parse(fs.readFileSync(CFG, 'utf8')).fix || {} : {};
const miss = [];
for (const g of G) {
  const want = new Set([norm(g.ko)]);
  for (const [k, v] of Object.entries(fix)) if (norm(k) === norm(g.ko) && v && v.ko) want.add(norm(v.ko)); // fix 로 이름을 바꾼 메뉴
  // 같은 이름이 두 분류에 있으면(뷔페 무료 + 단품 유료 등) 사진이 붙은 쪽을 본다(2026-12-04 진로 뷔페 건 — 첫 줄만 보고 '사진 없음'으로 멈췄음)
  const same = items.filter((x) => want.has(norm(x.name.ko)));
  const it = same.find((x) => x.photo) || same[0];
  if (!it) miss.push(`${g.ko} — menu.js 에 이 메뉴가 없음`);
  else if (!it.photo) miss.push(`${g.ko} — 메뉴는 있는데 photo 가 없음(드라이브 사진으로 바뀌었거나 빠짐)`);
  else if (!fs.existsSync(`restaurants/${ID}/${it.photo}`)) miss.push(`${g.ko} — ${it.photo} 파일 없음`);
}
if (miss.length) die(`수아 사진 ${G.length}장 중 ${miss.length}장이 메뉴판에 없음(사진 연결은 도구 몫이라 손으로 옮기지 않는다):\n  ` + miss.join('\n  '));
const total = new Set(items.filter((x) => x.photo).map((x) => x.photo)).size; // 같은 메뉴가 두 분류에 있으면 같은 사진 — 파일로 센다
console.log(`수아 사진 점검 통과: 수아 사진 ${G.length}장 전부 들어감(요리 사진 모두 ${total}장${total > G.length ? `, 더한 사진 ${total - G.length}장` : ''})`);
