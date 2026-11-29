// 수아 <가게>_메뉴판.html 에서 MENU·PHOTO_MAP·BADGES 를 뽑아 .scratch/<가게id>/muse_data.json 으로 저장 (2026-11-29)
// 사용법: node tools/muse-extract.mjs <가게id> <수아 html 경로>
// 기존 파이썬 3번 단계를 대신한다 — 메인이 매번 코드를 쓰지 않게 한 줄 명령으로 만든 것.
import fs from 'node:fs';
const [ID, FILE] = process.argv.slice(2);
if (!ID || !FILE) { console.error('사용법: node tools/muse-extract.mjs <가게id> <html 경로>'); process.exit(1); }
const s = fs.readFileSync(FILE, 'utf8');
const grab = (n) => {
  const m = s.match(new RegExp('const ' + n + ' = (\\{[\\s\\S]*?\\}|\\[[\\s\\S]*?\\]);\\n'));
  if (!m) return null;
  return JSON.parse(m[1]);
};
const MENU = grab('MENU');
if (!MENU) { console.error('MENU 를 못 찾음 — 수아 HTML 모양이 다름. 메인에게 알린다.'); process.exit(2); }
fs.mkdirSync(`.scratch/${ID}`, { recursive: true });
fs.writeFileSync(`.scratch/${ID}/muse_data.json`, JSON.stringify({ MENU, PHOTO_MAP: grab('PHOTO_MAP') || {}, BADGES: grab('BADGES') || {} }));
const n = MENU.reduce((a, c) => a + c.items.length, 0);
console.log(`ok ${ID}: 분류 ${MENU.length}개, 메뉴 ${n}개`);
