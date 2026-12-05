// 수아(뮤즈) 초안 → 가게 찾기용 메뉴판을 명령 2개로 (2026-11-29 캡틴 결정 가-1, 서울곱창 504만 토큰 건)
//
//   1) node tools/muse-build.mjs <가게id> "<드라이브 폴더>" [수아 html]
//      사진 준비(photos.py prep: 복사·모음 이미지·감찰관용 줄인 사진) → 수아 데이터 뽑기(muse-extract)
//      → 가게 폴더(new-shop listing logo|sign — 수아 맨 위 그림이 있으면 그것, 없을 때만 드라이브 간판) → 수아 초안 점검(muse-lint --raw)
//      → 설정 파일 tools/muse-config/<가게id>.json 초안(가게 정보·분류 id·가격 없는 메뉴 skip 을 미리 채움)
//      → 빈 칸("TODO")만 요약해 보여 준다.
//   2) AI 가 설정 파일의 TODO 만 한 번에 채운다(문구 5개 언어·등록 정보·사진 연결·번역 fix).
//   3) node tools/muse-build.mjs <가게id> --apply
//      설정 확인 → menu.js 변환(muse-to-menu) → 점검(muse-lint) → index.html 문구 → 등록(register-shop)
//      → 소개서 QR → check-shop. 몇 번을 다시 돌려도 같은 결과(reviewer 지적을 fix 에 넣고 다시 돌린다).
//
// 왜: 서울곱창 때 비서실장이 수아 데이터를 명령으로 4번 들여다보고, index.html 문구 19곳을 손으로 바꾸고(다른 가게 파일까지 열어 봄),
// 등록 견본을 찾느라 44번 움직였다. 움직일 때마다 대화 전체를 다시 읽으니 토큰은 '움직인 횟수 × 대화 길이'다.
// 출력은 짧게 유지한다(긴 출력도 대화 길이를 늘린다).
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { isNum, isNullPrice, pickLabel, LABELS } from './muse-price.mjs';
import { broken, BROKEN_CODE, BROKEN_MARK, shopLock } from './muse-stop.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(ROOT);
const DRIVE = 'G:\\내 드라이브\\QR메뉴판';
const L = ['ko', 'en', 'zh', 'ja', 'vi'];
const TODO = 'TODO';
// --top=logo|sign : 수아 맨 위 그림이 로고인지 간판인지 캡틴 답(그림을 재서 애매할 때만 묻는다)
const TOP_ARG = (process.argv.find((a) => /^--top=(logo|sign)$/.test(a)) || '').slice(6) || null;
const AGAIN = process.argv.includes('--again'); // 이미 커밋된 가게를 처음부터 다시 만들 때만(캡틴이 시킬 때)
const [ID, ARG2, ARG3] = process.argv.slice(2).filter((a) => !a.startsWith('--top=') && a !== '--again');
const APPLY = ARG2 === '--apply';
const die = (m) => { console.error('멈춤: ' + m); process.exit(1); }; // 설정 채우기 멈춤(비서실장이 설정을 채우면 됨)
// 도구 고장 멈춤(설정으로 우회 금지, 대시보드가 실행을 끝냄) — tools/muse-stop.mjs. 아래 도구가 고장으로 멈추면 그 내용을 그대로 넘긴다
const passBroken = (c, o) => { const t = String(o); if (c === BROKEN_CODE || t.includes(BROKEN_MARK)) broken(t.slice(t.indexOf(BROKEN_MARK) + BROKEN_MARK.length).split(String.fromCharCode(10))[0]); };
if (!/^[a-z][a-z0-9]*$/.test(ID || '') || (!APPLY && !ARG2)) {
  die('사용법(가게id는 영문 소문자로 시작, 84koala → koala84): node tools/muse-build.mjs <가게id> "<드라이브 폴더>" [수아 html]  →  설정 채운 뒤  node tools/muse-build.mjs <가게id> --apply');
}
const CFG = `tools/muse-config/${ID}.json`;
const SHOP = `restaurants/${ID}`;
const WORK = `.scratch/${ID}`;
shopLock(ID); // 같은 가게를 두 곳에서 동시에 돌리면 멈춤(2026-12-05 한라궁 건)

// 명령 실행: 실패해도 멈추지 않고 (종료코드, 출력)을 돌려준다
function run(cmd, args) {
  try {
    return [0, execFileSync(cmd, args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, PYTHONUTF8: '1', PYTHONIOENCODING: 'utf-8' }, maxBuffer: 64 << 20 })];
  } catch (e) {
    return [e.status ?? 1, String(e.stdout || '') + String(e.stderr || '') || String(e.message)];
  }
}
// 오류 줄(SyntaxError·Error·실패 등)을 먼저 — node 스택 끝 4줄만 남던 건(2026-12-04 84koala)
const errLine = (s) => { const L = String(s).split('\n').map((l) => l.trim()).filter(Boolean); const i = L.findIndex((l) => /^\w*Error\b|Error:|오류|실패|ERR_/.test(l) && !/^at /.test(l)); if (i < 0) return ''; const loc = L.slice(Math.max(0, i - 3), i).find((l) => /\.(m?js|cjs|py|sh):\d+/.test(l)); return (loc ? loc + ' — ' : '') + L[i].slice(0, 300); };
const short = (s, n = 12, w = 200) => String(s).trim().split('\n').filter((l) => l.trim()).slice(-n).map((l) => l.slice(0, w)).join('\n');
const readJSON = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const writeJSON = (f, o) => fs.writeFileSync(f, JSON.stringify(o, null, 2) + '\n');

