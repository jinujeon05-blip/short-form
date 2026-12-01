// Jinwoo 에이전트(QR메뉴 대시보드) 화면. 데이터는 모두 server.py 의 /api/* (저장소 파일·git·CLI 기록)에서 온다.
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const api = p => fetch(p, { cache: 'no-store' }).then(r => r.json());
const S = { stores: [], todo: [], team: null, quota: null, visits: null, jobs: [], kind: '', q: '', open: null, all: false, collector: null, orders: [], feed: [] };

// 인력공급팀·선별팀은 인력 앱(jinwoo-hr)을 읽기만 한다(/api/hr, 2026-10-29)
const ALL_CHECKS = ['check-standard', 'check-listing', 'shot'];
const M = {
  captain: { name: '캡틴', role: '결재' },
  claude: { name: '비서실장', role: '지휘', quota: 'claude', safe: ALL_CHECKS },
  finder: { name: '시각 정보 비서', role: '사진 고르기', quota: 'claude', safe: ['shot'] },
  agy: { name: '메뉴 검사관', role: '메뉴판 읽기', quota: 'gemini', tool: 'agy' },
  'menu-reader': { name: '자료 해석 비서', role: '메뉴판 읽기', quota: 'claude' },
  codex: { name: '운영 감찰관', role: '두 번째 검토', quota: 'agy', tool: 'agy' },  // 2026-10-30: 코덱스 대신 안티그래비티 안 Claude Sonnet
  reviewer: { name: '데이터 감사관', role: '마지막 점검', quota: 'claude', safe: ALL_CHECKS },
  polisher: { name: '수석 번역관', role: '번역·글', quota: 'claude' },
  staffing: { name: '인력 공급팀', role: '인력 현황', hr: true },
  sorting: { name: '선별팀', role: '선별 실적', hr: true },
};
const AKA = { finder: 'finder', agy: '안티그래비티(agy)', 'menu-reader': 'menu-reader', codex: '안티그래비티 Claude Sonnet', reviewer: 'reviewer', polisher: 'polisher' };
const CHECK_LABEL = { 'check-standard': '가마솥 표준 점검', 'check-listing': '가게 찾기용 전체 점검', shot: '휴대폰 화면 캡처' };

// 직원마다 Claude 에 붙여 넣을 문장 (실행하지 않고 복사만)
const PROMPTS = {
  captain: [],
  claude: [
    s => `${s} 사진 수집기로 올렸어. 가게 찾기용(무동의·무료)으로 새 메뉴판 만들어줘.`,
    s => `${s} 남은 할 일(docs/todo.md) 정리하고 사장님께 물어볼 것만 짧게 알려줘.`,
  ],
  finder: [s => `finder 담당에게: 드라이브 QR메뉴판/${s} 사진 목록과 모음 이미지를 만들고, 메뉴 이름과 맞는 요리 사진 4~6장(최소 4장, 애매하면 메뉴판 사진과 대조해 채우기)을 골라줘.`],
  agy: [s => `${s} 메뉴판 사진을 안티그래비티(agy -p, 계획 모드)로 읽어서 분류|메뉴이름|가격 표를 받고, 메뉴판과 대조해줘.`],
  'menu-reader': [s => `menu-reader 담당에게 ${s} 메뉴판 사진을 읽혀서 메뉴·가격 표(한국어 이름·원문·가격·분류·근거 사진)를 만들어줘.`],
  codex: [s => `${s} 메뉴·가격 표를 운영 감찰관(안티그래비티 안 Claude Sonnet, agy --model claude-sonnet-5-5-medium)으로 메뉴판 사진과 한 번 더 대조해줘. 가격·빠진 메뉴만 짧게.`],
  reviewer: [s => `reviewer 담당에게 ${s} 배포 전 마지막 점검을 맡겨줘(예쁨·가게 느낌 → 번역 → 메뉴·가격). 배포는 하지 마.`],
  polisher: [s => `polisher 담당에게 ${s} 메뉴 5개 언어(ko·vi·en·zh·ja) 번역 초안을 맡겨줘.`],
};

// ---------------------------------------------------------------- 사무실 (움직이는 사무실, 2026-11-21 캡틴 '가-1')
// 그림: rooms/new/ (Google Flow로 만든 빈 사무실 + 자리 조각 tiles/ + 걷기 walk-*.webp, 만드는 법 docs/dashboard.md).
// 실제 기록을 따른다: o.active = 작업 중 / o.active 에서 빠짐 = 걸어가 보고 / 지시 done = 비서실장이 캡틴에게 결재 건넴.
const ROOM = '/static/rooms/new/';
const SEAT = { captain: 'captain', claude: 'chief', finder: 'visual', agy: 'menu', 'menu-reader': 'reader', codex: 'codex',
  reviewer: 'auditor', polisher: 'trans', staffing: 'staffing', sorting: 'sorting' };  // app M 키 → 그림 자리 이름
const DESK = Object.fromEntries(Object.entries(SEAT).map(([d, k]) => [k, d]));
// 누르는 자리(원본 2752×1536 좌표, tools/seat-tile.py SEATS 에서 사람 있는 곳만)
const SEAT_BOX = { captain: [1240, 0, 1520, 150], chief: [1190, 160, 1530, 440], visual: [300, 560, 700, 880], menu: [950, 560, 1325, 880],
  reader: [1325, 560, 1700, 880], codex: [1800, 560, 2150, 880], auditor: [2150, 560, 2510, 880], trans: [330, 960, 740, 1350],
  staffing: [1190, 960, 1530, 1330], sorting: [1950, 940, 2310, 1330] };
