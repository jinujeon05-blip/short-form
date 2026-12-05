// 방문 기록 받는 곳. 메뉴판 페이지가 sendBeacon 으로 보낸다 (POST, 본문은 글자 JSON).
const { put } = require('@vercel/blob');
const L = require('./_lib');

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') { res.setHeader('Access-Control-Allow-Headers', 'content-type'); return res.status(204).end(); }
  // 사장님 자료실 공개 여부(2026-12-04, 함수 수를 늘리지 않으려고 여기에): 켜졌을 때만 PDF 무작위 이름을 알려 준다
  if (req.method === 'GET' && req.query.guide) {
    try {
      const G = require('./_guide'), c = await G.readCfg();
      res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=20, stale-while-revalidate=60');
      return res.json(c.on ? { on: true, files: G.FILES } : { on: false });
    } catch (e) { console.error('guide 읽기 실패', e && e.message); return res.json({ on: false }); }
  }
  if (req.method !== 'POST') return res.status(405).end();
  try {
    let b = req.body;
    if (typeof b === 'string') b = JSON.parse(b || '{}');
    b = b && typeof b === 'object' ? b : {};
    const ua = String(req.headers['user-agent'] || '');
    if (!ua || L.BOT.test(ua)) return res.status(204).end(); // 로봇 제외
    // 운영자 팝업 숫자(2026-12-02): e = show(보임) · stores(가게 더 보기) · talk(사장님 상담) · close(닫기)
    if (b.e) {
      const ev = String(b.e), pshop = String(b.shop || '');
      if (!['show', 'stores', 'talk', 'close'].includes(ev) || !L.validShop(pshop)) return res.status(204).end();
      const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim();
      const date = L.dateOf();
      await put(`pev/${date}/${pshop}/${ev}.${L.visitorId(ip, ua, date, pshop)}.${require('crypto').randomBytes(3).toString('hex')}`, '1', { access: 'public', addRandomSuffix: false, contentType: 'text/plain' });
      return res.status(204).end();
    }
    if (String(b.s || '') === 'pcpreview') return res.status(204).end(); // 가게 찾기 PC 폰 미리보기(2026-12-05)는 방문으로 안 셈
    const shop = L.shopFrom(String(b.h || '').slice(0, 80), String(b.p || '').slice(0, 120));
    if (!shop) return res.status(204).end();
    const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim();
    const date = L.dateOf();
    let refHost = '';
    try { refHost = new URL(String(b.r || '')).hostname; } catch {}
    const hit = {
      date, shop,
      vid: L.visitorId(ip, ua, date, shop),
      lang: String(b.l || '').slice(0, 8),
      cc: String(req.headers['x-vercel-ip-country'] || '').slice(0, 2),
      dev: L.deviceOf(ua, Number(b.w) || 0),
      src: L.srcOf(String(b.s || ''), refHost || String(b.r || ''), String(b.h || '')),
      app: L.appOf(ua),
      pl: L.phoneLangOf(req.headers['accept-language']),
    };
    await put(L.encodeHit(hit), '1', { access: 'public', addRandomSuffix: false, contentType: 'text/plain' });
    return res.status(204).end();
  } catch (e) {
    console.error('hit 실패', e && e.message);
    return res.status(204).end(); // 손님 화면에는 영향 없게 항상 성공으로 답한다
  }
};