// 수집기 값 다듬기
const fmtPhone = (p) => { const d = String(p || '').replace(/\D/g, ''); return d.length === 10 ? `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7)}` : String(p || ''); };
const fmtAddr = (a) => String(a || '').replace(/,\s*(베트남|Việt Nam|Vietnam)\s*$/i, '').trim();
function fmtHours(h) {
  const t = (ap, hh, mm) => { let n = Number(hh); if (ap === '오후' && n < 12) n += 12; if (ap === '오전' && n === 12) n = 0; return `${String(n).padStart(2, '0')}:${mm}`; };
  // 시간대가 여러 개면(점심·저녁, 2026-12-05 한라궁 — 첫 시간대만 가져와 10:30–13:30 으로 나옴) 겹치지 않게 전부 ' · '로
  // 끝 시각에 오전·오후가 없으면(오후 5:00~10:00) 앞과 같은 쪽으로 본다
  const all = [...String(h || '').matchAll(/(오전|오후)\s*(\d{1,2}):(\d{2})\s*[~–-]\s*(오전|오후)?\s*(\d{1,2}):(\d{2})/g)]
    .map((m) => `${t(m[1], m[2], m[3])} – ${t(m[4] || m[1], m[5], m[6])}`);
  return all.length ? [...new Set(all)].join(' · ') : String(h || '');
}
const slug = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').split('-').slice(0, 3).join('-');
// 주소의 성조·대소문자·띄어쓰기를 빼고 vi·en·ko 이름 어느 것이든 맞으면 그 지역 키(2026-12-05 한라궁 건:
// 주소가 'Bac Ninh'(성조 없음)이라 'Bắc Ninh'과 안 맞아 TODO → 비서실장이 키 대신 '박닌'을 써 등록에서 멈춤)
const plain = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').normalize('NFC').replace(/đ/g, 'd').replace(/[^a-z0-9가-힣]/g, '');
function regions() {
  const sb = { window: {} };
  vm.runInNewContext(fs.readFileSync('sales/stores/data.js', 'utf8'), sb);
  return sb.window.REGIONS || {};
}
function regionOf(addr) {
  const R = regions(), a = plain(addr);
  return Object.keys(R).find((k) => k !== 'online' && ['vi', 'en', 'ko'].some((l) => R[k][l] && a.includes(plain(R[k][l])))) || TODO;
}
// 설정 region 이 키가 아니라 이름(박닌·Bac Ninh)이면 키로 바꿔 준다 — 못 바꾸면 null
function regionKey(v) {
  const R = regions();
  if (R[v]) return v;
  return Object.keys(R).find((k) => [k, R[k].vi, R[k].en, R[k].ko].some((x) => x && plain(x) === plain(v))) || null;
}
// 로마자(영어·베트남어) 이름이면 brand.en 에 그대로 쓴다(피자 4P's 때 비서실장이 손으로 채움)
const latin = (s) => !!s && /^[\x20-\x7EÀ-ɏḀ-ỿ’]+$/.test(String(s).trim());
// 등록(register-shop)이 받는 가게 종류 키 — 메뉴 분류 id 와 다르다(피자 4P's 때 분류 id 를 넣어 다시 고침)
function storeCats() {
  const sb = { window: {} };
  vm.runInNewContext(fs.readFileSync('sales/stores/data.js', 'utf8'), sb);
  return Object.keys(sb.window.CATS || {});
}
// 설정 안에 남은 TODO 위치 목록
function todos(o, at = '') {
  if (o === TODO) return [at];
  if (Array.isArray(o)) return o.flatMap((v, i) => todos(v, `${at}[${i}]`));
  if (o && typeof o === 'object') return Object.entries(o).flatMap(([k, v]) => todos(v, at ? `${at}.${k}` : k));
  return [];
}