const ROOM_SIGNS = [['미디어 관제실', 18.2, 35.6], ['디지털 메뉴 통제실', 47.4, 35.6], ['감사실', 77.8, 35.6], ['통번역 통제실', 17.4, 62.3], ['인력 공급팀', 49.4, 62.3], ['선별팀', 80.4, 62.3]];
const OF = { st: null, want: {}, away: new Set(), hand: false, prev: null, trips: [], asked: new Set(), seen: {}, last: {} };
const sleep = ms => new Promise(r => setTimeout(r, ms));
function buildOffice() {
  const O = window.OFFICE, P = window.TILE_POS, box = $('#office');
  if (!O || !P) { box.innerHTML = '<p class="muted" style="padding:16px">사무실 그림 파일(rooms/new/tiles.js·routes.js)을 못 읽었어요.</p>'; return; }
  const pc = (v, of) => v / of * 100 + '%';
  const keys = Object.keys(SEAT_BOX);
  box.innerHTML = `<div class="stage"><img class="bg" src="${ROOM}empty-a.jpg" alt="Jinwoo 에이전트 사무실">
    ${ROOM_SIGNS.map(([t, x, y]) => `<span class="sign" style="left:${x}%;top:${y}%">${t}</span>`).join('')}
    ${keys.map((k, i) => ['idle', 'work', 'ok'].map(s => `<img class="tile" data-k="${k}" data-s="${s}" src="${ROOM}tiles/${k}-${s}.webp" alt=""
      style="left:${P[k].left}%;top:${P[k].top}%;width:${P[k].width}%;z-index:${i + 1};opacity:${s === 'idle' ? 1 : 0}">`).join('')).join('')}
    <img class="tile hand" src="${ROOM}tiles/handoff.webp" alt="" style="left:${P.handoff.left}%;top:${P.handoff.top}%;width:${P.handoff.width}%;z-index:3;opacity:0">
    ${Object.entries(O.ROUTES).map(([k, r]) => `<img class="walker" data-k="${k}" src="${ROOM}${r.walker}.webp" alt="">`).join('')}
    ${keys.map(k => { const [x1, y1, x2, y2] = SEAT_BOX[k], d = DESK[k];
      return `<button class="spot" data-id="${d}" data-k="${k}" style="left:${pc(x1, O.W)};top:${pc(y1, O.H)};width:${pc(x2 - x1, O.W)};height:${pc(y2 - y1, O.H)}" aria-label="${M[d].name} 자리 열기">
        <span class="marks"></span><span class="tag"><b>${esc(M[d].name)}</b><em class="st"></em></span></button>`; }).join('')}</div>`;
  OF.st = $('.stage', box);
}
function setSeat(k, s) {  // s = idle|work|ok, 'none' = 빈 의자
  OF.st.querySelectorAll(`.tile[data-k="${k}"]`).forEach(t => { t.style.opacity = t.dataset.s === s ? 1 : 0; });
}
function bubble(text, x, y, ms) {
  const O = window.OFFICE, b = document.createElement('div');
  b.className = 'bubble'; b.textContent = text; b.style.left = x / O.W * 100 + '%'; b.style.top = y / O.H * 100 + '%';
  OF.st.append(b); requestAnimationFrame(() => b.classList.add('on'));
  return sleep(ms).then(() => { b.classList.remove('on'); setTimeout(() => b.remove(), 400); });
}
function placeWalker(im, x, y, left) {
  const O = window.OFFICE, h = O.height(y), w = h * (im.naturalWidth / im.naturalHeight || .34);
  Object.assign(im.style, { left: (x - w / 2) / O.W * 100 + '%', top: (y - h) / O.H * 100 + '%', height: h / O.H * 100 + '%',
    transform: left ? 'scaleX(-1)' : 'none', zIndex: 20 + Math.round(y / 10) });
}
async function walkPath(im, path, speed = 300) {
  im.classList.add('go');
  for (let i = 0; i < path.length - 1; i++) {
    const [x1, y1] = path[i], [x2, y2] = path[i + 1], dur = Math.hypot(x2 - x1, y2 - y1) / speed * 1000, t0 = performance.now();
    await new Promise(res => {
      const f = t => { const u = Math.min((t - t0) / dur, 1); placeWalker(im, x1 + (x2 - x1) * u, y1 + (y2 - y1) * u, x2 < x1); u < 1 ? requestAnimationFrame(f) : res(); };
      requestAnimationFrame(f);
    });
  }
  im.classList.remove('go');
}
// 담당이 맡은 일을 끝냄 → 빈 의자 → 통로 입구에서 나타나 비서실장 책상 옆에서 보고 → 돌아와 앉음 (길 routes.js, 점검 tools/check-routes.py)
function trip(k) {  // 같은 사람이 20초 안에 두 번 보고하러 가지 않게(o.active 와 대화 '보고'가 둘 다 알려 줄 때)
  if (Date.now() - (OF.last[k] || 0) < 20e3) return;
  OF.last[k] = Date.now();
  const t = report(k); OF.trips.push(t); t.finally(() => { OF.trips = OF.trips.filter(x => x !== t); });
}
async function report(k) {
  const r = window.OFFICE.ROUTES[k], im = OF.st.querySelector(`.walker[data-k="${k}"]`);
  if (!r || !im || OF.away.has(k) || document.hidden) return;  // 창이 안 보이면 걷지 않는다(돌아와서 한꺼번에 걷지 않게)
  OF.away.add(k); paintSpots();
  setSeat(k, 'none'); await sleep(350);
  placeWalker(im, ...r.path[0], false); im.style.opacity = 1; await sleep(300);
  await walkPath(im, r.path);
  const [x, y] = r.path.at(-1); placeWalker(im, x, y, x > 1400);  // 비서실장 쪽을 봄
  if (!OF.hand) setSeat('chief', 'ok');
  await bubble('보고드립니다!', x, y - window.OFFICE.height(y) - 10, 1800);
  await walkPath(im, [...r.path].reverse()); im.style.opacity = 0; await sleep(350);
  OF.away.delete(k); setSeat(k, OF.want[k] || 'idle');
  if (!OF.hand) setSeat('chief', OF.want.chief || 'idle');
  paintSpots();
}
// 지시가 끝남 → 보고가 다 끝난 뒤 비서실장이 일어나 캡틴에게 서류를 건넴(tiles/handoff.webp). 비서실장 책상 앞은 화분이라 걷지 않는다
async function handoff() {
  await sleep(1500);  // 같은 때 도착한 마지막 '보고' 걷기가 먼저 시작되게
  while (OF.trips.length) await Promise.all(OF.trips);
  if (OF.hand || document.hidden) return;
  OF.hand = true; setSeat('captain', 'none'); setSeat('chief', 'none');
  OF.st.querySelector('.tile.hand').style.opacity = 1;
  await bubble('결재 올립니다', 1640, 300, 2600);
  OF.st.querySelector('.tile.hand').style.opacity = 0;
  setSeat('chief', OF.want.chief || 'idle'); setSeat('captain', 'ok'); await sleep(1600);
  OF.hand = false; setSeat('captain', OF.want.captain || 'idle');
}
// 자리 3단계(2026-10-30, 사용자 결정 '가-1'): 작업 중 → 끝나면 '작업 완료'(엄지척)
// → 배포할 가게가 있는 지시는 배포 완료되면, 배포 없는 지시는 캡틴이 결재함에서 열어 보면(서버 seenAt) 사라진다
const cleared = o => o.deploy?.length ? o.deployState === 'done' : !!o.seenAt;
// 인력 공급팀: 오늘 daily_entries 주간·야간 보고(나-1). 9시·21시(베트남 시간)가 지나도 없으면 빨간 표시. 연결 안 되면 표시 안 함
function hrMarks() {
  const r = S.hr?.status === 'ok' && S.hr.report;
  if (!r) return [];
  const h = new Date(Date.now() + 7 * 3600e3).getUTCHours(), out = [];
  if (r.day) out.push(['ok', '주간 보고 완료 ✔']); else if (h >= 9) out.push(['no', '주간 보고 없음']);
  if (r.night) out.push(['ok', '야간 보고 완료 ✔']); else if (h >= 21) out.push(['no', '야간 보고 없음']);
  return out;
}
function paintSpots() {
  OF.st?.querySelectorAll('.spot').forEach(b => {
    const k = b.dataset.k, s = OF.want[k], away = OF.away.has(k);
    b.classList.toggle('on', s === 'work' && !away); b.classList.toggle('done', s === 'ok' && !away); b.classList.toggle('away', away);
    $('.st', b).textContent = away ? '보고하러 감' : s === 'work' ? '작업 중…' : s === 'ok' ? '✔ 작업 완료' : '';
  });
}
// 2D 픽셀 게임 사무실 ↔ 사진 사무실 전환 (2026-11-22 캡틴 '다-1')
let OG = null;
let officeMode = localStorage.getItem('jinwoo_office_mode') || 'game';
function gameNpcInfo(id) {
  const m = M[id] || {}, t = S.team || {};
  const info = { sub: AKA[id] || '', job: teamJob(id).replace(/\*\*|`/g, ''), recent: [], kpis: [] };
  if (id !== 'captain') {
    info.recent = (t.recent?.[id] || []).slice(0, 3).map(c => `${c.msg} (${c.date})`);
  }
  if (id === 'staffing' && S.hr?.status === 'ok') {
    const T = S.hr.today, Mo = S.hr.month;
    info.kpis = [
      { label: '오늘 투입', value: `${n0(T.total)}명` },
      { label: '오늘 계획', value: `${n0(T.plan)}명` },
      { label: '이번 달 달성', value: Mo.pct == null ? '–' : `${Mo.pct}%` },
    ];
  } else if (id === 'sorting' && S.hr?.status === 'ok') {
    const s = S.hr.sorting;
    info.kpis = [
      { label: '오늘 검사', value: n0(s.todayInspected) },
      { label: '이번 달 검사', value: n0(s.monthInspected) },
      { label: '불량률', value: rt(s.monthRate) },
    ];
  } else if (id === 'finder' && S.collector) {
    info.kpis = [
      { label: '수집기', value: S.collector.running ? '켜짐' : '꺼짐' },
      { label: '최근 사진', value: `${S.collector.job?.photos || 0}장` },
      { label: '이력', value: `${S.collector.history?.length || 0}건` },
    ];
  }
  return info;
}
function mountOfficeGame() {
  const gBox = $('#office-game');
  if (!OG && gBox && window.OfficeAnime) {
    OG = window.OfficeAnime.create(gBox, {
      autoDemo: false,
      getInfo: gameNpcInfo,
      onOpenDetail: id => openPanel(id),
      onOpenOrder: (id, focus) => {
        if (!id) return;
        if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
        openPanel('order:' + id);
        if (focus) setTimeout(() => focusOrderPart(focus), 120);
      },
      onReplyOrder: async ({ id, text = '', approve = false }) => {
        if (!id) return { error: '결재 대상 ID가 없습니다.' };
        const r = await post('/api/order/reply', { id, text, approve, when: '' }).catch(() => ({ error: '대시보드 서버에 닿지 않았어요.' }));
        if (r.error) return r;
        toast(approve ? '결재를 확정했습니다. 다음 단계를 진행해요.' : '결재 답변을 전달했습니다.');
        await loadOrders();
        return r;
      },
      onDeployOrder: async id => {
        if (!id) return { error: '배포 대상 ID가 없습니다.' };
        const r = await post('/api/deploy', { id }).catch(() => ({ error: '대시보드 서버에 닿지 않았어요.' }));
        if (r.error) return r;
        toast('🚀 배포를 시작했습니다.');
        await loadOrders();
        return r;
      },
      onMarkSeen: async id => {
        if (!id) return;
        await post('/api/order/seen', { id });
        await loadOrders();
      },
      onVisitsRefresh: async () => {
        const r = await post('/api/visits/refresh', {});
        if (r && r.date) { S.vt = r; S.vtToday = r; S.vtDate = ''; renderVisits(); }
        return r;
      },
      onOpenVisits: () => {
        if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
        const t = $('.tabs button[data-tab="visits"]');
        if (t) { t.click(); t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      },
      onSendOrder: async ({ text, when, argon }) => {
        const r = await postOrderAsk({ text, when, argon });
        if (r.error) return r;
        toast(r.reply ? '결재 답으로 보냈습니다. 같은 대화로 이어서 실행해요.' : when ? '예약했습니다. 그때 비서실장이 시작해요.' : '지시를 보냈습니다. 비서실장이 실행을 시작해요.');
        S.talkSel = r.id;
        $('#talk-pick').dataset.key = '';
        await loadOrders();
        return r;
      },
    });
  }
}
function setOfficeMode(mode) {
  officeMode = (mode === 'photo') ? 'photo' : 'game';
  try { localStorage.setItem('jinwoo_office_mode', officeMode); } catch {}
  const gBox = $('#office-game'), pBox = $('#office'), acts = $('#of-game-acts');
  const bGame = $('#of-mode-game'), bPhoto = $('#of-mode-photo');
  if (gBox) gBox.hidden = officeMode !== 'game';
  if (pBox) pBox.hidden = officeMode !== 'photo';
  if (acts) acts.hidden = officeMode !== 'game';
  if (bGame) bGame.classList.toggle('on', officeMode === 'game');
  if (bPhoto) bPhoto.classList.toggle('on', officeMode === 'photo');
  if (officeMode === 'game') mountOfficeGame();
  renderOffice();
}

function renderOffice() {
  if (officeMode === 'game' && $('#office-game') && window.OfficeAnime) {
    mountOfficeGame();
    const fid = typeof talkFocus === 'function' ? talkFocus() : null;
    OG.syncReal({
      orders: S.orders || [],
      jobs: S.jobs || [],
      collector: S.collector,
      hr: S.hr,
      quota: S.quota,
      storesCount: (S.stores || []).length,
      talk: (fid && S.talks?.[fid]) ? S.talks[fid] : [],
      visits: (S.vtToday?.report) || null,
    });
  }
  if (!OF.st) buildOffice();
  if (!OF.st) return;
  const busy = new Set(S.jobs.filter(j => j.status === 'running').map(j => j.desk));
  if (S.collector?.job?.status === 'running') busy.add('finder');  // 사진 수집기가 실제로 수집 중
  const live = S.orders.filter(o => o.status === 'running' || o.status === 'stopping');
  const act = new Set(live.flatMap(o => o.active || []));
  if (live.length) busy.add('claude');  // 지시 실행 중: 비서실장 + 지금 일하는 담당 자리
  else OF.asked.clear();
  act.forEach(d => busy.add(d)); OF.asked.forEach(d => busy.add(d));
  const done = new Set();
  for (const o of S.orders.filter(o => o.status === 'done' && !cleared(o))) (o.worked || []).forEach(d => done.add(d));
  // 움직임: 앞서 받은 지시 목록과 비교해 새로 생긴 일만 (처음 열었을 때는 움직이지 않음)
  const stat = Object.fromEntries(S.orders.map(o => [o.id, o.status]));
  if (OF.prev && S.orders.length) {
    for (const d of OF.prev.act) if (!act.has(d) && d !== 'claude' && SEAT[d]) trip(SEAT[d]);
    if (S.orders.some(o => ['running', 'stopping'].includes(OF.prev.stat[o.id]) && o.status === 'done')) handoff();
  }
  if (S.orders.length) OF.prev = { act, stat };
  for (const [d, k] of Object.entries(SEAT)) {
    OF.want[k] = busy.has(d) ? 'work' : done.has(d) ? 'ok' : 'idle';
    if (!OF.away.has(k) && !(OF.hand && (k === 'chief' || k === 'captain'))) setSeat(k, OF.want[k]);
  }
  paintSpots();
  const mk = OF.st.querySelector('.spot[data-k="staffing"] .marks');
  if (mk) mk.innerHTML = hrMarks().map(([c, t]) => `<span class="${c}">${t}</span>`).join('');
}
// 옆 창·대화방 얼굴: tools/office-faces.py 로 만든 자리별 얼굴(faces/<자리>.webp)
// 대화 기록으로도 움직인다(2026-11-21): 비서실장이 담당을 백그라운드로 부르면 o.active 에 잠깐도 안 잡힘(1121-182316 시험)
// → 실행 중 지시의 새 말 중 '비서실장 → 담당' 지시 = 그 자리 작업 중, '담당 보고' = 걸어가 보고
function talkMoves(id) {
  const o = S.orders.find(x => x.id === id), items = S.talks[id] || [];
  const from = OF.seen[id];
  OF.seen[id] = items.length;
  if (from == null || !o || !['running', 'stopping', 'done'].includes(o.status)) return;  // 처음 읽은 기록은 움직이지 않음
  for (const t of items.slice(from)) {
    if (t.kind === 'ask' && t.who === 'claude' && SEAT[t.to] && o.status !== 'done') OF.asked.add(t.to);
    if (t.kind === 'report' && SEAT[t.who] && t.who !== 'claude') { OF.asked.delete(t.who); trip(SEAT[t.who]); }
  }
  renderOffice();
}
// 옆 창·대화방 얼굴: 애니 사무실 고화질 초상화(/static/office-anime/assets/portraits/*.webp, reader↔auditor 배치 일치)
const ANIME_FACE = {
  captain: 'captain', claude: 'claude', finder: 'finder', agy: 'agy',
  'menu-reader': 'auditor', codex: 'inspector', reviewer: 'reader',
  polisher: 'translator', staffing: 'staffing', sorting: 'sorter',
};
const face = id => ANIME_FACE[id] ? `/static/office-anime/assets/portraits/${ANIME_FACE[id]}.webp?v=cap3` : '';
function avatar(id) {
  return face(id) ? `<img class="avatar" src="${face(id)}" alt="">` : `<div class="avatar ph">${esc((M[id]?.name || WHO[id] || id || '?')[0])}</div>`;
}

// ---------------------------------------------------------------- 지시하기 · 결재함 (server.py 의 /api/order*)
// 지시는 이 PC의 Claude Code(claude -p)가 저장소에서 실행한다. 배포·push·삭제는 막혀 있고, 결과는 결재함에 올라온다.
const CHIPS = [
  ['새 가게', '<가게> 사진 수집기로 올렸어. 가게 찾기용(무동의·무료)으로 새 메뉴판 만들어줘.'],
  ['할 일 정리', '남은 할 일(docs/todo.md) 정리하고, 내가 정해야 할 것만 번호 보기로 알려줘.'],
  ['가격 고치기', '<가게> 메뉴 <메뉴이름> 가격을 <가격>으로 고쳐줘.'],
  ['점검', '<가게> 배포 전 점검(check-standard·check-listing·shot)하고 문제만 3줄로 알려줘.'],
];
const ST = { running: ['run', 'b-warn', '실행 중'], stopping: ['run', 'b-warn', '멈추는 중'], done: ['', 'b-ok', '끝남'], fail: ['', 'b-stop', '실패'], stopped: ['', 'b-na', '멈춤'], scheduled: ['sched', 'b-na', '예약'] };
const hm = t => new Date(t * 1000).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
const day = t => new Date(t * 1000).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' });
function orderState(o) {
  if (o.deployState === 'running') return ['run', 'b-warn', '배포 중'];
  if (o.status === 'done' && o.deploy?.length && o.deployState === 'fail') return ['wait', 'b-stop', '배포 멈춤'];
  if (o.status === 'done' && o.deploy?.length && !o.deployState) return ['wait', 'b-warn', '배포 대기'];
  if (o.status === 'done' && o.approval) return ['wait', 'b-warn', '결재 대기'];
  return ST[o.status] || ['', 'b-na', o.status];
}
// 배포가 멈춘 이유(서버 deployErr, 옛 지시는 마지막 '배포 멈춤:' 줄) — 2026-11-07 결재함에 이유가 안 보여 계속 누른 건
function deployErr(o) {
  if (o.deployState !== 'fail') return '';
  if (o.deployErr) return o.deployErr;
  const t = [...o.turns].reverse().find(t => t.by === 'system' && t.text.startsWith('배포 멈춤:'));
  return t ? t.text.split(/\r?\n/)[0].slice(6).trim() :'이유를 못 찾았어요(대화 맨 아래 확인)';
}
function lastText(o) { const t = [...o.turns].reverse().find(t => t.by !== 'me'); return t ? t.text : ''; }
function renderInbox() {
  const wait = S.orders.filter(o => o.status === 'done' && (o.approval || (o.deploy?.length && o.deployState !== 'done')));
  const live = S.orders.filter(o => o.status === 'running' || o.status === 'stopping');
  const sched = S.orders.filter(o => o.status === 'scheduled').sort((a, b) => a.runAt - b.runAt);
  const rest = S.orders.filter(o => !wait.includes(o) && !live.includes(o) && !sched.includes(o)).slice(0, 8);
  $('#inbox-count').textContent = wait.length;
  $('#inbox-count').className = 'badge ' + (wait.length ? 'b-warn' : 'b-na');
  $('#inbox-sum').textContent = [wait.length && `결재 ${wait.length}`, live.length && `실행 중 ${live.length}`, `예약 ${sched.length}`].filter(Boolean).join(' · ');
  if (wait.length && !S.inboxAuto) { S.inboxAuto = true; $('#inbox-box').open = true; }  // 결재할 것이 있으면 처음 한 번 펼침
  const item = o => {
    const [cls, bc, bt] = orderState(o);
    const st = o.steps?.at(-1), now = st ? `${WHO[st.who] || '비서실장'} · ${st.text}` : '시작하는 중…';
    const sub = o.deployState === 'running' ? (o.deployLog?.at(-1) || '배포 시작…') : o.status === 'running' ? now
      : o.status === 'scheduled' ? `${day(o.runAt)} ${hm(o.runAt)} 시작 예정 · ${o.runWhy || ''}${o.waitWhy ? ' · 기다리는 중' : ''}`
      : o.deploy?.length && o.deployState === 'fail' ? '배포 멈춤: ' + deployErr(o)
      : o.deploy?.length && !o.deployState ? '배포 확정 기다림: ' + o.deploy.join(', ') : o.approval ? '결재: ' + o.approval : lastText(o).split('\n')[0];
    return `<button class="ord ${cls}" data-order="${o.id}"><b>${esc(o.title)}</b><p>${esc(sub)}</p>
      <span class="muted"><span class="badge ${bc}">${bt}</span>${hm(o.createdAt)}${o.via === 'phone' ? ' · 폰' : ''}</span></button>`;
  };
  // 예약 칸은 0건이어도 둔다: 예약이 들어갔는지 여기서 바로 확인(2026-11-01 캡틴 결정 '가-1')
  const schedBox = `<h5 class="muted" style="margin:0 0 6px">예약 ${sched.length}건</h5>`
    + (sched.length ? sched.map(item).join('') : '<p class="muted" style="margin:0 0 10px;font-size:12px">예약 없음 — 예약하기를 누르면 여기에 시작 시각과 함께 보여요.</p>');
  $('#inbox').innerHTML = schedBox + ((wait.length || live.length || rest.length)
    ? [...wait, ...live].map(item).join('') + (rest.length ? `<h5 class="muted" style="margin:10px 0 6px">지난 지시</h5>${rest.map(item).join('')}` : '')
    : '<p class="muted">아직 지시가 없습니다. 대화방 아래 칸에 적어 보내면 여기로 보고가 올라옵니다.</p>');
  const busy = live.length > 0;
  $('#order-note').textContent = busy ? '지시를 실행하는 중이에요. 지금 보내기는 끝난 뒤에, 예약은 바로 됩니다.' : '배포·push·삭제는 하지 않고, 끝나면 결재함에 보고가 올라옵니다.';
}
// 언제 실행할지(2026-11-01, 캡틴 결정 '가-1·가-2'): 지금 / 한도 풀리면 / 시각 정해서. p = 'order'(지시창) 또는 'reply'(옆 창)
const whenHtml = p => `<div class="when"><select id="${p}-when" aria-label="언제 실행"><option value="">지금 실행</option><option value="reset">한도 풀리면 실행</option><option value="time">시각 정해서 실행</option></select>
  <input type="datetime-local" id="${p}-at" hidden><small class="muted" id="${p}-hint"></small></div>`;
const localInput = d => new Date(d.getTime() - d.getTimezoneOffset() * 60e3).toISOString().slice(0, 16);
function whenValue(p) {
  const w = $(`#${p}-when`)?.value || '';
  if (w !== 'time') return { when: w || null };
  const v = $(`#${p}-at`).value;
  return v ? { when: Math.round(new Date(v).getTime() / 1000) } : { error: '시작할 시각을 골라 주세요' };
}
async function whenHint(p) {
  const w = $(`#${p}-when`).value, at = $(`#${p}-at`), hint = $(`#${p}-hint`);
  at.hidden = w !== 'time';
  if (w === 'time' && !at.value) { const d = new Date(Date.now() + 3600e3); d.setMinutes(0, 0, 0); at.value = localInput(d); }
  if (p === 'order') $('#order-send').textContent = w ? '예약하기' : '보내기';
  hint.textContent = w ? '대시보드 검은 창이 켜져 있고 PC가 잠들지 않아야 시작돼요.' : '';
  if (w === 'reset') {
    const r = await api('/api/order/when');
    hint.textContent = r.at ? `예상 시작: ${day(r.at)} ${hm(r.at)} (${r.why}) · 대시보드가 켜져 있어야 해요.` : r.error;
  }
}
function renderOrderPanel(oid) {
  const o = S.orders.find(x => x.id === oid);
  if (!o) return;
  const [, bc, bt] = orderState(o);
  const running = o.status === 'running' || o.status === 'stopping';
  const dep = o.deploy?.length ? (o.deployState === 'running'
    ? `<h5>배포 진행</h5><ul class="steps">${(o.deployLog || []).map(s => `<li>${esc(s)}</li>`).join('') || '<li>시작하는 중…</li>'}</ul>`
    : o.deployState === 'done' ? '' : `<div class="reply" id="deploy-box"><h5>배포</h5><p><b>배포할 가게:</b> ${o.deploy.map(s => `${esc(s)}.qrmenuasia.com`).join(', ')}</p>
      ${o.deployState === 'fail' ? `<p class="send-err">지난 배포가 멈췄어요: ${esc(deployErr(o))}<br>이유를 해결한 뒤 다시 누르세요(main이 빠진 것은 이제 서버가 직접 합쳐요).</p>` : ''}
      ${S.vercel ? `<button class="btn approve" id="deploy-go">배포 확정</button>` : '<p class="muted">Vercel 토큰이 아직 없어 배포 버튼이 꺼져 있어요(docs/dashboard.md \'Vercel 토큰 넣기\').</p>'}
      <p class="muted">작업 브랜치를 깃허브에 올리고(main 아님) 그 커밋으로 배포합니다. 가게 찾기용이면 가게 찾기 목록(qrmenu-intro)도 같이 배포해요. 배포 1번마다 Vercel 빌드 비용이 조금 듭니다.</p></div>`) : '';
  const keep = $('#reply-text')?.value || '', keepWhen = $('#reply-when')?.value || '', keepAt = $('#reply-at')?.value || '';
  const oldTalk = $('#panel-talk');  // 대화 칸은 새로 그리지 않고 옮겨 붙인다(펼친 글·스크롤 유지)
  const sched = o.status === 'scheduled';
  const who = t => t.by === 'me' ? (t.approve ? '캡틴 · 확정' : '캡틴') : t.by === 'claude' ? '비서실장 보고' : '알림';
  const workedHtml = (o.worked || []).length
    ? `<div class="worked-row">${o.worked.map(w => `<span class="worked-pill">${avatar(w)}<span>${esc(WHO[w] || M[w]?.name || w)}</span></span>`).join('')}</div>` : '';
  const stepsHtml = (o.steps || []).length
    ? `<details class="steps-box"${running ? ' open' : ' open'}><summary>진행 상황 (${o.steps.length}단계)</summary><ul class="steps">${o.steps.map(s => `<li><b class="who-${esc(s.who || 'claude')}">${esc(WHO[s.who] || s.who || '비서실장')}</b> ${esc(s.text)}</li>`).join('')}</ul></details>`
    : (running ? `<h5>진행 상황</h5><ul class="steps"><li>시작하는 중…</li></ul>` : '');
  $('#panel-body').innerHTML = `<h2>${esc(o.title)}</h2>
    <p class="muted"><span class="badge ${bc}">${bt}</span> ${day(o.createdAt)} ${hm(o.createdAt)} · ${o.via === 'phone' ? '폰에서 지시' : 'PC에서 지시'}${o.argon ? ' · Argon 사용' : ''}${o.tokens ? ` · 토큰 약 ${o.tokens >= 10000 ? Math.round(o.tokens / 10000) + '만' : Math.round(o.tokens / 1000) + '천'}${o.tokensVersion === 3 ? '(담당·다시 읽은 것 포함)' : o.tokensVersion === 2 ? '(담당 몫 빠짐 — 사용량 탭이 맞는 값)' : '(옛 기록: 다시 읽은 것 빠짐)'}` : ''}</p>
    ${workedHtml}
    ${o.sessionId ? `<p class="muted">창 없이 실행돼서 Claude 앱 세션 목록에는 안 보여요. 대화 전체는 ${local() ? '<button class="btn ghost" id="order-open">PC에서 대화 열기</button>' : 'PC 대시보드의 [PC에서 대화 열기]'}로 봅니다.</p>` : ''}
    ${(o.images || []).length ? `<h5>폰 화면 캡처 (로고·간판 확인)</h5><div class="shots">${o.images.map(f => `<a href="/out/${encodeURIComponent(f)}" target="_blank" rel="noopener"><img src="/out/${encodeURIComponent(f)}?t=${Math.round(o.endedAt || 0)}" alt="${esc(f)}"></a>`).join('')}</div>` : ''}
    ${stepsHtml}
    <h5>상세 보고 · 진행 내용</h5>
    ${o.turns.map(t => `<div class="turn ${t.by}"><span class="muted">${who(t)} · ${hm(t.at)}</span>${esc(t.text)}</div>`).join('')}
    ${sched ? '' : `<h5>상세 팀 대화 원문 <small class="muted">누르면 전체 펼침</small></h5><div class="talk" id="panel-talk"></div>`}
    ${sched ? `<div class="reply"><h5>예약</h5><p><b>${day(o.runAt)} ${hm(o.runAt)}</b>에 시작합니다 (${esc(o.runWhy || '')}).</p>
      ${o.waitWhy ? `<p class="muted">기다리는 이유: ${esc(o.waitWhy)}</p>` : ''}
      <p class="muted">대시보드 검은 창이 켜져 있고 PC가 잠들지 않아야 시작돼요. 그 시각에 다른 지시가 실행 중이면 끝난 뒤에 시작해요.</p>
      <button class="btn ghost" id="order-stop">예약 취소</button></div>`
    : running ? `${o.last ? `<div class="turn claude"><span class="muted">비서실장 · 지금 하는 말</span>${esc(o.last)}</div>` : ''}
      <button class="btn ghost" id="order-stop">멈추기</button>` : `
      <div class="reply"><h5>${o.approval ? '결재' : '이어서 시키기'}</h5>
      ${o.approval ? `<p><b>결재할 것:</b> ${esc(o.approval)}</p>` : ''}
      <textarea id="reply-text" placeholder="${o.approval ? '고칠 점·고른 번호를 적고 [수정 요청] · 추천대로면 [확정] · 할 일이 아니면 [닫기]' : '답(예: 가-1) 또는 다음에 시킬 일'}"></textarea>
      ${whenHtml('reply')}
      <div class="act">${o.approval ? '<button class="btn approve" id="order-approve">확정</button>' : ''}
        <button class="btn ${o.approval ? 'ghost' : ''}" id="order-reply">${o.approval ? '수정 요청' : '보내기'}</button>${o.approval || (o.deploy?.length && o.deployState !== 'done') ? '<button class="btn ghost" id="order-close" title="AI 실행·배포 없이 결재만 끕니다">닫기</button>' : ''}</div>
      <p class="send-err" id="reply-err" role="alert"></p>
      <p class="muted">같은 대화를 이어서 실행합니다. 배포는 아래 [배포 확정] 버튼으로만 합니다.</p></div>`}`;
  if (dep) $('#panel-body').insertAdjacentHTML('beforeend', dep);
  if ($('#reply-text')) {
    $('#reply-text').value = keep;
    $('#reply-when').value = keepWhen; $('#reply-at').value = keepAt; $('#reply-at').hidden = keepWhen !== 'time';
  }
  const ph = $('#panel-talk');
  if (ph && oldTalk && oldTalk.dataset.oid === oid) ph.replaceWith(oldTalk);
  refreshTalks();
}
const local = () => ['127.0.0.1', 'localhost'].includes(location.hostname);
async function post(path, body) {
  return fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Dashboard': '1' }, body: JSON.stringify(body) }).then(r => r.json());
}
// 결재를 기다리는 지시가 있을 때 새 지시를 보내면 먼저 묻는다(2026-12-01 캡틴 나-1, 찹스 결재 답이 새 지시로 따로 돌아 가게를 몰랐던 건).
// 서버 /api/order 가 409 + pending 을 주면 → [결재 답으로 보내기(가게별)] / [새 지시로 보내기] / [취소]
function askPending(pending) {
  return new Promise(done => {
    const bg = document.createElement('div');
    bg.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;padding:16px';
    const box = document.createElement('div');
    box.style.cssText = 'background:#fff;color:#0f172a;border-radius:14px;max-width:520px;width:100%;padding:20px;box-shadow:0 20px 50px rgba(0,0,0,.25);font-size:14px;line-height:1.5';
    const h = document.createElement('div');
    h.style.cssText = 'font-weight:700;font-size:16px;margin-bottom:6px';
    h.textContent = '결재를 기다리는 지시가 있어요';
    const p = document.createElement('div');
    p.style.cssText = 'color:#475569;margin-bottom:12px';
    p.textContent = '이 글이 아래 결재에 대한 답이면 그 지시를 골라 주세요. 같은 대화로 이어져서 어느 가게 일인지 압니다.';
    box.append(h, p);
    const btn = (label, sub, val, primary) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.style.cssText = `display:block;width:100%;text-align:left;margin-top:8px;padding:10px 12px;border-radius:10px;cursor:pointer;border:1px solid ${primary ? '#2563eb' : '#cbd5e1'};background:${primary ? '#eff6ff' : '#fff'};color:#0f172a;font:inherit`;
      const t = document.createElement('div'); t.style.fontWeight = '600'; t.textContent = label;
      b.append(t);
      if (sub) { const u = document.createElement('div'); u.style.cssText = 'color:#64748b;font-size:12px;margin-top:2px'; u.textContent = sub; b.append(u); }
      b.onclick = () => { bg.remove(); done(val); };
      box.append(b);
    };
    pending.forEach((o, i) => btn(`결재 답으로 보내기: ${o.title.slice(0, 60)}`, o.approval ? '결재: ' + o.approval.slice(0, 90) : '', o.id, i === 0));
    btn('새 지시로 보내기', '앞 결재와 상관없는 새 일', 'new', false);
    btn('취소', '', null, false);
    bg.onclick = e => { if (e.target === bg) { bg.remove(); done(null); } };
    bg.append(box);
    document.body.append(bg);
  });
}
// 새 지시 보내기(결재 대기 중이면 묻고, 답으로 고르면 /api/order/reply 로 그 대화를 잇는다). 돌려주는 r.reply = 결재 답으로 보냈는지
async function postOrderAsk(body) {
  let r = await post('/api/order', body);
  if (!r.pending) return r;
  const pick = await askPending(r.pending);
  if (pick === null) return { error: '보내지 않았어요(취소)', cancelled: true };
  if (pick === 'new') return post('/api/order', { ...body, asNew: true });
  r = await post('/api/order/reply', { id: pick, text: body.text, approve: false, when: '' });
  return r.error ? r : { ...r, id: pick, reply: true };
}
// 보내기·예약이 안 된 이유는 알림(1.8초)만으로는 놓친다(2026-11-01 9:22 예약 건) → 버튼 아래에 남겨 둔다
function sendErr(p, msg) {
  const el = $(`#${p}-err`);
  if (el) el.textContent = msg ? '안 됐어요: ' + msg : '';
  if (msg) toast(msg);
}
async function sendOrder() {
  const ta = $('#order-text'), text = ta.value.trim();
  if (!text) return sendErr('order', '지시를 적어 주세요');
  if (/<[^>]+>/.test(text)) return sendErr('order', '<가게> 같은 빈칸을 채워 주세요');
  const w = whenValue('order');
  if (w.error) return sendErr('order', w.error);
  $('#order-send').disabled = true;
  const r = await postOrderAsk({ text, when: w.when, argon: $('#order-argon').checked }).catch(() => ({ error: '대시보드 서버에 닿지 않았어요(검은 창이 꺼졌는지 확인)' }));
  $('#order-send').disabled = false;
  if (r.cancelled) return sendErr('order', '');
  if (r.error) return sendErr('order', r.error);
  sendErr('order', '');
  ta.value = '';
  toast(r.reply ? '결재 답으로 보냈습니다. 같은 대화로 이어서 실행해요.' : w.when ? '예약했습니다. 그때 비서실장이 시작해요.' : '지시를 보냈습니다. 비서실장이 실행을 시작해요.');
  $('#order-when').value = ''; $('#order-argon').checked = false; whenHint('order');
  S.talkSel = r.id; $('#talk-pick').dataset.key = '';
  await loadOrders();
}
// 결재 닫기: AI 실행 없이 결재 표시만 끔(토큰 0, 2026-12-01 캡틴 — '중단해'를 적어도 다시 돌아 결재가 되풀이되던 건)
async function closeOrder() {
  const id = S.open.slice(6);
  const r = await post('/api/order/close', { id }).catch(() => ({ error: '대시보드 서버에 닿지 않았어요(검은 창이 꺼졌는지 확인)' }));
  if (r.error) return sendErr('reply', r.error);
  toast('결재를 닫았습니다(AI 실행·배포 없음).');
  await loadOrders();
}
async function replyOrder(approve) {
  const id = S.open.slice(6), text = $('#reply-text')?.value || '';
  const w = whenValue('reply');
  if (w.error) return sendErr('reply', w.error);
  const r = await post('/api/order/reply', { id, text, approve, when: w.when }).catch(() => ({ error: '대시보드 서버에 닿지 않았어요(검은 창이 꺼졌는지 확인)' }));
  if (r.error) return sendErr('reply', r.error);
  $('#reply-text').value = ''; $('#reply-when').value = '';
  toast(w.when ? '예약했습니다. 그때 이어서 실행해요.' : approve ? '확정했습니다. 다음 단계를 진행해요.' : '보냈습니다.');
  loadOrders();
}

// ---------------------------------------------------------------- 브리핑 · 업무 기록
const WHO = { captain: '캡틴', claude: '비서실장', designer: '디자이너', finder: '시각 정보 비서', agy: '메뉴 검사관', 'menu-reader': '자료 해석 비서', codex: '운영 감찰관', reviewer: '데이터 감사관', polisher: '수석 번역관', staffing: '인력 공급팀', sorting: '선별팀' };
// ---------------------------------------------------------------- 팀 대화 (2026-11-01, 캡틴 결정 '나-2'·'다-1')
// server.py 가 실행 기록에서 뽑은 '누가 누구에게 무엇을'(/api/talk). 새로 생긴 말만 받아 아래에 붙인다.
const KIND = { ask: '지시', say: '말', report: '보고', meet: '회의' };
const talkReq = {};
S.talks = {}; S.talkApprox = {};
function msgHtml(t) {
  const to = t.to ? `<span class="to">→ ${esc(WHO[t.to] || t.to)}</span>` : '';
  const long = t.text.length > 280 || t.text.split('\n').length > 6;
  return `<div class="msg k-${t.kind} w-${esc(t.who)}${long ? ' long' : ''}"><div class="mh"><b class="who-${esc(t.who)}">${esc(WHO[t.who] || t.who)}</b>${to}<span class="kind">${KIND[t.kind] || ''}</span><time>${hm(t.at)}</time></div><div class="mb">${esc(t.text)}</div></div>`;
}
async function fetchTalk(id) {
  const have = S.talks[id], o = S.orders.find(x => x.id === id);
  const from = have?.length ? have.at(-1).i + 1 : 0;
  const live = o && (o.status === 'running' || o.status === 'stopping');
  if (have && !live && (o?.talkLast ?? -1) < from) return;  // 새 말 없음
  const r = await api(`/api/talk?id=${encodeURIComponent(id)}&from=${from}`);
  S.talks[id] = (S.talks[id] || []).concat(r.items || []);
  S.talkApprox[id] = r.approx;
}
const loadTalk = id => talkReq[id] ||= fetchTalk(id).catch(() => {}).finally(() => delete talkReq[id]);
// 대화방(2026-11-23 캡틴 요청): 딱딱한 문서·기술 보고 대신 실제 사람들이 카톡으로 주고받는 자연스러운 말투로 변환 (원문은 [원문 보기] 또는 상단 [자세히]에서 확인)
function toHumanChat(t) {
  const raw = String(t.text || '').trim();
  if (!raw) return { short: '', hasMore: false };
  const s = raw.replace(/\r/g, '');

  // 캡틴 지시: 긴 시스템 안내 괄호만 정리
  if (t.who === 'captain') {
    const clean = s.replace(/\s*\(대시보드\s*'줄 세우기'로 보낸 지시야[\s\S]*?\)\s*/g, '').replace(/드라이브\s*QR메뉴판\/([^\s]+)\s*폴더에/g, '$1').trim();
    const short = clean.length > 120 ? clean.slice(0, 118).trim() + '…' : clean;
    return { short, hasMore: short !== raw };
  }

  // 비서실장 -> 담당자 지시(ask)
  if (t.kind === 'ask' && t.who === 'claude') {
    if (t.to === 'agy') return { short: '메뉴 검사관님, 또렷한 메뉴판 사진 골랐어요! 메뉴랑 가격 좀 꼼꼼히 읽어주세요 😊', hasMore: true };
    if (t.to === 'menu-reader') return { short: '자료 해석 비서님, 메뉴판 사진 보냈어요! 메뉴 이름이랑 가격표 정리 부탁해요.', hasMore: true };
    if (t.to === 'finder') return { short: '시각 정보 비서님, 드라이브에서 먹음직스러운 요리 사진 골라주실래요? 📸', hasMore: true };
    if (t.to === 'codex') return { short: '운영 감찰관님, 메뉴판 가격 한 번 더 교차 확인 부탁드려요!', hasMore: true };
    if (t.to === 'polisher') return { short: '수석 번역관님, 메뉴판 번역이랑 문구 자연스럽게 다듬어 주세요!', hasMore: true };
    if (t.to === 'designer') return { short: '디자이너님, 가게 간판 분위기에 맞춰서 메뉴판 화면 예쁘게 꾸며 주세요 ✨', hasMore: true };
    if (t.to === 'reviewer') return { short: '데이터 감사관님, 배포 전에 문제없는지 마지막으로 쭉 점검 부탁드려요!', hasMore: true };
  }

  // 담당자 보고(report)
  if (t.kind === 'report') {
    if (t.who === 'agy' || t.who === 'menu-reader') {
      const m = s.match(/총\s*(\d+)\s*개\s*메뉴/);
      return { short: m ? `메뉴판 다 읽어봤어요! 총 ${m[1]}개 메뉴랑 가격 정리해서 보내드렸습니다 👍` : '메뉴판 사진 다 읽고 가격 정리 끝냈어요! 확인해 보세요 👍', hasMore: true };
    }
    if (t.who === 'codex') return { short: '옛날 메뉴판이랑 새 메뉴판 대조 끝났어요! 최신 가격으로 확인해 드렸습니다 👍', hasMore: true };
    if (t.who === 'finder') return { short: '요리 사진 예쁜 걸로 싹 골라놨어요! 확인해 보세요 📸', hasMore: true };
    if (t.who === 'polisher') return { short: '번역이랑 메뉴판 문구 다 자연스럽게 다듬어 놓았습니다!', hasMore: true };
    if (t.who === 'designer') return { short: '가게 간판 느낌 살려서 메뉴판 디자인 예쁘게 끝냈어요 ✨', hasMore: true };
    if (t.who === 'reviewer') {
      const ok = /막을\s*문제.*못\s*찾|문제\s*없|통과/.test(s) && !/막을\s*문제\s*\d+건/.test(s);
      return { short: ok ? '마지막 점검 다 돌렸는데 배포 막을 문제 하나도 없어요! 통과입니다 ✅' : '마지막 점검 마쳤어요! 확인할 부분이 있어서 자세히 쪽에 정리해 뒀어요.', hasMore: true };
    }
    if (t.who === 'claude') {
      if (/담당 알림이 오면|대기 중/.test(s)) return { short: '담당자들 답변 기다리고 있어요, 오면 바로 이어서 할게요!', hasMore: raw.length > 45 };
      if (/배포만 남았|점검은 전부 통과/.test(s)) {
        const shop = s.match(/^([가-힣A-Za-z0-9\s]{2,14}?)\s*(?:가게|메뉴판)/)?.[1]?.trim();
        return { short: shop ? `캡틴, ${shop} 메뉴판 다 만들었어요! 점검도 전부 통과해서 배포만 하시면 됩니다 🎉` : '캡틴, 메뉴판 다 만들었어요! 점검도 전부 통과해서 배포만 하시면 됩니다 🎉', hasMore: true };
      }
      if (/결재|어떻게 할까요/.test(s)) return { short: '캡틴, 작업 내용 정리해서 올렸어요! [자세히] 눌러서 확인해 주세요 😊', hasMore: true };
    }
  }

  // 비서실장·직원 중간 혼잣말/진행 말(say)
  if (/기획서 읽음|절차 문서를 읽/.test(s)) return { short: '네 캡틴! 바로 시작할게요 😊', hasMore: true }; // 모든 지시에 나와서 '새 가게'는 뺌(2026-12-01 개선 의견 지시에도 '새 가게 작업'이라 나온 건)
  if (/Sheet 이미지를|모음을 보고|모음 이미지/.test(s)) return { short: '먼저 사진들 쭉 훑어보고 어떤 게 메뉴판인지 고르고 있어요!', hasMore: true };
  if (/가장 또렷한|안티그래비티\(/.test(s)) return { short: '제일 잘 보이는 메뉴판 사진 골라서 메뉴 검사관님께 맡길게요.', hasMore: true };
  if (/직접 대조|직접 확인/.test(s)) return { short: '가격이 조금 다른 부분이 있어서 제가 사진 한 번 더 확인해 볼게요!', hasMore: true };
  if (/요리 사진 후보|한 장으로 모아/.test(s)) return { short: '최신 가격 확인 끝! 이제 먹음직스러운 요리 사진 골라볼게요 📸', hasMore: true };
  if (/사진을 고르고|가게를 만듭니다/.test(s)) return { short: '사진도 다 골랐어요! 이제 메뉴판 틀 만들어 볼게요.', hasMore: true };
  if (/menu\.js|번역·꾸미기는 담당/.test(s)) return { short: '기본 메뉴 데이터 먼저 채웠고, 번역이랑 디자인 팀에 바로 넘길게요!', hasMore: true };
  if (/등록 정보를 준비|지역·분류 값을/.test(s)) return { short: '팀원들 작업하는 동안 가게 등록 정보도 미리 챙겨둘게요.', hasMore: true };
  if (/완료를 기다립니다|결과를 기다립니다|대기 중/.test(s)) return { short: '팀원들 작업 끝날 때까지 잠깐 기다리고 있어요!', hasMore: true };
  if (/polisher 보고를 받|번역은 자연스럽/.test(s)) return { short: '번역 쪽은 깔끔하게 잘 나왔네요! 다음 단계 이어서 볼게요.', hasMore: true };
  if (/Both done|Verify the file/.test(s)) return { short: '번역이랑 디자인 둘 다 끝났네요! 잘 합쳐졌는지 확인하고 등록할게요.', hasMore: true };
  if (/QR/.test(s)) return { short: 'QR 코드도 정상으로 스캔되는지 확인했어요! 이상 없네요 👍', hasMore: true };
  if (/reviewer 결과.*문제 없음|커밋 직전 점검/.test(s)) return { short: '감사관님 통과 확인! 이제 최종 저장하고 캡틴께 보고 올릴게요 🙌', hasMore: true };
  if (/잘 나왔습니다\. 보고합니다/.test(s)) return { short: '디자인 예쁘게 잘 나왔어요! 바로 보고드릴게요 ✨', hasMore: false };

  // 일반 폴백: 마크다운·파일경로·코드 기호 벗기고 1~2문장 대화체로 정리
  const stripped = s
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[`*_#>]+/g, '')
    .replace(/[A-Za-z]:\\[^\s,)]+/g, '파일')
    .replace(/\n+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
  const short = stripped.length > 95 ? stripped.slice(0, 93).trim() + '…' : stripped;
  return { short, hasMore: short !== raw || raw.length > 95 };
}
function chatHtml(t) {
  const me = t.who === 'captain';
  const to = t.to && t.to !== 'captain' ? ` <span class="to">→ ${esc(WHO[t.to] || t.to)}</span>` : '';
  const kind = t.kind === 'report' || t.kind === 'meet' ? `<span class="kind">${KIND[t.kind]}</span>` : '';
  const { short, hasMore } = toHumanChat(t);
  const moreBtn = hasMore ? `<button type="button" class="raw-btn">원문 보기</button><div class="raw" hidden>${esc(t.text)}</div>` : '';
  const tx = `<div class="tx">${esc(short)}${moreBtn}</div>`;
  return me ? `<div class="cm me"><div>${tx}</div><time>${hm(t.at)}</time></div>`
    : `<div class="cm k-${t.kind}">${avatar(t.who)}<div class="cb"><div class="nm">${esc(WHO[t.who] || t.who)}${to}${kind}</div>${tx}</div><time>${hm(t.at)}</time></div>`;
}
// 대화방 위 띠: 지금 보는 지시의 상태 + 멈추기·결재하기·자세히
function renderChatBar(fid) {
  const o = S.orders.find(x => x.id === fid), bar = $('#chat-bar');
  if (!o) { bar.innerHTML = ''; return; }
  const [, bc, bt] = orderState(o), running = o.status === 'running' || o.status === 'stopping';
  const wait = o.status === 'done' && (o.approval || (o.deploy?.length && o.deployState !== 'done'));
  const html = `<span class="badge ${bc}">${bt}</span><b title="${esc(o.title)}">${esc(o.title)}</b>
    ${running && o.status === 'running' ? '<button class="btn ghost" id="chat-stop">멈추기</button>' : ''}
    <button class="btn ${wait ? 'approve' : 'ghost'}" data-order="${o.id}">${wait ? '결재하기' : '자세히'}</button>`;
  if (bar.dataset.html !== html) { bar.dataset.html = html; bar.innerHTML = html; }
}
function paintTalk(box, id, fmt = msgHtml) {
  const items = S.talks[id] || [];
  if (box.dataset.oid !== id) { box.dataset.oid = id; box.dataset.n = '0'; box.innerHTML = ''; }
  const n = +box.dataset.n;
  if (!items.length) {
    const o = S.orders.find(x => x.id === id), first = o?.turns?.find(t => t.by === 'me');
    const wait = '<p class="muted empty">아직 대화가 없습니다. 지시가 실행되면 비서실장과 담당이 주고받는 말이 여기에 실시간으로 올라옵니다.</p>';
    box.innerHTML = fmt === chatHtml && first ? chatHtml({ who: 'captain', text: first.text, at: first.at, kind: 'ask' })
      + (o.status === 'running' ? '<p class="muted empty">비서실장이 지시를 읽는 중…</p>' : '') : wait;
    return;
  }
  if (items.length <= n) return;
  const stick = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
  if (!n) box.innerHTML = '';
  box.insertAdjacentHTML('beforeend', items.slice(n).map(fmt).join(''));
  box.dataset.n = String(items.length);
  if (stick || !n) box.scrollTop = box.scrollHeight;
}
// 탭에서 볼 지시: 캡틴이 고른 것 → 실행 중인 것 → 가장 최근 것
function talkFocus() {
  if (S.talkSel && S.orders.some(o => o.id === S.talkSel)) return S.talkSel;
  return (S.orders.find(o => o.status === 'running' || o.status === 'stopping') || S.orders.find(o => o.status !== 'scheduled'))?.id;
}
function renderTalkPick(fid) {
  const list = S.orders.filter(o => o.status !== 'scheduled').slice(0, 15);
  const key = list.map(o => o.id + o.status).join() + fid;
  const sel = $('#talk-pick');
  if (sel.dataset.key !== key) {
    sel.innerHTML = list.map(o => `<option value="${o.id}"${o.id === fid ? ' selected' : ''}>${hm(o.createdAt)} · ${esc(o.title)}${o.status === 'running' ? ' (실행 중)' : ''}</option>`).join('');
    sel.dataset.key = key;
  }
}
async function refreshTalks() {
  const tabOn = true;  // 대화방은 늘 보인다(2026-11-21)
  const pid = S.open?.startsWith('order:') ? S.open.slice(6) : null;
  const fid = talkFocus();
  if (tabOn) renderTalkPick(fid);
  await Promise.all([tabOn && fid, pid].filter(Boolean).map(loadTalk));
  if (tabOn && fid) {
    paintTalk($('#chat-msgs'), fid, chatHtml);
    talkMoves(fid);
    const o = S.orders.find(x => x.id === fid);
    $('#talk-note').textContent = (o?.status === 'running' ? '실시간 · ' : '') + (S.talkApprox[fid] ? '옛 기록에서 되살림(시각은 대략) · ' : '')
      + `기록 파일: dashboard/orders/${fid}-대화.md`;
  }
  renderChatBar(fid);
  if (pid && $('#panel-talk')) paintTalk($('#panel-talk'), pid);
}
function renderFeed() {
  let last = '';
  $('#feed').innerHTML = S.feed.map(i => {
    const d = day(i.at), head = d !== last ? `<li class="day">${d}</li>` : '';
    last = d;
    const click = i.kind === 'order' ? ` data-order="${i.ref}" style="cursor:pointer"` : '';
    return `${head}<li class="k-${i.kind}"${click}><time>${hm(i.at)}</time><span><span class="who">${esc(WHO[i.who] || i.who)}</span>${esc(i.text)}</span></li>`;
  }).join('') || '<li class="muted">기록 없음</li>';
}
async function loadBrief() {
  const b = await api('/api/brief');
  $('#brief').innerHTML = b.lines.map(l => `<li>${esc(l)}</li>`).join('');
  $('#brief-at').textContent = b.at + ' 기준';
}
async function loadFeed() {
  try { S.feed = (await api('/api/activity')).items; renderFeed(); }
  catch { $('#feed').innerHTML = '<li class="muted">업무 기록을 못 읽었어요. 대시보드를 다시 켜면 나아질 수 있어요(start-dashboard.bat).</li>'; }
}
// ---------------------------------------------------------------- PC 브라우저 알림·딩동 소리 + 휴대폰 텔레그램 설정 (2026-11-22 캡틴 '가-1')
const prevOrdMap = {};
S.notify = null;
function playChime(isFail = false) {
  if (localStorage.getItem('jinwoo_pc_sound') === '0') return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ac = new AC();
    const notes = isFail ? [440, 330] : [587.33, 880];
    notes.forEach((freq, i) => {
      const osc = ac.createOscillator(), g = ac.createGain();
      osc.type = 'sine'; osc.frequency.value = freq;
      const t0 = ac.currentTime + i * 0.16;
      g.gain.setValueAtTime(0.001, t0);
      g.gain.exponentialRampToValueAtTime(0.18, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.34);
      osc.connect(g); g.connect(ac.destination);
      osc.start(t0); osc.stop(t0 + 0.36);
    });
  } catch {}
}
function firePcNotify(title, body, orderId) {
  playChime(title.includes('중단') || title.includes('실패') || title.includes('멈춤'));
  if (localStorage.getItem('jinwoo_pc_notify') === '0') return;
  if ('Notification' in window && Notification.permission === 'granted') {
    try {
      const n = new Notification(title, { body });
      n.onclick = () => { window.focus(); if (orderId) openPanel('order:' + orderId); n.close(); };
    } catch {}
  }
}
function checkOrderNotifications(orders) {
  const firstRun = Object.keys(prevOrdMap).length === 0;
  for (const o of orders) {
    const p = prevOrdMap[o.id];
    if (!firstRun && p) {
      const wasRun = (p.status === 'running' || p.status === 'stopping');
      if (wasRun && o.status === 'done') {
        const head = o.deploy?.length ? `🚀 [배포 대기] ${o.title}` : o.approval ? `🙋 [결재 대기] ${o.title}` : `✅ [업무 완료] ${o.title}`;
        firePcNotify(head, lastText(o).split('\n')[0] || '결재함에서 결과를 확인해 주세요.', o.id);
      } else if (wasRun && o.status === 'fail') {
        firePcNotify(`⚠️ [업무 중단·실패] ${o.title}`, lastText(o).split('\n')[0] || '오류 또는 한도로 중단되었습니다.', o.id);
      } else if (wasRun && o.status === 'stopped') {
        firePcNotify(`⏹️ [업무 중지됨] ${o.title}`, '요청에 따라 작업을 멈췄습니다.', o.id);
      }
      if (p.deployState === 'running' && o.deployState === 'done') {
        firePcNotify(`🎉 [배포 완료] ${(o.deploy || []).join(', ') || o.title}`, '손님 주소가 열리는 것까지 확인했습니다.', o.id);
      } else if (p.deployState === 'running' && o.deployState === 'fail') {
        firePcNotify(`⚠️ [배포 멈춤] ${o.title}`, deployErr(o), o.id);
      }
    }
    prevOrdMap[o.id] = { status: o.status, deployState: o.deployState };
  }
}
async function loadNotifyStatus() {
  try { S.notify = await api('/api/notify'); } catch { S.notify = null; }
  const btn = $('#notify-btn');
  if (btn) {
    const on = !!(S.notify?.configured && S.notify?.enabled);
    btn.classList.toggle('on', on);
    btn.textContent = on ? '🔔 알림 켜짐' : '🔔 알림';
  }
}
function renderNotifyPanel() {
  const n = S.notify || {};
  const pcSound = localStorage.getItem('jinwoo_pc_sound') !== '0';
  const pcPop = localStorage.getItem('jinwoo_pc_notify') !== '0';
  const perm = ('Notification' in window) ? Notification.permission : 'unsupported';
  const permBadge = perm === 'granted' ? '<span class="badge b-ok">허용됨</span>'
    : perm === 'denied' ? '<span class="badge b-stop">차단됨(브라우저 주소창에서 허용)</span>'
    : '<span class="badge b-na">권한 요청 필요</span>';
  const tgBadge = (n.configured && n.enabled) ? '<span class="badge b-ok">연결됨</span>'
    : n.configured ? '<span class="badge b-na">일시 꺼짐</span>' : '<span class="badge b-warn">연결 필요</span>';
  const defaultDash = location.origin.includes('127.0.0.1') ? '' : location.origin;

  $('#panel-body').innerHTML = `
    <h2>🔔 PC · 휴대폰 알림 설정</h2>
    <p class="muted">업무 지시가 <b>완료·실패·중단·결재 대기</b> 상태가 되면 바로 알려드립니다.</p>

    <div class="ntf-box">
      <h4>💻 PC 알림 (브라우저 팝업 + 딩동 소리) ${permBadge}</h4>
      <div class="ntf-row">
        <label><input type="checkbox" id="ntf-pc-sound" ${pcSound ? 'checked' : ''}> 딩동 소리 켜기</label>
        <label><input type="checkbox" id="ntf-pc-pop" ${pcPop ? 'checked' : ''}> 윈도우 팝업 켜기</label>
      </div>
      <div class="ntf-row">
        ${perm !== 'granted' && perm !== 'unsupported' ? '<button class="btn" id="ntf-pc-perm">브라우저 알림 허용하기</button>' : ''}
        <button class="btn ghost" id="ntf-pc-test">🔊 PC 알림 테스트</button>
      </div>
    </div>

    <div class="ntf-box">
      <h4>📱 휴대폰 알림 (텔레그램 봇 · 무료) ${tgBadge}</h4>
      <p class="muted" style="margin:0 0 6px">휴대폰 화면이 꺼져 있어도 카톡처럼 바로 푸시 알림이 옵니다.</p>
      <ol class="ntf-steps">
        <li>텔레그램에서 <code>@BotFather</code> 검색 → <code>/newbot</code> 보내고 봇 이름 정하기 → 받은 <b>토큰</b> 복사</li>
        <li>방금 만든 <b>내 봇 대화방</b>을 열어 <code>시작</code>(또는 아무 말) 한 번 보내기</li>
        <li>아래 칸에 토큰을 붙여 넣고 <b>[연결하고 테스트 보내기]</b> 클릭 (Chat ID는 자동 인식!)</li>
      </ol>
      <label class="muted">텔레그램 봇 토큰 ${n.hasToken ? '(이미 저장됨 — 바꿀 때만 입력)' : ''}</label>
      <input class="ntf-in" id="ntf-tg-token" type="password" placeholder="${n.hasToken ? '저장된 토큰 사용 중' : '예: 123456789:AAH...'}">
      <label class="muted">대시보드 휴대폰 주소 (선택 — 알림 메시지에 바로가기 링크 표시)</label>
      <input class="ntf-in" id="ntf-tg-url" type="text" value="${esc(n.dashUrl || defaultDash)}" placeholder="예: http://100.x.x.x:8900">
      <div class="ntf-row">
        <label><input type="checkbox" id="ntf-tg-en" ${n.enabled !== false ? 'checked' : ''}> 텔레그램 알림 사용</label>
        ${n.chatId ? `<span class="muted">연결된 채팅: <code>${esc(n.chatId)}</code></span>` : ''}
      </div>
      <div class="ntf-row">
        <button class="btn" id="ntf-tg-save">연결하고 테스트 보내기</button>
        ${n.configured ? '<button class="btn ghost" id="ntf-tg-test">📱 테스트 알림 보내기</button>' : ''}
      </div>
      <p class="send-err" id="ntf-err" role="alert">${esc(n.lastError || '')}</p>
      ${n.lastSentAt ? `<p class="muted" style="margin:6px 0 0">마지막 발송: ${hm(n.lastSentAt)}</p>` : ''}
    </div>`;
}

let ordTimer, wasRunning = false;
async function loadOrders() {
  const r = await api('/api/orders');
  S.orders = r.orders; S.vercel = r.vercel;
  checkOrderNotifications(S.orders);
  // 서버 파이썬 코드가 켠 뒤 바뀌었으면 '다시 켜야 적용' 경고(2026-11-07 안동곱창·육대장 건)
  $('#code-warn').textContent = r.codeChanged?.length ? `대시보드 코드가 바뀌었어요(${r.codeChanged.join(', ')}) — 다시 켜야 적용돼요(start-dashboard.bat)` : '';
  const running = S.orders.some(o => o.status === 'running' || o.status === 'stopping' || o.deployState === 'running');
  renderInbox(); renderOffice(); renderCounts();
  if (S.open?.startsWith('order:')) renderOrderPanel(S.open.slice(6)); else refreshTalks();
  $('#talk-live').textContent = S.orders.some(o => o.status === 'running') ? '●' : '';
  if (wasRunning && !running) { loadFeed(); loadBrief(); S.usage = null; if (!$('#tab-usage').hidden) loadUsage(); toast('지시 실행이 끝났습니다. 결재함을 확인하세요.'); }
  wasRunning = running;
  clearTimeout(ordTimer);
  ordTimer = setTimeout(loadOrders, running ? 2500 : 15000);
}

const tok = n => n >= 10000 ? Math.round(n / 10000).toLocaleString('ko-KR') + '만' : n >= 1000 ? Math.round(n / 1000) + '천' : String(n || 0);

// ---------------------------------------------------------------- 사용량 탭 (2026-11-10, 캡틴 결정 '나-1')
// 지시별 토큰(다시 읽은 것·담당 몫 포함)·걸린 시간·막힌 명령 수. 실행 기록에서 계산해 추가 토큰이 들지 않는다(/api/usage).
const MODEL_COLOR = { opus: '#6a4cf0', sonnet: '#2f6fec', haiku: '#1f9d63', fable: '#c46a00' };
function renderUsage() {
  const u = S.usage, box = $('#tab-usage');
  if (!u) { box.innerHTML = '<p class="muted">실행 기록을 읽는 중…</p>'; return; }
  if (!u.rows.length) { box.innerHTML = '<p class="muted">아직 지시 기록이 없습니다.</p>'; return; }
  const max = Math.max(...u.rows.map(r => r.total), 1);
  const stName = { done: '끝남', fail: '실패', stopped: '멈춤', running: '실행 중', stopping: '멈추는 중', scheduled: '예약' };
  box.innerHTML = `<div class="hr-kpi"><div><small>최근 7일 합계</small><b>${tok(u.week)}</b><span>대시보드 지시만 (Claude 앱에서 쓴 양은 빠짐)</span></div>
      <div><small>가게 한 곳 평균</small><b>${u.shopAvg ? tok(u.shopAvg) : '–'}</b><span>끝난 가게 지시 ${u.shopCount}건</span></div>
      <div><small>가장 큰 지시</small><b>${tok(max)}</b><span>${esc(u.rows.find(r => r.total === max)?.title.slice(0, 18) || '')}</span></div></div>
    <p class="muted">합계 = 비서실장 + 담당, 다시 읽은 것(cache read)까지 포함. 막대 색: <i class="lg" style="background:${MODEL_COLOR.opus}"></i>opus <i class="lg" style="background:${MODEL_COLOR.sonnet}"></i>sonnet <i class="lg" style="background:${MODEL_COLOR.haiku}"></i>haiku · 담당별 숫자는 대략(다시 읽은 것 빠짐). 안티그래비티(agy)는 제미나이 한도라 횟수만 셉니다.</p>`
    + u.rows.map(r => {
      const ms = Object.entries(r.models).sort((a, b) => b[1] - a[1]);
      const bar = ms.length ? ms.map(([m, n]) => `<i style="width:${n / max * 100}%;background:${MODEL_COLOR[m] || '#8a94a6'}" title="${esc(m)} ${tok(n)}"></i>`).join('')
        : `<i style="width:${r.total / max * 100}%;background:#8a94a6"></i>`;
      const parts = ms.map(([m, n]) => `${m === r.main ? '비서실장(' + esc(m) + ')' : '담당 ' + esc(m)} ${tok(n)}`);
      const ag = Object.entries(r.agents).sort((a, b) => b[1] - a[1]).map(([a, n]) => `${esc(WHO[a] || a)} ${tok(n)}`);
      return `<div class="use" data-order="${esc(r.id)}"><div class="uh"><b>${esc(r.title)}</b><span class="muted">${day(r.at)} ${hm(r.at)} · ${stName[r.status] || esc(r.status)}</span><strong>${tok(r.total)}</strong></div>
        <div class="ubar">${bar}</div>
        <div class="um">${parts.length ? `<span>${parts.join(' · ')}</span>` : '<span>옛 기록(모델별 숫자 없음)</span>'}<span>${r.minutes}분</span>${r.denied ? `<span class="bad">막힌 명령 ${r.denied}번</span>` : ''}<span>이미지 직접 봄 ${r.images}번</span>${r.agy ? `<span>agy ${r.agy}번</span>` : ''}</div>
        ${ag.length ? `<div class="um sub"><span>담당별(대략): ${ag.join(' · ')}</span></div>` : ''}</div>`;
    }).join('');
}
async function loadUsage() {
  if (!S.usage) renderUsage();
  try { S.usage = await api('/api/usage'); } catch { return; }
  renderUsage();
}

// ---------------------------------------------------------------- 할당량
const level = p => p >= 98 ? ['stop', 'b-stop', '새 일 금지'] : p >= 80 ? ['warn', 'b-warn', '조심'] : ['', 'b-ok', '여유'];
function dur(sec) {
  if (sec == null) return '';
  const d = Math.floor(sec / 86400), h = Math.floor(sec % 86400 / 3600), m = Math.floor(sec % 3600 / 60);
  return d ? `${d}일 ${h}시간` : h ? `${h}시간 ${m}분` : `${m}분`;
}
function ago(iso) {
  if (!iso) return '';
  const m = Math.round((Date.now() - new Date(iso)) / 60000);
  return m < 1 ? '방금 확인' : m < 60 ? `${m}분 전 기록` : m < 1440 ? `${Math.round(m / 60)}시간 전 기록` : `${Math.round(m / 1440)}일 전 기록`;
}
function quotaCard(key) {
  const q = S.quota?.[key];
  if (!q) return '';
  const title = q.name;
  if (q.status !== 'ok') {
    return `<div class="q na"><h3><i class="dot"></i>${esc(title)}<span class="badge b-na">확인 불가</span></h3>
      <div class="row"><span class="chip">기록 없음</span><div class="track"><div class="fill" style="width:0"></div></div><b>-</b><span class="rst">아래 '확인하는 법'</span></div>
      <details><summary>확인하는 법</summary>${esc(q.how)}</details></div>`;
  }
  const worst = Math.max(0, ...q.bars.filter(b => !b.spare).map(b => b.used));  // 예비(Argon)는 카드 경고에서 뺌(2026-11-03 '라-1')
  const [lvl, bc, bt] = level(worst);
  return `<div class="q ${lvl}"><h3><i class="dot"></i>${esc(title)}${q.plan ? ` <small class="muted">${esc(q.plan)}</small>` : ''}<span class="badge ${bc}">${bt}</span><span class="when">${ago(q.recordedAt)}</span></h3>
    ${q.bars.map(b => { const [lv] = level(b.used); return `<div class="row ${lv}"><span class="chip">${esc(b.label)}${b.spare ? ' · 예비' : ''}</span>
      <div class="track"><div class="fill" style="width:${Math.max(1, Math.min(100, b.used))}%"></div></div>
      <b>${b.used}% 사용</b><span class="rst">${b.stale ? '기록 뒤 초기화됨' : '초기화까지 ' + dur(b.resetIn)}</span></div>`; }).join('')}
    <div class="src" title="${esc(q.source)}">출처: ${esc(q.source)}${q.note ? ' · ' + esc(q.note) : ''}</div></div>`;
}
// 2026-11-22 캡틴 '가-1·나-1': Gemini·안티그래비티 칸은 앱 업데이트로 읽을 수 없어 화면에서 뺐다(서버 계산은 그대로).
// Claude만 맨 위 막대 오른쪽에 작은 알약으로 보이고, 누르면 원래 카드가 펼쳐진다.
function renderQuota() {
  const box = $('#quota'), q = S.quota?.claude;
  if (!q) { box.innerHTML = ''; return; }
  const wasOpen = box.open;
  let pill;
  if (q.status !== 'ok') pill = '<span class="qn">Claude</span><span class="muted">확인 불가</span>';
  else {
    const worst = Math.max(0, ...q.bars.filter(b => !b.spare).map(b => b.used));
    pill = `<i class="dot"></i><span class="qn">Claude</span>` + q.bars.filter(b => !b.spare).map(b => {
      const [lv] = level(b.used);
      return `<span class="qb ${lv}">${esc(b.label)}<span class="mt"><span style="width:${Math.max(2, Math.min(100, b.used))}%"></span></span><b>${b.used}%</b></span>`;
    }).join('');
    box.className = 'qmini ' + level(worst)[0];
  }
  box.innerHTML = `<summary title="눌러서 자세히">${pill}</summary><div class="qpop">${quotaCard('claude')}</div>`;
  box.open = wasOpen;
}

// ---------------------------------------------------------------- 탭
// 할 일 수 = docs/todo.md 의 '- **…**' 줄 수 (한 줄 안의 문장 수가 아님)
function todoFor(id) { return S.todo.filter(g => g.shop === id).length; }
function renderStores() {
  const q = S.q.trim().toLowerCase();
  // 커밋 안 한 가게 먼저, 그다음 마지막 커밋 시각 순 (파일 시각은 브랜치를 바꾸면 전부 새로 찍혀서 안 씀)
  const all = S.stores.filter(s => (!S.kind || s.kind === S.kind) && (!q || (s.name + s.sub + s.id).toLowerCase().includes(q)))
    .sort((a, b) => (b.dirty - a.dirty) || (b.lastCommit || '').localeCompare(a.lastCommit || ''));
  // 처음엔 최근 수정한 12곳만 (사용자 요청 2026-10-27: 너무 많이 나옴)
  const list = S.all || q ? all : all.slice(0, 12);
  $('#more').hidden = list.length === all.length && !S.all;
  $('#more').textContent = S.all ? '최근 12곳만 보기' : `전체 ${all.length}곳 보기`;
  $('#stores').innerHTML = list.map(s => {
    const k = s.kind === 'full' ? '<span class="badge b-full">정식</span>' : s.kind === 'listing' ? '<span class="badge b-list">가게 찾기용</span>' : '<span class="badge b-na">종류 미정</span>';
    const t = todoFor(s.id);
    return `<article class="sc"><div class="ph" ${s.demo ? `style="background-image:url('/demo/${s.id}')"` : ''}>${k}</div><div class="bd">
      <b>${esc(s.name)}</b><a href="${s.url}" target="_blank" rel="noopener">${s.id}.qrmenuasia.com</a>
      <div class="meta"><span>메뉴 ${s.menuItems}</span><span>사진 ${s.photos}</span>${t ? `<span>할 일 ${t}</span>` : ''}</div>
      <div class="meta">${s.dirty ? '<span>커밋 안 한 수정 있음</span>' : ''}<span>수정 ${esc(s.lastCommit || '-')}</span>${s.inStores ? '' : '<span>가게 찾기 목록에 없음</span>'}</div></div></article>`;
  }).join('') || '<p class="muted">맞는 가게가 없습니다.</p>';
}
function renderTodo() {
  const name = id => S.stores.find(s => s.id === id)?.name;
  $('#tab-todo').innerHTML = `<p class="muted">출처: docs/todo.md (${S.todo.length}묶음). 해결되면 그 파일에서 지웁니다.</p>` +
    S.todo.map(g => `<div class="box"><h3>${esc(g.title)}${g.shop ? `<a class="muted" href="https://${g.shop}.qrmenuasia.com" target="_blank" rel="noopener">${esc(name(g.shop) || g.shop)}</a>` : '<span class="badge b-na">공통</span>'}${g.note ? `<span class="muted">${esc(g.note)}</span>` : ''}</h3>
      <ul>${g.items.map(i => `<li>${esc(i.replace(/\*\*/g, ''))}</li>`).join('')}</ul></div>`).join('');
}
// 방문 기록 탭 = 위: 오늘 상세(30분마다, dashboard/visits.py) / 아래: 최근 30일 표(예전 그대로) — 2026-11-24 캡틴 나-1
function vtHtml() {
  const t = S.vt;
  if (!t) return '<div class="box"><h3>오늘 방문 현황</h3><p class="muted">읽는 중…</p></div>';
  if (t.error && !t.date) return `<div class="box"><h3>오늘 방문 현황 <span class="badge b-na">못 읽음</span></h3><p>${esc(t.error)}</p></div>`;
  const days = (t.days || []).slice().reverse();
  const pick = `<select id="vt-date" title="날짜 고르기">${(days.includes(t.date) ? days : [t.date, ...days]).map(d => `<option value="${d}"${d === t.date ? ' selected' : ''}>${d}</option>`).join('')}</select>`;
  const head = `<div class="vt-top"><h3>📊 방문 현황 담당(선별팀 팀장) 보고</h3><span class="muted">${esc(t.hours)} 자동 기록 · PC 파일 dashboard/out/visits/${esc(t.date)}.jsonl</span>
    <span class="vt-acts">${pick}<button type="button" id="vt-refresh">지금 보고해</button></span></div>`;
  const r = t.report;
  if (!r) return `<div class="box">${head}<p class="muted">${t.status === '연결 필요' ? '관리자 키(QRMENU_ADMIN_KEY)가 없어 읽지 못해요.' : '이 날짜 기록이 아직 없어요. 08~22시 30분마다 쌓여요. [지금 보고해]로 바로 읽을 수 있어요.'}</p>${t.error ? `<p class="muted">마지막 오류: ${esc(t.error)}</p>` : ''}</div>`;
  const yd = r.ydayVis == null ? '기록 없음' : `${r.ydayVis}명 <small>(${r.vis - r.ydayVis >= 0 ? '▲' : '▼'}${Math.abs(r.vis - r.ydayVis)})</small>`;
  const kpi = [['방문자', `${r.vis}명`], ['페이지 열림', `${r.pv}번`], ['지난 30분', r.d30 == null ? '-' : `+${r.d30}명`], [r.ydayHm ? `어제 ${r.ydayHm}` : '어제', yd], ['외국에서', `${r.foreignPct}%`], ['휴대폰', `${r.mobilePct}%`]]
    .map(([k, v]) => `<div class="vt-kpi"><span>${k}</span><b>${v}</b></div>`).join('');
  // 30분 칸 막대: 칸마다 새로 들어온 사람(마우스를 올리면 누적·어제 같은 무렵)
  const ymap = Object.fromEntries((t.yseries || []).map(x => [x.hm.slice(0, 4), x.vis]));
  const max = Math.max(1, ...t.series.map(x => x.add));
  const bars = t.series.map(x => `<div class="vt-bar" title="${x.hm}${x.manual ? '(수동)' : ''} · 새로 ${x.add}명 · 누적 ${x.vis}명${ymap[x.hm.slice(0, 4)] != null ? ' · 어제 이 무렵 누적 ' + ymap[x.hm.slice(0, 4)] + '명' : ''}"><em>${x.add || ''}</em><i style="height:${Math.round(x.add / max * 80)}%"></i><span>${x.hm}</span></div>`).join('');
  const srcs = r.sources.map(x => `<div class="vt-src" title="${esc(x.help)}"><span>${esc(x.label)}</span><div><i style="width:${x.pct}%"></i></div><b>${x.vis}명 ${x.pct}%</b></div>`).join('') || '<p class="muted">아직 없음</p>';
  const chips = arr => arr.map(x => `<span class="vt-chip">${esc(x.label)} <b>${x.vis}</b></span>`).join('') || '<span class="muted">-</span>';
  const rows = r.shops.map(x => `<tr class="${x.pseudo ? 'vt-pseudo' : ''}"><td>${esc(x.name)}${x.full ? ' <span class="badge b-ok">정식</span>' : ''}</td><td>${x.vis}</td><td>${x.pv}</td><td>${x.d30 ? '+' + x.d30 : ''}</td><td>${esc(x.mainSrc)}</td><td>${x.foreign || ''}</td><td>${x.mobile}</td></tr>`).join('');
  const warn = [
    r.spikes.length ? `<li>⚡ 갑자기 늘어남(30분 5명↑): ${r.spikes.map(x => esc(x.name) + ' +' + x.d30).join(', ')}</li>` : '',
    r.newShops.length ? `<li>🆕 오늘 첫 손님: ${r.newShops.map(esc).join(', ')}</li>` : '',
    r.zeroFull.length ? `<li>⚠ 정식 가게 오늘 0명(${r.zeroFull.length}곳): ${r.zeroFull.map(esc).join(', ')}</li>` : '',
  ].join('');
  return `<div class="box vt">${head}
    <div class="vt-say"><b>${esc(r.hm)} 보고${r.manual ? ' (지금 보고해)' : ''}</b><ul>${r.lines.map(l => `<li>${esc(l)}</li>`).join('')}</ul></div>
    <div class="vt-kpis">${kpi}</div>
    <h4>30분마다 새로 들어온 사람</h4><div class="vt-bars">${bars}</div>
    <div class="vt-two"><div><h4>어떻게 들어왔나 <small class="muted">(줄에 마우스를 올리면 설명)</small></h4>${srcs}</div>
      <div><h4>어느 나라에서</h4><div class="vt-chips">${chips(r.countries)}</div><h4>무슨 말로 봤나(화면 언어)</h4><div class="vt-chips">${chips(r.langs)}</div></div></div>
    ${warn ? `<h4>살펴볼 것</h4><ul class="vt-warn">${warn}</ul>` : ''}
    <h4>가게별 (오늘 손님 ${r.shopCount}곳 + 영업용 페이지)</h4>
    <div class="vt-scroll"><table><thead><tr><th>가게</th><th>방문자</th><th>페이지</th><th>30분</th><th>주로 들어온 길</th><th>외국</th><th>폰</th></tr></thead><tbody>${rows}</tbody></table></div>
    <p class="muted">방문자 = 하루에 같은 사람은 가게마다 1명으로 셈(관리자 화면과 같은 기준). 인쇄된 예전 QR은 꼬리표가 없어 '주소창·즐겨찾기·옛 QR'에 섞여요.</p>
  </div>`;
}
function renderVisits() {
  const v = S.visits;
  let old = '';
  if (v && v.status !== 'ok') {
    old = `<div class="box"><h3>방문 기록 <span class="badge b-na">연결 필요</span></h3><p>${esc(v.how)}</p>${v.error ? `<p class="muted">마지막 시도 오류: ${esc(v.error)}</p>` : ''}</div>`;
  } else if (v) {
    const rows = Object.entries(v.shops).sort((a, b) => b[1].visitors - a[1].visitors);
    const name = id => S.stores.find(s => s.id === id)?.name || id;
    old = `<h3 class="vt-h">최근 ${v.days}일</h3><p class="muted">최근 ${v.days}일 · qrmenuasia.com/api/stats · ${esc(new Date(v.generatedAt).toLocaleString('ko-KR'))}</p>
    <table><thead><tr><th>가게</th><th>방문자</th><th>페이지뷰</th></tr></thead><tbody>${rows.map(([id, r]) => `<tr><td>${esc(name(id))}</td><td>${r.visitors}</td><td>${r.views}</td></tr>`).join('')}</tbody></table>`;
  }
  $('#tab-visits').innerHTML = vtHtml() + old;
}
async function loadVisitsToday() {
  try {
    const r = await api('/api/visits/today' + (S.vtDate ? '?date=' + S.vtDate : ''));
    if (r && r.date) { S.vt = r; if (!S.vtDate) S.vtToday = r; }
  } catch { S.vt = S.vt || { error: '대시보드 서버가 아직 새 기능을 모르거나(다시 켜기 필요) 닿지 않아요.' }; }
  renderVisits(); renderOffice();
}
document.addEventListener('change', e => {
  if (e.target.id !== 'vt-date') return;
  S.vtDate = e.target.value === S.vtToday?.date ? '' : e.target.value;
  loadVisitsToday();
});
document.addEventListener('click', async e => {
  if (e.target.id !== 'vt-refresh') return;
  e.target.disabled = true; e.target.textContent = '읽는 중…';
  const r = await post('/api/visits/refresh', {}).catch(() => null);
  if (r && r.date) { S.vt = r; S.vtToday = r; S.vtDate = ''; toast(r.fresh ? '방문 현황을 새로 읽었어요.' : '2분 안에 읽은 결과예요(무료 한도 아끼기).'); }
  else toast('못 읽었어요. 대시보드를 다시 켜야 할 수 있어요.');
  renderVisits(); renderOffice();
});
function renderCounts() {
  const full = S.stores.filter(s => s.kind === 'full').length, list = S.stores.filter(s => s.kind === 'listing').length;
  const items = S.todo.length;
  const run = S.jobs.filter(j => j.status === 'running').length + S.orders.filter(o => o.status === 'running').length;
  const sched = S.orders.filter(o => o.status === 'scheduled').sort((a, b) => a.runAt - b.runAt);
  const schedHtml = sched.length ? `<span class="go sched" data-order="${sched[0].id}" role="button" tabindex="0" title="다음 예약 열기">예약 <b>${sched.length}</b>건 (다음 ${day(sched[0].runAt)} ${hm(sched[0].runAt)}) ›</span>` : '<span class="sched">예약 <b>0</b></span>';
  $('#counts').innerHTML = `<span>가게 <b>${S.stores.length}</b></span><span>정식 <b>${full}</b></span><span>가게 찾기용 <b>${list}</b></span><span class="go" data-go="todo" role="button" tabindex="0" title="할 일 탭 열기">할 일 <b>${items}</b>건 ›</span><span>실행 중 <b>${run}</b></span>${schedHtml}`;
}

// ---------------------------------------------------------------- 옆 창
function shopOptions() { return S.stores.map(s => `<option value="${s.id}">${esc(s.name)} (${s.id})</option>`).join(''); }
function jobHtml(j) {
  const st = j.status === 'running' ? '<span class="badge b-warn">실행 중</span>' : j.status === 'ok' ? '<span class="badge b-ok">통과</span>' : '<span class="badge b-stop">문제 있음</span>';
  return `<div class="job"><b>${esc(j.label)}</b> ${j.shop ? esc(j.shop) : ''} ${st}
    <span class="muted">${new Date(j.startedAt * 1000).toLocaleTimeString('ko-KR')}</span>
    ${j.output ? `<pre>${esc(j.output)}</pre>` : ''}${(j.images || []).map(src => `<a href="${src}" target="_blank"><img src="${src}" alt="캡처"></a>`).join('')}</div>`;
}
function teamJob(id) {
  const t = S.team || {};
  if (id === 'captain') return '결재. "배포해", "main 머지해줘", 돈이 드는 일·사장님 연락·SNS 게시 승인은 캡틴만 한다(CLAUDE.md 2·3장). 대시보드에는 배포 버튼이 없다.';
  if (id === 'claude') return `메인: ${t.leadJob || ''}. ${t.order || ''}`;
  if (id === 'agy') return t.agyNote || '';
  if (id === 'codex') return t.codexNote || '';
  const r = t.roles?.[id];
  return r ? `${r.job} (모델 ${r.model})` : '';
}
function renderPanel() {
  const id = S.open;
  if (!id) return;
  if (id === 'notify') return renderNotifyPanel();
  if (id.startsWith('order:')) return renderOrderPanel(id.slice(6));
  const m = M[id], t = S.team || {};
  if (m.hr) return renderHrPanel(id);
  const tool = m.tool ? t.tools?.[m.tool] : null;
  const recent = id === 'captain' ? [] : (t.recent?.[id] || []);
  const jobs = S.jobs.filter(j => j.desk === id).slice(0, 4);
  const sel = `<select class="shop">${shopOptions()}</select>`;
  $('#panel-body').innerHTML = `
    <div class="who">${avatar(id)}<div><h2>${esc(m.name)}</h2><span class="muted">${m.role}${AKA[id] ? ' · ' + AKA[id] : ''}</span></div></div>
    ${tool ? `<p>${tool.installed ? `<span class="badge b-ok">설치됨</span> <code>${esc(tool.version)}</code>` : '<span class="badge b-stop">설치 안 됨</span>'} <span class="muted">(${m.tool} --version)</span></p>` : ''}
    ${id === 'finder' ? collectorHtml() : ''}
    <h5>맡은 일 · CLAUDE.md 5장</h5><p>${esc(teamJob(id).replace(/\*\*|`/g, ''))}</p>
    <h5>최근 한 일 · git log</h5>${recent.length ? `<ul class="recent">${recent.map(c => `<li>${esc(c.msg)} <code>${c.date} ${c.sha}</code></li>`).join('')}</ul>` : '<p class="muted">기록 없음</p>'}
    ${m.quota === 'claude' ? `<h5>할당량</h5>${quotaCard(m.quota)}${m.quota === 'claude' && id !== 'claude' ? '<p class="muted">담당은 Claude 한도를 같이 씁니다.</p>' : ''}` : ''}
    ${id === 'captain' ? '' : `<h5>일 시키기</h5>
      ${m.safe ? `<div class="act">${sel}${m.safe.map(c => `<button class="btn run" data-tool="${c}">${CHECK_LABEL[c]}</button>`).join('')}</div>
        <p class="muted">위 점검은 파일을 고치지 않아 바로 실행합니다. 가게 찾기용 전체 점검은 가게 선택과 상관없이 전부 봅니다.</p>` : ''}
      <p class="muted">아래 일은 실행하지 않습니다. 문장을 복사해 Claude 대화에 붙여 넣으세요.</p>
      ${m.safe ? '' : `<div class="act">${sel}</div>`}
      ${PROMPTS[id].map((f, i) => `<div class="prompt"><p data-i="${i}"></p><button class="btn ghost copy" data-i="${i}">복사</button></div>`).join('')}
      ${jobs.length ? `<h5>점검 결과</h5>${jobs.map(jobHtml).join('')}` : ''}`}`;
  const shopSel = $('.shop', $('#panel-body'));
  if (shopSel) {
    if (S.panelShop) shopSel.value = S.panelShop;
    const fill = () => {
      S.panelShop = shopSel.value;
      const s = S.stores.find(x => x.id === shopSel.value);
      const label = s ? `${s.name}(${s.id})` : '<가게>';
      document.querySelectorAll('.prompt p').forEach(p => { p.textContent = PROMPTS[id][p.dataset.i](label); });
    };
    shopSel.onchange = fill; fill();
  }
}
// 인력공급팀·선별팀: 인력 앱 요약(읽기 전용). 일 시키기 없음
const n0 = v => v == null ? '–' : Number(v).toLocaleString('ko-KR', { maximumFractionDigits: 1 });
const rt = v => v == null ? '–' : v + '%';
function renderHrPanel(id) {
  const h = S.hr, m = M[id];
  const head = `<div class="who">${avatar(id)}<div><h2>${esc(m.name)}</h2><span class="muted">${m.role} · 인력 앱 읽기 전용</span></div></div>`;
  const foot = `<p class="muted">인력 앱(jinwoo-hr)을 읽기만 합니다. 입력·수정은 인력 앱에서 하세요.
    <a href="https://jinwoo-hr.vercel.app" target="_blank" rel="noopener">인력 앱 열기</a></p>`;
  if (!h) { $('#panel-body').innerHTML = head + '<p class="muted">불러오는 중…</p>'; return; }
  if (h.status !== 'ok') {
    $('#panel-body').innerHTML = head + `<p><span class="badge b-na">연결 필요</span></p><p>${esc(h.how)}</p>
      ${h.error ? `<p class="muted">마지막 시도 오류: ${esc(h.error)}</p>` : ''}` + foot;
    return;
  }
  const errs = h.errors.length ? `<p class="muted">못 읽은 표: ${esc(h.errors.join(', '))}</p>` : '';
  const when = `<p class="muted">베트남 날짜 ${esc(h.date)} · ${esc(h.at)} 읽음(2분마다 새로)</p>`;
  let body;
  if (id === 'staffing') {
    const T = h.today, Mo = h.month;
    body = `<div class="hr-kpi"><div><small>오늘 투입</small><b>${n0(T.total)}명</b><span>주 ${n0(T.day)} · 야 ${n0(T.night)}</span></div>
      <div><small>오늘 계획</small><b>${n0(T.plan)}명</b><span>${T.plan ? '대비 ' + Math.round(T.total / T.plan * 100) + '%' : '계획 없음'}</span></div>
      <div><small>이번 달 계획 대비</small><b>${Mo.pct == null ? '–' : Mo.pct + '%'}</b><span>실적 ${n0(Mo.actual)} / 계획 ${n0(Mo.planToDate)}(오늘까지)</span></div></div>
      <h5>거래처별 · 최근 3일 (인원 = 일일 투입 합계)</h5>
      ${h.clients.length ? `<table class="hr-days"><thead><tr><th>거래처</th>${h.days.map((d, i) => `<th>${['그저께', '어제', '오늘'][i]}<small>${d.slice(5).replace('-', '/')}</small></th>`).join('')}<th>이번 달<small>실적 / 계획</small></th></tr></thead><tbody>
        ${h.clients.map(c => `<tr><td>${esc(c.name)}</td>${h.days.map((d, i) => { const v = c.days[d];
          return `<td><b>${n0(v.day + v.night)}</b><small>주 ${n0(v.day)} · 야 ${n0(v.night)}</small>${i === 2 && c.todayPlan ? `<small>계획 ${n0(c.todayPlan)}</small>` : ''}</td>`; }).join('')}
          <td><b>${n0(c.month)}</b><small>계획 ${n0(c.monthPlan)}</small></td></tr>`).join('')}</tbody></table>`
        : '<p class="muted">최근 기록 없음</p>'}`;
  } else {
    const s = h.sorting;
    body = `<div class="hr-kpi"><div><small>오늘 검사</small><b>${n0(s.todayInspected)}</b><span>불량 ${n0(s.todayDefects)} · ${rt(s.todayRate)}</span></div>
      <div><small>이번 달 검사</small><b>${n0(s.monthInspected)}</b><span>불량 ${n0(s.monthDefects)}</span></div>
      <div><small>이번 달 불량률</small><b>${rt(s.monthRate)}</b><span>불량 ÷ 검사</span></div></div>
      <h5>제품별 · 이번 달 (검사 많은 순 12개)</h5>
      ${s.products.length ? `<table><thead><tr><th>제품</th><th>검사</th><th>불량</th><th>불량률</th></tr></thead><tbody>
        ${s.products.map(p => `<tr><td>${esc(p.name)}</td><td>${n0(p.inspected)}</td><td>${n0(p.defects)}</td><td>${rt(p.rate)}</td></tr>`).join('')}</tbody></table>`
        : '<p class="muted">이번 달 기록 없음</p>'}`;
  }
  $('#panel-body').innerHTML = head + when + body + errs + foot;
}
async function loadHr() {
  try { S.hr = await api('/api/hr'); } catch { S.hr = null; }
  renderOffice();
  if (M[S.open]?.hr) renderPanel();
}
function collectorHtml() {
  const c = S.collector;
  if (!c) return '';
  if (!c.installed) return '<h5>구글 지도 사진 수집기</h5><p class="muted">D:\\구글지도 사진 자동화 폴더가 없습니다.</p>';
  const j = c.job, st = { running: '<span class="badge b-warn">수집 중</span>', done: '<span class="badge b-ok">끝남</span>', stopped: '<span class="badge b-na">멈춤</span>' };
  // 휴대폰(Tailscale)으로 열었으면 수집기도 휴대폰용 주소(포트 8766)로 연다
  const local = ['127.0.0.1', 'localhost'].includes(location.hostname);
  const url = local ? c.url : `http://${location.hostname}:8766`;
  return `<h5>구글 지도 사진 수집기 · ${esc(url.replace('http://', ''))}</h5>
    <div class="act">${c.running ? `<span class="badge b-ok">켜짐</span> v${esc(c.version)}` : '<span class="badge b-na">꺼짐</span>'}
      ${c.running ? `<a class="btn ghost" href="${url}" target="_blank" rel="noopener">수집기 화면 열기</a>` : '<button class="btn" id="launch">수집기 켜기</button>'}</div>
    ${j ? `<div class="job"><b>${esc(j.store || '가게 이름 없음')}</b> ${st[j.status] || esc(j.status || '')} <span class="muted">사진 ${j.photos}장</span>
      ${j.log?.length ? `<pre>${esc(j.log.join('\n'))}</pre>` : ''}</div>` : ''}
    ${c.history?.length ? `<ul class="recent">${c.history.map(h => `<li>${esc(h.name || h.folder)} <code>${esc(h.at)} · ${h.count}장</code></li>`).join('')}</ul>` : ''}
    <p class="muted">수집 시작·저장은 수집기 화면에서 합니다. 대시보드는 상태만 읽습니다.</p>`;
}
// 비서실장 배지 바로가기(2026-11-30): 'deploy' = 배포 확정 칸, 'reply' = 답변 입력칸으로 바로 이동·강조
function focusOrderPart(focus) {
  const el = focus === 'deploy' ? ($('#deploy-box') || $('#reply-text')) : $('#reply-text');
  if (!el) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  const box = el.closest('.reply') || el;
  box.classList.remove('jump-hl'); void box.offsetWidth; box.classList.add('jump-hl');
  setTimeout(() => box.classList.remove('jump-hl'), 2200);
  if (focus === 'reply') { try { el.focus({ preventScroll: true }); } catch {} }
}
function openPanel(id) { S.open = id; renderPanel(); $('#panel').classList.add('open'); $('#dim').classList.add('open'); $('#panel').setAttribute('aria-hidden', 'false'); }
function closePanel() { S.open = null; $('#panel').classList.remove('open'); $('#dim').classList.remove('open'); $('#panel').setAttribute('aria-hidden', 'true'); }
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 1800); }

document.addEventListener('click', async e => {
  const rawBtn = e.target.closest('.cm .raw-btn');
  if (rawBtn) {
    const rawBox = rawBtn.nextElementSibling;
    if (rawBox) {
      rawBox.hidden = !rawBox.hidden;
      rawBtn.textContent = rawBox.hidden ? '원문 보기' : '원문 접기';
    }
    return;
  }
  const msg = e.target.closest('.msg.long, .cm .tx.long');  // 긴 말은 눌러서 펼치기·접기 (글자를 고르는 중이면 그대로)
  if (msg && !getSelection().toString()) return msg.classList.toggle('open');
  const ord = e.target.closest('[data-order]');
  if (ord) {
    const o = S.orders.find(x => x.id === ord.dataset.order);
    if (o?.status === 'done' && !o.seenAt) post('/api/order/seen', { id: o.id }).then(() => { o.seenAt = Date.now() / 1000; renderOffice(); });
    return openPanel('order:' + ord.dataset.order);
  }
  if (e.target.id === 'order-send') return sendOrder();
  if (e.target.id === 'order-approve') return replyOrder(true);
  if (e.target.id === 'order-close') return closeOrder();
  if (e.target.id === 'order-reply') return replyOrder(false);
  if (e.target.id === 'deploy-go') {
    if (!confirm('정말 배포할까요? 손님이 보는 사이트가 바뀝니다.')) return;
    e.target.disabled = true;
    const r = await post('/api/deploy', { id: S.open.slice(6) });
    toast(r.error || '배포를 시작했습니다.'); return loadOrders();
  }
  if (e.target.id === 'order-open') { const r = await post('/api/order/open', { id: S.open.slice(6) }); return toast(r.error || 'Claude Code 창을 열었습니다(새 창).'); }
  if (e.target.id === 'chat-stop') { const r = await post('/api/order/stop', { id: talkFocus() }); return toast(r.error || '멈추는 중…'); }
  if (e.target.id === 'order-stop') { const r = await post('/api/order/stop', { id: S.open.slice(6) }); return toast(r.error || '멈추는 중…'); }
  const chip = e.target.closest('#chips button');
  if (chip) {
    const ta = $('#order-text'); ta.value = CHIPS[chip.dataset.i][1]; ta.focus();
    const at = ta.value.indexOf('<'); if (at >= 0) ta.setSelectionRange(at, ta.value.indexOf('>', at) + 1);
    return;
  }
  if (e.target.id === 'notify-btn') { await loadNotifyStatus(); return openPanel('notify'); }
  if (e.target.id === 'ntf-pc-perm' && 'Notification' in window) {
    const p = await Notification.requestPermission();
    toast(p === 'granted' ? 'PC 브라우저 알림이 허용되었습니다!' : '브라우저 알림이 허용되지 않았습니다.');
    return renderNotifyPanel();
  }
  if (e.target.id === 'ntf-pc-test') {
    if ('Notification' in window && Notification.permission === 'default') await Notification.requestPermission();
    firePcNotify('🔔 Jinwoo 에이전트 PC 테스트 알림', '업무가 끝나거나 중단되면 이렇게 알려드립니다!');
    toast('PC 테스트 알림을 보냈습니다.');
    return renderNotifyPanel();
  }
  if (e.target.id === 'ntf-tg-save') {
    e.target.disabled = true;
    const r = await post('/api/notify/setup', {
      token: $('#ntf-tg-token').value.trim(),
      dashUrl: $('#ntf-tg-url').value.trim(),
      enabled: $('#ntf-tg-en').checked,
      sendTest: true,
    }).catch(() => ({ error: '서버를 다시 켜야 알림 설정이 작동해요(start-dashboard.bat)' }));
    e.target.disabled = false;
    if (r.error) { $('#ntf-err').textContent = r.error; return toast(r.error); }
    S.notify = r;
    toast('텔레그램 알림 연결 및 테스트 발송 완료!');
    await loadNotifyStatus();
    return renderNotifyPanel();
  }
  if (e.target.id === 'ntf-tg-test') {
    e.target.disabled = true;
    const r = await post('/api/notify/test', {}).catch(() => ({ error: '서버에 닿지 않았어요' }));
    e.target.disabled = false;
    if (r.error) { $('#ntf-err').textContent = r.error; return toast(r.error); }
    toast('텔레그램 테스트 알림을 보냈습니다! 휴대폰을 확인하세요.');
    await loadNotifyStatus();
    return renderNotifyPanel();
  }
  if (e.target.id === 'of-mode-game') return setOfficeMode('game');
  if (e.target.id === 'of-mode-photo') return setOfficeMode('photo');
  if (e.target.id === 'of-game-brief') { if (OG) OG.startBriefing(); return; }
  if (e.target.id === 'of-game-coffee') { if (OG) OG.serveCoffee(); return; }
  if (e.target.id === 'of-game-dance') { if (OG) OG.danceParty(); return; }
  if (e.target.id === 'of-game-stroll') { if (OG) OG.stroll(); return; }
  const spot = e.target.closest('button.spot');
  if (spot) return openPanel(spot.dataset.id);
  if (e.target.closest('#close') || e.target.id === 'dim') return closePanel();
  const go = e.target.closest('[data-go]');  // 위쪽 '할 일 N건' → 아래 할 일 탭 (2026-10-30, 사용자 결정 '가-1')
  const tab = go ? $(`.tabs button[data-tab="${go.dataset.go}"]`) : e.target.closest('.tabs button');
  if (go) tab.scrollIntoView({ behavior: 'smooth', block: 'start' });
  if (tab) {
    document.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('on', b === tab));
    document.querySelectorAll('.tab').forEach(s => { s.hidden = s.id !== 'tab-' + tab.dataset.tab; });
    if (tab.dataset.tab === 'talk') refreshTalks();
    if (tab.dataset.tab === 'usage') loadUsage();
    if (tab.dataset.tab === 'builder' && window.Builder) window.Builder.open();
    if (tab.dataset.tab === 'sales' && window.Sales) window.Sales.open();
    if (tab.dataset.tab === 'muse' && window.Muse) window.Muse.open();
    return;
  }
  const k = e.target.closest('#kind button');
  if (k) { S.kind = k.dataset.k; document.querySelectorAll('#kind button').forEach(b => b.classList.toggle('on', b === k)); return renderStores(); }
  if (e.target.id === 'more') { S.all = !S.all; return renderStores(); }
  if (e.target.id === 'launch') {
    e.target.disabled = true;
    const r = await fetch('/api/collector/launch', { method: 'POST', headers: { 'X-Dashboard': '1' } }).then(r => r.json());
    toast(r.error || '수집기를 켰습니다(새 창). 잠시 뒤 상태가 바뀝니다.');
    setTimeout(loadCollector, 4000);
    return;
  }
  const copy = e.target.closest('.copy');
  if (copy) {
    const text = $(`.prompt p[data-i="${copy.dataset.i}"]`).textContent;
    try { await navigator.clipboard.writeText(text); } catch { const ta = document.createElement('textarea'); ta.value = text; document.body.append(ta); ta.select(); document.execCommand('copy'); ta.remove(); }
    return toast('복사했습니다');
  }
  const run = e.target.closest('.run');
  if (run) {
    run.disabled = true;
    const r = await fetch('/api/run', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Dashboard': '1' },
      body: JSON.stringify({ tool: run.dataset.tool, shop: $('.shop').value, desk: S.open }) }).then(r => r.json());
    if (r.error) toast(r.error); else toast(`${CHECK_LABEL[run.dataset.tool]} 시작`);
    await loadJobs();
    run.disabled = false;
  }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') closePanel(); });
$('#q').addEventListener('input', e => { S.q = e.target.value; renderStores(); });
// 카톡처럼 Enter 로 보내고 Shift+Enter 는 줄바꿈(한글 조합 중 Enter 는 무시)
$('#order-text').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); sendOrder(); } });
$('#order-text').addEventListener('input', () => sendErr('order', ''));
document.addEventListener('change', e => {
  const k = e.target.id.match(/^(order|reply)-(when|at)$/);
  if (k) sendErr(k[1], '');
  const m = e.target.id.match(/^(order|reply)-when$/);
  if (m) return whenHint(m[1]);
  if (e.target.id === 'ntf-pc-sound') { localStorage.setItem('jinwoo_pc_sound', e.target.checked ? '1' : '0'); return; }
  if (e.target.id === 'ntf-pc-pop') { localStorage.setItem('jinwoo_pc_notify', e.target.checked ? '1' : '0'); return; }
  if (e.target.id === 'talk-pick') { S.talkSel = e.target.value; renderChatBar(S.talkSel); refreshTalks(); }
});
$('#chips').innerHTML = CHIPS.map(([t], i) => `<button data-i="${i}">${t}</button>`).join('');

