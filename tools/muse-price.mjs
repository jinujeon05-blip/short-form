// 수아 초안의 '숫자가 아닌 가격'을 읽는 규칙 — muse-build·muse-to-menu·muse-lint 가 같이 쓴다(한 곳만 고치면 셋이 어긋나던 문제, 2026-12-04 진로 뷔페 건).
// 숫자가 아닌 가격 메뉴는 빼지 않고 price: null 로 남긴다. 화면 문구는 가게 하나에 하나(index.html 의 market 칸):
//   ask      = 가격 문의 ('?'·'가격 문의'·'문의')
//   market   = 시가     ('시가'·'market price')
//   included = 포함     ('무료'·'포함'·'서비스'·'기본'·'free' — 뷔페 가게의 뷔페 메뉴, 콤보에 딸린 냉면 등)
// 이 셋에도 안 걸리는 글자('?50,000'·'-7,500' 등)는 도구 고장으로 멈춘다 — 접수 때 muse-precheck, 변환 때 muse-to-menu(설정으로 우회하지 않음, 2026-12-04 캡틴 나-1).
export const ASKP = /^\s*(\?+|-+|—|가격\s*문의|문의|ask( for price)?|liên hệ.*)?\s*$/i;
export const MARKETP = /^\s*(시가|market\s*price|thời giá)\s*$/i;
export const INCLP = /^\s*(무료|포함|뷔페\s*포함|서비스|기본|free|included|miễn\s*phí|bao\s*gồm|đã\s*bao\s*gồm)\s*(\(.*\))?\s*$/i;
export const isNum = (p) => /^\s*[\d,]+/.test(String(p ?? ''));
export const kindOf = (p) => {
  const s = String(p ?? '');
  if (isNum(s)) return 'num';
  if (MARKETP.test(s)) return 'market';
  if (INCLP.test(s)) return 'included';
  if (ASKP.test(s)) return 'ask';
  return 'bad';
};
export const isNullPrice = (p) => ['ask', 'market', 'included'].includes(kindOf(p));
export const LABELS = {
  ask: { ko: '가격 문의', en: 'Ask for price', zh: '请询价', ja: '要問合せ', vi: 'Liên hệ' },
  included: { ko: '포함', en: 'Included', zh: '已含', ja: '込み', vi: 'Đã bao gồm' },
  // market 은 표준 index.html 문구(시가) 그대로
};
// 가격 목록 → 설정 priceLabel 추천. 종류가 섞이면 가장 많은 쪽 + mixed(보고에 주의로 띄움)
export const pickLabel = (prices) => {
  const n = { ask: 0, market: 0, included: 0 };
  for (const p of prices) { const k = kindOf(p); if (k in n) n[k]++; }
  const used = Object.keys(n).filter((k) => n[k]);
  if (!used.length) return null;
  used.sort((a, b) => n[b] - n[a]);
  return { label: used[0], mixed: used.length > 1 ? used.map((k) => `${k} ${n[k]}개`).join(', ') : '' };
};
