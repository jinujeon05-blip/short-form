// 요리 사진 ↔ 메뉴 연결을 설정 파일 photo 칸에 한 번에 쓴다 (finder 가 사진을 img/ 에 저장한 뒤 이 명령 한 줄)
//   node tools/muse-photo.mjs <가게id> "메뉴 한국어 이름=dish1" "다른 메뉴=dish2" ...
// 메뉴 이름이 수아 데이터와 다르거나 restaurants/<가게id>/img/<이름>.jpg 가 없으면 이유를 알려 주고 멈춘다.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(ROOT);
const [ID, ...pairs] = process.argv.slice(2);
const CFG = `tools/muse-config/${ID}.json`;
if (!ID || !pairs.length || !fs.existsSync(CFG)) { console.error('사용법: node tools/muse-photo.mjs <가게id> "메뉴 한국어 이름=dish1" ... (먼저 muse-build 1단계)'); process.exit(1); }
const names = JSON.parse(fs.readFileSync(`.scratch/${ID}/muse_data.json`, 'utf8')).MENU.flatMap((c) => c.items.map((i) => i.ko));
const cfg = JSON.parse(fs.readFileSync(CFG, 'utf8')); cfg.photo = cfg.photo || {};
const bad = [];
for (const p of pairs) {
  const k = p.lastIndexOf('='); const ko = p.slice(0, k).trim(), f = p.slice(k + 1).trim().replace(/\.jpg$/, '');
  if (!names.includes(ko)) { bad.push(`메뉴 이름 없음: "${ko}" (비슷한 것: ${names.filter((n) => n.includes(ko.slice(0, 2))).slice(0, 4).join(', ') || '없음'})`); continue; }
  if (!fs.existsSync(`restaurants/${ID}/img/${f}.jpg`)) { bad.push(`사진 없음: restaurants/${ID}/img/${f}.jpg`); continue; }
  cfg.photo[ko] = f;
}
if (bad.length) { console.error('멈춤:\n' + bad.join('\n')); process.exit(1); }
fs.writeFileSync(CFG, JSON.stringify(cfg, null, 2) + '\n');
console.log(`photo ${Object.keys(cfg.photo).length}개 연결: ` + Object.entries(cfg.photo).map(([a, b]) => `${a}→${b}`).join(', '));
