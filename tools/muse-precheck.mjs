// 수아 초안 사전 점검 — 비서실장에게 넘기기 '전에' 도구가 처리 못 할 것을 찾는다(2026-12-04 캡틴 나-1, 진로 비비큐 70만 건)
//   node tools/muse-precheck.mjs <가게id>      (.scratch/<가게id>/muse_data.json 을 읽기만 함)
// 걸리면 '도구고장:' + 종료 코드 3 → 대시보드 '수아' 탭이 지시문을 만들지 않고 캡틴에게 보여 준다.
// 번역 빈 칸·한자 섞임 같은 것은 비서실장이 설정 fix 로 고치는 정상 일이라 여기서 보지 않는다(muse-lint --raw 몫).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { kindOf } from './muse-price.mjs';
import { broken } from './muse-stop.mjs';
process.chdir(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'));
const ID = process.argv[2];
if (!/^[a-z][a-z0-9]*$/.test(ID || '')) { console.error('사용법: node tools/muse-precheck.mjs <가게id>  — 가게id는 영문 소문자로 시작(숫자로 시작하면 seo.mjs 문법 오류, 예: 84koala → koala84)'); process.exit(1); }
const F = `.scratch/${ID}/muse_data.json`;
if (!fs.existsSync(F)) { console.error(`${F} 없음 — 먼저 muse-extract`); process.exit(1); }
const D = JSON.parse(fs.readFileSync(F, 'utf8'));
const items = (D.MENU || []).flatMap((c) => c.items || []);
const bad = [];
// 1) 가격: 숫자·가격 문의·시가·무료/포함 어디에도 안 맞는 글자(muse-to-menu 가 도구 고장으로 멈출 것)
const badPrice = items.filter((it) => kindOf(it.price) === 'bad').map((it) => `${it.ko}="${it.price}"`);
if (badPrice.length) bad.push(`모르는 가격 글자 ${badPrice.length}개: ${badPrice.slice(0, 6).join(', ')}`);
// 2) 수아 사진: 이름이 메뉴에 없으면 photos.py gallery 가 멈춘다(photos.py _norm 과 같은 규칙)
const norm = (n) => String(n).replace(/[\s()（）·・,./\-]/g, '').toLowerCase();
const names = new Set(items.map((it) => norm(it.ko)));
const lost = (D.GALLERY || []).filter((g) => !names.has(norm(g.ko))).map((g) => g.ko);
if (lost.length) bad.push(`메뉴에 없는 이름의 수아 사진 ${lost.length}장: ${lost.join(', ')}`);
// 3) 수아 사진 장수(2026-12-05 캡틴 가-2, Sakura Sushi: 3장이라 finder 단계가 새로 생겨 8.6만 + 비서실장 기다림).
//    지시문은 7장 이상 — 4장 미만이면 넘기지 않고 수아에게 다시 요청, 4~6장은 주의만(드라이브에 요리 사진이 적은 가게).
const nGal = (D.GALLERY || []).length;
if (nGal < 4) bad.push(`수아 사진 ${nGal}장 — 7장 이상(최소 4장) 넣어 달라고 수아에게 다시 요청(드라이브에 요리 사진이 4장도 없으면 캡틴이 정함)`);
const note = nGal >= 4 && nGal < 7 ? ` · 주의: 수아 사진 ${nGal}장(지시는 7장 이상)` : '';
if (bad.length) broken(`수아 초안 사전 점검 — ${bad.join(' / ')}. 수아에게 고쳐 달라고 하거나(사진 이름 = 메뉴 이름, 가격은 숫자·"?"·"시가"·"무료") 도구를 고친 뒤 다시 [초안 처리]`);
console.log(`사전 점검 통과: 메뉴 ${items.length}개 · 수아 사진 ${nGal}장${note}`);
