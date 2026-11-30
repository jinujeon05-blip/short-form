// 내고향 박닌점 Nae Gohyang Bac Ninh 메뉴 데이터 — 가게 찾기용 (내고향 (박닌점) NHÀ HÀNG NAE GOHYANG (BẮC NINH), Bắc Ninh)
// 원본: 뮤즈(수아) 메뉴판 HTML 의 MENU 를 가마솥 표준 형식으로 변환(tools/muse-to-menu.mjs, 설정 tools/muse-config/naegohyangbn.json)
// 가격: 메뉴판 사진끼리 다른 건은 높은 쪽. 단위 VND
window.RESTAURANT = {
  brand: { ko: "내고향 박닌점", en: "Nae Gohyang Bac Ninh" },
  phone: "0917 523 177",
  address: "349 Nguyễn Cao, Võ Cường, Bắc Ninh",
  hours: "08:00 – 14:00",
  wifi: null,
};

window.MENU = [
  {
    id: "stone-pot-sundae",
    name: { ko: "내고향 돌솥 순대국", en: "Stone Pot Sundae Soup", zh: "石锅血肠汤", ja: "石鍋スンデクッパ", vi: "Canh Lòng Dồi Nồi Đá" },
    items: [
      { price: 205200, photo: "img/dish1.jpg",
        name: { ko: "돌솥 순대국", en: "Stone Pot Sundae Soup", zh: "石锅血肠汤饭", ja: "石鍋スンデクッパ", vi: "Cơm thố canh dồi (lòng) nồi đá" } },
      { price: 183000, photo: "img/dish2.jpg",
        name: { ko: "공기밥 순대국", en: "Sundae Soup with Steamed Rice", zh: "血肠汤配白饭", ja: "スンデクッパ（ご飯付き）", vi: "Canh dồi kèm cơm trắng" } },
      { price: 216000, photo: "img/dish3.jpg",
        name: { ko: "순대", en: "Sundae (Korean Blood Sausage)", zh: "韩国猪血肠", ja: "スンデ", vi: "Lòng dồi Hàn Quốc" } },
      { price: 324000, photo: "img/dish4.jpg",
        name: { ko: "편육", en: "Pyeonyuk (Pressed Pork)", zh: "韩式白切猪肉(压制)", ja: "ピョニュク", vi: "Thịt lợn luộc ép (Pyeonyuk)" } },
      { price: 270000,
        name: { ko: "순대+편육", en: "Sundae and Pyeonyuk Combo", zh: "猪血肠 + 韩式白切猪肉", ja: "スンデ＋ピョニュク", vi: "Combo dồi + thịt lợn luộc ép" } },
      { price: 432000, photo: "img/dish5.jpg",
        name: { ko: "곱창 순대 볶음", en: "Stir-Fried Gopchang and Sundae (Spicy)", zh: "辣炒猪肠血肠", ja: "コプチャンスンデポックム", vi: "Lòng + dồi xào cay" } },
      { price: 540000,
        name: { ko: "술국", en: "Sul-guk (Special Pork Soup)", zh: "下酒汤", ja: "スルグク", vi: "Canh nhậu (Sul-guk)" } },
      { price: 540000, photo: "img/dish6.jpg",
        name: { ko: "모듬 수육", en: "Assorted Steamed Pork", zh: "什锦水煮猪肉", ja: "モドゥムスユク", vi: "Thịt lợn luộc thập cẩm" } },
    ],
  },
  {
    id: "drinks-and-alcohol",
    name: { ko: "주류 및 음료", en: "Drinks and Alcohol", zh: "酒水饮料", ja: "お酒・ドリンク", vi: "Đồ Uống và Rượu" },
    items: [
      { price: 132000,
        name: { ko: "소주", en: "Soju", zh: "烧酒", ja: "ソジュ", vi: "Rượu soju" } },
      { price: 54000,
        name: { ko: "맥주", en: "Beer", zh: "啤酒", ja: "ビール", vi: "Bia" } },
      { price: 154000,
        name: { ko: "막걸리", en: "Makgeolli", zh: "韩国米酒", ja: "マッコリ", vi: "Rượu gạo Hàn Quốc" } },
      { price: 110000,
        name: { ko: "보드카", en: "Vodka", zh: "伏特加酒", ja: "ウォッカ", vi: "Vodka" } },
      { price: 21600,
        name: { ko: "음료수", en: "Soft Drink", zh: "汽水", ja: "ソフトドリンク", vi: "Nước ngọt" } },
    ],
  },
  {
    id: "takeaway",
    name: { ko: "포장", en: "Takeaway", zh: "外带", ja: "お持ち帰り", vi: "Món Mang Về" },
    items: [
      { price: 162000,
        name: { ko: "김치", en: "Kimchi", zh: "泡菜", ja: "キムチ", vi: "Kim chi" } },
    ],
  },
];