// ───────────────────────────── 1단계: 준비
if (!APPLY) {
  // 이미 커밋까지 끝난 가게는 처음부터 다시 만들지 않는다(2026-12-05 캡틴 라-1, 한라궁 건: PC 세션이 끝낸 뒤
  // 결재함에 남은 예전 '도구 고장' 결재를 [확정]해 대시보드가 같은 가게를 다시 만들었다). 정말 다시 만들 땐 --again.
  if (!AGAIN) {
    const [, last] = run('git', ['log', '-1', '--format=%h %ad %s', '--date=format:%m-%d %H:%M', '--', `${SHOP}/menu.js`]);
    if (last.trim()) broken(`${ID} 는 이미 만든 가게(커밋 ${last.trim()}) — 처음부터 다시 만들지 않는다. 이 결재는 [닫기], 배포는 [배포 확정]. 고칠 게 있으면 설정을 고치고 --apply`);
  }
  const folder = ARG2;
  const src = path.join(DRIVE, folder);
  if (!fs.existsSync(src)) die(`드라이브 폴더 없음: ${src}`);
  let html = ARG3 || (fs.readdirSync(src).find((f) => /_메뉴판\.html$/.test(f)) && path.join(src, fs.readdirSync(src).find((f) => /_메뉴판\.html$/.test(f))));
  if (!html || !fs.existsSync(html)) die(`수아 html 을 못 찾음(${src} 안 *_메뉴판.html). 세 번째 칸에 경로를 넣는다`);

  const out = [];
  let [c, o] = run('python', ['tools/photos.py', 'prep', ID, folder]);
  if (c) broken('사진 준비 실패: ' + short(o, 5));
  out.push('■ 사진 준비: ' + (o.match(/사진 \d+장[^\n]*/) || ['?'])[0]);
  const dup = o.split('\n').filter((l) => /이미 있|같은 가게|겹치/.test(l)).slice(0, 3);
  if (dup.length) out.push('  ※ ' + dup.join('\n  ※ '));
  // 가격 대조 담당용 메뉴판 모음(4장씩 1장) — 감찰관 한도 때 reviewer 가 42장을 한 장씩 열던 것(피자 4P's 63만) 줄이기
  [c, o] = run('python', ['tools/photos.py', 'menusheet', ID]);
  const msheet = c ? '' : (o.match(/모음 \d+장/) || [''])[0];
  [c, o] = run('node', ['tools/muse-extract.mjs', ID, html]);
  if (c) broken('수아 데이터 뽑기 실패: ' + short(o, 3));
  out.push('■ 수아 데이터: ' + short(o, 1));
  // 수아가 넣은 맨 위 그림(TOP: 로고·간판)이 있으면 그것으로 가게를 만든다 — 드라이브에서 간판을 찾지 않는다
  // (2026-12-01 캡틴 가-1, 찹스 서호점: 수아 로고를 '간판 후보'로 두고 finder 가 간판을 못 찾아 멈춤)
  const TOP = readJSON(`${WORK}/muse_data.json`).TOP || null;
  let topKind = TOP ? (TOP_ARG || TOP.kind) : 'sign', topNote = '';
  if (topKind === 'auto') {
    // 이름 없는 그림: 흰 바탕·단순한 색이면 로고, 사진이면 간판. 기준 = 8색으로 줄였을 때 가장 많은 2색의 비율
    // (기존 가게 재 보기 2026-12-01: 간판 121장 중 118장 ≤0.36, 로고 40장 중 24장 ≥0.5 · 찹스 로고 0.64, Maii·Olive 간판 0.29·0.28)
    [c, o] = run('python', ['-W', 'ignore', '-c', 'import sys;from PIL import Image;im=Image.open(sys.argv[1]).convert("RGBA");bg=Image.new("RGBA",im.size,(255,255,255,255));bg.alpha_composite(im);q=bg.convert("RGB").resize((80,60)).quantize(8);n=sorted(q.getcolors(),reverse=True);print(round(sum(x for x,_ in n[:2])/4800,2))', `${WORK}/${TOP.file}`]);
    const v = Number(o.trim());
    if (c || isNaN(v)) broken('수아 맨 위 그림 재기 실패: ' + short(o, 3));
    if (v >= 0.5) topKind = 'logo'; else if (v <= 0.36) topKind = 'sign';
    else die(`수아 맨 위 그림(${WORK}/${TOP.file})이 로고인지 간판 사진인지 애매함(값 ${v}) — 캡틴에게 "로고인가요, 간판 사진인가요?"를 묻고 답대로 같은 명령 끝에 --top=logo 또는 --top=sign 을 붙여 다시. 드라이브 간판으로 바꾸지 않는다`);
    topNote = `, 그림을 재서 ${topKind === 'logo' ? '로고' : '간판'}(값 ${v}) — 틀리면 캡틴 답대로 --top=logo|sign`;
  }
  const topFile = topKind === 'logo' ? 'img/logo.png' : 'img/sign.jpg';
  // 이미 있는 폴더가 다른 방식(예: 수아 로고인데 간판 방식)이고 아직 커밋 전이면 → 지우지 않고 .scratch 로 옮겨 두고 새로 만든다
  // (2026-12-01 찹스 서호점: 간판 방식으로 만든 뒤 로고로 바꿀 길이 없어 결재가 되풀이됨). 커밋된 폴더(이미 배포된 가게)는 건드리지 않고 멈춘다.
  if (TOP && fs.existsSync(SHOP) && !fs.readFileSync(`${SHOP}/index.html`, 'utf8').includes(`src="${topFile}"`)) {
    const tracked = run('git', ['ls-files', SHOP])[1].trim();
    if (tracked) die(`수아 맨 위 그림은 ${topKind === 'logo' ? '로고' : '간판'}인데 커밋된 ${SHOP} 맨 위가 ${topFile} 가 아님 — 배포된 가게일 수 있어 건드리지 않는다. 캡틴에게 묻는다`);
    const bak = `${WORK}/old-shop-${Date.now()}`;
    fs.renameSync(SHOP, bak);
    out.push(`■ 옛 가게 폴더(커밋 전, 맨 위 방식이 다름) → ${bak} 로 옮김(지우지 않음)`);
  }
  if (!fs.existsSync(SHOP)) {
    [c, o] = run('node', ['tools/new-shop.mjs', ID, 'listing', topKind]);
    if (c) broken('가게 폴더 만들기 실패: ' + short(o, 3));
    out.push(`■ 가게 폴더: ${SHOP} 새로 만듦(가게 찾기용·맨 위 ${topKind === 'logo' ? '로고' : '간판 사진'})`);
  } else out.push(`■ 가게 폴더: ${SHOP} 이미 있음(그대로 씀)`);
  if (TOP) {
    const usesTop = fs.readFileSync(`${SHOP}/index.html`, 'utf8').includes(`src="${topFile}"`);
    if (!usesTop) die(`수아 맨 위 그림은 ${topKind === 'logo' ? '로고' : '간판'}인데 이미 있는 ${SHOP} 맨 위가 ${topFile} 가 아님 — 폴더를 지울지 캡틴에게 묻는다(드라이브 간판으로 바꾸지 않는다)`);
    // 로고 = PNG(가로 최대 600), 간판 = JPG — 그림 내용은 그대로(자르지 않음)
    [c, o] = run('python', ['-c', 'import sys;from PIL import Image;im=Image.open(sys.argv[1]);w=sys.argv[3]=="logo";im=im.convert("RGBA" if w else "RGB");im.thumbnail((600 if w else 1280,10000));im.save(sys.argv[2],**({} if w else {"quality":92}));print(im.size)',
      `${WORK}/${TOP.file}`, `${SHOP}/${topFile}`, topKind]);
    if (c) broken('수아 맨 위 그림 넣기 실패: ' + short(o, 3));
    fs.writeFileSync(`${WORK}/top/used.txt`, topFile); // muse-photo-check 가 --apply·muse-finish 때 맨 위가 이 파일인지 본다
    out.push(`■ 맨 위 그림: 수아 ${topKind === 'logo' ? '로고' : '간판'}(${TOP.from}${topNote}) → ${SHOP}/${topFile} ${o.trim()} — 드라이브 간판은 찾지 않음`);
  }
  [c, o] = run('node', ['tools/muse-lint.mjs', ID, '--raw']);
  out.push('■ 수아 초안 점검(--raw):\n' + short(o, 8).replace(/^/gm, '  '));

  const D = readJSON(`${WORK}/muse_data.json`);
  const info = (fs.existsSync(path.join(src, 'store_info.json')) ? readJSON(path.join(src, 'store_info.json')).store : null) || {};
  if (!fs.existsSync(CFG)) {
    const ids = new Set();
    const cats = D.MENU.map((cat, i) => {
      let id = slug(cat.en) || `cat${i + 1}`;
      while (ids.has(id)) id += '-2';
      ids.add(id);
      return [id, cat.en, null, cat.ko];
    });
    // 숫자가 아닌 가격은 빼지 않고 price: null 로 넣는다(가격 문의·시가·무료/포함, 규칙은 muse-price.mjs).
    // 2026-12-01 Olive & Basil(가격 문의 8개 빠짐) → 2026-12-04 진로 뷔페(무료 34개 빠지고 사진이 갈 곳을 잃어 멈춤): 두 번째라 구조로 고침.
    // 그 셋에도 안 걸리는 이상한 글자만 skip 에 미리 넣는다.
    const all = D.MENU.flatMap((cat) => cat.items).filter((it) => !isNum(it.price));
    const skip = all.filter((it) => !isNullPrice(it.price)).map((it) => it.ko);
    const pl = pickLabel(all.map((it) => it.price));
    const addr = fmtAddr(info.address);
    const page = Object.fromEntries(L.map((l) => [l, { tagline: TODO, chips: [TODO, TODO], team: TODO }]));
    page.vi.desc = TODO; // 검색 설명용 한 줄(베트남어, 예: Nhà hàng thịt nướng Hàn Quốc)
    writeJSON(CFG, {
      _안내: 'muse-build.mjs 가 만든 설정. TODO 만 채운 뒤 node tools/muse-build.mjs ' + ID + ' --apply. 손으로 고친 메뉴 번역은 fix 에(menu.js 직접 수정 금지).',
      // 칸 쓰는 법 예시(읽기만, --apply 는 이 칸을 쓰지 않음) — 다른 가게 설정을 열어 형식을 찾지 않게(2026-12-03 캡틴 가-1)
      _칸예시: {
        fix: { '생 뒷겹살': { en: 'Fresh Pork Back Belly', zh: '新鲜后花肉', ja: '生豚バラ', vi: 'Ba Chỉ Heo Tươi' }, '보드카 소': { vi: 'Vodka Chai Nhỏ' }, '떡볶이 (2인)': { ko: '떡볶이 (2인분)', price: 150000 } },
        add: { '<분류 id>': [{ price: 50000, name: { ko: '공기밥', en: 'Steamed Rice', zh: '米饭', ja: 'ライス', vi: 'Cơm Trắng' } }] },
      },
      brand: { ko: folder, en: [folder, info.name].find(latin) || TODO }, phone: fmtPhone(info.phone), address: addr, hours: fmtHours(info.hours),
      source: `가게 찾기용 (${info.name || folder}${addr ? ', ' + addr.split(',').pop().trim() : ''})`,
      cats, notes: {}, fix: {}, skip, sizePairs: [], setDesc: null, photo: {},
      ...(pl ? { priceLabel: pl.label } : {}), // price: null 메뉴의 화면 문구: ask=가격 문의, market=시가, included=포함(무료·뷔페 메뉴)
      page,
      register: {
        sub: TODO, region: regionOf(addr), cats: [TODO], tags: ['photos'],
        type: Object.fromEntries(L.map((l) => [l, TODO])),
        keywords: TODO, schema: 'Restaurant', cuisine: ['Korean', TODO], og: topFile,
        map: info.maps_url || '', listing: true, storesRow: '',
      },
    });
    out.push(`■ 설정 초안: ${CFG} 새로 만듦`);
  } else out.push(`■ 설정: ${CFG} 이미 있음(덮어쓰지 않음)`);

  const cfg = readJSON(CFG);
  // 설정이 먼저 있었으면 링크 미리보기 사진(og)이 옛 맨 위 파일일 수 있다 → 맞춘다
  if (TOP && /^img\/(logo\.png|sign\.jpg)$/.test(cfg.register?.og || '') && cfg.register.og !== topFile) {
    cfg.register.og = topFile; writeJSON(CFG, cfg); out.push(`■ 설정 og → ${topFile}(수아 맨 위 그림)`);
  }
  out.push(`■ 수집기 정보: ${info.name || '-'} · ${cfg.phone || '전화 없음'} · ${cfg.address || '주소 없음'} · ${cfg.hours || '시간 없음'}`);
  // 긴 줄은 비서실장이 cut -c1-300 으로 잘라 읽어 설정 파일을 다시 열었다(2026-12-04 석정, 왕복 2번 더) → 짧은 줄 여러 개로
  out.push('■ 분류(id | 한국어 | 영어 | 메뉴 수):');
  for (let i = 0; i < cfg.cats.length; i += 4) out.push('  ' + cfg.cats.slice(i, i + 4).map((x, j) => `${x[0]}|${x[3]}|${x[1]}|${(D.MENU[i + j] || { items: [] }).items.length}`).join(' · '));
  if (cfg.skip.length) out.push('■ 가격이 숫자가 아니라 뺄 메뉴(skip): ' + cfg.skip.join(', '));
  { const nulls = D.MENU.flatMap((c) => c.items).filter((it) => !/^\s*[\d,]+/.test(String(it.price ?? '')) && !cfg.skip.includes(it.ko));
    const LB = { ask: '가격 문의', market: '시가', included: '포함' };
    if (nulls.length) out.push(`■ 가격 없음 → price: null, 화면 '${LB[cfg.priceLabel] || '시가'}'(설정 priceLabel ask|market|included, 빼지 않음): ` + nulls.map((it) => it.ko).join(', '));
    const mx = pickLabel(nulls.map((it) => it.price))?.mixed;
    if (mx) out.push(`■ 주의: 가격 없는 메뉴 종류가 섞임(${mx}) — 화면 문구는 가게에 하나뿐. 적은 쪽은 fix.price 로 숫자를 넣거나 그대로 두기를 캡틴에게 결재`); }
  // 수아 대표 사진(GALLERY)은 캡틴이 고른 것 — 그대로 요리 사진으로(2026-12-01 캡틴 가-1). finder 는 간판만(4장 미만이면 --add 로 더).
  let nGal = 0;
  if ((D.GALLERY || []).length) {
    [c, o] = run('python', ['tools/photos.py', 'gallery', ID]);
    if (c) broken('수아 대표 사진 넣기 실패: ' + short(o, 8));
    nGal = Object.keys(readJSON(CFG).photo || {}).length;
    // 수아 사진은 변수 이름과 상관없이 전부(Maii Bistro = PHOTOS 7장), 장수 제한 없음 — 하나라도 못 붙으면 멈춤(2026-12-01 캡틴 가-1)
    if (nGal < D.GALLERY.length) broken(`수아 사진 ${D.GALLERY.length}장 중 ${nGal}장만 메뉴에 붙음 — 빼고 넘어가지 않는다: ` + short(o, 8));
    out.push('■ 수아 대표 사진: ' + short(o, 8).split('\n').filter((l) => !/^요리:/.test(l)).join(' / '));
  }
  out.push(`■ 사진: 모음 이미지 ${WORK}/sheet.jpg · 원본 ${WORK}/src · 감찰관용 줄인 메뉴판 ${WORK}/menus · 가격 대조용 메뉴판 ${msheet || '모음 실패'} ${WORK}/menusheets`);
  { const td = todos(cfg); // 한 줄에 몇 개씩 + 지금 채워진 값(이름·주소)도 같이 → 설정 파일을 따로 열지 않게
    out.push(`■ 채울 칸(TODO ${td.length}개) — 설정 파일을 cat·node -e 로 다시 열지 말고 이 목록대로 Edit 한 번에:`);
    for (let i = 0; i < td.length; i += 6) out.push('  ' + td.slice(i, i + 6).join(', '));
    out.push(`  지금 값: brand=${JSON.stringify(cfg.brand)} · register.region=${cfg.register?.region} · og=${cfg.register?.og}`);
    if (cfg.register?.region === TODO) out.push(`  register.region 은 영문 키 하나: ${Object.keys(regions()).join(' ')}`); }
  // 운영 감찰관(agy, 무료)을 뒤에서 바로 켠다 — 표 만들기·담당 맡기기를 비서실장이 하지 않게(2026-11-29 소담 건)
  const insp = `${WORK}/inspect.txt`;
  if (!/\n끝\s*$/.test(fs.existsSync(insp) ? fs.readFileSync(insp, 'utf8') : '')) {
    spawn('node', ['tools/muse-inspect.mjs', ID, '--run'], { cwd: ROOT, detached: true, stdio: 'ignore', windowsHide: true }).unref();
    out.push(`■ 운영 감찰관(agy 가격 대조): 뒤에서 시작함 → 결과는 node tools/muse-inspect.mjs ${ID} --wait (담당 맡길 필요 없음)`);
  } else out.push('■ 운영 감찰관: 이미 끝남 → node tools/muse-inspect.mjs ' + ID + ' --wait');
  // 칸 형식은 짧은 줄 여러 개로(2026-12-03 캡틴 가-1): 한 줄로 쓰면 AI 가 cut -c1-300 으로 잘라 fix·add 형식을 못 보고
  // 도구를 다시 돌리거나 다른 가게 설정을 뒤졌다(분보남보·미트플러스·족발신선생·육갑 4곳, 가게당 왕복 2~4번 더).
  out.push('■ 칸 형식(예시는 설정 파일 _칸예시 에도 있음 — 다른 가게 설정을 열어 보지 않는다):');
  out.push('  page.<언어> = {tagline:"한 줄", chips:["칩1","칩2"], team:"팀 소개"} · page.vi.desc = 검색 설명 한 줄');
  out.push('  register.type.<언어> = "한식당" 같은 종류 · photo 는 직접 쓰지 말고 photos.py pick 으로');
  out.push('  register.cats = 가게 종류 키(메뉴 분류 id 아님), 이 중에서: ' + storeCats().join(' '));
  out.push('  fix = {"메뉴 한국어 이름(수아 초안 그대로)": {"en":"..","zh":"..","ja":"..","vi":"..", "ko":"바꿀 때만", "price":숫자}} — 바꿀 언어만');
  out.push('  add = {"분류id": [{"price":숫자, "name":{"ko":"..","en":"..","zh":"..","ja":"..","vi":".."}}]} — 초안에 없는 메뉴');
  // 맨 위 그림을 수아가 넣었으면 간판은 고르지 않는다(sg = '"번호=sign"' 칸을 빼고, 할 일이 없으면 finder 도 안 맡김)
  const sg = TOP ? '' : ' "번호=sign"', sgW = TOP ? '' : '·간판';
  const finderJob = nGal >= 4
    ? (TOP ? '' : `간판 번호만 골라 python tools/photos.py pick ${ID} "번호=sign" 한 줄(요리 사진은 수아 대표 사진 ${nGal}장을 이미 넣었으니 고르지 않음)`)
    : nGal
      ? `요리 ${4 - nGal}~${6 - nGal}장${sgW} 번호를 골라 python tools/photos.py pick ${ID} --add "번호=메뉴 한국어 이름" ...${sg} 한 줄(수아 대표 사진 ${nGal}장은 그대로 두고 뒤에 붙음 — --add 꼭 붙임)`
      : `요리 4~6장${sgW} 번호를 골라 python tools/photos.py pick ${ID} "번호=메뉴 한국어 이름" ...${sg} 한 줄`;
  if (!finderJob) out.push(`다음: 사진은 다 들어감(수아 메뉴 사진 ${nGal}장·수아 ${topKind === 'logo' ? '로고' : '간판'}) — finder 는 맡기지 않는다. 사진 파일은 비서실장이 다시 열어 보지 않는다. 그동안 감찰관은 알아서 돈다 → 설정 TODO 를 한 번에 채우고 --apply`);
  else out.push(`다음: finder 하나만 맡긴다(모음 이미지 ${WORK}/sheet.jpg 한 장만 보고 ${finderJob} — 자르기·저장·연결까지 됨, 메뉴 이름 목록은 python tools/photos.py pick ${ID}). 사진 파일은 비서실장이 다시 열어 보지 않는다. 그동안 감찰관은 알아서 돈다 → 설정 TODO 를 한 번에 채우고 --apply`);
  console.log(out.join('\n'));
  process.exit(0);
}

