// 휴대폰 알림(웹 푸시) 공용 함수 — 파일 이름이 _ 로 시작 → API 로 열리지 않음 (2026-12-02 캡틴 가-1)
// 홀 직원이 주문을 [접수]하면, 알림을 켜 둔 주방 직원 폰으로 알림을 보낸다. 비용 0원(웹 표준 Web Push, 앱·계정 필요 없음).
// 필요한 환경변수(Vercel, 둘 다 없으면 이 기능은 통째로 꺼진 것으로 본다): VAPID_PUBLIC · VAPID_PRIVATE
//   만드는 법: node tools/push-keys.mjs  (한 번만. 비공개 키는 사용자가 직접 Vercel 환경변수에 넣는다)
// 저장: kq/<가게>/<열쇠>/push/<구독 해시>.json  {sub, name, dev, at}  (구독 1개 = 파일 1개, 동시에 켜도 안 덮어씀)
// ★ 스위치(2026-12-03 캡틴 결정으로 보류): false 면 환경변수와 상관없이 이 기능 전체가 꺼진다.
//   (push-key 가 enabled:false → 주방 화면 '휴대폰 알림' 줄 숨김, 접수 때 발송 없음, 알림 시험·켜기 503)
//   이유: 알림을 켜려면 주방 PIN 로그인이 필요한데 로그인하면 주문 합계 금액·오늘 완료 주문이 보여 직원이 매출을 알 수 있음.
//   다시 켜려면 true + '알림 전용 로그인(금액·주문 화면 없이 알림만)' 보완 후. 상세 docs/admin-system.md '휴대폰 알림'.
const PUSH_ON = false;
const crypto = require('crypto');
const K = require('./_kitchen');
const S = require('./_store');
const L = require('./_lib');

const PUBLIC = () => process.env.VAPID_PUBLIC || '';
const enabled = () => PUSH_ON && !!(process.env.VAPID_PUBLIC && process.env.VAPID_PRIVATE);

let wp = null;
function lib() {
  if (!wp) {
    wp = require('web-push');
    // subject 는 연락처 주소(웹사이트 주소면 됨). 개인 이메일은 쓰지 않는다.
    wp.setVapidDetails('https://qrmenuasia.com', process.env.VAPID_PUBLIC, process.env.VAPID_PRIVATE);
  }
  return wp;
}
// 시험용: 가짜 web-push 로 바꿔 끼운다
const _inject = (m) => { wp = m; };

const subHash = (endpoint) => crypto.createHash('sha256').update(String(endpoint)).digest('hex').slice(0, 24);
const subPath = (shop, endpoint) => `${K.dir(shop)}/push/${subHash(endpoint)}.json`;

// 브라우저가 준 구독 검사: https 주소 + 키 2개
function cleanSub(v) {
  if (!v || typeof v !== 'object') return null;
  const ep = String(v.endpoint || ''), k = v.keys || {};
  if (!/^https:\/\//.test(ep) || ep.length > 600) return null;
  const p256dh = String(k.p256dh || ''), auth = String(k.auth || '');
  if (!/^[A-Za-z0-9_-]{20,200}$/.test(p256dh) || !/^[A-Za-z0-9_-]{8,60}$/.test(auth)) return null;
  return { endpoint: ep, keys: { p256dh, auth } };
}

async function save(shop, sub, name, dev) {
  await K.putFile(subPath(shop, sub.endpoint), JSON.stringify({ sub, name: String(name || '').slice(0, 30), dev: String(dev || '').slice(0, 16), at: Date.now() }));
}
async function remove(shop, endpoint) {
  await S.remove(subPath(shop, endpoint));
}
async function list(shop) {
  const out = [];
  for (const b of await S.listAll(`${K.dir(shop)}/push/`)) {
    try { const r = await fetch(b.url + '?v=' + S.ts(b), { cache: 'no-store' }); if (r.ok) out.push(await r.json()); } catch {}
  }
  return out;
}

// payload: {title, body, tag}. skipDev = 방금 접수를 누른 기기(자기 폰에는 안 울림). 죽은 구독(404/410)은 지운다.
async function sendAll(shop, payload, skipDev) {
  if (!enabled()) return { sent: 0, failed: 0, skipped: 0, off: true };
  const subs = await list(shop);
  const w = lib(), body = JSON.stringify(payload);
  let sent = 0, failed = 0, skipped = 0;
  await Promise.allSettled(subs.map(async (s) => {
    if (skipDev && s.dev && s.dev === skipDev) { skipped++; return; }
    try { await w.sendNotification(s.sub, body, { TTL: 600, urgency: 'high', timeout: 8000 }); sent++; }
    catch (e) {
      failed++;
      if (e && (e.statusCode === 404 || e.statusCode === 410)) await remove(shop, s.sub.endpoint).catch(() => {});
      else console.error('push 실패', e && (e.statusCode || e.message));
    }
  }));
  return { sent, failed, skipped };
}

// 접수 알림 글: 베트남어 + 한국어 한 줄씩. 주문 파일(o-<id>.json)에서 테이블·번호·메뉴를 읽는다.
async function acceptPayload(shop, id) {
  let d = null;
  try {
    const base = `${K.dir(shop)}/${K.dateOfId(id)}/`;
    const f = (await S.listAll(`${base}o-${id}.json`)).find((b) => b.pathname === `${base}o-${id}.json`);
    if (f) { const r = await fetch(f.url); if (r.ok) d = await r.json(); }
  } catch {}
  if (!d) return { title: 'Đơn mới / 새 주문', body: 'Đã nhận đơn. Hãy làm món. / 주문이 접수됐어요.', tag: 'o-' + id, url: `/kitchen/?shop=${shop}` };
  const items = (d.items || []).slice(0, 6).map((x) => `${x.q}× ${x.name}`).join(', ');
  const more = (d.items || []).length > 6 ? ` +${d.items.length - 6}` : '';
  return { title: `Bàn ${d.table} · #${d.no} / 테이블 ${d.table}`, body: (items + more).slice(0, 180) + (d.note ? ` · ${d.note}`.slice(0, 60) : ''), tag: 'o-' + id, url: `/kitchen/?shop=${shop}` };
}

module.exports = { enabled, PUBLIC, cleanSub, save, remove, list, sendAll, acceptPayload, _inject, subHash };
