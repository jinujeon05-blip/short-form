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
  function paintEl(el, L, shop) {
    var t = T[L] || T.en;
    el.querySelector('.kick span').textContent = t.kick;
    el.querySelector('h3').textContent = t.title;
    el.querySelector('p').textContent = t.body;
    var s = el.querySelector('.s'), k = el.querySelector('.t');
    s.textContent = t.stores; s.href = 'https://qrmenuasia.com/stores/?lang=' + L + '&utm_source=popup-' + shop;
    k.textContent = t.talk; k.href = 'https://zalo.me/' + (L === 'vi' ? ZALO.vi : ZALO.def);
    el.querySelector('.cl').textContent = t.close;
    el.querySelector('.x').setAttribute('aria-label', t.close);
  }

  // 관리 화면 미리보기: 팝업을 띄우지 않고 부품만 넘긴다
  if (C.preview) { window.QMPopupKit = { designs: DESIGNS, css: CSS, html: html, paint: paintEl }; return; }

  var q = new URLSearchParams(location.search);
  if (q.has('nopop') || q.has('stamp') || q.has('use')) return; // 단골 도장 QR로 들어온 화면에는 띄우지 않는다
  // ?popdesign=noir : 운영자가 실제 메뉴판에서 디자인을 미리 보는 주소. 하루 한 번 제한·숫자 기록을 건너뛴다.
  var tryD = q.get('popdesign'), tryOn = ids.indexOf(tryD) >= 0;
  var design = tryOn ? tryD : (ids.indexOf(C.design) >= 0 ? C.design : 'basic');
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
  function paint() { if (el) paintEl(el, lang(), C.shop); }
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
  function start() { setTimeout(open, 1200); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
