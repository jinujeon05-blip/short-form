// 27분짜식당 (Bún Chả 27 · Bếp Cô Kim) 메뉴 데이터 — 출처: 구글 지도 메뉴판 사진(2026-12-05 수집, 손님이 올린 사진: 2026-05 가격판·2024-04 요거트 판)
// price: 한 가지 가격 / sizes: [["S", 가격], ["L", 가격]] / price: null = 시가
// tag: "must"(Must Try) · "best"(BEST) · "special"(스페셜) / spicy: true = 매운 표시 / photo: "img/<이름>.jpg"(640×480, 4:3)
// guide: 분짜 맛있게 먹는 법(가게 계정이 올린 food_01 을 다시 꾸밈) — 그림은 img/guide-*.png
window.RESTAURANT = {
  brand: { ko: "27분짜식당", en: "Bún Chả 27" },
  phone: "0976335522",
  address: "27 Ngõ 39 Đình Thôn, Mỹ Đình 1, Từ Liêm, Hà Nội",
  mapUrl: "https://www.google.com/maps/place/27%EB%B6%84%EC%A7%9C+%EC%8B%9D%EB%8B%B9/@21.0190818,105.7787058,21z/data=!4m6!3m5!1s0x31345500065ba6ed:0xa420552ca31b8bfa!8m2!3d21.0190818!4d105.7788667!16s%2Fg%2F11gs9nmvn1",
  wifi: null,
  hours: "06:30 – 20:00",
};

window.MENU = [
  {
    id: "main",
    name: { ko: "분짜", en: "Bún Chả", zh: "烤肉米线", ja: "ブンチャー", vi: "Bún chả" },
    items: [
      { name: { ko: "분짜", en: "Bún Chả (Grilled Pork with Rice Noodles)", zh: "烤肉米线", ja: "ブンチャー", vi: "Bún chả" }, price: 50000, tag: "must", photo: "img/buncha.jpg" },
      { name: { ko: "분 추가", en: "Extra Rice Noodles (Bún)", zh: "加米线", ja: "ブン（米麺）追加", vi: "Bún thêm" }, price: 5000, unit: "/đĩa", photo: "img/bun.jpg" },
    ],
    guide: {
      title: { ko: "분짜 맛있게 먹는 법", en: "How to Enjoy Bún Chả", zh: "烤肉米线的美味吃法", ja: "ブンチャーのおいしい食べ方", vi: "Ăn bún chả đúng cách" },
      lead: { ko: "진한 맛의 분짜 한 그릇, 맛이 짱!", en: "A delicious bowl of bún chả!", zh: "一碗味道浓郁的烤肉米线！", ja: "味の濃い一杯のブンチャー！", vi: "Một bát bún chả đậm đà!" },
      steps: [
        { img: "img/guide-garlic.png", text: { ko: "마늘을 조금 넣어 향을 더해요", en: "Add some garlic for extra flavour", zh: "加一点蒜，香味更足", ja: "ニンニクを少し入れて香りをプラス", vi: "Thêm một ít tỏi để tăng thêm hương vị" } },
        { img: "img/guide-lime.png", text: { ko: "깔라만시 즙을 짜 넣어 맛의 균형을 맞춰요", en: "Squeeze a kumquat for taste balance", zh: "挤一点金橘汁，平衡口味", ja: "カラマンシーを搾って味のバランスを", vi: "Vắt 1 quả quất để cân bằng vị" } },
        { img: "img/guide-chili.png", text: { ko: "고추와 쌈채소를 곁들여 드세요", en: "Add fresh chili and greens on the side", zh: "配上鲜辣椒和蔬菜一起吃", ja: "生唐辛子と野菜を添えて召し上がれ", vi: "Thêm một chút ớt tươi và rau" } },
      ],
      tip: { ko: "깐마늘 장아찌도 맛보세요. 실망하지 않으실 거예요!", en: "Try the pickled garlic — you won't be disappointed!", zh: "试试腌蒜吧，绝对不会让您失望！", ja: "ニンニクの漬物もぜひ。きっと満足できます！", vi: "Hãy thử một củ tỏi ngâm, sẽ không làm bạn thất vọng!" },
      tipImg: "img/guide-jar.png",
      leadImg: "img/guide-bowl.png",
    },
  },
  {
    id: "yogurt",
    name: { ko: "요거트", en: "Yogurt", zh: "酸奶", ja: "ヨーグルト", vi: "Sữa chua" },
    items: [
      { name: { ko: "딸기 요거트", en: "Strawberry Yogurt", zh: "草莓酸奶", ja: "いちごヨーグルト", vi: "Sữa chua dâu tây" }, price: 20000, photo: "img/yogurt-strawberry.jpg" },
      { name: { ko: "망고 요거트", en: "Mango Yogurt", zh: "芒果酸奶", ja: "マンゴーヨーグルト", vi: "Sữa chua xoài" }, price: 20000, photo: "img/yogurt-mango.jpg" },
      { name: { ko: "블루베리 요거트", en: "Blueberry Yogurt", zh: "蓝莓酸奶", ja: "ブルーベリーヨーグルト", vi: "Sữa chua việt quất" }, price: 20000, photo: "img/yogurt-blueberry.jpg" },
      { name: { ko: "패션프루트 요거트", en: "Passion Fruit Yogurt", zh: "百香果酸奶", ja: "パッションフルーツヨーグルト", vi: "Sữa chua chanh dây" }, price: 20000, photo: "img/yogurt-passion.jpg" },
    ],
  },
  {
    id: "drink",
    name: { ko: "음료", en: "Drinks", zh: "饮品", ja: "ドリンク", vi: "Đồ uống" },
    items: [
      { name: { ko: "코카콜라", en: "Coca-Cola", zh: "可口可乐", ja: "コカ・コーラ", vi: "Coca-Cola" }, price: 15000 },
      { name: { ko: "코카콜라 플러스", en: "Coca-Cola Plus", zh: "可口可乐 Plus", ja: "コカ・コーラ プラス", vi: "Coca-Cola Plus" }, price: 20000 },
      { name: { ko: "스프라이트", en: "Sprite", zh: "雪碧", ja: "スプライト", vi: "Sprite" }, price: 15000 },
      { name: { ko: "환타", en: "Fanta", zh: "芬达", ja: "ファンタ", vi: "Fanta" }, price: 15000 },
      { name: { ko: "생수", en: "Mineral Water", zh: "矿泉水", ja: "ミネラルウォーター", vi: "Nước khoáng Dasani" }, price: 5000 },
    ],
  },
];
