// 뮤즈(수아) <가게>_메뉴판.html → 가마솥 표준 menu.js 변환 (2026-11-29, 설정 파일 방식으로 정리)
// 순서: 1) 수아 HTML에서 JSON 뽑기: node tools/muse-extract.mjs <가게id> <수아 html 경로>  → .scratch/<가게id>/muse_data.json
//       2) 설정 파일 만들기: tools/muse-config/<가게id>.json (예시: mokhyang.json, 처음엔 --init 으로 뼈대 생성)
//       3) node tools/muse-to-menu.mjs <가게id>   → restaurants/<가게id>/menu.js 를 새로 쓴다
//       4) node tools/muse-lint.mjs <가게id>      → 언어 섞임·빈 칸·중복·가격 이상을 자동 점검
// 설정 파일이 없으면 --init 으로 뼈대를 만든다(분류 이름·영문은 수아 값 그대로, 나머지는 비어 있음).
// 주의: 다시 돌리면 menu.js 를 손으로 고친 부분이 사라진다 → 손 수정은 설정의 fix 에 넣는다.
// fix: { "<수아 한국어 이름>": { ko?,en?,zh?,ja?,vi?, price? } } — 가격도 고칠 수 있다. 안 걸린 fix·skip·photo·notes 나 모르는 칸은 오류로 멈춘다(2026-12-01).
import fs from 'node:fs';
import { isNullPrice } from './muse-price.mjs';
import { broken } from './muse-stop.mjs';
const ID = process.argv[2];
const INIT = process.argv.includes('--init');
if (!ID) { console.error('사용법: node tools/muse-to-menu.mjs <가게id> [--init]'); process.exit(1); }
const L = ['ko', 'en', 'zh', 'ja', 'vi'];
const CFG_PATH = `tools/muse-config/${ID}.json`;
const D = JSON.parse(fs.readFileSync(`.scratch/${ID}/muse_data.json`, 'utf8'));

if (INIT) {
  if (fs.existsSync(CFG_PATH)) { console.error('이미 있음:', CFG_PATH); process.exit(1); }
  const skel = {
    brand: { ko: '', en: '' }, phone: '', address: '', hours: '', source: '',
    cats: D.MENU.map((c, i) => [`cat${i + 1}`, c.en, null, c.ko]), // [id, 영어, 베트남어 덮어쓰기(null=수아 값), 참고용 한국어]
    notes: {}, fix: {}, skip: [], sizePairs: [], setDesc: {}, photo: {},
  };
  fs.mkdirSync('tools/muse-config', { recursive: true });
  fs.writeFileSync(CFG_PATH, JSON.stringify(skel, null, 2));
  console.log('뼈대 생성:', CFG_PATH, '(분류 id·brand·phone·address·hours 를 채운다)'); process.exit(0);
}

const C = JSON.parse(fs.readFileSync(CFG_PATH, 'utf8'));
const { cats = [], notes = {}, fix = {}, skip = [], sizePairs = [], setDesc = null, photo = {}, add = {}, newCats = {} } = C;
// add: { <분류 id>: [{ price, name: {ko,en,zh,ja,vi}, tag?, photo? }] } — 수아 초안에 없는 메뉴(사진으로 확인한 것)를 분류 끝에 붙인다.
// menu.js 를 직접 고치면 다시 돌릴 때 사라진다(2026-11-29 서울곱창 오드레기 건) → 이름 바꾸기는 fix(ko 도 바꿀 수 있음), 추가는 add.
const q = (s) => JSON.stringify(s);
const T = (o) => '{ ' + L.map((l) => `${l}: ${q(o[l] ?? '')}`).join(', ') + ' }';
// 수아 가격이 '?'·'가격 문의'·'시가'·'무료'·'포함' 등이면 price: null(화면은 index.html 의 market 문구 — muse-build 가 설정 priceLabel 로 넣음).
// 규칙은 muse-price.mjs 하나(2026-12-04 진로 뷔페 건). 거기에도 안 걸리는 글자만 설정 오류로 멈춘다(2026-12-01 Olive & Basil 건).
const num = (p, who) => {
  const m = String(p ?? '').match(/^\s*([\d,]+)/);
  if (m) return Number(m[1].replace(/,/g, ''));
  if (isNullPrice(p)) return null;
  badPrice.push(`"${who}" 가격 "${p}"`); // 도구가 모르는 가격 글자 = 도구 고장(빼라고 안내하지 않는다, 2026-12-04 캡틴 나-1)
  return 0;
};

