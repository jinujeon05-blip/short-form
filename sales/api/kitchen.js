// 주방 화면(태블릿·폰) API + 관리자 설정. ?action= 으로 구분한다.
// 주방 기기 (헤더 x-kitchen-token, 로그인만 열쇠 없음):
//   POST login     {shop, pin}            → { token }  (60일)
//   GET  poll      ?shop=&since=<ts>      → 바뀐 게 없으면 { same:true }, 있으면 { ts, cfg, orders:[{id,url,status}], calls:[{id,url,status}] }
//   POST status    {shop, id, status}     cooking | done | cancel (직원 호출 [확인]도 done)
//   POST beat      {shop, device, name, printer}  5분마다 "켜져 있어요"
//   GET  layout    ?shop=                 → { layout, layoutTs }  테이블 배치도(없으면 layout:null → 화면이 기본 배치를 그림)
//   POST layout    {shop, layout}         배치도 저장(모든 주방 기기가 같이 봄)
//   POST clear     {shop, table}          '자리 정리'(손님 나감) → 그 테이블 지난 주문을 배치도에서 빼고, 손님 폰의 '자리 표'를 끝낸다
//   GET  push-key                         → { enabled, key }  휴대폰 알림을 쓸 수 있는지·공개 키(VAPID 환경변수가 없으면 enabled:false)
//   POST push-on   {shop, sub, name, dev} 이 폰으로 접수 알림 받기 켜기(브라우저 구독 저장, 가게당 30대)
//   POST push-off  {shop, endpoint}       끄기
//   POST push-test {shop}                 알림이 켜진 모든 폰에 시험 알림
//   (status 의 body.dev = 접수를 누른 기기 → 그 기기 폰에는 알림을 안 보냄)
// 관리자 (헤더 x-admin-key):
//   GET  k-get     ?shop=                 → 설정·PIN 여부·기기 목록·오늘 주문 수
//   POST k-set     {shop, patch}          주문 받기 켜기/끄기, 테이블 QR 열쇠, 확인 간격, 기본 프린터
//   POST k-pin     {shop}                 주방 PIN 새로 만들기(한 번만 보여 줌, 기존 기기 모두 로그아웃)
//   POST k-logout  {shop}                 모든 주방 기기 로그아웃
//   POST k-floor   {shop}                 운영자 배치 편집용 주방 열쇠(2시간) → /kitchen/?shop=…#op=<열쇠>
//   POST k-tables  {shop, from, to}       테이블별 QR 주소(열쇠 포함)
//   POST k-test    {shop}                 시험 주문 1건 넣기
const L = require('./_lib');
const S = require('./_store');
const K = require('./_kitchen');

const P = require('./_push');

const str = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
const ID = /^[0-9]+-[a-f0-9]+$/;
// 직원 호출(r-<id>.json)이면 true — 호출 [확인]은 'done' 이라 접수(cooking)와 겹치진 않지만, 안전하게 한 번 더 거른다
const orderIsCall = async (shop, id) => {
  const base = `${K.dir(shop)}/${K.dateOfId(id)}/`;
  return (await S.listAll(`${base}r-${id}.json`)).some((b) => b.pathname === `${base}r-${id}.json`);
};

