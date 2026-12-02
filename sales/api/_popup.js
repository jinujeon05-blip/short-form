// QR메뉴 운영자 팝업(2026-12-02 캡틴 가-1·나-1): 가게마다 켜고 끈다.
// - 기본값: 가게 찾기 목록(stores/data.js)에서 listing: true 인 가게만 켜짐, 정식 가게는 꺼짐.
// - 관리 화면 스위치로 바꾼 값은 cfg/popup-<무작위>.json 의 shops[가게] = true/false 로 남고 기본값보다 앞선다.
//   덮어쓴 Blob 은 CDN 이 옛 내용을 주므로(2026-11-16 주방 건) 쓸 때마다 새 이름 파일로 저장한다(setSecret 방식).
// - 관리 화면에서 영업 상태를 '정식·계약'으로 바꾸면 admin.js 가 이 가게를 false 로 적는다(추천 3).
const fs = require('fs');
const path = require('path');
const S = require('./_store');

const CFG = 'cfg/popup';
let listing = null;
function listingSet() {
  if (listing) return listing;
  listing = new Set();
  try {
    // 실서버(Vercel)는 /var/task/sales/... 처럼 폴더가 달라 process.cwd() 만으로는 못 찾았다(2026-12-02 배포 ENOENT) → 이 파일 기준 경로부터 찾는다
    const cand = [path.join(__dirname, '..', 'stores', 'data.js'), path.join(process.cwd(), 'stores', 'data.js'), path.join(process.cwd(), 'sales', 'stores', 'data.js')];
    const file = cand.find((f) => fs.existsSync(f));
    if (!file) throw new Error('data.js 없음: ' + cand.join(' | '));
    const txt = fs.readFileSync(file, 'utf8');
    for (const line of txt.split('\n')) {
      const m = line.match(/\{\s*id:\s*"([a-z0-9]+)"/);
      if (m && /listing:\s*true/.test(line)) listing.add(m[1]);
    }
  } catch (e) { console.error('popup data.js 읽기 실패', e && e.message); }
  return listing;
}

let cache = null, cacheAt = 0;
async function readCfg(fresh) {
  if (!fresh && cache && Date.now() - cacheAt < 60000) return cache;
  const c = await S.getSecret(CFG, null);
  cache = c && typeof c === 'object' && c.shops ? c : { shops: {} };
  cacheAt = Date.now();
  return cache;
}

const defaultOn = (shop) => listingSet().has(shop);
async function isOn(shop) {
  const v = (await readCfg()).shops[shop];
  return typeof v === 'boolean' ? v : defaultOn(shop);
}

// 디자인(2026-12-02): 가게마다 고른 디자인 designs[가게] → 없으면 전체 기본 design → 'basic'.
// id 목록은 sales/popup-rt.js 의 DESIGNS 와 같아야 한다.
const DESIGN_IDS = ['basic', 'noir', 'pop', 'mint', 'ruby', 'ticket', 'aurora', 'sheet'];
const okDesign = (d) => (DESIGN_IDS.includes(d) ? d : null);
async function designOf(shop) {
  const c = await readCfg();
  return okDesign((c.designs || {})[shop]) || okDesign(c.design) || 'basic';
}

// 문구(2026-12-02): 가게마다 고른 문구 msgs[가게] → 전체 기본 msg → 'notice'. id 는 popup-rt.js 의 MSGS 와 같아야 한다.
const MSG_IDS = ['notice', 'welcome', 'menu', 'lang', 'nearby', 'owner', 'caution'];
const okMsg = (m) => (MSG_IDS.includes(m) ? m : null);
async function msgOf(shop) {
  const c = await readCfg();
  return okMsg((c.msgs || {})[shop]) || okMsg(c.msg) || 'notice';
}

async function save(c, patch) {
  const next = { shops: c.shops, designs: c.designs || {}, design: c.design || 'basic', msgs: c.msgs || {}, msg: c.msg || 'notice', ...patch, updatedAt: Date.now() };
  await S.setSecret(CFG, next);
  cache = next; cacheAt = Date.now();
  return next;
}
// on: true/false = 스위치로 정함, null = 기본값으로 되돌림
async function setOn(shop, on) {
  const c = await readCfg(true);
  const shops = { ...c.shops };
  if (on === null) delete shops[shop]; else shops[shop] = !!on;
  return save(c, { shops });
}
// design: DESIGN_IDS 중 하나 = 이 가게만 그 디자인, null = 이 가게는 전체 기본을 따름
async function setDesign(shop, design) {
  const c = await readCfg(true);
  const designs = { ...(c.designs || {}) };
  if (design === null) delete designs[shop]; else designs[shop] = okDesign(design) || 'basic';
  return save(c, { designs });
}
// 전체 기본 디자인을 바꾸고 가게별로 따로 정한 것은 모두 지운다(켜진 모든 가게에 같은 디자인)
async function setAllDesign(design) {
  const c = await readCfg(true);
  return save(c, { design: okDesign(design) || 'basic', designs: {} });
}

// msg: MSG_IDS 중 하나 = 이 가게만 그 문구, null = 전체 기본을 따름
async function setMsg(shop, msg) {
  const c = await readCfg(true);
  const msgs = { ...(c.msgs || {}) };
  if (msg === null) delete msgs[shop]; else msgs[shop] = okMsg(msg) || 'notice';
  return save(c, { msgs });
}
async function setAllMsg(msg) {
  const c = await readCfg(true);
  return save(c, { msg: okMsg(msg) || 'notice', msgs: {} });
}

module.exports = { isOn, setOn, readCfg, defaultOn, listingSet, DESIGN_IDS, designOf, setDesign, setAllDesign, MSG_IDS, msgOf, setMsg, setAllMsg };
