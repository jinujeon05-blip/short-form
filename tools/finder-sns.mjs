// 손님용 '가게 찾기' SNS 홍보 이미지: node tools/finder-sns.mjs [ko|vi|en ...]  (안 주면 ko vi)
// → promo/finder-sns/finder-<언어>-square.png (1080×1080, 게시물·Zalo) · finder-<언어>-story.png (1080×1920, 스토리)
// 색·글꼴은 가게 찾기 화면(sales/stores/index.html)과 같다. 가게 수는 sales/stores/data.js 에서 센다. QR 은 https://qrmenuasia.com/stores/ .
import { chromium, ROOT } from './pw.mjs';
import { readFileSync, mkdirSync, existsSync } from 'fs';
import vm from 'vm';
const c = { window: {} }; vm.runInNewContext(readFileSync(`${ROOT}/sales/stores/data.js`, 'utf8'), c);
const N = c.window.STORES.length, NN = Math.floor(N / 10) * 10; // 226 → 220
const PHOTOS = ['bulhyang', 'basakchicken', 'boknara', 'bangatgan', 'bunchadakkim', 'cheersbia', 'chibaengi', 'anvoi', 'andong'].filter((i) => existsSync(`${ROOT}/sales/img/demo-${i}.jpg`));
const uri = (i) => `data:image/jpeg;base64,${readFileSync(`${ROOT}/sales/img/demo-${i}.jpg`).toString('base64')}`;
const font = readFileSync(`${ROOT}/public/fonts/GmarketSansTTFBold.ttf`).toString('base64');
const qr = readFileSync(`${ROOT}/promo/finder-sns/qr.svg`, 'utf8');
const T = {
  ko: { kick: '손님을 위한 무료 서비스', h: '오늘 뭐 먹지?<br><em>QR 메뉴판</em> 가게 찾기', sub: `하노이·박닌 식당 ${NN}곳+ — 메뉴·가격을 폰으로 바로 확인`, chips: ['🍗 치킨', '🔥 고기구이', '🍲 한식', '☕ 카페', '🍜 면요리'], search: '가게·메뉴 이름으로 검색', cta: 'QR 스캔하고 바로 찾기', langs: '한국어 · Tiếng Việt · English · 中文 · 日本語' },
  vi: { kick: 'Miễn phí cho thực khách', h: 'Hôm nay ăn gì?<br>Tìm quán có <em>thực đơn QR</em>', sub: `Hơn ${NN} quán Hà Nội & Bắc Ninh — xem món, giá ngay trên điện thoại`, chips: ['🍗 Gà rán', '🔥 Đồ nướng', '🍲 Món Hàn', '☕ Cà phê', '🍜 Mì'], search: 'Tìm quán hoặc tên món', cta: 'Quét QR để tìm quán', langs: '한국어 · Tiếng Việt · English · 中文 · 日本語' },
  en: { kick: 'Free for diners', h: 'What to eat today?<br>Find <em>QR-menu</em> restaurants', sub: `${NN}+ places in Hanoi & Bac Ninh — see dishes and prices on your phone`, chips: ['🍗 Chicken', '🔥 BBQ', '🍲 Korean', '☕ Café', '🍜 Noodles'], search: 'Search a place or a dish', cta: 'Scan the QR to browse', langs: '한국어 · Tiếng Việt · English · 中文 · 日本語' },
};
const html = (L, W, H) => {
  const story = H > W, t = T[L], G = L === 'ko' ? 'G,system-ui' : 'system-ui,"Segoe UI"', GW = L === 'ko' ? 400 : 900, n = story ? 6 : 4, cols = story ? 3 : 4, gap = 14;
  const phk = L === 'ko' ? 0.95 : 0.8, pw = Math.floor((W - 120 - gap * (cols - 1)) / cols), ph = story ? Math.round(pw * (L === 'ko' ? 1.05 : 0.92)) : Math.round(pw * phk);
  const ph_ = PHOTOS.slice(0, n).map((i) => `<div class="ph" style="width:${pw}px;height:${ph}px;background-image:url(${uri(i)})"></div>`).join('');
  return `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:G;src:url(data:font/ttf;base64,${font})}
*{box-sizing:border-box;margin:0}
body{width:${W}px;height:${H}px;overflow:hidden;color:#fff;font-family:system-ui,"Segoe UI","Apple SD Gothic Neo","Malgun Gothic",sans-serif;background:radial-gradient(120% 70% at 90% 0%,#4a2a17 0%,#16130f 60%);padding:${story ? 90 : 56}px 60px ${story ? 80 : 48}px;display:flex;flex-direction:column;gap:${story ? 44 : 26}px}
.top{display:flex;align-items:center;justify-content:space-between}
.logo{display:flex;align-items:center;gap:12px;font:800 ${story ? 36 : 30}px G,system-ui}
.logo i{width:${story ? 52 : 44}px;height:${story ? 52 : 44}px;border-radius:12px;background:linear-gradient(135deg,#e0452b,#f2a03d);display:grid;place-items:center;font:800 ${story ? 22 : 19}px G;font-style:normal}
.kick{font-weight:800;font-size:${story ? 28 : 24}px;color:#16130f;background:#f2a03d;border-radius:999px;padding:9px 22px}
h1{font:${GW} ${story ? (L === 'ko' ? 92 : 76) : (L === 'ko' ? 70 : 62)}px/1.15 ${G};letter-spacing:-1px;word-break:keep-all}
h1 em{font-style:normal;color:#f2a03d}
.sub{font-size:${story ? 38 : 30}px;line-height:1.4;color:#e4dacb;word-break:keep-all}
.grid{display:flex;flex-wrap:wrap;gap:${gap}px}
.ph{background-size:cover;background-position:center;border-radius:22px;box-shadow:0 8px 24px #0008}
.search{background:#fff;color:#8a8175;border-radius:20px;padding:${story ? 28 : 20}px 30px;font-size:${story ? 34 : 28}px;display:flex;align-items:center;gap:16px}
.search b{font-size:${story ? 38 : 30}px}
.chips{display:flex;gap:10px;flex-wrap:wrap}
.chips span{border:2px solid #5a4f43;border-radius:999px;padding:8px 20px;font-size:${story ? 30 : 25}px;color:#f0e8dc;font-weight:700}
.cta{margin-top:auto;display:flex;align-items:center;gap:${story ? 36 : 28}px;background:#fff;color:#16130f;border-radius:28px;padding:${story ? 30 : 22}px ${story ? 36 : 30}px}
.cta svg{width:${story ? 250 : 190}px;height:${story ? 250 : 190}px;flex:none;border-radius:8px}
.cta div{display:flex;flex-direction:column;gap:10px}
.cta strong{font:${GW} ${story ? 50 : 40}px/1.2 ${G};word-break:keep-all}
.cta .u{font-weight:800;font-size:${story ? 32 : 26}px;color:#e0452b}
.cta .l{font-size:${story ? 25 : 20}px;color:#6f675d}
</style>
<div class="top"><div class="logo"><i>QR</i>QR Menu</div><div class="kick">${t.kick}</div></div>
<h1>${t.h}</h1><div class="sub">${t.sub}</div>
<div class="grid">${ph_}</div>
<div class="search"><b>🔍</b>${t.search}</div>
<div class="chips">${t.chips.slice(0, 4).map((x) => `<span>${x}</span>`).join('')}</div>
<div class="cta">${qr.replace('<svg', '<svg')}<div><strong>${t.cta}</strong><span class="u">qrmenuasia.com/stores</span><span class="l">${t.langs}</span></div></div>`;
};
const langs = process.argv.slice(2).length ? process.argv.slice(2) : ['ko', 'vi'];
mkdirSync(`${ROOT}/promo/finder-sns`, { recursive: true });
const b = await chromium.launch();
for (const L of langs) for (const [W, H, f] of [[1080, 1080, 'square'], [1080, 1920, 'story']]) {
  const p = await b.newPage({ viewport: { width: W, height: H } });
  await p.setContent(html(L, W, H), { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500);
  const over = await p.evaluate(([W, H]) => document.body.scrollHeight > H + 1 || document.body.scrollWidth > W + 1 || [...document.querySelectorAll('body > *')].some((e) => e.getBoundingClientRect().bottom > H), [W, H]);
  const out = `${ROOT}/promo/finder-sns/finder-${L}-${f}.png`;
  await p.screenshot({ path: out });
  console.log(out, over ? '| 넘침 있음!' : '| 넘침 없음');
}
await b.close();
