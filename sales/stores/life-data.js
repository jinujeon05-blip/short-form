// 생활 정보(식당 말고 생활에 필요한 업소) — 업소 목록은 이 파일만 고치면 됩니다. 설명: docs/life-info.md
// 화면: life.html(목록) · life-place.html?id=<업소id>(상세). 지역 이름은 data.js 의 REGIONS 를 같이 씁니다.

// 켜고 끄기 스위치. false = 숨김(가게 찾기 화면에 버튼 없음 · 검색엔진에 안 잡힘 · 사이트맵에 없음, 주소를 아는 사람만 봄)
window.LIFE_ON = false;

// 업종. icon 은 사진 없는 업소의 그림, color 는 [글자색, 바탕색]
window.LIFE_CATS = {
  money:   { icon: "💱", color: ["#2b6fe0", "#e8f1fd"], ko: "환전", vi: "Đổi tiền", en: "Money exchange", zh: "换钱", ja: "両替" },
  massage: { icon: "💆", color: ["#b0326a", "#fde7f0"], ko: "마사지·스파", vi: "Massage · Spa", en: "Massage · Spa", zh: "按摩·水疗", ja: "マッサージ・スパ" },
  clinic:  { icon: "🏥", color: ["#c23a24", "#fdecea"], ko: "병원·약국", vi: "Phòng khám · Nhà thuốc", en: "Clinic · Pharmacy", zh: "医院·药店", ja: "病院・薬局" },
  sim:     { icon: "📱", color: ["#6b3fb5", "#f1ebfb"], ko: "유심·통신", vi: "SIM · Viễn thông", en: "SIM · Mobile", zh: "电话卡·通信", ja: "SIM・通信" },
  laundry: { icon: "👕", color: ["#18707f", "#e3f4f7"], ko: "세탁", vi: "Giặt là", en: "Laundry", zh: "洗衣", ja: "クリーニング" },
  mart:    { icon: "🛒", color: ["#9a6a00", "#fff3d6"], ko: "한인마트", vi: "Siêu thị Hàn Quốc", en: "Korean mart", zh: "韩国超市", ja: "韓国スーパー" },
};

