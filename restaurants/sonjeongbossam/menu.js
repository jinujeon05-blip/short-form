// 손정보쌈 Sonjeong Bossam 메뉴 데이터 — 가게 찾기용 (손정보쌈 (팔각도), Hà Nội 48956 베트남)
// 원본: 뮤즈(수아) 메뉴판 HTML 의 MENU 를 가마솥 표준 형식으로 변환(tools/muse-to-menu.mjs, 설정 tools/muse-config/sonjeongbossam.json)
// 가격: 메뉴판 사진끼리 다른 건은 높은 쪽. 단위 VND
window.RESTAURANT = {
  brand: { ko: "손정보쌈", en: "Sonjeong Bossam" },
  phone: "0866 600 906",
  address: "Số 123 Khu TT3, Từ Liêm, Hà Nội 48956 베트남",
  hours: "10:30 – 00:00",
  wifi: null,
};

window.MENU = [
  {
    id: "a-la-carte",
    name: { ko: "단품메뉴", en: "À La Carte", zh: "单点菜单", ja: "単品メニュー", vi: "Món Ăn Riêng" },
    items: [
      { price: 750000, photo: "img/dish1.jpg",
        name: { ko: "가브리 보쌈(小) (400g)", en: "Gaburi Bossam (Small) (400g)", zh: "加布里菜包肉(前颈肉)（小）（400克）", ja: "ガブリポッサム（小）（400g）", vi: "Bossam Gaburi (Nhỏ) (400g)" } },
      { price: 850000,
        name: { ko: "가브리 보쌈(中) (500g)", en: "Gaburi Bossam (Medium) (500g)", zh: "加布里菜包肉(前颈肉)（中）（500克）", ja: "ガブリポッサム（中）（500g）", vi: "Bossam Gaburi (Vừa) (500g)" } },
      { price: 300000,
        name: { ko: "가브리 보쌈 고기만 추가 (200g)", en: "Extra Gaburi Bossam Meat (200g)", zh: "加布里菜包肉(前颈肉)肉（200克）", ja: "ガブリポッサム肉追加（200g）", vi: "Thêm Thịt Bossam Gaburi (200g)" } },
      { price: 240000,
        name: { ko: "바다해물 칼국수", en: "Seafood Kalguksu", zh: "海鲜刀削面", ja: "海鮮カルグクス", vi: "Mỳ Kalguksu Hải Sản Biển" } },
    ],
  },
  {
    id: "gaburisal-bossam-set",
    name: { ko: "가브리살 보쌈세트", en: "Gaburisal Bossam Set", zh: "加布里菜包肉(前颈肉)套餐", ja: "ガブリサルポッサムセット", vi: "Set Bossam Gaburisal" },
    note: { ko: "가브리살 보쌈 + 김치속 + 무김치 + 바다해물칼국수 포함", en: "Includes gaburisal bossam, kimchi filling, radish kimchi & seafood kalguksu", zh: "含前颈肉菜包肉、泡菜馅、萝卜泡菜、海鲜刀削面", ja: "ガブリサルポッサム・キムチ・大根キムチ・海鮮カルグクス付き", vi: "Gồm bossam gaburisal, kimchi, kimchi củ cải & mỳ kalguksu hải sản" },
    items: [
      { price: 770000, photo: "img/dish4.jpg",
        name: { ko: "가브리살 보쌈세트(小) (300g)", en: "Gaburisal Bossam Set (Small) (300g)", zh: "加布里菜包肉(前颈肉)套餐（小）（300克）", ja: "ガブリサルポッサムセット（小）（300g）", vi: "Set Bossam Gaburisal (Nhỏ) (300g)" } },
      { price: 920000,
        name: { ko: "가브리살 보쌈세트(中) (400g)", en: "Gaburisal Bossam Set (Medium) (400g)", zh: "加布里菜包肉(前颈肉)套餐（中）（400克）", ja: "ガブリサルポッサムセット（中）（400g）", vi: "Set Bossam Gaburisal (Vừa) (400g)" } },
    ],
  },
  {
    id: "meals",
    name: { ko: "식사류", en: "Meals", zh: "主食", ja: "食事", vi: "Món Ăn Chính" },
    items: [
      { price: 180000,
        name: { ko: "전통순대국", en: "Traditional Sundae Soup", zh: "传统血肠汤", ja: "伝統スンデクク", vi: "Canh Sundae Truyền Thống" } },
      { price: 190000,
        name: { ko: "얼큰순대국", en: "Spicy Sundae Soup", zh: "辣血肠汤", ja: "辛いスンデクク", vi: "Canh Sundae Cay" } },
      { price: 180000,
        name: { ko: "고기만국밥", en: "Meat-Only Gukbap", zh: "纯肉汤饭", ja: "肉だけクッパ", vi: "Cơm Canh Thịt" } },
    ],
  },
  {
    id: "snacks-and-sides",
    name: { ko: "안주류", en: "Snacks & Sides", zh: "下酒菜", ja: "おつまみ", vi: "Món Nhậu" },
    items: [
      { price: 480000,
        name: { ko: "돼지곱창볶음", en: "Stir-Fried Pork Small Intestine", zh: "炒猪小肠", ja: "豚小腸炒め", vi: "Lòng Non Heo Xào" } },
      { price: 480000,
        name: { ko: "돼지막창볶음", en: "Stir-Fried Pork Large Intestine (Makchang)", zh: "炒猪大肠头", ja: "豚マクチャン炒め", vi: "Lòng Già Heo Xào" } },
      { price: 480000,
        name: { ko: "반반석어볶음", en: "Stir-Fried Croaker", zh: "炒石首鱼", ja: "イシモチ炒め", vi: "Cá Đù Xào" } },
      { price: 650000, photo: "img/dish2.jpg",
        name: { ko: "소곱창전골", en: "Beef Intestine Hot Pot", zh: "牛杂火锅", ja: "牛ホルモン鍋", vi: "Lẩu Lòng Bò" } },
      { price: 700000,
        name: { ko: "홍어삼합", en: "Fermented Skate Trio", zh: "发酵鳐鱼三合", ja: "ホンオサムハプ", vi: "Cá Đuối Lên Men Ba Món" } },
      { price: 450000, photo: "img/dish3.jpg",
        name: { ko: "불오징어볶음", en: "Spicy Stir-Fried Squid", zh: "辣炒鱿鱼", ja: "辛イカ炒め", vi: "Mực Xào Cay" } },
      { price: 320000,
        name: { ko: "오징어숙회무침", en: "Blanched Squid Salad", zh: "鱿鱼凉拌", ja: "イカの湯引き和え", vi: "Mực Luộc Trộn" } },
      { price: 490000, photo: "img/dish5.jpg",
        name: { ko: "모듬수육", en: "Assorted Boiled Pork", zh: "什锦白切肉", ja: "盛り合わせスユク", vi: "Thịt Luộc Thập Cẩm" } },
      { price: 200000,
        name: { ko: "두부김치", en: "Tofu & Kimchi", zh: "豆腐泡菜", ja: "豆腐キムチ", vi: "Đậu Phụ Kimchi" } },
      { price: 220000,
        name: { ko: "한국산편육", en: "Korean Pressed Pork Slices", zh: "韩国压肉片", ja: "韓国産ピョンユク", vi: "Thịt Heo Luộc Ép Hàn Quốc" } },
      { price: 280000,
        name: { ko: "해물파전", en: "Seafood Pancake", zh: "海鲜葱饼", ja: "海鮮パジョン", vi: "Bánh Hải Sản Kiểu Hàn (Pajeon)" } },
      { price: 150000,
        name: { ko: "옛날감자전", en: "Old-Style Potato Pancake", zh: "传统土豆饼", ja: "昔ながらのジャガイモチヂミ", vi: "Bánh Khoai Tây Truyền Thống" } },
      { price: 80000,
        name: { ko: "메밀전병", en: "Buckwheat Crepe", zh: "荞麦煎饼", ja: "そば粉のクレープ巻き", vi: "Bánh Kiều Mạch" } },
      { price: 60000,
        name: { ko: "배추전", en: "Cabbage Pancake", zh: "白菜饼", ja: "白菜チヂミ", vi: "Bánh Cải Thảo" } },
    ],
  },
];
