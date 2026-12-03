// 새 화면 샘플 3차(2026-11-29): 왼쪽 메뉴 + 페이지마다 새로 그린 화면.
// 데이터·버튼 동작은 app.js 그대로 쓰고, app.js의 '그리는 함수'만 여기서 바꿔 끼운다(같은 이름의 전역 함수를 덮어씀).
// 새로 고침하면 항상 '사무실'부터 보인다.
(function () {
  'use strict';
  // ------------------------------------------------------------ 아이콘(선 그림, 이모지 대신)
  const IC = {
    home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    chat: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
    inbox: '<path d="M3 13l3-8h12l3 8"/><path d="M3 13v6h18v-6h-5l-1 2h-6l-1-2z"/>',
    pulse: '<path d="M3 12h4l2-6 4 12 2-6h6"/>',
    store: '<path d="M4 9l1-5h14l1 5"/><path d="M4 9c0 2 3 2 4 0 1 2 3 2 4 0 1 2 3 2 4 0 1 2 4 2 4 0"/><path d="M5 11v9h14v-9"/><path d="M10 20v-5h4v5"/>',
    check: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 12l3 3 5-6"/>',
    build: '<path d="M14 6l4 4-9 9H5v-4z"/><path d="M12 8l4 4"/>',
    spark: '<path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    gauge: '<path d="M4 17a8 8 0 1 1 16 0"/><path d="M12 17l4-6"/>',
    shield: '<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
    mega: '<path d="M3 10v4h4l8 5V5L7 10z"/><path d="M18 9a4 4 0 0 1 0 6"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    chev: '<path d="M9 6l6 6-6 6"/>',
    back: '<path d="M15 6l-6 6 6 6"/>',
    power: '<path d="M12 3v9"/><path d="M6.4 6.6a8 8 0 1 0 11.2 0"/>',
    clip: '<rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9 4h6v3H9zM9 11h6M9 15h4"/>',
    cup: '<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 10h2a2.5 2.5 0 0 1 0 5h-2M8 3v3M11 3v3"/>',
    music: '<path d="M9 18V6l10-2v12"/><circle cx="7" cy="18" r="2.5"/><circle cx="17" cy="16" r="2.5"/>',
    walk: '<circle cx="13" cy="4.5" r="1.8"/><path d="M10 21l2-6 3 3v3M8 12l3-4 3 2 3 1M12 8l-1 5"/>',
    expand: '<path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/>',
    send: '<path d="M4 12l16-8-6 16-3-6z"/><path d="M11 14l9-10"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    link: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
    play: '<circle cx="12" cy="12" r="8"/><path d="M10 9l5 3-5 3z"/>',
    pause: '<circle cx="12" cy="12" r="8"/><path d="M10 9v6M14 9v6"/>',
    alert: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17v.5"/>',
    ok: '<circle cx="12" cy="12" r="8"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
    x: '<circle cx="12" cy="12" r="8"/><path d="M9.5 9.5l5 5M14.5 9.5l-5 5"/>',
    cal: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
    users: '<circle cx="9" cy="9" r="3.2"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="8" r="2.5"/><path d="M15.5 13.5A5 5 0 0 1 21 18"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    phone: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 17h2"/>',
    bolt: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>',
    trend: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    token: '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
    file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/>',
    flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    star: '<path d="M12 4l2.5 5 5.5.8-4 3.9.9 5.5L12 16.6 7.1 19.2l.9-5.5-4-3.9 5.5-.8z"/>',
  };
  const ic = (n, s = 18) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n] || ''}</svg>`;
  const paintIcons = (root = document) => root.querySelectorAll('i[data-ic]').forEach(i => {
    if (i.dataset.done) return;
    const s = i.closest('.office-acts, .btn, .search') ? 16 : i.closest('.crumb') ? 14 : i.closest('.side-foot') ? 15 : i.classList.contains('out') ? 14 : 20;
    i.innerHTML = ic(i.dataset.ic, s); i.dataset.done = '1';
  });
  paintIcons();

  const $ = s => document.querySelector(s);
  const E = s => esc(s);  // app.js 의 esc
  const fmtN = n => (n ?? 0).toLocaleString('ko-KR');
  const isToday = t => new Date(t * 1000).toDateString() === new Date().toDateString();
  const when = t => isToday(t) ? hm(t) : `${new Date(t * 1000).toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' })} ${hm(t)}`;
  const pillCls = bc => ({ 'b-ok': 'p-ok', 'b-warn': 'p-warn', 'b-stop': 'p-bad', 'b-na': 'p-mute', 'b-full': 'p-blue', 'b-list': 'p-mute' }[bc] || 'p-mute');
  const pill = (bc, t) => `<span class="pill ${pillCls(bc)}">${E(t)}</span>`;
  // 숫자 카드: 아이콘 · 이름 · 큰 숫자 · 설명 (goto 가 있으면 눌러서 그 페이지로)
  const stat = ({ icon, tone, label, value, unit = '', sub = '', goto = '', f = '', bar = null, on = false }) =>
    `<${goto || f ? 'button type="button"' : 'div'} class="stat t-${tone}${on ? ' on' : ''}"${goto ? ` data-goto="${goto}"` : ''}${f ? ` data-f="${f}"` : ''}>
      <span class="si">${ic(icon, 22)}</span>
      <span class="sb"><small>${E(label)}</small><b>${value}<em>${E(unit)}</em></b>${bar != null ? `<span class="sbar"><i style="width:${Math.max(2, Math.min(100, bar))}%"></i></span>` : ''}${sub ? `<span class="ss">${sub}</span>` : ''}</span>
    </${goto || f ? 'button' : 'div'}>`;
  const empty = (icon, t, s = '') => `<div class="empty-st">${ic(icon, 28)}<b>${E(t)}</b>${s ? `<p>${E(s)}</p>` : ''}</div>`;

  // ------------------------------------------------------------ 페이지 바꾸기
  const nav = $('#side-nav');
  const setSide = open => document.body.classList.toggle('side-open', !!open);
  let cur = 'home';
  // 대분류 접기·펼치기(2026-11-29 캡틴). 펼친 상태는 이 브라우저에만 기억
  const GK = 'v2-open-grps';
  let openG; try { openG = new Set(JSON.parse(localStorage.getItem(GK) || '[]')); } catch (e) { openG = new Set(); }
  function setGrp(g, open) {
    const b = nav.querySelector(`button.grp[data-g="${g}"]`), box = nav.querySelector(`.grp-items[data-g="${g}"]`);
    if (!b || !box) return;
    b.setAttribute('aria-expanded', open ? 'true' : 'false'); box.classList.toggle('open', open);
    box.querySelectorAll('a').forEach(x => { x.tabIndex = open ? 0 : -1; });
    open ? openG.add(g) : openG.delete(g);
    try { localStorage.setItem(GK, JSON.stringify([...openG])); } catch (e) {}
  }
  nav.querySelectorAll('button.grp').forEach(b => setGrp(b.dataset.g, openG.has(b.dataset.g)));
  function show(page) {
    cur = page;
    document.querySelectorAll('.pages > .page').forEach(s => { s.hidden = s.dataset.p !== page; });
    nav.querySelectorAll('a').forEach(a => a.classList.toggle('on', a.dataset.page === page));
    const a = nav.querySelector(`a[data-page="${page}"]`);
    if (a) { $('#crumb-grp').textContent = a.dataset.grp; $('#crumb-page').textContent = a.querySelector('span').textContent; }
    nav.querySelectorAll('button.grp').forEach(b => b.classList.toggle('has-on', !!a && a.dataset.grp === b.dataset.g));
    if (a && a.dataset.grp) setGrp(a.dataset.grp, true);  // 지금 페이지가 든 대분류는 펼침
    document.body.dataset.page = page;
    if (page === 'home') { renderHome(); fitGame(); setTimeout(() => window.dispatchEvent(new Event('resize')), 30); }
    if (page === 'chat') { const m = $('#chat-msgs'); if (m) m.scrollTop = m.scrollHeight; }
    window.scrollTo(0, 0);
    setSide(false);
  }
  // 게임 높이 = 화면 높이 - 게임 위쪽 위치 - 아래 여백 → 숫자 카드와 게임이 스크롤 없이 한 화면에(2026-11-29 캡틴)
  let fitting = false;
  function fitGame() {
    if (cur !== 'home' || fitting) return;
    const box = $('#office-game'); if (!box || box.hidden) return;
    fitting = true;
    const top = box.getBoundingClientRect().top + window.scrollY;
    const h = Math.max(240, Math.floor(window.innerHeight - top - (window.innerWidth <= 700 ? 12 : 44)));  // 폰은 아래 여백 작게
    const prev = document.body.style.getPropertyValue('--og-h');
    document.body.style.setProperty('--og-h', h + 'px');
    fitting = false;
    if (prev !== h + 'px') window.dispatchEvent(new Event('resize'));  // 게임 캔버스도 새 크기로
  }
  // 창 크기·카드 줄 수가 바뀐 '뒤'에 다시 잰다(레이아웃이 끝난 다음 프레임)
  const refit = () => { clearTimeout(fitGame.t); fitGame.t = setTimeout(fitGame, 80); };
  window.addEventListener('resize', refit);
  if (window.ResizeObserver) new ResizeObserver(refit).observe(document.querySelector('.pages'));
  // 새 화면엔 사진 사무실 바꾸기 버튼이 없으므로, 예전에 사진으로 골라 뒀어도 애니 사무실로(2026-11-29)
  setTimeout(() => { const p = $('#office'), b = $('#of-mode-game'); if (p && !p.hidden && b) b.click(); }, 0);
  function go(page) {
    if (page.startsWith('tab:')) { const b = document.querySelector(`.tabs button[data-tab="${page.slice(4)}"]`); if (b) b.click(); }
    show(page);
  }
  nav.addEventListener('click', e => {
    const gb = e.target.closest('button.grp');
    if (gb) { e.preventDefault(); setGrp(gb.dataset.g, gb.getAttribute('aria-expanded') !== 'true'); return; }
    const a = e.target.closest('a[data-page]'); if (!a) return;
    e.preventDefault(); e.stopPropagation(); go(a.dataset.page);
  });
  document.addEventListener('click', e => {
    const g = e.target.closest('[data-goto]');
    if (g) { e.preventDefault(); return go(g.dataset.goto); }
    const d = e.target.closest('[data-go]');  // app.js 안의 '할 일 탭 열기' 같은 링크
    if (d) return show('tab:' + d.dataset.go);
    const tb = e.target.closest('.tabs button');  // 사무실 게임의 '방문 기록 보기' 등이 탭 버튼을 누를 때
    if (tb && e.isTrusted === false && cur !== 'tab:' + tb.dataset.tab) show('tab:' + tb.dataset.tab);
  });
  $('#hamb').addEventListener('click', () => setSide(!document.body.classList.contains('side-open')));
  $('#side-dim').addEventListener('click', () => setSide(false));

  // ------------------------------------------------------------ 지시 나누기(결재함·홈·대화 목록 공통)
  const isWait = o => o.status === 'done' && (o.approval || (o.deploy?.length && o.deployState !== 'done'));
  const isLive = o => o.status === 'running' || o.status === 'stopping' || o.deployState === 'running';
  function groups() {
    const all = S.orders || [];
    const wait = all.filter(isWait), live = all.filter(o => !isWait(o) && isLive(o));
    const sched = all.filter(o => o.status === 'scheduled').sort((a, b) => a.runAt - b.runAt);
    const done = all.filter(o => !wait.includes(o) && !live.includes(o) && !sched.includes(o));
    return { all, wait, live, sched, done };
  }
  function orderSub(o) {
    const st = o.steps?.at(-1), now = st ? `${WHO[st.who] || '비서실장'} · ${st.text}` : '시작하는 중…';
    return o.deployState === 'running' ? (o.deployLog?.at(-1) || '배포 시작…') : o.status === 'running' ? now
      : o.status === 'scheduled' ? `${day(o.runAt)} ${hm(o.runAt)} 시작 예정${o.runWhy ? ' · ' + o.runWhy : ''}${o.waitWhy ? ' · 기다리는 중' : ''}`
      : o.deploy?.length && o.deployState === 'fail' ? '배포 멈춤: ' + deployErr(o)
      : o.deploy?.length && !o.deployState ? '배포 확정 기다림: ' + o.deploy.join(', ') : o.approval ? '결재: ' + o.approval : (lastText(o).split('\n')[0] || '');
  }
  const orderIcon = o => isWait(o) ? 'alert' : isLive(o) ? 'play' : o.status === 'scheduled' ? 'cal' : o.status === 'fail' ? 'x' : o.status === 'stopped' ? 'pause' : 'ok';
  const orderTone = o => isWait(o) ? 'warn' : isLive(o) ? 'blue' : o.status === 'scheduled' ? 'violet' : o.status === 'fail' ? 'bad' : o.status === 'stopped' ? 'mute' : 'ok';

  // ------------------------------------------------------------ 홈(사무실) 숫자 카드
  function claudeBars() {
    const q = S.quota?.claude;
    if (!q || q.status !== 'ok') return null;
    const bars = q.bars.filter(b => !b.spare);
    return { week: bars.find(b => /주/.test(b.label)) || bars.at(-1), five: bars.find(b => /5/.test(b.label)) || bars[0] };
  }
  function renderHome() {
    const box = $('#v-home-stats'); if (!box) return;
    const g = groups(), full = S.stores.filter(s => s.kind === 'full').length, list = S.stores.filter(s => s.kind === 'listing').length;
    const items = S.todo.reduce((n, x) => n + (x.items?.length || 0), 0);
    const cb = claudeBars(), r = S.vtToday?.report;
    box.innerHTML = [
      stat({ icon: 'store', tone: 'blue', label: '운영 중인 가게', value: fmtN(S.stores.length), unit: '곳', sub: `정식 ${full} · 가게 찾기용 ${list}`, goto: 'tab:stores' }),
      stat({ icon: 'inbox', tone: g.wait.length ? 'warn' : 'ok', label: '결재 대기', value: g.wait.length, unit: '건', sub: `실행 중 ${g.live.length} · 예약 ${g.sched.length}`, goto: 'inbox' }),
      stat({ icon: 'users', tone: 'teal', label: '오늘 방문자', value: r ? fmtN(r.vis) : '–', unit: r ? '명' : '', sub: r ? `페이지 ${fmtN(r.pv)}번 · 지난 30분 ${r.d30 == null ? '-' : '+' + r.d30}` : '기록 읽는 중', goto: 'tab:visits' }),
      stat({ icon: 'check', tone: 'violet', label: '남은 할 일', value: S.todo.length, unit: '묶음', sub: `세부 항목 ${items}개`, goto: 'tab:todo' }),
      stat({ icon: 'gauge', tone: cb && cb.week.used >= 80 ? 'bad' : 'navy', label: 'Claude 주간 사용', value: cb ? cb.week.used : '–', unit: cb ? '%' : '', bar: cb ? cb.week.used : null, sub: cb ? `5시간 ${cb.five.used}% 사용` : '확인 불가', goto: 'tab:usage' }),
    ].join('');
    fitGame();
  }

  // ------------------------------------------------------------ app.js 그리는 함수 바꿔 끼우기
  const orig = { renderCounts: window.renderCounts, renderQuota: window.renderQuota, renderTalkPick: window.renderTalkPick, renderChatBar: window.renderChatBar };

  window.renderCounts = function () {
    orig.renderCounts();
    renderHome();
    const nc = $('#nc-todo'); if (nc) nc.textContent = S.todo.length || '';
  };
  window.renderQuota = function () { orig.renderQuota(); renderHome(); };

  // 결재함
  let inboxF = 'all';
  const INBOX_F = [['all', '전체'], ['wait', '결재 대기'], ['live', '실행 중'], ['sched', '예약'], ['done', '지난 지시']];
  window.renderInbox = function () {
    const g = groups();
    $('#inbox-count').textContent = g.wait.length;
    $('#inbox-sum').textContent = [g.wait.length && `결재 ${g.wait.length}`, g.live.length && `실행 중 ${g.live.length}`, `예약 ${g.sched.length}`].filter(Boolean).join(' · ');
    $('#order-note').textContent = g.live.length ? '지시를 실행하는 중이에요. 지금 보내기는 끝난 뒤에, 예약은 바로 됩니다.' : '배포·push·삭제는 하지 않고, 끝나면 결재함에 보고가 올라옵니다.';
    if (g.wait.length && !S.inboxAuto) { S.inboxAuto = true; inboxF = 'wait'; }
    const nb = $('#nb-inbox'); nb.textContent = g.wait.length; nb.hidden = !g.wait.length;
    $('#nb-live').hidden = !g.live.length;
    $('#v-inbox-stats').innerHTML = [
      stat({ icon: 'alert', tone: g.wait.length ? 'warn' : 'ok', label: '결재 대기', value: g.wait.length, unit: '건', sub: g.wait.length ? '눌러서 결재하기' : '기다리는 일 없음', f: 'wait', on: inboxF === 'wait' }),
      stat({ icon: 'play', tone: 'blue', label: '실행 중', value: g.live.length, unit: '건', sub: g.live.length ? '팀이 일하는 중' : '쉬는 중', f: 'live', on: inboxF === 'live' }),
      stat({ icon: 'cal', tone: 'violet', label: '예약', value: g.sched.length, unit: '건', sub: g.sched[0] ? `다음 ${when(g.sched[0].runAt)}` : '예약 없음', f: 'sched', on: inboxF === 'sched' }),
      stat({ icon: 'ok', tone: 'navy', label: '지난 지시', value: g.done.length, unit: '건', sub: g.done[0] ? `마지막 ${when(g.done[0].createdAt)}` : '', f: 'done', on: inboxF === 'done' }),
    ].join('');
    $('#v-inbox-seg').innerHTML = INBOX_F.map(([k, t]) => `<button type="button" data-f="${k}" class="${k === inboxF ? 'on' : ''}">${t}${k !== 'all' && g[k].length ? ` <em>${g[k].length}</em>` : ''}</button>`).join('');
    $('#v-inbox-title').textContent = INBOX_F.find(x => x[0] === inboxF)[1];
    const list = inboxF === 'all' ? [...g.wait, ...g.live, ...g.sched, ...g.done] : g[inboxF];
    $('#v-inbox').innerHTML = list.slice(0, 40).map(o => {
      const [, bc, bt] = orderState(o);
      return `<button type="button" class="orow o-${orderTone(o)}" data-order="${o.id}">
        <span class="oi">${ic(orderIcon(o), 18)}</span>
        <span class="om"><b>${E(o.title)}</b><small>${E(orderSub(o))}</small></span>
        <span class="ot">${pill(bc, bt)}<time>${when(o.status === 'scheduled' ? o.runAt : o.createdAt)}${o.via === 'phone' ? ' · 폰' : ''}</time></span>
        <span class="oc">${ic('chev', 16)}</span></button>`;
    }).join('') || empty('inbox', inboxF === 'sched' ? '예약이 없습니다' : '여기에 보일 지시가 없습니다', inboxF === 'sched' ? '대화방에서 "한도 풀리면 실행"이나 "시각 정해서 실행"을 고르면 여기에 보여요.' : '');
    renderHome();
  };
  document.addEventListener('click', e => {
    const f = e.target.closest('[data-p="inbox"] [data-f]');
    if (f) { inboxF = inboxF === f.dataset.f && f.classList.contains('stat') ? 'all' : f.dataset.f; window.renderInbox(); }
  });

  // 대화방: 왼쪽 지시 목록
  window.renderTalkPick = function (fid) {
    orig.renderTalkPick(fid);
    const list = (S.orders || []).filter(o => o.status !== 'scheduled').slice(0, 40);
    $('#v-conv-n').textContent = `${list.length}건`;
    $('#v-conv').innerHTML = list.map(o => {
      const [, bc, bt] = orderState(o);
      return `<button type="button" class="cv o-${orderTone(o)}${o.id === fid ? ' on' : ''}" data-conv="${o.id}">
        <span class="cv-i">${ic(orderIcon(o), 16)}</span>
        <span class="cv-m"><b>${E(o.title)}</b><span>${pill(bc, bt)}<time>${when(o.createdAt)}</time></span></span></button>`;
    }).join('') || empty('chat', '아직 지시가 없습니다', '아래 칸에 지시를 적어 보내 보세요.');
  };
  $('#v-conv').addEventListener('click', e => {
    const c = e.target.closest('[data-conv]'); if (!c) return;
    S.talkSel = c.dataset.conv; $('#talk-pick').dataset.key = '';
    renderChatBar(S.talkSel); refreshTalks();
  });
  window.renderChatBar = function (fid) {
    orig.renderChatBar(fid);
    const bar = $('#chat-bar');
    if (!bar.querySelector('.cb-av')) bar.insertAdjacentHTML('afterbegin', `<span class="cb-av">${ic('chat', 18)}</span>`);
  };

  // 브리핑·업무 기록
  window.loadBrief = async function () {
    const b = await api('/api/brief');
    $('#brief').innerHTML = b.lines.map((l, i) => `<li><span class="bn">${i + 1}</span><p>${E(l)}</p></li>`).join('');
    $('#brief-at').textContent = b.at + ' 기준';
  };
  window.renderFeed = function () {
    let last = '';
    $('#feed').innerHTML = (S.feed || []).map(i => {
      const d = day(i.at), head = d !== last ? `<li class="tl-day">${E(d)}</li>` : '';
      last = d;
      return `${head}<li class="tl-i k-${E(i.kind)}"${i.kind === 'order' ? ` data-order="${E(i.ref)}"` : ''}><span class="tl-dot"></span>
        <div class="tl-b"><div class="tl-h"><b>${E(WHO[i.who] || i.who)}</b><span class="tl-k">${{ commit: '커밋', order: '지시', job: '점검' }[i.kind] || ''}</span><time>${hm(i.at)}</time></div><p>${E(i.text)}</p></div></li>`;
    }).join('') || `<li>${empty('pulse', '기록 없음')}</li>`;
  };

  // 가게 현황
  window.renderStores = function () {
    const st = S.stores || [], full = st.filter(s => s.kind === 'full').length, lst = st.filter(s => s.kind === 'listing').length;
    const withTodo = st.filter(s => todoFor(s.id)).length, dirty = st.filter(s => s.dirty).length;
    $('#v-store-stats').innerHTML = [
      stat({ icon: 'store', tone: 'blue', label: '전체 가게', value: fmtN(st.length), unit: '곳', sub: '모든 메뉴판 사이트' }),
      stat({ icon: 'star', tone: 'violet', label: '정식', value: full, unit: '곳', sub: '사장님 계약 가게' }),
      stat({ icon: 'search', tone: 'teal', label: '가게 찾기용', value: fmtN(lst), unit: '곳', sub: '영업용 무료 페이지' }),
      stat({ icon: 'check', tone: withTodo ? 'warn' : 'ok', label: '할 일 있는 가게', value: withTodo, unit: '곳', sub: dirty ? `커밋 안 한 수정 ${dirty}곳` : '커밋 안 한 수정 없음', goto: 'tab:todo' }),
    ].join('');
    const q = S.q.trim().toLowerCase();
    const all = st.filter(s => (!S.kind || s.kind === S.kind) && (!q || (s.name + s.sub + s.id).toLowerCase().includes(q)))
      .sort((a, b) => (b.dirty - a.dirty) || (b.lastCommit || '').localeCompare(a.lastCommit || ''));
    const list = S.all || q ? all : all.slice(0, 12);
    $('#more').hidden = list.length === all.length && !S.all;
    $('#more').textContent = S.all ? '최근 12곳만 보기' : `전체 ${all.length}곳 보기`;
    $('#stores').innerHTML = list.map(s => {
      const k = s.kind === 'full' ? '<span class="pill p-blue">정식</span>' : s.kind === 'listing' ? '<span class="pill p-glass">가게 찾기용</span>' : '<span class="pill p-glass">종류 미정</span>';
      const t = todoFor(s.id);
      return `<article class="sc2"><a class="ph" href="${s.url}" target="_blank" rel="noopener" ${s.demo ? `style="background-image:url('/demo/${s.id}')"` : ''}>${k}${s.dirty ? '<span class="pill p-warn">수정 중</span>' : ''}</a>
        <div class="bd"><b title="${E(s.name)}">${E(s.name)}</b>
          <a class="url" href="${s.url}" target="_blank" rel="noopener">${E(s.id)}.qrmenuasia.com ${ic('link', 13)}</a>
          <div class="meta"><span><small>메뉴</small>${s.menuItems}</span><span><small>사진</small>${s.photos}</span><span class="${t ? 'warn' : ''}"><small>할 일</small>${t}</span></div>
          <div class="ft">${ic('clock', 13)}<span>${E(s.lastCommit || '-')}</span>${s.inStores ? '' : '<span class="miss">찾기 목록에 없음</span>'}</div></div></article>`;
    }).join('') || empty('search', '맞는 가게가 없습니다', '이름이나 주소를 다르게 적어 보세요.');
  };

  // 할 일
  let todoF = 'all', todoQ = '';
  window.renderTodo = function () {
    const box = $('#tab-todo'), g = S.todo || [];
    const items = g.reduce((n, x) => n + (x.items?.length || 0), 0), shop = g.filter(x => x.shop).length;
    const name = id => S.stores.find(s => s.id === id)?.name || id;
    const q = todoQ.trim().toLowerCase();
    const list = g.filter(x => (todoF === 'all' || (todoF === 'shop' ? x.shop : !x.shop)) && (!q || (x.title + (x.shop || '') + (x.items || []).join(' ')).toLowerCase().includes(q)));
    const fmt = s => E(s.replace(/\*\*/g, '')).replace(/`([^`]+)`/g, '<code>$1</code>');
    const had = box.querySelector('#v-todo-q');
    const head = `<div class="stats">${[
      stat({ icon: 'list', tone: 'violet', label: '할 일 묶음', value: g.length, unit: '개', sub: 'docs/todo.md 기준' }),
      stat({ icon: 'check', tone: 'blue', label: '세부 항목', value: items, unit: '개', sub: '묶음 안의 줄 수' }),
      stat({ icon: 'store', tone: 'teal', label: '가게별', value: shop, unit: '묶음', sub: '특정 가게의 일' }),
      stat({ icon: 'flag', tone: 'navy', label: '공통', value: g.length - shop, unit: '묶음', sub: '대시보드·도구 등' }),
    ].join('')}</div>
      <div class="card"><div class="toolbar"><label class="search">${ic('search', 16)}<input id="v-todo-q" type="search" placeholder="할 일·가게 이름으로 찾기" value="${E(todoQ)}"></label>
        <div class="seg" id="v-todo-seg">${[['all', '전체'], ['shop', '가게별'], ['common', '공통']].map(([k, t]) => `<button type="button" data-tf="${k}" class="${k === todoF ? 'on' : ''}">${t}</button>`).join('')}</div></div>
        <div class="todo-grid" id="v-todo-list"></div></div>`;
    if (!had) box.innerHTML = head;
    else box.querySelectorAll('#v-todo-seg button').forEach(b => b.classList.toggle('on', b.dataset.tf === todoF));
    box.querySelector('#v-todo-list').innerHTML = list.map(x => `<div class="td">
        <div class="td-h"><b>${fmt(x.title)}</b>${x.shop ? `<a class="pill p-blue" href="https://${x.shop}.qrmenuasia.com" target="_blank" rel="noopener">${E(name(x.shop))}</a>` : '<span class="pill p-mute">공통</span>'}</div>
        ${x.note ? `<p class="td-n">${fmt(x.note)}</p>` : ''}
        <ul>${(x.items || []).map(i => `<li><span class="tk"></span><span>${fmt(i)}</span></li>`).join('')}</ul></div>`).join('') || empty('check', '맞는 할 일이 없습니다');
  };
  document.addEventListener('input', e => { if (e.target.id === 'v-todo-q') { todoQ = e.target.value; window.renderTodo(); } });
  document.addEventListener('click', e => { const b = e.target.closest('[data-tf]'); if (b) { todoF = b.dataset.tf; window.renderTodo(); } });

  // 사용량
  const MC = { opus: '#7c5cf5', sonnet: '#2f63e6', haiku: '#16a37a', fable: '#e08a1e' };
  window.renderUsage = function () {
    const u = S.usage, box = $('#tab-usage');
    if (!u) { box.innerHTML = `<div class="card">${empty('token', '실행 기록을 읽는 중…')}</div>`; return; }
    if (!u.rows.length) { box.innerHTML = `<div class="card">${empty('token', '아직 지시 기록이 없습니다')}</div>`; return; }
    const max = Math.max(...u.rows.map(r => r.total), 1), big = u.rows.find(r => r.total === max);
    const stName = { done: ['b-ok', '끝남'], fail: ['b-stop', '실패'], stopped: ['b-na', '멈춤'], running: ['b-warn', '실행 중'], stopping: ['b-warn', '멈추는 중'], scheduled: ['b-na', '예약'] };
    const mins = u.rows.reduce((n, r) => n + (r.minutes || 0), 0);
    box.innerHTML = `<div class="stats">${[
      stat({ icon: 'token', tone: 'blue', label: '최근 7일 합계', value: tok(u.week), sub: '대시보드 지시만(Claude 앱 사용분 제외)' }),
      stat({ icon: 'store', tone: 'teal', label: '가게 한 곳 평균', value: u.shopAvg ? tok(u.shopAvg) : '–', sub: `끝난 가게 지시 ${u.shopCount}건 기준` }),
      stat({ icon: 'trend', tone: 'violet', label: '가장 큰 지시', value: tok(max), sub: E((big?.title || '').slice(0, 22)) }),
      stat({ icon: 'clock', tone: 'navy', label: '걸린 시간 합계', value: fmtN(mins), unit: '분', sub: `지시 ${u.rows.length}건` }),
    ].join('')}</div>
    <div class="card"><div class="card-h"><h3>지시별 사용량</h3><div class="legend">${Object.entries(MC).slice(0, 3).map(([m, c]) => `<span><i style="background:${c}"></i>${m}</span>`).join('')}</div></div>
      <div class="ut"><div class="ut-h"><span>지시</span><span>상태</span><span>시간</span><span>모델별 사용</span><span>합계</span></div>
      ${u.rows.map(r => {
        const ms = Object.entries(r.models).sort((a, b) => b[1] - a[1]);
        const bar = ms.length ? ms.map(([m, n]) => `<i style="width:${n / max * 100}%;background:${MC[m] || '#94a3b8'}" title="${E(m)} ${tok(n)}"></i>`).join('') : `<i style="width:${r.total / max * 100}%;background:#94a3b8"></i>`;
        const parts = ms.map(([m, n]) => `${m === r.main ? '비서실장(' + E(m) + ')' : '담당 ' + E(m)} ${tok(n)}`);
        const ag = Object.entries(r.agents).sort((a, b) => b[1] - a[1]).map(([a, n]) => `${E(WHO[a] || a)} ${tok(n)}`);
        const [bc, bt] = stName[r.status] || ['b-na', r.status];
        return `<button type="button" class="ur" data-order="${E(r.id)}">
          <span class="ur-t"><b>${E(r.title)}</b><small>${day(r.at)} ${hm(r.at)} · ${parts.join(' · ') || '옛 기록'}${r.denied ? ` · <em class="bad">막힌 명령 ${r.denied}번</em>` : ''} · 이미지 ${r.images}번${r.agy ? ` · agy ${r.agy}번` : ''}${ag.length ? ` · 담당별(대략) ${ag.join(', ')}` : ''}</small></span>
          <span class="ur-s">${pill(bc, bt)}</span><span class="ur-m">${r.minutes}분</span>
          <span class="ur-b"><span class="ubar2">${bar}</span></span><span class="ur-n">${tok(r.total)}</span></button>`;
      }).join('')}</div>
      <p class="card-note">합계 = 비서실장 + 담당, 다시 읽은 것(cache read)까지 포함. 담당별 숫자는 대략(다시 읽은 것 빠짐). 안티그래비티(agy)는 제미나이 한도라 횟수만 셉니다.</p></div>`;
  };

  // 방문 기록
  window.renderVisits = function () {
    const box = $('#tab-visits'), t = S.vt, v = S.visits;
    let html = '';
    if (!t) html = `<div class="card">${empty('chart', '오늘 방문 현황을 읽는 중…')}</div>`;
    else if (t.error && !t.date) html = `<div class="card">${empty('alert', '오늘 방문 현황을 못 읽었어요', t.error)}</div>`;
    else {
      const days = (t.days || []).slice().reverse();
      const pick = `<select id="vt-date" class="sel" title="날짜 고르기">${(days.includes(t.date) ? days : [t.date, ...days]).map(d => `<option value="${d}"${d === t.date ? ' selected' : ''}>${d}</option>`).join('')}</select>`;
      const tools = `<div class="ph-tools"><span class="muted">${E(t.hours)} 30분마다 자동 기록 · 선별팀 팀장 보고</span>${pick}<button type="button" class="btn" id="vt-refresh">지금 보고해</button></div>`;
      const r = t.report;
      if (!r) html = tools + `<div class="card">${empty('chart', '이 날짜 기록이 아직 없어요', t.status === '연결 필요' ? '관리자 키(QRMENU_ADMIN_KEY)가 없어 읽지 못해요.' : '08~22시 30분마다 쌓여요. [지금 보고해]로 바로 읽을 수 있어요.')}</div>`;
      else {
        const diff = r.ydayVis == null ? null : r.vis - r.ydayVis;
        const ymap = Object.fromEntries((t.yseries || []).map(x => [x.hm.slice(0, 4), x.vis]));
        const mx = Math.max(1, ...t.series.map(x => x.add));
        const bars = t.series.map(x => `<div class="vb" title="${x.hm}${x.manual ? '(수동)' : ''} · 새로 ${x.add}명 · 누적 ${x.vis}명${ymap[x.hm.slice(0, 4)] != null ? ' · 어제 이 무렵 누적 ' + ymap[x.hm.slice(0, 4)] + '명' : ''}"><em>${x.add || ''}</em><i style="height:${Math.max(2, Math.round(x.add / mx * 100))}%"></i><span>${x.hm}</span></div>`).join('');
        const srcs = r.sources.map(x => `<div class="hb" title="${E(x.help)}"><span>${E(x.label)}</span><div><i style="width:${x.pct}%"></i></div><b>${x.vis}명 <small>${x.pct}%</small></b></div>`).join('') || '<p class="muted">아직 없음</p>';
        const chips = arr => arr.map(x => `<span class="chip2">${E(x.label)}<b>${x.vis}</b></span>`).join('') || '<span class="muted">-</span>';
        const warn = [
          r.spikes.length ? `<li class="w-b">${ic('bolt', 16)}<span><b>갑자기 늘어남</b>(30분 5명 이상) ${r.spikes.map(x => E(x.name) + ' +' + x.d30).join(', ')}</span></li>` : '',
          r.newShops.length ? `<li class="w-g">${ic('star', 16)}<span><b>오늘 첫 손님</b> ${r.newShops.map(E).join(', ')}</span></li>` : '',
          r.zeroFull.length ? `<li class="w-r">${ic('alert', 16)}<span><b>정식 가게 오늘 0명</b>(${r.zeroFull.length}곳) ${r.zeroFull.map(E).join(', ')}</span></li>` : '',
        ].join('');
        const rows = r.shops.map(x => `<tr class="${x.pseudo ? 'pseudo' : ''}"><td><b>${E(x.name)}</b>${x.full ? ' <span class="pill p-blue">정식</span>' : ''}</td><td class="n">${x.vis}</td><td class="n">${x.pv}</td><td class="n">${x.d30 ? '+' + x.d30 : ''}</td><td>${E(x.mainSrc)}</td><td class="n">${x.foreign || ''}</td><td class="n">${x.mobile}</td></tr>`).join('');
        html = tools + `<div class="stats">${[
          stat({ icon: 'users', tone: 'blue', label: '방문자', value: fmtN(r.vis), unit: '명', sub: diff == null ? '어제 기록 없음' : `<span class="${diff >= 0 ? 'up' : 'down'}">${diff >= 0 ? '+' : ''}${diff}</span> 어제 ${r.ydayHm || ''} 대비` }),
          stat({ icon: 'eye', tone: 'violet', label: '페이지 열림', value: fmtN(r.pv), unit: '번', sub: '같은 사람 여러 번 포함' }),
          stat({ icon: 'trend', tone: 'teal', label: '지난 30분', value: r.d30 == null ? '–' : '+' + r.d30, unit: '명', sub: `${E(r.hm)} 보고 기준` }),
          stat({ icon: 'globe', tone: 'navy', label: '외국에서', value: r.foreignPct, unit: '%', bar: r.foreignPct }),
          stat({ icon: 'phone', tone: 'warn', label: '휴대폰', value: r.mobilePct, unit: '%', bar: r.mobilePct }),
        ].join('')}</div>
        <div class="grid-2 g-wide">
          <div class="card"><div class="card-h"><h3>30분마다 새로 들어온 사람</h3><small>막대에 마우스를 올리면 누적·어제 비교</small></div><div class="vbars">${bars}</div></div>
          <div class="card report"><div class="card-h"><h3>${E(r.hm)} 보고${r.manual ? ' (지금 보고해)' : ''}</h3><span class="pill p-blue">선별팀 팀장</span></div><ul class="rp">${r.lines.map(l => `<li>${E(l)}</li>`).join('')}</ul></div>
        </div>
        <div class="grid-2">
          <div class="card"><div class="card-h"><h3>어떻게 들어왔나</h3><small>줄에 마우스를 올리면 설명</small></div>${srcs}</div>
          <div class="card"><div class="card-h"><h3>어느 나라에서</h3></div><div class="chips2">${chips(r.countries)}</div>
            <div class="card-h sub"><h3>무슨 말로 봤나</h3><small>화면 언어</small></div><div class="chips2">${chips(r.langs)}</div></div>
        </div>
        ${warn ? `<div class="card"><div class="card-h"><h3>살펴볼 것</h3></div><ul class="warns">${warn}</ul></div>` : ''}
        <div class="card"><div class="card-h"><h3>가게별 방문</h3><small>오늘 손님 ${r.shopCount}곳 + 영업용 페이지</small></div>
          <div class="tbl-wrap"><table class="tbl"><thead><tr><th>가게</th><th class="n">방문자</th><th class="n">페이지</th><th class="n">30분</th><th>주로 들어온 길</th><th class="n">외국</th><th class="n">폰</th></tr></thead><tbody>${rows}</tbody></table></div>
          <p class="card-note">방문자 = 하루에 같은 사람은 가게마다 1명으로 셈(관리자 화면과 같은 기준). 인쇄된 예전 QR은 꼬리표가 없어 '주소창·즐겨찾기·옛 QR'에 섞여요.</p></div>`;
      }
    }
    if (v && v.status !== 'ok') html += `<div class="card">${empty('alert', '최근 방문 기록: 연결 필요', v.how)}</div>`;
    else if (v) {
      const rows = Object.entries(v.shops).sort((a, b) => b[1].visitors - a[1].visitors);
      const nm = id => S.stores.find(s => s.id === id)?.name || id, mx = Math.max(1, ...rows.map(r => r[1].visitors));
      html += `<div class="card"><div class="card-h"><h3>최근 ${v.days}일 가게별</h3><small>${E(new Date(v.generatedAt).toLocaleString('ko-KR'))} · qrmenuasia.com/api/stats</small></div>
        <div class="tbl-wrap"><table class="tbl"><thead><tr><th>가게</th><th class="n">방문자</th><th class="n">페이지뷰</th><th class="w40"></th></tr></thead><tbody>${rows.map(([id, r]) => `<tr><td><b>${E(nm(id))}</b></td><td class="n">${r.visitors}</td><td class="n">${r.views}</td><td><span class="mini"><i style="width:${r.visitors / mx * 100}%"></i></span></td></tr>`).join('')}</tbody></table></div></div>`;
    }
    box.innerHTML = html;
    renderHome();
  };

  // ------------------------------------------------------------ 이모지 빼기(사무실 게임 안은 그대로)
  const EMO = /[\p{Extended_Pictographic}\u{FE0F}\u{200D}\u{1F3FB}-\u{1F3FF}]/gu;
  const SKIP = '#office-game, #office, textarea, input, script, style, svg';
  function clean(root) {
    if (!root) return;
    if (root.nodeType === 3) {
      const p = root.parentElement; if (!p || p.closest(SKIP)) return;
      const v = root.nodeValue; EMO.lastIndex = 0;
      if (EMO.test(v)) { EMO.lastIndex = 0; root.nodeValue = v.replace(EMO, '').replace(/\s{2,}/g, ' ').replace(/^\s+/, root.previousSibling ? ' ' : ''); }
      return;
    }
    if (root.nodeType !== 1 || root.closest(SKIP)) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); const l = []; let t;
    while ((t = w.nextNode())) l.push(t);
    l.forEach(clean);
  }
  let queue = new Set(), raf = 0;
  const mo = new MutationObserver(ms => {
    for (const m of ms) { if (m.type === 'characterData') queue.add(m.target); else m.addedNodes.forEach(n => queue.add(n)); }
    if (!raf) raf = requestAnimationFrame(() => { raf = 0; const q = queue; queue = new Set(); q.forEach(clean); });
  });
  ['.main', '#panel', '#toast'].map(q => $(q)).filter(Boolean).forEach(r => { clean(r); mo.observe(r, { childList: true, subtree: true, characterData: true }); });

  $('#btn-shutdown')?.addEventListener('click', async () => {
    if (!confirm('대시보드를 끌까요?\n(진행 중인 지시와 휴대폰 접속도 같이 꺼집니다. 다시 켜려면 바탕화면 아이콘을 누르세요)')) return;
    try { await fetch('/api/shutdown', { method: 'POST', headers: { 'X-Dashboard': '1', 'Content-Type': 'application/json' }, body: '{}' }); } catch (e) {}
    document.body.innerHTML = '<div style="font:18px sans-serif;text-align:center;margin-top:30vh">대시보드를 껐어요. 이 탭은 닫아도 됩니다.</div>';
  });
  show('home');
})();
