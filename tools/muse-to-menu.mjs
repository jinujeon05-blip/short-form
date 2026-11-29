// 뮤즈(수아)가 만든 <가게>_메뉴판.html → 가마솥 표준 menu.js 변환 (2026-11-29 목향에서 처음 씀, docs/muse-pipeline.md)
// 사용법: 1) 수아 HTML에서 JSON 뽑기(docs/muse-pipeline.md 3번 python) → .scratch/<가게>/muse_data.json
//         2) 아래 [가게별로 바꾸는 곳](CAT·NOTE·FIX·SET_DESC·PHOTO·RESTAURANT 머리말)을 그 가게 것으로 고친다
//         3) node tools/muse-to-menu.mjs <가게id>   → restaurants/<가게id>/menu.js 를 새로 쓴다
// 주의: 목향 menu.js 는 이 스크립트로 만든 뒤 reviewer 지적(등갈비탕→능이갈낙탕, 洪魚→ホンオ 등)을 손으로 더 고쳤다 — 다시 돌리면 그 수정이 사라진다.
// 아래 값은 목향 것이다. 그대로 다른 가게에 쓰지 말 것.
const ID = process.argv[2];
if (!ID) { console.error('사용법: node tools/muse-to-menu.mjs <가게id>'); process.exit(1); }
import fs from 'node:fs';
const D = JSON.parse(fs.readFileSync(`.scratch/${ID}/muse_data.json`, 'utf8'));
const L = ['ko', 'en', 'zh', 'ja', 'vi'];

const CAT = [ // id, 영어, 베트남어 (수아 값 중 어색한 것만 고침)
  ['hanwoo', 'Korean Beef (Hanwoo)', null], ['beef', 'Beef', null], ['pork', 'Pork', null],
  ['poultry', 'Chicken & Duck', null], ['special', 'Specials', 'Đặc biệt'],
  ['recommend', 'Recommended', 'Món đề xuất'], ['steam-grill', 'Steamed & Grilled', null],
  ['stew', 'Hot Pots & Stews', null], ['tofu', 'Tofu Dishes', null],
  ['pancake', 'Pancakes & Snacks', 'Bánh & Món ăn nhẹ'], ['meal', 'Meals', 'Món ăn chính'],
  ['lunch', 'Lunch Special', null], ['drink', 'Drinks', 'Đồ uống'],
];
const NOTE = {
  '스페셜 요리': { ko: '1시간~1시간 30분 전 예약', en: 'Reserve 1 to 1.5 hours in advance', zh: '请提前1小时至1.5小时预订', ja: '1時間〜1時間30分前までにご予約ください', vi: 'Đặt trước 1 giờ đến 1,5 giờ' },
  '강력추천': { ko: '2인분 이상 주문', en: 'Order for 2 or more', zh: '2人份起点', ja: '2人前以上でご注文ください', vi: 'Gọi từ 2 phần trở lên' },
  '점심특선': { ko: '2시까지 주문 가능 · 가마솥밥 포함', en: 'Order until 2 PM · Cauldron rice included', zh: '14:00前点餐 · 含釜饭', ja: '14時までご注文可・釜飯付き', vi: 'Gọi món đến 14:00 · Kèm cơm niêu' },
};
// 번역 오류 수정: 한국어 이름 → 칸별 덮어쓰기
const FIX = {
  '한우 곱창구이 (500g)': { en: 'Grilled Korean Beef Intestines (Gopchang)' },
  '한우 막창구이 (2인 이상)': { en: 'Grilled Korean Beef Tripe (Makchang, 2+ people)' },
  '생오리 탕추가': { en: 'Add duck soup', vi: 'Thêm canh vịt' },
  '양념 굴 보쌈 굴추가': { en: 'Extra oysters', vi: 'Thêm hàu' },
  '삼합 홍어추가': { en: 'Extra skate', vi: 'Thêm cá đuối' },
  '닭볶음탕': { en: 'Braised Spicy Chicken' },
  '대파불고기 (1인분)': { en: 'Scallion Bulgogi (per person)', vi: 'Thịt bò nướng hành lá (1 người)' },
  '아귀수육 (탕포함)': { en: 'Steamed Monkfish (soup included)' },
  '등갈비탕': { en: 'Pork Back Rib Soup', zh: '猪脊骨汤' },
  '홍초': { vi: 'Hongcho (giấm trái cây)', zh: '红醋饮（Hongcho）' },
  '계란찜 추가': { ja: 'ケランチム追加' },
  '대파불고기': {},
};
const SET_DESC = { ko: '보쌈 · 녹두전 · 낙지볶음 · LA갈비 · 구절판 · 명태구이 · 잡채 · 샐러드 · 두부부침 · 더덕구이 · 된장국',
  en: 'Boiled pork, mung bean pancake, spicy stir-fried octopus, LA ribs, nine-delicacies platter, grilled pollack, japchae, salad, pan-fried tofu, grilled deodeok, soybean paste soup',
  zh: '菜包肉、绿豆饼、辣炒章鱼、LA排骨、九折板、烤明太鱼、杂菜、沙拉、煎豆腐、烤桔梗、大酱汤',
  ja: 'ポッサム・緑豆チヂミ・テナガダコ炒め・LAカルビ・九節板・スケトウダラ焼き・チャプチェ・サラダ・豆腐焼き・トドック焼き・テンジャン汁',
  vi: 'Thịt lợn hấp, bánh đậu xanh, bạch tuộc xào cay, sườn nướng bò Mỹ, cỗ chín ngăn, cá minh thái nướng, miến trộn, salad, đậu phụ chiên, deodeok nướng, canh đậu tương' };