// ───────────────────────────── 2단계: 적용
if (!fs.existsSync(CFG)) die(`${CFG} 없음. 먼저 node tools/muse-build.mjs ${ID} "<드라이브 폴더>"`);
const cfg = readJSON(CFG);
const left = todos(cfg);
if (left.length) die('설정에 아직 TODO 가 있음: ' + left.join(', '));
{ const ok = storeCats(), bad = (cfg.register.cats || []).filter((x) => !ok.includes(x));
  if (bad.length || !(cfg.register.cats || []).length) die(`register.cats 가 가게 종류 키가 아님: ${JSON.stringify(cfg.register.cats)} — 이 중에서 고른다: ${ok.join(' ')}`); }
// 지역도 변환 전에 확인 — 이름(박닌)이면 키(bacninh)로 고쳐 저장, 모르는 값이면 맨 처음에 멈춤(2026-12-05 한라궁 건)
{ const k = regionKey(cfg.register.region);
  if (!k) die(`register.region "${cfg.register.region}" 이 지역 키가 아님 — 이 중에서 고른다: ${Object.keys(regions()).join(' ')}`);
  if (k !== cfg.register.region) { console.log(`■ 설정 region "${cfg.register.region}" → ${k}`); cfg.register.region = k; writeJSON(CFG, cfg); } }
