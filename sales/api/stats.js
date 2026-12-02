// 관리 화면용 집계. 비밀번호(x-admin-key)가 맞아야만 답한다.
const { list } = require('@vercel/blob');
const L = require('./_lib');

// 운영자 팝업 숫자: 가게별 { show, stores, talk, close } = 그 일을 한 사람 수(하루 단위 중복 제거)
function popupAgg(paths) {
  const out = {}, seen = new Set();
  for (const p of paths) {
    const m = p.match(/^pev\/(\d{4}-\d{2}-\d{2})\/([a-z0-9]+)\/([a-z]+)\.([^.]+)\./);
    if (!m || seen.has(p.slice(0, p.lastIndexOf('.')))) continue;
    seen.add(p.slice(0, p.lastIndexOf('.')));
    const s = (out[m[2]] ||= { show: 0, stores: 0, talk: 0, close: 0 });
    if (m[3] in s) s[m[3]]++;
  }
  return out;
}

async function listDay(date, kind = 'hits') {
  const out = [];
  let cursor;
  do {
    const r = await list({ prefix: `${kind}/${date}/`, limit: 1000, cursor });
    for (const b of r.blobs) out.push(b.pathname);
    cursor = r.hasMore ? r.cursor : undefined;
  } while (cursor);
  return out;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const actor = await L.actorFor(req, '');
  if (actor === 'blocked') return res.status(429).json({ error: 'blocked' });
  if (actor !== 'admin') return res.status(401).json({ error: 'unauthorized' });
  try {
    const days = Math.min(Math.max(parseInt(req.query.days, 10) || 30, 1), 92);
    const now = Date.now();
    const dates = [];
    for (let i = days - 1; i >= 0; i--) dates.push(L.dateOf(now - i * 86400000));
    const lists = await Promise.all(dates.map((d) => listDay(d)));
    let popup = {};
    try { popup = popupAgg((await Promise.all(dates.map((d) => listDay(d, 'pev')))).flat()); } catch (e) { console.error('stats popup 실패', e && e.message); }
    return res.status(200).json({ generatedAt: new Date().toISOString(), ...L.aggregate(lists.flat(), dates), popup });
  } catch (e) {
    console.error('stats 실패', e && e.message);
    return res.status(500).json({ error: 'failed' });
  }
};