async function kitchenApi(req, res, action) {
  if (action === 'login') {
    if (req.method !== 'POST') return res.status(405).end();
    const { shop, pin } = L.readBody(req);
    if (!L.validShop(shop) || !pin) return res.status(400).json({ error: 'bad_request' });
    if (await L.isBlocked(req)) return res.status(429).json({ error: 'blocked' });
    const rec = await S.getSecret(`sec/kitchen/${shop}`);
    const ok = rec && L.safeEq(L.hashPw(String(pin).replace(/\s/g, ''), rec.salt), rec.hash);
    if (!ok) { await L.addFail(req).catch(() => {}); return res.status(401).json({ error: 'wrong' }); }
    const bell = await K.readBell(shop);
    await L.logEvent('kitchen', 'k-login', shop);
    return res.json({ ok: true, token: K.kitchenToken(shop, bell.gen) });
  }
  const shop = String((req.method === 'GET' ? req.query.shop : L.readBody(req).shop) || '');
  if (!L.validShop(shop)) return res.status(400).json({ error: 'bad_shop' });
  const bell = await K.readBell(shop);
  if (!K.verifyKitchen(req.headers['x-kitchen-token'], shop, bell.gen)) return res.status(401).json({ error: 'unauthorized' });
  const cfg = { on: bell.on, poll: bell.poll, printer: bell.printer, paper: bell.paper };

  if (action === 'poll') {
    const since = Number(req.query.since) || 0, ts = await K.stamp(shop);
    if (since && ts <= since) return res.json({ same: true, ts: since, cfg, layoutTs: bell.layoutTs || 0 });
    const st = await K.listState(shop);
    return res.json({ ts: ts || 1, cfg, orders: st.orders, calls: st.calls, clears: st.clears, layoutTs: bell.layoutTs || 0 });
  }
  if (action === 'push-key') return res.json({ enabled: P.enabled(), key: P.enabled() ? P.PUBLIC() : '' }); // GET: 알림 켜기 버튼을 보일지·공개 키
  if (action === 'layout' && req.method === 'GET') return res.json({ layout: await K.readLayout(shop, bell), layoutTs: bell.layoutTs || 0 });
  if (req.method !== 'POST') return res.status(405).end();
  const body = L.readBody(req);
  if (action === 'status') {
    if (!ID.test(String(body.id)) || !K.STATUSES.includes(body.status)) return res.status(400).json({ error: 'bad_request' });
    await K.putFile(`${K.dir(shop)}/${K.dateOfId(body.id)}/s-${body.id}.${body.status}`, '1', 'text/plain');
    await K.bump(shop);
    // 주문을 [접수]하면 알림을 켜 둔 주방 직원 폰으로 알림(2026-12-02). 직원 호출(r-)은 제외, 실패해도 접수는 성공으로 돌려준다.
    let push;
    if (body.status === 'cooking' && P.enabled() && body.id.length && !(await orderIsCall(shop, body.id))) {
      try { push = await P.sendAll(shop, await P.acceptPayload(shop, body.id), str(body.dev, 16).replace(/[^a-z0-9]/gi, '')); } catch (e) { console.error('push 접수 알림 실패', e && e.message); }
    }
    return res.json({ ok: true, ...(push ? { push } : {}) });
  }
  // ── 휴대폰 알림 켜기·끄기·시험 ──
  if (action === 'push-on') {
    if (!P.enabled()) return res.status(503).json({ error: 'push_off' });
    const sub = P.cleanSub(body.sub);
    if (!sub) return res.status(400).json({ error: 'bad_sub' });
    if ((await P.list(shop)).length >= 30) return res.status(409).json({ error: 'too_many' }); // 가게당 30대까지
    await P.save(shop, sub, body.name, String(body.dev || '').replace(/[^a-z0-9]/gi, ''));
    return res.json({ ok: true });
  }
  if (action === 'push-off') {
    const ep = String(body.endpoint || '');
    if (!/^https:\/\//.test(ep)) return res.status(400).json({ error: 'bad_request' });
    await P.remove(shop, ep);
    return res.json({ ok: true });
  }
  if (action === 'push-test') {
    if (!P.enabled()) return res.status(503).json({ error: 'push_off' });
    const r = await P.sendAll(shop, { title: 'Thử thông báo / 알림 시험', body: 'Điện thoại này nhận được thông báo. / 이 폰으로 알림이 잘 와요.', tag: 'push-test', url: `/kitchen/?shop=${shop}` }, '');
    return res.json({ ok: true, ...r });
  }
  if (action === 'layout') {
    const layout = K.cleanLayout(body.layout);
    if (!layout) return res.status(400).json({ error: 'bad_layout' });
    const layoutTs = Date.now();
    await K.writeLayout(shop, layout, layoutTs);
    await K.touch(shop, bell, { layoutTs });
    await L.logEvent('kitchen', 'k-layout', shop);
    return res.json({ ok: true, layoutTs, layout });
  }
  if (action === 'clear') {
    const table = K.tableNorm(body.table);
    if (!table) return res.status(400).json({ error: 'bad_request' });
    const at = Date.now();
    await K.putFile(K.clearPath(shop, table, at), '1', 'text/plain');
    await K.markClear(shop, table); // 그 테이블 손님 '자리 표'도 끝(가게 밖에서 주문 못 하게, 2026-11-23)
    await K.bump(shop);
    return res.json({ ok: true, at });
  }
  if (action === 'beat') {
    const dev = String(body.device || '').replace(/[^a-z0-9]/gi, '').slice(0, 16);
    if (!dev) return res.status(400).json({ error: 'bad_request' });
    await K.putFile(`${K.dir(shop)}/dev/${dev}.json`, JSON.stringify({ name: str(body.name, 40), printer: str(body.printer, 12), ua: str(String(req.headers['user-agent'] || ''), 160), at: Date.now() }));
    return res.json({ ok: true, cfg });
  }
  return res.status(400).json({ error: 'bad_action' });
}

async function adminApi(req, res, action) {
  const actor = await L.actorFor(req, '');
  if (actor === 'blocked') return res.status(429).json({ error: 'blocked' });
  if (actor !== 'admin') return res.status(401).json({ error: 'unauthorized' });
  const body = req.method === 'POST' ? L.readBody(req) : {};
  const shop = String((req.method === 'GET' ? req.query.shop : body.shop) || '');
  if (!L.validShop(shop)) return res.status(400).json({ error: 'bad_shop' });
  const bell = await K.readBell(shop);

  if (action === 'k-get') {
    const base = K.dir(shop), devices = [];
    for (const b of await S.listAll(`${base}/dev/`)) {
      try { const r = await fetch(b.url + '?v=' + S.ts(b), { cache: 'no-store' }); if (r.ok) devices.push({ id: b.pathname.split('/').pop().replace(/\.json$/, ''), ...(await r.json()) }); } catch {}
    }
    const orders = await K.listOrders(shop), today = L.dateOf();
    const todayCount = orders.filter((o) => K.dateOfId(o.id) === today).length;
    return res.json({ cfg: { on: bell.on, needKey: bell.needKey, poll: bell.poll, printer: bell.printer, paper: bell.paper }, hasPin: await S.hasSecret(`sec/kitchen/${shop}`), devices: devices.sort((a, b) => b.at - a.at), todayCount, lastOrder: await K.stamp(shop) });
  }
  if (req.method !== 'POST') return res.status(405).end();
  if (action === 'k-set') {
    const p = body.patch || {}, next = { ...bell };
    if (typeof p.on === 'boolean') next.on = p.on;
    if (typeof p.needKey === 'boolean') next.needKey = p.needKey;
    if ([5, 10, 15, 20, 30].includes(p.poll)) next.poll = p.poll;
    if (['rawbt', 'browser', 'none'].includes(p.printer)) next.printer = p.printer;
    if ([58, 80].includes(p.paper)) next.paper = p.paper;
    await K.touch(shop, next);
    await L.logEvent('admin', 'k-set', shop);
    return res.json({ ok: true });
  }
  if (action === 'k-pin') {
    const pin = String(require('crypto').randomInt(0, 1e6)).padStart(6, '0');
    const salt = S.rand(8);
    await S.setSecret(`sec/kitchen/${shop}`, { salt, hash: L.hashPw(pin, salt), createdAt: Date.now() });
    await K.touch(shop, bell, { gen: (bell.gen || 1) + 1 });
    await L.logEvent('admin', 'k-pin', shop);
    return res.json({ ok: true, pin });
  }
  if (action === 'k-logout') {
    await K.touch(shop, bell, { gen: (bell.gen || 1) + 1 });
    await S.remove(`${K.dir(shop)}/dev/`);
    await L.logEvent('admin', 'k-logout', shop);
    return res.json({ ok: true });
  }
  if (action === 'k-floor') {
    // 운영자가 점주 PIN 없이 배치도를 고칠 때 쓰는 2시간짜리 주방 열쇠(주방 화면은 기기에 저장하지 않는다, 2026-11-20)
    if (req.method !== 'POST') return res.status(405).end();
    await L.logEvent('admin', 'k-floor', shop);
    return res.json({ ok: true, token: K.kitchenToken(shop, bell.gen, 2 * 3600e3) });
  }
  if (action === 'k-tables') {
    const from = Math.max(1, parseInt(body.from, 10) || 1), to = Math.min(from + 99, Math.max(from, parseInt(body.to, 10) || from));
    const rows = [];
    for (let t = from; t <= to; t++) rows.push({ table: String(t), url: `https://${shop}.qrmenuasia.com/?t=${t}&k=${K.tableKey(shop, t)}&utm_source=qr` });
    return res.json({ ok: true, rows });
  }
  if (action === 'k-test') {
    const today = L.dateOf(), id = K.newId(), no = await K.nextNo(shop, today);
    const order = { id, no, at: Date.now(), table: 'TEST', note: '시험 주문입니다 · Đơn thử nghiệm', lang: 'ko', currency: '₫', test: true,
      items: [{ name: 'Món thử nghiệm A', sub: '시험 메뉴 A', q: 2, price: 200000 }, { name: 'Món thử nghiệm B', sub: '시험 메뉴 B', q: 1, price: null }], total: 200000, market: true };
    await K.putFile(`${K.dir(shop)}/${today}/o-${id}.json`, JSON.stringify(order));
    await K.bump(shop);
    await L.logEvent('admin', 'k-test', shop);
    return res.json({ ok: true, no });
  }
  return res.status(400).json({ error: 'bad_action' });
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const action = String((req.query && req.query.action) || '');
  try {
    if (action.startsWith('k-')) return await adminApi(req, res, action);
    return await kitchenApi(req, res, action);
  } catch (e) {
    console.error('kitchen 실패', action, e && e.message);
    return res.status(500).json({ error: 'failed' });
  }
};