const q = (s) => JSON.stringify(s);
const T = (o) => '{ ' + L.map((l) => `${l}: ${q(o[l])}`).join(', ') + ' }';
const num = (p) => Number(p.match(/^[\d,]+/)[0].replace(/,/g, ''));

let out = `// 목향 MỘC HƯƠNG (Nhà hàng Hàn Quốc Mộc Hương, Hà Nội) 메뉴 데이터 — 가게 찾기용
// 원본: 뮤즈(수아)가 만든 목향_메뉴판.html 의 MENU 를 가마솥 표준 형식으로 옮기고 번역 오류를 고침(2026-11-29)
// 가격: 메뉴판 사진끼리 다른 14건은 높은 쪽(수아 적용). 단위 VND
window.RESTAURANT = {
  brand: { ko: "목향", en: "MỘC HƯƠNG" },
  phone: "043 556 9548",
  address: "Tầng 1, Tháp C, Golden Palace, Mễ Trì, Hà Nội",
  hours: "09:30 – 21:30",
  wifi: null,
};

window.MENU = [
`;
const PHOTO = { '해물파전': 'jeon', '잡채': 'japchae', '장어구이 1kg': 'eel', '6개월 미만 양갈비 (500g, 5대)': 'lamb', '냉면 (물/비빔)': 'naengmyeon', '버섯전골': 'mushroom', '삼겹살': 'samgyeopsal' };
D.MENU.forEach((c, i) => {
  const [id, en, viFix] = CAT[i];
  const name = { ko: c.ko, en, zh: c.zh, ja: c.ja, vi: viFix || c.vi };
  out += `  {\n    id: ${q(id)},\n    name: ${T(name)},\n`;
  if (NOTE[c.ko]) out += `    note: ${T(NOTE[c.ko])},\n`;
  out += '    items: [\n';
  c.items.forEach((it) => {
    if (it.ko.startsWith('소고기 모듬 스페셜 (大)')) return;
    const nm = {}; for (const l of L) nm[l] = (l !== 'ko' && it[l] === '—') ? '' : it[l];
    Object.assign(nm, FIX[it.ko] || {});
    let name = nm, extra = '';
    if (it.ko.startsWith('소고기 모듬 스페셜 (小)')) {
      const big = c.items.find((x) => x.ko.startsWith('소고기 모듬 스페셜 (大)'));
      name = { ko: '소고기 모듬 스페셜', en: 'Assorted Beef Special', zh: '牛肉拼盘特选', ja: '牛肉盛り合わせスペシャル', vi: 'Thịt bò nướng tổng hợp' };
      extra = `sizes: [["S", ${num(it.price)}], ["L", ${num(big.price)}]]`;
    } else extra = `price: ${num(it.price)}`;
    if (name.vi && name.vi.length > 90) { name = { ...name, vi: 'Set menu đặc biệt Mộc Hương' }; extra += `, desc: ${T(SET_DESC)}`; }
    const unit = /\/1인/.test(it.price) ? ', unit: "/1P"' : '';
    const b = D.BADGES[it.ko];
    const tag = b === 'Must Try' ? ', tag: "must"' : b === 'BEST' ? ', tag: "best"' : '';
    const spicy = b && b.includes('매콤') ? ', spicy: true' : '';
    const ph = PHOTO[it.ko] ? `, photo: "img/${PHOTO[it.ko]}.jpg"` : '';
    out += `      { ${extra}${unit}${tag}${spicy}${ph},\n        name: ${T(name)} },\n`;
  });
  out += '    ],\n  },\n';
});
out += '];\n';
fs.writeFileSync(`restaurants/${ID}/menu.js`, out);
console.log('ok', out.length);