let out = `// ${C.brand.ko} ${C.brand.en} 메뉴 데이터 — ${C.source || '가게 찾기용'}
// 원본: 뮤즈(수아) 메뉴판 HTML 의 MENU 를 가마솥 표준 형식으로 변환(tools/muse-to-menu.mjs, 설정 tools/muse-config/${ID}.json)
// 가격: 메뉴판 사진끼리 다른 건은 높은 쪽. 단위 VND
window.RESTAURANT = {
  brand: { ko: ${q(C.brand.ko)}, en: ${q(C.brand.en)} },
  phone: ${q(C.phone)},
  address: ${q(C.address)},
  hours: ${q(C.hours)},
  wifi: null,
};

window.MENU = [
`;
// 설정에 적었는데 아무 메뉴에도 안 걸린 것은 조용히 넘기지 않고 멈춘다(2026-12-01 미딩초심 두루치기 가격 fix 미적용 건).
const used = { fix: new Set(), skip: new Set(), photo: new Set(), notes: new Set() };
const allKo = new Set(); // 이름이 안 맞을 때 비슷한 이름을 알려 주려고(2026-12-04 석정 '목살 소금구이 (180g)' 건 — 왕복 2번 더)
const FIX_KEYS = [...L, 'price'];
const errs = [], badPrice = [];
for (const [k, v] of Object.entries(fix)) {
  const bad = Object.keys(v || {}).filter((f) => !FIX_KEYS.includes(f));
  if (bad.length) errs.push(`fix["${k}"] 에 모르는 칸 ${bad.join(',')} (쓸 수 있는 칸: ${FIX_KEYS.join(',')})`);
  if (v && v.price != null && !(Number(v.price) > 0)) errs.push(`fix["${k}"].price 가 숫자가 아님: ${v.price}`);
}
D.MENU.forEach((c, i) => {
  const [id = `cat${i + 1}`, en, viFix] = cats[i] || [];
  const name = { ko: c.ko, en: en || c.en, zh: c.zh, ja: c.ja, vi: viFix || c.vi };
  out += `  {\n    id: ${q(id)},\n    name: ${T(name)},\n`;
  if (notes[c.ko]) { used.notes.add(c.ko); out += `    note: ${T(notes[c.ko])},\n`; }
  out += '    items: [\n';
  const bigOf = {}; // 큰 쪽 줄은 건너뛰고 작은 쪽에 sizes 로 합친다
  sizePairs.forEach((p) => { bigOf[p.small] = p; });
  c.items.forEach((it) => {
    // skip 은 이름이 정확히 같을 때만(2026-12-04 진로 뷔페 — 앞부분 일치라 '토시살'을 빼자 '토시살 150g' 등 유료 38개가 같이 빠졌다)
    allKo.add(it.ko);
    const sk = skip.filter((s) => it.ko.trim() === String(s).trim());
    if (sk.length) { sk.forEach((s) => used.skip.add(s)); return; }
    if (sizePairs.some((p) => it.ko.startsWith(p.big))) return;
    const nm = {};
    for (const l of L) nm[l] = (l !== 'ko' && it[l] === '—') ? '' : it[l];
    const fx = fix[it.ko];
    if (fx) used.fix.add(it.ko);
    const { price: fixPrice, ...fxName } = fx || {};
    Object.assign(nm, fxName);
    if (photo[it.ko]) used.photo.add(it.ko);
    let name2 = nm, extra;
    const pair = sizePairs.find((p) => it.ko.startsWith(p.small));
    if (pair) {
      const big = c.items.find((x) => x.ko.startsWith(pair.big));
      name2 = pair.name;
      const s = num(it.price, it.ko), l = num(big.price, big.ko);
      if (s == null || l == null) errs.push(`sizePairs "${it.ko}" 에 가격 없는 쪽이 있음 — sizePairs 에서 빼기`);
      extra = `sizes: [["S", ${s}], ["L", ${l}]]`;
    } else extra = `price: ${fixPrice != null ? Number(fixPrice) : num(it.price, it.ko)}`;
    if (setDesc && name2.vi && name2.vi.length > 90) { name2 = { ...name2, vi: setDesc.viShort || name2.vi.slice(0, 40) }; extra += `, desc: ${T(setDesc)}`; }
    const unit = /\/1인/.test(it.price) ? ', unit: "/1P"' : '';
    const b = (D.BADGES || {})[it.ko];
    const tag = b === 'Must Try' ? ', tag: "must"' : b === 'BEST' ? ', tag: "best"' : '';
    const spicy = b && b.includes('매콤') ? ', spicy: true' : '';
    const ph = photo[it.ko] ? `, photo: "img/${photo[it.ko]}.jpg"` : '';
    out += `      { ${extra}${unit}${tag}${spicy}${ph},\n        name: ${T(name2)} },\n`;
  });
  (add[id] || []).forEach((x) => {
    const tag = x.tag ? `, tag: ${q(x.tag)}` : '';
    const ph = x.photo ? `, photo: "img/${x.photo}.jpg"` : '';
    out += `      { price: ${Number(x.price)}${tag}${ph},\n        name: ${T(x.name)} },\n`;
  });
  out += '    ],\n  },\n';
});
// newCats: { <새 분류 id>: {ko,en,zh,ja,vi} } — 수아 초안에 없는 분류(예: 심야 메뉴)를 맨 끝에 만들고 add 로 채운다.
Object.entries(newCats).forEach(([id, nm]) => {
  out += `  {\n    id: ${q(id)},\n    name: ${T(nm)},\n    items: [\n`;
  (add[id] || []).forEach((x) => { out += `      { price: ${Number(x.price)},\n        name: ${T(x.name)} },\n`; });
  out += '    ],\n  },\n';
});
out += '];\n';
for (const [name, keys] of [['fix', Object.keys(fix)], ['skip', skip], ['photo', Object.keys(photo)], ['notes', Object.keys(notes)]]) {
  const miss = keys.filter((k) => !used[name].has(k));
  if (!miss.length) continue;
  // 띄어쓰기·괄호를 빼고 서로 포함하면 '비슷한 것'으로 알려 준다 → 비서실장이 grep 으로 다시 찾지 않게
  const bare = (x) => String(x).replace(/\([^)]*\)|[\s·,]/g, '');
  const hint = (k) => {
    if (name === 'notes') return '';
    const b = bare(k), near = [...allKo].filter((n) => b && (bare(n).includes(b) || b.includes(bare(n)))).slice(0, 4);
    return near.length ? ` → 비슷한 것: ${near.map((n) => `"${n}"`).join(', ')}` : ' → 비슷한 이름 없음';
  };
  errs.push(`${name} 에 적었지만 맞는 메뉴(분류)가 없음 — 수아 초안의 한국어 이름과 글자까지 같아야 함:\n  ` + miss.map((k) => `"${k}"${hint(k)}`).join('\n  '));
}
if (badPrice.length) broken(`수아 가격 중 도구가 모르는 글자 ${badPrice.length}개(숫자·가격 문의·시가·무료 어디에도 안 맞음): ${badPrice.slice(0, 8).join(', ')} — tools/muse-price.mjs 에 그 글자를 넣거나 수아 초안을 고친다`);
if (errs.length) {
  console.error('\x1b[31m설정 오류 — menu.js 를 쓰지 않고 멈춤\x1b[0m\n- ' + errs.join('\n- '));
  process.exit(1);
}
fs.writeFileSync(`restaurants/${ID}/menu.js`, out);
console.log('ok', ID, out.length, '자');