// 업소 한 곳 = 한 덩어리. sample:true 는 가짜 예시(실제 업소를 넣으면 지운다).
// paid:true = 유료(추천) — 목록 맨 앞 · 사진·가격표·카톡·손님 혜택이 보임. false = 무료 — 기본 정보만.
// 글은 { ko, vi, en, zh, ja } 중 있는 것만 써도 됩니다(없으면 en → ko 순서로 보임).
// hours: [시작, 끝] 24시간이면 ["00:00","24:00"]. lastOrder 는 없어도 됨.
// photos: 업체가 직접 준 사진만(img/life/<id>-1.jpg …). 구글 지도 사진은 쓰지 않는다.
window.LIFE_PLACES = [
  {
    id: "sample-spa", sample: true, paid: true, region: "hanoi", cat: "massage", korean: true,
    name: "○○ 스파 (예시)", sub: "○○ Spa & Massage",
    intro: { ko: "한국인 손님이 많은 동네 스파예요. 발 마사지와 전신 마사지가 인기이고, 커플룸과 샤워실이 있어요.",
             en: "A neighborhood spa popular with Korean guests. Foot and body massages are favorites; couple rooms and showers available.",
             vi: "Spa quen thuộc của khách Hàn. Massage chân và toàn thân được yêu thích, có phòng đôi và phòng tắm." },
    hours: ["10:00", "23:00"], lastOrder: "22:00",
    address: "Trung Hòa, Cầu Giấy, Hà Nội (예시 주소)", area: { ko: "쭝화", vi: "Trung Hòa", en: "Trung Hoa" },
    phone: "", kakao: "", zalo: "", maps: "",
    pay: { ko: "현금 · 카드 · 계좌이체", en: "Cash · Card · Bank transfer", vi: "Tiền mặt · Thẻ · Chuyển khoản" },
    parking: { ko: "오토바이 주차 무료", en: "Free motorbike parking", vi: "Gửi xe máy miễn phí" },
    prices: [
      { name: { ko: "발 마사지", en: "Foot massage", vi: "Massage chân" }, note: "60′", price: 250000, pick: true },
      { name: { ko: "전신 아로마 마사지", en: "Aroma body massage", vi: "Massage toàn thân tinh dầu" }, note: "90′", price: 450000 },
      { name: { ko: "핫스톤 마사지", en: "Hot stone massage", vi: "Massage đá nóng" }, note: "90′", price: 520000 },
      { name: { ko: "커플 패키지 (2인)", en: "Couple package (2 people)", vi: "Gói đôi (2 người)" }, note: "120′", price: 1100000, pick: true },
    ],
    photos: [],
    perk: { ko: "이 화면을 보여 주면 발 마사지 10% 할인 (예시)", en: "Show this screen for 10% off foot massage (sample)", vi: "Đưa màn hình này để giảm 10% massage chân (mẫu)" },
    checked: "2026-12-05",
  },
  {
    id: "sample-money", sample: true, paid: false, region: "hanoi", cat: "money", korean: true,
    name: "△△ 환전 (예시)", sub: "△△ Exchange",
    intro: { ko: "원화·달러를 동으로 바꿔 주는 곳이에요. 오늘 환율은 매장에 물어보세요.", en: "Exchanges KRW and USD to VND. Ask in store for today's rate.", vi: "Đổi Won, USD sang VND. Hỏi tỷ giá hôm nay tại quầy." },
    hours: ["08:00", "20:00"], address: "Mỹ Đình, Hà Nội (예시 주소)", area: { ko: "미딩", vi: "Mỹ Đình", en: "My Dinh" },
    phone: "", maps: "", checked: "2026-12-05",
  },
  {
    id: "sample-clinic", sample: true, paid: false, region: "hanoi", cat: "clinic", korean: true,
    name: "□□ 국제 클리닉 (예시)", sub: "□□ International Clinic",
    intro: { ko: "내과·소아과 진료, 여행자 보험 서류를 떼 줘요.", en: "General and pediatric care; travel-insurance paperwork.", vi: "Nội khoa, nhi khoa; giấy tờ bảo hiểm du lịch." },
    hours: ["00:00", "24:00"], address: "Tây Hồ, Hà Nội (예시 주소)", area: { ko: "떠이호", vi: "Tây Hồ", en: "Tay Ho" },
    phone: "", maps: "", checked: "2026-12-05",
  },
  {
    id: "sample-sim", sample: true, paid: false, region: "hanoi", cat: "sim",
    name: "◇◇ 모바일 (예시)", sub: "◇◇ Mobile",
    intro: { ko: "여행자 유심과 eSIM 개통. 여권을 가져가세요.", en: "Tourist SIM and eSIM. Bring your passport.", vi: "SIM du lịch, eSIM. Mang theo hộ chiếu." },
    hours: ["09:00", "21:00"], address: "Hoàn Kiếm, Hà Nội (예시 주소)", area: { ko: "호안끼엠", vi: "Hoàn Kiếm", en: "Hoan Kiem" },
    phone: "", maps: "", checked: "2026-12-05",
  },
  {
    id: "sample-laundry", sample: true, paid: false, region: "hanoi", cat: "laundry",
    name: "☆☆ 세탁소 (예시)", sub: "☆☆ Laundry",
    intro: { ko: "kg 단위 세탁, 당일 수거·배달.", en: "Laundry by the kg, same-day pickup and delivery.", vi: "Giặt theo kg, nhận và giao trong ngày." },
    hours: ["07:00", "19:00"], address: "Trung Hòa, Hà Nội (예시 주소)", area: { ko: "쭝화", vi: "Trung Hòa", en: "Trung Hoa" },
    phone: "", maps: "", checked: "2026-12-05",
  },
  {
    id: "sample-mart", sample: true, paid: false, region: "bacninh", cat: "mart", korean: true,
    name: "◎◎ 마트 (예시)", sub: "◎◎ Mart",
    intro: { ko: "한국 식품·생활용품, 배달 가능.", en: "Korean groceries and household goods, delivery available.", vi: "Thực phẩm, đồ dùng Hàn Quốc, có giao hàng." },
    hours: ["08:00", "22:00"], address: "Bắc Ninh (예시 주소)", area: { ko: "박닌 시내", vi: "TP Bắc Ninh", en: "Bac Ninh city" },
    phone: "", maps: "", checked: "2026-12-05",
  },
];
