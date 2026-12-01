// 수아 <가게>_메뉴판.html 에서 MENU·PHOTO_MAP·BADGES·GALLERY 를 뽑아 .scratch/<가게id>/muse_data.json 으로 저장 (2026-11-29)
// 사용법: node tools/muse-extract.mjs <가게id> <수아 html 경로>
// 기존 파이썬 3번 단계를 대신한다 — 메인이 매번 코드를 쓰지 않게 한 줄 명령으로 만든 것.
// GALLERY(수아 '대표 메뉴' 사진, 캡틴이 고른 것)는 사진을 .scratch/<가게id>/gallery/g<n>.<jpg|png> 로 풀고
// muse_data.json 에는 이름과 파일만 남긴다(GALLERY 는 변수 이름과 상관없이 찾은 수아 사진 전부) → photos.py gallery 가 640×480 으로 잘라 img/dishN 에 넣는다(2026-12-01 캡틴 가-1, Olive & Basil 건).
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
const take = (ko, v, from) => { if (ko && isPic(v)) found.push({ ko: String(ko).trim(), b64: v, from }); };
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
// HTML 전체에서 사진(긴 base64)을 세어, 메뉴 이름과 짝지어 뽑지 못한 사진이 있으면 멈춘다.
// 예외: 화면 틀에 박힌 <img src="data:..."> (옛 초안의 맨 위 큰 그림, 메뉴 이름 없음) → gallery/page<n> 으로 저장하고 알리기만(간판 후보).
const allPics = new Set(), pagePics = [];
for (const m of s.matchAll(/data:image\/[a-z+]+;base64,[A-Za-z0-9+\/=]{1000,}|["'](?:\/9j\/|iVBORw0KGgo|UklGR)[A-Za-z0-9+\/=]{1000,}["']/g)) {
  const v = m[0].replace(/^["']|["']$/g, ''), k = picKey(v);
  if (gotPic.has(k) || allPics.has(k)) { allPics.add(k); continue; }
  allPics.add(k);
  if (/<img\s[^<>]*src=["']$/.test(s.slice(Math.max(0, m.index - 300), m.index))) {
    const buf = Buffer.from(v.replace(/^data:image\/[a-z+]+;base64,/, ''), 'base64');
    const ext = buf[0] === 0x89 ? 'png' : buf[0] === 0xff ? 'jpg' : 'webp';
    fs.mkdirSync(`${W}/gallery`, { recursive: true });
    const file = `page${pagePics.length + 1}.${ext}`;
    fs.writeFileSync(`${W}/gallery/${file}`, buf);
    pagePics.push(file); gotPic.add(k);
  }
}
const missed = [...allPics].filter((k) => !gotPic.has(k)).length;
if (missed) {
  console.error(`멈춤: 수아 HTML 안 메뉴 사진 ${allPics.size - pagePics.length}장 중 ${missed}장을 메뉴 이름과 짝지어 뽑지 못함(뽑은 것 ${GALLERY.length}장: ${GALLERY.map((g) => g.ko).join(', ') || '없음'}). 수아 사진 모양이 새로움 → tools/muse-extract.mjs 에 그 모양을 더한다. 드라이브 사진으로 대신하지 않는다.`);
  process.exit(3);
}
let PHOTO_MAP = {}; try { PHOTO_MAP = grab('PHOTO_MAP') || {}; } catch {}
for (const k of Object.keys(PHOTO_MAP)) if (isPic(PHOTO_MAP[k])) delete PHOTO_MAP[k]; // 사진 자체는 GALLERY 로 옮겼다
let BADGES = {}; try { BADGES = grab('BADGES') || {}; } catch {}
fs.writeFileSync(`${W}/muse_data.json`, JSON.stringify({ MENU, PHOTO_MAP, BADGES, GALLERY, HTML_PHOTOS: allPics.size - pagePics.length, PAGE_PHOTOS: pagePics }));
const n = MENU.reduce((a, c) => a + c.items.length, 0);
console.log(`ok ${ID}: 분류 ${MENU.length}개, 메뉴 ${n}개, 수아 메뉴 사진 ${GALLERY.length}장(HTML 안 메뉴 사진 ${allPics.size - pagePics.length}장${GALLERY.length ? ', 찾은 곳 ' + [...new Set(GALLERY.map((g) => g.from))].join('·') : ''})` + (pagePics.length ? ` · 메뉴 이름 없는 화면 그림 ${pagePics.length}장 → ${W}/gallery/${pagePics.join(',')} (간판 후보, 메뉴 사진 아님)` : ''));
