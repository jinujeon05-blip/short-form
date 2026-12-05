// 생활 정보 목록·상세 화면이 같이 쓰는 글(5개 언어)·도우미. 업소 데이터는 life-data.js
(function () {
  const LANGS = [["ko", "한국어"], ["vi", "Tiếng Việt"], ["en", "English"], ["zh", "中文"], ["ja", "日本語"]];
  const SUPPORTED = LANGS.map(([c]) => c);
  const T = {
    title:     { ko: "생활 정보", vi: "Thông tin đời sống", en: "Local services", zh: "生活信息", ja: "生活情報" },
    sub:       { ko: "여행·생활에 필요한 곳을 한곳에서. 한국어 되는 곳은 표시해 두었어요.", vi: "Những nơi cần thiết cho du lịch và cuộc sống. Có đánh dấu nơi nói tiếng Hàn.", en: "Everyday places for travel and life, all in one spot. Korean-speaking places are marked.", zh: "旅行和生活需要的地方都在这里。会说韩语的地方已标出。", ja: "旅行や生活に必要な場所をひとまとめに。韓国語OKの店には印があります。" },
    food:      { ko: "식당", vi: "Quán ăn", en: "Restaurants", zh: "餐厅", ja: "飲食店" },
    search:    { ko: "환전, 마사지, 약국… 검색", vi: "Tìm đổi tiền, massage, nhà thuốc…", en: "Search exchange, massage, pharmacy…", zh: "搜索 换钱、按摩、药店…", ja: "両替・マッサージ・薬局…を検索" },
    all:       { ko: "전체", vi: "Tất cả", en: "All", zh: "全部", ja: "すべて" },
    allArea:   { ko: "모든 지역", vi: "Mọi khu vực", en: "All areas", zh: "全部地区", ja: "全地域" },
    count:     { ko: "{n}곳", vi: "{n} nơi", en: "{n} places", zh: "{n}家", ja: "{n}件" },
    none:      { ko: "찾는 곳이 없어요.", vi: "Không tìm thấy.", en: "Nothing found.", zh: "没有找到。", ja: "見つかりません。" },
    ad:        { ko: "추천 · 광고", vi: "Đề xuất · QC", en: "Featured · Ad", zh: "推荐 · 广告", ja: "おすすめ・広告" },
    featured:  { ko: "추천 업체", vi: "Đề xuất", en: "Featured", zh: "推荐商家", ja: "おすすめ" },
    korean:    { ko: "한국어 가능", vi: "Nói tiếng Hàn", en: "Korean OK", zh: "可说韩语", ja: "韓国語OK" },
    map:       { ko: "지도", vi: "Bản đồ", en: "Map", zh: "地图", ja: "地図" },
    call:      { ko: "전화", vi: "Gọi", en: "Call", zh: "电话", ja: "電話" },
    kakao:     { ko: "카톡", vi: "KakaoTalk", en: "KakaoTalk", zh: "KakaoTalk", ja: "カカオトーク" },
    more:      { ko: "자세히", vi: "Chi tiết", en: "Details", zh: "详情", ja: "詳しく" },
    route:     { ko: "길찾기", vi: "Chỉ đường", en: "Directions", zh: "导航", ja: "ルート" },
    openNow:   { ko: "지금 영업 중", vi: "Đang mở cửa", en: "Open now", zh: "营业中", ja: "営業中" },
    closed:    { ko: "영업 전·후", vi: "Đã đóng cửa", en: "Closed now", zh: "未营业", ja: "営業時間外" },
    until:     { ko: "{t}까지", vi: "đến {t}", en: "until {t}", zh: "至{t}", ja: "{t}まで" },
    h24:       { ko: "24시간", vi: "24 giờ", en: "24 hours", zh: "24小时", ja: "24時間" },
    prices:    { ko: "가격표", vi: "Bảng giá", en: "Prices", zh: "价格表", ja: "料金表" },
    priceNote: { ko: "업체가 알려 준 가격 · 바뀔 수 있음", vi: "Giá do cửa hàng cung cấp · có thể thay đổi", en: "Prices from the business · may change", zh: "商家提供的价格 · 可能变动", ja: "店舗提供の料金・変更の可能性あり" },
    pick:      { ko: "추천", vi: "Gợi ý", en: "Pick", zh: "推荐", ja: "おすすめ" },
    photos:    { ko: "사진", vi: "Ảnh", en: "Photos", zh: "照片", ja: "写真" },
    byShop:    { ko: "업체 제공", vi: "Cửa hàng cung cấp", en: "From the business", zh: "商家提供", ja: "店舗提供" },
    noPhoto:   { ko: "사진 없음", vi: "Chưa có ảnh", en: "No photo yet", zh: "暂无照片", ja: "写真なし" },
    info:      { ko: "영업 정보", vi: "Thông tin", en: "Details", zh: "营业信息", ja: "営業情報" },
    daily:     { ko: "매일", vi: "Hằng ngày", en: "Daily", zh: "每天", ja: "毎日" },
    last:      { ko: "마지막 접수", vi: "Nhận khách cuối", en: "Last entry", zh: "最后接待", ja: "最終受付" },
    perk:      { ko: "QR 메뉴판 손님 혜택", vi: "Ưu đãi cho khách QR Menu", en: "QR Menu guest perk", zh: "QR菜单顾客优惠", ja: "QRメニューのお客様特典" },
    near:      { ko: "같은 지역 다른 생활 정보", vi: "Nơi khác cùng khu vực", en: "More in this area", zh: "同地区其他信息", ja: "同じ地域のほかの情報" },
    foodNear:  { ko: "이 지역 식당", vi: "Quán ăn khu này", en: "Restaurants here", zh: "本地区餐厅", ja: "この地域の飲食店" },
    checked:   { ko: "정보 확인일 {d} · 가격·영업시간은 바뀔 수 있으니 방문 전에 확인해 주세요.", vi: "Cập nhật {d} · Giá và giờ mở cửa có thể thay đổi, vui lòng kiểm tra trước.", en: "Checked {d} · Prices and hours may change; please confirm before visiting.", zh: "信息确认日 {d} · 价格和营业时间可能变动，请提前确认。", ja: "確認日 {d}・料金や営業時間は変わることがあります。来店前にご確認ください。" },
    photoRule: { ko: "사진은 업체가 직접 준 사진만 씁니다.", vi: "Chỉ dùng ảnh do cửa hàng cung cấp.", en: "We only use photos provided by the business.", zh: "只使用商家提供的照片。", ja: "写真は店舗から提供されたものだけを使います。" },
    wrong:     { ko: "정보가 틀렸나요? 알려 주기", vi: "Thông tin sai? Báo cho chúng tôi", en: "Wrong info? Tell us", zh: "信息有误？告诉我们", ja: "情報の誤りを報告" },
    owner:     { ko: "이 업체 사장님이세요?", vi: "Bạn là chủ cửa hàng?", en: "Own this business?", zh: "您是店主吗？", ja: "この店のオーナーですか？" },
    join:      { ko: "우리 업체도 올리고 싶다면?", vi: "Muốn đăng cửa hàng của bạn?", en: "Want your business listed?", zh: "想登录您的店铺？", ja: "お店を掲載しませんか？" },
    joinSub:   { ko: "기본 등록 무료 · 맨 앞 '추천' 자리는 유료", vi: "Đăng cơ bản miễn phí · vị trí 'Đề xuất' trả phí", en: "Basic listing is free · 'Featured' spot is paid", zh: "基本登录免费 · '推荐'位置收费", ja: "基本掲載は無料・「おすすめ」枠は有料" },
    joinBtn:   { ko: "등록 문의", vi: "Liên hệ", en: "Contact", zh: "咨询", ja: "お問い合わせ" },
    back:      { ko: "생활 정보", vi: "Thông tin đời sống", en: "Local services", zh: "生活信息", ja: "生活情報" },
    sample:    { ko: "예시 데이터입니다 (실제 업소 아님)", vi: "Dữ liệu mẫu (không phải cửa hàng thật)", en: "Sample data (not a real business)", zh: "示例数据（非真实商家）", ja: "サンプルデータ（実在の店ではありません）" },
    hidden:    { ko: "아직 공개 전 화면입니다 (스위치 꺼짐)", vi: "Chưa công khai", en: "Not public yet", zh: "尚未公开", ja: "まだ非公開です" },
    notFound:  { ko: "업소를 찾을 수 없어요.", vi: "Không tìm thấy cửa hàng.", en: "Place not found.", zh: "找不到该商家。", ja: "見つかりません。" },
  };
  const params = new URLSearchParams(location.search);
  const store = (fn) => { try { return fn(localStorage); } catch { return null; } };
  function detectLang() {
    const q = params.get("lang");
    if (SUPPORTED.includes(q)) return q;
    const saved = store((s) => s.getItem("sales-lang")); // 가게 찾기 화면과 같은 언어 저장 칸
    if (SUPPORTED.includes(saved)) return saved;
    for (const l of navigator.languages || [navigator.language]) {
      const c = (l || "").toLowerCase().split("-")[0];
      if (SUPPORTED.includes(c)) return c;
    }
    return "ko";
  }
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const L = (o, lang) => (o == null ? "" : typeof o === "string" ? o : o[lang] || o.en || o.ko || "");

  // 베트남 시간(UTC+7) 기준으로 지금 영업 중인지
  function openState(p) {
    if (!p.hours) return null;
    const [a, b] = p.hours;
    if (a === "00:00" && b === "24:00") return { open: true, h24: true };
    const now = new Date(Date.now() + 7 * 3600e3);
    const m = now.getUTCHours() * 60 + now.getUTCMinutes();
    const toM = (t) => { const [h, mm] = t.split(":").map(Number); return h * 60 + mm; };
    const s = toM(a), e = toM(b);
    const open = s <= e ? m >= s && m < e : m >= s || m < e; // 자정 넘어가는 가게
    return { open, close: b };
  }
  const mapsUrl = (p) => p.maps || "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent((p.sub || p.name) + " " + (p.address || "").replace(/\(예시 주소\)/, ""));
  const fmtVnd = (n) => n == null ? "" : n.toLocaleString("en-US") + "₫";

  window.LIFE = { LANGS, SUPPORTED, T, params, store, detectLang, esc, L, openState, mapsUrl, fmtVnd,
    t(key, lang, vars) { let s = L(T[key], lang); for (const k in vars || {}) s = s.replace("{" + k + "}", vars[k]); return s; },
    // 스위치가 꺼져 있으면 검색엔진에 안 잡히게
    guard() { if (!window.LIFE_ON) { const m = document.createElement("meta"); m.name = "robots"; m.content = "noindex, nofollow"; document.head.appendChild(m); } },
  };
})();
