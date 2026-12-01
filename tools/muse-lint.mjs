// 수아 초안·menu.js 자동 점검 — 언어 섞임, 빈 칸, 중복, 가격 이상 (2026-11-29, docs/muse-pipeline.md 4장 오류 유형을 코드로 옮김)
// 사용법: node tools/muse-lint.mjs <가게id>          → restaurants/<가게id>/menu.js 점검(변환 뒤)
//         node tools/muse-lint.mjs <가게id> --raw    → .scratch/<가게id>/muse_data.json 점검(변환 전, 수아 초안)
// 오류(ERR)가 있으면 종료 코드 1. 경고(WARN)는 reviewer가 사진과 대조할 때 먼저 볼 곳.
// 못 잡는 것: 번역이 어색한 것, 메뉴 이름이 사진과 다른 것, 가격이 사진과 다른 것 → 그건 reviewer·감찰관이 사진으로 본다.
import fs from 'node:fs';
import vm from 'node:vm';
const ID = process.argv[2];
const RAW = process.argv.includes('--raw');
if (!ID) { console.error('사용법: node tools/muse-lint.mjs <가게id> [--raw]'); process.exit(1); }
const L = ['ko', 'en', 'zh', 'ja', 'vi'];
const HAN = /[가-힣ㄱ-ㆎ]/;   // 한글
const CJK = /[一-鿿]/;
const KANA = /[぀-ヿ]/;
const LATIN = /[A-Za-zÀ-ỹ]/;

let cats = [];
if (RAW) {
  const D = JSON.parse(fs.readFileSync(`.scratch/${ID}/muse_data.json`, 'utf8'));
  cats = D.MENU.map((c) => ({ id: c.ko, name: c, items: c.items.map((it) => ({ name: it, price: it.price })) }));
} else {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(`restaurants/${ID}/menu.js`, 'utf8'), ctx);
  cats = ctx.window.MENU.map((c) => ({ id: c.id, name: c.name, items: c.items.map((it) => ({ name: it.name, price: it.price ?? (it.sizes ? it.sizes[0][1] : null), sizes: it.sizes, priceNull: 'price' in it && it.price == null })) }));
}

const errs = [], warns = [];
const E = (m) => errs.push(m), W = (m) => warns.push(m);
function cell(where, o) {
  const v = (l) => String(o[l] ?? '').trim();
  if (!v('ko')) E(`${where}: 한국어 이름 비어 있음`);
  else if (!HAN.test(v('ko'))) W(`${where}: 한국어 칸에 한글이 없음 → ${v('ko')}`);
  for (const l of ['en', 'zh', 'ja', 'vi']) {
    const t = v(l);
    if (!t || t === '—') { E(`${where} [${l}] 빈 칸 (${v('ko')})`); continue; }
    if (HAN.test(t)) E(`${where} [${l}] 한글 섞임 → ${t}`);
  }
  if (v('en') && (CJK.test(v('en')) || KANA.test(v('en')))) E(`${where} [en] 한자·가나 섞임 → ${v('en')}`);
  if (v('vi') && (CJK.test(v('vi')) || KANA.test(v('vi')))) E(`${where} [vi] 한자·가나 섞임 → ${v('vi')}`);
  if (v('zh') && !CJK.test(v('zh'))) W(`${where} [zh] 한자 없음 → ${v('zh')}`);
  if (v('ja') && !(KANA.test(v('ja')) || CJK.test(v('ja')))) W(`${where} [ja] 일본어 글자 없음 → ${v('ja')}`);
  if (v('zh') && KANA.test(v('zh'))) W(`${where} [zh] 가나 섞임 → ${v('zh')}`);
  if (v('en') && !LATIN.test(v('en'))) W(`${where} [en] 알파벳 없음 → ${v('en')}`);
  if (v('en') && v('en') === v('vi') && v('en').length > 12) W(`${where} 영어=베트남어 동일(번역 안 됐을 수 있음) → ${v('en')}`);
  if (/(.)\1{3,}/.test(v('en')) || /\s{2,}/.test(v('en'))) W(`${where} [en] 반복·공백 이상 → ${v('en')}`);
}

const enSeen = new Map(), koSeen = new Map();
let total = 0, nullPrice = 0;
const prices = [];
cats.forEach((c) => {
  cell(`분류 ${c.id}`, c.name);
  c.items.forEach((it) => {
    total++;
    const w = `[${c.id}] ${it.name.ko}`;
    cell(w, it.name);
    const k = it.name.ko.trim();
    if (koSeen.has(k)) W(`${w}: 한국어 이름 중복(앞: ${koSeen.get(k)}) — 가격이 다른 줄이면 한쪽만 남겼는지 확인`);
    else koSeen.set(k, c.id);
    const en = (it.name.en || '').trim().toLowerCase();
    if (en) { if (enSeen.has(en) && enSeen.get(en) !== k) W(`${w}: 영어 이름이 다른 메뉴와 같음 "${it.name.en}" (${enSeen.get(en)})`); else enSeen.set(en, k); }
    const p = it.price;
    if (p == null || p === '' || (RAW && /^\s*(\?+|-+|—|가격\s*문의|문의|시가|market\s*price|ask( for price)?|liên hệ.*)\s*$/i.test(String(p)))) { nullPrice++; /* '?'·가격 문의 = price: null(muse-to-menu 와 같은 규칙, 2026-12-01) */ if (!RAW && !it.priceNull) W(`${w}: 가격 없음(시가면 price: null 로 명시)`); }
    else {
      const n = typeof p === 'number' ? p : Number(String(p).replace(/[^\d]/g, ''));
      if (!n) E(`${w}: 가격을 읽을 수 없음 → ${p}`);
      else { prices.push([n, w]); if (n < 5000) W(`${w}: 가격이 너무 낮음 → ${n}`); }
    }
  });
});
if (prices.length > 5) {
  const s = prices.map((x) => x[0]).sort((a, b) => a - b);
  const med = s[Math.floor(s.length / 2)];
  prices.forEach(([n, w]) => { if (n > med * 12) W(`${w}: 가격이 중간값(${med})의 12배 넘음 → ${n} (0 하나 더 붙었는지)`); });
}
console.log(`점검 ${ID} (${RAW ? '수아 초안' : 'menu.js'}): 분류 ${cats.length}개 · 메뉴 ${total}개 · 시가/가격없음 ${nullPrice}개`);
warns.forEach((m) => console.log('WARN ' + m));
errs.forEach((m) => console.log('ERR  ' + m));
console.log(`결과: 오류 ${errs.length} · 경고 ${warns.length}`);
process.exit(errs.length ? 1 : 0);