for (const p of Object.values(cfg.photo || {})) if (!fs.existsSync(`${SHOP}/img/${p}.jpg`)) die(`photo 의 사진이 없음: ${SHOP}/img/${p}.jpg`);
const out = [];
let [c, o] = run('node', ['tools/muse-to-menu.mjs', ID]);
passBroken(c, o);
if (c) die('menu.js 변환 실패(설정 오류): ' + short(o, 4));
// 수아 사진이 menu.js 에 전부 들어갔는지 — 빠지면 멈춤(2026-12-01 캡틴 가-1, Maii Bistro 건)
[c, o] = run('node', ['tools/muse-photo-check.mjs', ID]);
passBroken(c, o);
if (c) broken(short(o, 12));
out.push('■ ' + short(o, 2));
run('python', ['tools/photos.py', 'dishsheet', ID]);  // reviewer 가 사진↔메뉴 짝을 한 장으로 본다(2026-12-05)
[c, o] = run('node', ['tools/muse-lint.mjs', ID]);
out.push('■ menu.js 점검:\n' + short(o, 10).replace(/^/gm, '  '));
if (c) { console.log(out.join('\n')); die('menu.js 점검 오류 — 설정의 fix·cats 를 고치고 다시 --apply'); }

// index.html 가게 문구: 자리를 찾아 바꾸므로 여러 번 돌려도 같다(스타일은 designer 몫이라 건드리지 않는다)
const P = cfg.page, B = cfg.brand;
let h = fs.readFileSync(`${SHOP}/index.html`, 'utf8');
const nl = h.includes('\r\n') ? '\r\n' : '\n';
h = h.replace(/\r\n/g, '\n');
const js = (s) => JSON.stringify(s);
if (cfg.priceLabel && !['ask', 'market', 'included'].includes(cfg.priceLabel)) die(`priceLabel 은 ask·market·included 중 하나: ${cfg.priceLabel}`);
const sub1 = (re, to, what, soft) => { if (!re.test(h)) { if (soft) { out.push(`■ 주의: index.html 에서 ${what} 자리를 못 찾아 건너뜀(디자이너가 바꾼 모양 — 손으로 확인)`); return; } die(`index.html 에서 ${what} 자리를 못 찾음`); } h = h.replace(re, to); };
sub1(/<title>[^<]*<\/title>/, `<title>${B.ko} ${B.en} 메뉴</title>`, '<title>');
sub1(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${B.ko} ${B.en} · ${P.vi.desc} — ${cfg.address}">`, 'description');
sub1(/<h1>[^<]*<\/h1>/, `<h1>${B.ko}</h1>`, 'h1', true);  // 디자이너가 h1 모양을 바꿔도 멈추지 않는다(2026-11-30 꼴통 건)
sub1(/<p class="en">[^<]*<\/p>/, `<p class="en">${B.en}</p>`, '.en');
for (const l of L) {
  const a = h.indexOf(`\n    ${l}: { title:`);
  if (a < 0) broken(`index.html 에서 ${l} 문구 묶음을 못 찾음`);
  const nexts = L.map((x) => h.indexOf(`\n    ${x}: { title:`, a + 5)).filter((x) => x > a);
  const b = nexts.length ? Math.min(...nexts) : h.indexOf('\n  };', a);
  let part = h.slice(a, b);
  part = part.replace(/tagline: "[^"]*", chips: \[[^\]]*\]/, `tagline: ${js(P[l].tagline)}, chips: ${js(P[l].chips).replace(/","/g, '", "')}`)
             .replace(/<small>[^<]*<\/small>/, `<small>– ${P[l].team} –</small>`);
  // price: null 메뉴 문구(2026-12-01 캡틴 나-1): ask = 가격 문의(수아 PRICE_INQUIRY 와 같은 뜻, 폰 폭에 맞게 짧게), market = 표준 그대로 시가
  // included = 포함(무료·뷔페 메뉴, 2026-12-04 진로 뷔페 건). 문구는 muse-price.mjs LABELS
  if (LABELS[cfg.priceLabel]) {
    if (!/market: "[^"]*"/.test(part)) broken(`index.html ${l} 묶음에 market 문구 자리가 없음`);
    part = part.replace(/market: "[^"]*"/, `market: ${js(LABELS[cfg.priceLabel][l])}`);
  }
  h = h.slice(0, a) + part + h.slice(b);
}
fs.writeFileSync(`${SHOP}/index.html`, h.replace(/\n/g, nl));
out.push('■ index.html 문구: 제목·설명·h1·영문·소개·칩·인사말(5개 언어) 반영');

// 등록 정보
const sb = { window: {} };
vm.runInNewContext(fs.readFileSync(`${SHOP}/menu.js`, 'utf8'), sb);
const nMenu = sb.window.MENU.reduce((s, x) => s + x.items.length, 0);
const R = cfg.register;
const reg = {
  ko: B.ko, name: `${B.ko} ${B.en}`, ...R,
  storesRow: R.storesRow || `${B.ko} ${B.en} — ${R.sub} (${cfg.address}, ${cfg.phone}, ${cfg.hours}) — **가게 찾기용**(${new Date().toISOString().slice(0, 10)}). 맨 위는 ${/logo\.png/.test(fs.readFileSync(`${SHOP}/index.html`, 'utf8').match(/<img class="logo[^"]*" src="([^"]+)"/)?.[1] || '') ? '로고' : '간판 사진'}. 메뉴 ${nMenu}개. 뮤즈(수아) 초안 + muse-build`,
};
fs.mkdirSync(WORK, { recursive: true });
writeJSON(`${WORK}/register.json`, reg);
[c, o] = run('node', ['tools/register-shop.mjs', ID]);
out.push('■ 등록:\n' + short(o, 6).replace(/^/gm, '  '));
if (c) { console.log(out.join('\n')); broken('등록 실패: ' + (errLine(o) || short(o, 4))); }

// 소개서 QR(없을 때만) — check-shop 이 없으면 실패시킨다(서울곱창 때 한 번 실패)
if (!fs.existsSync(`sales/img/qr-${ID}.svg`)) {
  run('node', ['tools/qr.cjs', `https://${ID}.qrmenuasia.com`, `sales/img/qr-${ID}.svg`]);
  [c, o] = run('python', ['tools/qr-check.py', `sales/img/qr-${ID}.json`]);
  fs.rmSync(`sales/img/qr-${ID}.json`, { force: true });
  out.push('■ 소개서 QR: ' + short(o, 1));
}
[c, o] = run('node', ['tools/check-shop.mjs', ID]);
const lines = o.split('\n').filter((l) => /결과|✘|실패|통과/.test(l)).slice(-8);
out.push('■ check-shop:\n' + (lines.length ? lines : [short(o, 6)]).join('\n').replace(/^/gm, '  '));
out.push(`■ 메뉴 ${nMenu}개 · 캡처 dashboard/out/${ID}-ko.png · 맨 위 작은 그림 ${WORK}/top.png`);
// 담당 지시문을 도구가 고정 문장으로 만든다(2026-12-05 캡틴 가-1, Sakura Sushi 90.8만): 비서실장이 매번 새로 쓰면
// reviewer 가 원본 메뉴판·모음 이미지·스스로 자른 사진까지 10장을 열었다(평소 2~4장). 장수 상한·자르기 금지·'미확인'을 박아 둔다.
{ const ms = fs.existsSync(`${WORK}/menusheets`) ? fs.readdirSync(`${WORK}/menusheets`).filter((f) => /\.jpg$/i.test(f)).sort() : [];
  const ins = fs.existsSync(`${WORK}/inspect.txt`) ? fs.readFileSync(`${WORK}/inspect.txt`, 'utf8') : '';
  const priceToo = !ins || /!! 감찰관 사용 불가/.test(ins) || !/\n끝\s*$/.test(ins);
  const dish = fs.existsSync(`${WORK}/dishsheet.jpg`);
  const cap = (dish ? 1 : 0) + (priceToo ? ms.length + 1 : 0);
  out.push('■ 담당 지시문(아래 두 줄을 고치지 말고 그대로 붙여 넣어 한 메시지에서 같이 맡긴다 — 담당은 앞에서 돌아 둘 다 끝나면 결과가 같이 온다):');
  out.push(`  designer: 가게id ${ID}(restaurants/${ID}, 가게 찾기용). designer.md 의 가게 찾기용 순서대로 — node tools/design-brief.mjs ${ID} 로 시작, index.html 통째로 Read 금지, 캡처는 --check 가 만드는 ${WORK}/top.png 1장만. 맨 위 그림에 맞춰 <style> 만 고치고 고친 것만 짧게 돌려 달라. 중간 말과 보고는 한국어로.`);
  const rv = [`가게id ${ID}(가게 찾기용). 파일은 고치지 말고 고칠 곳만 짧게 돌려 달라.`,
    `(1) 번역·표준: tools/muse-config/${ID}.json 의 page·register 문구와 restaurants/${ID}/menu.js 5개 언어(ko/en/zh/ja/vi) 메뉴 이름의 오역·어색함 — 글자 파일만 본다.`];
  if (dish) rv.push(`(2) 요리 사진: ${WORK}/dishsheet.jpg 한 장만 열어 사진 아래 메뉴 이름과 사진이 맞는지 본다(초밥·사시미는 생선 종류 수·조각, 고기는 소/돼지·부위·뼈 유무). 틀리거나 애매하면 '사진 N번: 이유'만 쓴다(다른 사진은 열지 않음).`);
  if (priceToo) rv.push(`(3) 가격 대조(감찰관 못 씀): ${WORK}/menusheets/ 의 ${ms.join(' ')} 를 첫 번에 한 메시지로 같이 열고 ${WORK}/muse_data.json 과 비교해 다른 가격·빠진 메뉴만. 글자가 안 보이면 원본 ${WORK}/menus/ 에서 그 한 장만 더 연다. 사진 자르기·확대(python·PIL) 금지. 그래도 못 읽는 숫자는 '미확인: 메뉴 이름'으로 쓰고 넘어간다. 가격이 다르면 높은 쪽이 규칙 — 메뉴 이름(수아 초안 한국어 그대로)과 두 숫자만.`);
  rv.push(`이미지는 모두 합쳐 ${cap}장까지만 연다. 중간 말과 보고는 한국어로.`);
  out.push('  reviewer: ' + rv.join(' '));
}
console.log(out.join('\n'));
process.exit(c ? 1 : 0);
