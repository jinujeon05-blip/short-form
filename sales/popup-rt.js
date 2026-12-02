// 손님 메뉴판: QR메뉴 운영자 팝업 (2026-12-02 캡틴 가-1·나-1, 디자인 8종 2026-12-02)
// api/override 가 켜진 가게에만 window.QM_POPUP = { shop, base, design } 를 넣고 이 파일을 불러온다.
// 한 번 닫으면(버튼을 눌러도) 그 폰에서 그 가게는 오늘 하루 안 뜬다. 숫자는 /api/hit 에 e=show·stores·talk·close 로 남긴다.
// 상담 연락처는 sales/content.js 의 CONTACT(zalo)와 같게 둔다 — 그쪽 번호가 바뀌면 여기 ZALO 도 고친다.
// 디자인: 글·버튼 구조는 같고 CSS 만 다르다(.d-<id>). 새 디자인은 DESIGNS 에 한 줄 + CSS 한 덩이 + sales/api/_popup.js 의 DESIGN_IDS 에 추가.
// 관리 화면 미리보기는 window.QM_POPUP = { preview: true } 로 이 파일을 불러와 window.QMPopupKit 을 받아 쓴다.
// 주의: 나타나는 효과(opacity 전환·keyframes 시작값 0)는 쓰지 않는다 — 일부 창에서 멈춰 반투명으로 남았다(2026-12-02 실서버).
(function () {
  var C = window.QM_POPUP;
  if (!C || C._done) return;
  C._done = 1;
  var ZALO = { def: '0917302200', vi: '0937250787' };
  var T = {
    ko: { kick: 'QR메뉴 안내', title: '손님 편의를 위해 만든 메뉴판이에요', body: 'QR메뉴가 공개된 정보로 만든 안내용 메뉴판이라 실제 가격·메뉴와 다를 수 있어요. 주문 전에 직원에게 확인해 주세요.', stores: '주변 가게 메뉴판 더 보기', talk: '사장님이세요? 내 가게 QR메뉴 상담', close: '닫기 (오늘 하루 안 보기)' },
    vi: { kick: 'Thông báo từ QR Menu', title: 'Thực đơn làm để khách tiện xem', body: 'Đây là thực đơn tham khảo do QR Menu làm từ thông tin công khai, giá và món có thể khác thực tế. Vui lòng hỏi lại nhân viên trước khi gọi món.', stores: 'Xem thực đơn các quán khác', talk: 'Bạn là chủ quán? Tư vấn QR Menu', close: 'Đóng (ẩn trong hôm nay)' },
    en: { kick: 'From QR Menu', title: 'A menu made for your convenience', body: 'QR Menu made this reference menu from public information, so prices and dishes may differ. Please check with the staff before ordering.', stores: 'See more restaurant menus', talk: 'Own this restaurant? Talk to QR Menu', close: 'Close (hide for today)' },
    zh: { kick: 'QR Menu 提示', title: '为方便顾客而制作的菜单', body: '本菜单由 QR Menu 根据公开信息制作，仅供参考，价格和菜品可能与实际不同。点餐前请向店员确认。', stores: '查看更多餐厅菜单', talk: '您是店主？咨询 QR 菜单制作', close: '关闭（今天不再显示）' },
    ja: { kick: 'QR Menuからのお知らせ', title: 'お客様の便利のために作ったメニューです', body: 'QR Menuが公開情報をもとに作った参考用メニューのため、実際の価格・内容と異なる場合があります。ご注文前にスタッフにご確認ください。', stores: 'ほかのお店のメニューを見る', talk: 'オーナーの方へ：QRメニューのご相談', close: '閉じる（今日は表示しない）' },
  };
  // 운영자가 고르는 디자인 목록(관리 화면 미리보기에도 쓴다). id 는 sales/api/_popup.js 의 DESIGN_IDS 와 같아야 한다.
  var DESIGNS = [
    { id: 'basic', name: '기본 화이트', desc: '깔끔한 흰 카드. 어디에나 무난해요' },
    { id: 'noir', name: '블랙 골드', desc: '검정 바탕에 금색 선. 고깃집·주점·고급 식당' },
    { id: 'pop', name: '노란 스티커', desc: '굵은 테두리와 별 스티커. 분식·치킨·카페' },
    { id: 'mint', name: '민트 파스텔', desc: '부드러운 둥근 색 카드. 카페·디저트·샐러드' },
    { id: 'ruby', name: '레드 골드', desc: '진한 붉은색에 금색 테두리. 한식·중식·고급 국물 요리' },
    { id: 'ticket', name: '오렌지 티켓', desc: '입장권 모양에 점선. 눈에 잘 띄는 이벤트 느낌' },
    { id: 'aurora', name: '오로라 글래스', desc: '반투명 유리에 보라·분홍 빛. 바·트렌디한 가게' },
    { id: 'sheet', name: '아래에서 올라오는 창', desc: '폰 앱처럼 화면 아래에 붙는 창. 손가락으로 누르기 편해요' },
  ];
  // 운영자가 고르는 문구 예시(2026-12-02). 'notice' 는 위 기본 문구 그대로. 없는 칸(stores·talk)은 기본 문구를 쓴다.
  // id 는 sales/api/_popup.js 의 MSG_IDS 와 같아야 한다. 가격·무료 같은 약속은 넣지 않는다(실제 조건과 달라질 수 있음).
  var MSGS = {
    notice: { name: '기본 안내', desc: '공개 정보로 만든 안내용 메뉴판이라는 설명(지금 쓰는 문구)' },
    welcome: { name: '환영 인사', desc: '"오신 걸 환영해요" + 참고용 메뉴판 안내. 부드러운 첫인상',
      ko: { kick: '환영해요', title: '오신 걸 환영해요', body: '편하게 메뉴를 둘러보시고, 궁금한 건 언제든 직원에게 물어보세요. 참고용 메뉴판이라 가격은 달라질 수 있어요. 맛있는 시간 보내세요!' },
      vi: { kick: 'Chào mừng', title: 'Chào mừng bạn đến quán', body: 'Cứ thoải mái xem thực đơn, có gì thắc mắc hãy hỏi nhân viên. Đây là thực đơn tham khảo nên giá có thể khác. Chúc bạn ngon miệng!' },
      en: { kick: 'Welcome', title: 'Welcome, we are glad you are here', body: 'Take your time with the menu and ask the staff anything. This is a reference menu, so prices may differ. Enjoy your meal!' },
      zh: { kick: '欢迎光临', title: '欢迎您的到来', body: '请慢慢浏览菜单，有疑问随时询问店员。本菜单仅供参考，价格可能与实际不同。祝您用餐愉快！' },
      ja: { kick: 'ようこそ', title: 'ご来店ありがとうございます', body: 'ゆっくりメニューをご覧ください。ご不明な点はスタッフにお尋ねください。参考用メニューのため価格は異なる場合があります。' } },
    menu: { name: '메뉴 구경', desc: '사진·가격을 한눈에 보라는 가벼운 안내',
      ko: { kick: '메뉴 안내', title: '메뉴를 편하게 둘러보세요', body: '사진과 가격을 한눈에 볼 수 있게 정리했어요. 가격은 바뀔 수 있으니 주문 전에 직원에게 확인해 주세요.' },
      vi: { kick: 'Xem thực đơn', title: 'Xem thực đơn thật thoải mái', body: 'Ảnh và giá món được sắp xếp để bạn xem một lượt. Giá có thể thay đổi, vui lòng hỏi lại nhân viên trước khi gọi món.' },
      en: { kick: 'Menu guide', title: 'Browse the menu at your own pace', body: 'Photos and prices are laid out so you can see everything at a glance. Prices can change, so please check with the staff before ordering.' },
      zh: { kick: '菜单指南', title: '轻松浏览菜单', body: '图片和价格一目了然。价格可能变动，点餐前请向店员确认。' },
      ja: { kick: 'メニューのご案内', title: 'ゆっくりメニューをご覧ください', body: '写真と価格をひと目で見られるようにまとめました。価格は変わることがあるため、ご注文前にスタッフにご確認ください。' } },
    lang: { name: '외국인 손님 안내', desc: '5개 언어로 볼 수 있다는 안내(관광객 많은 가게)',
      ko: { kick: '다국어 메뉴판', title: '5개 언어로 볼 수 있어요', body: '오른쪽 위 언어 버튼에서 한국어·베트남어·영어·중국어·일본어를 고를 수 있어요. 주문은 직원에게 편하게 말씀해 주세요.' },
      vi: { kick: 'Đa ngôn ngữ', title: 'Xem được bằng 5 ngôn ngữ', body: 'Chọn tiếng Hàn, Việt, Anh, Trung hoặc Nhật ở nút ngôn ngữ phía trên bên phải. Khi gọi món, cứ nói trực tiếp với nhân viên nhé.' },
      en: { kick: 'Multilingual menu', title: 'Available in 5 languages', body: 'Use the language button at the top right to switch between Korean, Vietnamese, English, Chinese and Japanese. Just tell the staff when you are ready to order.' },
      zh: { kick: '多语言菜单', title: '支持 5 种语言', body: '点击右上角的语言按钮，可切换韩语、越南语、英语、中文和日语。点餐时直接告诉店员即可。' },
      ja: { kick: '多言語メニュー', title: '5つの言語で見られます', body: '右上の言語ボタンから、韓国語・ベトナム語・英語・中国語・日本語を選べます。ご注文はスタッフにお気軽にお伝えください。' } },
    nearby: { name: '주변 맛집 소개', desc: '근처 다른 가게 메뉴판으로 안내(가게 찾기 유도)',
      ko: { kick: '주변 맛집', title: '근처 다른 가게도 궁금하세요?', body: '같은 방식으로 정리한 주변 가게 메뉴판을 모아 뒀어요. 메뉴와 가격을 비교해 보세요.', stores: '주변 가게 메뉴판 보러 가기' },
      vi: { kick: 'Quán gần đây', title: 'Tò mò các quán gần đây?', body: 'Chúng tôi tập hợp thực đơn các quán quanh đây theo cùng một cách. Hãy so sánh món và giá nhé.', stores: 'Xem thực đơn các quán gần đây' },
      en: { kick: 'Nearby places', title: 'Curious about other places nearby?', body: 'We have gathered menus from nearby restaurants in the same format. Compare dishes and prices.', stores: 'Browse nearby menus' },
      zh: { kick: '附近美食', title: '想看看附近的其他餐厅吗？', body: '我们按相同方式整理了附近餐厅的菜单，可以对比菜品和价格。', stores: '浏览附近餐厅菜单' },
      ja: { kick: '近くのお店', title: '近くのほかのお店も気になりますか？', body: '同じ形式で近くのお店のメニューをまとめました。メニューと価格を比べてみてください。', stores: '近くのお店のメニューを見る' } },
    owner: { name: '사장님께 상담 제안', desc: '"내 가게도 이런 메뉴판" — 상담 버튼을 앞세움',
      ko: { kick: '사장님께', title: '내 가게도 이런 QR 메뉴판을 만들 수 있어요', body: '사진·가격·5개 언어 번역까지 갖춘 메뉴판을 만들어 드려요. 편하게 상담해 보세요.', talk: '내 가게 QR메뉴 상담받기' },
      vi: { kick: 'Gửi chủ quán', title: 'Quán của bạn cũng có thể có thực đơn QR như thế này', body: 'Chúng tôi làm thực đơn có ảnh, giá và bản dịch 5 ngôn ngữ. Hãy liên hệ để được tư vấn.', talk: 'Nhận tư vấn QR Menu cho quán' },
      en: { kick: 'For owners', title: 'Your restaurant can have a QR menu like this', body: 'We build menus with photos, prices and translations in 5 languages. Get in touch and we will talk it through.', talk: 'Talk to QR Menu about my shop' },
      zh: { kick: '致店主', title: '您的店也可以拥有这样的 QR 菜单', body: '我们制作带图片、价格和 5 种语言翻译的菜单。欢迎联系咨询。', talk: '咨询我店的 QR 菜单' },
      ja: { kick: 'オーナー様へ', title: 'あなたのお店もこんなQRメニューにできます', body: '写真・価格・5か国語の翻訳つきのメニューをお作りします。お気軽にご相談ください。', talk: '自分の店のQRメニューを相談する' } },
    caution: { name: '가격 확인 당부', desc: '주문 전 직원 확인을 가장 분명하게 안내',
      ko: { kick: '확인해 주세요', title: '주문 전에 가격을 확인해 주세요', body: '이 메뉴판은 공개된 정보로 만든 참고용이라 가격·메뉴가 실제와 다를 수 있어요. 직원에게 한 번만 확인해 주세요.' },
      vi: { kick: 'Xin lưu ý', title: 'Vui lòng kiểm tra giá trước khi gọi món', body: 'Thực đơn này làm từ thông tin công khai để tham khảo, giá và món có thể khác thực tế. Hãy hỏi lại nhân viên một lần nhé.' },
      en: { kick: 'Please note', title: 'Please confirm prices before ordering', body: 'This reference menu was made from public information, so prices and dishes may differ from the real ones. Please check once with the staff.' },
      zh: { kick: '温馨提示', title: '点餐前请确认价格', body: '本菜单根据公开信息制作，仅供参考，价格和菜品可能与实际不同。请向店员确认一下。' },
      ja: { kick: 'ご確認ください', title: 'ご注文前に価格をご確認ください', body: '公開情報をもとに作った参考用メニューのため、価格や内容が実際と異なる場合があります。スタッフに一度ご確認ください。' } },
  };
  // 영업용(2026-12-02 캡틴): 주소 끝에 ?owner=1 을 붙여 열면 이 문구만 뜬다. 관리 화면 문구 목록(MSGS)과 따로 둔다.
  // 하루 한 번 제한·숫자 기록은 건너뛴다(영업하며 몇 번이고 볼 수 있게). 버튼은 상담 하나만 보인다.
  var OWNERT = {
    ko: { kick: '사장님께', title: '사장님, 이 메뉴판을 무료로 가져가세요', body: '손님이 보는 QR 메뉴판을 이렇게 만들어 두었어요. 마음에 드시면 사장님 가게 메뉴판으로 쓰실 수 있어요. 편하게 연락 주세요.', btn: '사장님 상담하기', close: '닫기' },
    vi: { kick: 'Gửi chủ quán', title: 'Chủ quán ơi, hãy nhận thực đơn này miễn phí', body: 'Đây là thực đơn QR mà khách sẽ xem. Nếu bạn thích, có thể dùng làm thực đơn cho quán của mình. Hãy liên hệ với chúng tôi nhé.', btn: 'Tư vấn cho chủ quán', close: 'Đóng' },
    en: { kick: 'For owners', title: 'Owners, take this menu for free', body: 'This is the QR menu your guests would see. If you like it, you can use it as your own restaurant menu. Get in touch anytime.', btn: 'Talk to us', close: 'Close' },
    zh: { kick: '致店主', title: '店主，免费带走这份菜单', body: '这就是顾客看到的 QR 菜单。如果喜欢，可以作为您自己店铺的菜单使用。欢迎随时联系。', btn: '联系我们', close: '关闭' },
    ja: { kick: 'オーナー様へ', title: 'オーナー様、このメニューを無料でお持ち帰りください', body: 'お客様が見るQRメニューはこのようになります。気に入ったら、お店のメニューとしてお使いいただけます。お気軽にご連絡ください。', btn: 'ご相談はこちら', close: '閉じる' },
  };
  var MSG_LIST = Object.keys(MSGS).map(function (id) { return { id: id, name: MSGS[id].name, desc: MSGS[id].desc, ko: Object.assign({}, T.ko, MSGS[id].ko || {}) }; });
  var ids = DESIGNS.map(function (d) { return d.id; });
  var LOGO = '<svg viewBox="0 0 24 24" fill="#16130f"><path d="M3 3h8v8H3zm2 2v4h4V5zm8-2h8v8h-8zm2 2v4h4V5zM3 13h8v8H3zm2 2v4h4v-4zm8-2h3v3h-3zm5 0h3v3h-3zm-5 5h3v3h-3zm5 0h3v3h-3z"/></svg>';
  var SANS = 'system-ui,-apple-system,"Segoe UI","Malgun Gothic",sans-serif';
  var SERIF = 'Georgia,"Noto Serif KR","Batang","Times New Roman",serif';

  var CSS = [
    // ── 공통 뼈대(기본 화이트) ──
    '.qm-pop{position:fixed;inset:0;z-index:2147482999;display:grid;place-items:center;padding:18px;background:rgba(12,12,14,.62)}',
    '.qm-pop.pv{position:absolute}',
    '.qm-pop .bx{position:relative;isolation:isolate;width:100%;max-width:360px;box-sizing:border-box;background:#fff;color:#1f2430;border-radius:20px;padding:22px 20px 16px;box-shadow:0 24px 60px rgba(0,0,0,.4);font:15px/1.5 ' + SANS + '}',
    '.qm-pop .deco{position:absolute;z-index:-1;pointer-events:none}',
    '.qm-pop .x{position:absolute;top:8px;right:8px;width:36px;height:36px;border:0;border-radius:50%;background:transparent;color:#888;font-size:22px;line-height:1;cursor:pointer;padding:0}',
    '.qm-pop .kick{display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:800;color:#16130f;background:linear-gradient(135deg,#ffe28a,#f2a03d);border-radius:999px;padding:4px 11px 4px 7px}',
    '.qm-pop .kick svg{width:14px;height:14px}.qm-pop h3{margin:12px 0 6px;font-size:18px;line-height:1.35;word-break:keep-all}.qm-pop p{margin:0 0 14px;color:#555;font-size:14px;word-break:keep-all}',
    '.qm-pop a,.qm-pop .cl{display:block;width:100%;box-sizing:border-box;text-align:center;text-decoration:none;font:inherit;font-weight:700;border:0;border-radius:12px;padding:11px 12px;margin-top:8px;cursor:pointer;word-break:keep-all}',
    '.qm-pop .s{background:#1f2430;color:#fff}.qm-pop .t{background:#f1ece3;color:#1f2430}.qm-pop .cl{background:transparent;color:#777;font-weight:600;font-size:14px;padding:9px}',

    // ── 블랙 골드 ──
    '.qm-pop.d-noir{background:rgba(5,4,3,.8)}',
    '.d-noir .bx{background:linear-gradient(160deg,#1f1a13,#0d0b08);color:#efe3c8;border:1px solid #b8914a;border-radius:6px;padding:30px 22px 16px;text-align:center;box-shadow:0 0 0 5px #0d0b08,0 0 0 6px rgba(184,145,74,.55),0 30px 70px rgba(0,0,0,.7)}',
    '.d-noir .deco{inset:8px;border:1px solid rgba(184,145,74,.38)}',
    '.d-noir .x{color:#b8914a}',
    '.d-noir .kick{background:transparent;border:1px solid #b8914a;color:#e6c27a;letter-spacing:.06em}.d-noir .kick svg{fill:#e6c27a}',
    '.d-noir h3{font-family:' + SERIF + ';color:#f1d79a;font-size:21px;font-weight:700;margin:16px 0 8px}',
    '.d-noir p{color:#c4b391}',
    '.d-noir .s{background:linear-gradient(135deg,#efd18a,#b8873a);color:#1a1209;border-radius:4px;letter-spacing:.02em}',
    '.d-noir .t{background:transparent;border:1px solid #b8914a;color:#e6c27a;border-radius:4px}',
    '.d-noir .cl{color:#8d7a58}',

    // ── 노란 스티커 ──
    '.qm-pop.d-pop{background:rgba(24,20,10,.6)}',
    '.d-pop .bx{background:#ffd23f;color:#1b1b1b;border:3px solid #1b1b1b;border-radius:18px;padding:28px 20px 14px;box-shadow:7px 7px 0 #1b1b1b}',
    '.d-pop .deco{top:-24px;left:-16px;width:66px;height:66px;background:#ff5d8f;transform:rotate(-12deg);clip-path:polygon(50% 0,61% 20%,82% 10%,80% 33%,100% 40%,84% 57%,96% 78%,73% 78%,66% 100%,50% 84%,34% 100%,27% 78%,4% 78%,16% 57%,0 40%,20% 33%,18% 10%,39% 20%)}',
    '.d-pop .deco:after{content:"QR";position:absolute;inset:0;display:grid;place-items:center;font:900 15px/1 ' + SANS + ';color:#fff}',
    '.d-pop .x{background:#1b1b1b;color:#ffd23f;top:-14px;right:-12px;width:34px;height:34px;border:2px solid #fff;font-size:20px}',
    '.d-pop .kick{background:#1b1b1b;color:#ffd23f;margin-left:40px;transform:rotate(-2deg)}.d-pop .kick svg{fill:#ffd23f}',
    '.d-pop h3{font-size:21px;font-weight:900;letter-spacing:-.01em;margin-top:14px}',
    '.d-pop p{color:#3d3410;font-weight:500}',
    '.d-pop .s{background:#1b1b1b;color:#fff;border-radius:12px;box-shadow:3px 3px 0 #ff5d8f}',
    '.d-pop .t{background:#fff;color:#1b1b1b;border:2.5px solid #1b1b1b;border-radius:12px}',
    '.d-pop .cl{color:#5c4b10}',

    // ── 민트 파스텔 ──
    '.qm-pop.d-mint{background:rgba(10,52,44,.55)}',
    '.d-mint .bx{background:#f3fbf7;color:#12483c;border-radius:30px;padding:104px 22px 16px;text-align:center;overflow:hidden;box-shadow:0 24px 60px rgba(8,60,48,.4)}',
    '.d-mint .deco{left:0;right:0;top:0;height:92px;background:radial-gradient(circle at 16% 32%,#ffd6e2 0 34px,transparent 35px),radial-gradient(circle at 47% 78%,#b9ecd5 0 46px,transparent 47px),radial-gradient(circle at 84% 24%,#fff0b3 0 32px,transparent 33px),#dcf4ea}',
    '.d-mint .x{color:#3b7a68;background:rgba(255,255,255,.7)}',
    '.d-mint .kick{position:absolute;top:34px;left:50%;transform:translateX(-50%);white-space:nowrap;background:#fff;color:#1f7d63;box-shadow:0 4px 12px rgba(31,125,99,.2)}.d-mint .kick svg{fill:#1f9d7a}',
    '.d-mint h3{font-size:19px;font-weight:800;margin-top:0}',
    '.d-mint p{color:#4d786c}',
    '.d-mint .s{background:#1f9d7a;color:#fff;border-radius:999px;padding:13px;box-shadow:0 8px 18px rgba(31,157,122,.32)}',
    '.d-mint .t{background:#fff;color:#1f7d63;border:2px solid #bfe8d9;border-radius:999px;padding:11px}',
    '.d-mint .cl{color:#6d9a8c}',

    // ── 레드 골드 ──
    '.qm-pop.d-ruby{background:rgba(28,6,6,.72)}',
    '.d-ruby .bx{background:radial-gradient(circle at 50% -8%,#b9332e,#7a1414 72%);color:#fff3dc;border:2px solid #e8c36a;border-radius:14px;padding:38px 22px 16px;text-align:center;box-shadow:0 0 0 4px #7a1414,0 0 0 5px #e8c36a,0 26px 60px rgba(0,0,0,.55)}',
    '.d-ruby .deco{left:16px;right:16px;top:13px;height:8px;background:radial-gradient(circle,#e8c36a 2.5px,transparent 3px) center/14px 8px repeat-x}',
    '.d-ruby .x{color:#ffe6a8;top:14px}',
    '.d-ruby .kick{background:#e8c36a;color:#5a0f0f}.d-ruby .kick svg{fill:#5a0f0f}',
    '.d-ruby h3{font-family:' + SERIF + ';color:#ffe6a8;font-size:21px;margin:14px 0 8px}',
    '.d-ruby p{color:#f6dcc0}',
    '.d-ruby .s{background:#fff3dc;color:#7a1414;border-radius:8px}',
    '.d-ruby .t{background:transparent;color:#ffe6a8;border:1.5px solid #e8c36a;border-radius:8px}',
    '.d-ruby .cl{color:#e5b99b}',

    // ── 오렌지 티켓(위쪽 띠 아래에 양옆 홈) ──
    '.qm-pop.d-ticket{background:rgba(32,18,6,.62)}',
    '.d-ticket .bx{background:#fff7e6;color:#3a2a14;border-radius:14px;padding:72px 22px 16px;box-shadow:none;-webkit-mask:radial-gradient(circle 11px at 0 52px,#0000 98%,#000) left/51% 100% no-repeat,radial-gradient(circle 11px at 100% 52px,#0000 98%,#000) right/51% 100% no-repeat;mask:radial-gradient(circle 11px at 0 52px,#0000 98%,#000) left/51% 100% no-repeat,radial-gradient(circle 11px at 100% 52px,#0000 98%,#000) right/51% 100% no-repeat}',
    '.d-ticket .deco{left:0;right:0;top:0;height:52px;background:linear-gradient(135deg,#f58a2b,#e4572e)}',
    '.d-ticket .deco:after{content:"";position:absolute;left:16px;right:16px;bottom:0;border-top:2px dashed rgba(255,255,255,.7)}',
    '.d-ticket .x{color:#fff;top:8px;right:10px}',
    '.d-ticket .kick{position:absolute;top:13px;left:18px;background:rgba(255,255,255,.22);color:#fff}.d-ticket .kick svg{fill:#fff}',
    '.d-ticket h3{font-size:19px;font-weight:800;margin:0 0 8px;color:#4a2a0a}',
    '.d-ticket p{color:#6b5638;padding-bottom:14px;margin-bottom:6px;border-bottom:2px dashed #e3cfa8}',
    '.d-ticket .s{background:linear-gradient(135deg,#f58a2b,#e4572e);color:#fff;border-radius:10px}',
    '.d-ticket .t{background:transparent;color:#7a4a14;border:2px dashed #d9b98a;border-radius:10px}',
    '.d-ticket .cl{color:#9b8660}',

    // ── 오로라 글래스 ──
    '.qm-pop.d-aurora{background:rgba(8,6,26,.74)}',
    '.d-aurora .bx{background:linear-gradient(140deg,rgba(255,255,255,.2),rgba(255,255,255,.06)),#251e55;color:#fff;border:1px solid rgba(255,255,255,.38);border-radius:26px;padding:28px 22px 16px;overflow:hidden;-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);box-shadow:0 30px 80px rgba(70,40,190,.55)}',
    '.d-aurora .deco{inset:0;background:radial-gradient(circle at 10% 0,rgba(255,96,170,.6),transparent 46%),radial-gradient(circle at 100% 18%,rgba(76,201,255,.5),transparent 46%),radial-gradient(circle at 50% 112%,rgba(150,110,255,.55),transparent 56%)}',
    '.d-aurora .x{color:rgba(255,255,255,.75)}',
    '.d-aurora .kick{background:rgba(255,255,255,.16);color:#fff;border:1px solid rgba(255,255,255,.38)}.d-aurora .kick svg{fill:#fff}',
    '.d-aurora h3{font-size:20px;font-weight:800}',
    '.d-aurora p{color:rgba(255,255,255,.8)}',
    '.d-aurora .s{background:linear-gradient(135deg,#ff7ab8,#7a6cff);color:#fff;border-radius:14px;box-shadow:0 8px 22px rgba(122,108,255,.5)}',
    '.d-aurora .t{background:rgba(255,255,255,.13);color:#fff;border:1px solid rgba(255,255,255,.36);border-radius:14px}',
    '.d-aurora .cl{color:rgba(255,255,255,.66)}',

    // ── 아래에서 올라오는 창 ──
    '.qm-pop.d-sheet{place-items:end center;padding:0}',
    '.d-sheet .bx{max-width:520px;background:#fff;border-radius:26px 26px 0 0;padding:32px 20px calc(14px + env(safe-area-inset-bottom,0px));box-shadow:0 -10px 50px rgba(0,0,0,.35)}',
    '.d-sheet .deco{top:10px;left:50%;width:44px;height:5px;margin-left:-22px;border-radius:3px;background:#d3d7de}',
    '.d-sheet .kick{background:#ffe9dc;color:#c2410c}.d-sheet .kick svg{fill:#c2410c}',
    '.d-sheet h3{font-size:19px;font-weight:800}',
    '.d-sheet .s{background:#ff6b35;color:#fff;border-radius:14px;padding:14px}',
    '.d-sheet .t{background:#fff3ea;color:#c2410c;border-radius:14px;padding:14px}',
  ].join('');

  function html() {
    return '<div class="bx"><span class="deco"></span><button class="x" type="button">&times;</button>' +
      '<span class="kick">' + LOGO + '<span></span></span>' +
      '<h3></h3><p></p><a class="s" target="_blank" rel="noopener"></a><a class="t" target="_blank" rel="noopener"></a><button class="cl" type="button"></button></div>';
  }
  function paintEl(el, L, shop, msg, owner) {
    var t = Object.assign({}, T[L] || T.en, (MSGS[msg] && MSGS[msg][L]) || {});
    el.querySelector('.kick span').textContent = t.kick;
    el.querySelector('h3').textContent = t.title;
    el.querySelector('p').textContent = t.body;
    var s = el.querySelector('.s'), k = el.querySelector('.t');
    if (owner) { // 영업용: 상담 버튼 하나만
      var o = OWNERT[L] || OWNERT.en;
      el.querySelector('.kick span').textContent = o.kick;
      el.querySelector('h3').textContent = o.title;
      el.querySelector('p').textContent = o.body;
      s.textContent = o.btn; s.href = 'https://zalo.me/' + (L === 'vi' ? ZALO.vi : ZALO.def);
      k.style.display = 'none';
      el.querySelector('.cl').textContent = o.close;
      el.querySelector('.x').setAttribute('aria-label', o.close);
      return;
    }
    s.textContent = t.stores; s.href = 'https://qrmenuasia.com/stores/?lang=' + L + '&utm_source=popup-' + shop;
    k.textContent = t.talk; k.href = 'https://zalo.me/' + (L === 'vi' ? ZALO.vi : ZALO.def);
    el.querySelector('.cl').textContent = t.close;
    el.querySelector('.x').setAttribute('aria-label', t.close);
  }

  // 관리 화면 미리보기: 팝업을 띄우지 않고 부품만 넘긴다
  if (C.preview) { window.QMPopupKit = { designs: DESIGNS, msgs: MSG_LIST, css: CSS, html: html, paint: paintEl }; return; }

  var q = new URLSearchParams(location.search);
  if (q.has('nopop') || q.has('stamp') || q.has('use')) return; // 단골 도장 QR로 들어온 화면에는 띄우지 않는다
  // ?popdesign=noir : 운영자가 실제 메뉴판에서 디자인을 미리 보는 주소. 하루 한 번 제한·숫자 기록을 건너뛴다.
  var tryD = q.get('popdesign'), tryM0 = q.get('popmsg');
  var ownerOn = q.get('owner') === '1'; // 영업용 팝업(?owner=1)
  var tryOn = ownerOn || ids.indexOf(tryD) >= 0 || !!(tryM0 && MSGS[tryM0]);
  var design = ids.indexOf(tryD) >= 0 ? tryD : (ids.indexOf(C.design) >= 0 ? C.design : 'basic');
  // ?popmsg=owner : 문구도 주소로 미리 볼 수 있다(디자인 미리보기와 같이 쓰면 하루 한 번 제한을 건너뜀)
  var tryM = q.get('popmsg'), tryMOn = !!(tryM && MSGS[tryM]);
  var msg = tryMOn ? tryM : (C.msg && MSGS[C.msg] ? C.msg : 'notice');
  var KEY = 'qm_pop_' + C.shop;
  var today = new Date().toISOString().slice(0, 10);
  var ignore = tryOn;
  try { if (!tryOn) { if (localStorage.getItem(KEY) === today) return; ignore = !!localStorage.getItem('qm_ignore'); } } catch (e) {}

  function lang() { var l = (document.documentElement.lang || '').toLowerCase().split('-')[0]; return T[l] ? l : 'en'; }
  function send(ev) { if (ignore) return; try { navigator.sendBeacon(C.base + '/api/hit', JSON.stringify({ e: ev, shop: C.shop })); } catch (e) {} }
  function done() { if (tryOn) return; try { localStorage.setItem(KEY, today); } catch (e) {} }

  var css = document.createElement('style');
  css.textContent = CSS;
  document.head.appendChild(css);

  var el;
  function paint() { if (el) paintEl(el, lang(), C.shop, msg, ownerOn); }
  function close(ev) {
    if (!el) return;
    done(); if (ev) send(ev);
    var e = el; el = null;
    if (e.parentNode) e.parentNode.removeChild(e);
    document.removeEventListener('keydown', onKey);
  }
  function onKey(e) { if (e.key === 'Escape') close('close'); }
  function open() {
    // 사진 크게 보기·단골 카드 같은 다른 창이 열려 있으면 조금 뒤에 다시 본다
    if (document.querySelector('.qm-zoom.show, .qm-lm')) return setTimeout(open, 2500);
    el = document.createElement('div');
    el.className = 'qm-pop d-' + design;
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    el.innerHTML = html();
    paint();
    el.addEventListener('click', function (e) {
      if (e.target === el || e.target.closest('.x') || e.target.closest('.cl')) return close('close');
      if (e.target.closest('.s')) return close('stores');
      if (e.target.closest('.t')) return close('talk');
    });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(el);
    send('show');
  }
  // 손님이 언어를 바꾸면 팝업 글도 따라 바뀐다
  new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  // 손님 화면: 열리자마자 띄우지 않고, 4초 뒤 또는 손님이 화면을 한 번 내린 뒤(둘 중 먼저)에 띄운다(2026-12-02 캡틴).
  // 영업용·디자인 미리보기는 보는 사람이 일부러 연 화면이라 1.2초 뒤에 바로 띄운다.
  function start() {
    var fired = false;
    function go() { if (fired) return; fired = true; window.removeEventListener('scroll', onScroll); open(); }
    function onScroll() { if ((window.pageYOffset || 0) > 120) { window.removeEventListener('scroll', onScroll); setTimeout(go, 700); } }
    if (tryOn) return setTimeout(go, 1200);
    setTimeout(go, 4000);
    window.addEventListener('scroll', onScroll, { passive: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
