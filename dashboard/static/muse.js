// 수아(뮤즈 AI) 탭 (2026-11-29, 캡틴 결정 '가-1, 나-1'). 서버: dashboard/muse.py
// 순서: ① 지시문 만들기 → [복사] → 캡틴이 뮤즈 채팅에 직접 붙여넣기(외부 발송이라 자동으로 안 보냄)
//       ② 수아가 저장한 <가게>_메뉴판.html 을 목록에서 고르고 [초안 처리] (스크립트만, AI 토큰 0)
//       ③ [비서실장 지시창에 넣기] → 캡틴이 지시창에서 [보내기] (서버가 '수아 초안 모드' 규칙을 붙인다)
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const get = p => fetch(p, { cache: 'no-store' }).then(r => r.json()).catch(() => ({ error: '대시보드 서버에 닿지 않았어요' }));
  const post = (p, b) => fetch(p, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Dashboard': '1' }, body: JSON.stringify(b),
  }).then(async r => { try { return await r.json(); } catch { return { error: `서버 응답 오류 (${r.status})` }; } })
    .catch(() => ({ error: '대시보드 서버에 닿지 않았어요(검은 창이 꺼졌는지 확인해 주세요)' }));
  const say = m => (window.toast ? window.toast(m) : alert(m));
  const when = t => { const d = new Date(t * 1000); return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
  const S = { data: null, folder: '', kind: 'listing', prompt: '', busy: '', ids: {}, timer: null };
  const root = () => $('#tab-muse');
  const cleanShopId = raw => {
    let s = String(raw || '').trim().toLowerCase();
    s = s.replace(/^https?:\/\//, '').replace(/^www\./, '');
    s = s.replace(/\.(qrmenuasia\.com|vercel\.app).*$/, '').replace(/[/?#].*$/, '').trim();
    return /^[a-z][a-z0-9-]{1,40}$/.test(s) ? s : ''; // 영문으로 시작(84koala 건)
  };
  async function copyPrompt(txt) {
    try { await navigator.clipboard.writeText(txt); return true; } catch {}
    const ta = document.createElement('textarea');
    ta.value = txt; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
    document.body.appendChild(ta); ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch {}
    ta.remove();
    return ok;
  }

  async function load(silent = false) {
    const d = await get('/api/muse');
    if (d.error) { if (!silent) root().innerHTML = `<p class="muted">${esc(d.error)}</p>`; return; }
    S.data = d;
    render();
  }

  function startAutoRefresh() {
    if (S.timer) return;
    S.timer = setInterval(() => {
      const el = root();
      if (!el || el.hidden || document.hidden || S.busy) return;
      const ae = document.activeElement;
      if (ae && el.contains(ae) && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA')) return;
      load(true);
    }, 8000);
    window.addEventListener('focus', () => {
      const el = root();
      if (el && !el.hidden && !S.busy) load(true);
    });
  }

  function idFor(it) {
    if (S.ids[it.path] != null) return S.ids[it.path];
    return it.guessId || '';
  }

  function render() {
    const d = S.data;
    const pending = d.pendingFolders || d.folders || [];
    const opts = pending.map(f => `<option value="${esc(f)}">`).join('');
    const pendingBtns = pending.length
      ? `<div class="mu-row" style="flex-wrap:wrap;gap:6px;margin-bottom:8px">${pending.map(f => { const sm = (d.pendingSimilar || {})[f]; return `<button type="button" class="btn mu-pick" data-pick="${esc(f)}"${sm ? ` title="이름이 비슷한 가게: ${esc(sm.map(x => x.name + ' (' + x.id + ')').join(', '))} — 같은 체인의 다른 지점이면 새 가게id(예: ${esc(sm[0].id)}seoho처럼 하이픈 없이)로 만들어요"` : ''}>${esc(f)}${sm ? ` <small style="color:#fde68a;font-weight:700">· 다른 지점? (${esc(sm[0].name)} 있음)</small>` : ''}</button>`; }).join('')}</div>`
      : `<p class="muted">제작 대기 중인 새 가게가 없어요. 드라이브에 폴더를 올리면 자동으로 떠요.</p>`;
    const inbox = d.inbox.length ? d.inbox.map((it, i) => `
      <li class="mu-file${it.done ? ' done' : ''}">
        <div class="mu-file-main">
          <b>${esc(it.name)}</b>
          <span class="muted">${esc(it.where)} · ${when(it.mtime)} · ${Math.round(it.size / 1024)}KB${it.done ? ' · 처리함' : ''}</span>
        </div>
        <div class="mu-file-act">
          <input class="mu-id" data-i="${i}" placeholder="가게id(영어)" value="${esc(idFor(it))}" aria-label="가게id">
          <button class="btn" data-proc="${i}" ${S.busy ? 'disabled' : ''}>${S.busy === it.path ? '처리 중…' : '초안 처리'}</button>
        </div>
      </li>`).join('') : `<li class="muted">최근 30일 안에 받은 '…메뉴판.html' 파일이 없어요. 수아가 드라이브 가게 폴더나 내려받기 폴더에 저장하면 여기 떠요.</li>`;
    const logs = Object.entries(d.log).sort((a, b) => b[1].at - a[1].at).slice(0, 6).map(([id, r]) => `
      <div class="mu-res">
        <div class="mu-res-head">
          <b>${esc(r.folder || id)}</b> <span class="muted">${esc(id)} · ${when(r.at)}</span>
          <span class="mu-tag ${r.errors ? 'bad' : 'ok'}">오류 ${r.errors ?? '?'} · 경고 ${r.warnings ?? '?'}</span>
        </div>
        <div class="muted mu-sum">${esc(r.summary || r.extract || '')}${r.shopExists ? ' · 이미 있는 가게 폴더' : ''}</div>
        ${r.lines && r.lines.length ? `<details><summary>점검 줄 ${r.lines.length}개 보기</summary><pre>${esc(r.lines.join('\n'))}</pre></details>` : ''}
        ${r.broken ? `<div class="mu-broken">멈춤 — 도구가 처리 못 하는 것: ${esc(r.broken)}</div>` : `<button class="btn mu-hand" data-hand="${esc(id)}">비서실장 지시창에 넣기</button>`}
      </div>`).join('') || '<p class="muted">아직 처리한 초안이 없어요.</p>';

    root().innerHTML = `
      <div class="mu">
        <div class="mu-hero">
          <img class="mu-face" src="/static/muse/suah-face.webp" alt="" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'mu-face mu-face-txt',textContent:'수아'}))">
          <div>
            <h3>수아 <span class="muted">뮤즈 AI · 메뉴 초안 담당</span></h3>
            <p>"메뉴판 사진은 제가 먼저 읽어서 5개 언어 초안으로 드릴게요! 가격 확정이랑 배포는 비서실장님 팀이 꼼꼼히 봐 주세요 😊"</p>
            <p class="muted">맡는 일: 메뉴판 읽기·메뉴 표·5개 언어 초안 · 안 맡는 일: 가격 확정·사진 고르기·배포·결재</p>
          </div>
        </div>

        <section class="mu-step">
          <h4>① 수아에게 보낼 지시문 <span class="muted">(제작 전 가게를 누르면 지시문이 자동 복사돼요)</span></h4>
          ${pendingBtns}
          <div class="mu-row">
            <input id="mu-folder" list="mu-folders" placeholder="드라이브 가게 폴더 이름(예: 기사식당)" value="${esc(S.folder)}">
            <datalist id="mu-folders">${opts}</datalist>
            <select id="mu-kind"><option value="listing"${S.kind === 'listing' ? ' selected' : ''}>가게 찾기용</option><option value="full"${S.kind === 'full' ? ' selected' : ''}>정식</option></select>
            <button class="btn" id="mu-make">지시문 만들기</button>
          </div>
          ${S.prompt ? `<textarea id="mu-prompt" rows="9">${esc(S.prompt)}</textarea>
          <div class="mu-row"><button class="btn" id="mu-copy">복사</button><a class="mu-link" href="https://muse.ai/" target="_blank" rel="noopener">뮤즈 열기 ↗</a>
          <span class="muted">보내기는 캡틴이 뮤즈 채팅에서 직접 해 주세요.</span></div>` : ''}
          ${d.templateOk ? '' : '<p class="mu-warn">docs/muse-prompt.md 에서 지시문 틀을 못 찾았어요.</p>'}
        </section>

        <section class="mu-step">
          <h4>② 수아가 만든 초안 <button class="mu-mini" id="mu-reload">새로 고침</button></h4>
          <ul class="mu-files">${inbox}</ul>
          <p class="muted">찾는 곳: 내려받기 폴더 · 드라이브 QR메뉴판 가게 폴더. [초안 처리]는 스크립트로 데이터 뽑기·자동 점검만 해요(AI 토큰 0).</p>
        </section>

        <section class="mu-step">
          <h4>③ 처리 결과 → 비서실장에게</h4>
          ${logs}
          <p class="muted">지시창에 글이 들어가면 확인하고 [보내기]를 눌러 주세요. 수아 초안 지시는 메뉴판 읽기를 건너뛰고 가격 대조를 무료 감찰관이 맡아요.</p>
        </section>
      </div>`;
  }

  root().addEventListener('input', e => {
    if (e.target.classList.contains('mu-id')) S.ids[S.data.inbox[+e.target.dataset.i].path] = e.target.value.trim().toLowerCase();
    if (e.target.id === 'mu-folder') S.folder = e.target.value.trim();
    if (e.target.id === 'mu-prompt') S.prompt = e.target.value;
  });
  root().addEventListener('change', e => { if (e.target.id === 'mu-kind') S.kind = e.target.value; });
  root().addEventListener('click', async e => {
    const t = e.target;
    if (t.id === 'mu-reload') return load();
    if (t.dataset.pick) {
      S.folder = t.dataset.pick;
      const r = await post('/api/muse/prompt', { folder: S.folder, kind: S.kind });
      S.prompt = r.text || '';
      render();
      if (S.prompt) {
        const ok = await copyPrompt(S.prompt);
        say(ok ? `${S.folder} 지시문을 복사했어요! 뮤즈 채팅에 붙여넣어 주세요` : `${S.folder} 지시문을 만들었어요. 아래 복사 버튼을 눌러 주세요`);
      }
      return;
    }
    if (t.id === 'mu-make') {
      if (!S.folder) return say('위 제작 전 가게 버튼을 누르거나 폴더 이름을 적어 주세요');
      const r = await post('/api/muse/prompt', { folder: S.folder, kind: S.kind });
      S.prompt = r.text || ''; render();
      if (S.prompt && await copyPrompt(S.prompt)) say(`${S.folder} 지시문을 복사했어요! 뮤즈 채팅에 붙여넣어 주세요`);
      return;
    }
    if (t.id === 'mu-copy') {
      if (await copyPrompt(S.prompt)) say('복사했어요. 뮤즈 채팅에 붙여넣어 주세요');
      else { $('#mu-prompt').select(); say('자동 복사가 막혀서 글을 선택해 뒀어요. Ctrl+C 를 눌러 주세요'); }
      return;
    }
    if (t.dataset.proc != null) {
      const it = S.data.inbox[+t.dataset.proc];
      const id = cleanShopId(idFor(it));
      if (!id) return say('가게id(영어 소문자, 예: sodam)를 먼저 적어 주세요');
      const folder = it.where === '드라이브' ? it.path.split(/[\\/]/).slice(-2, -1)[0] : (S.folder || it.name.replace(/_?메뉴판.*$/, ''));
      S.busy = it.path; render();
      const r = await post('/api/muse/process', { id, path: it.path, folder, kind: S.kind });
      S.busy = '';
      if (r.error) say(r.error); else say(`처리 끝: 오류 ${r.errors} · 경고 ${r.warnings}`);
      return load();
    }
    if (t.dataset.hand) {
      const r = await post('/api/muse/order-text', { id: t.dataset.hand });
      if (r.error) return say(r.error);
      const box = $('#order-text');
      if (!box) return say('지시창을 못 찾았어요');
      box.value = r.text;
      box.dispatchEvent(new Event('input', { bubbles: true }));
      box.scrollIntoView({ behavior: 'smooth', block: 'center' });
      box.focus();
      say('지시창에 넣었어요. 확인하고 [보내기]를 눌러 주세요');
    }
  });

  window.Muse = { open() { load(); startAutoRefresh(); } };
})();
