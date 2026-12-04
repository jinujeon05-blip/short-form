// 반주식당 Banjiu Restaurant 메뉴 데이터 — 가게 찾기용 (Nhà hàng BanJiu 伴酒餐厅 반주식당, Bắc Ninh)
// 원본: 뮤즈(수아) 메뉴판 HTML 의 MENU 를 가마솥 표준 형식으로 변환(tools/muse-to-menu.mjs, 설정 tools/muse-config/banjiu.json)
// 가격: 메뉴판 사진끼리 다른 건은 높은 쪽. 단위 VND
window.RESTAURANT = {
  brand: { ko: "반주식당", en: "Banjiu Restaurant" },
  phone: "0961 689 706",
  address: "46 P Bùi Thị Xuân, Võ Cường, Bắc Ninh",
  hours: "11:00 – 13:30",
  wifi: null,
};

window.MENU = [
  {
    id: "noodles-soup-rice",
    name: { ko: "면·국밥·찌개", en: "Noodles, Soup Rice & Stews", zh: "面·汤饭·汤", ja: "麺・スープご飯・チゲ", vi: "Mì, Cơm Canh & Canh" },
    items: [
      { price: 160000, photo: "img/dish1.jpg",
        name: { ko: "연변냉면 (대)", en: "Yanbian Cold Noodles (Large)", zh: "延边冷面 (大)", ja: "延辺冷麺 (大)", vi: "Mì Lạnh Yanbian (Lớn)" } },
      { price: 140000, photo: "img/dish2.jpg",
        name: { ko: "연변냉면 (소)", en: "Yanbian Cold Noodles (Small)", zh: "延边冷面 (小)", ja: "延辺冷麺 (小)", vi: "Mì Lạnh Yanbian (Nhỏ)" } },
      { price: 160000, photo: "img/dish4.jpg",
        name: { ko: "옥수수온면", en: "Corn & Beef Warm Noodles", zh: "玉米牛肉温面", ja: "コーン牛肉温麺", vi: "Mỳ Ngô Thịt Bò" } },
      { price: 150000,
        name: { ko: "매콤비빔면", en: "Spicy Mixed Noodles", zh: "辣拌面", ja: "ピリ辛ビビン麺", vi: "Mì Trộn Cay" } },
      { price: 80000,
        name: { ko: "라면", en: "Ramen", zh: "韩国辣面", ja: "ラーメン", vi: "Mì Tôm Hàn Quốc" } },
      { price: 120000,
        name: { ko: "소고기국밥", en: "Beef Soup Rice", zh: "牛肉汤饭", ja: "牛肉クッパ", vi: "Cơm Canh Thịt Bò" } },
      { price: 120000,
        name: { ko: "된장찌개", en: "Soybean Paste Stew Rice", zh: "大酱汤饭", ja: "テンジャンチゲご飯", vi: "Cơm Canh Tương Đậu" } },
      { price: 120000,
        name: { ko: "김치찌개", en: "Kimchi Stew Rice", zh: "泡菜汤饭", ja: "キムチチゲご飯", vi: "Cơm Canh Kim Chi" } },
    ],
  },
  {
    id: "fried-rice-and",
    name: { ko: "덮밥·볶음밥", en: "Fried Rice & Rice Bowls", zh: "炒饭·盖饭", ja: "チャーハン・丼", vi: "Cơm Rang & Cơm Topping" },
    items: [
      { price: 130000,
        name: { ko: "해물볶음밥", en: "Seafood Fried Rice", zh: "海鲜炒饭", ja: "海鮮チャーハン", vi: "Cơm Rang Hải Sản" } },
      { price: 100000,
        name: { ko: "황금계란볶음밥", en: "Golden Egg Fried Rice", zh: "黄金鸡蛋炒饭", ja: "黄金卵チャーハン", vi: "Cơm Rang Trứng Vàng" } },
      { price: 160000,
        name: { ko: "소불고기덮밥", en: "Bulgogi Beef Rice Bowl", zh: "韩式烤牛肉盖饭", ja: "牛プルコギ丼", vi: "Cơm Bò Bulgogi" } },
      { price: 150000,
        name: { ko: "제육덮밥", en: "Spicy Pork Rice Bowl", zh: "辣炒五花肉盖饭", ja: "豚の辛味炒め丼", vi: "Cơm Thịt Lợn Xào Cay" } },
      { price: 160000, photo: "img/dish3.jpg",
        name: { ko: "오징어덮밥", en: "Spicy Squid Rice Bowl", zh: "鱿鱼盖饭", ja: "イカ丼", vi: "Cơm Mực Xào Cay" } },
      { price: 140000,
        name: { ko: "마파두부덮밥", en: "Mapo Tofu Rice Bowl", zh: "麻婆豆腐盖饭", ja: "麻婆豆腐丼", vi: "Cơm Đậu Phụ Mapo" } },
    ],
  },
];
