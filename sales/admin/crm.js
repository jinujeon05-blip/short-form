// 관리자 화면의 새 탭들: 가게 관리(영업 현황) · 메뉴 편집 · 리포트 · 보안·기록
(function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const key = () => { try { return sessionStorage.getItem('qm_admin'); } catch { return null; } };
  const H = () => ({ 'x-admin-key': key() || '' });
  const STORES = (window.STORES || []).slice();
  const nameOf = (id) => (STORES.find((s) => s.id === id) || { name: id }).name;
  const STATUS = { listing: '가게 찾기용(동의 전)', pitched: '제안함', talking: '협의 중', contracted: '정식·계약', paused: '보류' };
  const defStatus = (s) => (s.listing ? 'listing' : 'contracted');
  const ACT = { 'guide-on': '사장님 자료실 공개', 'guide-off': '사장님 자료실 숨김', 'menu-save': '메뉴 저장', 'menu-restore': '이전 버전으로 복원', 'menu-reset': '기본 메뉴로 초기화', photo: '사진 올림', login: '점주 로그인', 'owner-pw': '점주 비밀번호 발급', 'owner-off': '점주 로그인 끔', crm: '영업 정보 수정', 'k-login': '주방 기기 로그인', 'k-set': '주방 주문 설정', 'k-pin': '주방 PIN 발급', 'k-logout': '주방 기기 모두 로그아웃', 'k-test': '시험 주문', 'popup-on': '운영자 팝업 켬', 'popup-off': '운영자 팝업 끔', 'popup-def': '운영자 팝업 기본값', 'popup-design': '운영자 팝업 디자인 바꿈', 'popup-msg': '운영자 팝업 문구 바꿈' };
  const ACTOR = { admin: '관리자', owner: '점주', kitchen: '주방' };
  const fmtT = (ts) => new Date(ts).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  let crm = { shops: {} }, owners = {}, custom = {}, pop = { shops: {}, defaults: [], designs: {}, design: 'basic', msgs: {}, msg: 'notice' }, sel = null, editor = null, menuShop = null, statsCache = null;

  const css = document.createElement('style');
  css.textContent = `
  .tabs{display:flex;gap:4px;overflow-x:auto;margin:0 0 14px;border-bottom:1px solid var(--line)}
  .tabs button{font:inherit;font-size:14px;border:0;background:transparent;color:var(--muted);padding:9px 14px;cursor:pointer;border-bottom:3px solid transparent;white-space:nowrap}
  .tabs button[aria-pressed="true"]{color:var(--ink);font-weight:700;border-bottom-color:var(--accent)}
  .f{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}.f label{display:block;font-size:12px;color:var(--muted);margin:6px 0 3px}
  .f input,.f textarea,.f select,.inl{font:inherit;color:inherit;background:var(--bg);border:1px solid var(--line);border-radius:9px;padding:8px 10px;width:100%}
  select.inl{width:auto;padding:5px 8px}.f .wide{grid-column:1/-1}
  .tg{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.pill{display:inline-block;border-radius:999px;padding:1px 9px;font-size:12px;background:var(--accent-2)}
  .dot{display:inline-block;width:9px;height:9px;border-radius:50%;background:var(--line)}.dot.on{background:var(--ok)}
  .hist{font-size:13px;margin:6px 0;color:var(--muted)}.hist b{color:var(--ink);font-weight:600}
  .modal{position:fixed;inset:0;background:rgba(0,0,0,.45);display:grid;place-items:center;z-index:60;padding:16px}.modal>div{background:var(--card);border-radius:14px;padding:18px;max-width:480px;width:100%}
  .copy{font:13px/1.5 ui-monospace,Menlo,Consolas,monospace;background:var(--bg);border:1px dashed var(--line);border-radius:10px;padding:10px;white-space:pre-wrap;word-break:break-all;margin:10px 0}
  .modal>div.wide{max-width:1000px;max-height:92vh;overflow:auto}
  .pgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(236px,1fr));gap:12px;margin-top:12px}
  .pcard{border:2px solid var(--line);border-radius:12px;padding:8px;background:var(--bg)}.pcard.cur{border-color:var(--accent)}
  .pvbox{position:relative;height:292px;overflow:hidden;border-radius:9px;background:linear-gradient(180deg,#2b2218,#171210);pointer-events:none}
  .pvbox:before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(180deg,transparent 0 46px,rgba(255,255,255,.07) 46px 47px)}
  .pvin{position:absolute;left:50%;top:0;width:360px;height:440px;transform:translateX(-50%) scale(.64);transform-origin:top center}
  .pcard h4{margin:8px 2px 2px;font-size:15px}.pcard small{display:block;color:var(--muted);margin:0 2px 8px;min-height:34px}
  .pcard .tg{margin-top:6px}.pcard .tg .btn{flex:1;padding:7px 6px;font-size:13px}
  .popd{margin-top:4px;font-size:12px!important;padding:3px 8px!important}
  @media(max-width:720px){.f{grid-template-columns:1fr}}`;
  document.head.appendChild(css);

  async function api(action, body) {
    const r = await fetch('/api/admin?action=' + action, body ? { method: 'POST', headers: { ...H(), 'content-type': 'application/json' }, body: JSON.stringify(body) } : { headers: H() });
    if (r.status === 401) { try { sessionStorage.removeItem('qm_admin'); } catch {} location.reload(); throw new Error('auth'); }
    if (r.status === 429) { alert('로그인 시도가 너무 많아 한 시간 막혔어요.'); throw new Error('blocked'); }
    if (!r.ok) throw new Error('failed');
    return r.json();
  }
  const entry = (id) => crm.shops[id] || { status: defStatus(STORES.find((s) => s.id === id) || {}), contact: {}, memo: '', next: '', fee: '', history: [] };
  // 운영자 팝업: 스위치로 정한 값이 없으면 기본값(가게 찾기용만 켜짐)
  const popOn = (id) => (typeof pop.shops[id] === 'boolean' ? pop.shops[id] : pop.defaults.includes(id));
  const popBtn = (id) => { const on = popOn(id), set = typeof pop.shops[id] === 'boolean'; return `<button class="btn popsw${on ? ' primary' : ''}" data-pop="${id}" title="${set ? '직접 정함' : '기본값(가게 찾기용만 켜짐)'}">${on ? '켜짐' : '꺼짐'}${set ? '' : ' <small style="opacity:.7">기본</small>'}</button><br><button class="btn popd" data-popd="${id}" title="팝업 디자인·문구 고르기">${esc(designName(designOf(id)))} · ${esc(msgName(msgOf(id)))}</button>`; };
  const designOf = (id) => (pop.designs || {})[id] || pop.design || 'basic';
  const msgOf = (id) => (pop.msgs || {})[id] || pop.msg || 'notice';
  const MNAMES = { notice: '기본 안내', welcome: '환영 인사', menu: '메뉴 구경', lang: '외국인 손님 안내', nearby: '주변 맛집 소개', owner: '사장님께 상담 제안', caution: '가격 확인 당부' };
  const msgName = (d) => MNAMES[d] || d;
  const DNAMES = { basic: '기본 화이트', noir: '블랙 골드', pop: '노란 스티커', mint: '민트 파스텔', ruby: '레드 골드', ticket: '오렌지 티켓', aurora: '오로라 글래스', sheet: '아래에서 올라오는 창' };
  const designName = (d) => DNAMES[d] || d;
  // 팝업 디자인 고르기: 손님 화면에 실제로 뜨는 팝업(popup-rt.js)을 그대로 작게 그려 보여 준다
  let kitP = null;
  function loadKit() {
    if (window.QMPopupKit) return Promise.resolve(window.QMPopupKit);
    if (kitP) return kitP;
    kitP = new Promise((ok, no) => {
      window.QM_POPUP = { preview: true };
      const s = document.createElement('script'); s.src = '/popup-rt.js?v=6';
      s.onload = () => (window.QMPopupKit ? ok(window.QMPopupKit) : no(new Error('kit'))); s.onerror = () => no(new Error('kit'));
      document.head.appendChild(s);
    }).catch((e) => { kitP = null; throw e; });
    return kitP;
  }
  async function openDesignPicker(shop) {
    let kit; try { kit = await loadKit(); } catch { return alert('팝업 디자인을 불러오지 못했어요. 새로고침해 주세요.'); }
    if (!document.getElementById('qmPopKitCss')) { const st = document.createElement('style'); st.id = 'qmPopKitCss'; st.textContent = kit.css; document.head.appendChild(st); }
    const m = modal(''); m.firstElementChild.classList.add('wide');
    const draw = () => {
      const cur = designOf(shop), own = !!(pop.designs || {})[shop], curM = msgOf(shop), ownM = !!(pop.msgs || {})[shop];
      const body = `<div id="pdBody"><h2 style="margin:0 0 4px">${esc(nameOf(shop))} 팝업 디자인·문구</h2>
        <p style="margin:0;font-size:13px;color:var(--muted)">① 디자인 → ② 문구 순서로 골라 적용하세요. 지금 쓰는 것: <b style="color:var(--ink)">${esc(designName(cur))}</b> · <b style="color:var(--ink)">${esc(msgName(curM))}</b>${own && ownM ? '' : ' (일부는 전체 기본을 따라가요)'} · 바꾸면 15초~1분 안에 메뉴판에 반영돼요 · 실제 화면으로 보려면 '메뉴판에서 보기'</p>
        <h3 style="margin:14px 0 0;font-size:15px">① 디자인</h3>
        <div class="pgrid">${kit.designs.map((d) => `<div class="pcard${d.id === cur ? ' cur' : ''}"><div class="pvbox"><div class="pvin"><div class="qm-pop pv d-${d.id}">${kit.html()}</div></div></div>
          <h4>${esc(d.name)}${d.id === cur ? ' <span class="pill">사용 중</span>' : ''}</h4><small>${esc(d.desc)}</small>
          <div class="tg"><button class="btn primary" data-pick="${d.id}">이 가게에 적용</button><button class="btn" data-all="${d.id}" title="켜진 모든 가게에 이 디자인을 씁니다(가게별로 따로 고른 것은 지워져요)">모든 가게에</button></div>
          <div class="tg"><a class="btn" style="flex:1;text-align:center;text-decoration:none;color:inherit" target="_blank" rel="noopener" href="https://${shop}.qrmenuasia.com/?popdesign=${d.id}">메뉴판에서 보기</a></div></div>`).join('')}</div>
        ${own ? '<div class="tg"><button class="btn" data-clear="1">디자인은 전체 기본을 따르기</button></div>' : ''}
        <h3 style="margin:18px 0 0;font-size:15px">② 문구 <small style="font-weight:400;color:var(--muted)">(한국어 예시 · 손님 언어에 맞춰 5개 언어로 나와요)</small></h3>
        <div class="pgrid">${(kit.msgs || []).map((g) => `<div class="pcard mcard${g.id === curM ? ' cur' : ''}">
          <h4>${esc(g.name)}${g.id === curM ? ' <span class="pill">사용 중</span>' : ''}</h4><small>${esc(g.desc)}</small>
          <div style="font-size:13px;line-height:1.5;background:var(--card);border:1px solid var(--line);border-radius:9px;padding:9px 10px"><b>${esc(g.ko.title)}</b><br><span style="color:var(--muted)">${esc(g.ko.body)}</span><br><span class="pill" style="margin-top:6px">${esc(g.ko.stores)}</span> <span class="pill" style="margin-top:6px">${esc(g.ko.talk)}</span></div>
          <div class="tg"><button class="btn primary" data-mpick="${g.id}">이 가게에 적용</button><button class="btn" data-mall="${g.id}" title="켜진 모든 가게에 이 문구를 씁니다(가게별로 따로 고른 것은 지워져요)">모든 가게에</button></div>
          <div class="tg"><a class="btn" style="flex:1;text-align:center;text-decoration:none;color:inherit" target="_blank" rel="noopener" href="https://${shop}.qrmenuasia.com/?popmsg=${g.id}&popdesign=${cur}">메뉴판에서 보기</a></div></div>`).join('')}</div>
        ${ownM ? '<div class="tg"><button class="btn" data-mclear="1">문구는 전체 기본을 따르기</button></div>' : ''}</div>`;
      const old = m.querySelector('#pdBody'); if (old) old.remove();
      m.firstElementChild.insertAdjacentHTML('afterbegin', body);
      m.querySelectorAll('.pvin .qm-pop').forEach((el) => kit.paint(el, 'ko', shop, curM));
    };
    draw();
    m.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-pick],[data-all],[data-clear],[data-mpick],[data-mall],[data-mclear]'); if (!b) return;
      if (b.dataset.all && !confirm(`켜진 모든 가게의 팝업을 '${designName(b.dataset.all)}' 디자인으로 바꿀까요?\n(가게별로 따로 고른 디자인은 지워져요)`)) return;
      if (b.dataset.mall && !confirm(`켜진 모든 가게의 팝업 문구를 '${msgName(b.dataset.mall)}'(으)로 바꿀까요?\n(가게별로 따로 고른 문구는 지워져요)`)) return;
      b.disabled = true;
      try {
        if (b.dataset.mall || b.dataset.mpick || b.dataset.mclear) {
          const j = b.dataset.mall ? await api('popup-msg-all', { shop, msg: b.dataset.mall }) : await api('popup-msg', { shop, msg: b.dataset.mclear ? null : b.dataset.mpick });
          pop.msgs = j.msgs || {}; pop.msg = j.msg || 'notice';
        } else {
          const j = b.dataset.all ? await api('popup-design-all', { shop, design: b.dataset.all })
            : await api('popup-design', { shop, design: b.dataset.clear ? null : b.dataset.pick });
          pop.designs = j.designs || {}; pop.design = j.design || 'basic';
        }
        const sc = m.firstElementChild.scrollTop; draw(); m.firstElementChild.scrollTop = sc; const prev = sel; paintShops(); sel = prev;
      } catch (er) { if (er.message !== 'auth' && er.message !== 'blocked') alert('바꾸지 못했어요. 잠시 뒤 다시 해 주세요.'); b.disabled = false; }
    });
  }
  const copyText = async (t, btn) => { try { await navigator.clipboard.writeText(t); if (btn) btn.textContent = '복사했어요'; } catch { prompt('복사해 주세요', t); } };
  function modal(html) {
    const m = document.createElement('div'); m.className = 'modal'; m.innerHTML = `<div>${html}<div style="margin-top:12px"><button class="btn" data-x="1">닫기</button></div></div>`;
    m.addEventListener('click', (e) => { if (e.target === m || e.target.dataset.x) m.remove(); }); document.body.appendChild(m); return m;
  }

  // ───── 가게 관리 ─────
  async function loadShops() {
    const box = $('tab-shops'); box.innerHTML = '<div class="card">불러오는 중…</div>';
    try { [{ crm, owners, custom }, pop] = await Promise.all([api('crm-get'), api('popup-get').catch(() => ({ shops: {}, defaults: [], designs: {}, design: 'basic', msgs: {}, msg: 'notice' }))]); } catch { box.innerHTML = '<div class="card">불러오지 못했어요. 새로고침해 주세요.</div>'; return; }
    paintShops();
  }
  function paintShops() {
    const box = $('tab-shops');
    const counts = {}; STORES.forEach((s) => { const st = entry(s.id).status; counts[st] = (counts[st] || 0) + 1; });
    const due = STORES.filter((s) => { const n = entry(s.id).next; return n && n <= new Date().toISOString().slice(0, 10); });
    const cards = Object.entries(STATUS).map(([k, v]) => `<div class="card"><small>${v}</small><b>${counts[k] || 0}</b></div>`).join('');
    const popN = STORES.filter((s) => popOn(s.id)).length;
    const rows = STORES.map((s) => { const e = entry(s.id); return `<tr data-id="${s.id}" class="${s.id === sel ? 'sel' : ''}"><td class="name">${esc(s.name)}<small>${s.id}.qrmenuasia.com</small></td>
      <td><select class="inl" data-st="${s.id}">${Object.entries(STATUS).map(([k, v]) => `<option value="${k}"${k === e.status ? ' selected' : ''}>${v}</option>`).join('')}</select></td><td>${popBtn(s.id)}</td>
      <td class="num hide-m">${esc(e.next || '–')}</td><td><span class="dot ${owners[s.id] ? 'on' : ''}" title="점주 로그인"></span></td><td><span class="dot ${custom[s.id] ? 'on' : ''}" title="직접 고친 메뉴"></span></td>
      <td class="hide-m" style="text-align:left;max-width:240px;overflow:hidden;text-overflow:ellipsis">${esc((e.history[0] || {}).text || e.memo || '')}</td></tr>`; }).join('');
    box.innerHTML = `<div class="cards" style="grid-template-columns:repeat(5,1fr)">${cards}</div>
      <div class="card" style="margin-bottom:12px;font-size:14px"><b>운영자 팝업</b> 켜진 가게 ${popN}곳 / ${STORES.length}곳 · 기본은 가게 찾기용만 켜짐 · 상태를 '정식·계약'으로 바꾸면 자동으로 꺼져요 · 바꾸면 15초~1분 안에 메뉴판에 반영</div>
      ${due.length ? `<div class="card" style="margin-bottom:12px;border-color:var(--accent)"><b>오늘까지 연락할 곳</b>: ${due.map((s) => esc(s.name)).join(' · ')}</div>` : ''}
      <div class="card">${searchBox('shopQ', STORES.length)}<div class="scroll"><table><thead><tr><th>가게</th><th>상태</th><th title="손님 메뉴판에 뜨는 QR메뉴 안내 팝업">운영자 팝업</th><th class="hide-m">다음 연락</th><th>점주 로그인</th><th>맞춤 메뉴</th><th class="hide-m">최근 기록·메모</th></tr></thead><tbody>${rows}</tbody></table></div></div>
      <div id="shopDetail"></div>`;
    bindSearch('shopQ', '#tab-shops tbody tr[data-id]');
    if (sel) detail(sel);
  }
  // 표 위 검색창(가게 이름·주소·아이디·초성). 다시 그려도 입력한 글자는 남긴다.
  const searchQ = {};
  function searchBox(id, n) {
    return `<div class="tsearch"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="${id}" type="search" placeholder="가게 이름·주소·초성(ㄱㅁㅅ) 검색" value="${esc(searchQ[id] || '')}" autocomplete="off"><span class="tcount" id="${id}N">${n}곳</span></div>`;
  }
  function bindSearch(id, rowSel) {
    const inp = $(id); if (!inp) return;
    const run = () => {
      const q = (searchQ[id] = inp.value); let n = 0;
      document.querySelectorAll(rowSel).forEach((tr) => { const ok = !window.QMShopPick || QMShopPick.match(tr.dataset.id, nameOf(tr.dataset.id), q); tr.hidden = !ok; if (ok) n++; });
      $(id + 'N').textContent = q.trim() ? `${n}곳 찾음` : `${n}곳`;
    };
    inp.addEventListener('input', run); run();
  }
  function detail(id) {
    sel = id; document.querySelectorAll('#tab-shops tbody tr').forEach((r) => r.classList.toggle('sel', r.dataset.id === id));
    const e = entry(id), c = e.contact || {}, el = $('shopDetail');
    el.innerHTML = `<div class="card detail"><h2>${esc(nameOf(id))}</h2><p class="sub">${id}.qrmenuasia.com</p>
      <div class="f"><div><label>사장님 이름</label><input data-f="cname" value="${esc(c.name)}"></div><div><label>전화</label><input data-f="cphone" value="${esc(c.phone)}"></div>
      <div><label>Zalo</label><input data-f="czalo" value="${esc(c.zalo)}"></div><div><label>카카오톡</label><input data-f="ckakao" value="${esc(c.kakao)}"></div>
      <div><label>다음 연락일</label><input type="date" data-f="next" value="${esc(e.next)}"></div><div><label>요금·조건</label><input data-f="fee" value="${esc(e.fee)}" placeholder="예: 월 20만동, 설치비 면제"></div>
      <div class="wide"><label>연락처 메모</label><input data-f="cnote" value="${esc(c.note)}"></div><div class="wide"><label>메모</label><textarea rows="3" data-f="memo">${esc(e.memo)}</textarea></div></div>
      <div class="tg"><button class="btn primary" data-a="save">저장</button><button class="btn" data-a="pw">점주 비밀번호 새로 만들기</button><button class="btn" data-a="pwoff">점주 로그인 끄기</button><button class="btn" data-a="rep30">리포트 링크(30일)</button><button class="btn" data-a="rep90">리포트 링크(90일)</button><button class="btn" data-a="editmenu">메뉴 편집</button></div>
      <h2 style="margin-top:18px">영업 진행 기록</h2><div class="f"><div class="wide"><input data-f="note" placeholder="예: 10/22 사장님과 통화, 다음 주 방문 약속"></div></div><div class="tg"><button class="btn" data-a="addnote">기록 추가</button></div>
      <div style="margin-top:8px">${(e.history || []).map((h) => `<div class="hist"><b>${new Date(h.ts).toLocaleDateString('ko-KR')}</b> ${esc(h.text)}</div>`).join('') || '<div class="hist">아직 기록이 없어요</div>'}</div></div>`;
    el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  const val = (f) => (document.querySelector(`#shopDetail [data-f="${f}"]`) || {}).value || '';
  async function saveEntry(withNote) {
    const patch = { contact: { name: val('cname'), phone: val('cphone'), zalo: val('czalo'), kakao: val('ckakao'), note: val('cnote') }, memo: val('memo'), next: val('next'), fee: val('fee') };
    const j = await api('crm-set', { shop: sel, patch, note: withNote ? val('note') : '' });
    crm.shops[sel] = j.entry; return j;
  }
  $('tab-shops').addEventListener('change', async (e) => {
    const id = e.target.dataset.st; if (!id) return;
    try { const j = await api('crm-set', { shop: id, patch: { status: e.target.value } }); crm.shops[id] = j.entry; if (j.popup) pop.shops = j.popup; const prev = sel; paintShops(); sel = prev; } catch {}
  });
  $('tab-shops').addEventListener('click', async (e) => {
    const pd = e.target.closest('[data-popd]');
    if (pd) return openDesignPicker(pd.dataset.popd);
    const pb = e.target.closest('[data-pop]');
    if (pb) {
      const id = pb.dataset.pop, on = !popOn(id);
      if (!confirm(`${nameOf(id)} 메뉴판의 운영자 팝업을 ${on ? '켤' : '끌'}까요?`)) return;
      pb.disabled = true;
      try { pop.shops = (await api('popup-set', { shop: id, on })).shops; } catch (er) { if (er.message !== 'auth' && er.message !== 'blocked') alert('바꾸지 못했어요. 잠시 뒤 다시 해 주세요.'); }
      const prev = sel; paintShops(); sel = prev; return;
    }
    const tr = e.target.closest('tbody tr[data-id]'); if (tr && !e.target.closest('select')) return detail(tr.dataset.id);
    const b = e.target.closest('[data-a]'); if (!b || !sel) return;
    const a = b.dataset.a;
    try {
      if (a === 'save') { await saveEntry(false); b.textContent = '저장했어요'; paintShops(); }
      else if (a === 'addnote') { if (!val('note').trim()) return; await saveEntry(true); paintShops(); }
      else if (a === 'pw') {
        if (owners[sel] && !confirm('이미 점주 비밀번호가 있어요. 새로 만들면 예전 비밀번호는 쓸 수 없어요. 계속할까요?')) return;
        const j = await api('owner-pw', { shop: sel }); owners[sel] = Date.now();
        const link = `https://qrmenuasia.com/owner/?shop=${sel}`;
        const msg = `[${nameOf(sel)}] 메뉴 관리 주소: ${link}\n비밀번호: ${j.password}\n(Địa chỉ quản lý thực đơn: ${link} — Mật khẩu: ${j.password})`;
        const m = modal(`<h2 style="margin-top:0">점주 비밀번호</h2><p style="font-size:14px">이 화면을 닫으면 비밀번호를 다시 볼 수 없어요. 사장님께 아래 문구를 그대로 보내 주세요.</p><div class="copy">${esc(msg)}</div><button class="btn primary" data-c="1">문구 복사</button>`);
        m.querySelector('[data-c]').onclick = (ev) => copyText(msg, ev.target); paintShops();
      }
      else if (a === 'pwoff') { if (!confirm('이 가게 점주가 더 이상 로그인할 수 없게 할까요?')) return; await api('owner-pw-off', { shop: sel }); delete owners[sel]; paintShops(); }
      else if (a === 'rep30' || a === 'rep90') {
        const j = await api('report-link', { shop: sel, days: a === 'rep30' ? 30 : 90 });
        const m = modal(`<h2 style="margin-top:0">${esc(nameOf(sel))} 방문 리포트 링크</h2><p style="font-size:14px">사장님께 보내면 비밀번호 없이 열려요. 한국어/베트남어 전환과 인쇄(PDF 저장)가 됩니다.</p><div class="copy">${esc(j.url)}</div><button class="btn primary" data-c="1">링크 복사</button> <a class="btn" href="${esc(j.url)}" target="_blank" rel="noopener">열어 보기</a>`);
        m.querySelector('[data-c]').onclick = (ev) => copyText(j.url, ev.target);
      }
      else if (a === 'editmenu') show('menu', sel);
    } catch (er) { if (er.message !== 'auth' && er.message !== 'blocked') alert('처리하지 못했어요. 잠시 뒤 다시 해 주세요.'); }
  });

  // ───── 메뉴 편집 ─────
  function menuTab(shop) {
    const box = $('tab-menu');
    if (!box.dataset.init) {
      box.dataset.init = '1';
      box.innerHTML = `<div class="card" style="margin-bottom:12px"><div class="f"><div><label>가게</label><select id="menuShop">${STORES.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></div><div style="align-self:end;font-size:13px;color:var(--muted)">점주가 쓰는 화면과 같아요. 여기서 저장해도 손님 화면에 1분 안에 반영돼요.</div></div></div><div id="menuEd"></div>`;
      $('menuShop').addEventListener('change', () => menuTab($('menuShop').value));
      window.QMShopPick && QMShopPick.attach($('menuShop'));
    }
    shop = shop || menuShop || STORES[0].id;
    if (shop === menuShop && editor) return;
    menuShop = shop; $('menuShop').value = shop; $('menuEd').innerHTML = '';
    editor = MenuEditor.mount($('menuEd'), { shop, ui: 'ko', headers: H, onAuthFail: () => location.reload() });
  }

  // ───── 리포트 ─────
  async function reportTab() {
    const box = $('tab-report'); box.innerHTML = '<div class="card">불러오는 중…</div>';
    try {
      const r = await fetch('/api/stats?days=30', { headers: H() }); if (r.status === 401) return location.reload();
      statsCache = await r.json(); ({ crm } = await api('crm-get'));
    } catch { box.innerHTML = '<div class="card">불러오지 못했어요.</div>'; return; }
    const sh = statsCache.shops, pp = statsCache.popup || {};
    const pt = Object.values(pp).reduce((a, x) => ({ show: a.show + x.show, stores: a.stores + x.stores, talk: a.talk + x.talk }), { show: 0, stores: 0, talk: 0 });
    const popCell = (id) => { const x = pp[id]; return x ? `${x.show} / ${x.stores} / ${x.talk}` : '–'; };
    const rows = STORES.map((s) => { const d = sh[s.id] || { vis: 0, pv: 0 }; return { s, vis: d.vis, pv: d.pv }; }).sort((a, b) => b.vis - a.vis);
    box.innerHTML = `<div class="card"><p style="margin-top:0;font-size:14px">최근 30일 방문자가 많은 순서예요. <b>링크 복사</b>를 누르면 사장님께 보낼 리포트 주소가 복사돼요(비밀번호 없이 열림, 한국어/베트남어, 인쇄·PDF 저장 가능).</p>
      <p style="font-size:14px;margin:0 0 10px"><b>운영자 팝업(30일, 사람 수)</b> 본 사람 ${pt.show} · 가게 더 보기 ${pt.stores} · 사장님 상담 ${pt.talk} <small style="color:var(--muted)">(표의 '팝업' 칸 = 본 / 가게 더 보기 / 상담)</small></p>
      <div class="tg" style="margin:0 0 10px"><button class="btn" id="csv">전체 요약 엑셀(CSV) 내려받기</button></div>
      <div class="scroll"><table><thead><tr><th>가게</th><th>방문자(30일)</th><th class="hide-m">페이지뷰</th><th class="hide-m">상태</th><th class="hide-m">팝업</th><th>리포트</th></tr></thead><tbody>${rows.map(({ s, vis, pv }) => `<tr style="cursor:default"><td class="name">${esc(s.name)}</td><td class="num">${vis}</td><td class="num hide-m">${pv}</td><td class="hide-m">${STATUS[entry(s.id).status]}</td><td class="num hide-m">${popCell(s.id)}</td><td><button class="btn" data-copy="${s.id}">링크 복사</button></td></tr>`).join('')}</tbody></table></div></div>`;
    $('csv').onclick = () => {
      const lines = ['가게,아이디,상태,방문자(30일),페이지뷰(30일),모바일 비율,QR 꼬리표 방문자,다음 연락일,팝업 본 사람,팝업 가게 더 보기,팝업 상담'];
      rows.forEach(({ s, vis, pv }) => { const d = sh[s.id] || { dev: {}, src: {} }; const mob = vis ? Math.round(((d.dev.mobile || 0) / vis) * 100) : 0; lines.push([s.name, s.id, STATUS[entry(s.id).status], vis, pv, mob + '%', (d.src && d.src.qr) || 0, entry(s.id).next || '', (pp[s.id] || {}).show || 0, (pp[s.id] || {}).stores || 0, (pp[s.id] || {}).talk || 0].map((x) => `"${String(x).replace(/"/g, '""')}"`).join(',')); });
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + lines.join('\n')], { type: 'text/csv;charset=utf-8' })); a.download = `qr-menu-summary-${new Date().toISOString().slice(0, 10)}.csv`; a.click();
    };
    box.querySelectorAll('[data-copy]').forEach((b) => (b.onclick = async () => { try { const j = await api('report-link', { shop: b.dataset.copy, days: 30 }); await copyText(j.url, b); } catch {} }));
  }

  // ───── 보안·기록 ─────
  async function secTab() {
    const box = $('tab-sec'); box.innerHTML = '<div class="card">불러오는 중…</div>';
    let j; try { j = await api('log-list'); } catch { box.innerHTML = '<div class="card">불러오지 못했어요.</div>'; return; }
    box.innerHTML = `<div class="cards" style="grid-template-columns:repeat(3,1fr)"><div class="card"><small>이번 한 시간 틀린 로그인</small><b>${j.failsThisHour}</b><i>한 기기(IP)에서 8번 틀리면 한 시간 막혀요</i></div><div class="card"><small>점주 로그인 켜진 가게</small><b>${Object.keys(owners).length || '–'}</b></div><div class="card"><small>직접 고친 메뉴가 있는 가게</small><b>${Object.keys(custom).length || '–'}</b></div></div>
      <div class="card"><h2 style="margin-top:0">최근 활동 (최근 3일)</h2><div class="scroll"><table><thead><tr><th>시간</th><th>누가</th><th>무엇을</th><th>가게</th></tr></thead><tbody>${j.rows.map((r) => `<tr style="cursor:default"><td class="num">${fmtT(r.ts)}</td><td>${ACTOR[r.actor] || esc(r.actor)}</td><td>${ACT[r.action] || esc(r.action)}</td><td>${esc(r.shop && r.shop !== 'na' ? nameOf(r.shop) : '')}</td></tr>`).join('') || '<tr><td colspan="4" class="zero">아직 기록이 없어요</td></tr>'}</tbody></table></div></div>
      <div class="card" id="guideCard"><h2 style="margin-top:0">사장님 자료실 (전자책)</h2><p class="note" style="margin:0 0 10px">켜면 소개 페이지에 '사장님 안내서 무료로 받기' 띠가 보이고, <a href="/guide/" target="_blank" rel="noopener">qrmenuasia.com/guide</a> 에서 한국어·베트남어·중국어 PDF를 누구나 받을 수 있어요. 끄면 띠·링크가 숨고 자료실은 '준비 중'으로 보이며, PDF 주소도 알려 주지 않아요. 바꾸면 1분 안에 반영돼요.</p><div id="guideSw">불러오는 중…</div></div>
      <p class="note">· 관리자 비밀번호를 바꾸고 싶으면 저(Claude)에게 “비밀번호 바꿔줘”라고 하세요(약 1분). · 점주 비밀번호는 위 <b>가게 관리</b> 탭에서 가게마다 새로 만들거나 끌 수 있어요.</p>`;
    guideSwitch();
  }

  // 사장님 자료실 공개 스위치(2026-12-04 캡틴: 만들었지만 잠시 숨김)
  async function guideSwitch() {
    const box = $('guideSw'); if (!box) return;
    let c; try { c = await api('guide-get'); } catch { box.textContent = '불러오지 못했어요.'; return; }
    const paint = () => { box.innerHTML = `<div class="tg" style="display:flex;gap:8px;max-width:360px"><button class="btn${c.on ? ' primary' : ''}" data-g="1">공개 (켜짐)</button><button class="btn${c.on ? '' : ' primary'}" data-g="0">숨김 (꺼짐)</button></div><p class="note" style="margin:8px 0 0">지금: <b>${c.on ? '공개 중' : '숨김'}</b>${c.at ? ' · ' + fmtT(c.at) + ' 바꿈' : ''}</p>`; };
    paint();
    box.onclick = async (e) => {
      const b = e.target.closest('[data-g]'); if (!b) return;
      const on = b.dataset.g === '1'; if (on === !!c.on) return;
      if (on && !confirm('사장님 자료실을 공개할까요? 누구나 전자책 PDF를 받을 수 있게 돼요.')) return;
      try { c = await api('guide-set', { on }); paint(); } catch (er) { if (er.message !== 'auth' && er.message !== 'blocked') alert('바꾸지 못했어요. 잠시 뒤 다시 해 주세요.'); }
    };
  }

  // ───── 매출 탭(공용 revenue.js, 주방 주문 기록으로 날짜별 주문·음식별 매출) ─────
  function salesTab() {
    const box = $('tab-sales');
    if (box.dataset.init) return;
    box.dataset.init = '1';
    const list = [{ id: 'testshop', name: 'QR 시험 식당 (시험용)' }].concat((window.STORES || []).slice().sort((a, b) => (a.listing ? 1 : 0) - (b.listing ? 1 : 0)));
    let cur = null; try { cur = sessionStorage.getItem('qm_sales_shop'); } catch {}
    if (!list.some((s) => s.id === cur)) cur = list[0].id;
    box.innerHTML = `<div class="card" style="margin-bottom:12px"><label style="display:block;font-size:13px;color:var(--muted)">가게</label><select id="sShop" style="max-width:100%">${list.map((s) => `<option value="${s.id}"${s.id === cur ? ' selected' : ''}>${esc(s.name)}${s.listing ? ' · 가게 찾기용' : ''}</option>`).join('')}</select>
      <p class="note" style="margin:8px 0 0">주방 주문을 켠 가게만 숫자가 나와요. 점주도 점주 화면의 <b>📊 매출</b> 버튼으로 같은 화면을 봅니다.</p></div><div id="sBody"></div>`;
    const mount = () => window.Revenue && Revenue.mount($('sBody'), { shop: cur, ui: 'ko', headers: H, onAuthFail: () => { try { sessionStorage.removeItem('qm_admin'); } catch {} location.reload(); } });
    $('sShop').addEventListener('change', () => { cur = $('sShop').value; try { sessionStorage.setItem('qm_sales_shop', cur); } catch {} mount(); });
    window.QMShopPick && QMShopPick.attach($('sShop'));
    mount();
  }

  // ───── 탭 전환 ─────
  function show(tab, arg) {
    document.querySelectorAll('#tabs button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.t === tab));
    ['stats', 'shops', 'menu', 'kitchen', 'sales', 'report', 'sec'].forEach((t) => { const el = $('tab-' + t); if (el) el.hidden = t !== tab; });
    $('range').style.display = tab === 'stats' ? '' : 'none'; $('reload').style.display = tab === 'stats' ? '' : 'none';
    if (tab === 'shops') loadShops(); else if (tab === 'menu') menuTab(arg); else if (tab === 'kitchen') window.QMKitchen && QMKitchen.open(); else if (tab === 'sales') salesTab(); else if (tab === 'report') reportTab(); else if (tab === 'sec') secTab();
    try { history.replaceState(null, '', '#' + tab); } catch {}
  }
  $('tabs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) show(b.dataset.t); });
  window.QMAdmin = { show, start() { const t = (location.hash || '').slice(1); if (['shops', 'menu', 'kitchen', 'sales', 'report', 'sec'].includes(t)) show(t); } };
})();