// ---------------------------------------------------------------- 불러오기
let jobTimer;
async function loadJobs() {
  S.jobs = (await api('/api/jobs')).jobs;
  renderOffice(); renderCounts();
  if (S.open) {
    const keep = $('.shop')?.value;
    renderPanel();
    if (keep && $('.shop')) $('.shop').value = keep;
  }
  clearTimeout(jobTimer);
  if (S.jobs.some(j => j.status === 'running')) jobTimer = setTimeout(loadJobs, 2000);
}
let colTimer;
async function loadCollector() {
  try { S.collector = await api('/api/collector'); } catch { S.collector = null; }
  renderOffice();
  if (S.open === 'finder') renderPanel();
  clearTimeout(colTimer);
  colTimer = setTimeout(loadCollector, S.collector?.job?.status === 'running' ? 3000 : 10000);
}
async function loadAll() {
  const [st, td, tm, qt] = await Promise.all([api('/api/stores'), api('/api/todo'), api('/api/team'), api('/api/quota')]);
  S.stores = st.stores; S.todo = td.groups; S.team = tm; S.quota = qt;
  renderQuota(); renderStores(); renderTodo(); renderCounts();
  await Promise.all([loadJobs(), loadOrders()]);
  loadBrief(); loadFeed();
  $('#updated').textContent = `저장소 기준 · ${new Date().toLocaleTimeString('ko-KR')} 새로 읽음`;
  loadCollector();
  loadHr();
  loadNotifyStatus();
  S.visits = await api('/api/visits'); renderVisits();
  loadVisitsToday();
}
setOfficeMode(officeMode);
loadAll();
setInterval(() => api('/api/quota').then(q => { S.quota = q; renderQuota(); renderOffice(); }), 60000);
setInterval(() => { loadFeed(); loadBrief(); loadHr(); }, 120000);
setInterval(() => { if (!S.vtDate) loadVisitsToday(); }, 60000);  // 새 30분 보고가 생겼는지 1분마다(PC 파일만 읽음, 사이트엔 안 물어봄)
