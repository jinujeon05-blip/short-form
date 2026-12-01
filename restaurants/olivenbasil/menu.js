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
      { price: 140000, photo: "img/dish6.jpg",
        name: { ko: "메디테레니언 샐러드", en: "Mediterranean Salad", zh: "地中海沙拉", ja: "メディテレーニアンサラダ", vi: "Salad Địa Trung Hải" } },
      { price: 150000, photo: "img/dish5.jpg",
        name: { ko: "안티파스토 샐러드", en: "Antipasto Salad", zh: "意式开胃沙拉", ja: "アンティパストサラダ", vi: "Salad Antipasto" } },
    ],
  },
  {
    id: "pizza",
    name: { ko: "피자", en: "Pizza", zh: "披萨", ja: "ピザ", vi: "Pizza" },
    items: [
      { price: 175000,
        name: { ko: "비프 라구 피자", en: "Beef Ragu Pizza", zh: "牛肉肉酱披萨", ja: "ビーフラグーピザ", vi: "Pizza Bò Ragu" } },
      { price: null, photo: "img/dish2.jpg",
        name: { ko: "마르게리타 피자", en: "Margherita Pizza", zh: "玛格丽特披萨", ja: "マルゲリータピザ", vi: "Pizza Margherita" } },
      { price: null,
        name: { ko: "디아볼라 피자", en: "Diavola Pizza", zh: "辣香肠披萨", ja: "ディアボラピザ", vi: "Pizza Diavola" } },
      { price: null,
        name: { ko: "버섯·트러플 피자 (펑기·타르투포)", en: "Funghi & Tartufo Pizza", zh: "蘑菇松露披萨", ja: "フンギ＆タルトゥーフォピザ", vi: "Pizza Nấm & Truffle" } },
      { price: null, photo: "img/dish1.jpg",
        name: { ko: "프로슈토 루콜라·스트라차텔라 피자", en: "Prosciutto Arugula & Stracciatella Pizza", zh: "帕尔马火腿芝麻菜斯特拉恰泰拉披萨", ja: "プロシュートルッコラ＆ストラッチャテッラピザ", vi: "Pizza Prosciutto, Rocket & Stracciatella" } },
      { price: null, photo: "img/dish3.jpg",
        name: { ko: "새우·베이비 브로콜리 피자", en: "Prawn & Baby Broccoli Pizza", zh: "虾仁西兰花披萨", ja: "エビ＆ベビーブロッコリーピザ", vi: "Pizza Tôm & Bông Cải Baby" } },
      { price: null,
        name: { ko: "콰트로 포르마지 피자 (4치즈)", en: "Quattro Formaggi Pizza", zh: "四种奶酪披萨", ja: "クアトロフォルマッジピザ", vi: "Pizza Quattro Formaggi" } },
      { price: null,
        name: { ko: "카프리치오사 피자", en: "Capricciosa Pizza", zh: "卡普里乔萨披萨", ja: "カプリチョーザピザ", vi: "Pizza Capricciosa" } },
      { price: null, photo: "img/dish4.jpg",
        name: { ko: "살시차·시금치 피자", en: "Salsiccia e Spinaci Pizza", zh: "意大利香肠菠菜披萨", ja: "サルシッチャ・エ・スピナーチピザ", vi: "Pizza Xúc Xích & Rau Chân Vịt" } },
    ],
  },
  {
    id: "pasta",
    name: { ko: "파스타", en: "Pasta", zh: "意面", ja: "パスタ", vi: "Mì Ý" },
    items: [
      { price: 150000,
        name: { ko: "크림 버섯 스파게티 (베이컨)", en: "Creamy Mushroom Spaghetti with Bacon", zh: "奶油蘑菇培根意大利面", ja: "ベーコン入りマッシュルームクリームスパゲッティ", vi: "Mì Ý Sốt Kem Nấm Thịt Xông Khói" } },
      { price: 150000,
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
      { price: null,
        name: { ko: "진저 에일", en: "Ginger Ale", zh: "姜汁汽水", ja: "ジンジャーエール", vi: "Ginger Ale" } },
    ],
  },
];
