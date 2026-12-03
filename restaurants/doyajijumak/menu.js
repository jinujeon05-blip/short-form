// 도야지주막 Doyaji Jumak 메뉴 데이터 — 가게 찾기용 (도야지주막 DOYAJI, Bắc Ninh)
// 원본: 뮤즈(수아) 메뉴판 HTML 의 MENU 를 가마솥 표준 형식으로 변환(tools/muse-to-menu.mjs, 설정 tools/muse-config/doyajijumak.json)
// 가격: 메뉴판 사진끼리 다른 건은 높은 쪽. 단위 VND
window.RESTAURANT = {
  brand: { ko: "도야지주막", en: "Doyaji Jumak" },
  phone: "0869 642 681",
  address: "24 Đ Ng Tất Tố, Võ Cường, Bắc Ninh",
  hours: "오후 4:00~11:45",
  wifi: null,
};

window.MENU = [
  {
    id: "sets-and-noodles",
    name: { ko: "세트·막국수", en: "Sets & Noodles", zh: "套餐和面", ja: "セット・麺類", vi: "Set & Mì" },
    items: [
      { price: 1350000,
        name: { ko: "도야지 모듬세트", en: "Doyaji Assorted Set", zh: "酱猪蹄拼盘", ja: "ドヤジ盛り合わせセット", vi: "Set Doyaji Tổng Hợp" } },
      { price: 864000,
        name: { ko: "도야지 반반세트", en: "Doyaji Half & Half Set", zh: "酱猪蹄双拼", ja: "ドヤジハーフセット", vi: "Set Doyaji 2 Nửa" } },
      { price: 194000, photo: "img/dish3.jpg",
        name: { ko: "도야지 비빔막국수 (小)", en: "Spicy Mixed Buckwheat Noodles (S)", zh: "辣拌荞麦面 (小)", ja: "ビビンマッククス (小)", vi: "Mì kiều mạch trộn cay (nhỏ)" } },
      { price: 270000,
        name: { ko: "도야지 비빔막국수 (中)", en: "Spicy Mixed Buckwheat Noodles (M)", zh: "辣拌荞麦面 (中)", ja: "ビビンマッククス (中)", vi: "Mì kiều mạch trộn cay (vừa)" } },
      { price: 378000,
        name: { ko: "도야지 비빔막국수 (大)", en: "Spicy Mixed Buckwheat Noodles (L)", zh: "辣拌荞麦面 (大)", ja: "ビビンマッククス (大)", vi: "Mì kiều mạch trộn cay (lớn)" } },
    ],
  },
  {
    id: "braised-pig-s",
    name: { ko: "족발", en: "Braised Pig's Trotters", zh: "酱猪蹄", ja: "チョッパル", vi: "Chân Giò" },
    items: [
      { price: 648000, photo: "img/dish1.jpg",
        name: { ko: "왕족발 앞다리 (小)", en: "Giant Jokbal, Front Leg (S)", zh: "王族发(前蹄) (小)", ja: "王チョッパル（前足）(小)", vi: "Chân Giò Trước Cỡ Lớn (nhỏ)" } },
      { price: 756000,
        name: { ko: "왕족발 앞다리 (中)", en: "Giant Jokbal, Front Leg (M)", zh: "王族发(前蹄) (中)", ja: "王チョッパル（前足）(中)", vi: "Chân Giò Trước Cỡ Lớn (vừa)" } },
      { price: 864000,
        name: { ko: "왕족발 앞다리 (大)", en: "Giant Jokbal, Front Leg (L)", zh: "王族发(前蹄) (大)", ja: "王チョッパル（前足）(大)", vi: "Chân Giò Trước Cỡ Lớn (lớn)" } },
      { price: 648000, photo: "img/dish2.jpg",
        name: { ko: "보쌈 삼겹살 (小)", en: "Bossam (Pork Belly) (S)", zh: "菜包肉 (小)", ja: "ポッサム（豚バラ）(小)", vi: "Ba Chỉ Luộc Bossam (nhỏ)" } },
      { price: 756000,
        name: { ko: "보쌈 삼겹살 (中)", en: "Bossam (Pork Belly) (M)", zh: "菜包肉 (中)", ja: "ポッサム（豚バラ）(中)", vi: "Ba Chỉ Luộc Bossam (vừa)" } },
      { price: 864000,
        name: { ko: "보쌈 삼겹살 (大)", en: "Bossam (Pork Belly) (L)", zh: "菜包肉 (大)", ja: "ポッサム（豚バラ）(大)", vi: "Ba Chỉ Luộc Bossam (lớn)" } },
      { price: 648000,
        name: { ko: "매운 불족발 (小)", en: "Spicy Fire Jokbal (S)", zh: "辣味酱猪蹄 (小)", ja: "辛いチョッパル (小)", vi: "Chân Giò Sốt Cay (nhỏ)" } },
      { price: 756000,
        name: { ko: "매운 불족발 (中)", en: "Spicy Fire Jokbal (M)", zh: "辣味酱猪蹄 (中)", ja: "辛いチョッパル (中)", vi: "Chân Giò Sốt Cay (vừa)" } },
      { price: 864000,
        name: { ko: "매운 불족발 (大)", en: "Spicy Fire Jokbal (L)", zh: "辣味酱猪蹄 (大)", ja: "辛いチョッパル (大)", vi: "Chân Giò Sốt Cay (lớn)" } },
      { price: 594000,
        name: { ko: "냉채족발 앞다리 (小)", en: "Jokbal Cold Platter, Front Leg (S)", zh: "酱猪蹄冷盘 (小)", ja: "チョッパル冷菜（前足）(小)", vi: "Chân Giò Trộn Nộm (nhỏ)" } },
      { price: 702000,
        name: { ko: "냉채족발 앞다리 (大)", en: "Jokbal Cold Platter, Front Leg (L)", zh: "酱猪蹄冷盘 (大)", ja: "チョッパル冷菜（前足）(大)", vi: "Chân Giò Trộn Nộm (lớn)" } },
      { price: 270000, photo: "img/dish4.jpg",
        name: { ko: "미니족발 아기발 (小)", en: "Mini Jokbal (Baby Feet) (S)", zh: "迷你酱猪蹄 (小)", ja: "ミニチョッパル (小)", vi: "Móng Giò Mini (nhỏ)" } },
      { price: 432000,
        name: { ko: "미니족발 아기발 (大)", en: "Mini Jokbal (Baby Feet) (L)", zh: "迷你酱猪蹄 (大)", ja: "ミニチョッパル (大)", vi: "Móng Giò Mini (lớn)" } },
    ],
  },
];
