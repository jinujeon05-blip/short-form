// 수아 <가게>_메뉴판.html 에서 MENU·PHOTO_MAP·BADGES·GALLERY 를 뽑아 .scratch/<가게id>/muse_data.json 으로 저장 (2026-11-29)
// 사용법: node tools/muse-extract.mjs <가게id> <수아 html 경로>
// 기존 파이썬 3번 단계를 대신한다 — 메인이 매번 코드를 쓰지 않게 한 줄 명령으로 만든 것.
// GALLERY(수아 '대표 메뉴' 사진, 캡틴이 고른 것)는 사진을 .scratch/<가게id>/gallery/g<n>.<jpg|png> 로 풀고
// muse_data.json 에는 이름과 파일만 남긴다 → photos.py gallery 가 640×480 으로 잘라 img/dishN 에 넣는다(2026-12-01 캡틴 가-1, Olive & Basil 건).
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
const GALLERY = [];
fs.rmSync(`${W}/gallery`, { recursive: true, force: true });
(grab('GALLERY') || []).forEach((g, i) => {
  const b64 = String(g.img || '').replace(/^data:image\/[a-z]+;base64,/, '');
  if (!b64) return;
  const buf = Buffer.from(b64, 'base64');
  const ext = buf[0] === 0x89 && buf[1] === 0x50 ? 'png' : buf[0] === 0xff && buf[1] === 0xd8 ? 'jpg' : buf.slice(8, 12).toString() === 'WEBP' ? 'webp' : '';
  if (!ext) return;
  fs.mkdirSync(`${W}/gallery`, { recursive: true });
  const file = `g${i + 1}.${ext}`;
  fs.writeFileSync(`${W}/gallery/${file}`, buf);
  GALLERY.push({ ko: g.ko, file });
});
fs.writeFileSync(`${W}/muse_data.json`, JSON.stringify({ MENU, PHOTO_MAP: grab('PHOTO_MAP') || {}, BADGES: grab('BADGES') || {}, GALLERY }));
const n = MENU.reduce((a, c) => a + c.items.length, 0);
console.log(`ok ${ID}: 분류 ${MENU.length}개, 메뉴 ${n}개, 수아 대표 사진 ${GALLERY.length}장`);
