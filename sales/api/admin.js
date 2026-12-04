// 관리자 전용 기능 모음 (헤더 x-admin-key). ?action= 으로 구분한다.
//   crm-get / crm-set    가게별 영업 상태·연락처·메모·진행 기록 (비밀 저장소 sec/crm)
//   owner-pw / owner-pw-off  점주 비밀번호 새로 만들기(한 번만 보여 줌) / 끄기
//   log-list             최근 활동 기록
//   report-link          사장님께 보낼 월간 리포트 링크
const L = require('./_lib');
const S = require('./_store');

const STATUS = ['listing', 'pitched', 'talking', 'contracted', 'paused'];
const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const actor = await L.actorFor(req, '');
  if (actor === 'blocked') return res.status(429).json({ error: 'blocked' });
  if (actor !== 'admin') return res.status(401).json({ error: 'unauthorized' });
  const action = String(req.query.action || '');
  try {
    if (action === 'crm-get') {
      const crm = await S.getSecret('sec/crm', { shops: {} });
      const owners = {};
      for (const b of await S.listAll('sec/owners/')) { const m = b.pathname.match(/^sec\/owners\/([a-z0-9]+)-/); if (m) owners[m[1]] = S.ts(b); }
      const custom = {};
      for (const b of await S.listAll('menu/')) { const m = b.pathname.match(/^menu\/([a-z0-9]+)\.json$/); if (m) custom[m[1]] = S.ts(b); }
      return res.json({ crm, owners, custom });
    }
    if (action === 'popup-get') { // 운영자 팝업: 스위치로 정한 값 + 기본으로 켜지는 가게(가게 찾기용) 목록
      const P = require('./_popup');
      const c = await P.readCfg(true);
      return res.json({ shops: c.shops, defaults: [...P.listingSet()], designs: c.designs || {}, design: c.design || 'basic', msgs: c.msgs || {}, msg: c.msg || 'notice' });
    }
    if (action === 'guide-get') { // 사장님 자료실(/guide) 공개 스위치
      return res.json(await require('./_guide').readCfg());
    }
    if (action === 'log-list') {
      const days = [0, 1, 2].map((i) => L.dateOf(Date.now() - i * 86400000));
      const rows = [];
      for (const d of days) for (const b of await S.listAll(`log/${d}/`)) {
        const f = b.pathname.split('/')[2].split('.');
        rows.push({ ts: Number(f[0]), actor: f[1], action: f[2], shop: f[3] });
      }
      const fails = (await S.listAll(`sec/fail/${new Date().toISOString().slice(0, 13).replace(/[^0-9]/g, '')}/`)).length;
      return res.json({ rows: rows.sort((a, b) => b.ts - a.ts).slice(0, 120), failsThisHour: fails });
    }
    if (req.method !== 'POST') return res.status(405).end();
    const body = L.readBody(req);
    if (action === 'popup-design-all') { // 켜진 모든 가게에 같은 팝업 디자인(가게별로 따로 정한 것은 지움)
      const P = require('./_popup');
      if (!P.DESIGN_IDS.includes(body.design)) return res.status(400).json({ error: 'bad_design' });
      const c = await P.setAllDesign(body.design);
      await L.logEvent('admin', 'popup-design', 'all');
      return res.json({ ok: true, designs: c.designs, design: c.design });
    }
    if (action === 'popup-msg-all') { // 켜진 모든 가게에 같은 팝업 문구(가게별로 따로 정한 것은 지움)
      const P = require('./_popup');
      if (!P.MSG_IDS.includes(body.msg)) return res.status(400).json({ error: 'bad_msg' });
      const c = await P.setAllMsg(body.msg);
      await L.logEvent('admin', 'popup-msg', 'all');
      return res.json({ ok: true, msgs: c.msgs, msg: c.msg });
    }
    if (action === 'guide-set') {
      const c = await require('./_guide').setOn(body.on === true);
      await L.logEvent('admin', c.on ? 'guide-on' : 'guide-off', 'na');
      return res.json(c);
    }
    const shop = String(body.shop || '');
    if (!L.validShop(shop)) return res.status(400).json({ error: 'bad_shop' });
    if (action === 'crm-set') {
      const crm = await S.getSecret('sec/crm', { shops: {} });
      const cur = (crm.shops[shop] ||= { status: 'listing', contact: {}, memo: '', next: '', fee: '', history: [] });
      const p = body.patch || {};
      let popupOff = false;
      if (STATUS.includes(p.status)) { if (p.status === 'contracted' && cur.status !== 'contracted') popupOff = true; cur.status = p.status; }
      if (p.contact && typeof p.contact === 'object') cur.contact = { name: str(p.contact.name, 60), phone: str(p.contact.phone, 40), zalo: str(p.contact.zalo, 40), kakao: str(p.contact.kakao, 40), note: str(p.contact.note, 200) };
      if (typeof p.memo === 'string') cur.memo = str(p.memo, 2000);
      if (typeof p.next === 'string') cur.next = /^\d{4}-\d{2}-\d{2}$/.test(p.next) ? p.next : '';
      if (typeof p.fee === 'string') cur.fee = str(p.fee, 60);
      if (body.note && String(body.note).trim()) { cur.history = [{ ts: Date.now(), text: str(String(body.note).trim(), 300) }, ...(cur.history || [])].slice(0, 100); }
      await S.setSecret('sec/crm', crm);
      await L.logEvent('admin', 'crm', shop);
      // 정식 계약으로 바꾸면 운영자 팝업을 자동으로 끈다(2026-12-02 추천 3)
      let popup;
      if (popupOff) { try { popup = (await require('./_popup').setOn(shop, false)).shops; await L.logEvent('admin', 'popup-off', shop); } catch (e) { console.error('popup 자동 끄기 실패', shop, e && e.message); } }
      return res.json({ ok: true, entry: cur, popup });
    }
    if (action === 'popup-set') {
      const on = body.on === true ? true : body.on === false ? false : null;
      const c = await require('./_popup').setOn(shop, on);
      await L.logEvent('admin', on === null ? 'popup-def' : on ? 'popup-on' : 'popup-off', shop);
      return res.json({ ok: true, shops: c.shops });
    }
    if (action === 'popup-design') { // 이 가게만 팝업 디자인 바꾸기(design 이 null 이면 전체 기본을 따름)
      const P = require('./_popup');
      const design = body.design === null ? null : body.design;
      if (design !== null && !P.DESIGN_IDS.includes(design)) return res.status(400).json({ error: 'bad_design' });
      const c = await P.setDesign(shop, design);
      await L.logEvent('admin', 'popup-design', shop);
      return res.json({ ok: true, designs: c.designs, design: c.design });
    }
    if (action === 'popup-msg') { // 이 가게만 팝업 문구 바꾸기(msg 가 null 이면 전체 기본을 따름)
      const P = require('./_popup');
      const msg = body.msg === null ? null : body.msg;
      if (msg !== null && !P.MSG_IDS.includes(msg)) return res.status(400).json({ error: 'bad_msg' });
      const c = await P.setMsg(shop, msg);
      await L.logEvent('admin', 'popup-msg', shop);
      return res.json({ ok: true, msgs: c.msgs, msg: c.msg });
    }
    if (action === 'owner-pw') {
      const password = L.newPassword();
      const salt = S.rand(8);
      await S.setSecret(`sec/owners/${shop}`, { salt, hash: L.hashPw(password, salt), createdAt: Date.now() });
      await L.logEvent('admin', 'owner-pw', shop);
      return res.json({ ok: true, password });
    }
    if (action === 'owner-pw-off') {
      await S.remove(`sec/owners/${shop}-`);
      await L.logEvent('admin', 'owner-off', shop);
      return res.json({ ok: true });
    }
    if (action === 'report-link') {
      const days = Math.min(Math.max(parseInt(body.days, 10) || 30, 7), 92);
      return res.json({ ok: true, url: `https://qrmenuasia.com/report/?shop=${shop}&days=${days}&t=${L.reportToken(shop)}` });
    }
    return res.status(400).json({ error: 'bad_action' });
  } catch (e) {
    console.error('admin 실패', action, e && e.message);
    return res.status(500).json({ error: 'failed' });
  }
};
