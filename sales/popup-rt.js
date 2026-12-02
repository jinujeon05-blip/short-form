// 손님 메뉴판: QR메뉴 운영자 팝업 (2026-12-02 캡틴 가-1·나-1)
// api/override 가 켜진 가게에만 window.QM_POPUP = { shop, base } 를 넣고 이 파일을 불러온다.
// 한 번 닫으면(버튼을 눌러도) 그 폰에서 그 가게는 오늘 하루 안 뜬다. 숫자는 /api/hit 에 e=show·stores·talk·close 로 남긴다.
// 상담 연락처는 sales/content.js 의 CONTACT(zalo)와 같게 둔다 — 그쪽 번호가 바뀌면 여기 ZALO 도 고친다.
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
  var q = new URLSearchParams(location.search);
  if (q.has('nopop') || q.has('stamp') || q.has('use')) return; // 단골 도장 QR로 들어온 화면에는 띄우지 않는다
  var KEY = 'qm_pop_' + C.shop;
  var today = new Date().toISOString().slice(0, 10);
  var ignore = false;
  try { if (localStorage.getItem(KEY) === today) return; ignore = !!localStorage.getItem('qm_ignore'); } catch (e) {}

  function lang() { var l = (document.documentElement.lang || '').toLowerCase().split('-')[0]; return T[l] ? l : 'en'; }
  function send(ev) { if (ignore) return; try { navigator.sendBeacon(C.base + '/api/hit', JSON.stringify({ e: ev, shop: C.shop })); } catch (e) {} }
  function done() { try { localStorage.setItem(KEY, today); } catch (e) {} }

  var css = document.createElement('style');
  css.textContent = '.qm-pop{position:fixed;inset:0;z-index:2147482999;display:grid;place-items:center;padding:18px;background:rgba(12,12,14,.62);opacity:0;transition:opacity .2s}' +
    '.qm-pop.show{opacity:1}.qm-pop .bx{position:relative;width:100%;max-width:360px;background:#fff;color:#1f2430;border-radius:20px;padding:22px 20px 16px;box-shadow:0 24px 60px rgba(0,0,0,.4);font:15px/1.5 system-ui,-apple-system,"Segoe UI","Malgun Gothic",sans-serif;transform:translateY(10px);transition:transform .2s}' +
    '.qm-pop.show .bx{transform:none}.qm-pop .x{position:absolute;top:8px;right:8px;width:36px;height:36px;border:0;border-radius:50%;background:transparent;color:#888;font-size:22px;line-height:1;cursor:pointer}' +
    '.qm-pop .kick{display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:800;color:#16130f;background:linear-gradient(135deg,#ffe28a,#f2a03d);border-radius:999px;padding:4px 11px 4px 7px}' +
    '.qm-pop .kick svg{width:14px;height:14px}.qm-pop h3{margin:12px 0 6px;font-size:18px;line-height:1.35;word-break:keep-all}.qm-pop p{margin:0 0 14px;color:#555;font-size:14px;word-break:keep-all}' +
    '.qm-pop a,.qm-pop .cl{display:block;width:100%;box-sizing:border-box;text-align:center;text-decoration:none;font:inherit;font-weight:700;border:0;border-radius:12px;padding:11px 12px;margin-top:8px;cursor:pointer;word-break:keep-all}' +
    '.qm-pop .s{background:#1f2430;color:#fff}.qm-pop .t{background:#f1ece3;color:#1f2430}.qm-pop .cl{background:transparent;color:#777;font-weight:600;font-size:14px;padding:9px}';
  document.head.appendChild(css);

  var el;
  function paint() {
    if (!el) return;
    var L = lang(), t = T[L];
    el.querySelector('.kick span').textContent = t.kick;
    el.querySelector('h3').textContent = t.title;
    el.querySelector('p').textContent = t.body;
    var s = el.querySelector('.s'), k = el.querySelector('.t');
    s.textContent = t.stores; s.href = 'https://qrmenuasia.com/stores/?lang=' + L + '&utm_source=popup-' + C.shop;
    k.textContent = t.talk; k.href = 'https://zalo.me/' + (L === 'vi' ? ZALO.vi : ZALO.def);
    el.querySelector('.cl').textContent = t.close;
    el.querySelector('.x').setAttribute('aria-label', t.close);
  }
  function close(ev) {
    if (!el) return;
    done(); if (ev) send(ev);
    el.classList.remove('show');
    var e = el; el = null;
    setTimeout(function () { if (e.parentNode) e.parentNode.removeChild(e); }, 220);
    document.removeEventListener('keydown', onKey);
  }
  function onKey(e) { if (e.key === 'Escape') close('close'); }
  function open() {
    // 사진 크게 보기·단골 카드 같은 다른 창이 열려 있으면 조금 뒤에 다시 본다
    if (document.querySelector('.qm-zoom.show, .qm-lm')) return setTimeout(open, 2500);
    el = document.createElement('div');
    el.className = 'qm-pop';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    el.innerHTML = '<div class="bx"><button class="x" type="button">&times;</button>' +
      '<span class="kick"><svg viewBox="0 0 24 24" fill="#16130f"><path d="M3 3h8v8H3zm2 2v4h4V5zm8-2h8v8h-8zm2 2v4h4V5zM3 13h8v8H3zm2 2v4h4v-4zm8-2h3v3h-3zm5 0h3v3h-3zm-5 5h3v3h-3zm5 0h3v3h-3z"/></svg><span></span></span>' +
      '<h3></h3><p></p><a class="s" target="_blank" rel="noopener"></a><a class="t" target="_blank" rel="noopener"></a><button class="cl" type="button"></button></div>';
    paint();
    el.addEventListener('click', function (e) {
      if (e.target === el || e.target.closest('.x') || e.target.closest('.cl')) return close('close');
      if (e.target.closest('.s')) return close('stores');
      if (e.target.closest('.t')) return close('talk');
    });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(el);
    void el.offsetWidth; el.classList.add('show'); // requestAnimationFrame 은 숨은 창·일부 앱 안 브라우저에서 늦게 와서 반투명으로 남았다(2026-12-02 실서버 확인)
    send('show');
  }
  // 손님이 언어를 바꾸면 팝업 글도 따라 바뀐다
  new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  function start() { setTimeout(open, 1200); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
