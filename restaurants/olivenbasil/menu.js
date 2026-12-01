// Olive & Basil Pizza Olive & Basil Pizza 메뉴 데이터 — 가게 찾기용 (Olive & Basil Pizza, Hà Nội 100000 베트남)
// 원본: 뮤즈(수아) 메뉴판 HTML 의 MENU 를 가마솥 표준 형식으로 변환(tools/muse-to-menu.mjs, 설정 tools/muse-config/olivenbasil.json)
// 가격: 메뉴판 사진끼리 다른 건은 높은 쪽. 단위 VND
window.RESTAURANT = {
  brand: { ko: "Olive & Basil Pizza", en: "Olive & Basil Pizza" },
  phone: "0329 296 566",
  address: "23 ngách 2 Ngõ 612 - Lạc Long Quân, Tây Hồ, Hà Nội 100000 베트남",
  hours: "11:00 – 14:00",
  wifi: null,
};

window.MENU = [
  {
    id: "salads",
    name: { ko: "샐러드", en: "Salads", zh: "沙拉", ja: "サラダ", vi: "Salad" },
    items: [
      { price: 140000,
        name: { ko: "메디테레니언 샐러드", en: "Mediterranean Salad", zh: "地中海沙拉", ja: "メディテレーニアンサラダ", vi: "Salad Địa Trung Hải" } },
      { price: 150000,
        name: { ko: "안티파스토 샐러드", en: "Antipasto Salad", zh: "意式开胃沙拉", ja: "アンティパストサラダ", vi: "Salad Antipasto" } },
    ],
  },
  {
    id: "pizza",
    name: { ko: "피자", en: "Pizza", zh: "披萨", ja: "ピザ", vi: "Pizza" },
    items: [
      { price: 175000,
        name: { ko: "비프 라구 피자", en: "Beef Ragu Pizza", zh: "牛肉肉酱披萨", ja: "ビーフラグーピザ", vi: "Pizza Bò Ragu" } },
    ],
  },
  {
    id: "pasta",
    name: { ko: "파스타", en: "Pasta", zh: "意面", ja: "パスタ", vi: "Mì Ý" },
    items: [
      { price: 150000,
        name: { ko: "크림 버섯 스파게티 (베이컨)", en: "Creamy Mushroom Spaghetti with Bacon", zh: "奶油蘑菇培根意大利面", ja: "ベーコン入りマッシュルームクリームスパゲッティ", vi: "Mì Ý Sốt Kem Nấm Thịt Xông Khói" } },
      { price: 150000, photo: "img/dish5.jpg",
        name: { ko: "비프 라구 스파게티", en: "Beef Ragu Spaghetti", zh: "牛肉肉酱意大利面", ja: "ビーフラグースパゲッティ", vi: "Mì Ý Bò Ragu" } },
    ],
  },
  {
    id: "drinks",
    name: { ko: "음료", en: "Drinks", zh: "饮品", ja: "ドリンク", vi: "Đồ Uống" },
    items: [
      { price: 20000,
        name: { ko: "코카콜라", en: "Coke", zh: "可口可乐", ja: "コカ・コーラ", vi: "Coca-Cola" } },
      { price: 20000,
        name: { ko: "다이어트 콜라", en: "Diet Coke", zh: "健怡可乐", ja: "ダイエットコーラ", vi: "Coca-Cola Không Đường" } },
      { price: 30000,
        name: { ko: "크래프트 칵테일", en: "Craft Cocktail", zh: "特调鸡尾酒", ja: "クラフトカクテル", vi: "Cocktail Thủ Công" } },
      { price: 25000,
        name: { ko: "슈웹스", en: "Schweppes", zh: "怡泉", ja: "シュウェップス", vi: "Schweppes" } },
    ],
  },
];
