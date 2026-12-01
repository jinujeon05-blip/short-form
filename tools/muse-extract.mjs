// 수아 <가게>_메뉴판.html 에서 MENU·PHOTO_MAP·BADGES·GALLERY 를 뽑아 .scratch/<가게id>/muse_data.json 으로 저장 (2026-11-29)
// 사용법: node tools/muse-extract.mjs <가게id> <수아 html 경로>
// 기존 파이썬 3번 단계를 대신한다 — 메인이 매번 코드를 쓰지 않게 한 줄 명령으로 만든 것.
// GALLERY(수아 '대표 메뉴' 사진, 캡틴이 고른 것)는 사진을 .scratch/<가게id>/gallery/g<n>.<jpg|png> 로 풀고
// muse_data.json 에는 이름과 파일만 남긴다(GALLERY 는 변수 이름과 상관없이 찾은 수아 사진 전부) → photos.py gallery 가 640×480 으로 잘라 img/dishN 에 넣는다(2026-12-01 캡틴 가-1, Olive & Basil 건).
// TOP(맨 위 그림: LOGO·SIGN 칸 또는 이름 없는 첫 <img>)은 .scratch/<가게id>/top/ 에 풀고 muse-build 가 img/logo.png·img/sign.jpg 로 넣는다(2026-12-01 캡틴 가-1, 찹스 서호점 건).
// 수아 HTML 의 사진은 전부 메뉴 사진·맨 위 그림 중 하나로 쓰여야 한다 — 하나라도 남으면 멈춤.
import fs from 'node:fs';
const [ID, FILE] = process.argv.slice(2);
if (!ID || !FILE) { console.error('사용법: node tools/muse-extract.mjs <가게id> <html 경로>'); process.exit(1); }
const s = fs.readFileSync(FILE, 'utf8').replace(/\r\n/g, '\n');
const grab = (n) => {
  const m = s.match(new RegExp('const ' + n + ' = (\\{[\\s\\S]*?\\}|\\[[\\s\\S]*?\\]);\\n'));
  if (!m) return null;
  return JSON.parse(m[1]);
};
const MENU = grab('MENU');
if (!MENU) { console.error('MENU 를 못 찾음 — 수아 HTML 모양이 다름. 메인에게 알린다.'); process.exit(2); }
const W = `.scratch/${ID}`;
fs.mkdirSync(W, { recursive: true });
// 수아 사진은 변수 이름이 매번 다르다(Olive & Basil = GALLERY 배열, Maii Bistro = PHOTOS {메뉴이름: base64}) →
// 이름으로 찾지 않고, 모든 const 선언에서 '사진 + 메뉴 이름' 짝을 찾는다(2026-12-01 캡틴 가-1, Maii Bistro 건).
// HTML 안 사진 수 > 뽑은 수면 멈춘다(수아 사진을 놓친 채 드라이브 사진으로 넘어가지 않게).
const isPic = (v) => typeof v === 'string' && v.length > 1000 && /^(data:image\/[a-z+]+;base64,|\/9j\/|iVBORw0KGgo|UklGR)/.test(v);
const picKey = (v) => { const b = v.replace(/^data:image\/[a-z+]+;base64,/, ''); return b.length + ':' + b.slice(-200); }; // JPEG 앞부분은 사진마다 같아서 길이+끝으로 가린다
const nameOf = (o) => ['ko', 'name', 'menu', 'title'].map((k) => o[k]).map((x) => (x && typeof x === 'object' ? x.ko : x)).find((x) => typeof x === 'string' && x.trim());
const found = []; // { ko, b64, from }
// 맨 위 그림(로고·간판)은 메뉴 사진이 아니다 → TOP 으로 따로 모은다(2026-12-01 캡틴 가-1, 찹스 서호점 로고를 '간판 후보'로 두고 드라이브 간판을 찾던 건)
const TOP_KEY = /^(logo|로고|sign|signboard|간판|hero|cover|header|main|top|brand)(_?img|_?image|_?photo)?$/i;
const tops = []; // { kind: 'logo'|'sign', b64, from }
const topKind = (k) => (/sign|간판/i.test(k) ? 'sign' : 'logo');
const take = (ko, v, from) => {
  if (!ko || !isPic(v)) return;
  if (TOP_KEY.test(String(ko).trim())) tops.push({ kind: topKind(String(ko)), b64: v, from: `${from}.${ko}` });
  else found.push({ ko: String(ko).trim(), b64: v, from });
};
// 수아 지시문 7번: const LOGO = "data:..." / const SIGN = "data:..." (문자열 한 칸)
for (const m of s.matchAll(/const ([A-Za-z_$][\w$]*) = (["'`])([^"'`]{1000,})\2;?\n/g)) {
  if (TOP_KEY.test(m[1])) take(m[1], m[3], 'const'); // 이름이 낯선 사진 한 칸은 아래 '못 뽑은 사진'으로 세어 멈춘다
}
for (const [, NAME] of s.matchAll(/const ([A-Za-z_$][\w$]*) = [\[{]/g)) {
  if (NAME === 'MENU') continue;
  let v; try { v = grab(NAME); } catch { continue; }
  if (Array.isArray(v)) v.forEach((o) => { if (o && typeof o === 'object') for (const x of Object.values(o)) take(nameOf(o), x, NAME); });
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) {
    if (isPic(x)) take(k, x, NAME);
    else if (x && typeof x === 'object') for (const y of Object.values(x)) take(nameOf(x) || k, y, NAME);
  }
}
const GALLERY = [], seenKo = new Set(), gotPic = new Set();
fs.rmSync(`${W}/gallery`, { recursive: true, force: true });
for (const f of found) {
  gotPic.add(picKey(f.b64));
  if (seenKo.has(f.ko)) continue;
  const buf = Buffer.from(f.b64.replace(/^data:image\/[a-z+]+;base64,/, ''), 'base64');
  const ext = buf[0] === 0x89 && buf[1] === 0x50 ? 'png' : buf[0] === 0xff && buf[1] === 0xd8 ? 'jpg' : buf.slice(8, 12).toString() === 'WEBP' ? 'webp' : '';
  if (!ext) continue;
  seenKo.add(f.ko);
  fs.mkdirSync(`${W}/gallery`, { recursive: true });
  const file = `g${GALLERY.length + 1}.${ext}`;
  fs.writeFileSync(`${W}/gallery/${file}`, buf);
  GALLERY.push({ ko: f.ko, file, from: f.from });
}
// HTML 전체에서 사진(긴 base64)을 세어, 로고·간판·메뉴 사진 어디에도 넣지 못한 사진이 있으면 멈춘다.
// 화면 틀에 박힌 이름 없는 <img src="data:..."> = 캡틴이 수아에게 넣게 한 맨 위 그림 → 반드시 맨 위에 쓴다
// (2026-12-01 캡틴 가-1: "로고를 만들어 메인으로 넣으라고 하면 넣었다" — 찹스 서호점 때 '간판 후보'로만 두어 드라이브 간판을 찾았다).
const allPics = new Set();
for (const m of s.matchAll(/data:image\/[a-z+]+;base64,[A-Za-z0-9+\/=]{1000,}|["'](?:\/9j\/|iVBORw0KGgo|UklGR)[A-Za-z0-9+\/=]{1000,}["']/g)) {
  const v = m[0].replace(/^["']|["']$/g, ''), k = picKey(v);
  if (gotPic.has(k) || allPics.has(k)) { allPics.add(k); continue; }
  allPics.add(k);
  // 첫 번째 이름 없는 <img> 만 맨 위 그림 후보. 로고인지 간판인지는 이름이 없어 모른다 → kind 'auto'(muse-build 가 그림을 재서 정하고, 애매하면 캡틴에게 묻는다).
  // 실제로 Olive & Basil·Maii Bistro 는 간판 사진, 찹스 서호점은 로고였다. 두 번째부터는 메뉴 이름 없는 사진 → 아래에서 멈춘다(옛 초안 목향 모양).
  if (!tops.some((t) => t.kind === 'auto') && /<img\s[^<>]*src=["']$/.test(s.slice(Math.max(0, m.index - 300), m.index))) tops.push({ kind: 'auto', b64: v, from: '이름 없는 <img>' });
}
// 맨 위 그림은 한 장. 같은 그림이 두 곳(LOGO 칸 + <img>)에 있으면 하나로 본다. 서로 다른 그림이 둘 이상이면 멈춤.
const topSeen = new Map();
for (const t of tops) if (!topSeen.has(picKey(t.b64))) topSeen.set(picKey(t.b64), t);
const topList = [...topSeen.values()];
let TOP = null;
fs.rmSync(`${W}/top`, { recursive: true, force: true });
if (topList.length > 1) {
  console.error(`멈춤: 수아 HTML 에 맨 위 그림(로고·간판)이 ${topList.length}장(${topList.map((t) => t.kind + ':' + t.from).join(', ')}) — 하나만 쓴다. 수아에게 LOGO(또는 SIGN) 한 칸만 남기게 하거나 캡틴에게 어느 것인지 묻는다.`);
  process.exit(3);
}
if (topList.length) {
  const t = topList[0], buf = Buffer.from(t.b64.replace(/^data:image\/[a-z+]+;base64,/, ''), 'base64');
  const ext = buf[0] === 0x89 ? 'png' : buf[0] === 0xff ? 'jpg' : 'webp';
  fs.mkdirSync(`${W}/top`, { recursive: true });
  fs.writeFileSync(`${W}/top/${t.kind}.${ext}`, buf);
  TOP = { kind: t.kind, file: `top/${t.kind}.${ext}`, from: t.from };
  gotPic.add(picKey(t.b64));
}
const missed = [...allPics].filter((k) => !gotPic.has(k)).length;
if (missed) {
  console.error(`멈춤: 수아 HTML 안 사진 ${allPics.size}장 중 ${missed}장을 로고·간판·메뉴 사진 어디에도 넣지 못함(메뉴 사진 ${GALLERY.length}장: ${GALLERY.map((g) => g.ko).join(', ') || '없음'} · 맨 위 그림 ${TOP ? TOP.kind : '없음'}). 수아 사진 모양이 새로움 → tools/muse-extract.mjs 에 그 모양을 더한다. 빼거나 드라이브 사진으로 대신하지 않는다.`);
  process.exit(3);
}
let PHOTO_MAP = {}; try { PHOTO_MAP = grab('PHOTO_MAP') || {}; } catch {}
for (const k of Object.keys(PHOTO_MAP)) if (isPic(PHOTO_MAP[k])) delete PHOTO_MAP[k]; // 사진 자체는 GALLERY 로 옮겼다
let BADGES = {}; try { BADGES = grab('BADGES') || {}; } catch {}
fs.writeFileSync(`${W}/muse_data.json`, JSON.stringify({ MENU, PHOTO_MAP, BADGES, GALLERY, TOP, HTML_PHOTOS: allPics.size - (TOP ? 1 : 0) }));
const n = MENU.reduce((a, c) => a + c.items.length, 0);
const KIND = { logo: '로고 → img/logo.png', sign: '간판 → img/sign.jpg', auto: '로고·간판은 muse-build 가 그림을 재서 정함' };
console.log(`ok ${ID}: 분류 ${MENU.length}개, 메뉴 ${n}개 · 수아 HTML 사진 ${allPics.size}장 = 메뉴 사진 ${GALLERY.length}장${GALLERY.length ? '(' + [...new Set(GALLERY.map((g) => g.from))].join('·') + ')' : ''} + 맨 위 그림 ${TOP ? `1장(${KIND[TOP.kind]}, ${TOP.from}, ${W}/${TOP.file})` : '없음(드라이브에서 간판)'} · 안 쓴 사진 0장`);
