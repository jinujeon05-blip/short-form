// Jinwoo 에이전트 — 12프레임 고화질 웹툰/애니 사무실 (4명 선행 시연: 캡틴·비서실장·시각 정보 비서·메뉴 검사관)
(() => {
  const W = 2560, H = 1440;
  // 서 있는 키(그림판 px, 2026-11-23): 앉은 모습(seat.h 220~240)과 같은 그림이라 같은 기준으로 맞춤.
  // 예전 164는 앉은 사람보다 30% 작아 화분 옆에서 작아 보였음. 여자는 남자보다 6% 작게.
  const MALE_IDS = new Set(['captain', 'agy', 'auditor']); // 데이터 감사관=남, 자료 해석 비서=여(그림 파일은 서로 바뀌어 있음: asset)
  const STAND_H_MALE = 232, FEMALE_RATIO = 0.94;
  const standPx = id => STAND_H_MALE * (MALE_IDS.has(id) ? 1 : FEMALE_RATIO);
  const standPct = id => standPx(id) / H * 100; // 화면 세로 % (말풍선·퀘스트 표시 위치용) // 16:9 QHD 2K 고화질 (전체화면 선명도 보장)

  // bg-office.webp (2026-11-24 새 배경 '입체 오피스 평면도', 같은 날 9조각 고화질 3996x2248로 교체(좌표 %는 그대로)) 픽셀 실측 착석 좌표
  // (headTopY=머리 꼭대기, clipY=책상 상단 경계선(남향)·의자 좌판(북향), standPos=일어설 때 서는 책상 옆 바닥 — 반드시 걸을 수 있는 칸)
  // 옛 배경과 책상을 자동 대조(템플릿 비교)해 옮긴 뒤 합성 캡처로 확인함
  const CHARS = {
    captain:    { name: '캡틴',          role: '결재',        home: [50.0, 16.4], standPos: [55.5, 16.4], facing: 'front', scale: 1.0,  seat: { x: 50.0, headTopY: 5.9,  clipY: 12.45, h: 240 } },
    claude:     { name: '비서실장',      role: '지휘',        home: [50.0, 37.7], standPos: [44.0, 35.2], facing: 'front', scale: 0.96, seat: { x: 50.0, headTopY: 26.1, clipY: 31.9, h: 225 } },
    finder:     { name: '시각 정보 비서', role: '사진 고르기', home: [14.6, 43.3], standPos: [20.6, 43.2], facing: 'front', scale: 0.94, seat: { x: 14.6, headTopY: 31.6, clipY: 37.6, h: 225 } },
    agy:        { name: '메뉴 검사관',   role: '메뉴판 읽기', home: [83.0, 46.6], standPos: [79.6, 48.0], facing: 'back',  scale: 0.96, seat: { x: 83.0, headTopY: 33.5, clipY: 43.9, h: 220 } },
    translator: { name: '수석 번역관',   role: '4개국어 번역', home: [37.6, 71.5], standPos: [43.4, 71.5], facing: 'front', scale: 0.95, seat: { x: 37.6, headTopY: 62.4, clipY: 69.4, h: 235 } },
    sorter:     { name: '선별팀 팀장',   role: '방문 현황 담당',   home: [85.0, 70.9], standPos: [79.2, 70.6], facing: 'front', scale: 0.95, seat: { x: 85.0, headTopY: 62.2, clipY: 68.7, h: 230 } },
    inspector:  { name: '운영 감찰관',   role: '두 번째 검토', home: [7.2,  80.4], standPos: [11.2, 82.6], facing: 'back',  scale: 0.95, seat: { x: 7.2,  headTopY: 66.3, clipY: 77.1, h: 220 } },
    staffing:   { name: '인력 공급팀',   role: '인력·일정 관리', home: [64.5, 71.6], standPos: [58.2, 71.4], facing: 'front', scale: 0.95, seat: { x: 64.5, headTopY: 62.6, clipY: 69.4, h: 230 } },
    reader:     { name: '자료 해석 비서', role: '메뉴판 해석',  asset: 'auditor', home: [92.5, 46.5], standPos: [89.4, 48.0], facing: 'back',  scale: 0.96, seat: { x: 92.5, headTopY: 33.5, clipY: 43.9, h: 220 } },
    auditor:    { name: '데이터 감사관', role: '마지막 점검',  asset: 'reader',  home: [17.2, 80.4], standPos: [20.0, 82.6], facing: 'back',  scale: 0.95, seat: { x: 17.2, headTopY: 66.3, clipY: 77.1, h: 220 } },
    sua:        { name: '수아',          role: '뮤즈 AI · 메뉴 초안', home: [-80.05, 84.5], standPos: [-54.0, 76.0], facing: 'back', scale: 0.95, seat: { x: -80.05, headTopY: 66.5, clipY: 79.4, h: 226, tiltDeg: 4.5 } },
    yuri:       { name: '유리',          role: '수행비서 · 홍보', home: [60.4, 18.6], standPos: null, facing: 'front', scale: 0.95, seat: null },
    vip_jung:   { name: '정은수 대표님', role: 'NANA VINA · VIP', guest: true, home: [50.0, 96.5], standPos: [50.0, 96.5], facing: 'back', scale: 1.0, seat: null },
  };

  // 신관 대회의실 6석 실측 착석 좌표 (상단 창틀로 올린 새 대회의실 기준 — 배포 대기 중 6명 자동 회의 연출!)
  // 윗줄(앞모습): 시각정보비서 · 비서실장 · 수석번역관 / 아랫줄(뒷모습): 운영감찰관 · 데이터감사관 · 자료해석비서
  const CONF_SEATS = {
    finder:     { x: 143.7, y: 23.0, headTopY: 14.8, clipY: 21.2, h: 215, facing: 'front', stand: [134.0, 32.0] },
    claude:     { x: 150.6, y: 23.0, headTopY: 14.8, clipY: 21.2, h: 215, facing: 'front', stand: [136.0, 32.0] },
    translator: { x: 157.5, y: 23.0, headTopY: 14.8, clipY: 21.2, h: 215, facing: 'front', stand: [138.0, 32.0] },
    inspector:  { x: 143.1, y: 31.2, headTopY: 19.3, clipY: 28.4, h: 205, facing: 'back',  stand: [143.1, 33.5] },
    auditor:    { x: 150.5, y: 31.2, headTopY: 19.6, clipY: 28.5, h: 205, facing: 'back',  stand: [150.5, 33.5] },
    reader:     { x: 158.0, y: 31.2, headTopY: 19.5, clipY: 28.5, h: 205, facing: 'back',  stand: [158.0, 33.5] },
  };
  const CONF_IDS = ['finder', 'claude', 'translator', 'inspector', 'auditor', 'reader'];

  // Y-깊이(앞/뒤 가림) 전경 가구 목록 (7개 방 모든 책상·의자 완비!):
  // 캐릭터의 발 위치(y)가 sortY보다 위(뒤)면 가구가 다리를 가리고, 아래(앞)면 캐릭터가 가구 앞에 서게 됨!
  const PROPS = [
    { key: 'captain-desk',       x0: 42.77, y0: 12.26, x1: 57.78, y1: 22.01, sortY: 21.62 },
    { key: 'claude-chair',       x0: 47.87, y0: 27.62, x1: 52.13, y1: 32.38, sortY: 31.50 },
    { key: 'claude-desk',        x0: 42.41, y0: 31.66, x1: 57.84, y1: 42.79, sortY: 42.37 },
    { key: 'finder-desk',        x0:  9.14, y0: 37.45, x1: 19.29, y1: 45.83, sortY: 45.44 },
    { key: 'red-left-desk',      x0: 78.04, y0: 37.28, x1: 86.78, y1: 44.50, sortY: 44.12 },
    { key: 'red-right-desk',     x0: 88.05, y0: 37.21, x1: 96.80, y1: 44.43, sortY: 44.05 },
    { key: 'agy-chair',          x0: 81.17, y0: 38.52, x1: 84.78, y1: 47.73, sortY: 47.06 },
    { key: 'red-right-chair',    x0: 90.62, y0: 38.45, x1: 94.42, y1: 47.66, sortY: 46.99 },
    { key: 'purple-left-desk',   x0:  2.85, y0: 68.42, x1: 12.18, y1: 78.36, sortY: 77.95 },
    { key: 'purple-right-desk',  x0: 12.87, y0: 68.42, x1: 22.09, y1: 78.36, sortY: 77.95 },
    { key: 'purple-left-chair',  x0:  5.21, y0: 70.47, x1:  9.31, y1: 81.74, sortY: 81.23 },
    { key: 'purple-right-chair', x0: 15.13, y0: 70.47, x1: 19.23, y1: 81.74, sortY: 81.23 },
    { key: 'navy-desk',          x0: 32.69, y0: 69.18, x1: 42.59, y1: 78.45, sortY: 78.00 },
    { key: 'sky-desk',           x0: 59.92, y0: 69.25, x1: 69.37, y1: 78.52, sortY: 78.07 },
    { key: 'orange-desk',        x0: 80.99, y0: 68.56, x1: 89.41, y1: 77.81, sortY: 77.34 },
    // 신관 대회의실 윗줄 의자 3개 등받이 마스크 (뒤쪽 통로 통과 시 다리가 의자 뒤로 자연스럽게 가려짐! 착석자 y=23.0은 앞쪽에 그려짐)
    { key: 'conf-top-chair-1',   x0: 142.02, y0: 17.88, x1: 145.45, y1: 21.09, sortY: 21.60 },
    { key: 'conf-top-chair-2',   x0: 148.97, y0: 17.84, x1: 152.30, y1: 21.09, sortY: 21.60 },
    { key: 'conf-top-chair-3',   x0: 155.76, y0: 17.88, x1: 159.21, y1: 21.09, sortY: 21.60 },
    // 신관 대회의실 아랫줄 의자 3개 전경 마스크 (운영감찰관·데이터감사관·자료해석비서가 등받이 안쪽에 자연스럽게 착석!)
    { key: 'conf-chair-1',       x0: 140.90, y0: 23.20, x1: 145.40, y1: 31.80, sortY: 31.60 },
    { key: 'conf-chair-2',       x0: 148.20, y0: 23.40, x1: 152.80, y1: 31.80, sortY: 31.60 },
    { key: 'conf-chair-3',       x0: 155.70, y0: 23.40, x1: 160.30, y1: 31.80, sortY: 31.60 },
    // 서관 AI 메뉴판 제작 공방 수아 의자 등받이 전경 마스크 (반투명 메쉬 등받이 안쪽에 자연스럽게 착석!)
    { key: 'sua-chair',          x0: -82.50, y0: 71.60, x1: -76.40, y1: 80.60, sortY: 84.80 },
  ];

  // 신관 대회의실 벽 앞 세로 디스플레이 2대(2026-11-30 캡틴 요청): 정식 가게 음식 사진이 세로 화면에서 돌아감
  // 그림 = ChatGPT 생성(초록 화면) → 투명 배경·초록 번짐 제거 보정(assets/display/). scr = 그림 안 화면 자리(0~1 비율)
  // 배경 그림은 건드리지 않고 위에 얹음. 왼쪽 = 스탠드형(대회의실 왼쪽 화분 사이), 오른쪽 = 홀로그램(대형 TV 오른쪽)
  const DISPLAYS = [
    // 2026-12-01 캡틴 요청: 홀로그램 제거, 스탠드형 2대를 캡틴 책상 양옆에 — 왼쪽 = 음식 사진, 오른쪽 = 가게 소개
    { key: 'dispKiosk', cx: 41.3, by: 14.6, h: 12.6, asp: 0.3603, scr: [0.0456, 0.0236, 0.9544, 0.6455], mode: 'kiosk', view: 'food',  off: 0 },
    { key: 'dispKiosk', cx: 59.1, by: 14.6, h: 12.6, asp: 0.3603, scr: [0.0456, 0.0236, 0.9544, 0.6455], mode: 'kiosk', view: 'store', off: 6 },
  ];

  const SIGNS = [
    { text: '미디어 관제실',     x: 14.5, y: 23.9, bg: '#15803d' },
    { text: '디지털 메뉴 통제실', x: 85.0, y: 23.9, bg: '#dc2626' },
    { text: '감사실',           x: 11.5, y: 49.3, bg: '#7c3aed' },
    { text: '통번역 통제실',     x: 36.8, y: 49.4, bg: '#2563eb' },
    { text: '인력 공급팀',       x: 63.6, y: 49.4, bg: '#0284c7' },
    { text: '선별팀',           x: 88.5, y: 49.4, bg: '#ea580c' },
    // 왼쪽 서관(x -100~0): 베트남 영업 작전실, 실시간 관제실, AI 메뉴판 제작 공방
    { text: '베트남 영업 작전실',    x: -73.5, y: 23.0, bg: '#0369a1' },
    { text: '실시간 방문·성과 관제실', x: -26.5, y: 15.6, bg: '#1d4ed8' },
    { text: 'AI 메뉴판 제작 공방',    x: -72.0, y: 50.5, bg: '#7c3aed' },
    // 오른쪽 4K 신관(x 100~200): 대회의실·VIP 접견실, 복싱 짐, 직원 휴게실
    { text: '대회의실 · VIP 접견실', x: 155.5, y: 10.6, bg: '#0f766e' }, // 2026-11-30 158.0→155.5(홀로그램 디스플레이 안 가리게)
    { text: '트레이닝 · 복싱 짐',    x: 124.0, y: 49.4, bg: '#b91c1c' },
    { text: '직원 휴게실 · 라운지',  x: 176.0, y: 49.4, bg: '#059669' },
  ];

  // 동선 경유점(2026-11-24 새 배경): 실제 이동은 safeRoute()가 점과 점 사이를 A* 길찾기로 이어 벽·문짝을 절대 뚫지 않음
  const ROUTES = {
    chiefToCof:   [[44.0, 35.2], [34.5, 35.2], [34.5, 22.0], [15.5, 22.0]],
    cofToCap:     [[15.5, 22.0], [27.5, 22.0], [39.5, 21.0]],
    capToChief:   [[39.5, 21.0], [34.5, 22.0], [34.5, 35.2], [44.0, 35.2], [50.0, 37.7]],
    finderToHall: [[20.6, 43.2], [24.0, 46.5], [28.5, 46.6], [40.5, 45.5]],
    agyToHall:    [[79.6, 48.0], [73.5, 47.2], [53.5, 45.5]],
    transToHall:  [[43.4, 71.5], [46.6, 78.0], [50.5, 78.0], [50.5, 56.0]],
    hallToTrans:  [[50.5, 56.0], [50.5, 78.0], [46.6, 78.0], [43.4, 71.5], [37.6, 71.5]],
    sorterToHall: [[79.2, 70.6], [75.0, 70.5], [75.0, 47.5], [66.0, 45.5]],
    hallToSorter: [[66.0, 45.5], [75.0, 47.5], [75.0, 70.5], [79.2, 70.6], [85.0, 70.9]],
    inspToHall:   [[11.2, 82.6], [24.5, 80.5], [24.5, 50.0], [34.0, 46.5]],
    hallToInsp:   [[34.0, 46.5], [24.5, 50.0], [24.5, 80.5], [11.2, 82.6], [7.2, 80.4]],
    staffToHall:  [[58.2, 71.4], [57.5, 78.0], [51.0, 78.0], [51.0, 59.0]],
    hallToStaff:  [[51.0, 59.0], [51.0, 78.0], [57.5, 78.0], [58.2, 71.4], [64.5, 71.6]],
    readerToHall: [[89.4, 48.0], [73.5, 47.2], [58.5, 45.5]],
    hallToReader: [[58.5, 45.5], [73.5, 47.2], [89.4, 48.0], [92.5, 46.5]],
    auditToHall:  [[20.0, 82.6], [24.5, 80.5], [24.5, 50.0], [38.5, 46.5]],
    hallToAudit:  [[38.5, 46.5], [24.5, 50.0], [24.5, 80.5], [20.0, 82.6], [17.2, 80.4]],
  };

  // loadAll이 받는 그림 주소(ob= 붙이기 전) — '그림 새로 받기'가 이 그림들은 새 주소로 받으니 따로 다시 받지 않음
  const LOAD_URLS = new Set();
  function loadAll(onProgress) {
    const imgs = { walk: {}, masks: {} };
    // 실패한 그림은 3번까지 다시 받음(https 주소에서 한꺼번에 요청하다 일부가 끊겨 캐릭터가 사라진 건, 2026-11-27)
    // '그림 새로 받기' 버튼을 누른 뒤엔 그림 주소 끝에 ob=<시각>을 붙여 폰에 남은 옛 그림 대신 새로 받음(2026-11-30)
    let assetBust = '';
    try { assetBust = localStorage.getItem('oa_asset_bust') || ''; } catch {}
    const withBust = u => (assetBust && u.startsWith('/static/office-anime/assets/')) ? u + (u.includes('?') ? '&' : '?') + 'ob=' + assetBust : u;
    const load = (obj, k, url0, tries = 0) => new Promise(res => {
      LOAD_URLS.add(url0);
      const url = withBust(url0);
      const im = new Image();
      im.onload = () => { obj[k] = im; res(); };
      im.onerror = () => {
        if (tries >= 3) return res();
        setTimeout(() => load(obj, k, url0, tries + 1).then(res), 600 * (tries + 1) + Math.random() * 400);
      };
      im.src = url;
    });
    const TV_STORES = [
      { slug: 'kimshotel',      name: '킴스호텔',     sub: '박닌 · 호텔·한식' },
      { slug: 'chibaengi',      name: '치뱅이 본점',   sub: '박닌 · 치킨·호프' },
      { slug: 'phothin',        name: '퍼틴 미딩점',   sub: '하노이 · 쌀국수' },
      { slug: 'jinmi',          name: '진미식당',     sub: '박닌 · 한식·찌개' },
      { slug: 'bacninhbanjeom', name: '박닌반점',     sub: '박닌 · 중화요리' },
      { slug: 'chibaengimin',   name: '치뱅이&민짬뽕', sub: '하노이 · 치킨·짬뽕' },
      { slug: 'sutkkui',        name: '숯꾸이',       sub: '박닌 · 숯불구이' },
      { slug: 'gamasot',        name: '가마솥',       sub: '하노이 · 한식당' },
      { slug: 'eros',           name: 'EROS 바',      sub: '라운지 · 칵테일' },
      { slug: 'anvoi',          name: 'Ăn Vội',       sub: '꽝응아이 · 비빔면' },
      { slug: 'baekcheon',      name: '백천화덕아나고', sub: '경산 · 화덕아나고' },
      { slug: 'biobeauty',      name: '바이오&뷰티',   sub: 'K-뷰티 · 화장품' },
    ];
    imgs.tv = {};
    imgs.disp = {};
    // 🚀 2단계 즉시 로딩(2026-11-30 모바일 검은 화면 해결):
    // 1단계(coreJobs, 약 35장): 본관 배경·본관 가구·캐릭터 첫 프레임만 먼저 받아 즉시 화면 표시!
    // 2단계(bgHigh → bgLow, 나머지 ~700장): 화면이 뜬 뒤 10개씩 나눠 백그라운드 스트리밍 로딩!
    const coreJobs = [
      load(imgs, 'bg', '/static/office-anime/assets/bg-office.webp?v=hq4k9'),
    ];
    const bgHigh = [
      () => load(imgs, 'bgLeft',  '/static/office-anime/assets/bg-office-left.webp?v=west4').then(() => toBitmap('bgLeft')),
      () => load(imgs, 'westMap', '/static/office-anime/assets/west-map-vn-kr.webp?v=1'),
      () => load(imgs, 'bgRight', '/static/office-anime/assets/bg-office-right.webp?v=wing6').then(() => toBitmap('bgRight')),
      () => load(imgs, 'punchBag', '/static/office-anime/assets/masks/punching-bag.webp?v=wing2'),
    ];
    const bgLow = [
      ...TV_STORES.map(st => () => load(imgs.tv, st.slug, `/static/office-anime/assets/tv/${st.slug}.webp?v=tv2`)),
      () => load(imgs, 'dispKiosk', '/static/office-anime/assets/display/kiosk.webp?v=d1'),
      () => load(imgs, 'dispHolo', '/static/office-anime/assets/display/holo.webp?v=d1'),
      ...TV_STORES.map(st => () => load(imgs.disp, st.slug, `/static/office-anime/assets/display/${st.slug}.webp?v=d1`)),
    ];
    const qHigh = (obj, k, url) => bgHigh.push(() => load(obj, k, url));
    const qLow = (obj, k, url) => bgLow.push(() => load(obj, k, url));
    imgs.tvStores = TV_STORES;
    for (const [id, cfg] of Object.entries(CHARS)) {
      imgs.walk[id] = { east: [], front: [], back: [], se: [], ne: [], greet: [], coffee: [], kick: [], praise: [], stamp: [], water: [], clean: [], dance: [], sweep: [], brew: [], carry: [], serve: [], bow: [], sideBow: [], photo: [], review: [], inspect: [], analyze: [], cheer: [], stretch: [], talk: [], thumb: [] };
      const dirs = id === 'captain' ? ['east', 'front', 'back', 'se', 'ne', 'greet', 'coffee', 'kick', 'praise', 'stamp']
        : id === 'claude' ? ['east', 'front', 'back', 'bow', 'sweep']
        : id === 'reader' ? ['east', 'front', 'back', 'se', 'ne', 'dance']
        : id === 'sorter' ? ['east', 'front', 'back', 'water']
        : id === 'staffing' ? ['east', 'front', 'back', 'clean']
        : id === 'inspector' ? ['east', 'front', 'back', 'se', 'ne', 'dance', 'brew', 'carry', 'serve']
        : id === 'vip_jung' ? ['east', 'front', 'back', 'greet', 'coffee', 'talk', 'thumb']
        : ['east', 'front', 'back'];
      const assetId = cfg.asset || id;
      for (const dir of dirs) {
        for (let i = 1; i <= 12; i++) {
          const v = (id === 'yuri') ? 'yuri2' : (id === 'sua') ? 'sua1' : (id === 'claude' && dir === 'bow') ? 'bow3ai' : (id === 'claude' || id === 'inspector') ? 'swap1' : (id === 'vip_jung') ? 'vip3' : (dir === 'praise' || dir === 'stamp' || dir === 'bow') ? 'new2' : id === 'captain' ? (dir === 'kick' ? 'kick2' : 'cap8dir2') : (dir === 'brew' || dir === 'carry' || dir === 'serve') ? 'cof3' : (dir === 'se' || dir === 'ne') ? 'diag1' : (dir === 'water' || dir === 'clean' || dir === 'dance' || dir === 'sweep') ? 'act3' : ((id === 'translator' && dir === 'east') || (id === 'sorter' && (dir === 'east' || dir === 'back'))) ? 'fix26' : 'orig2k';
          const url = `/static/office-anime/assets/walk/${assetId}-${dir}-${i}.webp?v=${v}_df4`;
          if (!cfg.guest && dir === 'front' && i === 1) coreJobs.push(load(imgs.walk[id][dir], i - 1, url));
          else if (dir === 'front' || dir === 'east' || dir === 'back') qHigh(imgs.walk[id][dir], i - 1, url);
          else qLow(imgs.walk[id][dir], i - 1, url);
        }
      }
      // 캡틴 주먹 격투(복싱 연속 공격) 15프레임 + 화랑 스타일 태권도 10단 콤보 48프레임!
      if (id === 'captain') {
        imgs.walk[id].punch = [];
        for (let i = 1; i <= 15; i++) qLow(imgs.walk[id].punch, i - 1, `/static/office-anime/assets/walk/captain-punch-${i}.webp?v=punch1_df3`);
        imgs.walk[id].combo = [];
        for (let i = 1; i <= 48; i++) qLow(imgs.walk[id].combo, i - 1, `/static/office-anime/assets/walk/captain-combo-${i}.webp?v=combo2`);
        imgs.walk[id].baek = [];
        for (let i = 1; i <= 48; i++) qLow(imgs.walk[id].baek, i - 1, `/static/office-anime/assets/walk/captain-baek-${i}.webp?v=baek3ai`);
        imgs.walk[id].combo3 = [];
        for (let i = 1; i <= 48; i++) qLow(imgs.walk[id].combo3, i - 1, `/static/office-anime/assets/walk/captain-combo3-${i}.webp?v=combo3_1`);
      }
      // 전 캐릭터 13명(캡틴·직원 11명·정은수 대표님) 신관 12컷(소파 정면4·측면4·음료2·스낵2)!
      const lngV = (id === 'yuri') ? 'yuri3' : (id === 'sua') ? 'sua1' : (id === 'claude' || id === 'inspector') ? 'swap1' : 'lng3';
      imgs.walk[id].sofa_front = [];
      for (let i = 1; i <= 4; i++) qLow(imgs.walk[id].sofa_front, i - 1, `/static/office-anime/assets/walk/${assetId}-sofa_front-${i}.webp?v=${lngV}`);
      imgs.walk[id].sofa_left = [];
      for (let i = 1; i <= 4; i++) qLow(imgs.walk[id].sofa_left, i - 1, `/static/office-anime/assets/walk/${assetId}-sofa_left-${i}.webp?v=${lngV}`);
      imgs.walk[id].drink = [];
      for (let i = 1; i <= 2; i++) qLow(imgs.walk[id].drink, i - 1, `/static/office-anime/assets/walk/${assetId}-drink-${i}.webp?v=${lngV}`);
      imgs.walk[id].snack = [];
      for (let i = 1; i <= 2; i++) qLow(imgs.walk[id].snack, i - 1, `/static/office-anime/assets/walk/${assetId}-snack-${i}.webp?v=${lngV}`);
      // 전 직원(캡틴·외부 손님 제외) 정중 인사 12프레임 로드 (id 기준 파일명 — reader↔auditor 일치!)
      if (id !== 'captain' && id !== 'claude' && !cfg.guest) {
        const bowV = (id === 'yuri') ? 'yuri1' : (id === 'sua') ? 'sua1' : (id === 'inspector') ? 'bow3ai' : 'bow1_df3';
        for (let i = 1; i <= 12; i++) qLow(imgs.walk[id].bow, i - 1, `/static/office-anime/assets/walk/${id}-bow-${i}.webp?v=${bowV}`);
      }
      // 운영 감찰관 옆으로 정중 인사 12프레임 (정은수 대표님 대화 후 전용; 보고해는 뒷모습 bow 사용)
      if (id === 'inspector') {
        for (let i = 1; i <= 12; i++) qLow(imgs.walk[id].sideBow, i - 1, `/static/office-anime/assets/walk/inspector-sidebow-${i}.webp?v=bow2`);
      }
      // 시각 정보 비서 스튜디오 카메라 촬영 12프레임
      if (id === 'finder') {
        for (let i = 1; i <= 12; i++) qLow(imgs.walk[id].photo, i - 1, `/static/office-anime/assets/walk/finder-photo-${i}.webp?v=bow1_df3`);
      }
      // 수석 번역관(review)·메뉴 검사관(inspect)·자료 해석 비서 4종(analyze/cheer/coffee/stretch) 특기 동작 12프레임
      if (id === 'translator') {
        for (let i = 1; i <= 12; i++) qLow(imgs.walk[id].review, i - 1, `/static/office-anime/assets/walk/translator-review-${i}.webp?v=act4_df3`);
      }
      if (id === 'agy') {
        for (let i = 1; i <= 12; i++) qLow(imgs.walk[id].inspect, i - 1, `/static/office-anime/assets/walk/agy-inspect-${i}.webp?v=act4_df3`);
      }
      if (id === 'reader') {
        for (const act of ['analyze', 'cheer', 'coffee', 'stretch']) {
          for (let i = 1; i <= 12; i++) qLow(imgs.walk[id][act], i - 1, `/static/office-anime/assets/walk/reader-${act}-${i}.webp?v=act4_df3`);
        }
      }
      // 수아 신관 제자리 대기 스트레칭 24프레임
      if (id === 'sua') {
        imgs.walk[id].stretch = [];
        for (let i = 1; i <= 24; i++) qLow(imgs.walk[id].stretch, i - 1, `/static/office-anime/assets/walk/sua-stretch-${i}.webp?v=sua1`);
      }
      // 캡틴 서서 대기 모션 24프레임 (손목시계 확인·소매/넥타이 정돈)
      if (id === 'captain') {
        imgs.walk[id].idle2 = [];
        for (let i = 1; i <= 24; i++) qHigh(imgs.walk[id].idle2, i - 1, `/static/office-anime/assets/walk/captain-idle2-${i}.webp?v=idle2`);
        // 캡틴·유리 하이파이브 4초 48프레임(두 사람이 한 장에 들어 있는 투명 그림, 12fps)
        imgs.walk[id].highfive = [];
        for (let i = 1; i <= 48; i++) qHigh(imgs.walk[id].highfive, i - 1, `/static/office-anime/assets/walk/highfive-${i}.webp?v=hf1`);
        // 캡틴·비서실장 하이파이브(2026-12-05): 비서실장이 뒤돌아 있던 첫 장면을 캡틴 쪽을 보게 고친 48프레임
        imgs.walk[id].highfive2 = [];
        for (let i = 1; i <= 48; i++) qHigh(imgs.walk[id].highfive2, i - 1, `/static/office-anime/assets/walk/highfive2-${i}.webp?v=hf2`);
      }
      // 유리 수행비서 대기 24프레임 x2(기존 + 스마트폰/머리 넘기기 신규) + 요가·필라테스 48프레임 + 복싱짐 벤치 4컷
      if (id === 'yuri') {
        imgs.walk[id].wait = [];
        for (let i = 1; i <= 24; i++) qLow(imgs.walk[id].wait, i - 1, `/static/office-anime/assets/walk/yuri-wait-${i}.webp?v=yuri1`);
        imgs.walk[id].wait2 = [];
        for (let i = 1; i <= 24; i++) qHigh(imgs.walk[id].wait2, i - 1, `/static/office-anime/assets/walk/yuri-wait2-${i}.webp?v=yuri_w2`);
        imgs.walk[id].wait3 = [];
        for (let i = 1; i <= 24; i++) qHigh(imgs.walk[id].wait3, i - 1, `/static/office-anime/assets/walk/yuri-wait3-${i}.webp?v=yuri_w3`);
        imgs.walk[id].yoga = [];
        for (let i = 1; i <= 48; i++) qHigh(imgs.walk[id].yoga, i - 1, `/static/office-anime/assets/walk/yuri-yoga-${i}.webp?v=yoga2`);
        imgs.walk[id].dance = [];
        for (let i = 1; i <= 48; i++) qHigh(imgs.walk[id].dance, i - 1, `/static/office-anime/assets/walk/yuri-dance-${i}.webp?v=yd3`);
        // 유리 댄스2(2026-12-05): 가방이 2개로 보이던 구간에서 한 개를 지운 48프레임(전용 음악 dance-yuri2)
        imgs.walk[id].dance2 = [];
        for (let i = 1; i <= 48; i++) qHigh(imgs.walk[id].dance2, i - 1, `/static/office-anime/assets/walk/yuri-dance2-${i}.webp?v=yd2a`);
        imgs.walk[id].bench = [];
        for (let i = 1; i <= 4; i++) qLow(imgs.walk[id].bench, i - 1, `/static/office-anime/assets/walk/yuri-bench-${i}.webp?v=yuri2`);
      }
      // 인력 공급팀 팀장 전용 댄스 48프레임 (10.027초 배경음 박자 동기화)
      if (id === 'staffing') {
        imgs.walk[id].dance = [];
        for (let i = 1; i <= 48; i++) qHigh(imgs.walk[id].dance, i - 1, `/static/office-anime/assets/walk/staffing-dance-${i}.webp?v=sd1`);
      }
      // 수석 번역관 클럽 댄스 48프레임 (2026-12-05, 10.1초 전용 음악 dance-translator)
      if (id === 'translator') {
        imgs.walk[id].dance = [];
        for (let i = 1; i <= 48; i++) qHigh(imgs.walk[id].dance, i - 1, `/static/office-anime/assets/walk/translator-dance-${i}.webp?v=td1`);
      }
      // 전 직원 책상 맞춤 앉은 업무 동작(외부 손님·좌석 없는 신관 활동 직원 제외)
      if (!cfg.guest && cfg.seat) {
        imgs.walk[id].seat = [];
        const seatCnt = (id === 'claude') ? 24 : (id === 'staffing') ? 8 : 4;
        const seatV = (id === 'claude') ? 'seatvid3ai' : (id === 'sua') ? 'sua1' : (id === 'inspector' || id === 'reader') ? 'seat3ai' : 'seat2_df3';
        for (let i = 1; i <= seatCnt; i++) {
          const url = `/static/office-anime/assets/walk/${id}-seat-${i}.webp?v=${seatV}`;
          if (i === 1) coreJobs.push(load(imgs.walk[id].seat, i - 1, url));
          else qHigh(imgs.walk[id].seat, i - 1, url);
        }
      }
      // 비서실장 댄스 36프레임 (구 운영감찰관 캐릭터 교체 반영!)
      if (id === 'claude') {
        imgs.walk[id].dance = [];
        for (let i = 1; i <= 36; i++) qLow(imgs.walk[id].dance, i - 1, `/static/office-anime/assets/walk/claude-dance-${i}.webp?v=swap1`);
      }
      // 운영 감찰관 구 책상 업무(백업 유지)
      if (id === 'inspector') {
        imgs.walk[id].write = [];
        for (let i = 1; i <= 12; i++) qLow(imgs.walk[id].write, i - 1, `/static/office-anime/assets/walk/inspector-write-${i}.webp?v=swap1`);
      }
    }
    for (const p of PROPS) {
      const url = `/static/office-anime/assets/masks/${p.key}.webp?v=hq4k3`;
      if (p.x0 < 100) coreJobs.push(load(imgs.masks, p.key, url));
      else qHigh(imgs.masks, p.key, url);
    }
    // 📱 폰 앱(안드로이드 크롬)에서 캐릭터가 사라지는 문제(2026-11-27): 3996×2248 배경 2장(풀면 장당 약 36MB)을
    // 매 프레임 <img> 그대로 그리면 브라우저 그림 풀기 공간(디코드 캐시)이 넘쳐, 뒤에 그리는 캐릭터 그림이 빠짐.
    // → 배경은 미리 풀어 둔 ImageBitmap으로 바꿔 캐시를 쓰지 않게 함(실패하면 원래 그림 그대로).
    const toBitmap = async key => {
      const im = imgs[key];
      if (!im || typeof createImageBitmap !== 'function') return;
      try { imgs[key] = await createImageBitmap(im); } catch {}
    };
    const drainBg = () => {
      const queue = [...bgHigh, ...bgLow];
      let idx = 0;
      const CONC = 10;
      const worker = async () => {
        while (idx < queue.length) {
          const fn = queue[idx++];
          try { await fn(); } catch {}
        }
      };
      for (let w = 0; w < CONC; w++) worker();
    };
    let coreDone = 0;
    const coreTotal = coreJobs.length;
    const trackedCore = coreJobs.map(p => p.then(() => {
      coreDone++;
      if (onProgress) onProgress(coreDone, coreTotal);
    }));
    return Promise.all(trackedCore)
      .then(() => toBitmap('bg'))
      .then(() => { setTimeout(drainBg, 50); return imgs; });
  }

  // 게임 안 글자에서 이모지 빼기(캡틴 지시 2026-11-27)
  const EMOJI_RE = /[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{FE0F}\u{200D}\u{20E3}]/gu;
  const noEmoji = t => String(t || '').replace(EMOJI_RE, '').replace(/^\s+/, '').replace(/\s{2,}/g, ' ');

  function create(root, opts = {}) {
    let realBusySet = new Set(); // 대시보드에서 실제로 일하는 중인 직원(syncReal이 채움) — 위쪽 함수들이 먼저 쓰므로 맨 앞에 둠
    const DOCK_IDS = ['claude', 'yuri', 'finder', 'agy', 'reader', 'inspector', 'auditor', 'translator', 'staffing', 'sorter', 'sua'];
    const DOCK_SHORT = { claude: '비서', yuri: '유리', finder: '시각', agy: '검사', reader: '해석', inspector: '감찰', auditor: '감사', translator: '번역', staffing: '인력', sorter: '선별', sua: '수아' };
    const dockHtml = DOCK_IDS.map(id => {
      const c = CHARS[id];
      return `<button type="button" class="oa-dock-btn" data-dock="${id}" title="${c.name}(${c.role}) 캡틴 앞으로 호출">
        <img src="/static/office-anime/assets/portraits/${c.asset || id}.webp?v=swap2" alt="${c.name}">
        <span>${DOCK_SHORT[id]}</span><i class="oa-dock-q" hidden></i>
      </button>`;
    }).join('');
    root.innerHTML = `
      <div class="oa-stage">
        <div class="oa-rot-wrap">
          <canvas class="oa-canvas" width="${W}" height="${H}"></canvas>
          <div class="oa-loader" data-loader aria-live="polite">
            <div class="oa-loader-card">
              <div class="oa-loader-title">🏢 사무실 여는 중…</div>
              <div class="oa-loader-bar"><i data-loader-fill style="width:10%"></i></div>
              <div class="oa-loader-sub" data-loader-sub>핵심 화면 불러오는 중</div>
            </div>
          </div>
          <div class="oa-cam" data-cam>
            <div class="oa-hud"></div>
          </div>
          <div class="oa-joy" data-joy aria-label="캡틴 이동 조이스틱"><div class="oa-joy-knob" data-joy-knob></div></div>
          <div class="oa-rpg-hud">
            <button type="button" class="oa-cam-btn oa-menu-btn" data-menu-btn title="메뉴 펼치기/접기" aria-expanded="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg><span>메뉴</span></button>
            <button type="button" class="oa-rpg-pill" data-rpg-stat title="📜 오늘의 RPG 퀘스트 보드 열기 (결재·지시·업무를 게임 안에서 바로 처리)">👑 <b>Lv.1</b> 캡틴 · 퀘스트 <span class="oa-rpg-qcnt zero" data-qcnt>0</span></button>
            <button type="button" class="oa-cam-btn on" data-cam-btn title="게임 카메라(캡틴 확대 추적) / 전체 보기 전환">🗺 전체 보기</button>
            <button type="button" class="oa-cam-btn" data-west-btn title="왼쪽 서관(베트남 영업 작전실·제작 공방·관제실) ↔ 본관 이동">🗺️ 서관·관제실</button>
            <button type="button" class="oa-cam-btn" data-wing-btn title="오른쪽 신관(복싱짐·회의실·휴게실) ↔ 본관 이동">🥊 신관·복싱짐</button>
            <button type="button" class="oa-cam-btn" data-spar-btn title="신관 복싱짐 1:1 보스 스파링 대전 미니게임 시작!">🥊 스파링 대전</button>
            <button type="button" class="oa-cam-btn" data-relax-btn title="신관 회의실 의자 · VIP 소파 · 휴게실 소파 · 냉장고 음료 순회 체험">🛋️ 휴식·음료</button>
            <button type="button" class="oa-cam-btn" data-cache-btn title="폰에 저장된 사무실 그림만 비우고 새로 받기(새 그림을 추가했을 때)">그림 새로 받기</button>
          </div>
          <div class="oa-snd-bar">
            <button type="button" class="oa-snd-btn on" data-sfx-btn title="게임 효과음 켜기/끄기">🔊 효과음</button>
            <button type="button" class="oa-snd-btn" data-bgm-btn title="사무실 BGM 켜기/끄기">🎵 BGM</button>
            <button type="button" class="oa-snd-btn" data-tod-btn title="시간대 배경 전환 (자동 → 아침 → 낮 → 노을 → 야경)">🕒 자동</button>
            <button type="button" class="oa-snd-btn" data-rain-btn title="창밖 날씨 전환 (맑음 → 비 → 눈 → 폭풍·천둥)">🌧️ 맑음</button>
            <button type="button" class="oa-snd-btn" data-hap-btn title="깜짝 사무실 이벤트 바로 구경하기 (커피배달·파티·고양이·황금타임)">🎉 이벤트</button>
          </div>
          <div class="oa-dock" data-dock-bar aria-label="직원 빠른 호출">${dockHtml}</div>
          <div class="oa-ctrl-hint">🎮 WASD·방향키 이동 · 바닥 클릭 · 1 인사 · 2 유리 요가 · E 자리 복귀 · 3 발차기 · 4 주먹 · 5 칭찬 · 6 도장 · 7 화랑 · 8 백두산 · 9 필살(연속 30단)</div>
          <div class="oa-skills" aria-label="액션 스킬창">
            <button type="button" class="oa-sk sk-cof" data-brief-cof title="운영 감찰관 커피 서빙">
              <i class="oa-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 8h1a4 4 0 0 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><path d="M6 2v3M10 2v3M14 2v3"/></svg></i>
              <span>서빙</span>
            </button>
            <button type="button" class="oa-sk sk-dance" data-brief-dance title="운영 감찰관·자료해석 합동 댄스">
              <i class="oa-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg></i>
              <span>댄스</span>
            </button>
            <button type="button" class="oa-sk sk-solo" data-inspector-dance title="비서실장 솔로 댄스 (전용 BGM)">
              <i class="oa-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg></i>
              <span>솔로</span>
            </button>
            <button type="button" class="oa-sk sk-ydance" data-yuri-dance title="수행비서 유리 댄스 (누를 때마다 댄스1 ↔ 댄스2)">
              <i class="oa-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg></i>
              <span>유리춤</span>
            </button>
            <button type="button" class="oa-sk sk-sdance" data-staffing-dance title="인력 공급팀 팀장 댄스 (전용 BGM 박자 동기화)">
              <i class="oa-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg></i>
              <span>인력춤</span>
            </button>
            <button type="button" class="oa-sk sk-hifive" data-hifive title="하이파이브 (4초, 누를 때마다 유리 ↔ 비서실장)">
              <i class="oa-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 11V6a2 2 0 0 0-4 0"/><path d="M14 10V4a2 2 0 0 0-4 0v2"/><path d="M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.9-6-2.3l-3.6-3.6a2 2 0 0 1 2.8-2.8L7 15"/></svg></i>
              <span>하이파이브</span>
            </button>
            <button type="button" class="oa-sk sk-combo3" data-cap-combo3 title="캡틴 신형 격투 10단 콤보(9) · 연속 클릭 시 30단 연계">
              <em class="oa-key">9</em>
              <i class="oa-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l2.6 5.6L21 8.5l-4.5 4.2 1.2 6.3L12 16l-5.7 3 1.2-6.3L3 8.5l6.4-.9L12 2z"/></svg></i>
              <span>필살</span>
            </button>
            <button type="button" class="oa-sk sk-baek" data-cap-baek title="캡틴 백두산 태권도 10단 콤보(8) · 연속 클릭 시 30단 연계">
              <em class="oa-key">8</em>
              <i class="oa-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 4H8l-7 8 7 8h13a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2z" opacity="0"/><path d="M13 2 4 14h7l-1 8 10-12h-7l1-8Z"/><path d="M18 4l2 2M4 18l2 2"/></svg></i>
              <span>백두산</span>
            </button>
            <button type="button" class="oa-sk sk-combo" data-cap-combo title="캡틴 화랑 태권도 10단 콤보(7)">
              <em class="oa-key">7</em>
              <i class="oa-ico"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12.7 2.3c.6 2.8-1 4.6-2.4 6.1-1.3 1.4-2.3 2.7-2.3 4.6a4 4 0 0 0 8 0c0-1.4-.6-2.7-1.5-3.7 1.9.7 4.5 2.7 4.5 6.2a7 7 0 1 1-14 0c0-4.2 3.1-7.4 5.4-9.8 1.2-1.2 2-2.2 2.3-3.4Z"/></svg></i>
              <span>화랑</span>
            </button>
            <button type="button" class="oa-sk sk-kick" data-cap-kick title="캡틴 태권도 발차기 시범(3)">
              <em class="oa-key">3</em>
              <i class="oa-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8Z"/></svg></i>
              <span>발차기</span>
            </button>
            <button type="button" class="oa-sk sk-punch" data-cap-punch title="캡틴 주먹 격투 연속 공격(4)">
              <em class="oa-key">4</em>
              <i class="oa-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 11V7a2 2 0 0 0-4 0v3"/><path d="M14 10V5a2 2 0 0 0-4 0v5"/><path d="M10 10V6a2 2 0 0 0-4 0v8a6 6 0 0 0 6 6h2a6 6 0 0 0 6-6v-3a2 2 0 0 0-2-2h-2"/></svg></i>
              <span>주먹</span>
            </button>
            <button type="button" class="oa-sk sk-greet" data-cap-greet title="캡틴 격려 인사(1)">
              <em class="oa-key">1</em>
              <i class="oa-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 11V6a2 2 0 0 1 4 0v3"/><path d="M11 9V4a2 2 0 0 1 4 0v5"/><path d="M15 9V6a2 2 0 0 1 4 0v8a7 7 0 0 1-7 7h-1a7 7 0 0 1-6.5-4.4L3.2 13a2 2 0 0 1 3.4-2.1L7 11.5"/></svg></i>
              <span>인사</span>
            </button>
            <button type="button" class="oa-sk sk-praise" data-cap-praise title="캡틴 칭찬하기(5)">
              <em class="oa-key">5</em>
              <i class="oa-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 10v11H3V10h4Z"/><path d="M7 10l4-8a2.5 2.5 0 0 1 2.5 3L13 9h6a2 2 0 0 1 2 2.4l-1.4 7A2 2 0 0 1 17.6 20H7"/></svg></i>
              <span>칭찬</span>
            </button>
            <button type="button" class="oa-sk sk-stamp" data-cap-stamp title="캡틴 결재 도장 찍기(6)">
              <em class="oa-key">6</em>
              <i class="oa-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3h8v6l2 4H6l2-4V3Z"/><path d="M5 17h14v4H5z"/></svg></i>
              <span>도장</span>
            </button>
            <button type="button" class="oa-sk sk-cafe sk-yoga" data-yuri-yoga title="수행비서 유리 요가·필라테스 시작/종료 토글(2)">
              <em class="oa-key">2</em>
              <i class="oa-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="4.5" r="2"/><path d="M12 8.5v5.5"/><path d="M6.5 11.5 12 9.5l5.5 2"/><path d="M7 19c2-2 3.5-3 5-3s3 1 5 3"/><path d="M4 20.5h16"/></svg></i>
              <span>요가</span>
            </button>
            <button type="button" class="oa-sk sk-sit" data-cap-sit title="캡틴 자리로 돌아가 앉기(E)">
              <em class="oa-key">E</em>
              <i class="oa-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3v9h10"/><path d="M7 12v9M17 12v9M5 12h14"/></svg></i>
              <span>복귀</span>
            </button>
            <button type="button" class="oa-sk-fold" data-sk-fold aria-expanded="true" title="이 버튼들만 접기/펼치기">▾ 접기</button>
            <button type="button" class="oa-sk sk-main start" data-brief-start title="전 직원 단상 앞 보고">
              <i class="oa-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6M9 16h4"/></svg></i>
              <span>보고해</span>
            </button>
            <button type="button" class="oa-sk sk-main stop" data-brief-stop hidden title="보고 종료 및 해산">
              <i class="oa-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="6" width="12" height="12" rx="2"/></svg></i>
              <span>종료</span>
            </button>
          </div>
          <button type="button" class="oa-fs-btn" title="전체화면 전환">⛶ 전체화면</button>
          <div class="oa-modal-back" hidden><div class="oa-modal"></div></div>
          <div class="oa-west-back" data-west-modal-back hidden><div class="oa-west-modal" data-west-modal></div></div>
        </div>
      </div>`;
    const stage = root.querySelector('.oa-stage');
    // 가-1(캡틴 2026-11-27): 칩·소리·안내·액션 버튼은 '메뉴' 하나에 접어 둠(평소엔 직원 얼굴 줄·전체화면만)
    const menuBtn = root.querySelector('[data-menu-btn]');
    const setMenu = open => {
      stage.classList.toggle('oa-menu-open', open);
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      menuBtn.querySelector('span').textContent = open ? '접기' : '메뉴';
      try { localStorage.setItem('oa_menu_open', open ? '1' : ''); } catch {}
    };
    // 메뉴 안 칩·소리·안내 글에서도 이모지 빼기(글이 나중에 바뀌어도)
    for (const sel of ['.oa-rpg-hud', '.oa-snd-bar', '.oa-ctrl-hint']) {
      const el = root.querySelector(sel);
      if (!el) continue;
      stripEmoji(el);
      new MutationObserver(() => stripEmoji(el)).observe(el, { childList: true, subtree: true, characterData: true });
    }
    let menuInit = false;
    try { menuInit = localStorage.getItem('oa_menu_open') === '1'; } catch {}
    setMenu(menuInit);
    menuBtn.addEventListener('click', e => { e.stopPropagation(); setMenu(!stage.classList.contains('oa-menu-open')); });
    // 모바일 캐시 초기화(2026-11-30 캡틴 요청): 저장된 사무실 그림(서비스워커 보관함 + 브라우저 캐시)만 비우고 새로 받은 뒤 다시 열기
    // 로그인·설정(localStorage)·대시보드 데이터는 건드리지 않는다
    const cacheBtn = root.querySelector('[data-cache-btn]');
    cacheBtn?.addEventListener('click', async e => {
      e.stopPropagation();
      if (cacheBtn.disabled) return;
      if (!confirm('폰에 저장된 사무실 그림만 지우고 새로 받을까요? (설정·대화 기록은 그대로예요)')) return;
      cacheBtn.disabled = true;
      cacheBtn.textContent = '비우는 중…';
      // 지우기 전에 보관함에 든 주소를 모아 둠(브라우저 기록은 250개까지만 남아서 그것만 믿지 않음)
      let seen = [];
      try {
        if (window.caches) {
          const keys = (await caches.keys()).filter(k => k.startsWith('oa-assets-'));
          for (const k of keys) seen.push(...(await (await caches.open(k)).keys()).map(r => r.url));
          await Promise.all(keys.map(k => caches.delete(k)));
        }
      } catch {}
      // 스프라이트(loadAll)는 새 ob= 주소로 받음. 그 밖에 이미 받은 사무실 그림(얼굴 사진 등)은 브라우저 캐시를 건너뛰고 다시 받아 덮어씀
      const stamp = String(Date.now());
      try { localStorage.setItem('oa_asset_bust', stamp); } catch {}
      try { seen.push(...performance.getEntriesByType('resource').map(r => r.name)); } catch {}
      const urls = [...new Set(seen.filter(u => {
        try {
          const x = new URL(u);
          return x.origin === location.origin && x.pathname.startsWith('/static/office-anime/assets/')
            && !x.searchParams.has('ob') && !LOAD_URLS.has(x.pathname + x.search);
        } catch { return false; }
      }))];
      let done = 0;
      const next = async () => {
        while (urls.length) {
          const u = urls.shift();
          try { await fetch(u, { cache: 'reload' }); } catch {}
          done++;
          if (done % 5 === 0) cacheBtn.textContent = `새로 받는 중 ${done}`;
        }
      };
      await Promise.all(Array.from({ length: 6 }, next));
      cacheBtn.textContent = '다시 여는 중…';
      setTimeout(() => location.reload(), 300);
    });
    const camEl = root.querySelector('[data-cam]');
    const camBtn = root.querySelector('[data-cam-btn]');
    const wingBtn = root.querySelector('[data-wing-btn]');
    const westBtn = root.querySelector('[data-west-btn]');
    const relaxBtn = root.querySelector('[data-relax-btn]');
    const canvas = root.querySelector('.oa-canvas');
    const hud = root.querySelector('.oa-hud');
    const fsBtn = root.querySelector('.oa-fs-btn');
    const dockBtns = {};
    root.querySelectorAll('[data-dock]').forEach(btn => {
      dockBtns[btn.dataset.dock] = btn;
      btn.addEventListener('click', () => {
        // 2026-12-01 캡틴 지시: 애니 사무실 안에서는 배지·캐릭을 누르면 항상 캐릭 프로필(대화창)이 뜬다.
        // 배포 확정·결재는 그 프로필 안 버튼으로 한다(대시보드로 나가지 않음). 11-30 '배지 바로가기'는 이 때문에 없앴다.
        openTalkModal(btn.dataset.dock);
      });
    });
    // 캡틴 확대 추적 게임 카메라 (기본값: follow 1.85배 확대 추적, 보고 중엔 단상 앞 2.4배 확대)
    let camMode = 'follow';
    const cam = { z: 1.85, fx: CHARS.captain.home[0], fy: CHARS.captain.home[1] + 5, tx: 0, ty: 0 };
    let modalTargets = [], modalSlot = null, modalPlaceAt = 0; // 대화창 자리 정하기(placeModal)용
    function setCamMode(mode) {
      if (camMode === mode) return;
      camMode = mode;
      if (camBtn) {
        camBtn.classList.toggle('on', camMode === 'follow');
        camBtn.textContent = camMode === 'follow' ? '🗺 전체 보기' : '🎥 추적 카메라';
      }
      SFX.tap();
    }
    camBtn?.addEventListener('click', () => {
      setCamMode(camMode === 'follow' ? 'overview' : 'follow');
    });
    // 마우스 가운데 휠로 전체 보기 ↔ 추적 카메라 전환 (위로 굴리면 추적 카메라, 아래로 굴리면 전체 보기)
    let wheelCamLock = 0;
    stage.addEventListener('wheel', e => {
      if (!modalBack.hidden || briefingActive) return;
      // 서관 황금 팝업창이 열려 있으면 휠은 창 안쪽 스크롤에 양보(카메라 전환 안 함, 2026-12-02)
      const wmBack = stage.querySelector('[data-west-modal-back]');
      if (wmBack && !wmBack.hidden) return;
      if (Math.abs(e.deltaY) < 4) return;
      e.preventDefault();
      const now = performance.now();
      if (now - wheelCamLock < 200) return;
      wheelCamLock = now;
      setCamMode(e.deltaY < 0 ? 'follow' : 'overview');
    }, { passive: false });
    // 🛋️ 캡틴 신관 인터랙티브 착석·음료 스팟 (회의실 의자 · 상단 VIP 소파 · 휴게실 위/오른쪽 소파 · 스낵바/냉장고!)
    const CAP_SPOTS = [
      { id: 'conf_mid',        kind: 'seat',  name: '대회의실 의자',      x: 150.6, y: 23.0, headTopY: 14.5, clipY: 21.2, h: 225, facing: 'front', stand: [150.6, 33.5], box: [138, 16, 163, 25], say: '📋 대회의실 자리에서 브리핑 준비 중…' },
      { id: 'vip_sofa',        kind: 'seat',  pose: 'sofa_front', name: 'VIP 접견실 소파',    x: 178.5, y: 24.0, headTopY: 13.8, clipY: 23.8, h: 162, facing: 'front', stand: [177.5, 32.5], box: [169, 15, 186, 25], say: '🛋️ VIP 접견실 소파에서 여유롭게 휴식 중…' },
      { id: 'lounge_top_sofa', kind: 'seat',  pose: 'sofa_front', name: '휴게실 위쪽 소파',   x: 161.3, y: 69.5, headTopY: 58.8, clipY: 69.2, h: 158, facing: 'front', stand: [173.5, 69.5], box: [158, 61, 171, 70], say: '☕ 휴게실 소파에 앉아 잠깐 쉬는 중…' },
      { id: 'lounge_r_sofa',   kind: 'seat',  pose: 'sofa_left',  name: '휴게실 오른쪽 소파', x: 192.7, y: 76.0, headTopY: 64.6, clipY: 100.0, h: 168, facing: 'west',  stand: [189.2, 81.5], box: [190, 67, 198, 82], say: '🛋️ 휴게실 창가 소파에서 다리 꼬고 휴식 중…' },
      { id: 'lounge_fridge',   kind: 'drink', emote: 'drink',     name: '휴게실 음료 냉장고', x: 186.0, y: 68.4, facing: 'front', stand: [186.0, 68.4], box: [183, 54, 189, 68], say: '🥤 냉장고에서 시원한 캔 음료 꺼내 마시는 중!' },
      { id: 'lounge_snack',    kind: 'drink', emote: 'snack',     name: '휴게실 스낵바',      x: 176.5, y: 68.4, facing: 'front', stand: [176.5, 68.4], box: [170, 54, 183, 68], say: '☕ 스낵바에서 간식이랑 커피 챙기는 중!' },
    ];
    let relaxIdx = 0;
    function goCaptainSpot(sp) {
      if (!sp) return;
      touchCaptainInput();
      const cap = npcs.captain;
      const finishSpot = () => {
        if (sp.kind === 'seat') {
          cap.x = sp.x; cap.y = sp.y;
          cap.dir = sp.facing;
          cap.mode = 'idle';
          cap.customSeat = sp;
          cap.bubble = sp.say; cap.bubbleType = 'ok';
          SFX.sit();
          spawnBurst(cap.x, cap.y - 6, `🛋️ ${sp.name} 착석!`, 10);
          log(`🛋️ 캡틴이 ${sp.name}에 앉아 휴식합니다.`);
          setTimeout(() => { if (cap.bubble === sp.say) cap.bubble = ''; }, 3600);
        } else {
          cap.dir = 'front';
          cap.mode = 'emote';
          cap.emote = (sp.emote && imgs.walk.captain?.[sp.emote]?.length) ? sp.emote : 'coffee';
          cap.emoteLoop = false;
          cap.emoteStart = performance.now() / 1000;
          cap.emoteUntil = cap.emoteStart + 3.6;
          cap.customSeat = null;
          cap.bubble = sp.say; cap.bubbleType = 'ok';
          SFX.coffee();
          spawnBurst(cap.x, cap.y - 6, `🥤 ${sp.name} 이용! +15 EXP`, 15);
          log(`🥤 캡틴이 ${sp.name}에서 음료를 꺼내 마셨습니다.`);
          setTimeout(() => { if (cap.bubble === sp.say) cap.bubble = ''; }, 3600);
        }
      };
      cap.customSeat = null;
      const ok = walkCaptainSafe(sp.stand[0], sp.stand[1], {
        bubble: `🚶 ${sp.name}(으)로 이동 중…`,
        onArrive: finishSpot,
      });
      if (!ok) finishSpot();
    }
    relaxBtn?.addEventListener('click', () => {
      SFX.tap();
      const sp = CAP_SPOTS[relaxIdx % CAP_SPOTS.length];
      relaxIdx++;
      goCaptainSpot(sp);
    });
    let yuriYogaActive = false;
    let yuriDanceActive = false;
    let sparActiveFlag = false;
    const escortYuriTo = (tx, ty, speedMult = 2.0) => {
      const y = npcs.yuri;
      if (!y || briefingActive || yuriYogaActive || yuriDanceActive || sparActiveFlag || (activeTalkNpc && activeTalkNpc.id === 'yuri')) return;
      if (y.customSeat) {
        const st = y.customSeat.stand;
        y.customSeat = null; y.mode = 'stand';
        if (st) { y.x = st[0]; y.y = st[1]; }
      }
      y.emote = null; y.emoteLoop = false;
      const ox = canWalk(tx + 5.5, ty) ? tx + 5.5 : (canWalk(tx - 5.5, ty) ? tx - 5.5 : tx);
      walkNpcSafe('yuri', ox, ty, { force: true, speedMult, onArrive: () => { if (y.mode === 'walk') { y.mode = 'stand'; y.dir = 'front'; } } });
    };
    westBtn?.addEventListener('click', () => {
      SFX.tap();
      touchCaptainInput();
      const cap = npcs.captain;
      cap.customSeat = null;
      if (cap.x >= 0) {
        const ok = walkCaptainSafe(-44.0, 62.0, {
          speedMult: 2.1,
          bubble: '🗺️ 서관 관제실·공방으로 이동!',
          onArrive: () => { cap.mode = 'stand'; cap.dir = 'back'; }
        });
        if (ok) escortYuriTo(-44.0, 62.0, 3.3);
        else { cap.bubble = '🚫 이동 경로를 찾지 못했습니다'; }
      } else {
        const ok = walkCaptainSafe(50.0, 29.8, {
          speedMult: 2.1,
          bubble: '🏢 본관으로 복귀!',
          onArrive: () => { cap.mode = 'stand'; cap.dir = 'front'; }
        });
        if (ok) escortYuriTo(50.0, 29.8, 3.3);
        else { cap.bubble = '🚫 이동 경로를 찾지 못했습니다'; }
      }
    });
    wingBtn?.addEventListener('click', () => {
      SFX.tap();
      touchCaptainInput();
      const cap = npcs.captain;
      cap.customSeat = null;
      if (cap.x < 100) {
        // 신관 복싱짐 샌드백 앞으로 걸어서 이동!
        const ok = walkCaptainSafe(122.5, 76.0, {
          speedMult: 1.9,
          bubble: '🥊 신관 복싱짐으로 이동!',
          onArrive: () => { cap.mode = 'stand'; cap.dir = 'west'; cap.bubble = '🥊 샌드백 쳐볼까! (3 발차기 · 4 주먹)'; setTimeout(() => { if (cap.bubble.includes('샌드백')) cap.bubble = ''; }, 3000); }
        });
        if (ok) escortYuriTo(122.5, 76.0, 3.0);
        else { cap.bubble = '🚫 이동 경로를 찾지 못했습니다'; }
      } else {
        // 본관 중앙으로 걸어서 복귀!
        const ok = walkCaptainSafe(50.0, 29.8, {
          speedMult: 1.9,
          bubble: '🏢 본관으로 복귀!',
          onArrive: () => { cap.mode = 'stand'; cap.dir = 'front'; }
        });
        if (ok) escortYuriTo(50.0, 29.8, 3.0);
        else { cap.bubble = '🚫 이동 경로를 찾지 못했습니다'; }
      }
    });
    const modalBack = root.querySelector('.oa-modal-back');
    const modal = root.querySelector('.oa-modal');

    // ---------------------------------------------------------------- 모바일 가로 자동 회전 + 화면 꺼짐 방지(Wake Lock + NoSleep) + 뒤로가기 키 종료
    let wakeLock = null;
    let fakeFs = false;
    let fsHistoryPushed = false;
    let keepAwakeVideo = null;

    // HTTP LAN(8900) 환경에서도 화면이 꺼지지 않도록 초소형 무음 루프 비디오 폴백 생성
    function startNoSleepFallback() {
      try {
        if (!keepAwakeVideo) {
          const v = document.createElement('video');
          v.setAttribute('playsinline', '');
          v.setAttribute('muted', '');
          v.muted = true;
          v.loop = true;
          v.style.cssText = 'position:fixed;width:1px;height:1px;opacity:0.001;pointer-events:none;bottom:0;right:0;';
          // 1x1 초소형 무음 MP4 (NoSleep 표준 방식)
          v.src = 'data:video/mp4;base64,AAAAIGZ0eXBpc29tAAACAGlzb21pc28yYXZjMW1wNDEAAAAIZnJlZQAAAu1tZGF0AAACrgYF//+q3EXpvebZSLeWLNgg2SPu73gyNjQgLSBjb3JlIDE0OCByMjY0MyA1YzY1NzA0IC0gSC4yNjQvTVBFRy00IEFWQyBjb2RlYyAtIENvcHlyaWdodCAyMDAzLTIwMTUgLSBodHRwOi8vd3d3LnZpZGVvbGFuLm9yZy94MjY0Lmh0bWwgLSBvcHRpb25zOiBjYWJhYz0xIHJlZj0zIGRlYmxvY2s9MTowOjAgYW5hbHlzZT0weDM6MHgxMTMgbWU9aGV4IHN1Ym1lPTcgcHN5PTEgcHN5X3JkPTEuMDA6MC4wMCBtaXhlZF9yZWY9MSBtZV9yYW5nZT0xNiBjaHJvbWFfbWU9MSB0cmVsbGlzPTEgOHg4ZGN0PTEgY3FtPTAgZGVhZHpvbmU9MjEsMTEgZmFzdF9wc2tpcD0xIGNocm9tYV9xcF9vZmZzZXQ9LTIgdGhyZWFkcz0xIGxvb2thaGVhZF90aHJlYWRzPTEgc2xpY2VkX3RocmVhZHM9MCBucj0wIGRlY2ltYXRlPTEgaW50ZXJsYWNlZD0wIGJsdXJheV9jb21wYXQ9MCBjb25zdHJhaW5lZF9pbnRyYT0wIGJmcmFtZXM9MyBiX3B5cmFtaWQ9MiBiX2FkYXB0PTEgYl9iaWFzPTAgZGlyZWN0PTEgd2VpZ2h0Yj0xIG9wZW5fZ29wPTAgd2VpZ2h0cD0yIGtleWludD0yNTAga2V5aW50X21pbj0yNSBzY2VuZWN1dD00MCBpbnRyYV9yZWZyZXNoPTAgcmNfbG9va2FoZWFkPTQwIHJjPWNyZiBtYnRyZWU9MSBjcmY9MjMuMCBxY29tcD0wLjYwIHFwbWluPTAgcXBtYXg9NjkgcXBzdGVwPTQgZWRpdD0wIHRlbXBvcmFsX212cD0wIGlxX3JhdGlvPTEuNDAgcGJfcmF0aW89MS4zMCBhcT0xOjEuMDAgAIAAAAF6ZAAABQAAAACAAAAA';
          document.body.appendChild(v);
          keepAwakeVideo = v;
        }
        keepAwakeVideo.play().catch(() => {});
      } catch {}
    }

    async function acquireWakeLock() {
      try {
        if ('wakeLock' in navigator && !wakeLock) {
          wakeLock = await navigator.wakeLock.request('screen');
          wakeLock.addEventListener('release', () => { wakeLock = null; });
        }
      } catch {}
      startNoSleepFallback();
    }

    function releaseWakeLock() {
      try { if (wakeLock) { wakeLock.release().catch(() => {}); wakeLock = null; } } catch {}
      try { if (keepAwakeVideo) { keepAwakeVideo.pause(); } } catch {}
    }

    const fsHome = document.createComment('oa-fs-home');
    function updateMobileRotClass() {
      const isActive = !!document.fullscreenElement || fakeFs;
      const isPortraitMobile = (window.innerHeight > window.innerWidth) && (window.innerWidth <= 920);
      if (isActive && fakeFs) {
        if (stage.parentNode && stage.parentNode !== document.body) {
          stage.parentNode.insertBefore(fsHome, stage);
          document.body.appendChild(stage);
        }
      } else if (!isActive && fsHome.parentNode) {
        fsHome.parentNode.insertBefore(stage, fsHome);
        fsHome.remove();
      }
      stage.classList.toggle('oa-fs-rot', isActive && isPortraitMobile);
      stage.classList.toggle('oa-fs-mock', fakeFs && !isPortraitMobile);
      document.documentElement.classList.toggle('oa-fs-lock', isActive && fakeFs);
      document.body.classList.toggle('oa-fs-lock', isActive && fakeFs);
      fsBtn.textContent = isActive ? '✕ 전체화면 닫기' : '⛶ 전체화면';
    }

    async function enterFullscreen() {
      await acquireWakeLock();
      // 모바일 뒤로가기 키를 눌렀을 때 페이지 이탈 대신 전체화면만 닫히게 히스토리 1칸 추가
      if (!fsHistoryPushed) {
        try { history.pushState({ oaFs: 1 }, ''); fsHistoryPushed = true; } catch {}
      }
      let nativeOk = false;
      // 모바일·PC 모두 네이티브 requestFullscreen()을 호출해야 안드로이드 상단 상태바·하단 내비바(주황 테두리)가 숨겨지는 진짜 영상식 전체화면으로 진입함!
      try {
        if (stage.requestFullscreen) {
          await stage.requestFullscreen({ navigationUI: 'hide' }).catch(() => stage.requestFullscreen());
          nativeOk = true;
        } else if (stage.webkitRequestFullscreen) {
          stage.webkitRequestFullscreen();
          nativeOk = true;
        }
      } catch {}
      if (!nativeOk) fakeFs = true;
      // PC 크롬·엣지: 전체화면에서 Esc를 브라우저가 가로채지 않게 잠금 → Esc 한 번은 창 닫기, 창이 없으면 전체화면 닫기(2026-11-29)
      try { if (nativeOk && navigator.keyboard && navigator.keyboard.lock) navigator.keyboard.lock(['Escape']).catch(() => {}); } catch {}
      // 안드로이드 등 지원 기기에서는 OS 가로 회전 자동 잠금!
      try {
        if (screen.orientation && screen.orientation.lock) {
          await screen.orientation.lock('landscape');
        }
      } catch {}
      updateMobileRotClass();
    }

    async function exitFullscreen(fromPopState = false) {
      fakeFs = false;
      stage.classList.remove('oa-fs-rot', 'oa-fs-mock');
      releaseWakeLock();
      try { if (navigator.keyboard && navigator.keyboard.unlock) navigator.keyboard.unlock(); } catch {}
      try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch {}
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else if (document.webkitFullscreenElement && document.webkitExitFullscreen) document.webkitExitFullscreen();
      } catch {}
      if (!fromPopState && fsHistoryPushed) {
        fsHistoryPushed = false;
        try { if (history.state && history.state.oaFs) history.back(); } catch {}
      } else {
        fsHistoryPushed = false;
      }
      updateMobileRotClass();
    }

    fsBtn.addEventListener('click', () => {
      if (!document.fullscreenElement && !fakeFs) enterFullscreen();
      else exitFullscreen(false);
    });
    document.addEventListener('fullscreenchange', () => {
      if (!document.fullscreenElement && !fakeFs) {
        releaseWakeLock();
        try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch {}
        fsHistoryPushed = false;
      }
      updateMobileRotClass();
    });
    window.addEventListener('resize', updateMobileRotClass);
    window.addEventListener('popstate', () => {
      // 뒤로가기로 대화창 칸(oaModal)만 빠져 전체화면 칸(oaFs)에 남았으면 전체화면은 유지
      if (history.state && history.state.oaFs) return;
      if (document.fullscreenElement || fakeFs) {
        exitFullscreen(true);
      }
    });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && (document.fullscreenElement || fakeFs)) {
        acquireWakeLock();
      }
    });
    // 📱 크롬 안드로이드(삼성 인터넷은 정상)에서 가만히 두면 캐릭터만 안 그려지는 문제(2026-11-27, v=135 배경 고침으로도 안 됨):
    // 크롬은 그림판을 GPU 프로세스에서 그리며 그림 저장 공간 예산이 작아 캐릭터 그림을 빠뜨림 → 크롬 안드로이드만 CPU 그림판 사용.
    // 시험: 주소 뒤 ?canvas=cpu / ?canvas=gpu 로 강제(그 브라우저에 기억됨).
    // → 진짜 원인은 https 주소에서 그림이 덜 들어온 것(서버 대기 줄)이라 기본은 다시 GPU. 비교 시험용 스위치만 남김.
    const CANVAS_MODE = (() => {
      try {
        const q = new URLSearchParams(location.search).get('canvas');
        if (q === 'cpu' || q === 'gpu') localStorage.setItem('oa_canvas_mode', q);
        const saved = localStorage.getItem('oa_canvas_mode');
        if (saved === 'cpu' || saved === 'gpu') return saved;
      } catch {}
      return 'gpu';
    })();
    const ctx = canvas.getContext('2d', CANVAS_MODE === 'cpu' ? { willReadFrequently: true } : undefined);
    window.__oaCanvasMode = CANVAS_MODE;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // ---- 화질·속도: 그림판은 '화면에 보이는 부분'만 화면 실제 픽셀 크기로 그림 (2026-11-23)
    // 카메라 확대·이동은 CSS가 아니라 그림판 안(setTransform)에서 함 → 선명하고, 안 보이는 곳은 안 그려서 빠름.
    // 그리는 좌표는 그대로 2560×1440 기준. 이름표·말풍선(HUD)만 .oa-cam에서 CSS로 같이 움직임.
    // (11-23 첫 시도는 전체를 3584로 그려 PC 전체화면이 16.6ms→34ms로 끊겼음)
    let resCheckAt = 0;
    function updateCanvasRes() {
      const wrap = root.querySelector('.oa-rot-wrap');
      const cssW = wrap?.clientWidth || W;
      const dpr = Math.min(3, window.devicePixelRatio || 1);
      const bw = Math.max(640, Math.min(3200, Math.round(cssW * dpr / 16) * 16)); // 16px 단위로만 바꿈
      if (canvas.width === bw) return;
      canvas.width = bw;
      canvas.height = Math.round(bw * H / W);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
    }

    const loaderEl = root.querySelector('[data-loader]');
    const loaderFill = root.querySelector('[data-loader-fill]');
    const loaderSub = root.querySelector('[data-loader-sub]');
    let imgs = { walk: {}, masks: {} };
    loadAll((done, total) => {
      const pct = Math.max(10, Math.min(100, Math.round((done / Math.max(1, total)) * 100)));
      if (loaderFill) loaderFill.style.width = `${pct}%`;
      if (loaderSub) loaderSub.textContent = `핵심 화면 불러오는 중 (${pct}%)`;
    }).then(loaded => {
      imgs = loaded;
      if (loaderEl) {
        loaderEl.classList.add('hide');
        setTimeout(() => { loaderEl.hidden = true; }, 320);
      }
    });

    const npcs = {};
    for (const [id, cfg] of Object.entries(CHARS)) {
      npcs[id] = {
        id, x: cfg.home[0], y: cfg.home[1],
        mode: 'idle', dir: cfg.facing, path: [], speed: id === 'captain' ? 6.5 : 4.2, walkDist: 0,
        bubble: '', bubbleType: '', onArrive: null,
      };
    }

    // ---- 새로고침 시 캡틴·직원·카메라 위치 유지 (localStorage 자동 저장 & 복원!)
    const POS_KEY = 'jinwoo_oa_pos_v1';
    const restoredResumeQueue = []; // 새로고침 직후 걷던/서 있던 직원들의 움직임을 자연스럽게 이어가기 위한 복원 큐
    function restoreOfficePositions() {
      try {
        const raw = localStorage.getItem(POS_KEY);
        if (!raw) return;
        const data = JSON.parse(raw);
        if (!data || typeof data !== 'object') return;
        if (data.npcs) {
          for (const [id, sv] of Object.entries(data.npcs)) {
            const n = npcs[id];
            if (!n || !sv || CHARS[id]?.guest) continue;
            // 수아 서관 공방 책상 배정 1회 이관: 이전 신관 휴게실·배회 저장 위치는 무시하고 자기 책상 착석으로 시작
            if (id === 'sua' && !data.suaDeskV1) continue;
            const x = Number(sv.x), y = Number(sv.y);
            if (!Number.isFinite(x) || !Number.isFinite(y) || x < -98 || x > 198 || y < 14 || y > 98) continue;
            if (sv.mode === 'conf' && CONF_SEATS[id]) {
              n.x = CONF_SEATS[id].x; n.y = CONF_SEATS[id].y;
              n.mode = 'conf'; n.dir = CONF_SEATS[id].facing;
            } else if (sv.customSeat && Number.isFinite(sv.customSeat.x) && Number.isFinite(sv.customSeat.y)) {
              n.customSeat = sv.customSeat;
              n.x = sv.customSeat.x; n.y = sv.customSeat.y;
              n.mode = 'idle'; n.dir = sv.customSeat.facing || 'front';
              if (id !== 'captain') restoredResumeQueue.push({ id, kind: 'sofa' });
            } else if (sv.mode === 'idle') {
              n.x = CHARS[id].home[0]; n.y = CHARS[id].home[1];
              n.mode = 'idle'; n.dir = CHARS[id].facing;
            } else if (sv.mode === 'walk' && Array.isArray(sv.path) && sv.path.length) {
              n.x = x; n.y = y;
              n.mode = 'stand'; n.dir = sv.dir || CHARS[id].facing;
              restoredResumeQueue.push({ id, kind: 'walk', path: sv.path, bubble: sv.bubble || '' });
            } else {
              n.x = x; n.y = y;
              n.mode = 'stand'; n.dir = sv.dir || CHARS[id].facing;
              if (id !== 'captain') restoredResumeQueue.push({ id, kind: 'return' });
            }
          }
        }
        if (data.cam) {
          if (data.cam.mode === 'overview' || data.cam.mode === 'follow') {
            camMode = data.cam.mode;
            if (camBtn) {
              camBtn.classList.toggle('on', camMode === 'follow');
              camBtn.textContent = camMode === 'follow' ? '🗺 전체 보기' : '🎥 추적 카메라';
            }
          }
          if (Number.isFinite(data.cam.fx)) cam.fx = data.cam.fx;
          if (Number.isFinite(data.cam.fy)) cam.fy = data.cam.fy;
          if (Number.isFinite(data.cam.z)) cam.z = data.cam.z;
        }
      } catch {}
    }
    function saveOfficePositions() {
      try {
        if (briefingActive) return;
        const out = { suaDeskV1: true, npcs: {}, cam: { fx: cam.fx, fy: cam.fy, z: cam.z, mode: camMode } };
        for (const [id, n] of Object.entries(npcs)) {
          if (CHARS[id]?.guest) continue;
          const m = (n.mode === 'idle' || n.mode === 'conf' || n.mode === 'walk') ? n.mode : 'stand';
          const rec = { x: Math.round(n.x * 10) / 10, y: Math.round(n.y * 10) / 10, mode: m, dir: n.dir };
          if (n.customSeat) {
            const s = n.customSeat;
            rec.customSeat = { id: s.id, pose: s.pose, x: s.x, y: s.y, headTopY: s.headTopY, clipY: s.clipY, h: s.h, facing: s.facing, stand: s.stand };
          }
          if (m === 'walk' && n.path && n.path.length) {
            rec.path = n.path.map(p => [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10]);
            if (n.bubble) rec.bubble = n.bubble;
          }
          out.npcs[id] = rec;
        }
        localStorage.setItem(POS_KEY, JSON.stringify(out));
      } catch {}
    }
    restoreOfficePositions();
    // 새로고침 후 멈춰 있지 않도록 걷던 경로·소파 휴식·복귀 동선을 자연스럽게 이어서 실행!
    setTimeout(() => {
      restoredResumeQueue.forEach((item, idx) => {
        const n = npcs[item.id];
        if (!n || briefingActive) return;
        if (item.kind === 'walk' && item.path?.length) {
          const pts = item.path.filter(p => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]));
          if (!pts.length) return;
          if (item.id === 'captain') {
            n.path = pts; n.mode = 'walk'; n.bubble = item.bubble || '';
            n.onArrive = () => { n.mode = 'stand'; n.bubble = ''; };
          } else {
            const dest = pts[pts.length - 1];
            const isHome = Math.hypot(dest[0] - CHARS[item.id].home[0], dest[1] - CHARS[item.id].home[1]) < 3.0;
            n.path = pts; n.mode = 'walk'; n.bubble = item.bubble || '';
            n.onArrive = () => {
              if (briefingActive) return;
              if (isHome) { seatNpc(item.id); return; }
              n.mode = 'stand';
              setTimeout(() => {
                if (briefingActive || (activeTalkNpc && activeTalkNpc.id === item.id)) return;
                walkNpcSafe(item.id, CHARS[item.id].home[0], CHARS[item.id].home[1], {
                  bubble: '', onArrive: () => seatNpc(item.id)
                });
              }, 2200 + Math.random() * 1800);
            };
          }
        } else if (item.kind === 'sofa') {
          setTimeout(() => {
            if (briefingActive || !n.customSeat || (activeTalkNpc && activeTalkNpc.id === item.id)) return;
            walkNpcSafe(item.id, CHARS[item.id].home[0], CHARS[item.id].home[1], {
              bubble: '↩ 휴식 끝! 자리로 복귀해요', onArrive: () => seatNpc(item.id)
            });
          }, 6000 + idx * 1400);
        } else if (item.kind === 'return') {
          setTimeout(() => {
            if (briefingActive || n.mode !== 'stand' || (activeTalkNpc && activeTalkNpc.id === item.id)) return;
            walkNpcSafe(item.id, CHARS[item.id].home[0], CHARS[item.id].home[1], {
              bubble: '', onArrive: () => seatNpc(item.id)
            });
          }, 700 + idx * 450);
        }
      });
    }, 350);
    setInterval(saveOfficePositions, 1500);
    window.addEventListener('beforeunload', saveOfficePositions);
    window.addEventListener('pagehide', saveOfficePositions);

    // ---------------------------------------------------------------- 게임 효과음(Web Audio) + 잔잔한 로파이 BGM + 폰 진동 + 황금 파티클/EXP 연출
    let sfxOn = (localStorage.getItem('jinwoo_oa_sfx') !== '0');
    let bgmOn = false;
    let actx = null, bgmTimer = null;
    const sfxBtn = root.querySelector('[data-sfx-btn]');
    const bgmBtn = root.querySelector('[data-bgm-btn]');
    const rpgStatEl = root.querySelector('[data-rpg-stat]');
    if (sfxBtn) { sfxBtn.classList.toggle('on', sfxOn); sfxBtn.textContent = sfxOn ? '🔊 효과음' : '🔇 무음'; }

    function ensureAudio() {
      if (!actx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) actx = new AC();
      }
      if (actx && actx.state === 'suspended') actx.resume().catch(() => {});
      return actx;
    }
    function tone(freq, dur, type = 'triangle', vol = 0.08, delay = 0) {
      if (!sfxOn) return;
      const c = ensureAudio();
      if (!c) return;
      const now = c.currentTime + delay;
      const o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(vol, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      o.connect(g); g.connect(c.destination);
      o.start(now); o.stop(now + dur + 0.02);
    }
    function noiseBurst(dur = 0.12, vol = 0.035, delay = 0) {
      if (!sfxOn) return;
      const c = ensureAudio();
      if (!c) return;
      const len = Math.max(1, Math.floor(c.sampleRate * dur));
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
      const src = c.createBufferSource();
      src.buffer = buf;
      const flt = c.createBiquadFilter();
      flt.type = 'bandpass'; flt.frequency.value = 1800; flt.Q.value = 1.2;
      const g = c.createGain();
      g.gain.value = vol;
      src.connect(flt); flt.connect(g); g.connect(c.destination);
      src.start(c.currentTime + delay);
    }
    // ---- 진짜 소리 파일(2026-11-23): 직원 목소리 assets/voice/<직원>-<call|ok|done|greet>.mp3(ElevenLabs v3 감정 목소리),
    //      행동 효과음 assets/sfx/<이름>.mp3(ElevenLabs). 효과음 버튼(sfxOn)으로 같이 켜고 끔. 파일이 없거나 실패하면 예전 기계음.
    const CLIP_BASE = '/static/office-anime/assets/';
    const clipRaw = {}, clipBuf = {};
    function fetchClip(path) {
      if (!clipRaw[path]) clipRaw[path] = fetch(CLIP_BASE + path + '?v=9').then(r => r.ok ? r.arrayBuffer() : null).catch(() => null);
      return clipRaw[path];
    }
    async function getClip(path) {
      if (clipBuf[path]) return clipBuf[path];
      const c = ensureAudio(); if (!c) return null;
      const raw = await fetchClip(path); if (!raw) return null;
      try { clipBuf[path] = await c.decodeAudioData(raw.slice(0)); } catch { return null; }
      return clipBuf[path];
    }
    async function playClip(path, vol = 1, delay = 0) {
      if (!sfxOn) return null;
      const buf = await getClip(path);
      const c = actx; if (!buf || !c || !sfxOn) return null;
      const src = c.createBufferSource(), g = c.createGain();
      src.buffer = buf; g.gain.value = vol;
      src.connect(g); g.connect(c.destination);
      src.start(c.currentTime + delay);
      return src;
    }
    // 자연스러운 대화 순서 대기열(Voice Queue): 앞사람 말이 끝나야 0.22초 숨 고르기 후 다음 사람이 이어서 말함(말 잘림 방지!)
    let voiceSrc = null, voiceBusy = false, voiceGapTimer = null;
    const voiceQueue = [];
    function clearVoiceQueue(stopCurrent = false) {
      voiceQueue.length = 0;
      if (voiceGapTimer) { clearTimeout(voiceGapTimer); voiceGapTimer = null; }
      if (stopCurrent && voiceSrc) {
        try { voiceSrc.onended = null; voiceSrc.stop(); } catch {}
        voiceSrc = null; voiceBusy = false;
        updateBgmDuck(0.25);
      }
    }
    async function pumpVoiceQueue() {
      if (voiceBusy || !voiceQueue.length) return;
      if (!sfxOn) { clearVoiceQueue(true); return; }
      const next = voiceQueue.shift();
      voiceBusy = true;
      const buf = await getClip(next.path);
      if (!buf || !sfxOn) {
        voiceBusy = false;
        updateBgmDuck(0.25);
        try { next.onEnd?.(); } catch {}
        if (voiceQueue.length && sfxOn) pumpVoiceQueue();
        return;
      }
      const src = await playClip(next.path, 1.0);
      if (!src) {
        voiceBusy = false;
        updateBgmDuck(0.25);
        try { next.onEnd?.(); } catch {}
        if (voiceQueue.length && sfxOn) pumpVoiceQueue();
        return;
      }
      voiceSrc = src;
      updateBgmDuck(0.12);
      src.onended = () => {
        if (voiceSrc === src) voiceSrc = null;
        voiceBusy = false;
        try { next.onEnd?.(); } catch {}
        if (voiceQueue.length && sfxOn) {
          voiceGapTimer = setTimeout(() => { voiceGapTimer = null; pumpVoiceQueue(); }, 220);
        } else {
          updateBgmDuck(0.32);
        }
      };
    }
    const VOICE_KINDS = {
      captain:    ['greet', 'brief', 'end', 'coffee', 'kick', 'punch', 'sit', 'approve', 'order', 'nice', 'walk', 'thanks'],
      claude:     ['call', 'ok', 'done', 'greet', 'greet-vip', 'brief', 'approval', 'work', 'dance', 'sweep', 'chat', 'warn', 'nice', 'hmm', 'rest'],
      inspector:  ['call', 'ok', 'done', 'greet', 'coffee', 'dance', 'brief', 'approval', 'work', 'ok2', 'yay', 'rest', 'greet-vip', 'chat', 'warn', 'hmm'],
      finder:     ['call', 'ok', 'done', 'greet', 'studio', 'work', 'chat', 'snap', 'wow', 'yes'],
      translator: ['call', 'ok', 'done', 'greet', 'chat', 'work', 'fix', 'aha', 'yes', 'rest'],
      staffing:   ['call', 'ok', 'done', 'greet', 'clean', 'report', 'urgent', 'cheer', 'ok2', 'rest'],
      sorter:     ['call', 'ok', 'done', 'greet', 'visit', 'newshop', 'check', 'water', 'oh', 'yay', 'yes', 'rest'],
      reader:     ['call', 'ok', 'done', 'greet', 'work', 'dance', 'chat', 'aha', 'yay', 'hmm'],
      agy:        ['call', 'ok', 'done', 'greet', 'work', 'alert', 'chat', 'yes', 'wow', 'rest'],
      auditor:    ['call', 'ok', 'done', 'greet', 'approve', 'warn', 'chat', 'hmm', 'ok2', 'rest'],
      sua:        ['call', 'ok', 'done', 'greet', 'work', 'chat', 'rest', 'aha', 'yay', 'brief'],
      yuri:       ['call', 'ok', 'done', 'greet', 'work', 'chat', 'rest', 'aha', 'yay', 'brief'],
      // NANA VINA 정은수 대표님(Fish Audio 남자 성우, 2026-11-26) — 직원 자리 인사는 그 직원 id로
      vip_jung:   ['arrive', 'greet', 'chat', 'coffee', 'claude', 'finder', 'translator', 'staffing', 'sorter', 'wait', 'bye', 'meeting'],
    };
    const voiceKinds = id => VOICE_KINDS[id] || ['call', 'ok', 'done', 'greet'];
    const VOICE_PICK_MAP = {
      ok:   { inspector: ['ok', 'ok2'], finder: ['ok', 'yes'], translator: ['ok', 'yes'], staffing: ['ok', 'ok2'], sorter: ['ok', 'yes'], agy: ['ok', 'yes'], auditor: ['ok', 'ok2'], sua: ['ok', 'yay'], yuri: ['ok', 'yay'] },
      done: { claude: ['done', 'nice'], inspector: ['done', 'yay'], finder: ['done', 'snap', 'wow'], translator: ['done', 'aha'], staffing: ['done', 'cheer'], sorter: ['done', 'yay'], reader: ['done', 'yay', 'aha'], agy: ['done', 'wow'], auditor: ['done', 'approve', 'hmm'], sua: ['done', 'aha', 'yay'], yuri: ['done', 'aha', 'yay'] },
      call: { sorter: ['call', 'oh'], vip_jung: ['chat'] },
    };
    async function voice(id, kind, delay = 0, optsV = {}) {
      const pool = VOICE_PICK_MAP[kind]?.[id];
      const chosen = pool ? pool[Math.floor(Math.random() * pool.length)] : kind;
      if (!sfxOn || !CHARS[id] || !voiceKinds(id).includes(chosen)) {
        try { optsV.onEnd?.(); } catch {}
        return;
      }
      if (delay) await new Promise(r => setTimeout(r, delay * 1000));
      if (!sfxOn) { try { optsV.onEnd?.(); } catch {} return; }
      const path = `voice/${id}-${chosen}.mp3`;
      if (optsV.interrupt) {
        clearVoiceQueue(true);
      } else {
        // 대기열 과다 누적·동일인 중복 발화 방지 (최대 4건)
        const last = voiceQueue[voiceQueue.length - 1];
        if (last && last.id === id && last.kind === kind) return;
        if (voiceQueue.length >= 4) voiceQueue.shift();
      }
      voiceQueue.push({ id, kind, path, onEnd: optsV.onEnd });
      pumpVoiceQueue();
    }
    // 처음 열 때 파일만 미리 받아 둠(소리 해독은 첫 터치 뒤) — 합쳐서 약 0.6MB
    if (sfxOn) setTimeout(() => {
      ['coffee', 'sit', 'water', 'sweep', 'dance', 'brief', 'send', 'highfive'].forEach(n => fetchClip(`sfx/${n}.mp3`));
      Object.keys(CHARS).filter(id => !CHARS[id].guest).forEach(id => voiceKinds(id).forEach(k => fetchClip(`voice/${id}-${k}.mp3`)));
    }, 1500);
    const clipOr = (name, vol, fallback) => { playClip(`sfx/${name}.mp3`, vol).then(src => { if (!src && sfxOn) fallback(); }); };

    // 모바일 햅틱 진동 도우미 (안드로이드 크롬·삼성인터넷 등 Web Vibration API 지원 기기에서 즉시 진동, 미지원 기기는 무시)
    const haptic = (pattern = 25) => {
      try {
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate(pattern);
        }
      } catch {}
    };
    let lastUiClickFxAt = 0;
    const playUiFxOnce = (kind = 'btn') => {
      const nowMs = performance.now();
      if (nowMs - lastUiClickFxAt < 75) return;
      lastUiClickFxAt = nowMs;
      if (kind === 'dock') SFX.dockClick();
      else if (kind === 'skill') SFX.skillClick();
      else SFX.btnClick();
    };

    const SFX = {
      // 일반 버튼 클릭: 배경 BGM 위에서도 선명하게 들리는 짧고 경쾌한 클릭음 + 25ms 진동
      btnClick:  () => {
        haptic(25);
        tone(760, 0.045, 'triangle', 0.17);
        tone(1180, 0.055, 'sine', 0.13, 0.022);
      },
      // 하단 직원 프로필 / 캔버스 직원 터치: 따뜻한 RPG 선택음 + 32ms 진동
      dockClick: () => {
        haptic(32);
        tone(587.33, 0.055, 'triangle', 0.17);
        tone(880.0, 0.065, 'triangle', 0.16, 0.032);
        tone(1174.66, 0.075, 'sine', 0.13, 0.064);
      },
      // 스킬휠 버튼 클릭: 살짝 묵직하고 경쾌한 RPG 스킬 버튼음 + 38ms 진동
      skillClick: () => {
        haptic(38);
        tone(440, 0.05, 'triangle', 0.19);
        tone(880, 0.07, 'triangle', 0.16, 0.025);
      },
      tap:       () => {
        const nowMs = performance.now();
        if (nowMs - lastUiClickFxAt < 75) return;
        lastUiClickFxAt = nowMs;
        haptic(24);
        tone(620, 0.065, 'triangle', 0.15);
        tone(920, 0.075, 'triangle', 0.13, 0.035);
      },
      close:     () => { haptic(18); tone(520, 0.07, 'sine', 0.11); tone(380, 0.08, 'sine', 0.09, 0.045); },
      walkClick: () => { haptic(14); tone(660, 0.055, 'sine', 0.09); tone(990, 0.065, 'sine', 0.075, 0.03); },
      send:      () => { navigator.vibrate?.([15, 25, 20]); clipOr('send', 0.8, () => { tone(523, 0.09, 'triangle', 0.08); tone(659, 0.09, 'triangle', 0.08, 0.07); tone(784, 0.14, 'triangle', 0.09, 0.14); }); },
      fanfare:   () => {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, i === 3 ? 0.42 : 0.12, 'triangle', 0.10, i * 0.09));
        tone(659.25, 0.42, 'sine', 0.06, 0.27);
        tone(783.99, 0.42, 'sine', 0.06, 0.27);
        navigator.vibrate?.([20, 35, 20, 35, 45]);
      },
      brief:     () => { navigator.vibrate?.([20, 40, 20]); clipOr('brief', 0.9, () => { tone(659.25, 0.22, 'sine', 0.09); tone(523.25, 0.36, 'sine', 0.09, 0.20); }); },
      kick:      () => { [0, 0.75, 1.5, 2.25].forEach(d => noiseBurst(0.09, 0.05, d)); navigator.vibrate?.([12, 60, 12]); },
      punch:     () => { [0.32, 0.81, 1.29, 1.78, 2.1].forEach(d => noiseBurst(0.06, 0.045, d)); navigator.vibrate?.([10, 40, 10, 40, 14]); },
      bagHit:    (heavy = false) => {
        if (!sfxOn) return;
        const c = ensureAudio(); if (!c) return;
        const now = c.currentTime;
        // 묵직한 가죽 샌드백 저음 펀치/킥 임팩트 (퍽!/쾅!)
        const o = c.createOscillator(), g = c.createGain();
        o.type = heavy ? 'sawtooth' : 'triangle';
        o.frequency.setValueAtTime(heavy ? 128 : 155, now);
        o.frequency.exponentialRampToValueAtTime(heavy ? 32 : 46, now + (heavy ? 0.19 : 0.12));
        g.gain.setValueAtTime(0.001, now);
        g.gain.exponentialRampToValueAtTime(heavy ? 0.34 : 0.24, now + 0.008);
        g.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.22 : 0.14));
        const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = heavy ? 420 : 580;
        o.connect(lp); lp.connect(g); g.connect(c.destination);
        o.start(now); o.stop(now + 0.24);
        // 가죽 타격 파열음
        noiseBurst(heavy ? 0.11 : 0.065, heavy ? 0.16 : 0.10, 0);
        if (heavy) tone(520, 0.045, 'square', 0.06, 0.01);
        navigator.vibrate?.(heavy ? [35, 20, 45] : [20]);
      },
      greet:     () => { tone(587.33, 0.09, 'triangle', 0.07); tone(880.0, 0.14, 'triangle', 0.07, 0.08); navigator.vibrate?.(14); },
      highfive:  () => { navigator.vibrate?.([12, 20, 25]); clipOr('highfive', 0.7, () => { tone(1800, 0.04, 'square', 0.05); tone(240, 0.08, 'sine', 0.09, 0.005); }); }, // 하이파이브 '짝!'
      coffee:    () => clipOr('coffee', 0.8, () => { tone(1174, 0.07, 'sine', 0.05); tone(1568, 0.09, 'sine', 0.045, 0.07); tone(880, 0.12, 'triangle', 0.05, 0.15); }),
      sit:       () => clipOr('sit', 0.7, () => { tone(260, 0.07, 'triangle', 0.065); tone(196, 0.09, 'sine', 0.05, 0.05); }),
      water:     () => clipOr('water', 0.7, () => { [740, 920, 1120, 880].forEach((f, i) => tone(f, 0.07, 'sine', 0.045, i * 0.075)); }),
      sweep:     () => clipOr('sweep', 0.7, () => { noiseBurst(0.14, 0.032, 0); noiseBurst(0.14, 0.028, 0.22); }),
      stamp:     () => {
        // 묵직한 결재 도장 쾅! 임팩트 사운드
        tone(110, 0.14, 'triangle', 0.22);
        tone(68, 0.18, 'sine', 0.24, 0.02);
        tone(680, 0.06, 'triangle', 0.08, 0.04);
        navigator.vibrate?.([30, 20, 40]);
      },
      praise:    () => {
        // 따뜻한 박수·칭찬 팡파르
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.12, 'triangle', 0.08, i * 0.07));
        navigator.vibrate?.([15, 25, 25]);
      },
      shutter:   () => {
        // 카메라 셔터 "찰칵!" 효과음
        tone(1850, 0.035, 'square', 0.06);
        tone(920, 0.045, 'triangle', 0.08, 0.03);
        tone(2200, 0.03, 'sine', 0.05, 0.055);
      },
      dance:     () => {
        navigator.vibrate?.([15, 20, 15, 20, 30]);
        clipOr('dance', 0.8, () => [587.33, 739.99, 880.0, 1174.66, 1479.98].forEach((f, i) => tone(f, 0.14, 'triangle', 0.085, i * 0.065)));
      },
      step:      () => { tone(190, 0.03, 'sine', 0.018); },
    };

    // 사무실 BGM (2026-11-28 캡틴 지시):
    // - 업무 지시·진행 중(realBusySet.size > 0): '퀘스트-바쁜 업무 모드'(bgm-quest-busy) 자동 반복 재생
    // - 평상시·업무 종료 후(realBusySet.size === 0): '일상업무 모드'(bgm-daily-1) ↔ '일상업무 모드2'(bgm-daily-2) 번갈아 재생
    const BGM_DAILY_TRACKS = ['bgm-daily-1', 'bgm-daily-2'];
    const BGM_BUSY_TRACK = 'bgm-quest-busy';
    const bgmBufs = {};
    let bgmDailyIdx = 0, bgmMode = 'daily', bgmSrc = null, bgmGain = null, bgmSeq = 0;
    let bgmUserMuted = false, lastWorkBusy = false;
    async function loadBgmTrack(c, key) {
      if (bgmBufs[key]) return bgmBufs[key];
      try {
        const res = await fetch(`/static/office-anime/assets/${key}.mp3?v=2`);
        if (!res.ok) return null;
        bgmBufs[key] = await c.decodeAudioData(await res.arrayBuffer());
        return bgmBufs[key];
      } catch { return null; }
    }
    function stopBgmNode() {
      if (bgmGain && actx) {
        try {
          const now = actx.currentTime;
          bgmGain.gain.cancelScheduledValues(now);
          bgmGain.gain.setValueAtTime(bgmGain.gain.value, now);
          bgmGain.gain.linearRampToValueAtTime(0.0001, now + 0.25);
        } catch {}
      }
      const oldSrc = bgmSrc;
      bgmSrc = null;
      if (oldSrc) {
        oldSrc.onended = null;
        setTimeout(() => { try { oldSrc.stop(); oldSrc.disconnect(); } catch {} }, 280);
      }
    }
    function getTargetBgmVol() {
      if (document.hidden) return 0.0001;
      if (danceSrc) return 0.05;
      if (voiceSrc) return 0.14; // 직원·캡틴·VIP 목소리 재생 중 BGM 부드럽게 덕킹!
      return 0.42;
    }
    function updateBgmDuck(tc = 0.18) {
      if (!bgmGain || !actx || !bgmOn) return;
      try { bgmGain.gain.setTargetAtTime(getTargetBgmVol(), actx.currentTime, tc); } catch {}
    }
    async function playBgmMode(mode, forceRestart = false) {
      if (!bgmOn) return;
      if (!forceRestart && bgmSrc && bgmMode === mode) return;
      const c = ensureAudio();
      if (!c) return;
      const mySeq = ++bgmSeq;
      bgmMode = mode;
      const key = (mode === 'busy') ? BGM_BUSY_TRACK : BGM_DAILY_TRACKS[bgmDailyIdx % BGM_DAILY_TRACKS.length];
      const buf = await loadBgmTrack(c, key);
      if (!buf || !bgmOn || mySeq !== bgmSeq) return;
      stopBgmNode();
      const src = c.createBufferSource();
      src.buffer = buf;
      src.loop = (mode === 'busy');
      const g = c.createGain();
      const now = c.currentTime;
      const targetVol = getTargetBgmVol();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(targetVol, now + 0.45);
      src.connect(g); g.connect(c.destination);
      if (mode === 'daily') {
        src.onended = () => {
          if (bgmSrc === src && bgmOn && bgmMode === 'daily') {
            bgmDailyIdx = (bgmDailyIdx + 1) % BGM_DAILY_TRACKS.length;
            playBgmMode('daily', true);
          }
        };
      }
      src.start(0);
      bgmSrc = src; bgmGain = g;
      if (bgmBtn) {
        bgmBtn.textContent = mode === 'busy'
          ? '🔥 업무 BGM'
          : `🎵 일상 BGM ${(bgmDailyIdx % BGM_DAILY_TRACKS.length) + 1}`;
      }
    }
    function syncBgmByWork(isBusy) {
      const wantMode = isBusy ? 'busy' : 'daily';
      // 업무 지시 시작(평상시 → 바쁜 업무 전환) 시 사용자가 직접 끈 게 아니면 퀘스트-바쁜 업무 모드 자동 재생!
      if (isBusy && !lastWorkBusy && !bgmOn && !bgmUserMuted) {
        bgmOn = true;
        bgmBtn?.classList.toggle('on', true);
        playBgmMode('busy', true);
      } else if (bgmOn && wantMode !== bgmMode) {
        if (wantMode === 'daily' && bgmMode === 'busy') {
          bgmDailyIdx = (bgmDailyIdx + 1) % BGM_DAILY_TRACKS.length;
        }
        playBgmMode(wantMode, true);
      }
      lastWorkBusy = isBusy;
    }
    function toggleBgm() {
      bgmOn = !bgmOn;
      bgmBtn?.classList.toggle('on', bgmOn);
      if (!bgmOn) {
        bgmUserMuted = true;
        bgmSeq++;
        stopBgmNode();
        if (bgmBtn) bgmBtn.textContent = '🎵 BGM';
        return;
      }
      bgmUserMuted = false;
      playBgmMode(realBusySet.size > 0 ? 'busy' : 'daily', true);
    }
    // 캐릭터별 7.20초 전용 아이돌 댄스 음악 재생 + 재생 중 BGM 자동 덕킹(볼륨 낮춤 → 끝나면 복원)
    const danceBufs = {};
    let danceSrc = null, danceThemeIdx = 0;
    function stopDanceMusic() {
      if (danceSrc) { try { danceSrc.onended = null; danceSrc.stop(); danceSrc.disconnect(); } catch {} danceSrc = null; }
      updateBgmDuck(0.25);
    }
    async function playDanceMusic(who = 'claude') {
      if (!sfxOn) return;
      const c = ensureAudio();
      if (!c) return;
      stopDanceMusic();
      const key = who === 'yuri2' ? 'dance-yuri2' : who === 'inspector' ? 'dance-inspector' : who === 'reader' ? 'dance-reader' : who === 'yuri' ? 'dance-yuri' : who === 'staffing' ? 'dance-staffing' : who === 'translator' ? 'dance-translator' : 'dance-claude';
      if (!danceBufs[key]) {
        const probe = document.createElement('audio');
        const vTag = key === 'dance-yuri' ? '2' : '1';
        const urls = probe.canPlayType('audio/ogg; codecs="vorbis"')
          ? [`/static/office-anime/assets/${key}.ogg?v=${vTag}`, `/static/office-anime/assets/${key}.m4a?v=${vTag}`]
          : [`/static/office-anime/assets/${key}.m4a?v=${vTag}`, `/static/office-anime/assets/${key}.ogg?v=${vTag}`];
        for (const u of urls) {
          try {
            const res = await fetch(u);
            if (!res.ok) continue;
            danceBufs[key] = await c.decodeAudioData(await res.arrayBuffer());
            break;
          } catch {}
        }
      }
      const buf = danceBufs[key];
      if (!buf) { SFX.dance(); return; }
      // 댄스 음악이 나오는 동안 배경 BGM을 부드럽게 줄임
      if (bgmGain && bgmOn) {
        try { bgmGain.gain.setTargetAtTime(0.05, c.currentTime, 0.15); } catch {}
      }
      const src = c.createBufferSource();
      src.buffer = buf;
      const g = c.createGain();
      g.gain.setValueAtTime((who === 'yuri' || who === 'yuri2' || who === 'staffing') ? 1.05 : 0.85, c.currentTime);
      src.connect(g); g.connect(c.destination);
      src.onended = () => {
        if (danceSrc === src) danceSrc = null;
        updateBgmDuck(0.28);
      };
      src.start(0);
      danceSrc = src;
    }
    document.addEventListener('visibilitychange', () => {
      if (!bgmGain || !actx || !bgmOn) return;
      const now = actx.currentTime;
      bgmGain.gain.setTargetAtTime(document.hidden ? 0.0001 : 0.42, now, 0.15);
    });
    sfxBtn?.addEventListener('click', () => {
      sfxOn = !sfxOn;
      try { localStorage.setItem('jinwoo_oa_sfx', sfxOn ? '1' : '0'); } catch {}
      sfxBtn.classList.toggle('on', sfxOn);
      sfxBtn.textContent = sfxOn ? '🔊 효과음' : '🔇 무음';
      updateRainAsmr();
      if (sfxOn) SFX.tap();
    });
    bgmBtn?.addEventListener('click', toggleBgm);

    // ---------------------------------------------------------------- 살아있는 오피스: 실시간 시간대(아침·낮·노을·야경) + 비·빗소리 ASMR + 깜짝 해프닝!
    const todBtn = root.querySelector('[data-tod-btn]');
    const rainBtn = root.querySelector('[data-rain-btn]');
    const hapBtn = root.querySelector('[data-hap-btn]');
    const TOD_ORDER = ['auto', 'morning', 'day', 'sunset', 'night'];
    const TOD_LABEL = { auto: '🕒 자동', morning: '🌅 아침', day: '☀️ 낮', sunset: '🌇 노을', night: '🌃 야경' };
    const WEATHER_ORDER = ['clear', 'rain', 'snow', 'storm'];
    const WEATHER_LABEL = { clear: '☀️ 맑음', rain: '🌧️ 비 ON', snow: '❄️ 눈 ON', storm: '⛈️ 폭풍 ON' };
    let todMode = 'auto';
    let weatherMode = 'clear';
    try {
      const savedTod = localStorage.getItem('jinwoo_oa_tod');
      if (savedTod && TOD_ORDER.includes(savedTod)) todMode = savedTod;
      const savedW = localStorage.getItem('jinwoo_oa_weather');
      if (savedW && WEATHER_ORDER.includes(savedW)) weatherMode = savedW;
      else if (localStorage.getItem('jinwoo_oa_rain') === '1') weatherMode = 'rain';
    } catch {}

    function getActiveTod() {
      if (todMode !== 'auto') return todMode;
      const h = new Date().getHours();
      if (h >= 6 && h < 11) return 'morning';
      if (h >= 11 && h < 17) return 'day';
      if (h >= 17 && h < 20) return 'sunset';
      return 'night';
    }
    function syncWeatherBtns() {
      if (todBtn) {
        const cur = getActiveTod();
        todBtn.textContent = todMode === 'auto' ? `🕒 자동(${TOD_LABEL[cur].split(' ')[1]})` : TOD_LABEL[todMode];
        todBtn.classList.toggle('on', todMode !== 'auto');
      }
      if (rainBtn) {
        rainBtn.classList.toggle('on', weatherMode !== 'clear');
        rainBtn.textContent = WEATHER_LABEL[weatherMode] || '☀️ 맑음';
      }
    }
    // WebAudio 실시간 부드러운 빗소리/폭풍 ASMR + 천둥 울림 합성기 (0KB, 끊김 없는 루프)
    let rainSrc = null, rainGain = null, rainBuf = null;
    function playThunderRumble() {
      if (!sfxOn || document.hidden) return;
      const c = ensureAudio();
      if (!c) return;
      const dur = 2.6;
      const len = Math.floor(c.sampleRate * dur);
      const buf = c.createBuffer(1, len, c.sampleRate);
      const d = buf.getChannelData(0);
      let lp0 = 0;
      for (let i = 0; i < len; i++) {
        const tSec = i / c.sampleRate;
        const w = Math.random() * 2 - 1;
        lp0 = lp0 * 0.96 + w * 0.04;
        // 멀리서 우르릉 두 번 울리는 천둥 포락선
        const env = (Math.exp(-tSec * 1.45) * 0.85 + Math.exp(-Math.pow((tSec - 0.55) / 0.35, 2)) * 0.55) * Math.min(1, tSec / 0.08);
        d[i] = lp0 * env * 1.8;
      }
      const src = c.createBufferSource();
      src.buffer = buf;
      const lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(190, c.currentTime);
      lp.frequency.exponentialRampToValueAtTime(48, c.currentTime + dur);
      const g = c.createGain();
      g.gain.setValueAtTime(0.32, c.currentTime);
      src.connect(lp); lp.connect(g); g.connect(c.destination);
      src.start(0);
    }
    function updateRainAsmr() {
      const isRainy = (weatherMode === 'rain' || weatherMode === 'storm');
      const want = isRainy && sfxOn && !document.hidden;
      if (!want) {
        if (rainGain && actx) {
          try { rainGain.gain.setTargetAtTime(0.0001, actx.currentTime, 0.25); } catch {}
        }
        return;
      }
      const c = ensureAudio();
      if (!c) return;
      if (!rainBuf) {
        const len = Math.floor(c.sampleRate * 3.0);
        rainBuf = c.createBuffer(1, len, c.sampleRate);
        const data = rainBuf.getChannelData(0);
        let b0 = 0, b1 = 0, b2 = 0;
        for (let i = 0; i < len; i++) {
          const w = Math.random() * 2 - 1;
          b0 = 0.997 * b0 + w * 0.029;
          b1 = 0.985 * b1 + w * 0.032;
          b2 = 0.950 * b2 + w * 0.048;
          data[i] = (b0 + b1 + b2 + w * 0.06) * 0.55;
        }
      }
      if (!rainSrc) {
        const src = c.createBufferSource();
        src.buffer = rainBuf;
        src.loop = true;
        const bp = c.createBiquadFilter();
        bp.type = 'bandpass'; bp.frequency.value = 1150; bp.Q.value = 0.45;
        const lp = c.createBiquadFilter();
        lp.type = 'lowpass'; lp.frequency.value = 2800;
        const g = c.createGain();
        g.gain.setValueAtTime(0.0001, c.currentTime);
        src.connect(bp); bp.connect(lp); lp.connect(g); g.connect(c.destination);
        src.start(0);
        rainSrc = src; rainGain = g;
      }
      const targetVol = weatherMode === 'storm' ? 0.115 : 0.075;
      try { rainGain.gain.setTargetAtTime(targetVol, c.currentTime, 0.45); } catch {}
    }
    document.addEventListener('visibilitychange', () => updateRainAsmr());
    todBtn?.addEventListener('click', () => {
      todMode = TOD_ORDER[(TOD_ORDER.indexOf(todMode) + 1) % TOD_ORDER.length];
      try { localStorage.setItem('jinwoo_oa_tod', todMode); } catch {}
      syncWeatherBtns();
      log(`🌤️ 사무실 시간대 변경: ${todBtn.textContent}`);
    });
    rainBtn?.addEventListener('click', () => {
      weatherMode = WEATHER_ORDER[(WEATHER_ORDER.indexOf(weatherMode) + 1) % WEATHER_ORDER.length];
      try { localStorage.setItem('jinwoo_oa_weather', weatherMode); } catch {}
      syncWeatherBtns();
      updateRainAsmr();
      if (weatherMode === 'storm') {
        lightningFlash = 0.65;
        nextLightningAt = performance.now() + 5500 + Math.random() * 4500;
        setTimeout(playThunderRumble, 260);
      }
      const wLog = { clear: '☀️ 맑은 사무실', rain: '🌧️ 창밖 비 + 빗소리 ASMR 켜짐', snow: '❄️ 창밖 함박눈 내리는 겨울 풍경', storm: '⛈️ 창밖 폭풍·번개 + 천둥소리 켜짐' };
      log(wLog[weatherMode] || '☀️ 맑음');
    });
    syncWeatherBtns();

    // 빗방울·별빛·종이꽃가루·깜짝 고양이 상태
    const rainDrops = Array.from({ length: 84 }, () => ({
      x: Math.random() * W, y: Math.random() * H * 0.72,
      len: 16 + Math.random() * 22, spd: 540 + Math.random() * 280, a: 0.22 + Math.random() * 0.35
    }));
    const glassDrops = Array.from({ length: 16 }, () => ({
      x: W * (0.06 + Math.random() * 0.88), y: Math.random() * H * 0.36,
      r: 2.2 + Math.random() * 2.8, spd: 14 + Math.random() * 22
    }));
    const nightStars = Array.from({ length: 42 }, () => ({
      x: W * (0.04 + Math.random() * 0.92), y: H * (0.02 + Math.random() * 0.28),
      r: 1.2 + Math.random() * 2.0, ph: Math.random() * Math.PI * 2
    }));
    const dustMotes = Array.from({ length: 24 }, () => ({
      x: Math.random() * W, y: Math.random() * H * 0.85,
      r: 1.5 + Math.random() * 2.5, vx: 8 + Math.random() * 14, vy: -6 - Math.random() * 10, ph: Math.random() * 6.28
    }));
    const confetti = [];
    let goldBonusUntil = 0;
    let visitorCat = null; // { x, y, vx, dir, until, pettedAt, bubble }

    function triggerSurpriseHappening(forcedKind = null) {
      if (briefingActive) return;
      const kinds = ['coffee', 'party', 'cat', 'gold'];
      const kind = forcedKind || kinds[Math.floor(Math.random() * kinds.length)];
      if (kind === 'coffee') {
        SFX.coffee();
        const cap = npcs.captain;
        if (cap) spawnBurst(cap.x, cap.y - 2, '☕ 전 직원 아이스커피 도착! +20 EXP', 20);
        const picks = ['claude', 'yuri', 'staffing', 'finder', 'sorter'].filter(id => npcs[id]).slice(0, 3);
        picks.forEach((id, i) => {
          const n = npcs[id];
          const msgs = ['☕ 아이스 아메리카노 감사합니다 캡틴!', '🧋 달콤한 커피 타임~ 힘나요!', '☕ 시원하다! 오늘도 파이팅!'];
          n.bubble = msgs[i % msgs.length]; n.bubbleType = 'ok';
          setTimeout(() => { if (n.bubble === msgs[i % msgs.length]) n.bubble = ''; }, 5200);
        });
        log('☕ [깜짝 해프닝] 전 직원 아이스커피 배달 도착! (+20 EXP)');
      } else if (kind === 'party') {
        SFX.fanfare();
        const colors = ['#facc15', '#fb7185', '#38bdf8', '#4ade80', '#c084fc', '#fb923c'];
        for (let i = 0; i < 68; i++) {
          confetti.push({
            x: Math.random() * W, y: -20 - Math.random() * 220,
            vx: (Math.random() - 0.5) * 95, vy: 85 + Math.random() * 110,
            rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 8,
            w: 7 + Math.random() * 7, h: 4 + Math.random() * 5,
            color: colors[i % colors.length], life: 0, max: 4.5 + Math.random() * 2.0
          });
        }
        const cap = npcs.captain;
        if (cap) spawnBurst(cap.x, cap.y - 2, '🎂 깜짝 간식 파티! +25 EXP', 25);
        ['claude', 'yuri', 'inspector', 'reader'].forEach(id => {
          const n = npcs[id]; if (!n) return;
          n.bubble = '🎉 깜짝 간식 파티! 캡틴 최고예요!'; n.bubbleType = 'meet';
          setTimeout(() => { if (n.bubble?.includes('간식 파티')) n.bubble = ''; }, 5000);
        });
        log('🎂 [깜짝 해프닝] 사무실 간식·축하 파티! 종이꽃가루 팡파르 (+25 EXP)');
      } else if (kind === 'cat') {
        SFX.greet();
        visitorCat = {
          x: 16, y: 69.5, vx: 3.4, dir: 1,
          until: performance.now() + 22000,
          pettedAt: 0, bubble: '야옹~ 🐾 (눌러서 쓰다듬기!)'
        };
        log('🐱 [깜짝 해프닝] 길고양이 치즈가 사무실에 놀러 왔어요! 클릭하면 쓰다듬을 수 있어요.');
      } else {
        SFX.praise();
        goldBonusUntil = performance.now() + 6500;
        const cap = npcs.captain;
        if (cap) spawnBurst(cap.x, cap.y - 2, '✨ 행운의 황금 보너스 타임! +30 EXP', 30);
        log('✨ [깜짝 해프닝] 사무실에 행운의 황금 빛이 가득합니다! (+30 EXP)');
      }
    }
    hapBtn?.addEventListener('click', () => triggerSurpriseHappening());
    // 3.5분마다 자연스럽게 깜짝 해프닝 발생
    setInterval(() => {
      if (document.hidden || briefingActive || activeTalkNpc || (westModalBack && !westModalBack.hidden)) return;
      if (Math.random() < 0.65) triggerSurpriseHappening();
    }, 210000);

    // 3개 관(서관·본관·신관) 픽셀 정밀 창문 유리 마스크 로드 (기둥·책상·단상·커피머신·모니터 100% 제외!)
    const winMasks = {};
    [['left', 'win-left.webp'], ['main', 'win-main.webp'], ['right', 'win-right.webp']].forEach(([k, f]) => {
      const im = new Image();
      im.src = `/static/office-anime/assets/masks/${f}?v=1`;
      im.onload = () => { winMasks[k] = im; };
    });
    const winFxCv = document.createElement('canvas');
    winFxCv.width = 1920; winFxCv.height = 1080;
    const winFxCtx = winFxCv.getContext('2d');
    const cityLights = Array.from({ length: 80 }, () => ({
      x: Math.random() * 1920, y: 112 + Math.random() * 260,
      w: 2.2 + Math.random() * 2.6, h: 2.0 + Math.random() * 2.8,
      ph: Math.random() * 6.28, warm: Math.random() < 0.72
    }));
    // 창밖 원거리 가느다란 빗줄기 2겹 + 눈송이 2겹 (모두 창밖 유리 마스크 뒤쪽에만!)
    const winRainFar = Array.from({ length: 240 }, () => ({
      x: Math.random() * 1920, y: Math.random() * 500,
      len: 8 + Math.random() * 9, spd: 340 + Math.random() * 160
    }));
    const winRainMid = Array.from({ length: 120 }, () => ({
      x: Math.random() * 1920, y: Math.random() * 500,
      len: 12 + Math.random() * 11, spd: 480 + Math.random() * 210
    }));
    const winSnowFar = Array.from({ length: 160 }, () => ({
      x: Math.random() * 1920, y: Math.random() * 500,
      r: 0.9 + Math.random() * 0.8, spd: 26 + Math.random() * 24, ph: Math.random() * 6.28
    }));
    const winSnowMid = Array.from({ length: 85 }, () => ({
      x: Math.random() * 1920, y: Math.random() * 500,
      r: 1.5 + Math.random() * 1.1, spd: 42 + Math.random() * 34, ph: Math.random() * 6.28
    }));
    let nextLightningAt = performance.now() + 7000;
    let lightningFlash = 0;

    // [레이어 1] 창밖 전용 천재지변·하늘(비·눈·폭풍·번개·별·달·도시 야경 불빛·노을 하늘): 픽셀 정밀 유리 마스크로 모든 3개 관(서관·본관·신관) 창밖 유리 안에만 정확히 그림!
    function drawWindowOutside(t, dt, viewX0, viewX1) {
      const tod = getActiveTod();
      if (tod === 'day' && weatherMode === 'clear') return;
      const cw = 1920, ch = 1080, wh = 510;
      const isRain = (weatherMode === 'rain' || weatherMode === 'storm');
      const isStorm = (weatherMode === 'storm');
      const isSnow = (weatherMode === 'snow');

      // 빗줄기·눈송이·번개 위치 업데이트 (프레임당 1회)
      if (isRain) {
        const spdK = isStorm ? 1.45 : 1.0;
        const slant = isStorm ? 0.34 : 0.22;
        if (isStorm) {
          const nowMs = performance.now();
          if (nowMs >= nextLightningAt) {
            lightningFlash = 0.68;
            nextLightningAt = nowMs + 5500 + Math.random() * 6500;
            setTimeout(playThunderRumble, 300);
          }
        }
        if (lightningFlash > 0.01) lightningFlash = Math.max(0, lightningFlash - dt * 2.6);
        for (const d of winRainFar) {
          d.y += d.spd * spdK * dt; d.x -= d.spd * spdK * slant * dt;
          if (d.y > wh || d.x < -16) { d.y = -12; d.x = Math.random() * (cw + 120); }
        }
        for (const d of winRainMid) {
          d.y += d.spd * spdK * dt; d.x -= d.spd * spdK * (slant + 0.03) * dt;
          if (d.y > wh || d.x < -20) { d.y = -14; d.x = Math.random() * (cw + 140); }
        }
      } else if (isSnow) {
        lightningFlash = 0;
        for (const sf of winSnowFar) {
          sf.y += sf.spd * dt; sf.x += Math.sin(t * 1.3 + sf.ph) * 14 * dt;
          if (sf.y > wh) { sf.y = -6; sf.x = Math.random() * cw; }
        }
        for (const sm of winSnowMid) {
          sm.y += sm.spd * dt; sm.x += Math.sin(t * 1.7 + sm.ph) * 22 * dt - 8 * dt;
          if (sm.y > wh || sm.x < -10) { sm.y = -8; sm.x = Math.random() * (cw + 30); }
        }
      } else {
        lightningFlash = 0;
      }

      const wings = [
        ['left',  -W, 0],
        ['main',   0, W],
        ['right',  W, W * 2],
      ];
      for (const [key, wx0, wx1] of wings) {
        if (wx1 <= viewX0 || wx0 >= viewX1) continue;
        const maskImg = winMasks[key];
        if (!maskImg) continue;
        const fx = winFxCtx;
        fx.save();
        fx.globalCompositeOperation = 'source-over';
        fx.clearRect(0, 0, cw, ch);

        if (tod === 'morning') {
          const g = fx.createLinearGradient(0, 0, 0, wh);
          g.addColorStop(0, 'rgba(254, 240, 178, 0.36)');
          g.addColorStop(0.6, 'rgba(253, 224, 150, 0.22)');
          g.addColorStop(1, 'rgba(255, 251, 235, 0.08)');
          fx.fillStyle = g; fx.fillRect(0, 0, cw, wh);
          const sg = fx.createRadialGradient(cw * 0.78, 72, 8, cw * 0.78, 72, 175);
          sg.addColorStop(0, 'rgba(255, 251, 220, 0.80)');
          sg.addColorStop(0.45, 'rgba(253, 224, 71, 0.30)');
          sg.addColorStop(1, 'rgba(253, 224, 71, 0)');
          fx.fillStyle = sg; fx.beginPath(); fx.arc(cw * 0.78, 72, 175, 0, Math.PI * 2); fx.fill();
        } else if (tod === 'sunset') {
          const g = fx.createLinearGradient(0, 0, 0, wh);
          g.addColorStop(0, 'rgba(124, 45, 114, 0.50)');
          g.addColorStop(0.42, 'rgba(244, 63, 94, 0.46)');
          g.addColorStop(0.78, 'rgba(251, 146, 60, 0.46)');
          g.addColorStop(1, 'rgba(253, 224, 71, 0.28)');
          fx.fillStyle = g; fx.fillRect(0, 0, cw, wh);
          const sg = fx.createRadialGradient(cw * 0.26, 128, 10, cw * 0.26, 128, 170);
          sg.addColorStop(0, 'rgba(255, 244, 196, 0.85)');
          sg.addColorStop(0.42, 'rgba(251, 146, 60, 0.46)');
          sg.addColorStop(1, 'rgba(244, 63, 94, 0)');
          fx.fillStyle = sg; fx.beginPath(); fx.arc(cw * 0.26, 128, 170, 0, Math.PI * 2); fx.fill();
        } else if (tod === 'night') {
          const g = fx.createLinearGradient(0, 0, 0, wh);
          g.addColorStop(0, 'rgba(4, 10, 32, 0.84)');
          g.addColorStop(0.55, 'rgba(12, 22, 56, 0.74)');
          g.addColorStop(1, 'rgba(20, 30, 68, 0.64)');
          fx.fillStyle = g; fx.fillRect(0, 0, cw, wh);
          for (const s of nightStars) {
            const a = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.9 + s.ph));
            fx.fillStyle = `rgba(254, 249, 195, ${a.toFixed(2)})`;
            fx.beginPath(); fx.arc((s.x / W) * cw, (s.y / H) * 315, s.r * 1.15, 0, Math.PI * 2); fx.fill();
          }
          fx.fillStyle = 'rgba(254, 249, 195, 0.92)';
          fx.beginPath(); fx.arc(cw * 0.77, 62, 22, 0, Math.PI * 2); fx.fill();
          fx.fillStyle = 'rgba(8, 16, 44, 0.92)';
          fx.beginPath(); fx.arc(cw * 0.77 + 8, 59, 19, 0, Math.PI * 2); fx.fill();
          for (const cl of cityLights) {
            const a = 0.45 + 0.50 * Math.abs(Math.sin(t * 0.9 + cl.ph));
            fx.fillStyle = cl.warm ? `rgba(253, 224, 71, ${a.toFixed(2)})` : `rgba(125, 211, 252, ${(a * 0.8).toFixed(2)})`;
            fx.fillRect(cl.x, cl.y, cl.w, cl.h);
          }
        }

        if (isRain) {
          // 1) 창밖 비구름·안개 톤 (폭풍 시 더 짙은 먹구름)
          const rg = fx.createLinearGradient(0, 0, 0, wh);
          rg.addColorStop(0, isStorm ? 'rgba(10, 20, 42, 0.62)' : 'rgba(18, 34, 58, 0.42)');
          rg.addColorStop(0.7, isStorm ? 'rgba(20, 34, 58, 0.44)' : 'rgba(30, 48, 74, 0.30)');
          rg.addColorStop(1, isStorm ? 'rgba(100, 125, 160, 0.30)' : 'rgba(148, 178, 210, 0.22)');
          fx.fillStyle = rg;
          fx.fillRect(0, 0, cw, wh);
          if (lightningFlash > 0.01) {
            fx.fillStyle = `rgba(224, 242, 254, ${lightningFlash.toFixed(2)})`;
            fx.fillRect(0, 0, cw, wh);
            // 폭풍 번개 가지 (멀리 창밖 하늘에서만 살짝 번쩍!)
            if (isStorm && lightningFlash > 0.32) {
              fx.strokeStyle = `rgba(240, 249, 255, ${(lightningFlash * 1.2).toFixed(2)})`;
              fx.lineWidth = 2.0;
              const bx = cw * 0.66;
              fx.beginPath();
              fx.moveTo(bx, 0); fx.lineTo(bx - 18, 85); fx.lineTo(bx + 12, 145); fx.lineTo(bx - 10, 240);
              fx.stroke();
            }
          }
          const slant = isStorm ? 0.34 : 0.22;
          // 2) 멀리 도시 건물 사이로 내리는 아주 가는 원거리 빗줄기
          fx.strokeStyle = isStorm ? 'rgba(210, 232, 250, 0.32)' : 'rgba(210, 232, 250, 0.24)';
          fx.lineWidth = 0.65;
          fx.beginPath();
          for (const d of winRainFar) {
            fx.moveTo(d.x, d.y);
            fx.lineTo(d.x - d.len * slant, d.y + d.len);
          }
          fx.stroke();
          // 3) 중거리 가느다란 빗줄기
          fx.strokeStyle = isStorm ? 'rgba(226, 242, 255, 0.48)' : 'rgba(226, 242, 255, 0.36)';
          fx.lineWidth = isStorm ? 1.0 : 0.9;
          fx.beginPath();
          for (const d of winRainMid) {
            fx.moveTo(d.x, d.y);
            fx.lineTo(d.x - d.len * (slant + 0.03), d.y + d.len);
          }
          fx.stroke();
          // 4) 유리창 표면 반사광 베일
          const gl = fx.createLinearGradient(0, 0, cw * 0.6, wh);
          gl.addColorStop(0, 'rgba(255, 255, 255, 0.08)');
          gl.addColorStop(0.45, 'rgba(255, 255, 255, 0.02)');
          gl.addColorStop(0.52, 'rgba(255, 255, 255, 0.09)');
          gl.addColorStop(1, 'rgba(255, 255, 255, 0.01)');
          fx.fillStyle = gl;
          fx.fillRect(0, 0, cw, wh);
        } else if (isSnow) {
          // 창밖 겨울 눈하늘 톤 + 2겹 살랑이는 원거리 눈송이 + 유리 반사광
          const sg = fx.createLinearGradient(0, 0, 0, wh);
          sg.addColorStop(0, 'rgba(186, 214, 242, 0.26)');
          sg.addColorStop(0.7, 'rgba(214, 232, 248, 0.18)');
          sg.addColorStop(1, 'rgba(241, 245, 249, 0.12)');
          fx.fillStyle = sg;
          fx.fillRect(0, 0, cw, wh);
          fx.fillStyle = 'rgba(248, 250, 252, 0.45)';
          fx.beginPath();
          for (const sf of winSnowFar) {
            fx.moveTo(sf.x + sf.r, sf.y);
            fx.arc(sf.x, sf.y, sf.r, 0, Math.PI * 2);
          }
          fx.fill();
          fx.fillStyle = 'rgba(255, 255, 255, 0.68)';
          fx.beginPath();
          for (const sm of winSnowMid) {
            fx.moveTo(sm.x + sm.r, sm.y);
            fx.arc(sm.x, sm.y, sm.r, 0, Math.PI * 2);
          }
          fx.fill();
          const gl = fx.createLinearGradient(0, 0, cw * 0.6, wh);
          gl.addColorStop(0, 'rgba(255, 255, 255, 0.08)');
          gl.addColorStop(0.5, 'rgba(255, 255, 255, 0.02)');
          gl.addColorStop(1, 'rgba(255, 255, 255, 0.07)');
          fx.fillStyle = gl;
          fx.fillRect(0, 0, cw, wh);
        }

        // 핵심: 픽셀 정밀 창문 유리 마스크로 정확히 창밖 유리 영역만 남김!
        fx.globalCompositeOperation = 'destination-in';
        fx.drawImage(maskImg, 0, 0, cw, ch);
        fx.restore();

        ctx.drawImage(winFxCv, 0, 0, cw, ch, wx0, 0, W, H);
      }
    }

    // [레이어 2] 실내 밝기·분위기(창밖 날씨/시간에 맞춘 실내 채광만! 비·별은 실내에 절대 안 그림) + 실내 해프닝
    function drawWorldAtmosphere(t, dt) {
      const tod = getActiveTod();
      if (tod === 'morning') {
        ctx.save();
        const g = ctx.createLinearGradient(0, 0, W * 0.65, H * 0.8);
        g.addColorStop(0, 'rgba(255, 244, 200, 0.14)');
        g.addColorStop(0.6, 'rgba(255, 232, 170, 0.05)');
        g.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(-W, 0, W * 3, H);
        ctx.restore();
      } else if (tod === 'sunset') {
        ctx.save();
        const g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, 'rgba(251, 146, 60, 0.16)');
        g.addColorStop(0.55, 'rgba(244, 63, 94, 0.11)');
        g.addColorStop(1, 'rgba(88, 28, 135, 0.12)');
        ctx.fillStyle = g;
        ctx.fillRect(-W, 0, W * 3, H);
        for (const m of dustMotes) {
          m.x = (m.x + m.vx * dt + W) % W;
          m.y = (m.y + m.vy * dt + H) % H;
          const a = 0.20 + 0.30 * Math.sin(t * 2.2 + m.ph);
          ctx.fillStyle = `rgba(254, 240, 138, ${a.toFixed(2)})`;
          ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      } else if (tod === 'night') {
        ctx.save();
        // 야경에 맞춘 아늑한 실내 어두움
        ctx.fillStyle = 'rgba(10, 18, 44, 0.32)';
        ctx.fillRect(-W, 0, W * 3, H);
        // 실내 책상 스탠드 따뜻한 황금빛 조명 글로우
        ctx.globalCompositeOperation = 'lighter';
        const lamps = [[W * 0.50, H * 0.34, 220], [W * 0.59, H * 0.63, 175], [W * 0.24, H * 0.68, 150]];
        for (const [lx, ly, lr] of lamps) {
          const lg = ctx.createRadialGradient(lx, ly, 8, lx, ly, lr);
          lg.addColorStop(0, 'rgba(253, 224, 71, 0.24)');
          lg.addColorStop(0.55, 'rgba(251, 146, 60, 0.08)');
          lg.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = lg;
          ctx.beginPath(); ctx.arc(lx, ly, lr, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }

      // 창밖 날씨에 맞춘 실내 채광 밝기 조절 (비·눈·폭풍 모두 실외에만 내리고 실내는 채광만 연동!)
      if (weatherMode === 'rain') {
        ctx.save();
        ctx.fillStyle = 'rgba(15, 28, 48, 0.11)';
        ctx.fillRect(-W, 0, W * 3, H);
        ctx.restore();
      } else if (weatherMode === 'storm') {
        ctx.save();
        ctx.fillStyle = 'rgba(10, 20, 42, 0.20)';
        ctx.fillRect(-W, 0, W * 3, H);
        if (lightningFlash > 0.12) {
          ctx.fillStyle = `rgba(224, 242, 254, ${(lightningFlash * 0.16).toFixed(2)})`;
          ctx.fillRect(-W, 0, W * 3, H);
        }
        ctx.restore();
      } else if (weatherMode === 'snow') {
        ctx.save();
        ctx.fillStyle = 'rgba(219, 234, 254, 0.08)';
        ctx.fillRect(-W, 0, W * 3, H);
        ctx.restore();
      }

      // 3) 황금 보너스 타임 반짝이
      if (performance.now() < goldBonusUntil) {
        ctx.save();
        for (const m of dustMotes) {
          m.y = (m.y - 42 * dt + H) % H;
          const a = 0.45 + 0.55 * Math.abs(Math.sin(t * 5 + m.ph));
          ctx.fillStyle = `rgba(253, 224, 71, ${a.toFixed(2)})`;
          ctx.beginPath(); ctx.arc(m.x, m.y, m.r * 1.6, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }

      // 4) 종이꽃가루 (컨페티)
      if (confetti.length) {
        ctx.save();
        for (let i = confetti.length - 1; i >= 0; i--) {
          const cf = confetti[i];
          cf.life += dt;
          if (cf.life >= cf.max || cf.y > H + 30) { confetti.splice(i, 1); continue; }
          cf.x += (cf.vx + Math.sin(t * 4 + i) * 28) * dt;
          cf.y += cf.vy * dt;
          cf.rot += cf.vr * dt;
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - cf.life / cf.max);
          ctx.translate(cf.x, cf.y);
          ctx.rotate(cf.rot);
          ctx.fillStyle = cf.color;
          ctx.fillRect(-cf.w / 2, -cf.h / 2, cf.w, cf.h);
          ctx.restore();
        }
        ctx.restore();
      }

      // 5) 깜짝 길고양이 '치즈' 렌더링
      if (visitorCat) {
        if (performance.now() > visitorCat.until) {
          visitorCat = null;
        } else {
          visitorCat.x += visitorCat.vx * visitorCat.dir * dt;
          if (visitorCat.x > 82) visitorCat.dir = -1;
          if (visitorCat.x < 16) visitorCat.dir = 1;
          const cx = (visitorCat.x / 100) * W;
          const cy = (visitorCat.y / 100) * H;
          const bob = Math.abs(Math.sin(t * 8)) * 3.5;
          ctx.save();
          // 바닥 그림자
          ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
          ctx.beginPath(); ctx.ellipse(cx, cy + 4, 24, 7, 0, 0, Math.PI * 2); ctx.fill();
          ctx.translate(cx, cy - bob);
          ctx.scale(visitorCat.dir, 1);
          // 꼬리
          ctx.strokeStyle = '#ea580c'; ctx.lineWidth = 5; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(-18, -14); ctx.quadraticCurveTo(-30, -28 + Math.sin(t * 7) * 6, -24, -38); ctx.stroke();
          // 몸통 (치즈 태비)
          ctx.fillStyle = '#fb923c'; ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.ellipse(0, -14, 21, 13, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          // 다리 4개
          ctx.fillStyle = '#fed7aa';
          const legOff = Math.sin(t * 9) * 3;
          ctx.fillRect(-13 + legOff, -4, 6, 8); ctx.fillRect(8 - legOff, -4, 6, 8);
          // 머리 + 귀
          ctx.fillStyle = '#fb923c';
          ctx.beginPath(); ctx.arc(17, -25, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(9, -34); ctx.lineTo(12, -45); ctx.lineTo(18, -36); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(18, -36); ctx.lineTo(25, -45); ctx.lineTo(26, -33); ctx.closePath(); ctx.fill(); ctx.stroke();
          // 얼굴 (눈·코·수염)
          ctx.fillStyle = '#1e293b';
          ctx.beginPath(); ctx.arc(21, -26, 2.2, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#f43f5e';
          ctx.beginPath(); ctx.arc(27, -22, 1.8, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
          // 말풍선
          if (visitorCat.bubble) {
            ctx.save();
            ctx.font = '800 13px "Malgun Gothic", sans-serif';
            const tw = ctx.measureText(visitorCat.bubble).width + 18;
            ctx.fillStyle = 'rgba(255, 251, 235, 0.96)';
            ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.roundRect(cx - tw / 2, cy - 76, tw, 26, 10); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#78350f'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(visitorCat.bubble, cx, cy - 63);
            ctx.restore();
          }
        }
      }
    }

    // 황금 파티클 + 플로팅 +EXP 연출
    const bursts = []; // { x, y, vx, vy, life, max, color, size }
    const floats = []; // { x, y, text, life, max }
    let bonusExp = parseInt(localStorage.getItem('jinwoo_oa_exp') || '0', 10) || 0;
    let expPushTimer = null;
    function pushRpgExp() {
      clearTimeout(expPushTimer);
      expPushTimer = setTimeout(() => {
        fetch('/api/rpg-exp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Dashboard': '1' },
          body: JSON.stringify({ exp: bonusExp }),
        }).then(r => r.ok ? r.json() : null).then(d => {
          if (d && Number.isFinite(d.exp) && d.exp > bonusExp) {
            bonusExp = d.exp;
            try { localStorage.setItem('jinwoo_oa_exp', String(bonusExp)); } catch {}
            updateRpgHud();
          }
        }).catch(() => {});
      }, 600);
    }
    function pullRpgExp() {
      fetch('/api/rpg-exp').then(r => r.ok ? r.json() : null).then(d => {
        if (!d || !Number.isFinite(d.exp)) return;
        if (d.exp > bonusExp) {
          bonusExp = d.exp;
          try { localStorage.setItem('jinwoo_oa_exp', String(bonusExp)); } catch {}
          updateRpgHud();
        } else if (bonusExp > d.exp) {
          pushRpgExp();
        }
      }).catch(() => {});
    }
    pullRpgExp();
    setInterval(pullRpgExp, 25000);
    let totalStoresCount = 0;
    let activeQuests = {}; // { [oaId]: { type:'exc'|'ask', title, actionLabel, orderId?, shopName? } }

    function updateRpgHud() {
      if (!rpgStatEl) return;
      const exp = totalStoresCount * 100 + bonusExp;
      const lv = Math.max(1, Math.floor(exp / 1000) + 1);
      const qCount = Object.keys(activeQuests).length;
      const shopPart = totalStoresCount > 0 ? ` · 🏪 ${totalStoresCount}호점` : '';
      rpgStatEl.innerHTML = `👑 <b>Lv.${lv}</b> 캡틴${shopPart} · 퀘스트 <span class="oa-rpg-qcnt${qCount ? '' : ' zero'}">${qCount}</span>`;
    }

    function spawnBurst(xp, yp, label = '+100 EXP', expGain = 100) {
      if (expGain > 0) {
        bonusExp += expGain;
        try { localStorage.setItem('jinwoo_oa_exp', String(bonusExp)); } catch {}
        updateRpgHud();
        pushRpgExp();
      }
      const cx = (xp / 100) * W, cy = ((yp - 8) / 100) * H;
      const colors = ['#fde047', '#f59e0b', '#fef08a', '#4ade80', '#38bdf8'];
      for (let i = 0; i < 26; i++) {
        const ang = (Math.PI * 2 * i) / 26 + (Math.random() - 0.5) * 0.3;
        const spd = 110 + Math.random() * 210;
        bursts.push({
          x: cx, y: cy, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 70,
          life: 0, max: 0.85 + Math.random() * 0.45,
          color: colors[i % colors.length], size: 5 + Math.random() * 6
        });
      }
      if (label) floats.push({ x: cx, y: cy - 20, text: label, life: 0, max: 1.45 });
    }

    hud.innerHTML =
      SIGNS.map(s => `<span class="oa-sign" style="left:${s.x}%;top:${s.y}%;background:${s.bg}">${s.text}</span>`).join('') +
      Object.entries(CHARS).map(([id, c]) =>
        id === 'captain'
          ? `<div class="oa-tag oa-tag-cap" data-tag="${id}"><span class="oa-crown">👑</span><b>${c.name}</b><small>${c.role}</small></div>
             <div class="oa-quest" data-q="${id}" hidden>!</div>
             <div class="oa-bub" data-bub="${id}" hidden></div>`
          : c.guest
            ? `<div class="oa-tag oa-tag-vip" data-tag="${id}" hidden><span class="oa-vip-ic">🤝</span><b>${c.name}</b><small>${c.role}</small></div>
               <div class="oa-quest" data-q="${id}" hidden>!</div>
               <div class="oa-bub" data-bub="${id}" hidden></div>`
            : `<div class="oa-tag" data-tag="${id}"><b>${c.name}</b><small>${c.role}</small></div>
               <div class="oa-quest" data-q="${id}" hidden>!</div>
               <div class="oa-bub" data-bub="${id}" hidden></div>`
      ).join('') +
      `<button type="button" class="oa-cap-status" data-cap-status hidden title="캡틴 실시간 업무·결재 상태 (클릭 시 바로 이동)"></button>
       <div class="oa-near-box" data-cap-near hidden></div>
       <div class="oa-cap-hp" data-cap-hp title="클로드 잔여량 · 위: 5시간(녹색) / 아래: 주간(파랑)">
         <div class="oa-hp-track"><div class="oa-hp-fill h5" data-hp-5h style="width:100%"></div></div>
         <div class="oa-hp-track"><div class="oa-hp-fill wk" data-hp-wk style="width:100%"></div></div>
       </div>
       <div class="oa-cap-ring" data-cap-ring>
         <button type="button" class="oa-cr-item i0" data-cr="newshop">🏪 새 가게 제작</button>
         <button type="button" class="oa-cr-item i1" data-cr="praise">👍 직원 칭찬</button>
         <button type="button" class="oa-cr-item i2" data-cr="stamp">🖋️ 결재 도장</button>
         <button type="button" class="oa-cr-item i3" data-cr="sit">🪑 대표석 복귀</button>
       </div>
       <div class="oa-stamp-fx" data-stamp-fx hidden><span>✅ 결재 완료</span></div>
       <div class="oa-flash-fx" data-flash-fx hidden></div>
       <div class="oa-hit" data-cap-hit hidden><b data-hit-n>1</b><span>HIT!</span></div>`;
    const stampFxEl = hud.querySelector('[data-stamp-fx]');
    const flashFxEl = hud.querySelector('[data-flash-fx]');
    function triggerCameraFlash() {
      SFX.shutter();
      if (!flashFxEl) return;
      flashFxEl.hidden = false;
      flashFxEl.classList.remove('pop');
      void flashFxEl.offsetWidth;
      flashFxEl.classList.add('pop');
      setTimeout(() => { flashFxEl.hidden = true; flashFxEl.classList.remove('pop'); }, 450);
    }
    const capStatusEl = hud.querySelector('[data-cap-status]');
    const capNearEl = hud.querySelector('[data-cap-near]');
    let nearActions = [];
    let nearSig = '';
    // 근처 선택창(F 상자)은 이제 자동으로 안 뜸(2026-12-01 캡틴 요청: 캐릭터를 가려서). 캡틴을 누르거나, 가까이 있는 그 장소를 누르면 뜬다.
    // 캡틴을 계속 누르면 선택창 → 캡틴 메뉴(인사·칭찬…) → 닫힘 순서로 돈다. 걷기 시작하거나 다른 곳을 누르면 닫힘.
    let nearOpen = false;
    function onCaptainTap() {
      if (nearOpen) { nearOpen = false; setCapRing(true); return; }
      if (!capRingOpen && findNearbyCapActions().length) { nearOpen = true; SFX.tap(); return; }
      setCapRing(!capRingOpen);
    }
    // 장소(디스플레이·의자·샌드백)를 눌렀을 때 캡틴이 이미 그 앞이면 바로 실행하지 않고 선택창을 띄움. 띄웠으면 true
    function openNearFor(match) {
      const list = findNearbyCapActions();
      if (!list.some(a => match(a.id))) return false;
      nearOpen = true; SFX.tap();
      return true;
    }
    const NEAR_ASK = {
      conf_mid:        '대회의실 의자에 앉기',
      vip_sofa:        'VIP 소파에 앉기',
      lounge_top_sofa: '휴게실 소파에 앉기',
      lounge_r_sofa:   '창가 소파에 앉기',
      lounge_fridge:   '냉장고 캔 음료 마시기',
      lounge_snack:    '스낵바 커피·간식 챙기기',
    };
    function findNearbyCapActions() {
      const cap = npcs.captain;
      if (!cap || briefingActive || !modalBack.hidden || capRingOpen) return [];
      if (cap.mode === 'emote' || (cap.kickUntil && performance.now() / 1000 < cap.kickUntil)) return [];
      // 소파·의자에 앉아 있는 동안엔 실행 안내(F 상자)를 하나도 띄우지 않음 — 화면을 가림(2026-11-30 캡틴 요청)
      if (cap.customSeat) return [];
      const cands = [];
      for (const sp of CAP_SPOTS) {
        if (cap.customSeat && cap.customSeat.id === sp.id) continue;
        const dStand = Math.hypot(cap.x - sp.stand[0], cap.y - sp.stand[1]);
        const dSpot  = Math.hypot(cap.x - sp.x, cap.y - sp.y);
        const d = Math.min(dStand, dSpot);
        const maxR = (sp.kind === 'drink') ? 13.5 : 14.0;
        if (d <= maxR) cands.push({ id: sp.id, d, label: NEAR_ASK[sp.id] || `${sp.name} 이용`, run: () => goCaptainSpot(sp) });
      }
      // 복싱 짐 샌드백 근접 시 3가지 타격 선택지 제공!
      const dBag = Math.hypot(cap.x - BAG.cx, cap.y - BAG.cy);
      if (dBag <= 14.0) {
        cands.push({ id: 'bag_baek',   d: dBag,        label: '샌드백 백두산 10콤보', run: () => playCaptainAction('baek') });
        cands.push({ id: 'bag_combo',  d: dBag + 0.01, label: '샌드백 화랑 10콤보',   run: () => playCaptainAction('combo') });
        cands.push({ id: 'bag_combo3', d: dBag + 0.015, label: '샌드백 필살 10콤보',  run: () => playCaptainAction('combo3') });
        cands.push({ id: 'bag_punch', d: dBag + 0.02, label: '샌드백 주먹 연타',     run: () => playCaptainAction('punch') });
      }
      // 왼쪽 서관 5대 디스플레이 근접 시 F 바로가기 제공!
      if (cap.x < 0) {
        for (const wd of WEST_DISPLAYS) {
          const d = Math.hypot(cap.x - wd.stand[0], cap.y - wd.stand[1]);
          if (d <= 14.5) cands.push({ id: wd.id, d, label: wd.label, run: wd.run });
        }
      }
      // 본관 캡틴 대표석 근접 시 (서 있을 때만)
      if (cap.mode !== 'idle') {
        const dDesk = Math.hypot(cap.x - CHARS.captain.home[0], cap.y - CHARS.captain.home[1]);
        if (dDesk <= 10.0) cands.push({ id: 'cap_desk', d: dDesk, label: '대표석에 앉기', run: () => sitCaptainBack() });
      }
      cands.sort((a, b) => a.d - b.d);
      return cands.slice(0, 3);
    }
    function runNearAction(idx = 0) {
      const item = nearActions[idx];
      if (!item) return;
      SFX.tap();
      const fn = item.run;
      nearActions = [];
      nearSig = '';
      nearOpen = false;
      if (capNearEl) capNearEl.hidden = true;
      fn();
    }
    capNearEl?.addEventListener('click', e => {
      e.stopPropagation();
      const btn = e.target.closest('[data-near-i]');
      if (!btn) return;
      runNearAction(Number(btn.dataset.nearI) || 0);
    });
    const capHpEl = hud.querySelector('[data-cap-hp]');
    // 콤보 HIT 카운터(2026-11-30 캡틴 요청): 화랑·백두산·필살 연계 콤보 중 캡틴 머리 위에 실제 재생된 단 수를 크게 표시
    const capHitEl = hud.querySelector('[data-cap-hit]');
    const capHitNum = hud.querySelector('[data-hit-n]');
    let capHitShown = 0;
    const capHp5h = hud.querySelector('[data-hp-5h]');
    const capHpWk = hud.querySelector('[data-hp-wk]');
    const capRingEl = hud.querySelector('[data-cap-ring]');
    let latestOrders = [], pendingApprovals = [];
      // 방문 현황 담당(선별팀 팀장) 30분 보고 (2026-11-24, 캡틴 다-1) — 서버 dashboard/visits.py 의 report
      let latestVisits = null;
      let latestVisitSeries = [];
      let latestQuota = { u5: 0, uw: 0 };
      // 서관 3분할 관제 전광판 좌측 패널용 '200곳 돌파 모션그래픽' 라이브 비디오 (자동 무음 반복)
      const westPromoVideo = document.createElement('video');
      westPromoVideo.src = '/static/office-anime/assets/west-promo-200.mp4?v=1';
      westPromoVideo.muted = true;
      westPromoVideo.loop = true;
      westPromoVideo.playsInline = true;
      westPromoVideo.preload = 'metadata';
      // 선별팀 컨베이어 벨트 반복 영상(무음, 9초 이음매 루프) — 본관 배경 위에 덮어씌움
      const conveyorVideo = document.createElement('video');
      conveyorVideo.src = '/static/office-anime/assets/conveyor-loop.mp4?v=1';
      conveyorVideo.muted = true;
      conveyorVideo.loop = true;
      conveyorVideo.playsInline = true;
      conveyorVideo.preload = 'auto';
      let westPromoStarted = false;
      const ensureWestPromoPlay = () => {
        if (westPromoStarted) return;
        westPromoStarted = true;
        westPromoVideo.play().catch(() => { westPromoStarted = false; });
      };
      // 30분 방문 추이 그래프 데이터 1회 초기 로드 (서관 중앙 관제판 + 방문 팝업 그래프 공유)
      fetch('/api/visits/today', { cache: 'no-store' }).then(r => r.json()).then(d => {
        if (d?.report) latestVisits = d.report;
        if (Array.isArray(d?.series)) latestVisitSeries = d.series;
      }).catch(() => {});
      const westModalBack = root.querySelector('[data-west-modal-back]');
      const westModal = root.querySelector('[data-west-modal]');
      const closeWestModal = () => {
        if (!westModalBack || westModalBack.hidden) return;
        if (modalHist) {
          modalHist = false;
          modalHistBack = true;
          try { history.back(); } catch { modalHistBack = false; }
        }
        SFX.close();
        unmountSales();
        westModalBack.hidden = true;
      };
      westModalBack?.addEventListener('click', e => { if (e.target === westModalBack) closeWestModal(); });
      const wEsc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
      function getYuriPresetMeta(pr) {
        const lb = pr?.label || '';
        if (lb.includes('[영상15]')) {
          return {
            cat: 'dance',
            namePh: '입력 없이 위 [다시 복사]만 눌러도 됩니다 (고정 프롬프트)',
            descPh: '정면 댄스 → 뒤돌아 엉덩이 댄스 — 정면·뒷면 기준 이미지만 첨부',
            chips: [],
          };
        }
        if (lb.includes('[영상14]') || lb.includes('[영상16]')) {
          return {
            cat: 'duo',
            namePh: '입력 없이 위 [다시 복사]만 눌러도 됩니다 (고정 프롬프트)',
            descPh: '두 캐릭터 함께 동작 — 기준 이미지(왼쪽·오른쪽 마주 보기)만 첨부',
            chips: [],
          };
        }
        if (lb.includes('[영상13]')) {
          return {
            cat: 'prop',
            namePh: '입력 없이 위 [다시 복사]만 눌러도 됩니다 (고정 프롬프트)',
            descPh: '소품·배경 루프는 바꿀 항목 없음 — 기준 이미지만 첨부',
            chips: [],
          };
        }
        if (lb.includes('[영상12]') || lb.includes('[사진10]')) {
          return {
            cat: 'sparring',
            namePh: '스파링 상대명 (예: 복싱 코치, 라이벌 파이터, 최종 챔피언)',
            descPh: '외형·동작 설명 (예: 검은 래쉬가드 복싱 코치, 잽·스트레이트 반격)',
            chips: [
              ['🥊 대기·가드 모션', '좌측을 바라보며 가드를 올리고 리듬을 타는 복싱 대기 모션'],
              ['👊 공격·펀치 모션', '좌측을 향해 빠른 원투 잽과 강력한 스트레이트 펀치 공격'],
              ['💥 피격·넉백 모션', '공격을 맞고 뒤로 움찔 밀려났다 가드를 다시 세우는 피격 모션'],
              ['😵 KO 쓰러짐 모션', '강타를 맞고 충격을 받아 바닥에 쓰러지는 KO 다운 모션'],
            ]
          };
        }
        if (lb.includes('[영상11]')) {
          return {
            cat: 'dance',
            namePh: '직원·캐릭터명 (예: 인력공급팀 팀장, 유리, 수아)',
            descPh: '댄스 분위기·동작 (예: 밝은 K-POP 아이돌 댄스, 손하트·골반 리듬)',
            chips: [
              ['💃 K-POP 아이돌', '밝게 웃으며 팔 교차·리듬 스텝을 추는 K-POP 아이돌 댄스'],
              ['💖 귀엽게 손하트', '양손 하트와 윙크를 섞어 통통 튀는 귀여운 댄스'],
              ['🕺 힙합 그루브', '경쾌한 리듬에 맞춰 어깨 바운스와 웨이브를 타는 그루브 댄스'],
              ['✨ 우아한 리듬', '부드러운 손동작과 회전으로 우아하게 추는 오피스 리듬 댄스'],
            ]
          };
        }
        if (lb.includes('[사진8]') || lb.includes('[영상7]') || lb.includes('[영상8]')) {
          return {
            cat: 'skill',
            namePh: '캐릭터명 (예: 조운, 관우, 캡틴)',
            descPh: '스킬·동작 설명 (예: 백룡회오리, 하얀 용이 회오리처럼 솟구침)',
            chips: [
              ['🌪️ 백룡 회오리', '백룡 회오리 회전 토네이도'],
              ['🔥 화염 참격', '화염 폭발 참격 베기'],
              ['⚡ 번개 찌르기', '번개 뇌격 고속 찌르기'],
              ['❄️ 빙결 내려찍기', '얼음 빙결 점프 내려찍기'],
              ['✨ 황금 빔', '황금 빛 에너지 빔 발사'],
              ['🥋 격투 콤보', '태권도 발차기 주먹 격투 콤보'],
            ]
          };
        }
        if (lb.includes('[사진1]') || lb.includes('[사진2]') || lb.includes('[사진3]')) {
          return {
            cat: 'sheet',
            namePh: '직원·캐릭터명 (예: 수아, 비서실장)',
            descPh: '원하는 앉기·표정 분위기 (예: 밝게 웃으며 메모, 커피 들고 휴식)',
            chips: [
              ['💻 집중 타이핑', '집중해서 키보드 타이핑하고 메모하는 동작'],
              ['📱 통화·미소', '밝게 미소 지으며 스마트폰 통화하는 동작'],
              ['☕ 커피·휴식', '소파에서 커피와 크루아상을 즐기며 휴식'],
              ['📋 보고·체크', '클립보드 자료를 점검하고 엄지척 응원'],
            ]
          };
        }
        if (lb.includes('[사진4]') || lb.includes('[사진9]')) {
          return {
            cat: 'char',
            namePh: '캐릭터명 (예: 조운, 유리, 새 비서)',
            descPh: '복장·헤어 특징 (예: 은빛 용갑옷과 흰 망토, 아이보리 스포츠 레깅스)',
            chips: [
              ['👔 네이비 정장', '네이비 정장과 버건디 넥타이 CEO 스타일'],
              ['👗 베이지 오피스룩', '베이지 투피스 정장과 긴 웨이브 머리 비서'],
              ['⚔️ 삼국지 장수', '은빛 용갑옷과 흰 망토, 용 무늬 창을 든 SD 장수'],
              ['🧘 레깅스 운동복', '화이트 스포츠 크롭탑과 블랙 하이웨이스트 레깅스'],
            ]
          };
        }
        if (lb.includes('[사진5]') || lb.includes('[사진6]') || lb.includes('[사진7]')) {
          return {
            cat: 'env_ui',
            namePh: '공간·UI 이름 (예: 서관 관제실, 스킬 버튼)',
            descPh: '원하는 분위기·구성 (예: 딥네이비 황금 테두리 게임 팝업, 햇살 드는 쇼룸)',
            chips: [
              ['🏢 미래형 쇼룸', '햇살 가득한 미래형 오피스 쇼룸과 대형 전광판'],
              ['🥊 럭셔리 복싱짐', '샌드백과 덤벨 랙, 대형 거울이 있는 모던 복싱짐'],
              ['🗺️ 베트남·한국 지도', '황금빛 베트남과 시안빛 한국을 잇는 빛의 궤적 전술 지도'],
              ['🛡️ 황금 RPG 창', '딥네이비 유리와 황금 메탈 테두리의 RPG 게임 팝업창'],
              ['🔘 황금 상호작용 버튼', '왼쪽 황금 육각형과 시안 보석이 달린 RPG 가로 버튼'],
            ]
          };
        }
        if (lb.includes('[영상6]')) {
          return {
            cat: 'sns',
            namePh: '매장명 (예: 숯꾸이, 진미식당)',
            descPh: '대표 메뉴·연출 (예: 숯불 삼겹살 지글지글 굽는 클로즈업)',
            chips: [
              ['🥩 숯불 고기 구이', '지글지글 익어가는 숯불 삼겹살 육즙 클로즈업'],
              ['🍜 김 나는 쌀국수', '뜨거운 국물에서 김이 모락모락 나는 진한 쌀국수'],
              ['🍕 치즈 늘어나기', '갓 구운 화덕 피자 치즈가 길게 늘어나는 먹음직한 연출'],
              ['☕ 감성 카페 음료', '햇살 아래 얼음이 찰랑이는 아이스 라떼 감성 컷'],
            ]
          };
        }
        if (lb.includes('[영상9]') || lb.includes('[영상10]')) {
          return {
            cat: 'fitness',
            namePh: '캐릭터명 (예: 유리, 수아, 캡틴)',
            descPh: '운동·요가 동작 (예: 요가 매트 위 상체 스트레칭, 다리 찢기 필라테스)',
            chips: [
              ['🧘 상체·옆구리 요가', '요가 매트 위 합장 후 팔 들기 및 좌우 옆구리 스트레칭'],
              ['🤸 필라테스 다리 찢기', '양 다리를 넓게 찢고 좌우·앞으로 유연하게 숙이는 필라테스'],
              ['🏋️ 덤벨·바벨 운동', '복싱짐에서 덤벨과 바벨을 힘차게 들어 올리는 근력 운동'],
              ['🙆 전신 스트레칭', '가볍게 기지개를 켜며 어깨와 허리를 푸는 전신 스트레칭'],
            ]
          };
        }
        return {
          cat: 'motion',
          namePh: '캐릭터명 (예: 캡틴, 유리, 수아)',
          descPh: '대기·인사 동작 (예: 손목시계 확인 후 넥타이 정돈, 미소 지으며 손인사)',
          chips: [
            ['🚶 당당한 걷기', '제자리에서 자신감 있게 걷는 자연스러운 보행 루프'],
            ['🙇 45도 공손 인사', '상체를 45도 공손히 숙여 인사한 뒤 밝게 미소 지으며 복귀'],
            ['⌚ 시계·넥타이 정돈', '손목시계를 확인하고 정장 소매와 넥타이를 정돈하는 CEO 대기'],
            ['📱 스마트폰·머리 넘기기', '스마트폰 일정을 확인하고 긴 머리를 귀 뒤로 넘기며 미소'],
            ['✨ 상태창 손인사', '황금 러그 위 제자리에 서서 눈을 깜빡이고 부드럽게 손인사'],
          ]
        };
      }

      function buildSmartYuriPrompt(pr, nameRaw, descRaw) {
        if (/\[영상1[456]\]/.test(pr?.label || '')) return pr.prompt; // 고정 프롬프트(두 캐릭터 공용)
        const name = String(nameRaw || '').trim();
        const desc = String(descRaw || '').trim();
        const combined = `${name} ${desc}`.trim();
        if (!combined) return pr.prompt;
        const meta = getYuriPresetMeta(pr);
        if (meta.cat === 'prop') return pr.prompt; // 소품·배경 루프는 캐릭터용 조립 대신 고정 프롬프트 그대로 (2026-12-04)

        // 1) 속성·색감·분위기 자동 분석 (한국어 키워드 → 정확한 영문 표현)
        let elemEn = 'radiant cyan-blue and silver-gold';
        let auraEn = 'luminous energy aura';
        if (/백룡|하얀|백색|흰|은빛|설/.test(combined)) {
          elemEn = 'luminous pure white and silver-ice';
          auraEn = 'radiant white-silver dragon spirit aura';
        } else if (/화염|불꽃|불|적룡|화룡|폭발|홍련/.test(combined)) {
          elemEn = 'blazing crimson-orange and molten gold fire';
          auraEn = 'roaring flame burst and glowing ember aura';
        } else if (/번개|뇌격|뇌전|전기|천둥|벼락/.test(combined)) {
          elemEn = 'crackling electric gold and neon-violet lightning';
          auraEn = 'high-voltage lightning arcs and thunder sparks';
        } else if (/얼음|빙결|서리|눈보라|빙룡|냉기/.test(combined)) {
          elemEn = 'crystalline ice-blue and frosty white';
          auraEn = 'sharp ice shards and freezing mist aura';
        } else if (/어둠|암흑|흑룡|그림자|마기|보라/.test(combined)) {
          elemEn = 'deep shadowy violet and dark crimson';
          auraEn = 'swirling dark energy vortex and purple sparks';
        } else if (/황금|성광|빛|태양|금룡/.test(combined)) {
          elemEn = 'radiant golden-amber and bright white light';
          auraEn = 'sacred golden light beams and shimmering particles';
        } else if (/바람|질풍|청풍|녹색|자연/.test(combined)) {
          elemEn = 'crisp emerald-white wind and silver gale';
          auraEn = 'razor-sharp swirling wind blades and gusts';
        } else if (/청룡|용|수룡|물/.test(combined)) {
          elemEn = 'radiant cyan-blue and pearl-white';
          auraEn = 'translucent glowing dragon energy aura';
        }
        const hasDragon = /용|드래곤|청룡|백룡|화룡|흑룡|금룡/.test(combined);
        const spiritEn = hasDragon ? `translucent glowing ${elemEn} dragon coiling dynamically` : auraEn;

        // 2) 동작·연출 키워드 자동 분석 (100% 순수 영문으로만 조립 — 한글 머릿말·한글 변수 절대 섞지 않음!)
        const isWhirl = /회오리|토네이도|회전|돌풍|소용돌이|선풍|빙글/.test(combined);
        const isSlash = /베기|참격|검기|일섬|칼|도|언월도|가르기|횡베기/.test(combined);
        const isSlam  = /내려찍|점프|낙하|분쇄|강타|찍기|도약|지진/.test(combined);
        const isBeam  = /발사|소환|마법|빔|포|광선|화살|투사|날리/.test(combined);
        const isFight = /격투|발차기|주먹|펀치|콤보|태권|무술|연타/.test(combined);
        const isChibi = /조운|관우|장비|삼국지|치비|SD|sd|장수|갑옷|창/.test(combined);
        const styleSubjectEn = isChibi
          ? 'the attached 2D chibi/SD game character (preserve exact face, hair, armor, weapon, and accessories)'
          : 'the attached Korean 2D webtoon anime character (preserve exact face, hair, outfit, and shoes)';
        const videoLockEn =
          'STRICT TECHNICAL RULES: Pure flat solid #00FF00 chroma-key green background everywhere. ZERO floor shadows, ZERO background scenery, ZERO full-screen color flashes, ZERO text, ZERO watermarks. ' +
          '100% STATIC LOCKED TRIPOD CAMERA: ZERO zoom, ZERO pan, ZERO tilt, ZERO camera shake, ZERO cutaways. ' +
          'Character stays centered in the middle 60% of the 16:9 frame with generous empty green margin on all four sides and feet anchored on the exact same horizontal ground line. ' +
          'Strict anatomy and identity lock: NO extra limbs, NO weapon morphing, NO face or outfit distortion. Clean crisp 2D cel-shaded animation, smooth 24fps.';

        // [카테고리 A] 게임 스킬 12컷 시트 ([사진8]) — 100% 순수 영문
        if (pr.label.includes('[사진8]')) {
          let rowsEn = '';
          if (isWhirl) {
            rowsEn =
              `Row 1: (1) low ready stance, (2) gathering ${elemEn} wind rings at feet, (3) rapid weapon spin with clean circular arc, (4) accelerating into 360-degree spin.\n` +
              `Row 2: (5) rising ${elemEn} whirlwind vortex around character, (6) ${spiritEn} spiraling upward inside the cyclone, (7) peak 360-degree tornado rotation with wind blades, (8) outward whirlwind release (full-body same scale).\n` +
              `Row 3: (9) spinning follow-through strike with ${elemEn} trails, (10) dispersing glowing wind sparks, (11) graceful landing crouch, (12) calm finish stance.`;
          } else if (isSlash) {
            rowsEn =
              `Row 1: (1) ready combat stance, (2) drawing weapon back charging ${elemEn} blade energy, (3) coiled wind-up crouch, (4) swift forward step.\n` +
              `Row 2: (5) wide crescent slash releasing ${elemEn} wave, (6) ${spiritEn} surging along the arc, (7) crisp cross-slash second strike, (8) bright forward impact flash (full-body same scale).\n` +
              `Row 3: (9) follow-through cleave with sharp sparks, (10) weapon flourish clearing aura, (11) steady landing stance, (12) calm finish pose.`;
          } else if (isSlam) {
            rowsEn =
              `Row 1: (1) ready stance, (2) crouching to gather ${elemEn} power, (3) upward leap raising weapon overhead, (4) apex airborne pose with ${spiritEn}.\n` +
              `Row 2: (5) fierce downward plunge blazing with ${elemEn}, (6) impact slam onto ground line, (7) ${elemEn} shockwave ring erupting outward, (8) rising energy pillars (full-body same scale).\n` +
              `Row 3: (9) lingering sparks and aura waves, (10) rising from crouched slam, (11) cape and hair settling, (12) confident finish stance.`;
          } else if (isBeam) {
            rowsEn =
              `Row 1: (1) poised focus stance, (2) raising weapon/hands to gather ${elemEn} particles, (3) bright condensed energy orb at tip, (4) ${spiritEn} manifesting.\n` +
              `Row 2: (5) aiming forward, (6) launching a focused ${elemEn} energy beam forward, (7) sustained surge with bright rings, (8) peak burst flare (full-body same scale).\n` +
              `Row 3: (9) gentle recoil as beam fades, (10) lowering weapon gracefully, (11) soft fading sparkles, (12) calm finish stance.`;
          } else {
            rowsEn =
              `Row 1: (1) ready combat stance, (2) charging ${elemEn} energy on weapon, (3) fast wind-up spin, (4) low forward dash stance.\n` +
              `Row 2: (5) swirling ${elemEn} aura around body, (6) ${spiritEn} coiling behind weapon, (7) powerful forward lunge thrust with ${elemEn} burst, (8) peak impact flash (full-body same scale).\n` +
              `Row 3: (9) piercing follow-through with sharp sparks, (10) sweeping spin-slash, (11) graceful landing crouch, (12) calm finish stance.`;
          }
          return `2D mobile game sprite sheet animation using ${styleSubjectEn} as 100% exact reference across all 12 frames.\nArrange 12 equal-sized full-body frames in an invisible 4-column x 3-row grid (left-to-right, top-to-bottom) on a PURE FLAT SOLID #00FF00 CHROMA-KEY GREEN BACKGROUND.\nCRITICAL RULES: ZERO borders, ZERO grid lines, ZERO text, ZERO numbers, ZERO floor shadows, ZERO background fills. IDENTICAL character scale, camera distance, and foot baseline across ALL 12 frames (NO close-ups, NO zoom-in). Facing RIGHT in all 12 frames with generous green margin so weapon and effects never clip.\n${rowsEn}\nCrisp 2D cel-shaded game art style, clean dark outlines, ultra-clean edges against #00FF00 green.`;
        }

        // [카테고리 B-00] 스파링 라이벌 기준 이미지([사진10]) 및 격투 동작 영상([영상12]) — 100% 순수 영문
        if (pr.label.includes('[사진10]')) {
          return `Full-body 2D Korean webtoon cel-shaded anime character illustration of a sparring rival fighter (${styleSubjectEn}) in a 16:9 horizontal frame.\n` +
            `Pose & Framing: Athletic martial-arts / boxing gym sparring rival standing in a crisp 3/4 fighting guard stance facing LEFT (fists raised in front of chin/chest, knees slightly bent, ready to spar). Full body head-to-shoes 100% visible centered in the middle 65% of the 16:9 frame with generous empty margin on all four sides.\n` +
            `Outfit: Sleek dark charcoal and crimson-red short-sleeve MMA/boxing compression rashguard, dark athletic fighting shorts with gold trim, black-and-red boxing gloves, and dark boxing sneakers.\n` +
            `STRICT 2D ART STYLE LOCK: Pure flat 2D Korean modern webtoon / mobile RPG anime illustration with crisp dark ink outlines and clean cel-shading. ZERO photorealism, ZERO 3D rendering, ZERO realistic human skin texture.\n` +
            `STRICT BACKGROUND: Pure flat solid #00FF00 chroma-key green background everywhere. ZERO floor shadows, ZERO gym walls, ZERO props, ZERO text, ZERO watermarks.`;
        }
        if (pr.label.includes('[영상12]')) {
          const isHit = /피격|맞고|넉백|밀려|hit|hurt|knockback/i.test(combined);
          const isKo = /ko|쓰러|다운|기절|패배|knockout|down/i.test(combined);
          const isIdle = /대기|가드|스텝|리듬|idle|guard|stance/i.test(combined);
          const coreEn = isKo
            ? `1) Preparation: Starts in fighting guard stance facing LEFT.\n2) Core Action: Takes a heavy decisive impact, staggers backward cleanly with dramatic anime shock expression, and drops smoothly onto one knee then collapses onto the ground line in a clean KO pose.\n3) Clean Hold: Holds the downed KO pose cleanly inside the frame without clipping.`
            : isHit
            ? `1) Preparation: Starts in fighting guard stance facing LEFT.\n2) Core Action: Flinches sharply backward from a punch impact with tight defensive recoil while keeping feet inside the center zone.\n3) Clean Return: Recovers balance swiftly and raises both boxing gloves cleanly back into the exact starting guard stance.`
            : isIdle
            ? `1) Preparation: Starts in tight boxing guard stance facing LEFT with fists raised.\n2) Core Action: Bounces lightly on the balls of the feet in an athletic boxing rhythm, bobbing head slightly and shifting weight smoothly in-place.\n3) Clean Return: Settles seamlessly back into the exact starting guard pose for a smooth loop.`
            : `1) Preparation: Starts in tight boxing guard stance facing LEFT and coils shoulders back.\n2) Core Action: Unleashes a crisp, snappy 3-hit boxing combination facing LEFT in-place: fast left jab, sharp right cross, and powerful stepping hook with clean silhouettes.\n3) Clean Return: Pulls fists smoothly back to chin and returns cleanly to the exact starting guard stance.`;
          return `Animate the attached 2D Korean webtoon anime sparring rival (${styleSubjectEn}) performing a smooth 6-second fighting game animation facing LEFT in-place.\n` +
            `STRICT 2D ART STYLE LOCK: Pure flat 2D Korean webtoon cel-shaded anime illustration ONLY with crisp dark ink outlines. Preserve 100% IDENTICAL face, hairstyle, rashguard outfit, boxing gloves, and proportions from the attached reference image. ZERO photorealism, ZERO 3D, ZERO realistic human skin.\n` +
            `Focused 3-beat continuous 6-second animation:\n${coreEn}\n` +
            `STRICT TECHNICAL RULES: Pure flat solid #00FF00 chroma-key green background everywhere. ZERO floor shadows, ZERO gym scenery, ZERO hit-spark VFX, ZERO text, ZERO watermarks. 100% STATIC LOCKED TRIPOD CAMERA (ZERO zoom, ZERO pan, ZERO tilt, ZERO shake). Character stays centered in the middle 65% of the 16:9 frame with generous empty green margin on all four sides. NO extra limbs, NO glove morphing, crisp 2D cel-shaded 24fps.`;
        }

        // [카테고리 B-0] 캐릭터 2D 댄스 크로마키 영상 ([영상11]) — 실사화 절대 금지 + 2D 웹툰 고정 + 100% 순수 영문
        if (pr.label.includes('[영상11]')) {
          const isHeart = /하트|귀엽|윙크|큐트|발랄|cute|heart/i.test(combined);
          const isHiphop = /힙합|그루브|바운스|웨이브|스트릿|hiphop|groove/i.test(combined);
          const isGrace = /우아|부드|발레|살랑|회전|elegant|grace/i.test(combined);
          const danceCore = isHeart
            ? `2) Core Action: Performs a cheerful upbeat 2D anime dance in-place with playful hip sways, bouncy rhythm steps, cute alternating finger-hearts, and a bright winking smile.`
            : isHiphop
            ? `2) Core Action: Performs a crisp upbeat groove dance in-place with snappy shoulder bounces, rhythmic arm waves, clean footwork shifts, and a confident anime smile.`
            : isGrace
            ? `2) Core Action: Performs a graceful rhythmic dance in-place with flowing arm arcs, gentle waist sways, poised hand gestures, and a warm radiant anime smile.`
            : `2) Core Action: Performs a lively K-POP idol dance in-place with crisp crossed-arm choreography, rhythmic hip sways, lifted hand poses, and a bright joyful anime smile.`;
          return `Animate ${styleSubjectEn} performing a smooth 10-second full-body dance facing FRONT in-place.\n` +
            `STRICT 2D ART STYLE LOCK: Pure flat 2D Korean webtoon cel-shaded anime illustration ONLY with crisp dark ink outlines. Preserve 100% IDENTICAL 2D anime face, anime eyes, hairstyle, outfit, and proportions from the attached reference image. ZERO photorealism, ZERO real human face or skin texture, ZERO live-action look, ZERO 3D rendering.\n` +
            `Focused 3-beat continuous 10-second loop:\n` +
            `1) Preparation: Starts in a clean front-facing standing pose with feet planted neatly, nodding lightly to the beat and lifting hands into the opening dance position.\n` +
            `${danceCore}\n` +
            `3) Clean Return: Finishes with a poised hands-on-hips smile pose and settles smoothly back into the exact starting front-facing standing stance.\n` +
            `STRICT TECHNICAL RULES: Pure flat solid #00FF00 chroma-key green background everywhere. ZERO floor shadows, ZERO studio floor, ZERO props, ZERO text, ZERO watermarks. 100% STATIC LOCKED TRIPOD CAMERA (ZERO zoom, ZERO pan, ZERO tilt, ZERO camera shake). Character stays centered in the middle 70% of the frame with generous empty green margin on all four sides (head to shoes 100% visible, never clipped). NO extra limbs, NO outfit morphing, crisp 2D cel-shaded 24fps.`;
        }

        // [카테고리 B] 게임 스킬·격투 크로마키 영상 ([영상7], [영상8]) — 집중 3단계 구조 + 100% 순수 영문
        if (pr.label.includes('[영상8]') || pr.label.includes('[영상7]')) {
          let seqEn = '';
          if (isWhirl) {
            seqEn =
              `Focused 3-beat continuous 6-second animation facing RIGHT in-place:\n` +
              `1) Preparation: Starts in a low ready stance, plants feet firmly, and begins spinning weapon rapidly as crisp ${elemEn} wind rings form around the feet.\n` +
              `2) Core Action: Executes one smooth, explosive 360-degree whirlwind tornado spin in-place as a towering ${elemEn} cyclone and ${spiritEn} surge upward around the character.\n` +
              `3) Clean Return: The cyclone cleanly disperses into glowing wind trails as the character settles smoothly back into the exact starting ready stance.`;
          } else if (isSlash) {
            seqEn =
              `Focused 3-beat continuous 6-second animation facing RIGHT in-place:\n` +
              `1) Preparation: Starts in ready combat stance and draws weapon smoothly back while charging bright ${elemEn} energy along the blade.\n` +
              `2) Core Action: Unleashes one decisive wide sweeping crescent slash forward, projecting a crisp ${elemEn} blade wave accompanied by ${spiritEn}.\n` +
              `3) Clean Return: Completes a smooth weapon recovery flourish as the energy fades and returns cleanly to the exact starting stance.`;
          } else if (isSlam) {
            seqEn =
              `Focused 3-beat continuous 6-second animation facing RIGHT in-place:\n` +
              `1) Preparation: Starts in ready stance, bends knees deeply gathering ${elemEn} energy, and leaps upward raising weapon overhead.\n` +
              `2) Core Action: Plunges straight downward into one powerful ground-slam strike on the exact floor spot, unleashing a crisp ${elemEn} shockwave ring and ${spiritEn}.\n` +
              `3) Clean Return: Shockwave settles cleanly as the character rises smoothly back to the exact starting ready stance.`;
          } else if (isBeam) {
            seqEn =
              `Focused 3-beat continuous 6-second animation facing RIGHT in-place:\n` +
              `1) Preparation: Starts in focused stance and gathers swirling ${elemEn} particles into a bright condensed core at the weapon tip.\n` +
              `2) Core Action: Fires one clean, intense forward ${elemEn} energy beam surge accompanied by ${spiritEn} with crisp concentric rings inside the frame.\n` +
              `3) Clean Return: Beam smoothly dissipates as the character lowers weapon cleanly back to the exact starting stance.`;
          } else if (isFight || pr.label.includes('[영상7]')) {
            seqEn =
              `Focused 3-beat continuous 6-second martial-arts animation facing RIGHT in-place:\n` +
              `1) Preparation: Starts in tight martial-arts guard stance with feet planted cleanly.\n` +
              `2) Core Action: Executes a crisp, snappy 4-hit martial-arts sequence in-place: fast jab, cross punch, spinning mid-kick, and high roundhouse kick with clean silhouette and zero limb blur.\n` +
              `3) Clean Return: Lands cleanly on the exact same floor spot and settles smoothly back into the exact starting guard stance.`;
          } else {
            seqEn =
              `Focused 3-beat continuous 6-second animation facing RIGHT in-place:\n` +
              `1) Preparation: Starts in ready combat stance and gathers crackling ${elemEn} energy along the weapon with a crisp wind-up.\n` +
              `2) Core Action: Executes one explosive forward signature lunge thrust in-place, unleashing a focused ${elemEn} burst and ${spiritEn} from the weapon tip.\n` +
              `3) Clean Return: Recovers balance smoothly as the aura fades and returns cleanly to the exact starting ready stance.`;
          }
          return `Animate ${styleSubjectEn} performing a clean 2D mobile RPG special skill.\n${seqEn}\n${videoLockEn}`;
        }

        // [카테고리 C] 걷기·인사·대기·상태창 영상 ([영상1]~[영상5]) — 100% 순수 영문
        if (meta.cat === 'motion') {
          const isStatus169 = pr.label.includes('[영상2]');
          let actEn = 'Starts in a relaxed upright standing pose, breathes gently with natural eye blinks and subtle hair motion, offers a warm composed smile, and returns cleanly to the exact starting pose';
          if (/걷기|보행|걸어/.test(combined)) {
            actEn = 'Performs a smooth, steady in-place treadmill walk cycle with natural arm swing, clean alternating footwork, and constant head height looping seamlessly back to frame 1';
          } else if (/인사|숙여|45도/.test(combined)) {
            actEn = 'Starts upright facing front, bows politely forward at a graceful 45-degree waist angle with a respectful smile, holds briefly, and rises smoothly back to the exact starting upright pose';
          } else if (/시계|넥타이|소매|정돈/.test(combined)) {
            actEn = 'Starts in a poised standing pose, raises left wrist briefly to check a wristwatch, smoothly lowers arm to adjust suit cuff and tie with calm confidence, and returns smoothly to the exact starting pose';
          } else if (/스마트폰|머리|넘기|메모/.test(combined)) {
            actEn = 'Starts in a poised standing pose holding a slim smartphone, glances briefly at the screen with a gentle smile, gracefully tucks wavy hair behind one ear, and returns smoothly to the exact starting pose';
          } else if (/손인사|안내|상태창/.test(combined)) {
            actEn = 'Standing calmly on the center of the golden oval rug, breathes gently, blinks naturally with a warm smile, gracefully raises one hand in a polite welcoming gesture with a gentle nod, and lowers the hand smoothly back to the exact starting pose of frame 1';
          } else if (/스트레칭|기지개|휴식/.test(combined)) {
            actEn = 'Starts standing upright, gently raises both arms overhead for a light refreshing stretch, rolls shoulders back with a bright smile, and lowers arms smoothly back to the exact starting pose';
          }
          if (isStatus169) {
            return `Animate from this exact 16:9 first frame in ultra-sharp Korean 2D webtoon anime illustration quality (crisp line art, clear facial details, zero blur).\n100% STATIC LOCKED TRIPOD CAMERA: ZERO zoom, ZERO pan, ZERO tilt, ZERO camera movement.\nThe entire office background, panoramic windows, city skyline, wooden desk, plants, polished floor, and golden oval floor rug must remain 100% frozen and unchanged.\nPreserve the EXACT character face, eyes, hair, outfit, accessories, and shoes from frame 1 without ANY alteration. Both feet stay planted cleanly on the center of the golden oval rug.\nSmooth 6-second seamless loop: ${actEn}.\nZERO text, ZERO UI boxes, ZERO watermark, NO morphing, smooth 24fps.`;
          }
          return `Animate ${styleSubjectEn} in a smooth 5-to-6-second seamless loop.\nAction: ${actEn}.\n${videoLockEn}`;
        }

        // [카테고리 D] 요가·필라테스·운동 영상 ([영상9], [영상10]) — 100% 순수 영문
        if (meta.cat === 'fitness') {
          let fitEn = '';
          if (/다리|찢기|필라테스|스트래들/.test(combined)) {
            fitEn = 'Focused 3-beat 8-second loop on the fixed yoga mat: (1) Starting from the exact kneeling pose of frame 1, shifts smoothly onto her seat and extends both legs wide into a graceful seated straddle leg-split stretch; (2) Gently stretches smoothly toward the right leg, then left leg, then forward with calm focus; (3) Smoothly draws both legs back together into the exact starting kneeling pose of frame 1.';
          } else if (/덤벨|바벨|근력|웨이트/.test(combined)) {
            fitEn = 'Focused 3-beat 6-second gym loop: (1) Standing firmly in athletic stance holding dumbbells/barbell cleanly; (2) Performs two smooth, controlled bicep curls and overhead presses with strong posture and zero weapon/equipment morphing; (3) Lowers weights smoothly back to the exact starting stance of frame 1.';
          } else {
            fitEn = 'Focused 3-beat 8-second loop on the fixed yoga mat: (1) Starts kneeling gracefully in prayer pose on the mat and slowly raises both arms overhead in an upward stretch; (2) Gently tilts right and left in smooth side-body yoga stretches with a calm smile; (3) Brings both hands smoothly back to chest prayer pose matching frame 1 exactly.';
          }
          return `Animate smoothly from this exact 16:9 first frame in crisp Korean 2D webtoon anime style. Preserve the EXACT character face, hair, athletic outfit, and yoga mat/equipment from frame 1 without ANY alteration.\n${fitEn}\nThe yoga mat stays 100% locked in the exact same screen position throughout the clip.\n${videoLockEn}`;
        }

        // [카테고리 E] 매장·음식 SNS 숏폼 ([영상6])
        if (meta.cat === 'sns') {
          const shopEn = name || 'featured restaurant';
          return `Cinematic mouth-watering 9:16 vertical short-form food commercial video (8 seconds) for "${shopEn}"${desc ? ` (${desc})` : ''}. Ultra-sharp macro food cinematography, warm appetizing restaurant lighting, rising steam, glistening textures, smooth slow-motion camera glide, vibrant natural colors, ZERO text overlays, ZERO watermarks, 24fps high clarity.\n\n[SNS 한글 자막·카피 추가 요청]\n1) 시선을 끄는 3초 후킹 자막 + 본문 한글 자막 3줄\n2) 마지막 다국어 QR메뉴판 안내 CTA 문구\n3) 베트남·한국 손님 검색용 해시태그 10개`;
        }

        // [카테고리 F] 배경·지도·게임 UI ([사진5], [사진6], [사진7]) — 100% 순수 영문
        if (meta.cat === 'env_ui') {
          if (pr.label.includes('[사진7]') || /버튼|창|UI|스킨|아이콘|프레임/i.test(combined)) {
            return `2D mobile RPG anime game UI asset matching the exact deep glossy navy-blue and brushed metallic gold beveled trim style of the attached reference image. Pure flat solid bright #00FF00 chroma-key green background ONLY, ZERO drop shadows outside the frame, ZERO text, ZERO letters, ZERO numbers anywhere. Clean chamfered metallic gold corners, subtle inner blue-gold glow, completely blank dark-navy interior space for in-game text. Crisp vector-like game UI edges, 16:9 high resolution.`;
          }
          if (pr.label.includes('[사진6]') || /지도|맵|베트남|한국/i.test(combined)) {
            return `Futuristic high-tech 2D anime command-center tactical map display (16:9), showing geographically accurate East and Southeast Asia in glowing deep cobalt-blue holographic grid style. Highlight exact real Vietnam in radiant luminous gold-amber glow and South Korea in bright neon cyan-blue glow, connected by sleek glowing golden light arcs. ZERO text, ZERO city names, ZERO pins, ZERO UI clutter, ultra-clean vector-like digital display.`;
          }
          return `High-angle isometric cutaway 2D Korean webtoon anime illustration of a bright sunlit modern futuristic office extension wing, matching the EXACT warm honey-oak wood floor tone, compact miniature furniture scale, lighting, and clean anime line art of the attached main office background. Generous open walkable wood-floor corridors connecting smoothly with no dividing wall. Compact desks, glowing wall displays, indoor green plants, warm sunlight. ZERO characters, ZERO people, ZERO text, ZERO watermarks. Ultra-crisp 16:9 resolution.`;
        }

        // [카테고리 G] 캐릭터 턴어라운드·레깅스 기준 & 앉기/12컷 시트 ([사진1]~[사진4], [사진9]) — 100% 순수 영문
        return pr.prompt;
      }

      function openYuriPromptModal(pr, copied, initialTopic = '') {
        if (!westModalBack || !westModal || !pr) return;
        const meta = getYuriPresetMeta(pr);
        let curName = String(initialTopic || '').trim();
        let curDesc = '';
        let curPrompt = curName ? buildSmartYuriPrompt(pr, curName, curDesc) : pr.prompt;
        const chipsHtml = (meta.chips || []).map(([lbl, val]) =>
          `<button type="button" class="oa-wm-pr-chip" data-pr-chip="${wEsc(val)}">${wEsc(lbl)}</button>`
        ).join('');
        const sampleSrc = pr.sample ? `/static/office-anime/assets/${pr.sample}` : '';
        westModal.innerHTML = `
          <div class="oa-wm-head"><b>${wEsc(pr.label)}</b></div>
          <button type="button" class="oa-wm-x" data-wm-close aria-label="닫기">×</button>
          <div class="oa-wm-body" style="gap:8px;">
            <div class="oa-wm-pr-top${copied ? '' : ' warn'}" data-pr-top>
              <span class="oa-wm-pr-stat" data-pr-stat>${copied ? '✅ 순수 영문 프롬프트 자동 복사 완료! 영상/이미지 AI에 바로 Ctrl+V로 붙여넣으세요.' : '⚠️ 자동 복사가 막혀 있어요. 아래 [맞춤 생성 & 복사]를 눌러 주세요.'}</span>
              <button type="button" class="oa-wm-btn" data-pr-copy>📋 다시 복사</button>
            </div>
            <div class="oa-wm-pr-builder">
              <div class="oa-wm-pr-row">
                <input type="text" class="oa-wm-inp oa-wm-pr-name" data-pr-name value="${wEsc(curName)}" placeholder="${wEsc(meta.namePh)}">
                <input type="text" class="oa-wm-inp oa-wm-pr-desc" data-pr-desc value="" placeholder="${wEsc(meta.descPh)}">
                <button type="button" class="oa-wm-btn" data-pr-apply>✨ 맞춤 생성 &amp; 복사</button>
              </div>
              <div class="oa-wm-pr-chips">${chipsHtml}</div>
            </div>
            <div class="oa-wm-pr-mid">
              ${sampleSrc ? `<div class="oa-wm-pr-sample" data-pr-sample title="클릭하면 견본 이미지를 크게 봅니다"><img src="${wEsc(sampleSrc)}" alt="실제 제작 견본"><span>🖼️ 실제 제작 견본 (클릭 확대)</span></div>` : ''}
              <div class="oa-wm-pr-grid">
                <div class="oa-wm-pr-card"><small>📌 이 프롬프트 설명</small><p>${wEsc(pr.desc || '사무실 에셋 생성용 표준 프롬프트입니다.')}</p></div>
                <div class="oa-wm-pr-card"><small>🖼️ 첨부할 기준 이미지</small><p>${wEsc(pr.ref || '해당 캐릭터의 기존 정면 기준 PNG 1장')}</p></div>
                <div class="oa-wm-pr-card"><small>💾 저장 위치 · 팁</small><p>${wEsc(pr.save || 'dashboard/static/office-anime/assets/ 폴더에 저장 후 AI에게 "넣었어"라고 알려주세요.')}</p></div>
              </div>
            </div>
            <div class="oa-wm-sec-row"><b>📜 복사되는 순수 영문 프롬프트 원문 (한글 안내문 제외 · 클릭 시 전체 선택)</b></div>
            <pre class="oa-wm-pr-pre" data-pr-pre>${wEsc(curPrompt)}</pre>
          </div>
          ${sampleSrc ? `<div class="oa-wm-pr-zoom" data-pr-zoom hidden><img src="${wEsc(sampleSrc)}" alt="견본 크게 보기"><small>${wEsc(pr.label)} · 실제 제작 견본 (화면을 클릭하면 닫힘)</small></div>` : ''}`;
        westModal.querySelector('[data-wm-close]')?.addEventListener('click', closeWestModal);
        const sampleBox = westModal.querySelector('[data-pr-sample]');
        const zoomBox = westModal.querySelector('[data-pr-zoom]');
        sampleBox?.addEventListener('click', () => { if (zoomBox) { zoomBox.hidden = false; SFX.tap(); } });
        zoomBox?.addEventListener('click', () => { zoomBox.hidden = true; SFX.tap(); });
        const copyBtn = westModal.querySelector('[data-pr-copy]');
        const applyBtn = westModal.querySelector('[data-pr-apply]');
        const nameInp = westModal.querySelector('[data-pr-name]');
        const descInp = westModal.querySelector('[data-pr-desc]');
        const preEl = westModal.querySelector('[data-pr-pre]');
        const topEl = westModal.querySelector('[data-pr-top]');
        const statEl = westModal.querySelector('[data-pr-stat]');
        const doCopyNow = async msgOk => {
          let ok = false;
          try { await navigator.clipboard.writeText(curPrompt); ok = true; } catch {
            const ta = document.createElement('textarea');
            ta.value = curPrompt; ta.style.cssText = 'position:fixed;left:-9999px';
            document.body.appendChild(ta); ta.select();
            try { ok = document.execCommand('copy'); } catch {}
            ta.remove();
          }
          SFX.tap();
          if (topEl) topEl.classList.toggle('warn', !ok);
          if (statEl) statEl.textContent = ok
            ? msgOk
            : '⚠️ 자동 복사가 막혀 있어요. 아래 원문을 직접 클릭해 복사해 주세요.';
        };
        copyBtn?.addEventListener('click', () => doCopyNow('✅ 순수 영문 프롬프트 다시 복사 완료! AI에 바로 Ctrl+V로 붙여넣으세요.'));
        const doApply = () => {
          curName = (nameInp?.value || '').trim();
          curDesc = (descInp?.value || '').trim();
          curPrompt = buildSmartYuriPrompt(pr, curName, curDesc);
          if (preEl) preEl.textContent = curPrompt;
          const summary = [curName, curDesc].filter(Boolean).join(' · ');
          doCopyNow(summary ? `✅ "${summary}" 맞춤 영문 프롬프트 생성 및 복사 완료!` : '✅ 기본 순수 영문 프롬프트 복사 완료!');
        };
        applyBtn?.addEventListener('click', doApply);
        [nameInp, descInp].forEach(el => el?.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); doApply(); } }));
        westModal.querySelectorAll('[data-pr-chip]').forEach(ch => {
          ch.addEventListener('click', () => {
            if (descInp) descInp.value = ch.dataset.prChip || '';
            doApply();
          });
        });
        westModalBack.hidden = false;
        pushModalHist();
      }
      async function openWestModal(kind) {
        if (kind === 'west_craft') { openTalkModal('sua'); return; }
        if (!westModalBack || !westModal) return;
        const TITLES = {
          west_quest: ['📜 오늘의 RPG 퀘스트 보드', '게임 화면에서 벗어나지 않고 결재·지시·업무를 바로 처리'],
          west_ctrl: ['📊 실시간 방문·성과 관제판', '오늘 방문자 · 인기 가게 · 클로드 사용량'],
          west_map:  ['🗺️ 베트남 영업 지도 · 가게 현황', '운영 중인 전체 가게 검색 · 바로 열기'],
          west_con1: ['📋 결재함 · 최근 지시', '대기 중인 결재와 최근 완료 작업'],
          west_con2: ['✅ 남은 할 일', '가게별 · 항목별 해야 할 작업 목록'],
          west_con3: ['📁 영업 자료실', 'QR메뉴판 영업 링크 · 안내 도구'],
          west_sales: ['📈 영업 · Zalo 영업 관리', '가게 찾기용·정식 가게 영업 메시지 만들기 · 보낸 기록'],
          west_qr:   ['📱 정식 QR 메뉴판 쇼케이스', '정식 계약 12개 매장 사진·메뉴판 바로 열기'],
        };
        const [title, sub] = TITLES[kind] || ['🏢 서관 관제실', '실시간 업무 현황'];
        westModalBack.hidden = false;
        pushModalHist();
        westModal.innerHTML = `
          <div class="oa-wm-head"><b>${title}</b></div>
          <button type="button" class="oa-wm-x" data-wm-close aria-label="닫기" title="닫기 (ESC)">×</button>
          <div class="oa-wm-body" data-wm-body><div class="oa-wm-loading">데이터 불러오는 중…</div></div>`;
        westModal.querySelector('[data-wm-close]')?.addEventListener('click', closeWestModal);
        const body = westModal.querySelector('[data-wm-body]');
        if (!body) return;
        if (kind === 'west_sales') {  // 영업 화면(sales.js)을 이 게임 전용창 안으로 옮겨 온다. 창을 닫으면 원래 자리로
          body.innerHTML = '<div class="oa-wm-sales" data-sales-slot></div>';
          mountSales(body.querySelector('[data-sales-slot]'));
          return;
        }

        // 가게 '열기' 링크를 누르면 새 탭 대신 이 게임창 안에서 바로 가게 화면(iframe)을 띄운다(2026-12-02 캡틴 요청)
        westModal.onclick = e => {
          if (e.target.closest('[data-wm-viewer]')) return;
          const a = e.target.closest('a.oa-wm-link, a.oa-wm-qr-card');
          if (!a || !a.href || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
          e.preventDefault();
          SFX.tap();
          const row = a.closest('.oa-wm-row, .oa-wm-qr-card');
          const name = row?.querySelector('b')?.textContent || a.href;
          const v = document.createElement('div');
          v.className = 'oa-wm-viewer';
          v.setAttribute('data-wm-viewer', '');
          v.innerHTML = `<div class="oa-wm-vbar"><button type="button" class="oa-wm-btn" data-vback>← 목록</button><b>${wEsc(name)}</b><a class="oa-wm-link" href="${wEsc(a.href)}" target="_blank" rel="noopener">새 창 ↗</a></div><iframe src="${wEsc(a.href)}" title="${wEsc(name)}" loading="eager" allow="clipboard-write"></iframe>`;
          v.querySelector('[data-vback]').addEventListener('click', () => { SFX.tap(); v.remove(); });
          westModal.appendChild(v);
        };

        if (kind === 'west_quest') {
          const todayKey = (() => {
            const d = new Date();
            return `oa_daily_q_${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
          })();
          const loadDaily = () => {
            try { return JSON.parse(lsGet(todayKey, '') || '{"done":0,"exp":0,"log":[]}'); } catch { return { done: 0, exp: 0, log: [] }; }
          };
          const saveDaily = st => { try { lsSet(todayKey, JSON.stringify(st)); } catch {} };
          let qTab = 'urgent';
          let selStaff = 'claude';
          const DAILY_GOAL = 3;

          const flashStamp = (msg, exp = 80) => {
            const st = loadDaily();
            st.done = (st.done || 0) + 1;
            st.exp = (st.exp || 0) + exp;
            const hm = new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false });
            st.log = [{ hm, msg, exp }, ...(st.log || [])].slice(0, 20);
            saveDaily(st);
            SFX.stamp();
            haptic([25, 35, 45]);
            const cap = npcs.captain;
            if (cap) spawnBurst(cap.x, cap.y - 2, `✅ ${msg.slice(0, 14)} +${exp} EXP`, exp);
            const ov = document.createElement('div');
            ov.className = 'oa-qb-stamp-fx';
            ov.innerHTML = `<div class="oa-qb-stamp-seal"><b>결재 완료!</b><span>+${exp} EXP · 오늘 ${st.done}/${DAILY_GOAL}</span></div>`;
            westModal.appendChild(ov);
            setTimeout(() => ov.remove(), 1150);
            if (st.done === DAILY_GOAL) {
              setTimeout(() => SFX.fanfare(), 350);
            }
          };

          const renderQuestBoard = () => {
            const daily = loadDaily();
            const pct = Math.min(100, Math.round((daily.done / DAILY_GOAL) * 100));
            const questEntries = Object.entries(activeQuests || {});
            const urgentCnt = pendingApprovals.length + questEntries.length;
            const staffChoices = [
              ['claude', '비서실장'], ['sua', '수아'], ['yuri', '유리'],
              ['finder', '시각팀'], ['agy', '검사팀'], ['translator', '번역팀'],
              ['sorter', '선별팀'], ['staffing', '인력팀'], ['inspector', '감찰관']
            ];

            let paneHtml = '';
            if (qTab === 'urgent') {
              const apprCards = pendingApprovals.map((o, idx) => {
                const isDep = o.status === 'done' && !o.approval && !o.needAnswer && o.deploy?.length && o.deployState !== 'done' && o.deployState !== 'running';
                return `
                  <div class="oa-qb-card urgent" data-qb-appr="${idx}">
                    <div class="oa-qb-card-top">
                      <span class="oa-wm-badge ${isDep ? 'dep' : 'fix'}">${isDep ? '🚀 배포 결재' : '🔔 결재 대기'}</span>
                      <b>${wEsc((o.title || o.text || o.id).slice(0, 38))}</b>
                    </div>
                    <p class="oa-qb-card-desc">${wEsc((o.approval || o.reply || (o.deploy?.length ? '배포 대기: ' + o.deploy.join(', ') : '캡틴의 최종 확인을 기다리고 있습니다.')).slice(0, 110))}</p>
                    <div class="oa-qb-acts">
                      <button type="button" class="oa-wm-btn ok" data-qb-approve="${idx}">✅ 도장 쾅! 승인 (+100 EXP)</button>
                      <button type="button" class="oa-wm-btn" data-qb-open="${wEsc(o.id)}">📋 상세 보기</button>
                    </div>
                  </div>`;
              }).join('');
              const qCards = questEntries.map(([npcId, q]) => {
                const cname = CHARS[npcId]?.name || npcId;
                return `
                  <div class="oa-qb-card">
                    <div class="oa-qb-card-top">
                      <span class="oa-wm-badge full">${q.type === 'exc' ? '❗ 퀘스트' : '✅ 보고 대기'}</span>
                      <b>${wEsc(cname)} — ${wEsc(q.title || '확인 요청')}</b>
                    </div>
                    <div class="oa-qb-acts">
                      <button type="button" class="oa-wm-btn ok" data-qb-npc="${wEsc(npcId)}">💬 ${wEsc(cname)} 바로 만나기</button>
                      ${q.kind === 'seen' && q.orderId ? `<button type="button" class="oa-wm-btn" data-qb-seen="${wEsc(npcId)}" data-qb-oid="${wEsc(q.orderId)}">✔ 확인 완료 (+50 EXP)</button>` : ''}
                    </div>
                  </div>`;
              }).join('');
              paneHtml = (apprCards || qCards)
                ? `<div class="oa-qb-list">${apprCards}${qCards}</div>`
                : `<div class="oa-qb-empty">
                    <b>🎉 현재 밀린 결재·긴급 퀘스트가 0건입니다!</b>
                    <p>아래 [💬 바로 지시] 탭에서 직원에게 새 일을 시키거나, [🏢 빠른 업무]에서 가게·방문자 현황을 바로 볼 수 있어요.</p>
                  </div>`;
            } else if (qTab === 'order') {
              paneHtml = `
                <div class="oa-qb-order-box">
                  <div class="oa-qb-lbl">1) 일 시킬 담당 직원 선택</div>
                  <div class="oa-qb-chips">${staffChoices.map(([id, lbl]) =>
                    `<button type="button" class="oa-qb-chip${selStaff === id ? ' on' : ''}" data-qb-staff="${id}">${lbl}</button>`
                  ).join('')}</div>
                  <div class="oa-qb-lbl">2) 빠른 업무 템플릿 (누르면 입력창에 자동 채움)</div>
                  <div class="oa-qb-chips">
                    <button type="button" class="oa-qb-chip tpl" data-qb-tpl="새 가게 사진 수집기로 올렸어. 가게 찾기용으로 만들어줘">🏪 새 가게 제작</button>
                    <button type="button" class="oa-qb-chip tpl" data-qb-tpl="메뉴판 가격·오타·링크 깨짐 전체 점검해줘">🔍 메뉴판 검수</button>
                    <button type="button" class="oa-qb-chip tpl" data-qb-tpl="베트남어·영어 번역 자연스럽게 다듬어줘">🌐 번역 다듬기</button>
                    <button type="button" class="oa-qb-chip tpl" data-qb-tpl="오늘 방문 현황과 인기 가게 정리해서 보고해줘">📊 방문 브리핑</button>
                  </div>
                  <div class="oa-qb-send-row">
                    <input type="text" class="oa-wm-inp" data-qb-inp placeholder="캡틴 지시 내용을 적고 [지시 전달]을 누르세요…">
                    <button type="button" class="oa-wm-btn ok" data-qb-send>📣 지시 전달 (+80 EXP)</button>
                  </div>
                  <div class="oa-qb-msg" data-qb-msg hidden></div>
                </div>`;
            } else if (qTab === 'hub') {
              paneHtml = `
                <div class="oa-qb-hub">
                  <button type="button" class="oa-qb-hub-btn" data-qb-go="talk:sua"><b>👩‍🎨 수아 AI 공방</b><span>메뉴판 초안 지시·처리</span></button>
                  <button type="button" class="oa-qb-hub-btn" data-qb-go="talk:yuri"><b>✨ 유리 홍보·프롬프트</b><span>SNS 홍보글 · 20종 에셋 프롬프트</span></button>
                  <button type="button" class="oa-qb-hub-btn" data-qb-go="west:west_map"><b>🗺️ 베트남 영업 지도</b><span>220+ 가게 검색·게임 안 미리보기</span></button>
                  <button type="button" class="oa-qb-hub-btn" data-qb-go="west:west_ctrl"><b>📊 실시간 방문 관제</b><span>오늘 방문자·인기 가게·클로드 사용량</span></button>
                  <button type="button" class="oa-qb-hub-btn" data-qb-go="west:west_sales"><b>📈 Zalo 영업 관리</b><span>영업 메시지 생성·발송 기록</span></button>
                  <button type="button" class="oa-qb-hub-btn" data-qb-go="west:west_con2"><b>✅ 남은 할 일 목록</b><span>가게별·항목별 대기 작업 확인</span></button>
                  <button type="button" class="oa-qb-hub-btn" data-qb-go="spar:start"><b>🥊 복싱짐 스파링 대전</b><span>라이벌 3라운드 격투 미니게임</span></button>
                </div>`;
            } else {
              const logs = daily.log || [];
              paneHtml = `
                <div class="oa-qb-reward-bar">
                  <div><b>🏆 오늘 처리한 업무: ${daily.done}건 · 획득 EXP: +${daily.exp}</b><small>${daily.done >= DAILY_GOAL ? '오늘 목표 달성 완료! 직원 축하 댄스를 발동할 수 있어요.' : `목표(${DAILY_GOAL}건)까지 ${DAILY_GOAL - daily.done}건 남았습니다!`}</small></div>
                  <button type="button" class="oa-wm-btn ok" data-qb-celeb>💃 직원 축하 무대 열기</button>
                </div>
                <div class="oa-qb-list">${logs.length ? logs.map(it =>
                  `<div class="oa-wm-row"><span class="oa-wm-badge full">${wEsc(it.hm)}</span><div class="oa-wm-row-txt"><b>${wEsc(it.msg)}</b></div><span class="oa-wm-badge dep">+${it.exp} EXP</span></div>`
                ).join('') : '<div class="oa-wm-empty">오늘 아직 완료한 기록이 없어요. 첫 결재나 지시를 완료하면 도장 보상이 쌓입니다!</div>'}</div>`;
            }

            body.innerHTML = `
              <div class="oa-qb-prog">
                <div class="oa-qb-prog-top">
                  <span>👑 <b>캡틴 일일 업무 퀘스트</b> (${daily.done} / ${DAILY_GOAL} 완료 · 오늘 +${daily.exp} EXP)</span>
                  <b>${pct}%</b>
                </div>
                <div class="oa-qb-prog-bar"><i style="width:${pct}%"></i></div>
              </div>
              <div class="oa-qb-tabs">
                <button type="button" class="oa-qb-tab${qTab === 'urgent' ? ' on' : ''}" data-qb-tab="urgent">🔥 결재·퀘스트 (${urgentCnt})</button>
                <button type="button" class="oa-qb-tab${qTab === 'order' ? ' on' : ''}" data-qb-tab="order">💬 바로 지시</button>
                <button type="button" class="oa-qb-tab${qTab === 'hub' ? ' on' : ''}" data-qb-tab="hub">🏢 빠른 업무</button>
                <button type="button" class="oa-qb-tab${qTab === 'log' ? ' on' : ''}" data-qb-tab="log">🏆 오늘 성과 (${daily.done})</button>
              </div>
              <div class="oa-qb-pane">${paneHtml}</div>`;

            body.querySelectorAll('[data-qb-tab]').forEach(b => b.addEventListener('click', () => { qTab = b.dataset.qbTab; renderQuestBoard(); }));
            body.querySelectorAll('[data-qb-staff]').forEach(b => b.addEventListener('click', () => { selStaff = b.dataset.qbStaff; renderQuestBoard(); }));
            body.querySelectorAll('[data-qb-tpl]').forEach(b => b.addEventListener('click', () => {
              const inp = body.querySelector('[data-qb-inp]');
              if (inp) { inp.value = b.dataset.qbTpl; inp.focus(); }
            }));
            body.querySelector('[data-qb-send]')?.addEventListener('click', async () => {
              const inp = body.querySelector('[data-qb-inp]');
              const msgEl = body.querySelector('[data-qb-msg]');
              const txt = (inp?.value || '').trim();
              if (!txt) { if (msgEl) { msgEl.hidden = false; msgEl.textContent = '지시 내용을 먼저 입력해 주세요.'; } return; }
              const cName = CHARS[selStaff]?.name || '비서실장';
              const full = selStaff === 'claude' ? txt : `[${cName} 담당] ${txt}`;
              if (msgEl) { msgEl.hidden = false; msgEl.textContent = `📣 ${cName}에게 전달 중…`; }
              try {
                if (opts.onSendOrder) {
                  const r = await opts.onSendOrder({ text: full, when: '', argon: false });
                  if (r?.error) { if (msgEl) msgEl.textContent = `⚠️ 전달 실패: ${r.error}`; return; }
                } else {
                  await fetch('/api/order', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Dashboard': '1' }, body: JSON.stringify({ text: full }) });
                }
                if (inp) inp.value = '';
                flashStamp(`${cName} 지시 전달`, 80);
                if (npcs[selStaff]) {
                  npcs[selStaff].bubble = `✅ 네 캡틴! "${txt.slice(0, 14)}…" 진행합니다!`;
                  npcs[selStaff].bubbleType = 'ok';
                }
                if (msgEl) msgEl.textContent = `✅ ${cName}에게 전달 완료! (+80 EXP)`;
                setTimeout(renderQuestBoard, 900);
              } catch {
                if (msgEl) msgEl.textContent = '⚠️ 전달 중 오류가 났습니다. 다시 눌러 주세요.';
              }
            });
            body.querySelectorAll('[data-qb-approve]').forEach(b => b.addEventListener('click', async () => {
              const o = pendingApprovals[Number(b.dataset.qbApprove)];
              if (!o) return;
              b.disabled = true; b.textContent = '처리 중…';
              const isDep = o.status === 'done' && !o.approval && !o.needAnswer && o.deploy?.length && o.deployState !== 'done' && o.deployState !== 'running';
              try {
                if (isDep && opts.onDeployOrder) {
                  await opts.onDeployOrder(o.id);
                } else if (opts.onReplyOrder) {
                  await opts.onReplyOrder({ id: o.id, text: '확정합니다. 진행해 주세요.', approve: true });
                }
                playCaptainAction('stamp');
                flashStamp(isDep ? '배포 결재 승인' : '결재 승인 완료', isDep ? 150 : 100);
                pendingApprovals = pendingApprovals.filter(x => x.id !== o.id);
                setTimeout(renderQuestBoard, 950);
              } catch {
                b.disabled = false; b.textContent = '다시 승인';
              }
            }));
            body.querySelectorAll('[data-qb-open]').forEach(b => b.addEventListener('click', () => {
              const oid = b.dataset.qbOpen;
              closeWestModal();
              if (opts.onOpenOrder) opts.onOpenOrder(oid);
            }));
            body.querySelectorAll('[data-qb-npc]').forEach(b => b.addEventListener('click', () => {
              const nid = b.dataset.qbNpc;
              closeWestModal();
              openTalkModal(nid);
            }));
            body.querySelectorAll('[data-qb-seen]').forEach(b => b.addEventListener('click', async () => {
              const nid = b.dataset.qbSeen, oid = b.dataset.qbOid;
              if (opts.onMarkSeen) await opts.onMarkSeen(oid).catch(() => {});
              delete activeQuests[nid];
              updateRpgHud();
              flashStamp('완료 보고 확인', 50);
              setTimeout(renderQuestBoard, 850);
            }));
            body.querySelectorAll('[data-qb-go]').forEach(b => b.addEventListener('click', () => {
              const [t, target] = b.dataset.qbGo.split(':');
              if (t === 'talk') { closeWestModal(); openTalkModal(target); }
              else if (t === 'spar') { closeWestModal(); startSparringMatch(1); }
              else openWestModal(target);
            }));
            body.querySelector('[data-qb-celeb]')?.addEventListener('click', () => {
              closeWestModal();
              danceParty();
            });
          };

          renderQuestBoard();
          return;
        }

        if (kind === 'west_ctrl') {
          const renderVisits = async (forcePost = false) => {
            try {
              const r = await fetch(forcePost ? '/api/visits/report' : '/api/visits/today', forcePost ? { method: 'POST', headers: { 'X-Dashboard': '1' } } : { cache: 'no-store' });
              const d = await r.json();
              const rep = d.report || latestVisits || {};
              if (d.report) latestVisits = d.report;
              const series = Array.isArray(d.series) ? d.series : latestVisitSeries;
              if (Array.isArray(d.series)) latestVisitSeries = d.series;
              const valOf = x => Number(x.delta ?? x.d ?? x.new ?? x.n ?? x.v ?? x.vis ?? 0);
              const maxV = Math.max(1, ...series.map(valOf));
              const barsHtml = series.length ? `<div class="oa-wm-chart">${series.slice(-18).map(x => {
                const v = valOf(x);
                const pct = Math.max(6, Math.round((v / maxV) * 100));
                return `<div class="oa-wm-bar-col" title="${wEsc(x.hm || '')}: ${v}명"><i style="height:${pct}%"></i><span>${wEsc((x.hm || '').slice(0, 2))}</span></div>`;
              }).join('')}</div>` : '';
              const lines = Array.isArray(rep.lines) ? rep.lines : [];
              body.innerHTML = `
                <div class="oa-wm-kpis">
                  <div class="oa-wm-kpi"><small>오늘 방문자</small><b>${Number(rep.vis || 0)}명</b><span>지난 30분 +${Number(rep.d30 || 0)}</span></div>
                  <div class="oa-wm-kpi"><small>페이지 열림</small><b>${Number(rep.pv || 0)}회</b><span>가게 ${Number(rep.shopCount || 0)}곳</span></div>
                  <div class="oa-wm-kpi"><small>외국인 / 모바일</small><b>${Number(rep.foreignPct || 0)}% / ${Number(rep.mobilePct || 0)}%</b><span>${wEsc(rep.hm || '')} 기준</span></div>
                  <div class="oa-wm-kpi"><small>클로드 잔여</small><b>5h ${100 - latestQuota.u5}%</b><span>주간 ${100 - latestQuota.uw}% 남음</span></div>
                </div>
                ${barsHtml}
                <div class="oa-wm-sec-row"><b>📋 최신 방문 보고</b><button type="button" class="oa-wm-btn" data-wm-refresh>🔄 지금 보고해</button></div>
                <ul class="oa-wm-lines">${lines.length ? lines.map(l => `<li>${wEsc(l)}</li>`).join('') : '<li>아직 보고 기록이 없습니다.</li>'}</ul>`;
              body.querySelector('[data-wm-refresh]')?.addEventListener('click', () => { SFX.tap(); renderVisits(true); });
            } catch {
              body.innerHTML = '<div class="oa-wm-empty">방문 기록을 불러오지 못했습니다.</div>';
            }
          };
          renderVisits(false);
          return;
        }

        if (kind === 'west_map') {
          try {
            const r = await fetch('/api/stores', { cache: 'no-store' });
            const d = await r.json();
            const list = Array.isArray(d.stores) ? d.stores : [];
            const fullCnt = list.filter(s => s.kind === 'full').length;
            let filt = 'all', q = '';
            const drawList = () => {
              const filtered = list.filter(s => {
                if (filt === 'full' && s.kind !== 'full') return false;
                if (filt === 'listing' && s.kind === 'full') return false;
                if (q && !(`${s.name || ''} ${s.id || ''} ${s.region || ''}`).toLowerCase().includes(q)) return false;
                return true;
              });
              const box = body.querySelector('[data-wm-stores]');
              if (!box) return;
              box.innerHTML = filtered.slice(0, 60).map(s => {
                const url = s.url || (s.id ? `https://${s.id}.qrmenuasia.com` : '');
                return `<div class="oa-wm-row">
                  <span class="oa-wm-badge ${s.kind === 'full' ? 'full' : ''}">${s.kind === 'full' ? '정식' : '찾기'}</span>
                  <div class="oa-wm-row-txt"><b>${wEsc(s.name || s.id)}</b><small>${wEsc(s.region || s.id || '')}</small></div>
                  ${url ? `<a class="oa-wm-link" href="${wEsc(url)}" target="_blank" rel="noopener">열기 ↗</a>` : ''}
                </div>`;
              }).join('') || '<div class="oa-wm-empty">검색 결과가 없습니다.</div>';
            };
            body.innerHTML = `
              <div class="oa-wm-kpis">
                <div class="oa-wm-kpi"><small>전체 운영</small><b>${list.length}곳</b></div>
                <div class="oa-wm-kpi"><small>정식 계약</small><b>${fullCnt}곳</b></div>
                <div class="oa-wm-kpi"><small>가게 찾기용</small><b>${list.length - fullCnt}곳</b></div>
              </div>
              <div class="oa-wm-toolbar">
                <input type="text" class="oa-wm-inp" placeholder="가게 이름·지역 검색…" data-wm-q>
                <button type="button" class="oa-wm-tab on" data-wf="all">전체</button>
                <button type="button" class="oa-wm-tab" data-wf="full">정식</button>
                <button type="button" class="oa-wm-tab" data-wf="listing">찾기용</button>
              </div>
              <div class="oa-wm-list" data-wm-stores></div>`;
            body.querySelector('[data-wm-q]')?.addEventListener('input', e => { q = e.target.value.trim().toLowerCase(); drawList(); });
            body.querySelectorAll('[data-wf]').forEach(btn => btn.addEventListener('click', () => {
              filt = btn.dataset.wf;
              body.querySelectorAll('[data-wf]').forEach(b => b.classList.toggle('on', b === btn));
              drawList();
            }));
            drawList();
          } catch {
            body.innerHTML = '<div class="oa-wm-empty">가게 목록을 불러오지 못했습니다.</div>';
          }
          return;
        }

        if (kind === 'west_con1') {
          const all = (latestOrders || []).slice(0, 15);
          body.innerHTML = `
            <div class="oa-wm-kpis">
              <div class="oa-wm-kpi"><small>결재·확인 대기</small><b>${pendingApprovals.length}건</b></div>
              <div class="oa-wm-kpi"><small>최근 지시</small><b>${all.length}건</b></div>
            </div>
            <div class="oa-wm-list">${all.length ? all.map(o => {
              const isDep = o.status === 'done' && !o.approval && !o.needAnswer && o.deploy?.length && o.deployState !== 'done' && o.deployState !== 'running';
              const isFix = o.approval || o.needAnswer || o.status === 'wait';
              const tag = isDep ? '<span class="oa-wm-badge dep">배포확인</span>' : isFix ? '<span class="oa-wm-badge fix">확인필요</span>' : `<span class="oa-wm-badge">${wEsc(o.status || '완료')}</span>`;
              return `<div class="oa-wm-row">${tag}<div class="oa-wm-row-txt"><b>${wEsc(o.title || o.text || o.id)}</b><small>${wEsc((o.reply || '').slice(0, 70))}</small></div></div>`;
            }).join('') : '<div class="oa-wm-empty">현재 대기 중인 결재나 지시가 없습니다.</div>'}</div>
            <div class="oa-wm-foot"><button type="button" class="oa-wm-btn" data-wm-claude>💬 비서실장에게 바로 지시하기</button></div>`;
          body.querySelector('[data-wm-claude]')?.addEventListener('click', () => { closeWestModal(); openTalkModal('claude'); });
          return;
        }

        if (kind === 'west_con2') {
          try {
            const r = await fetch('/api/todo', { cache: 'no-store' });
            const d = await r.json();
            const groups = Array.isArray(d.groups) ? d.groups : [];
            const totalItems = groups.reduce((acc, g) => acc + (g.items?.length || 0), 0);
            body.innerHTML = `
              <div class="oa-wm-kpis">
                <div class="oa-wm-kpi"><small>남은 묶음</small><b>${groups.length}묶음</b></div>
                <div class="oa-wm-kpi"><small>세부 항목</small><b>${totalItems}개</b></div>
              </div>
              <div class="oa-wm-list">${groups.slice(0, 30).map(g => `
                <div class="oa-wm-todo-g">
                  <b>${wEsc(g.title || g.shop || '항목')} <small>(${g.items?.length || 0})</small></b>
                  <ul>${(g.items || []).slice(0, 5).map(it => `<li>${wEsc(it)}</li>`).join('')}</ul>
                </div>`).join('') || '<div class="oa-wm-empty">남은 할 일이 없습니다!</div>'}</div>`;
          } catch {
            body.innerHTML = '<div class="oa-wm-empty">할 일 목록을 불러오지 못했습니다.</div>';
          }
          return;
        }

        if (kind === 'west_con3') {
          body.innerHTML = `
            <div class="oa-wm-list">
              <div class="oa-wm-row"><span class="oa-wm-badge full">영업</span><div class="oa-wm-row-txt"><b>QR메뉴판 공식 소개 사이트</b><small>https://qrmenuasia.com</small></div><a class="oa-wm-link" href="https://qrmenuasia.com" target="_blank" rel="noopener">열기 ↗</a></div>
              <div class="oa-wm-row"><span class="oa-wm-badge full">찾기</span><div class="oa-wm-row-txt"><b>베트남 가게 찾기 모음 (stores)</b><small>https://stores.qrmenuasia.com</small></div><a class="oa-wm-link" href="https://stores.qrmenuasia.com" target="_blank" rel="noopener">열기 ↗</a></div>
              <div class="oa-wm-row"><span class="oa-wm-badge">홍보</span><div class="oa-wm-row-txt"><b>유리 SNS·블로그 홍보글 자동 작성</b><small>매장 선택 후 원클릭 지시문 복사</small></div><button type="button" class="oa-wm-btn" data-wm-yuri>유리 호출</button></div>
            </div>`;
          body.querySelector('[data-wm-yuri]')?.addEventListener('click', () => { closeWestModal(); openTalkModal('yuri'); });
          return;
        }

        if (kind === 'west_qr') {
          let storeUrls = {};
          try {
            const r = await fetch('/api/stores', { cache: 'no-store' });
            const d = await r.json();
            for (const s of (d.stores || [])) { if (s.id) storeUrls[s.id] = s.url || `https://${s.id}.qrmenuasia.com`; }
          } catch {}
          const list = imgs.tvStores || [];
          body.innerHTML = `
            <div class="oa-wm-qr-grid">${list.map(st => {
              const url = storeUrls[st.slug] || `https://${st.slug}.qrmenuasia.com`;
              return `<a class="oa-wm-qr-card" href="${wEsc(url)}" target="_blank" rel="noopener">
                <div class="oa-wm-qr-img"><img src="/static/office-anime/assets/tv/${wEsc(st.slug)}.webp?v=tv2" alt="${wEsc(st.name)}"></div>
                <b>${wEsc(st.name)}</b>
                <small>${wEsc(st.sub || '')}</small>
              </a>`;
            }).join('')}</div>`;
          return;
        }
      }
      const WEST_DISPLAYS = [
        { id: 'west_map',   x: -73.5, y: 14.0, stand: [-73.5, 40.5], box: [-83.5,  5.5, -63.5, 22.0], label: '베트남 영업 지도 · 가게 현황 보기', run: () => openWestModal('west_map') },
        { id: 'west_ctrl',  x: -26.5, y: 28.0, stand: [-29.0, 50.5], box: [-40.0, 18.5, -12.0, 39.5], label: '실시간 방문·성과 관제판 보기',   run: () => openWestModal('west_ctrl') },
        { id: 'west_con1',  x: -33.2, y: 38.4, stand: [-33.2, 50.5], box: [-35.8, 36.2, -30.8, 41.0], label: '결재함 확인',                   run: () => openWestModal('west_con1') },
        { id: 'west_con2',  x: -29.0, y: 39.2, stand: [-29.0, 50.5], box: [-30.7, 36.8, -26.8, 41.8], label: '남은 할 일 확인',               run: () => openWestModal('west_con2') },
        { id: 'west_con3',  x: -24.8, y: 40.1, stand: [-24.8, 50.5], box: [-26.7, 37.6, -22.2, 42.6], label: '영업 자료실 보기',              run: () => openWestModal('west_con3') },
        { id: 'west_qr',    x: -69.0, y: 57.5, stand: [-53.0, 76.0], box: [-76.5, 54.0, -60.0, 61.5], label: '정식 QR 메뉴판 12곳 보기',      run: () => openWestModal('west_qr') },
        { id: 'west_craft', x: -77.5, y: 66.0, stand: [-77.5, 88.5], box: [-84.5, 61.5, -70.0, 71.5], label: '수아 공방 열기',                run: () => openWestModal('west_craft') },
      ];
    const lsGet = k => { try { return localStorage.getItem(k) || ''; } catch { return ''; } };
    const lsSet = (k, v) => { try { localStorage.setItem(k, String(v)); } catch {} };
    capStatusEl?.addEventListener('click', e => {
      e.stopPropagation();
      SFX.tap();
      if (pendingApprovals.length && opts.onOpenOrder) {
        opts.onOpenOrder(pendingApprovals[0].id);
      } else if (pendingApprovals.length) {
        openTalkModal('claude');
      } else if (latestOrders.length && opts.onOpenOrder) {
        opts.onOpenOrder(latestOrders[0].id);
      } else {
        setCapRing(!capRingOpen);
      }
    });
    let capRingOpen = false;
    let capRingOrigin = { x: 0, y: 0 };
    function setCapRing(open) {
      if (capRingOpen === open) return;
      capRingOpen = open;
      capRingEl?.classList.toggle('open', open);
      if (open) {
        capRingOrigin = { x: npcs.captain.x, y: npcs.captain.y };
        SFX.tap();
      } else {
        SFX.close();
      }
    }
    capRingEl?.addEventListener('click', e => {
      const btn = e.target.closest('[data-cr]');
      if (!btn) return;
      e.stopPropagation();
      const act = btn.dataset.cr;
      setCapRing(false);
      if (act === 'greet') playCaptainAction('greet');
      else if (act === 'praise') playCaptainAction('praise');
      else if (act === 'stamp') playCaptainAction('stamp');
      else if (act === 'coffee') playCaptainAction('coffee');
      else if (act === 'sit') sitCaptainBack();
      else if (act === 'approval' && pendingApprovals.length) {
        if (opts.onOpenOrder) opts.onOpenOrder(pendingApprovals[0].id);
        else openTalkModal('claude');
      }
      else if (act === 'newshop') {
        openTalkModal('captain');
        const inp = modal.querySelector('input[name="msg"]');
        if (inp) {
          inp.value = '<가게명> 사진 수집기로 올렸어. 가게 찾기용(무동의·무료)으로 새 메뉴판 만들어줘.';
          inp.focus(); inp.setSelectionRange(0, 5);
        }
      }
    });

    const tagEls = {}, bubEls = {}, questEls = {};
    for (const id of Object.keys(CHARS)) {
      tagEls[id] = hud.querySelector(`[data-tag="${id}"]`);
      bubEls[id] = hud.querySelector(`[data-bub="${id}"]`);
      questEls[id] = hud.querySelector(`[data-q="${id}"]`);
    }
    tagEls.captain?.addEventListener('click', e => {
      e.stopPropagation();
      onCaptainTap();
    });
    updateRpgHud();

    const log = m => { if (opts.onLog) opts.onLog(m); };

    // 착석 시 항상 정확한 home 좌표(의자 등받이 sortY 뒤쪽!)로 안착시켜 의자가 등을 완벽하게 가리도록 보장!
    function seatNpc(id) {
      const n = npcs[id], c = CHARS[id];
      if (!n || !c) return;
      n.customSeat = null;
      n.x = c.home[0];
      n.y = c.home[1];
      n.mode = 'idle';
      n.dir = c.facing;
      n.bubble = '';
    }

    // 작업 중(대시보드에서 실제 일하는 중) 직원은 자리에서 움직이지 않음(2026-11-24 캡틴 요청).
    // 예외: 자기 자리로 돌아가는 길, 캡틴이 직접 부른 것(직원 클릭·보고해 = force)
    function busyBlocked(id, pts, force) {
      if (force || !realBusySet.has(id) || id === 'captain') return false;
      const c = CHARS[id], last = pts && pts[pts.length - 1];
      if (c && last && (Math.hypot(last[0] - c.home[0], last[1] - c.home[1]) < 4 ||
        (c.standPos && Math.hypot(last[0] - c.standPos[0], last[1] - c.standPos[1]) < 4))) return false;
      return true;
    }

    // 🚫 캐릭터 겹침 방지(2026-11-30 캡틴 요청 '절대 겹치지 않게', PC·폰 공통)
    // 서 있는 그림 폭 ≈ 2.7칸, 키 ≈ 16칸 → 가로 4.4칸·세로 12칸 안에 두 사람이 있으면 겹침으로 봄
    const SEP_X = 4.4, SEP_Y = 12.0;
    const tooClose = (ax, ay, bx, by) => Math.abs(ax - bx) < SEP_X && Math.abs(ay - by) < SEP_Y;
    function settledPos(o) {
      if (o.customSeat) return [o.customSeat.x, o.customSeat.y];
      if (o.mode === 'conf' && CONF_SEATS[o.id]) return [CONF_SEATS[o.id].x, CONF_SEATS[o.id].y];
      return [o.x, o.y];
    }
    // 지금 서/앉아 있는 자리, 걷는 중이면 가는 곳(경로 끝)을 그 사람 자리로 봄
    function claimedPos(o) {
      if (o.path && o.path.length) return o.path[o.path.length - 1];
      return settledPos(o);
    }
    function spotBlocked(id, x, y) {
      for (const o of Object.values(npcs)) {
        if (o.id === id || o.hidden) continue;
        const p = claimedPos(o);
        if (tooClose(x, y, p[0], p[1])) return true;
      }
      return false;
    }
    const FREE_OFFS = (() => {
      const a = [];
      for (const dx of [0, 5, -5, 10, -10, 15, -15, 20, -20]) for (const dy of [0, 4, -4, 8, -8]) if (dx || dy) a.push([dx, dy]);
      return a.sort((p, q) => Math.hypot(p[0], p[1] * 1.3) - Math.hypot(q[0], q[1] * 1.3));
    })();
    function freeSpotNear(id, x, y) {
      if (!spotBlocked(id, x, y)) return [x, y];
      for (const [dx, dy] of FREE_OFFS) {
        const nx = x + dx, ny = y + dy;
        if (canWalk(nx, ny) && !spotBlocked(id, nx, ny)) return [nx, ny];
      }
      return null;
    }

    function sendPath(id, pts, { bubble = '', bubbleType = '', onArrive = null, force = false, speedMult = 1.0 } = {}) {
      const n = npcs[id];
      if (busyBlocked(id, pts, force)) return false;
      // 가는 곳에 이미 누가 있거나 가는 중이면 바로 옆 빈 바닥으로 목적지를 바꿈(보고 정렬 중엔 정해진 줄 그대로)
      if (!briefingActive && pts && pts.length) {
        const last = pts[pts.length - 1], c = CHARS[id];
        const toOwnDesk = c && c.seat && Math.hypot(last[0] - c.home[0], last[1] - c.home[1]) < 0.6;
        if (!toOwnDesk && spotBlocked(id, last[0], last[1])) {
          const alt = freeSpotNear(id, last[0], last[1]);
          const altPts = alt && findPath(n.x, n.y, alt[0], alt[1]);
          if (altPts && altPts.length) pts = altPts;
        }
      }
      n.path = pts.map(p => [p[0], p[1]]);
      n.pathSpeedMult = speedMult || 1.0;
      n.mode = 'walk';
      n.bubble = bubble;
      n.bubbleType = bubbleType;
      n.onArrive = onArrive;
      return true;
    }

    function serveCoffee() {
      if (briefingActive) return;
      const ins = npcs.inspector, cap = npcs.captain;
      if (!ins || ins.mode === 'walk' || ins.mode === 'emote') return;
      if (realBusySet.has('inspector')) return;
      SFX.coffee();
      log('☕ 운영 감찰관이 커피바에서 커피를 추출해 캡틴께 서빙합니다');
      ins.walkOverride = null;
      walkNpcSafe('inspector', 15.5, 22.0, {
        force: true,
        bubble: '☕ 캡틴 커피 타러 가는 중…',
        onArrive: () => {
          if (briefingActive) return;
          ins.dir = imgs.walk.inspector.brew?.length ? 'back' : 'front';
          ins.mode = 'emote'; ins.emote = imgs.walk.inspector.brew?.length ? 'brew' : 'snack'; ins.emoteLoop = true;
          ins.emoteStart = performance.now() / 1000;
          ins.bubble = '☕ 원두 커피 추출 중…';
          SFX.coffee();
          setTimeout(() => {
            if (briefingActive) return;
            ins.emote = null; ins.emoteLoop = false;
            ins.walkOverride = imgs.walk.inspector.carry?.length ? 'carry' : null;
            sendPath('inspector', safeRoute(ROUTES.cofToCap), {
              bubble: '☕ 캡틴, 커피 가져왔습니다!', bubbleType: 'ok',
              onArrive: () => {
                voice('inspector', 'coffee', 0.1);
                voice('captain', 'thanks', 2.6);
                if (briefingActive) { ins.walkOverride = null; return; }
                ins.walkOverride = null;
                ins.x = 43.0; ins.y = 22.8; // 캡틴 책상 바로 앞 밀착!
                ins.dir = imgs.walk.inspector.serve?.length ? 'east' : 'front';
                ins.mode = 'emote'; ins.emote = imgs.walk.inspector.serve?.length ? 'serve' : 'snack'; ins.emoteLoop = false;
                ins.emoteStart = performance.now() / 1000;
                ins.bubble = '☕ 캡틴, 따뜻한 커피 내려놓았습니다!'; ins.bubbleType = 'ok';
                SFX.coffee();
                setTimeout(() => {
                  cap.bubble = '☕ 고마워요! 잘 마실게요'; cap.bubbleType = 'ok';
                }, 900);
                setTimeout(() => {
                  if (briefingActive) return;
                  ins.emote = null; ins.emoteLoop = false;
                  walkNpcSafe('inspector', CHARS.inspector.home[0], CHARS.inspector.home[1], {
                    bubble: '',
                    onArrive: () => {
                      seatNpc('inspector');
                      setTimeout(() => { if (cap.bubble.includes('고마워요')) cap.bubble = ''; }, 2400);
                    },
                  });
                }, 3100);
              },
            });
          }, 2400);
        },
      });
    }

    function captainWalk() {
      if (briefingActive) return;
      const cap = npcs.captain;
      if (cap.mode === 'walk') return;
      log('🚶 캡틴이 계단·통로를 따라 오른쪽 테라스로 산책');
      walkCaptainSafe(82.0, 19.8, {
        bubble: '잠시 바람 좀 쐬어야지…',
        onArrive: () => {
          cap.mode = 'stand'; cap.dir = 'back'; cap.bubble = '창밖을 바라보는 중…';
          setTimeout(() => {
            walkCaptainSafe(CHARS.captain.home[0], CHARS.captain.home[1], {
              bubble: '',
              onArrive: () => { cap.mode = 'idle'; cap.dir = 'front'; },
            });
          }, 3800);
        },
      });
    }

    function hallChat() {
      if (briefingActive) return;
      const f = npcs.finder, a = npcs.agy;
      if (f.mode === 'walk' || a.mode === 'walk') return;
      if (realBusySet.has('finder') || realBusySet.has('agy')) return;
      let ready = 0;
      log('💬 시각 정보 비서 · 메뉴 검사관 중앙 복도 12프레임 이동 후 업무 수다');
      const talk = () => {
        f.mode = 'stand'; a.mode = 'stand'; f.dir = 'east'; a.dir = 'west';
        f.bubble = '메뉴판 사진 6장 정리 끝났어요! 📷'; f.bubbleType = 'meet';
        setTimeout(() => {
          f.bubble = ''; a.bubble = '좋아요! 가격표 바로 대조할게요 🔍'; a.bubbleType = 'ok';
          setTimeout(() => {
            a.bubble = '';
            sendPath('finder', safeRoute([...ROUTES.finderToHall.slice().reverse(), CHARS.finder.home]), {
              onArrive: () => seatNpc('finder'),
            });
            sendPath('agy', safeRoute([...ROUTES.agyToHall.slice().reverse(), CHARS.agy.home]), {
              onArrive: () => seatNpc('agy'),
            });
          }, 2500);
        }, 2500);
      };
      sendPath('finder', safeRoute(ROUTES.finderToHall), { onArrive: () => { if (++ready === 2) talk(); } });
      sendPath('agy', safeRoute(ROUTES.agyToHall), { onArrive: () => { if (++ready === 2) talk(); } });
    }

    function transConsult() {
      if (briefingActive) return;
      const tr = npcs.translator;
      if (!tr || tr.mode === 'walk') return;
      log('🌐 수석 번역관이 번역 톤 상의를 위해 중앙 복도로 이동');
      sendPath('translator', safeRoute(ROUTES.transToHall), {
        bubble: '🌐 메뉴 번역 톤 상의하러 가는 중…',
        onArrive: () => {
          tr.dir = 'back'; tr.bubble = '💬 베트남어·영어 메뉴 표현 확인 완료!'; tr.bubbleType = 'ok';
          setTimeout(() => {
            sendPath('translator', safeRoute(ROUTES.hallToTrans), {
              bubble: '↩ 통번역 통제실 복귀',
              onArrive: () => { tr.mode = 'idle'; tr.dir = 'front'; tr.bubble = ''; }
            });
          }, 2600);
        }
      });
    }

    function sorterCheck() {
      if (briefingActive) return;
      const sr = npcs.sorter;
      if (!sr || sr.mode === 'walk') return;
      log('📦 선별팀 팀장이 자료 분류 보고를 위해 중앙 복도로 이동');
      sendPath('sorter', safeRoute(ROUTES.sorterToHall), {
        bubble: '📦 메뉴 원본 자료 선별 완료 보고 중…',
        onArrive: () => {
          sr.dir = 'west'; sr.bubble = '✅ 1차 자료 선별 완료! 바로 전달했습니다'; sr.bubbleType = 'ok';
          setTimeout(() => {
            sendPath('sorter', safeRoute(ROUTES.hallToSorter), {
              bubble: '↩ 선별팀 복귀',
              onArrive: () => { sr.mode = 'idle'; sr.dir = 'front'; sr.bubble = ''; }
            });
          }, 2600);
        }
      });
    }

    function inspCheck() {
      if (briefingActive) return;
      const ins = npcs.inspector;
      if (!ins || ins.mode === 'walk') return;
      log('🛡️ 운영 감찰관이 배포 전 교차 검토 보고를 위해 복도로 이동');
      sendPath('inspector', safeRoute(ROUTES.inspToHall), {
        bubble: '🛡️ 배포 전 최종 교차 감찰 진행 중…',
        onArrive: () => {
          ins.dir = 'east'; ins.bubble = '✅ 2차 운영 감찰 이상 없음! 통과입니다'; ins.bubbleType = 'ok';
          setTimeout(() => {
            if (briefingActive) return;
            sendPath('inspector', safeRoute(ROUTES.hallToInsp), {
              bubble: '↩ 감사실 복귀',
              onArrive: () => seatNpc('inspector')
            });
          }, 2600);
        }
      });
    }

    function staffCheck() {
      if (briefingActive || staffingDanceActive) return;
      const st = npcs.staffing;
      if (!st || st.mode === 'walk' || st.mode === 'emote') return;
      log('📅 인력 공급팀 팀장이 주·야간 인력 보고를 위해 복도로 이동');
      sendPath('staffing', safeRoute(ROUTES.staffToHall), {
        bubble: '📅 오늘 주·야간 출근 인력 현황 보고 중…',
        onArrive: () => {
          if (briefingActive || staffingDanceActive) return;
          st.dir = 'back'; st.bubble = '✅ 거래처 14명 배치 완료! 이상 없습니다'; st.bubbleType = 'ok';
          setTimeout(() => {
            if (briefingActive || staffingDanceActive) return;
            sendPath('staffing', safeRoute(ROUTES.hallToStaff), {
              bubble: '↩ 인력 공급팀 복귀',
              onArrive: () => { if (!staffingDanceActive) { st.mode = 'idle'; st.dir = 'front'; st.bubble = ''; } }
            });
          }, 2600);
        }
      });
    }

    function readerCheck() {
      if (briefingActive) return;
      const rd = npcs.reader;
      if (!rd || rd.mode === 'walk') return;
      log('📑 자료 해석 비서가 메뉴판 텍스트 추출 결과를 들고 복도로 이동');
      sendPath('reader', safeRoute(ROUTES.readerToHall), {
        bubble: '📑 메뉴판 원문·가격 데이터 해석 완료!',
        onArrive: () => {
          rd.dir = 'west'; rd.bubble = '✅ JSON 메뉴 데이터 번역팀에 전달했습니다'; rd.bubbleType = 'ok';
          setTimeout(() => {
            if (briefingActive) return;
            sendPath('reader', safeRoute(ROUTES.hallToReader), {
              bubble: '↩ 디지털 메뉴 통제실 복귀',
              onArrive: () => seatNpc('reader')
            });
          }, 2600);
        }
      });
    }

    function auditorCheck() {
      if (briefingActive) return;
      const au = npcs.auditor;
      if (!au || au.mode === 'walk') return;
      log('📊 데이터 감사관이 최종 품질 점검 보고를 위해 복도로 이동');
      sendPath('auditor', safeRoute(ROUTES.auditToHall), {
        bubble: '📊 전 가게 데이터·링크 무결성 최종 감사 중…',
        onArrive: () => {
          au.dir = 'east'; au.bubble = '✅ 최종 데이터 감사 100% 통과! 배포 가능'; au.bubbleType = 'ok';
          setTimeout(() => {
            if (briefingActive) return;
            sendPath('auditor', safeRoute(ROUTES.hallToAudit), {
              bubble: '↩ 감사실 복귀',
              onArrive: () => seatNpc('auditor')
            });
          }, 2600);
        }
      });
    }

    function runDemo() {
      serveCoffee();
      setTimeout(hallChat, 1200);
      setTimeout(transConsult, 2200);
      setTimeout(sorterCheck, 3200);
      setTimeout(inspCheck, 4200);
      setTimeout(staffCheck, 5200);
      setTimeout(readerCheck, 5800);
      setTimeout(auditorCheck, 6200);
      setTimeout(captainWalk, 6800);
    }

    // ---------------------------------------------------------------- 렌더링 (실측 책상 경계 클리핑 + 의자 실루엣 마스크!)
    // ✋ 캡틴·유리 하이파이브(2026-12-04): 두 사람이 한 장에 담긴 48프레임(521×511)을 캡틴 발 위치에 맞춰 얹고, 그동안 개별 그림은 숨김
    const YD2_K = 1.0; // 유리 댄스2 그림 배율(기존 댄스 1.17 기준으로 몸 크기를 맞춤)
    // 상대(partner)마다 그림 묶음이 다름: yuri=highfive, claude(비서실장)=highfive2 (누를 때마다 번갈아)
    const HF_SETS = {
      yuri:   { key: 'highfive',  fps: 12, n: 48, capFootX: 77.5, capFootY: 504, yuriFootX: 412.5, capH: 496, clapAt: 2.3 },
      claude: { key: 'highfive2', fps: 12, n: 48, capFootX: 71.5, capFootY: 523, yuriFootX: 394.1, capH: 496, clapAt: 2.4 },
    };
    let HF = HF_SETS.yuri;
    let hfPartnerId = 'yuri', hfNextPartner = 'yuri';
    let hfState = null; // { start, x, y, sign(+1 유리가 오른쪽, -1 왼쪽) }
    const hfGapPct = () => (HF.yuriFootX - HF.capFootX) * (STAND_H_MALE / HF.capH) / W * 100; // 두 사람 발 사이 간격(화면 가로 %)
    function drawHighFive(t) {
      const st = hfState, frames = imgs.walk.captain?.[HF.key];
      if (!st || !frames?.length) return;
      const idx = Math.min(HF.n - 1, Math.max(0, Math.floor((t - st.start) * HF.fps)));
      const im = frames[idx] || frames.find(f => f && f.naturalWidth);
      if (!im || !im.naturalWidth) return;
      const k = STAND_H_MALE / HF.capH;          // 영상 1px = 화면 k px (캡틴 키를 232에 맞춤)
      const cx = (st.x / 100) * W, cy = (st.y / 100) * H;
      const sh = (x, h) => { ctx.beginPath(); ctx.ellipse(x, cy + 6, 26 * h / 164, 7.5 * h / 164, 0, 0, Math.PI * 2); ctx.fill(); };
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
      sh(cx, standPx('captain')); sh(cx + st.sign * (HF.yuriFootX - HF.capFootX) * k, standPx(hfPartnerId));
      ctx.translate(cx, cy);
      ctx.scale(st.sign, 1);
      ctx.drawImage(im, -HF.capFootX * k, -HF.capFootY * k, im.naturalWidth * k, im.naturalHeight * k);
      ctx.restore();
    }
    const WRITE_DUR = [0.45, 0.32, 0.32, 0.4, 1.3, 0.38, 0.4, 0.35, 0.45, 0.7, 0.5, 0.45];
    const WRITE_TOTAL = WRITE_DUR.reduce((a, b) => a + b, 0);
    const WRITE_SCALE = (226 / 650) * (499 / 214); // = 앉은 그림 목표 높이 / s.h
    const WRITE_CLIP = 0.49;
    function drawNpc(n, t) {
      if (n.hidden) return;
      if (hfState && (n.id === 'captain' || n.id === hfPartnerId)) { if (n.id === 'captain') drawHighFive(t); return; } // 하이파이브 중엔 한 장짜리 그림으로 대신
      const cfg = CHARS[n.id];
      const wset = imgs.walk[n.id];
      if (!wset) return;
      const walking = (n.mode === 'walk');
      let fightKey = (n.fightKind === 'combo3') ? 'combo3' : (n.fightKind === 'baek') ? 'baek' : (n.fightKind === 'combo') ? 'combo' : (n.fightKind === 'punch') ? 'punch' : 'kick'; // 발차기·주먹·화랑/백두산/필살 30단 연계 콤보
      const isChainCombo = (fightKey === 'combo' || fightKey === 'baek' || fightKey === 'combo3');
      const kicking = (n.id === 'captain' && n.kickUntil && t < n.kickUntil && wset[fightKey]?.length);
      const emoting = !kicking && (n.mode === 'emote' && n.emote && wset[n.emote]?.length);
      let fIdx = 0;
      if (kicking) {
        const elapsed = Math.max(0, t - (n.kickStart || 0));
        const fpsK = isChainCombo ? COMBO_FPS : (fightKey === 'punch' ? 6.2 : 5.2);
        if (isChainCombo && n.comboStage) {
          const chain = n.comboChain || [fightKey];
          const maxTotalF = chain.length * COMBO_FRAMES;
          const lastTotalF = Math.min(maxTotalF, comboStageEndF(n.comboStage)) - 1;
          const totalF = Math.min(lastTotalF, Math.floor(elapsed * fpsK));
          const segIdx = Math.min(chain.length - 1, Math.floor(totalF / COMBO_FRAMES));
          const segKey = chain[segIdx];
          if (wset[segKey]?.length) fightKey = segKey;
          fIdx = Math.min(wset[fightKey].length - 1, totalF % COMBO_FRAMES);
        } else {
          const lastF = wset[fightKey].length - 1;
          fIdx = Math.min(lastF, Math.floor(elapsed * fpsK));
        }
      } else if (emoting) {
        const elapsed = Math.max(0, t - (n.emoteStart || 0));
        if (n.id === 'claude' && n.emote === 'dance' && wset.dance?.length === 36) {
          // 127 BPM 전용 BGM(17.35s) 칼박 싱크: 인트로 2.2s(0..5) → 메인 6.6s×2(6..29) → 엔딩 1.95s(30..35)
          if (elapsed < 2.20) {
            fIdx = Math.min(5, Math.floor((elapsed / 2.20) * 6));
          } else if (elapsed < 15.40) {
            const loopPos = ((elapsed - 2.20) % 6.60) / 6.60;
            fIdx = 6 + Math.min(23, Math.floor(loopPos * 24));
          } else {
            fIdx = 30 + Math.min(5, Math.floor(((elapsed - 15.40) / 1.95) * 6));
          }
        } else {
          const eLen = wset[n.emote]?.length || 12;
          if (n.emote === 'yoga') {
            fIdx = Math.floor(elapsed * 3.2) % eLen;
          } else if ((n.id === 'yuri' && n.emote === 'dance2') || ((n.id === 'yuri' || n.id === 'staffing' || n.id === 'translator') && n.emote === 'dance')) {
            // 유리·인력공급팀 댄스 48프레임 = 10.027초 배경음 박자에 1:1 정밀 동기화!
            fIdx = Math.min(eLen - 1, Math.floor(elapsed * (eLen / 10.027)));
          } else if (eLen <= 4) {
            fIdx = Math.floor(elapsed * 1.15) % eLen;
          } else {
            fIdx = n.emoteLoop ? (Math.floor(elapsed * 5.0) % eLen) : Math.min(eLen - 1, Math.floor(elapsed * 4.0));
          }
        }
      } else if (walking) {
        const stride = (n.id === 'captain') ? 1.05 : 1.65;
        fIdx = Math.floor(n.walkDist * stride) % 12;
      }

      const suaIdleStretch = (n.id === 'sua' && !cfg.seat && n.mode === 'idle' && !n.customSeat && !walking && !emoting && wset.stretch?.length === 24 && (t % 12.5) < 5.2);
      const capIdle2 = (n.id === 'captain' && !briefingActive && n.mode === 'stand' && !n.customSeat && !walking && !emoting && !kicking && wset.idle2?.length === 24 && (t % 14.0) < 7.2);
      const yuriCycle = Math.floor(t / 12.0) % 3;
      const yuriPhase = t % 12.0;
      const yuriIdleKey = (n.id === 'yuri' && !briefingActive && (n.mode === 'idle' || n.mode === 'stand') && !n.customSeat && !walking && !emoting && yuriPhase < 7.2)
        ? (yuriCycle === 2 && wset.wait3?.length === 24 ? 'wait3'
          : yuriCycle === 1 && wset.wait2?.length === 24 ? 'wait2'
          : (wset.wait?.length === 24 ? 'wait' : (wset.wait3?.length === 24 ? 'wait3' : (wset.wait2?.length === 24 ? 'wait2' : null))))
        : null;
      if (suaIdleStretch) {
        fIdx = Math.min(23, Math.floor((t % 12.5) * (24 / 5.2)));
      } else if (capIdle2) {
        fIdx = Math.min(23, Math.floor((t % 14.0) * (24 / 7.2)));
      } else if (yuriIdleKey) {
        fIdx = Math.min(23, Math.floor(yuriPhase * (24 / 7.2)));
      }

      let dirKey = 'front', flipX = false;
      if (kicking) {
        dirKey = fightKey;
        flipX = (n.dir === 'west' || n.dir === 'sw' || n.dir === 'nw');
      } else if (emoting) { dirKey = n.emote; flipX = (n.dir === 'west' && !(n.id === 'yuri' && n.emote === 'bow')); }
      else if (suaIdleStretch) { dirKey = 'stretch'; }
      else if (capIdle2) { dirKey = 'idle2'; }
      else if (yuriIdleKey) { dirKey = yuriIdleKey; }
      else if (walking && n.walkOverride && wset[n.walkOverride]?.length) {
        dirKey = n.walkOverride;
        flipX = (n.dir === 'west' || n.dir === 'sw' || n.dir === 'nw');
      }
      else if (n.dir === 'east') { dirKey = 'east'; }
      else if (n.dir === 'west') { dirKey = 'east'; flipX = true; }
      else if (n.dir === 'se' && wset.se?.length) { dirKey = 'se'; }
      else if (n.dir === 'sw' && wset.se?.length) { dirKey = 'se'; flipX = true; }
      else if (n.dir === 'ne' && wset.ne?.length) { dirKey = 'ne'; }
      else if (n.dir === 'nw' && wset.ne?.length) { dirKey = 'ne'; flipX = true; }
      else if (n.dir === 'back') { dirKey = 'back'; }
      else { dirKey = 'front'; }

      let im = wset[dirKey]?.[fIdx] || wset.front?.[0];
      if (!im) return;

      const capSipping = (n.id === 'captain' && n.idleCoffeeSeated && n.mode === 'emote' && n.emote === 'coffee');
      const capStamping = (n.id === 'captain' && n.mode === 'emote' && n.emote === 'stamp' && wset.stamp?.length === 12);
      const isConfSeat = (n.mode === 'conf' && !!CONF_SEATS[n.id]);
      const isCustomSeat = ((n.mode === 'idle' || (n.id === 'captain' && capSipping)) && !!n.customSeat);
      const activeSeat = isCustomSeat ? n.customSeat : (isConfSeat ? CONF_SEATS[n.id] : cfg.seat);
      const activeFacing = isCustomSeat ? (n.customSeat.facing === 'west' ? 'front' : n.customSeat.facing) : (isConfSeat ? CONF_SEATS[n.id].facing : cfg.facing);
      const seated = (n.mode === 'idle' || n.mode === 'work' || isConfSeat || capSipping || capStamping);
      // 전 직원 10명 책상·회의실 맞춤 앉은 포즈 루프 (직원별 위상 분산, 실제 작업 중엔 더 부지런히 전환!)
      let seatPose = false;
      const working = (n.mode === 'idle' || n.mode === 'work') && realBusySet.has(n.id);
      if (capStamping) {
        seatPose = true;
      } else if (isCustomSeat && n.customSeat.pose && wset[n.customSeat.pose]?.length) {
        const arrP = wset[n.customSeat.pose];
        im = arrP[Math.floor(t * 0.72) % arrP.length];
        seatPose = false;
      } else if (seated && !capSipping && activeSeat && wset.seat?.length) {
        const loadedSeats = wset.seat.filter(Boolean);
        if (loadedSeats.length) {
          const cnt = loadedSeats.length;
          const stepSec = (cnt >= 12) ? (working ? 0.24 : 0.38) : (working ? 1.45 : (isConfSeat ? 2.2 : 2.85));
          const phase = Math.abs(activeSeat.x * 0.37) + activeSeat.headTopY * 0.19;
          const k = ((Math.floor((t + phase) / stepSec) % cnt) + cnt) % cnt;
          im = loadedSeats[k];
          seatPose = true;
        }
      }

      if (seated && activeSeat) {
        const s = activeSeat;
        const sx = (s.x / 100) * W;
        const topY = (s.headTopY / 100) * H;
        const clipY = (s.clipY / 100) * H;
        // 작업 중(실제 대시보드 일) = 자판 두드리듯 잔떨림 + 모니터 불빛 + 머리 위 '입력 중…' 점 3개
        const ph = sx * 0.013;
        const bob = working
          ? Math.sin(t * 1.6 + ph) * 0.5 + Math.abs(Math.sin(t * 9.5 + ph)) * 1.1
          : Math.sin(t * 1.8 + sx * 0.01) * 0.85;
        const sway = working ? Math.sin(t * 4.7 + ph) * 0.7 : 0;
        // 새 상반신 앉은 그림: 앞모습은 머리~손끝이 책상 상판에 딱 얹히도록(0.45), 뒷모습은 의자 등받이 높이에 맞춤(0.56)
        const seatScale = (activeFacing === 'back') ? 0.56 : (n.id === 'captain' ? 0.46 : 0.44);
        const targetH = seatPose ? s.h * seatScale : s.h;
        const targetW = targetH * (im.naturalWidth / im.naturalHeight);

        ctx.save();
        // 책상/회의 테이블/소파 앞 테이블 경계선에서 깔끔하게 클리핑 (오른쪽 소파처럼 clipY>=99면 전신 표시!)
        if (!(isCustomSeat && s.clipY >= 99)) {
          ctx.beginPath();
          const maxClip = (seatPose && activeFacing === 'front') ? Math.max(clipY + 14, topY + targetH) : clipY;
          ctx.rect(-W, 0, W * 3, maxClip);
          ctx.clip();
        }
        const drawX = sx - targetW / 2 + (seatPose ? sway * 0.35 : sway);
        const drawY = topY + (seatPose ? bob * 0.45 : bob);
        if (s.tiltDeg) {
          ctx.translate(drawX + targetW / 2, drawY + targetH / 2);
          ctx.rotate(s.tiltDeg * Math.PI / 180);
          ctx.drawImage(im, -targetW / 2, -targetH / 2, targetW, targetH);
        } else {
          ctx.drawImage(im, drawX, drawY, targetW, targetH);
        }
        ctx.restore();
        if (working) {
          // 모니터 불빛(얼굴·책상 쪽이 은은하게 깜빡임)
          const gy = cfg.facing === 'back' ? topY + targetH * 0.05 : topY + targetH * 0.42;
          const a = 0.13 + 0.06 * Math.sin(t * 3.1 + ph) + (Math.sin(t * 13 + ph) > 0.92 ? 0.05 : 0);
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const g = ctx.createRadialGradient(sx, gy, 4, sx, gy, targetH * 0.42);
          g.addColorStop(0, `rgba(125,205,255,${a.toFixed(3)})`);
          g.addColorStop(1, 'rgba(125,205,255,0)');
          ctx.fillStyle = g;
          ctx.fillRect(sx - targetH * 0.45, gy - targetH * 0.45, targetH * 0.9, targetH * 0.9);
          ctx.restore();
          // 머리 위 '입력 중…' 점 3개 (말풍선이 없을 때만)
          if (!n.bubble) {
            const bx = sx, by = topY - 20, r = 5.5;
            ctx.save();
            ctx.fillStyle = 'rgba(12,74,110,0.88)';
            ctx.strokeStyle = 'rgba(56,189,248,0.95)'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.roundRect ? ctx.roundRect(bx - 30, by - 14, 60, 28, 14) : ctx.rect(bx - 30, by - 14, 60, 28);
            ctx.fill(); ctx.stroke();
            for (let i = 0; i < 3; i++) {
              const k = (Math.sin(t * 6 - i * 0.9) + 1) / 2;
              ctx.fillStyle = `rgba(224,242,254,${(0.35 + 0.65 * k).toFixed(2)})`;
              ctx.beginPath(); ctx.arc(bx - 14 + i * 14, by - k * 3, r, 0, Math.PI * 2); ctx.fill();
            }
            ctx.restore();
          }
        }
        return;
      }

      const cx = (n.x / 100) * W;
      const cy = (n.y / 100) * H;
      const targetH = standPx(n.id) * ((kicking && (fightKey === 'combo' || fightKey === 'baek' || fightKey === 'combo3')) ? 1.28 : (n.id === 'sua' && dirKey === 'stretch') ? 1.126 : (n.id === 'yuri' && dirKey === 'yoga') ? 0.74 : (n.id === 'yuri' && dirKey === 'dance') ? 1.17 : (n.id === 'yuri' && dirKey === 'dance2') ? YD2_K : (n.id === 'staffing' && dirKey === 'dance') ? 1.11 : 1.0);
      const sizeK = targetH / 164; // 그림자 크기도 키에 맞춤
      const targetW = targetH * (im.naturalWidth / im.naturalHeight);
      const bob = walking ? Math.sin(n.walkDist * 1.1) * 1.8 : 0;

      // 캡틴에게 공손히 허리 숙여 인사하는 2분할 허리 축 보우(Bow) 모션 (하체·다리는 꼿꼿이 고정, 상체만 허리에서 숙였다 잠깐 멈춘 뒤 복귀!)
      let bowDip = 0;
      if (n.bowStart && n.bowUntil && t >= n.bowStart && t < n.bowUntil) {
        const p = Math.min(1, Math.max(0, (t - n.bowStart) / (n.bowUntil - n.bowStart)));
        const ease = x => x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
        if (p < 0.30) bowDip = ease(p / 0.30);           // 0..30%: 부드럽게 숙임
        else if (p < 0.64) bowDip = 1.0;                 // 30..64%: 정중히 숙인 채 잠깐 멈춤(홀드)
        else bowDip = 1 - ease((p - 0.64) / 0.36);       // 64..100%: 천천히 고개 들며 복귀
      }

      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
      if (n.id === 'yuri' && dirKey === 'yoga') {
        ctx.beginPath(); ctx.ellipse(cx, cy + 4, targetW * 0.44, 9, 0, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.beginPath(); ctx.ellipse(cx, cy + 6, 26 * sizeK, 7.5 * sizeK, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.translate(cx, cy + bob);
      ctx.scale(flipX ? -1 : 1, 1);
      if (bowDip > 0.005) {
        const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
        const waistRatio = 0.48; // 위 48% = 상체(머리~허리), 아래 52% = 하체(골반~구두, 고정!)
        const srcSplit = Math.round(ih * waistRatio);
        const dstUpperH = targetH * waistRatio;
        const dstLowerH = targetH - dstUpperH;
        // 1) 하체(다리·치마/바지·구두): 절대 찌그러지지 않고 꼿꼿이 서 있음
        ctx.drawImage(im, 0, srcSplit, iw, ih - srcSplit, -targetW / 2, -dstLowerH, targetW, dstLowerH);
        // 2) 상체(머리~허리): 허리 축(-dstLowerH)을 기준으로 원근감 있게 앞으로 숙임!
        const upScaleY = 1 - bowDip * 0.36;
        const upScaleX = 1 + bowDip * 0.05;
        const upH = dstUpperH * upScaleY;
        const upW = targetW * upScaleX;
        // 이음매 1.5px 살짝 겹쳐 틈새 0%
        ctx.drawImage(im, 0, 0, iw, srcSplit + 2, -upW / 2, -dstLowerH - upH + 1.5, upW, upH + 1.5);
      } else {
        const footOffset = (n.id === 'yuri' && dirKey === 'dance2') ? targetH * 0.011 : (n.id === 'yuri' && dirKey === 'dance') ? targetH * 0.04 : (n.id === 'staffing' && dirKey === 'dance') ? targetH * 0.013 : 0;
        ctx.drawImage(im, -targetW / 2, -targetH + footOffset, targetW, targetH);
      }
      ctx.restore();
    }

    // ---------------------------------------------------------------- 캡틴 직접 게임 조작 (WASD / 방향키 / 가상 엄지 조이스틱 / 바닥 클릭 / E 착석 + 10초 미조작 자동 커피!)
    const keys = new Set();
    let joyVec = { x: 0, y: 0 };
    let clickRing = null; // { x, y, born }
    let lastCapInput = performance.now() / 1000;
    function touchCaptainInput() {
      lastCapInput = performance.now() / 1000;
      if (hfState) stopHighFive();
      const cap = npcs.captain;
      if (cap && cap.customSeat) {
        if (cap.customSeat.stand) { cap.x = cap.customSeat.stand[0]; cap.y = cap.customSeat.stand[1]; }
        cap.customSeat = null;
        cap.mode = 'stand';
      }
      if (cap && cap.idleCoffee) {
        cap.idleCoffee = false;
        const wasSeated = cap.idleCoffeeSeated;
        cap.idleCoffeeSeated = false;
        if (cap.mode === 'emote' && cap.emote === 'coffee') {
          cap.emote = null; cap.emoteLoop = false; cap.emoteUntil = 0;
          cap.mode = wasSeated ? 'idle' : 'stand';
          if (cap.bubble === '☕ 커피 한 잔 하며 쉬는 중…') cap.bubble = '';
        }
      }
    }

    // 가상 엄지 조이스틱 (볼 모양 드래그 — 모바일 90도 회전 상태에서도 방향 정확 변환!)
    const joyEl = root.querySelector('[data-joy]');
    const joyKnob = root.querySelector('[data-joy-knob]');
    let joyPtr = null;
    const JOY_MAX = 26;
    function updateJoy(clientX, clientY) {
      const r = joyEl.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      let dx = clientX - cx, dy = clientY - cy;
      if (stage.classList.contains('oa-fs-rot')) {
        // 90도 시계방향 회전 시 화면 터치 델타를 회전된 게임 좌표계로 변환
        const rdx = dy, rdy = -dx;
        dx = rdx; dy = rdy;
      }
      const dist = Math.hypot(dx, dy);
      const clamped = Math.min(JOY_MAX, dist);
      const nx = dist > 4 ? (dx / dist) : 0;
      const ny = dist > 4 ? (dy / dist) : 0;
      joyKnob.style.transform = `translate(${nx * clamped}px, ${ny * clamped}px)`;
      joyVec = { x: nx * (clamped / JOY_MAX), y: ny * (clamped / JOY_MAX) };
      if (dist > 4) {
        touchCaptainInput();
        const cap = npcs.captain;
        if (cap.path.length) { cap.path = []; cap.onArrive = null; }
        if (cap.mode === 'emote') { cap.emote = null; cap.emoteLoop = false; cap.mode = 'stand'; }
        if (!(cap.kickUntil && performance.now() / 1000 < cap.kickUntil)) cap.bubble = '';
      }
    }
    function resetJoy() {
      joyPtr = null;
      joyVec = { x: 0, y: 0 };
      joyEl.classList.remove('active');
      joyKnob.style.transform = 'translate(0px, 0px)';
    }
    joyEl.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation();
      joyPtr = e.pointerId;
      joyEl.classList.add('active');
      joyEl.setPointerCapture?.(e.pointerId);
      updateJoy(e.clientX, e.clientY);
    });
    joyEl.addEventListener('pointermove', e => {
      if (joyPtr !== e.pointerId) return;
      e.preventDefault();
      updateJoy(e.clientX, e.clientY);
    });
    joyEl.addEventListener('pointerup', e => { if (joyPtr === e.pointerId) resetJoy(); });
    joyEl.addEventListener('pointercancel', resetJoy);

    // 조이스틱을 누른 채 다른 손가락으로 버튼을 눌러도 먹히게(2026-12-01 캡틴 요청):
    // 폰 브라우저는 두 번째 손가락 터치엔 click을 만들어 주지 않는다(pointerdown·up만 옴). 그래서 두 번째 이후 터치가
    // 같은 버튼 위에서 눌렸다 떼어지면 우리가 직접 click()을 보낸다. 혹시 브라우저가 진짜 click도 보내면 0.6초 안의 것은 버린다.
    const extraDown = new Map();
    let lastSynthClick = { btn: null, t: 0 };
    root.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'touch' || e.isPrimary || !e.target.closest) return;
      const b = e.target.closest('button');
      if (b && !b.disabled && !b.hidden && !b.closest('[data-joy]')) extraDown.set(e.pointerId, b);
    }, true);
    root.addEventListener('pointerup', e => {
      const b = extraDown.get(e.pointerId);
      if (!b) return;
      extraDown.delete(e.pointerId);
      const upBtn = e.target.closest ? e.target.closest('button') : null;
      if (upBtn !== b || b.disabled) return;
      lastSynthClick = { btn: b, t: performance.now() };
      b.click();
    }, true);
    root.addEventListener('pointercancel', e => { extraDown.delete(e.pointerId); }, true);
    root.addEventListener('click', e => {
      if (!e.isTrusted || !e.target.closest) return;
      const b = e.target.closest('button');
      if (b && b === lastSynthClick.btn && performance.now() - lastSynthClick.t < 600) { e.stopImmediatePropagation(); e.preventDefault(); }
    }, true);

    // 사무실 전체 벽·책상·화분·가구 실측 충돌 박스 (2026-11-24 새 배경 실측. 열린 문 아래·위 틈·계단·복도·맨 아래 나무 바닥만 통과)
    // 주의: A* 격자가 1.5% 간격이라 벽 상자는 폭 1.5% 이상으로 둔다(얇으면 격자가 건너뜀).
    // 문짝: 2026-11-24 캡틴 요청으로 모든 방의 문짝 그림·막힘을 지움 — 벽이 끊긴 입구로 드나듦.
    const BLOCKERS = [
      // 상단 창가·커피바·테라스 난간·화분·단상
      { x0:  0.0, y0:  0.0, x1:  8.0, y1: 22.2 }, // 좌측 상단 화분(화분 바닥 21.5까지)
      { x0:  7.8, y0:  0.0, x1: 23.8, y1: 21.2 }, // 커피바 + 정수기(장 바닥선 20.6까지 — 위에 올라선 것처럼 안 보이게)
      { x0: 23.5, y0:  0.0, x1: 36.5, y1: 19.2 }, // 좌측 상단 통유리 창가(정수기~단상 계단 사이 — 창틀 위로 못 올라가게!)
      { x0: 63.5, y0:  0.0, x1: 72.0, y1: 19.2 }, // 우측 상단 통유리 창가(단상 계단~테라스 난간 사이 — 창틀 위로 못 올라가게!)
      { x0: 71.5, y0:  0.0, x1: 100., y1: 19.0 }, // 우측 테라스 난간·신관 연결 통유리 창가(기둥 바닥 18.2까지 — 화분 제거로 신관 복도 완전 개방!)
      { x0: 42.3, y0: 17.2, x1: 58.0, y1: 21.8 }, // 캡틴 대표 책상
      { x0: 36.8, y0: 23.4, x1: 63.2, y1: 27.8 }, // 단상 앞쪽 턱 (좌우 계단으로만 내려오게)
      // 중앙 복도 책상·화분
      { x0: 42.2, y0: 38.0, x1: 58.0, y1: 42.6 }, // 비서실장 책상
      { x0: 28.3, y0: 30.0, x1: 32.2, y1: 41.0 }, // 복도 좌측 화분(잎~화분 바닥 40.4)
      { x0: 68.0, y0: 30.0, x1: 72.2, y1: 41.0 }, // 복도 우측 화분(잎~화분 바닥 40.4)
      // 미디어 관제실(초록): 문짝 아래 틈(y 46~47.4)으로 드나듦
      { x0:  0.0, y0: 22.8, x1: 28.8, y1: 39.6 }, // 윗벽 + 크로마키 뒷벽
      { x0:  0.0, y0: 22.8, x1:  8.6, y1: 49.0 }, // 좌벽 + 카메라 삼각대
      { x0: 27.4, y0: 22.8, x1: 28.8, y1: 46.0 }, // 우측 벽(문짝은 11-24 삭제)
      { x0: 20.8, y0: 36.0, x1: 26.5, y1: 41.8 }, // 우측 조명·휴지통
      { x0:  9.0, y0: 41.0, x1: 19.6, y1: 44.8 }, // 시각 정보 비서 책상
      { x0:  0.0, y0: 47.4, x1: 23.0, y1: 50.5 }, // 초록방 앞벽 + 보라방 윗벽
      // 디지털 메뉴 통제실(빨강): 문짝 아래 틈(y 46~48.4)으로 드나듦
      { x0: 71.6, y0: 22.8, x1: 100., y1: 38.8 }, // 윗벽 + 빨강 뒷벽 + 벽에 붙은 책상 상판(책상 뒤로 못 걷게)
      { x0: 71.6, y0: 22.8, x1: 73.4, y1: 46.0 }, // 좌측 벽(문짝은 11-24 삭제)
      { x0: 74.0, y0: 37.0, x1: 77.2, y1: 43.6 }, // 휴지통
      { x0: 77.6, y0: 38.5, x1: 87.2, y1: 47.6 }, // 좌측 책상·의자
      { x0: 87.6, y0: 38.5, x1: 97.6, y1: 47.6 }, // 우측 책상·의자
      { x0: 96.6, y0: 22.8, x1: 100., y1: 50.0 }, // 우벽 + 화분
      // 감사실(보라): 오른쪽 벽 아래 입구(y 78.3~83.4)로 드나듦(2026-11-24 캡틴 요청으로 복도 쪽 문짝 그림·막힘 삭제)
      { x0:  0.0, y0: 48.2, x1: 23.0, y1: 71.8 }, // 윗벽 + 책장 + 휴지통 + 벽에 붙은 책상 상판
      { x0:  0.0, y0: 48.0, x1:  2.0, y1: 90.0 }, // 좌벽
      { x0: 20.6, y0: 48.2, x1: 22.9, y1: 78.3 }, // 우측 벽
      { x0:  2.6, y0: 71.5, x1: 12.4, y1: 81.9 }, // 좌측 감사 책상·의자
      { x0: 12.6, y0: 71.5, x1: 21.0, y1: 81.9 }, // 우측 감사 책상·의자
      { x0:  0.0, y0: 77.0, x1:  4.4, y1: 84.0 }, // 좌하단 화분
      { x0:  0.0, y0: 83.4, x1: 22.0, y1: 90.0 }, // 앞벽
      // 통번역 통제실(남색): 좌우 벽이 끊긴 입구(y 73~79)로 드나듦
      { x0: 26.2, y0: 48.3, x1: 47.2, y1: 67.2 }, // 윗벽 + 뒷벽 + 화분·책장
      { x0: 29.2, y0: 66.0, x1: 33.4, y1: 69.0 }, // 화분 바닥(68.3)
      { x0: 39.8, y0: 66.0, x1: 44.6, y1: 68.4 }, // 책장 바닥(67.7)
      { x0: 26.2, y0: 48.3, x1: 29.2, y1: 73.0 }, // 좌벽
      { x0: 26.2, y0: 79.0, x1: 28.6, y1: 90.0 }, // 좌측 기둥
      { x0: 27.5, y0: 79.0, x1: 31.8, y1: 85.0 }, // 좌하단 화분
      { x0: 44.6, y0: 48.3, x1: 46.0, y1: 72.6 }, // 우벽
      { x0: 44.2, y0: 79.0, x1: 46.2, y1: 90.0 }, // 우측 기둥
      { x0: 26.2, y0: 84.6, x1: 47.2, y1: 89.8 }, // 앞벽
      { x0: 31.8, y0: 73.6, x1: 42.8, y1: 78.8 }, // 수석 번역관 책상
      // 인력 공급팀(하늘): 좌우 벽이 끊긴 입구(y 72~78.6)로 드나듦
      { x0: 53.6, y0: 48.4, x1: 73.4, y1: 65.4 }, // 윗벽 + 뒷벽
      { x0: 55.6, y0: 65.0, x1: 59.8, y1: 68.6 }, // 좌측 화분
      { x0: 68.6, y0: 65.0, x1: 72.0, y1: 68.6 }, // 휴지통
      { x0: 53.4, y0: 48.4, x1: 55.4, y1: 72.4 }, // 좌벽
      { x0: 54.8, y0: 78.9, x1: 57.0, y1: 85.0 }, // 좌측 기둥
      { x0: 71.8, y0: 48.4, x1: 73.4, y1: 72.0 }, // 우벽
      { x0: 73.0, y0: 78.6, x1: 76.0, y1: 85.0 }, // 우측 기둥
      { x0: 53.4, y0: 84.6, x1: 76.0, y1: 89.8 }, // 앞벽
      { x0: 59.4, y0: 73.6, x1: 69.8, y1: 78.9 }, // 인력 공급팀 책상
      // 선별팀(주황): 하늘방 옆 좁은 통로(x 73.4~76.6) → 왼쪽 벽 아래 입구(y 69~78, 2026-11-24 캡틴 요청으로 문짝 그림·막힘 삭제)
      { x0: 77.0, y0: 48.4, x1: 100., y1: 65.2 }, // 윗벽 + 주황 뒷벽
      { x0: 76.6, y0: 48.4, x1: 78.4, y1: 69.0 }, // 좌벽
      { x0: 80.6, y0: 73.0, x1: 89.8, y1: 78.2 }, // 선별팀 책상
      { x0: 86.8, y0: 64.0, x1: 92.6, y1: 68.6 }, // 포장 기계 테이블
      { x0: 91.6, y0: 48.4, x1: 100., y1: 85.0 }, // 선반·세로 컨베이어·우벽
      { x0: 86.2, y0: 73.6, x1: 100., y1: 84.0 }, // 가로 컨베이어
      { x0: 75.4, y0: 78.4, x1: 79.2, y1: 85.0 }, // 좌하단 화분
      { x0: 74.0, y0: 84.6, x1: 100., y1: 89.8 }, // 앞벽
      // 맨 아래 넓은 나무 바닥(y 89.8~97.5)은 본관~신관(x 2~198) 전부 걸을 수 있음!
      // ---- 오른쪽 4K 신관 (x 100~200): 대회의실·VIP 접견실(상단 창틀 밀착 + 앞쪽 대복도 완전 개방!), 트레이닝·복싱 짐, 직원 휴게실·라운지 ----
      { x0: 100.0, y0:  0.0, x1: 200.0, y1: 16.0 }, // 신관 상단 통유리 창가
      // 대회의실 & VIP 접견실 (앞쪽 전체 y 31.8~48.5 완전 개방 — 사방에서 시원하게 출입!)
      { x0: 123.5, y0: 10.0, x1: 192.5, y1: 19.6 }, // 윗벽 + 대형 스크린 + 화분
      { x0: 121.8, y0: 10.0, x1: 124.8, y1: 30.0 }, // 왼쪽 짧은 벽 (아래쪽 완전 개방!)
      { x0: 190.5, y0: 10.0, x1: 196.0, y1: 30.2 }, // 오른쪽 짧은 벽
      { x0: 138.0, y0: 20.5, x1: 163.5, y1: 31.4 }, // 대회의실 원목 테이블·의자
      { x0: 40.0, y0: 13.6, x1: 42.8, y1: 14.8 }, // 캡틴 왼쪽 디스플레이 받침
      { x0: 57.8, y0: 13.6, x1: 60.4, y1: 14.8 }, // 캡틴 오른쪽 디스플레이 받침
      { x0: 170.0, y0: 16.0, x1: 185.5, y1: 29.5 }, // VIP 가죽 소파·티테이블
      // 트레이닝 · 복싱 짐 (오른쪽 아래 출입구 y 74.5~85.0 활짝 열림!)
      { x0: 100.0, y0: 48.5, x1: 148.0, y1: 65.5 }, // 윗벽 + 거울 + 덤벨 랙 + 샌드백 기둥
      { x0: 100.0, y0: 48.5, x1: 107.0, y1: 88.5 }, // 왼쪽 벽 + 요가매트
      { x0: 100.0, y0: 85.0, x1: 148.0, y1: 88.8 }, // 아래 벽
      { x0: 146.0, y0: 48.5, x1: 148.8, y1: 74.5 }, // 오른쪽 윗벽 (아래쪽 넓은 출입구 개방!)
      { x0: 132.5, y0: 62.0, x1: 142.5, y1: 70.5 }, // 운동 벤치
      { x0: 115.8, y0: 71.5, x1: 119.6, y1: 76.2 }, // 샌드백 하단 바닥 점유 영역
      // 직원 휴게실 · 라운지 (왼쪽 아래 출입구 y 74.5~85.0 활짝 열림!)
      { x0: 152.5, y0: 48.5, x1: 200.0, y1: 67.5 }, // 윗벽 + 스낵바 + 냉장고 + 소파
      { x0: 191.2, y0: 48.5, x1: 200.0, y1: 88.5 }, // 오른쪽 벽 + 소파
      { x0: 152.5, y0: 85.0, x1: 200.0, y1: 88.8 }, // 아래 벽
      { x0: 152.2, y0: 48.5, x1: 154.8, y1: 74.5 }, // 왼쪽 윗벽 (아래쪽 넓은 출입구 개방!)
      { x0: 159.5, y0: 67.0, x1: 171.0, y1: 79.8 }, // 좌측 원형 카페 테이블 (위쪽 소파 y1=67.5와 빈틈없이 밀착 — 테이블·화분 위 보행 원천 차단!)
      { x0: 178.5, y0: 69.8, x1: 188.0, y1: 79.8 }, // 우측 원형 카페 테이블 (상판·화분 차단 + 오른쪽 소파·냉장고 통로 확보)
      // 왼쪽 서관 (x -100~0: 본관과 1:1 가구 비율 축소 배경!)
      { x0: -100.0, y0:  0.0, x1:   0.0, y1: 27.5 }, // 상단 창가·지도 벽면 전체
      { x0: -100.0, y0:  0.0, x1: -91.0, y1: 100.0 }, // 좌측 책장·벽면
      { x0:  -84.0, y0: 26.0, x1: -66.0, y1: 38.5 }, // 베트남 영업 작전 테이블·의자
      { x0:  -46.0, y0: 22.0, x1: -41.0, y1: 40.5 }, // 관제판 왼쪽 화분
      { x0:  -42.0, y0: 14.0, x1: -10.5, y1: 48.0 }, // 실시간 관제 전광판·3개 조작 콘솔 전체
      { x0:  -12.0, y0: 26.0, x1:  -0.5, y1: 50.0 }, // 관제판 오른쪽 화분·우측 벽
      { x0:  -91.0, y0: 51.0, x1: -59.0, y1: 85.0 }, // AI 메뉴판 제작 공방 파티션·QR 선반·수아 책상·의자
      { x0:  -60.5, y0: 61.0, x1: -56.0, y1: 74.0 }, // 공방 우측 모서리 화분
      // (우하단 큰 화분은 배경에서 지워서 막힘 영역도 뺌: 2026-12-01 캡틴 요청)
    ];
    function canWalk(x, y) {
      if (x < -98.0 || x > 198.0 || y < 15.6 || y > 97.5) return false;
      for (const b of BLOCKERS) {
        if (x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1) return false;
      }
      return true;
    }

    // A* 격자 길찾기 (1.5% 간격, 서관+본관+신관 300×100 전체!): 벽·책상·단상 턱·화분을 절대 통과하지 않고 열린 문·계단·복도로만 우회 이동!
    function findPath(sx, sy, tx, ty) {
      const STEP = 1.5;
      const MIN_X = -100;
      const cols = Math.floor(300 / STEP);
      const rows = Math.floor(100 / STEP);
      const toC = v => Math.max(0, Math.min(cols - 1, Math.round((v - MIN_X) / STEP)));
      const toR = v => Math.max(0, Math.min(rows - 1, Math.round(v / STEP)));
      const toX = c => MIN_X + c * STEP;
      const toY = r => r * STEP;

      let sc = toC(sx), sr = toR(sy);
      let tc = toC(tx), tr = toR(ty);

      // 출발점이 책상/의자 안쪽(예: 착석 좌표 home)이면 가장 가까운 이동 가능 바닥 칸에서 출발!
      const snapWalkable = (c0, r0) => {
        if (canWalk(toX(c0), toY(r0))) return [c0, r0];
        for (let rad = 1; rad <= 10; rad++) {
          for (let dr = -rad; dr <= rad; dr++) {
            for (let dc = -rad; dc <= rad; dc++) {
              const nr = r0 + dr, nc = c0 + dc;
              if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && canWalk(toX(nc), toY(nr))) {
                return [nc, nr];
              }
            }
          }
        }
        return null;
      };
      const sSnap = snapWalkable(sc, sr);
      const tSnap = snapWalkable(tc, tr);
      if (!sSnap || !tSnap) return null;
      [sc, sr] = sSnap;
      [tc, tr] = tSnap;

      const key = (c, r) => r * cols + c;
      const startK = key(sc, sr), goalK = key(tc, tr);
      if (startK === goalK) return [[tx, ty]];

      const open = [startK];
      const inOpen = new Uint8Array(cols * rows);
      const closed = new Uint8Array(cols * rows);
      const gScore = new Float32Array(cols * rows).fill(1e9);
      const fScore = new Float32Array(cols * rows).fill(1e9);
      const cameFrom = new Int32Array(cols * rows).fill(-1);
      gScore[startK] = 0;
      fScore[startK] = Math.hypot(tc - sc, tr - sr);
      inOpen[startK] = 1;

      const dirs = [[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.41],[1,-1,1.41],[-1,1,1.41],[-1,-1,1.41]];
      let iter = 0;
      while (open.length && iter++ < 2500) {
        let bestI = 0;
        for (let i = 1; i < open.length; i++) if (fScore[open[i]] < fScore[open[bestI]]) bestI = i;
        const cur = open.splice(bestI, 1)[0];
        inOpen[cur] = 0;
        if (cur === goalK) {
          const pts = [];
          let k = cur;
          while (k !== -1 && k !== startK) {
            pts.push([toX(k % cols), toY(Math.floor(k / cols))]);
            k = cameFrom[k];
          }
          pts.reverse();
          // 경로 단순화 (직선 중간점 제거)
          const clean = [];
          for (let i = 0; i < pts.length; i++) {
            if (i === 0 || i === pts.length - 1) { clean.push(pts[i]); continue; }
            const a = pts[i - 1], b = pts[i], c = pts[i + 1];
            if (Math.abs((b[0] - a[0]) - (c[0] - b[0])) > 0.01 || Math.abs((b[1] - a[1]) - (c[1] - b[1])) > 0.01) {
              clean.push(b);
            }
          }
          return clean.length ? clean : [[tx, ty]];
        }
        closed[cur] = 1;
        const cc = cur % cols, cr = Math.floor(cur / cols);
        for (const [dc, dr, cost] of dirs) {
          const nc = cc + dc, nr = cr + dr;
          if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
          const nk = key(nc, nr);
          if (closed[nk]) continue;
          if (!canWalk(toX(nc), toY(nr))) continue;
          // 대각선 이동 시 코너 뚫기 방지
          if (dc !== 0 && dr !== 0 && (!canWalk(toX(cc + dc), toY(cr)) || !canWalk(toX(cc), toY(cr + dr)))) continue;
          const ng = gScore[cur] + cost;
          if (ng < gScore[nk]) {
            cameFrom[nk] = cur;
            gScore[nk] = ng;
            fScore[nk] = ng + Math.hypot(tc - nc, tr - nr);
            if (!inOpen[nk]) { open.push(nk); inOpen[nk] = 1; }
          }
        }
      }
      return null;
    }

    // 경유점 목록을 A* 길찾기로 이어 붙임: 경유점 사이를 직선으로 가다 벽·문짝을 뚫지 않게 (2026-11-24 새 배경)
    function safeRoute(pts) {
      if (!pts || pts.length < 2) return pts || [];
      const out = [[pts[0][0], pts[0][1]]];
      for (let i = 1; i < pts.length; i++) {
        const [cx, cy] = out[out.length - 1];
        const [tx, ty] = pts[i];
        const seg = findPath(cx, cy, tx, ty);
        if (seg) out.push(...seg);
        if (canWalk(tx, ty) || i === pts.length - 1) out.push([tx, ty]);
      }
      return out;
    }

    const KICK_SPOT = [50.0, 27.0]; // 발차기 시범 자리(단상 앞 바닥, 보고 줄 y29.8보다 조금 위)
    function walkCaptainSafe(tx, ty, opts2 = {}) {
      const cap = npcs.captain;
      const pts = findPath(cap.x, cap.y, tx, ty);
      if (!pts) {
        cap.bubble = '🚫 그쪽은 막혀 있습니다';
        setTimeout(() => { if (cap.bubble === '🚫 그쪽은 막혀 있습니다') cap.bubble = ''; }, 1500);
        return false;
      }
      cap.manualClick = false;
      sendPath('captain', pts, opts2);
      return true;
    }

    function sitCaptainBack() {
      const cap = npcs.captain;
      cap.customSeat = null;
      cap.path = [];
      cap.onArrive = null;
      cap.x = CHARS.captain.home[0];
      cap.y = CHARS.captain.home[1];
      cap.dir = 'front';
      cap.mode = 'idle';
      cap.bubble = '';
      SFX.sit();
      voice('captain', 'sit', 0.15);
      log('🪑 캡틴이 대표 책상 자리에 착석했습니다');
    }

    // 🥊 신관 복싱 짐 인터랙티브 샌드백 물리·타격감·콤보 시스템!
    const BAG = { x0: 115.47, y0: 57.03, x1: 119.19, y1: 74.96, pivotX: 117.33, pivotY: 57.03, cx: 117.33, cy: 74.5 };
    const bagState = { angle: 0, vel: 0, squash: 0, combo: 0, lastHit: 0, shockwaves: [] };
    let shakeAmt = 0;

    function hitPunchingBag(isHeavy = false) {
      const cap = npcs.captain;
      const nowS = performance.now() / 1000;
      if (nowS - bagState.lastHit > 4.2) bagState.combo = 0;
      bagState.combo += 1;
      bagState.lastHit = nowS;
      // 캡틴이 왼쪽에 있으면 오른쪽(+)으로, 오른쪽에 있으면 왼쪽(-)으로 샌드백이 강하게 날아감!
      const pushDir = (cap.x <= BAG.cx) ? 1 : -1;
      bagState.vel += pushDir * (isHeavy ? 7.6 : 4.8);
      bagState.vel = Math.max(-11.5, Math.min(11.5, bagState.vel));
      bagState.squash = isHeavy ? 0.19 : 0.12;
      shakeAmt = Math.max(shakeAmt, isHeavy ? 15 : 8);
      SFX.bagHit(isHeavy);
      // 충격파 링 + 불꽃 파티클 + 콤보 텍스트!
      const hitX = (BAG.cx / 100) * W;
      const hitY = ((isHeavy ? 64.5 : 62.5) / 100) * H;
      bagState.shockwaves.push({ x: hitX, y: hitY, born: performance.now(), heavy: isHeavy });
      const colors = isHeavy ? ['#ef4444', '#f97316', '#facc15', '#ffffff'] : ['#facc15', '#fb923c', '#ffffff'];
      for (let i = 0; i < (isHeavy ? 18 : 11); i++) {
        const ang = (Math.random() * Math.PI * 2);
        const spd = (isHeavy ? 260 : 170) + Math.random() * 240;
        bursts.push({
          x: hitX, y: hitY,
          vx: Math.cos(ang) * spd + pushDir * 120,
          vy: Math.sin(ang) * spd - 90,
          size: (isHeavy ? 5 : 3.5) + Math.random() * 5,
          color: colors[i % colors.length],
          life: 0, max: 0.36 + Math.random() * 0.22,
        });
      }
      const word = isHeavy
        ? (bagState.combo >= 5 ? `⚡ 크리티컬!! ${bagState.combo} HIT!` : `💥 쾅!! ${bagState.combo} HIT!`)
        : (bagState.combo >= 4 ? `🔥 연타! ${bagState.combo} HIT!` : `👊 퍽! ${bagState.combo} HIT`);
      spawnBurst(BAG.cx, 58.0, `${word} +15 EXP`, 15);
    }

    // ---- 화랑(7)·백두산(8)·필살(9) 30단 연계 콤보: 클릭 한 번 = 1단, 연속 클릭 시 10단→20단→30단 자동 연계 (2026-11-30) ----
    const COMBO_FRAMES = 48, COMBO_STAGES = 10, COMBO_MAX_CHAIN = 30, COMBO_FPS = 13.8, COMBO_GRACE = 0.65;
    const isComboAction = a => (a === 'combo' || a === 'baek' || a === 'combo3');
    const comboChainOrder = start => (
      start === 'baek'   ? ['baek', 'combo3', 'combo']
      : start === 'combo3' ? ['combo3', 'combo', 'baek']
      : ['combo', 'baek', 'combo3']
    );
    // 단 k(1..30)가 끝나는 누적 프레임 수 (세그먼트당 48프레임 × 3 = 144프레임)
    const comboStageEndF = k => {
      const seg = Math.floor((k - 1) / COMBO_STAGES);
      const loc = ((k - 1) % COMBO_STAGES) + 1;
      return seg * COMBO_FRAMES + Math.round(COMBO_FRAMES * loc / COMBO_STAGES);
    };
    const comboStageEndT = k => comboStageEndF(k) / COMBO_FPS;
    // 샌드백 타격 시각(각 10단 세그먼트 시작 기준 ms)·강타 여부 — 단마다 한 번
    const COMBO_HITS = [[260, false], [540, true], [840, false], [1140, false], [1440, true], [1740, false], [2060, true], [2380, false], [2720, true], [3100, true]];
    function setComboStage(cap, action, stage) {
      const from = cap.comboStage || 0;
      const to = Math.min(COMBO_MAX_CHAIN, stage);
      if (!cap.comboChain) cap.comboChain = comboChainOrder(action);
      cap.fightKind = cap.comboChain[Math.min(2, Math.floor((to - 1) / COMBO_STAGES))];
      cap.comboStage = to;
      cap.kickUntil = cap.kickStart + comboStageEndT(to) + COMBO_GRACE;
      const nowS = performance.now() / 1000;
      const segDurS = COMBO_FRAMES / COMBO_FPS;
      for (let k = from + 1; k <= to; k++) {
        const seg = Math.floor((k - 1) / COMBO_STAGES);
        const loc = (k - 1) % COMBO_STAGES;
        const [ms, heavy] = COMBO_HITS[loc];
        const delay = Math.max(0, cap.kickStart + seg * segDurS + ms / 1000 - nowS);
        if (Math.hypot(cap.x - BAG.cx, cap.y - BAG.cy) < 11.5) {
          setTimeout(() => {
            if (cap.comboStage >= k && Math.hypot(npcs.captain.x - BAG.cx, npcs.captain.y - BAG.cy) < 13.5) hitPunchingBag(heavy || k === 20 || k === 30);
          }, delay * 1000);
        } else {
          noiseBurst(0.08, (k % 10 === 0) ? 0.08 : 0.055, delay);
        }
      }
      navigator.vibrate?.(to >= 30 ? [25, 35, 35, 35, 55] : (to % 10 === 0 ? [15, 40, 35] : 15));
      if (to >= 10 && from < 10) {
        setTimeout(() => spawnBurst(npcs.captain.x, npcs.captain.y - 4, '🔥 10단 콤보!! +80 EXP', 80), Math.max(0, (cap.kickStart + comboStageEndT(10) - nowS) * 1000));
      }
      if (to >= 20 && from < 20) {
        setTimeout(() => spawnBurst(npcs.captain.x, npcs.captain.y - 4, '⚡ 20단 하이퍼 콤보!! +150 EXP', 150), Math.max(0, (cap.kickStart + comboStageEndT(20) - nowS) * 1000));
      }
      if (to >= 30 && from < 30) {
        setTimeout(() => spawnBurst(npcs.captain.x, npcs.captain.y - 4, '👑 전설의 30단 울트라 콤보!! +300 EXP', 300), Math.max(0, (cap.kickStart + comboStageEndT(30) - nowS) * 1000));
      }
    }
    function playCaptainAction(action) {
      touchCaptainInput();
      const cap = npcs.captain;
      // 발차기·주먹·10단~30단 콤보는 다리가 책상에 가려지므로, 대표석(의자)에 있으면 단상 앞 바닥으로 걸어 나온 뒤 시전한다
      if (action === 'kick' || action === 'punch' || isComboAction(action)) {
        const isPunch = action === 'punch';
        const isCombo = isComboAction(action);
        // 말풍선 없음(캡틴 지시 2026-11-28) — 동작 애니메이션·효과음·샌드백 타격만
        // 30단 연계 콤보 = 연속 클릭: 7/8/9 아무 콤보 버튼이나 연속으로 누르면 1단→10단→20단→30단까지 끊김 없이 연계!
        if (cap._comboWalk && !(cap.path.length && cap.onArrive)) cap._comboWalk = null;
        if (isCombo && cap._comboWalk) {
          cap._comboWalk.n = Math.min(COMBO_MAX_CHAIN, cap._comboWalk.n + 1);
          return;
        }
        const nowS = performance.now() / 1000;
        if (isCombo && isComboAction(cap.fightKind) && cap.kickUntil && nowS < cap.kickUntil && (cap.comboStage || 0) > 0) {
          if (cap.comboStage >= COMBO_MAX_CHAIN) return;
          const curEnd = comboStageEndT(cap.comboStage);
          // 그 단이 이미 끝나 멈춰 있던 중이면, 멈춘 자리부터 이어서 재생
          if (nowS - cap.kickStart > curEnd) cap.kickStart = nowS - curEnd;
          setComboStage(cap, action, cap.comboStage + 1);
          return;
        }
        // 캡틴 이동 중 발차기·주먹·콤보 지원! 앉아 있을 때만 대표석 앞으로 나온 뒤 동작, 서 있거나 이동 중이면 멈추지 않고 바로 동작!
        if (!cap._kickWalked && cap.mode === 'idle' &&
            Math.hypot(cap.x - CHARS.captain.home[0], cap.y - CHARS.captain.home[1]) < 4.0) {
          if (isCombo) cap._comboWalk = { action, n: 1 };
          const ok = walkCaptainSafe(KICK_SPOT[0], KICK_SPOT[1], {
            onArrive: () => {
              const want = cap._comboWalk ? cap._comboWalk.n : 1;
              cap._comboWalk = null;
              cap._kickWalked = true; cap.dir = 'east'; playCaptainAction(action); cap._kickWalked = false;
              if (isCombo && want > 1) setComboStage(cap, action, want);
            },
          });
          if (ok) return;
          cap._comboWalk = null;
        }
        const nearBag = Math.hypot(cap.x - BAG.cx, cap.y - BAG.cy) < 11.5;
        if (nearBag) {
          cap.dir = (cap.x <= BAG.cx) ? 'east' : 'west';
        }
        cap.fightKind = action;
        cap.kickStart = nowS;
        if (cap.mode === 'idle') cap.mode = 'stand';
        if (isCombo) {
          cap.comboStage = 0;
          cap.comboChain = comboChainOrder(action);
          setComboStage(cap, action, 1);
          log(action === 'combo3' ? '👑 캡틴이 신형 필살 격투 콤보를 시작했습니다 (연속 입력 시 30단 연계!)'
            : action === 'baek' ? '⚡ 캡틴이 백두산 태권도 콤보를 시작했습니다 (연속 입력 시 30단 연계!)'
            : '🔥 캡틴이 화랑 태권도 콤보를 시작했습니다 (연속 입력 시 30단 연계!)');
          return;
        }
        cap.comboStage = 0;
        cap.kickUntil = nowS + (isPunch ? 2.55 : 2.35);
        if (nearBag) {
          const timings = isPunch ? [[220, false], [680, false], [1180, true]] : [[280, true], [920, true]];
          timings.forEach(([ms, heavy]) => setTimeout(() => {
            if (Math.hypot(npcs.captain.x - BAG.cx, npcs.captain.y - BAG.cy) < 13.5) hitPunchingBag(heavy);
          }, ms));
        } else {
          if (isPunch) SFX.punch(); else SFX.kick();
          spawnBurst(cap.x, cap.y - 4, isPunch ? '👊 퍽!' : '🥋 얍!', 0);
        }
        log(nearBag ? `🥊 캡틴이 복싱 짐 샌드백을 ${isPunch ? '연속 펀치로' : '강력한 발차기로'} 타격했습니다!` : (isPunch ? '👊 캡틴이 주먹 격투(잽·스트레이트·훅·어퍼컷) 연속 공격을 시전했습니다' : '🥋 캡틴이 이동 중 태권도 발차기를 시전했습니다'));
        return;
      }
      cap.path = [];
      cap.onArrive = null;
      cap.mode = 'emote';
      cap.emote = action;
      cap.emoteStart = performance.now() / 1000;
      cap.emoteUntil = cap.emoteStart + 3.4;
      cap.dir = 'front';
      if (action === 'greet') {
        SFX.greet();
        voice('captain', 'greet');
        // 직원 대답은 한 명만(비서실장) — 다 같이 말하면 시끄러움
        voice('claude', 'greet', 1.7);
        cap.bubble = '👋 모두 수고 많습니다! 진행합시다';
        cap.bubbleType = 'ok';
        log('👋 캡틴이 직원들에게 인사·지시 모션을 취했습니다');
      } else if (action === 'coffee') {
        SFX.coffee();
        voice('captain', 'coffee', 0.2);
        cap.bubble = '☕ 커피 한 잔 하며 상황 점검 중…';
        cap.bubbleType = '';
        log('☕ 캡틴이 커피를 마시며 잠시 휴식 중입니다');
      } else if (action === 'praise') {
        // 캡틴이 대표석에 앉아 있으면 책상 앞으로 걸어 나온 뒤 칭찬·박수·엄지척!
        if (!cap._praiseWalked && Math.hypot(cap.x - CHARS.captain.home[0], cap.y - CHARS.captain.home[1]) < 4.0) {
          cap.mode = 'stand'; cap.emote = null;
          const ok = walkCaptainSafe(KICK_SPOT[0], KICK_SPOT[1], {
            bubble: '👏 수고한 직원 칭찬하러 가는 중…',
            onArrive: () => { cap._praiseWalked = true; playCaptainAction('praise'); cap._praiseWalked = false; },
          });
          if (ok) return;
        }
        cap.emoteUntil = cap.emoteStart + 3.2;
        SFX.praise();
        voice('captain', 'nice');
        cap.bubble = '👍 오, 잘했어! 아주 깔끔하네!';
        cap.bubbleType = 'ok';
        spawnBurst(cap.x, cap.y - 5, '👏 칭찬 +30 EXP', 30);
        // 가장 가까운 직원 찾아 기뻐하는 반응 + 하트 파티클!
        let near = null, minD = Infinity;
        for (const [sid, sn] of Object.entries(npcs)) {
          if (sid === 'captain') continue;
          const d = Math.hypot(sn.x - cap.x, sn.y - cap.y);
          if (d < minD) { minD = d; near = sn; }
        }
        if (near) {
          const prevBub = near.bubble;
          near.bubble = '💖 감사합니다 캡틴! 더 열심히 하겠습니다!';
          near.bubbleType = 'meet';
          voice(near.id, 'done', 0.4);
          spawnBurst(near.x, near.y - 4, '💖 기쁨 +30 EXP', 30);
          setTimeout(() => { if (near.bubble.startsWith('💖 감사합니다')) near.bubble = prevBub || ''; }, 3600);
        }
        log('👏 캡틴이 직원을 칭찬하며 박수·엄지척을 보냈습니다');
      } else if (action === 'stamp') {
        // 캡틴 대표석 결재 도장 쾅! 모션 + 화면 황금 스탬프 오버레이
        cap.x = CHARS.captain.home[0];
        cap.y = CHARS.captain.home[1];
        cap.emoteUntil = cap.emoteStart + 3.0;
        cap.bubble = '🖋️ 좋아, 그대로 확정하고 진행해!';
        cap.bubbleType = 'meet';
        voice('captain', 'approve');
        setTimeout(() => {
          SFX.stamp();
          spawnBurst(50.0, 14.0, '✅ 결재 완료! +50 EXP', 50);
          if (stampFxEl) {
            stampFxEl.hidden = false;
            stampFxEl.classList.remove('pop');
            void stampFxEl.offsetWidth;
            stampFxEl.classList.add('pop');
            setTimeout(() => { stampFxEl.hidden = true; stampFxEl.classList.remove('pop'); }, 1850);
          }
        }, 950);
        setTimeout(() => {
          if (cap.mode === 'emote' && cap.emote === 'stamp') {
            cap.emote = null; cap.mode = 'idle'; cap.bubble = '';
          }
        }, 3050);
        log('🖋️ 캡틴이 대표석에서 결재 도장을 쾅! 찍었습니다');
      }
    }

    window.addEventListener('keydown', e => {
      // 어떤 입력창(채팅·지시·결재·검색)이든 포커스됐거나 대화창/상세패널이 열려 있거나 한글 조합 중이면 게임 조작 키 완전 차단!
      const ae = document.activeElement;
      const isTyping = e.isComposing || e.ctrlKey || e.metaKey || e.altKey ||
        (e.target && e.target.closest && e.target.closest('input, textarea, select, [contenteditable="true"]')) ||
        (ae && ae.closest && ae.closest('input, textarea, select, [contenteditable="true"]')) ||
        !modalBack.hidden ||
        !!document.querySelector('#panel[aria-hidden="false"]');
      if (isTyping) { keys.clear(); return; }

      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(k)) {
        e.preventDefault();
        touchCaptainInput();
        keys.add(k);
        const cap = npcs.captain;
        if (cap.path.length) { cap.path = []; cap.onArrive = null; }
        if (cap.mode === 'emote') { cap.emote = null; cap.emoteLoop = false; cap.mode = 'stand'; }
        if (!(cap.kickUntil && performance.now() / 1000 < cap.kickUntil)) cap.bubble = '';
      } else if (k === 'e') {
        e.preventDefault();
        sitCaptainBack();
      } else if (k === '1') {
        e.preventDefault();
        playCaptainAction('greet');
      } else if (k === '2') {
        e.preventDefault();
        if (!e.repeat) toggleYuriYoga(); // 꾹 누름 자동 반복으로 시작·종료가 번갈아 도는 것 방지
      } else if (k === '3' || k === ' ') {
        e.preventDefault();
        playCaptainAction('kick');
      } else if (k === '4') {
        e.preventDefault();
        playCaptainAction('punch');
      } else if (k === '5') {
        e.preventDefault();
        playCaptainAction('praise');
      } else if (k === '6') {
        e.preventDefault();
        playCaptainAction('stamp');
      } else if (k === '7') {
        e.preventDefault();
        if (!e.repeat) playCaptainAction('combo'); // 누를 때마다 1단씩(꾹 누름 자동 반복은 세지 않음)
      } else if (k === '8') {
        e.preventDefault();
        if (!e.repeat) playCaptainAction('baek'); // 누를 때마다 1단씩(연속 30단 연계)
      } else if (k === '9') {
        e.preventDefault();
        if (!e.repeat) playCaptainAction('combo3'); // 신형 필살 10단 콤보(연속 30단 연계)
      } else if (k === 'f' && nearActions.length) {
        e.preventDefault();
        if (nearOpen) runNearAction(0); else { nearOpen = true; SFX.tap(); } // 처음 F = 선택창 열기, 한 번 더 = 첫 번째 실행
      }
    });
    window.addEventListener('keyup', e => {
      keys.delete(e.key.toLowerCase());
    });
    window.addEventListener('blur', () => keys.clear());

    // 8방향(캡틴: se/sw/ne/nw 포함) · 4방향(직원) 벡터 → 방향 변환
    function vecToDir(dx, dy, has8) {
      if (has8) {
        const deg = Math.atan2(dy, dx) * 180 / Math.PI;
        if (deg >= -22.5 && deg < 22.5) return 'east';
        if (deg >= 22.5 && deg < 67.5) return 'se';
        if (deg >= 67.5 && deg < 112.5) return 'front';
        if (deg >= 112.5 && deg < 157.5) return 'sw';
        if (deg >= 157.5 || deg < -157.5) return 'west';
        if (deg >= -157.5 && deg < -112.5) return 'nw';
        if (deg >= -112.5 && deg < -67.5) return 'back';
        return 'ne';
      }
      return Math.abs(dy) > Math.abs(dx) * 1.15 ? (dy < 0 ? 'back' : 'front') : (dx >= 0 ? 'east' : 'west');
    }

    let last = performance.now();
    function tick(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = now / 1000;

      // 캡틴 키보드 + 가상 엄지 조이스틱 실시간 게임 조작
      const cap = npcs.captain;
      let kx = joyVec.x, ky = joyVec.y;
      if (keys.has('arrowleft')  || keys.has('a')) kx -= 1;
      if (keys.has('arrowright') || keys.has('d')) kx += 1;
      if (keys.has('arrowup')    || keys.has('w')) ky -= 1;
      if (keys.has('arrowdown')  || keys.has('s')) ky += 1;
      if (Math.hypot(kx, ky) > 0.12) {
        touchCaptainInput();
        const len = Math.max(1, Math.hypot(kx, ky));
        const spd = 8.2 * dt;
        const nx = cap.x + (kx / len) * spd;
        const ny = cap.y + (ky / len) * spd * 1.15;
        let moved = false;
        // 사람은 캡틴을 막지 않음: 캡틴은 벽·가구만 막히고, 앞에 서 있는 직원이 옆으로 비켜 줌(2026-11-30)
        if (canWalk(nx, cap.y)) { cap.x = nx; moved = true; }
        if (canWalk(cap.x, ny)) { cap.y = ny; moved = true; }
        if (moved) capMakeWay(kx / len, (ky / len) * 1.15);
        cap.mode = 'walk';
        if (moved) cap.walkDist += spd;
        cap.dir = vecToDir(kx, ky, true);
      } else if (cap.mode === 'emote' && t >= (cap.emoteUntil || 0)) {
        cap.emote = null; cap.emoteLoop = false;
        cap.bubble = '';
        cap.mode = (Math.hypot(cap.x - CHARS.captain.home[0], cap.y - CHARS.captain.home[1]) < 2.0) ? 'idle' : 'stand';
      } else if (!cap.path.length && cap.mode === 'walk') {
        // 키를 떼면 그 자리에 자연스럽게 서서 대기 (의자로 텔레포트하지 않음!)
        cap.mode = 'stand';
      } else if (!briefingActive && modalBack.hidden && !cap.path.length && !cap.customSeat &&
                 !(cap.kickUntil && t < cap.kickUntil) &&
                 cap.mode === 'stand' && // 2026-12-01 캡틴 요청: 앉아 있을 땐 자동 커피 안 마심(서 있을 때만)
                 (t - lastCapInput >= 10.0)) {
        // 서 있는 캡틴이 10초 이상 미조작이면 커피 마시기 무한 루프 (조작할 때까지 유지!)
        cap.idleCoffee = true;
        cap.idleCoffeeSeated = (cap.mode === 'idle');
        cap.mode = 'emote';
        cap.emote = 'coffee';
        cap.emoteLoop = true;
        cap.emoteStart = t;
        cap.emoteUntil = Infinity;
        cap.dir = 'front';
        cap.bubble = '☕ 커피 한 잔 하며 쉬는 중…';
        cap.bubbleType = '';
      }

      for (const n of Object.values(npcs)) {
        if (!n.path.length) continue;
        const [tx, ty] = n.path[0];
        const dx = tx - n.x, dy = ty - n.y;
        const dist = Math.hypot(dx, dy);
        let effSpeed = n.speed * ((briefingActive && n.id === 'sua') ? 1.75 : (n.pathSpeedMult || 1.0));
        if (n.id === 'yuri' && !briefingActive && npcs.captain) {
          // 유리 걸음(2026-12-01 캡틴 요청): 평소엔 보통 걸음. 캡틴이 지금 이 순간 빠른 걸음으로 가는 중일 때만 따라 빠르게 걷고,
          // 캡틴이 멈추거나 보통 걸음으로 바뀌면(길 도중에 서도) 바로 보통 걸음으로 돌아온다. (예전엔 출발할 때 정한 빠른 속도를 도착까지 유지했음)
          const cap = npcs.captain;
          const capFast = cap.mode === 'walk' && cap.path.length > 0 && (cap.pathSpeedMult || 1.0) > 1.1;
          effSpeed = capFast
            ? Math.max(n.speed * (n.pathSpeedMult || 1.0), cap.speed * cap.pathSpeedMult * 1.04)
            : n.speed;
        }
        const step = effSpeed * dt;
        if (dist <= step + 0.2) {
          n.walkDist += dist;
          n.x = tx; n.y = ty; n.path.shift();
          if (!n.path.length) {
            n.pathSpeedMult = 1.0;
            if (n.onArrive) { const cb = n.onArrive; n.onArrive = null; cb(); }
            else if (n.id === 'captain') { n.mode = 'stand'; }
          }
        } else {
          const nx = n.x + (dx / dist) * step;
          const ny = n.y + (dy / dist) * step;
          // 캡틴 바닥 클릭 이동 시 벽·책상·화분 충돌 감지! 막히면 미끄러지거나 앞에서 정지
          if (n.id === 'captain' && n.manualClick) {
            let moved = false;
            if (canWalk(nx, n.y)) { n.x = nx; moved = true; }
            if (canWalk(n.x, ny)) { n.y = ny; moved = true; }
            if (!moved) { n.path = []; n.manualClick = false; n.mode = 'stand'; continue; }
          } else {
            n.x = nx; n.y = ny;
          }
          n.walkDist += step;
          const has8 = (n.id === 'captain' || n.id === 'inspector' || n.id === 'reader');
          n.dir = vecToDir(dx, dy, has8);
        }
      }

      // 🥊 샌드백 물리 진자 흔들림 & 화면 반동 셰이크 업데이트
      bagState.vel += (-36 * bagState.angle - 4.8 * bagState.vel) * dt;
      bagState.angle += bagState.vel * dt;
      if (Math.abs(bagState.angle) < 0.0005 && Math.abs(bagState.vel) < 0.002) { bagState.angle = 0; bagState.vel = 0; }
      bagState.squash *= Math.pow(0.008, dt);
      shakeAmt *= Math.pow(0.0004, dt);
      if (shakeAmt < 0.25) shakeAmt = 0;
      if (wingBtn) {
        const inRight = cap.x >= 100;
        const lbl = inRight ? '🏢 본관 복귀' : '🥊 신관·복싱짐';
        if (wingBtn.textContent !== lbl) wingBtn.textContent = lbl;
      }
      if (westBtn) {
        const inLeft = cap.x < 0;
        const lbl = inLeft ? '🏢 본관 복귀' : '🗺️ 서관·관제실';
        if (westBtn.textContent !== lbl) westBtn.textContent = lbl;
      }

      // 캡틴 중심 부드러운 게임 카메라 추적 (서관 -100~0 + 본관 0~100 + 신관 100~200 확장 월드!)
      // 보고 중(2026-11-24 캡틴 요청)엔 전체 보기 대신 캡틴 단상 앞(직원 줄 y=29.8·비서실장 단상 포함)을 2.4배로 비춤
      if (camEl) {
        const targetZ = briefingActive ? 2.4 : (camMode === 'follow' ? 1.85 : 1.0);
        const targetFx = briefingActive ? 50 : (camMode === 'overview' ? (cap.x >= 100 ? 150 : cap.x < 0 ? -50 : 50) : cap.x);
        const targetFy = briefingActive ? 21 : Math.max(10, Math.min(90, cap.y - 2));
        const k = Math.min(1, dt * 6.5);
        cam.z += (targetZ - cam.z) * k;
        cam.fx += (targetFx - cam.fx) * k;
        cam.fy += (targetFy - cam.fy) * k;
        const tx = Math.max(100 - 200 * cam.z, Math.min(100 * cam.z, 50 - cam.fx * cam.z));
        const ty = Math.max(100 - 100 * cam.z, Math.min(0, 50 - cam.fy * cam.z));
        cam.tx = tx; cam.ty = ty;
        // 2026-11-29 캡틴: 전체 보기(보고 중 아님)일 땐 그림을 위에 붙여 캡틴 자리(상단)가 보이게 (v2.css .oa-cam-top)
        const ovTop = camMode === 'overview' && !briefingActive;
        if (stage && stage.classList.contains('oa-cam-top') !== ovTop) stage.classList.toggle('oa-cam-top', ovTop);
        camEl.style.transform = `translate(${tx.toFixed(2)}%, ${ty.toFixed(2)}%) scale(${cam.z.toFixed(4)})`;
      }
      if (now - resCheckAt > 500) { resCheckAt = now; updateCanvasRes(); }
      {
        const s = canvas.width / W, z = cam.z || 1;
        const shX = shakeAmt ? (Math.random() * 2 - 1) * shakeAmt : 0;
        const shY = shakeAmt ? (Math.random() * 2 - 1) * shakeAmt * 0.6 : 0;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.setTransform(s * z, 0, 0, s * z, (cam.tx || 0) / 100 * W * s + shX, (cam.ty || 0) / 100 * H * s + shY);
      }
      // 화면에 보이는 세로 띠(월드 x)만 계산 → 안 보이는 서관/본관/신관 배경은 그리지 않음(폰 메모리·속도)
      const viewX0 = -((cam.tx || 0) / 100) * W / (cam.z || 1) - 40;
      const viewX1 = viewX0 + W / (cam.z || 1) + 80;
      if (imgs.bgLeft && viewX0 < 0) {
        ctx.drawImage(imgs.bgLeft, -W, 0, W, H);
        // 🗺️ 왼쪽 서관 5대 실시간 디스플레이 (0도 직각 수평 정밀 정렬!)
        const pulse = 0.55 + 0.45 * Math.sin(t * 4.2);
        // ① 왼쪽 위 대형 베트남 영업 지도: 실제 베트남·한국 전술 지도 이미지 + 6개 거점 레이더 깜빡임!
        {
          const sx = (-83.15 / 100) * W, sy = (6.30 / 100) * H;
          const sw = (19.35 / 100) * W, sh = (15.15 / 100) * H;
          ctx.save();
          ctx.beginPath(); ctx.roundRect(sx, sy, sw, sh, 2); ctx.clip();
          if (imgs.westMap && imgs.westMap.naturalWidth) {
            ctx.drawImage(imgs.westMap, sx, sy, sw, sh);
          }
          // 상단 슬림 LIVE 배지
          ctx.fillStyle = 'rgba(4,16,38,0.72)';
          ctx.beginPath(); ctx.roundRect(sx + 5, sy + 4, sw - 10, 14, 3.5); ctx.fill();
          ctx.fillStyle = `rgba(52,211,153,${pulse.toFixed(2)})`;
          ctx.beginPath(); ctx.arc(sx + 13, sy + 11, 2.3, 0, Math.PI * 2); ctx.fill();
          ctx.font = '800 8px "Malgun Gothic", sans-serif';
          ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
          ctx.fillStyle = '#fde047';
          ctx.fillText(`LIVE · 베트남 ${totalStoresCount || 207}곳`, sx + 19, sy + 11.4);
          ctx.textAlign = 'right'; ctx.fillStyle = '#7dd3fc';
          ctx.fillText(`정식 ${imgs.tvStores?.length || 12}`, sx + sw - 10, sy + 11.4);
          // 실제 지형 기준 하노이·박닌·다낭·꽝응아이·호찌민·한국(경산) 레이더 깜빡임 핀 + 도시 라벨!
          const cities = [
            { u: 0.378, v: 0.432, name: '하노이',  col: '#38bdf8', lx: -22, ly: -5 },
            { u: 0.396, v: 0.425, name: '박닌',    col: '#facc15', lx:  19, ly:  6 },
            { u: 0.406, v: 0.558, name: '다낭',    col: '#34d399', lx:  19, ly: -1 },
            { u: 0.422, v: 0.608, name: '꽝응아이', col: '#fb923c', lx:  25, ly:  5 },
            { u: 0.386, v: 0.706, name: '호찌민',  col: '#38bdf8', lx: -22, ly:  4 },
            { u: 0.678, v: 0.245, name: '한국',    col: '#f472b6', lx:  19, ly:  0 },
          ];
          cities.forEach((ct, idx) => {
            const ppx = sx + sw * ct.u, ppy = sy + sh * ct.v;
            const ph = (t * 1.45 + idx * 0.42) % 1;
            const r1 = 2.2 + ph * 9.5;
            const a1 = Math.max(0, 1 - ph);
            ctx.strokeStyle = ct.col;
            ctx.globalAlpha = a1 * 0.92;
            ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.arc(ppx, ppy, r1, 0, Math.PI * 2); ctx.stroke();
            ctx.globalAlpha = 1;
            const blink = 0.55 + 0.45 * Math.sin(t * 5.2 + idx * 1.3);
            ctx.fillStyle = '#020617';
            ctx.beginPath(); ctx.arc(ppx, ppy, 3.2, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = ct.col;
            ctx.globalAlpha = blink;
            ctx.beginPath(); ctx.arc(ppx, ppy, 2.3, 0, Math.PI * 2); ctx.fill();
            ctx.globalAlpha = 1;
            const tx = ppx + ct.lx, ty = ppy + ct.ly;
            ctx.font = '800 6.8px "Malgun Gothic", sans-serif';
            const tw = ctx.measureText(ct.name).width + 6;
            ctx.fillStyle = 'rgba(2, 6, 23, 0.84)';
            ctx.beginPath(); ctx.roundRect(tx - tw / 2, ty - 4.8, tw, 9.6, 3); ctx.fill();
            ctx.strokeStyle = ct.col; ctx.lineWidth = 0.7; ctx.stroke();
            ctx.fillStyle = '#f8fafc';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(ct.name, tx, ty + 0.3);
          });
          ctx.restore();
        }
        // ② 오른쪽 위 3분할 대형 관제 전광판: 좌측(200곳 라이브 영상) · 중앙(실시간 방문 그래프·인기가게) · 우측(실시간 클로드·지표 인포그래픽)
        {
          // 3점 아핀 변환 헬퍼: (0,0)→TL, (lw,0)→TR, (0,lh)→BL 로 100% 원근 일치!
          const drawAff = (tl, tr, bl, lw, lh, fn, bot) => {
            const x0 = (tl[0] / 100) * W, y0 = (tl[1] / 100) * H;
            const x1 = (tr[0] / 100) * W, y1 = (tr[1] / 100) * H;
            const x2 = (bl[0] / 100) * W, y2 = (bl[1] / 100) * H;
            ctx.save();
            // bot=[왼쪽 아래 y%, 오른쪽 아래 y%]: 그림 속 모니터 아래 하늘색 테두리까지 덮는 실제 아래 선(원근이라 윗선과 기울기가 다름)
            if (bot) {
              ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1);
              ctx.lineTo(x1, (bot[1] / 100) * H); ctx.lineTo(x0, (bot[0] / 100) * H); ctx.closePath(); ctx.clip();
            }
            ctx.transform((x1 - x0) / lw, (y1 - y0) / lw, (x2 - x0) / lh, (y2 - y0) / lh, x0, y0);
            ctx.beginPath(); ctx.rect(0, 0, lw, lh); ctx.clip();
            fn(lw, lh);
            ctx.restore();
          };
          // [좌측 패널] 200곳 모션그래픽 실시간 자동 재생!
          ensureWestPromoPlay();
          drawAff([-39.65, 19.65], [-30.90, 21.05], [-39.65, 34.45], 240, 220, (pw, ph) => {
            ctx.fillStyle = '#06142e';
            ctx.fillRect(0, 0, pw, ph);
            if (westPromoVideo.readyState >= 2 && westPromoVideo.videoWidth) {
              const vw = westPromoVideo.videoWidth, vh = westPromoVideo.videoHeight;
              const fit = Math.max(pw / vw, ph / vh);
              const dw = vw * fit, dh = vh * fit;
              ctx.drawImage(westPromoVideo, (pw - dw) * 0.5, (ph - dh) * 0.5, dw, dh);
            } else {
              ctx.fillStyle = '#38bdf8';
              ctx.font = '800 18px "Malgun Gothic", sans-serif';
              ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
              ctx.fillText(`QR메뉴 ${totalStoresCount || 207}곳`, pw * 0.5, ph * 0.5);
            }
            // 상단 얇은 LIVE 뱃지
            ctx.fillStyle = 'rgba(4,12,30,0.68)';
            ctx.fillRect(0, 0, pw, 22);
            ctx.fillStyle = `rgba(52,211,153,${pulse.toFixed(2)})`;
            ctx.beginPath(); ctx.arc(12, 11, 4, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#fde047';
            ctx.font = '800 12px "Malgun Gothic", sans-serif';
            ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
            ctx.fillText(`LIVE · ${totalStoresCount || 207}호점 돌파`, 21, 11.5);
          });

          // [중앙 패널] 실제 우리 실시간 방문자 꺾은선 그래프 + 인기 가게 랭킹!
          const vPeople = Number(latestVisits?.vis ?? 0);
          const vPv = Number(latestVisits?.pv ?? 0);
          const vD30 = Number(latestVisits?.d30 ?? 0);
          const vMob = Number(latestVisits?.mobilePct ?? 60);
          const vFor = Number(latestVisits?.foreignPct ?? 14);
          drawAff([-30.75, 21.08], [-19.65, 22.86], [-30.75, 36.84], 300, 220, (pw, ph) => {
            const bg = ctx.createLinearGradient(0, 0, 0, ph);
            bg.addColorStop(0, '#071b45'); bg.addColorStop(1, '#092459');
            ctx.fillStyle = bg; ctx.fillRect(0, 0, pw, ph);
            // 상단 헤더
            ctx.fillStyle = 'rgba(4,12,30,0.72)'; ctx.fillRect(0, 0, pw, 24);
            ctx.fillStyle = '#e0f2fe'; ctx.font = '800 12px "Malgun Gothic", sans-serif';
            ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
            ctx.fillText(`오늘 방문 ${vPeople}명 · ${vPv}회${vD30 ? ` (+${vD30})` : ''}`, 10, 12.5);
            ctx.textAlign = 'right'; ctx.fillStyle = '#fde047';
            ctx.fillText(`운영 ${totalStoresCount || 207}곳`, pw - 10, 12.5);
            // 상단 절반: 실시간 방문자 꺾은선 인포그래픽
            const pts = latestVisitSeries.length
              ? latestVisitSeries.slice(-12).map(s => Number(s.vis ?? s.v ?? s.delta ?? 0))
              : [4, 9, 12, 18, 22, 26, 31, 35, 39, Math.max(40, vPeople)];
            const maxP = Math.max(1, ...pts);
            const gx0 = 14, gy0 = 32, gw = pw - 28, gh = 78;
            // 배경 격자선
            ctx.strokeStyle = 'rgba(56,189,248,0.16)'; ctx.lineWidth = 1;
            for (let r = 0; r <= 3; r++) {
              const yy = gy0 + (gh * r) / 3;
              ctx.beginPath(); ctx.moveTo(gx0, yy); ctx.lineTo(gx0 + gw, yy); ctx.stroke();
            }
            // 면적 그라데이션 + 발광 꺾은선
            const coords = pts.map((v, i) => [gx0 + (gw * i) / Math.max(1, pts.length - 1), gy0 + gh - (v / maxP) * (gh - 8)]);
            const areaG = ctx.createLinearGradient(0, gy0, 0, gy0 + gh);
            areaG.addColorStop(0, 'rgba(56,189,248,0.42)'); areaG.addColorStop(1, 'rgba(56,189,248,0.02)');
            ctx.fillStyle = areaG;
            ctx.beginPath(); ctx.moveTo(coords[0][0], gy0 + gh);
            coords.forEach(([x, y]) => ctx.lineTo(x, y));
            ctx.lineTo(coords[coords.length - 1][0], gy0 + gh); ctx.closePath(); ctx.fill();
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.6;
            ctx.beginPath(); coords.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
            coords.forEach(([x, y], i) => {
              ctx.fillStyle = (i === coords.length - 1) ? '#fde047' : '#e0f2fe';
              ctx.beginPath(); ctx.arc(x, y, i === coords.length - 1 ? 4.2 : 2.8, 0, Math.PI * 2); ctx.fill();
            });
            // 하단 절반: 실시간 인기 가게 TOP 4 바 인포그래픽
            ctx.strokeStyle = 'rgba(56,189,248,0.35)'; ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(10, 118); ctx.lineTo(pw - 10, 118); ctx.stroke();
            ctx.fillStyle = '#7dd3fc'; ctx.font = '800 11px "Malgun Gothic", sans-serif';
            ctx.textAlign = 'left'; ctx.fillText('🔥 오늘 인기 가게 TOP', 12, 132);
            const rawShops = Array.isArray(latestVisits?.shops) && latestVisits.shops.length
              ? latestVisits.shops.slice(0, 4).map(s => ({ name: s.name || s.slug || String(s), val: Number(s.vis ?? s.v ?? s.count ?? 1) }))
              : (imgs.tvStores || []).slice(0, 4).map((s, idx) => ({ name: s.name, val: 9 - idx * 2 }));
            const maxS = Math.max(1, ...rawShops.map(s => s.val));
            rawShops.forEach((sh, i) => {
              const ry = 146 + i * 17;
              ctx.fillStyle = '#f8fafc'; ctx.font = '700 10.5px "Malgun Gothic", sans-serif';
              ctx.textAlign = 'left'; ctx.fillText(`${i + 1}. ${sh.name.slice(0, 10)}`, 12, ry);
              const bx = 128, bw = (pw - 166) * Math.max(0.15, sh.val / maxS);
              const bgBar = ctx.createLinearGradient(bx, ry, bx + bw, ry);
              bgBar.addColorStop(0, i === 0 ? '#f59e0b' : '#38bdf8');
              bgBar.addColorStop(1, i === 0 ? '#fde047' : '#818cf8');
              ctx.fillStyle = bgBar;
              ctx.beginPath(); ctx.roundRect(bx, ry - 5, bw, 9, 4); ctx.fill();
              ctx.fillStyle = '#bae6fd'; ctx.textAlign = 'right';
              ctx.fillText(`${sh.val}명`, pw - 10, ry);
            });
          }, [36.15, 38.62]);

          // [우측 패널] 실제 클로드 5h/주간 잔여량 도넛 + 핵심 지표 4막대 인포그래픽!
          drawAff([-19.50, 22.88], [-12.30, 24.04], [-19.50, 39.04], 200, 220, (pw, ph) => {
            const bg = ctx.createLinearGradient(0, 0, 0, ph);
            bg.addColorStop(0, '#071b45'); bg.addColorStop(1, '#092459');
            ctx.fillStyle = bg; ctx.fillRect(0, 0, pw, ph);
            ctx.fillStyle = 'rgba(4,12,30,0.72)'; ctx.fillRect(0, 0, pw, 24);
            ctx.fillStyle = '#4ade80'; ctx.font = '800 11.5px "Malgun Gothic", sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('CLAUDE · 핵심 지표', pw * 0.5, 12.5);
            // 상단: 클로드 5시간/주간 잔여 도넛 차트
            const rem5 = Math.max(0, 100 - latestQuota.u5);
            const remW = Math.max(0, 100 - latestQuota.uw);
            const cx = pw * 0.38, cy = 72, rad = 34;
            ctx.lineWidth = 10;
            ctx.strokeStyle = 'rgba(56,189,248,0.18)';
            ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#38bdf8';
            ctx.beginPath(); ctx.arc(cx, cy, rad, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (rem5 / 100)); ctx.stroke();
            ctx.lineWidth = 7;
            ctx.strokeStyle = '#c084fc';
            ctx.beginPath(); ctx.arc(cx, cy, rad - 11, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (remW / 100)); ctx.stroke();
            ctx.fillStyle = '#f8fafc'; ctx.font = '800 12px "Malgun Gothic", sans-serif';
            ctx.textAlign = 'center'; ctx.fillText(`${rem5}%`, cx, cy);
            // 우측 범례
            ctx.textAlign = 'left'; ctx.font = '800 10px "Malgun Gothic", sans-serif';
            ctx.fillStyle = '#38bdf8'; ctx.fillText(`5h ${rem5}%`, pw * 0.64, 58);
            ctx.fillStyle = '#c084fc'; ctx.fillText(`주간 ${remW}%`, pw * 0.64, 76);
            ctx.fillStyle = '#fde047'; ctx.fillText(`정식 ${imgs.tvStores?.length || 12}`, pw * 0.64, 94);
            // 하단: 4막대 지표 그래프 (모바일% · 외국인% · 5h잔여 · 주간잔여)
            ctx.strokeStyle = 'rgba(56,189,248,0.35)'; ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(10, 118); ctx.lineTo(pw - 10, 118); ctx.stroke();
            const bars = [
              { lbl: '모바일', v: vMob, col: '#38bdf8' },
              { lbl: '외국인', v: vFor, col: '#f472b6' },
              { lbl: '5h남음', v: rem5, col: '#4ade80' },
              { lbl: '주간',   v: remW, col: '#c084fc' },
            ];
            bars.forEach((b, i) => {
              const bx = 18 + i * 44, by = 196, bh = Math.max(8, (b.v / 100) * 62);
              ctx.fillStyle = b.col;
              ctx.beginPath(); ctx.roundRect(bx, by - bh, 26, bh, 4); ctx.fill();
              ctx.fillStyle = '#f8fafc'; ctx.font = '800 9.5px "Malgun Gothic", sans-serif';
              ctx.textAlign = 'center'; ctx.fillText(`${b.v}%`, bx + 13, by - bh - 7);
              ctx.fillStyle = '#94a3b8'; ctx.font = '700 9px "Malgun Gothic", sans-serif';
              ctx.fillText(b.lbl, bx + 13, by + 11);
            });
          }, [38.6, 40.2]);
        }
        // ③ 관제판 앞 3개 미니 조작 콘솔: 태블릿 화면 네 모서리에 맞춰(3점 아핀) 화면 전체를 덮음 (2026-12-01 캡틴 요청 '작아서 비어 보임' 고침)
        {
          const cons = [
            { tl: [-34.05, 36.87], tr: [-31.29, 37.40], bl: [-34.80, 38.34], txt: `결재 ${pendingApprovals.length}`, col: pendingApprovals.length ? '#f97316' : '#38bdf8' },
            { tl: [-30.14, 37.62], tr: [-27.15, 38.30], bl: [-30.92, 39.21], txt: '할 일', col: '#a855f7' },
            { tl: [-26.08, 38.64], tr: [-23.03, 39.36], bl: [-26.82, 40.21], txt: '영업자료', col: '#10b981' },
          ];
          const lw = 220, lh = 70;
          for (const c of cons) {
            const x0 = (c.tl[0] / 100) * W, y0 = (c.tl[1] / 100) * H;
            const x1 = (c.tr[0] / 100) * W, y1 = (c.tr[1] / 100) * H;
            const x2 = (c.bl[0] / 100) * W, y2 = (c.bl[1] / 100) * H;
            ctx.save();
            ctx.transform((x1 - x0) / lw, (y1 - y0) / lw, (x2 - x0) / lh, (y2 - y0) / lh, x0, y0);
            ctx.beginPath(); ctx.roundRect(0, 0, lw, lh, 8); ctx.clip();
            const cg = ctx.createLinearGradient(0, 0, 0, lh);
            cg.addColorStop(0, '#0d1c3a'); cg.addColorStop(1, '#07122a');
            ctx.fillStyle = cg; ctx.fillRect(0, 0, lw, lh);
            ctx.globalAlpha = 0.55 + 0.25 * pulse;
            ctx.fillStyle = c.col; ctx.fillRect(0, 0, 8, lh);
            ctx.globalAlpha = 1;
            ctx.strokeStyle = c.col; ctx.lineWidth = 4;
            ctx.beginPath(); ctx.roundRect(2, 2, lw - 4, lh - 4, 7); ctx.stroke();
            let fs = 34;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.font = `800 ${fs}px "Malgun Gothic", sans-serif`;
            while (fs > 18 && ctx.measureText(c.txt).width > lw - 40) { fs -= 2; ctx.font = `800 ${fs}px "Malgun Gothic", sans-serif`; }
            ctx.fillStyle = '#f8fafc';
            ctx.fillText(c.txt, lw / 2 + 4, lh / 2 + 2);
            ctx.restore();
          }
        }
        // ④ 왼쪽 아래 선반 위 QR 메뉴판 스탠드 5개 (3점 아핀 변환으로 흰 태블릿 화면 안쪽 100% 정밀 일치!)
        if (imgs.tvStores?.length) {
          const stands = [
            { tl: [-75.22, 55.12], tr: [-73.80, 55.28], bl: [-75.58, 59.82] },
            { tl: [-71.34, 55.52], tr: [-69.92, 55.68], bl: [-71.69, 60.22] },
            { tl: [-68.34, 55.88], tr: [-66.92, 56.04], bl: [-68.69, 60.58] },
            { tl: [-65.34, 56.15], tr: [-63.90, 56.31], bl: [-65.69, 60.88] },
            { tl: [-62.30, 56.40], tr: [-60.86, 56.56], bl: [-62.65, 61.18] },
          ];
          const rot = Math.floor(t / 5) % imgs.tvStores.length;
          stands.forEach((st, idx) => {
            const store = imgs.tvStores[(rot + idx) % imgs.tvStores.length];
            const pim = imgs.tv?.[store.slug];
            if (!pim || !pim.naturalWidth) return;
            const lw = 60, lh = 112;
            const x0 = (st.tl[0] / 100) * W, y0 = (st.tl[1] / 100) * H;
            const x1 = (st.tr[0] / 100) * W, y1 = (st.tr[1] / 100) * H;
            const x2 = (st.bl[0] / 100) * W, y2 = (st.bl[1] / 100) * H;
            const imgH = lh * 0.74;
            const fit = Math.min((lw - 6) / pim.naturalWidth, (imgH - 6) / pim.naturalHeight);
            const dw = pim.naturalWidth * fit, dh = pim.naturalHeight * fit;
            ctx.save();
            ctx.transform((x1 - x0) / lw, (y1 - y0) / lw, (x2 - x0) / lh, (y2 - y0) / lh, x0, y0);
            ctx.beginPath(); ctx.roundRect(0, 0, lw, lh, 4); ctx.clip();
            ctx.fillStyle = '#0b152c';
            ctx.fillRect(0, 0, lw, lh);
            ctx.drawImage(pim, (lw - dw) * 0.5, (imgH - dh) * 0.5, dw, dh);
            ctx.fillStyle = 'rgba(2,6,23,0.92)';
            ctx.fillRect(0, imgH, lw, lh - imgH);
            ctx.fillStyle = '#fde047';
            ctx.font = '800 12px "Malgun Gothic", sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(store.name.slice(0, 4), lw * 0.5, imgH + (lh - imgH) * 0.52);
            ctx.restore();
          });
        }
        // ⑤ 왼쪽 아래 우측 모니터 상단 안쪽 '수아 공방' 상태 배지
        // → 2026-12-02 캡틴 가-1: 수아 왼쪽 모니터 = '수아의 메뉴판' 가게 카드(사진+이름, 6초마다 다음 가게). 화면 4모서리에 24조각으로 맞춤
        if (imgs.tvStores?.length) {
          const mTL = [-83.61, 62.68], mTR = [-77.50, 61.88], mBL = [-83.61, 68.42], mBR = [-77.50, 67.83];
          const lw = 320, lh = 172;
          const offCv = imgs._suaMonCvL || (imgs._suaMonCvL = Object.assign(document.createElement('canvas'), { width: lw, height: lh }));
          const mainCtx = ctx;
          const list = imgs.tvStores;
          const idx = Math.floor(t / 6) % list.length;
          const store = list[idx];
          const pim = imgs.tv?.[store.slug];
          {
            const ctx = offCv.getContext('2d');
            ctx.clearRect(0, 0, lw, lh);
            const g = ctx.createLinearGradient(0, 0, 0, lh);
            g.addColorStop(0, '#0b1d44'); g.addColorStop(1, '#06122c');
            ctx.fillStyle = g; ctx.fillRect(0, 0, lw, lh);
            ctx.fillStyle = 'rgba(56,189,248,0.22)'; ctx.fillRect(0, 0, lw, 28);
            ctx.font = '800 15px "Malgun Gothic", sans-serif';
            ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
            ctx.fillStyle = '#e0f2fe'; ctx.fillText('수아의 메뉴판', 14, 15);
            ctx.textAlign = 'right'; ctx.fillStyle = '#94a3b8';
            ctx.fillText(`${idx + 1} / ${list.length}`, lw - 12, 15);
            // 왼쪽: 가게 사진(비율 유지)
            const bx = 14, by = 38, bw = 112, bh = 122;
            ctx.fillStyle = 'rgba(148,163,184,0.15)';
            ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 6); ctx.fill();
            if (pim && pim.naturalWidth) {
              const fit = Math.min((bw - 8) / pim.naturalWidth, (bh - 8) / pim.naturalHeight);
              const dw = pim.naturalWidth * fit, dh = pim.naturalHeight * fit;
              ctx.drawImage(pim, bx + (bw - dw) / 2, by + (bh - dh) / 2, dw, dh);
            }
            // 오른쪽: 가게 이름 + 안내
            const tx = 142, tw = lw - tx - 12;
            let fs = 30;
            ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
            ctx.font = `800 ${fs}px "Malgun Gothic", sans-serif`;
            while (fs > 16 && ctx.measureText(store.name).width > tw) { fs -= 2; ctx.font = `800 ${fs}px "Malgun Gothic", sans-serif`; }
            ctx.fillStyle = '#fde047'; ctx.fillText(store.name, tx, 78);
            ctx.font = '700 14px "Malgun Gothic", sans-serif';
            ctx.fillStyle = '#e2e8f0'; ctx.fillText('QR 메뉴판 · 5개 언어', tx, 108);
            ctx.fillStyle = '#4ade80';
            ctx.globalAlpha = 0.55 + 0.45 * pulse;
            ctx.beginPath(); ctx.arc(tx + 5, 136, 4.5, 0, Math.PI * 2); ctx.fill();
            ctx.globalAlpha = 1;
            ctx.fillStyle = '#94a3b8'; ctx.fillText('운영 중', tx + 16, 136);
          }
          const N = 24, sw = lw / N;
          const lerp = (a, b, u) => a + (b - a) * u;
          for (let s = 0; s < N; s++) {
            const u0 = s / N, u1 = (s + 1) / N;
            const tx0 = lerp(mTL[0], mTR[0], u0) / 100 * W, ty0 = lerp(mTL[1], mTR[1], u0) / 100 * H;
            const tx1 = lerp(mTL[0], mTR[0], u1) / 100 * W, ty1 = lerp(mTL[1], mTR[1], u1) / 100 * H;
            const bx0 = lerp(mBL[0], mBR[0], u0) / 100 * W, by0 = lerp(mBL[1], mBR[1], u0) / 100 * H;
            mainCtx.save();
            mainCtx.transform((tx1 - tx0) / sw, (ty1 - ty0) / sw, (bx0 - tx0) / lh, (by0 - ty0) / lh, tx0, ty0);
            mainCtx.drawImage(offCv, s * sw, 0, sw, lh, 0, 0, sw + 0.7, lh);
            mainCtx.restore();
          }
        }
        // → 2026-12-02 캡틴 가-2: 모니터 화면 전체에 '메뉴판 제작 5단계 진행' 표시(일하면 빠르게, 쉬면 천천히). 3점 아핀으로 화면 모서리에 맞춤
        {
          // 화면 네 모서리(아래쪽 변이 위쪽보다 더 기울어진 원근) — 세로 띠로 잘라 각 띠를 아핀으로 붙임 (2026-12-02 캡틴 '틀어짐' 수정)
          const mTL = [-77.12, 61.99], mTR = [-71.62, 63.21], mBL = [-77.12, 67.94], mBR = [-71.62, 69.59];
          const lw = 272, lh = 168;
          const offCv = imgs._suaMonCv || (imgs._suaMonCv = Object.assign(document.createElement('canvas'), { width: lw, height: lh }));
          const mainCtx = ctx;
          const busy = realBusySet.has('sua');
          const steps = ['사진 고르기', '메뉴 읽기', '번역', '꾸미기', '점검'];
          const cyc = busy ? 2.2 : 6.0;                       // 한 단계에 머무는 초
          const cur = Math.floor(t / cyc) % steps.length;
          const prog = (t % cyc) / cyc;
          {
          const ctx = offCv.getContext('2d');   // 안쪽 그림은 따로 그린 뒤 아래에서 모니터 모양에 맞춰 붙임
          ctx.clearRect(0, 0, lw, lh);
          const g = ctx.createLinearGradient(0, 0, 0, lh);
          g.addColorStop(0, '#0b1d44'); g.addColorStop(1, '#06122c');
          ctx.fillStyle = g; ctx.fillRect(0, 0, lw, lh);
          // 제목줄
          ctx.fillStyle = 'rgba(56,189,248,0.22)'; ctx.fillRect(0, 0, lw, 26);
          ctx.fillStyle = busy ? '#4ade80' : '#fbbf24';
          ctx.globalAlpha = 0.5 + 0.5 * pulse;
          ctx.beginPath(); ctx.arc(14, 13, 4.5, 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha = 1;
          ctx.font = '800 14px "Malgun Gothic", sans-serif';
          ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
          ctx.fillStyle = '#e0f2fe'; ctx.fillText('수아 · 메뉴판 제작', 26, 14);
          ctx.textAlign = 'right'; ctx.fillStyle = busy ? '#4ade80' : '#94a3b8';
          ctx.fillText(busy ? '작업 중' : '대기', lw - 10, 14);
          // 5단계 막대
          const top = 36, rowH = 26;
          steps.forEach((s, i) => {
            const y = top + i * rowH;
            const done = i < cur, now = i === cur;
            const col = done ? '#4ade80' : (now ? '#38bdf8' : '#475569');
            ctx.fillStyle = col;
            ctx.beginPath(); ctx.arc(16, y + 9, 7, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#06122c'; ctx.font = '800 10px "Malgun Gothic", sans-serif';
            ctx.textAlign = 'center'; ctx.fillText(done ? '✓' : String(i + 1), 16, y + 9.5);
            ctx.textAlign = 'left'; ctx.font = `800 13px "Malgun Gothic", sans-serif`;
            ctx.fillStyle = (done || now) ? '#f8fafc' : '#94a3b8';
            ctx.fillText(s, 32, y + 9.5);
            const bx = 112, bw = lw - bx - 12;
            ctx.fillStyle = 'rgba(148,163,184,0.25)';
            ctx.beginPath(); ctx.roundRect(bx, y + 4, bw, 10, 5); ctx.fill();
            const fr = done ? 1 : (now ? prog : 0);
            if (fr > 0) {
              ctx.fillStyle = col;
              ctx.beginPath(); ctx.roundRect(bx, y + 4, Math.max(10, bw * fr), 10, 5); ctx.fill();
            }
          });
          }
          // 가로 24조각으로 잘라 각 조각을 화면 위·아래 변 높이에 맞춰 붙임
          const N = 24, sw = lw / N;
          const lerp = (a, b, u) => a + (b - a) * u;
          for (let s = 0; s < N; s++) {
            const u0 = s / N, u1 = (s + 1) / N;
            const tx0 = lerp(mTL[0], mTR[0], u0) / 100 * W, ty0 = lerp(mTL[1], mTR[1], u0) / 100 * H;
            const tx1 = lerp(mTL[0], mTR[0], u1) / 100 * W, ty1 = lerp(mTL[1], mTR[1], u1) / 100 * H;
            const bx0 = lerp(mBL[0], mBR[0], u0) / 100 * W, by0 = lerp(mBL[1], mBR[1], u0) / 100 * H;
            mainCtx.save();
            mainCtx.transform((tx1 - tx0) / sw, (ty1 - ty0) / sw, (bx0 - tx0) / lh, (by0 - ty0) / lh, tx0, ty0);
            mainCtx.drawImage(offCv, s * sw, 0, sw, lh, 0, 0, sw + 0.7, lh);
            mainCtx.restore();
          }
        }
      }
      if (imgs.bg && viewX0 < W) {
        ctx.drawImage(imgs.bg, 0, 0, W, H);
        // 📦 선별팀 컨베이어 반복 영상 (2026-12-04): 배경 x90.02~100%, y52.0~83.54% 구역에 덮어씌움. 영상 오른쪽 검은 띠 때문에 왼쪽 97%만 그림
        if (conveyorVideo.readyState >= 2) {
          const cx = 0.9002 * W, cy = 0.5200 * H, cw = 0.0998 * W, ch = 0.3154 * H;
          const vw = conveyorVideo.videoWidth, vh = conveyorVideo.videoHeight;
          ctx.drawImage(conveyorVideo, 0, 0, vw * 0.97, vh, cx, cy, cw * 0.97, ch);
          if (conveyorVideo.paused) conveyorVideo.play().catch(() => {});
        }
        // 🖥️ 본관 4대 PC 모니터(디지털 메뉴 통제실 2대 + 감사실 2대) 실시간 작업 화면 연출!
        const pcMons = [
          { id: 'agy',       kind: 'menu',  x0: 80.83, y0: 32.65, x1: 84.58, y1: 36.21, acc: '#38bdf8' },
          { id: 'reader',    kind: 'code',  x0: 90.52, y0: 32.43, x1: 94.34, y1: 36.17, acc: '#34d399' },
          { id: 'inspector', kind: 'qa',    x0:  5.46, y0: 65.12, x1:  9.28, y1: 68.82, acc: '#c084fc' },
          { id: 'auditor',   kind: 'chart', x0: 15.48, y0: 65.12, x1: 19.30, y1: 68.82, acc: '#fbbf24' },
        ];
        for (const m of pcMons) {
          const mx = (m.x0 / 100) * W, my = (m.y0 / 100) * H;
          const mw = ((m.x1 - m.x0) / 100) * W, mh = ((m.y1 - m.y0) / 100) * H;
          const busy = realBusySet.has(m.id);
          const spd = busy ? 2.4 : 1.0;
          ctx.save();
          ctx.beginPath(); ctx.rect(mx, my, mw, mh); ctx.clip();
          // 다크 모드 업무 UI 배경
          const mg = ctx.createLinearGradient(mx, my, mx, my + mh);
          mg.addColorStop(0, '#0f1c38');
          mg.addColorStop(1, '#0b1326');
          ctx.fillStyle = mg;
          ctx.fillRect(mx, my, mw, mh);
          // 상단 윈도우 타이틀바 + 3색 점
          ctx.fillStyle = 'rgba(30,41,59,0.92)';
          ctx.fillRect(mx, my, mw, 7);
          ctx.fillStyle = '#f87171'; ctx.fillRect(mx + 4, my + 2.5, 2.5, 2.5);
          ctx.fillStyle = '#fbbf24'; ctx.fillRect(mx + 8.5, my + 2.5, 2.5, 2.5);
          ctx.fillStyle = '#4ade80'; ctx.fillRect(mx + 13, my + 2.5, 2.5, 2.5);
          ctx.fillStyle = m.acc;
          ctx.fillRect(mx + 22, my + 2.5, mw * 0.36, 2.2);
          // 모니터별 살아 움직이는 업무 화면
          const by = my + 10, bh = mh - 12;
          if (m.kind === 'menu') {
            // 메뉴 검사관: 좌측 QR메뉴 카드 썸네일 + 우측 스크롤 가격표 체크리스트
            ctx.fillStyle = 'rgba(56,189,248,0.22)';
            ctx.fillRect(mx + 5, by, mw * 0.34, bh * 0.55);
            ctx.fillStyle = '#fde047';
            ctx.fillRect(mx + 8, by + 3, mw * 0.22, 3);
            ctx.fillStyle = 'rgba(255,255,255,0.65)';
            ctx.fillRect(mx + 8, by + 9, mw * 0.26, 2.2);
            ctx.fillRect(mx + 8, by + 14, mw * 0.18, 2.2);
            const sc = (t * 9 * spd) % 10;
            for (let r = 0; r < 5; r++) {
              const ry = by + r * 8 - sc * 0.6;
              if (ry < by - 4 || ry > my + mh) continue;
              ctx.fillStyle = '#4ade80'; ctx.fillRect(mx + mw * 0.44, ry, 3.5, 3.5);
              ctx.fillStyle = 'rgba(226,232,240,0.75)';
              ctx.fillRect(mx + mw * 0.50, ry + 0.5, mw * (0.28 + ((r * 13) % 16) * 0.01), 2.6);
            }
          } else if (m.kind === 'code') {
            // 자료 해석 비서: 신택스 컬러 JSON·코드 스크롤 + 하단 진행바
            const sc = (t * 14 * spd) % 9;
            const cols = ['#38bdf8', '#34d399', '#fbbf24', '#f472b6', '#e2e8f0'];
            for (let r = 0; r < 6; r++) {
              const ry = by + r * 6.5 - sc * 0.5;
              if (ry < by - 3 || ry > my + mh - 7) continue;
              const indent = (r % 3) * 6;
              ctx.fillStyle = cols[r % cols.length];
              ctx.fillRect(mx + 6 + indent, ry, mw * (0.18 + ((r * 7) % 10) * 0.025), 2.6);
              ctx.fillStyle = 'rgba(148,163,184,0.65)';
              ctx.fillRect(mx + 36 + indent, ry, mw * 0.28, 2.4);
            }
            const prog = (0.35 + 0.65 * ((t * 0.28 * spd) % 1));
            ctx.fillStyle = 'rgba(51,65,85,0.8)'; ctx.fillRect(mx + 6, my + mh - 6, mw - 12, 3);
            ctx.fillStyle = '#34d399'; ctx.fillRect(mx + 6, my + mh - 6, (mw - 12) * prog, 3);
          } else if (m.kind === 'qa') {
            // 운영 감찰관: 보라·시안 원형 게이지 + 실시간 검수 체크 리스트
            const cx = mx + mw * 0.23, cy = by + bh * 0.46, rad = Math.min(mw, bh) * 0.28;
            ctx.strokeStyle = 'rgba(192,132,252,0.28)'; ctx.lineWidth = 3.5;
            ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#c084fc';
            ctx.beginPath(); ctx.arc(cx, cy, rad, -Math.PI / 2, -Math.PI / 2 + Math.PI * (1.2 + 0.5 * Math.sin(t * 1.4 * spd))); ctx.stroke();
            const sc = (t * 8 * spd) % 10;
            for (let r = 0; r < 5; r++) {
              const ry = by + r * 9 - sc * 0.5;
              if (ry < by - 4 || ry > my + mh) continue;
              ctx.fillStyle = (r % 3 === 0) ? '#38bdf8' : '#4ade80';
              ctx.fillRect(mx + mw * 0.46, ry, 5, 3.2);
              ctx.fillStyle = 'rgba(226,232,240,0.78)';
              ctx.fillRect(mx + mw * 0.54, ry, mw * (0.26 + ((r * 11) % 12) * 0.012), 2.8);
            }
          } else {
            // 데이터 감사관: 실시간 상승 막대 그래프 + 지표 라인
            const bars = 6, bw = (mw * 0.52) / bars;
            for (let b = 0; b < bars; b++) {
              const frac = 0.28 + 0.58 * (0.5 + 0.5 * Math.sin(t * 1.8 * spd + b * 0.9));
              const bh2 = (bh - 6) * frac;
              ctx.fillStyle = b % 2 === 0 ? '#34d399' : '#fbbf24';
              ctx.fillRect(mx + 6 + b * bw, my + mh - 4 - bh2, bw - 3, bh2);
            }
            for (let r = 0; r < 4; r++) {
              ctx.fillStyle = r === 0 ? '#fde047' : 'rgba(148,163,184,0.75)';
              ctx.fillRect(mx + mw * 0.63, by + 3 + r * 9, mw * (0.26 - (r % 2) * 0.06), 3);
            }
          }
          // 모니터 유리 반사광 + 은은한 화면 발광
          const gl = ctx.createLinearGradient(mx, my, mx + mw * 0.65, my + mh);
          gl.addColorStop(0, 'rgba(255,255,255,0.14)');
          gl.addColorStop(0.4, 'rgba(255,255,255,0)');
          gl.addColorStop(1, 'rgba(0,0,0,0.16)');
          ctx.fillStyle = gl;
          ctx.fillRect(mx, my, mw, mh);
          ctx.restore();
        }
      }
      if (imgs.bgRight && viewX1 > W) {
        ctx.drawImage(imgs.bgRight, W, 0, W, H);
        // 📺 신관 대회의실 대형 TV 디스플레이: 정식 계약 매장 QR메뉴 자동 롤링 쇼케이스!
        if (imgs.tvStores?.length) {
          const tx = (143.64 / 100) * W, ty = (11.52 / 100) * H;
          const tw = ((158.03 - 143.64) / 100) * W, th = ((17.17 - 11.52) / 100) * H;
          ctx.save();
          ctx.beginPath();
          ctx.rect(tx, ty, tw, th);
          ctx.clip();
          // 1) 애니 오피스 감성 딥 사파이어 + 오로라 웨이브 배경
          const bgG = ctx.createLinearGradient(tx, ty, tx + tw, ty + th);
          bgG.addColorStop(0, '#091836');
          bgG.addColorStop(0.5, '#12316b');
          bgG.addColorStop(1, '#08142c');
          ctx.fillStyle = bgG;
          ctx.fillRect(tx, ty, tw, th);
          // 은은한 흐르는 빛 웨이브
          const wShift = Math.sin(t * 0.7) * 24;
          const aura = ctx.createRadialGradient(tx + tw * 0.35 + wShift, ty + th * 0.6, 6, tx + tw * 0.35 + wShift, ty + th * 0.6, tw * 0.45);
          aura.addColorStop(0, 'rgba(56,189,248,0.28)');
          aura.addColorStop(1, 'rgba(56,189,248,0)');
          ctx.fillStyle = aura;
          ctx.fillRect(tx, ty, tw, th);
          // 2) 상단 슬림 LIVE 헤더 바
          const hdrH = 15;
          ctx.fillStyle = 'rgba(4,11,26,0.72)';
          ctx.fillRect(tx, ty, tw, hdrH);
          ctx.fillStyle = 'rgba(56,189,248,0.32)';
          ctx.fillRect(tx, ty + hdrH - 0.8, tw, 0.8);
          // LIVE 깜빡임 점
          const pulse = 0.55 + 0.45 * Math.sin(t * 4.5);
          ctx.fillStyle = `rgba(52,211,153,${pulse.toFixed(2)})`;
          ctx.beginPath(); ctx.arc(tx + 9, ty + hdrH * 0.5, 2.7, 0, Math.PI * 2); ctx.fill();
          ctx.font = '800 8.5px "Malgun Gothic", sans-serif';
          ctx.textBaseline = 'middle';
          ctx.textAlign = 'left';
          ctx.fillStyle = '#fde047';
          ctx.fillText('LIVE', tx + 15, ty + hdrH * 0.52);
          ctx.fillStyle = '#e0f2fe';
          ctx.fillText('· JINWOO QR MENU 정식 계약 매장 쇼케이스', tx + 39, ty + hdrH * 0.52);
          ctx.textAlign = 'right';
          ctx.fillStyle = '#7dd3fc';
          ctx.fillText(`총 ${imgs.tvStores.length}개 정식 운영`, tx + tw - 7, ty + hdrH * 0.52);
          // 3) 정식 계약 가게 QR메뉴 카드 무한 부드러운 롤링 마키
          const stores = imgs.tvStores;
          const cardW = 116, cardH = th - hdrH - 8, gap = 8;
          const step = cardW + gap, totalW = stores.length * step;
          const scrollX = (t * 26) % totalW;
          const cy = ty + hdrH + 4;
          const startIdx = Math.floor(scrollX / step);
          for (let k = -1; k <= Math.ceil(tw / step) + 1; k++) {
            const idx = ((startIdx + k) % stores.length + stores.length) % stores.length;
            const st = stores[idx];
            const cx = tx + (startIdx + k) * step - scrollX;
            if (cx + cardW < tx - 4 || cx > tx + tw + 4) continue;
            // 카드 글래스 배경 + 테두리
            ctx.save();
            ctx.beginPath();
            ctx.roundRect(cx, cy, cardW, cardH, 6);
            const cG = ctx.createLinearGradient(cx, cy, cx, cy + cardH);
            cG.addColorStop(0, 'rgba(30,58,138,0.82)');
            cG.addColorStop(1, 'rgba(15,23,42,0.92)');
            ctx.fillStyle = cG;
            ctx.fill();
            ctx.strokeStyle = 'rgba(147,197,253,0.48)';
            ctx.lineWidth = 1;
            ctx.stroke();
            ctx.clip();
            // 좌측 가게 대표 음식/간판 사진
            const phW = 54, phH = cardH - 6;
            const pim = imgs.tv?.[st.slug];
            if (pim) {
              ctx.save();
              ctx.beginPath(); ctx.roundRect(cx + 3, cy + 3, phW, phH, 4); ctx.clip();
              ctx.drawImage(pim, cx + 3, cy + 3, phW, phH);
              ctx.restore();
            }
            // 우측 정식 배지 + 가게명 + 업종 + 미니 QR 아이콘
            const rx = cx + phW + 7;
            ctx.fillStyle = 'rgba(250,204,21,0.22)';
            ctx.beginPath(); ctx.roundRect(rx, cy + 5, 24, 10, 3); ctx.fill();
            ctx.strokeStyle = 'rgba(250,204,21,0.75)'; ctx.lineWidth = 0.7; ctx.stroke();
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.font = '800 6.8px "Malgun Gothic", sans-serif';
            ctx.fillStyle = '#fef08a';
            ctx.fillText('정식', rx + 12, cy + 10.3);
            ctx.textAlign = 'left';
            ctx.font = '800 8.8px "Malgun Gothic", sans-serif';
            ctx.fillStyle = '#ffffff';
            ctx.fillText(st.name.slice(0, 7), rx, cy + 25);
            ctx.font = '600 6.8px "Malgun Gothic", sans-serif';
            ctx.fillStyle = '#93c5fd';
            ctx.fillText(st.sub.slice(0, 9), rx, cy + 37);
            // 우측 하단 미니 QR 코드 심볼
            const qx = cx + cardW - 14, qy = cy + cardH - 14;
            ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.roundRect(qx, qy, 10.5, 10.5, 1.5); ctx.fill();
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(qx + 1.5, qy + 1.5, 3, 3);
            ctx.fillRect(qx + 6, qy + 1.5, 3, 3);
            ctx.fillRect(qx + 1.5, qy + 6, 3, 3);
            ctx.fillRect(qx + 6, qy + 6, 1.5, 1.5);
            ctx.fillRect(qx + 7.5, qy + 7.5, 1.5, 1.5);
            ctx.restore();
          }
          // 4) 4K 모니터 유리 반사광 + 베젤 안쪽 그림자 (애니 배경과 자연스럽게 일체화!)
          const glare = ctx.createLinearGradient(tx, ty, tx + tw * 0.55, ty + th);
          glare.addColorStop(0, 'rgba(255,255,255,0.13)');
          glare.addColorStop(0.35, 'rgba(255,255,255,0.03)');
          glare.addColorStop(0.36, 'rgba(255,255,255,0)');
          glare.addColorStop(1, 'rgba(0,0,0,0.14)');
          ctx.fillStyle = glare;
          ctx.fillRect(tx, ty, tw, th);
          ctx.strokeStyle = 'rgba(0,0,0,0.45)';
          ctx.lineWidth = 2;
          ctx.strokeRect(tx + 1, ty + 1, tw - 2, th - 2);
          ctx.restore();
        }
      }

      // 바닥 클릭 이동 시 황금 링 피드백
      if (clickRing) {
        const age = (now - clickRing.born) / 600;
        if (age >= 1) clickRing = null;
        else {
          ctx.save();
          ctx.strokeStyle = `rgba(250, 204, 21, ${1 - age})`;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.ellipse((clickRing.x / 100) * W, (clickRing.y / 100) * H, 14 + age * 28, 5 + age * 10, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      // 신관 세로 디스플레이 2대: 받침 그림 + 화면 안 정식 가게 슬라이드(4.5초마다 서서히 바뀜)
      const drawDisplay = d => {
        const im = imgs[d.key];
        if (!im) return;
        const h = (d.h / 100) * H, w = h * d.asp;
        const cx = (d.cx / 100) * W, by = (d.by / 100) * H;
        // 2026-12-01 캡틴 요청: 받침 위치는 그대로 두고 화면만 크게 — 받침 기둥 부분(아래 30%)은 납작하게 줄여 그림 윗부분이 화면 밖으로 안 잘리게
        const TOP = 0.7, POLE = 0.2;
        const visH = h * (TOP + (1 - TOP) * POLE);
        const x = cx - w / 2, y = by - visH;
        ctx.save();
        ctx.fillStyle = d.mode === 'holo' ? 'rgba(56,189,248,0.20)' : 'rgba(0,0,0,0.22)';
        ctx.beginPath(); ctx.ellipse(cx, by - 2, w * 0.52, 5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        const iw0 = im.width || im.naturalWidth, ih0 = im.height || im.naturalHeight;
        ctx.drawImage(im, 0, 0, iw0, ih0 * TOP, x, y, w, h * TOP);
        ctx.drawImage(im, 0, ih0 * TOP, iw0, ih0 * (1 - TOP), x, y + h * TOP, w, h * (1 - TOP) * POLE);
        const stores = imgs.tvStores || [];
        if (!stores.length) return;
        const sx = x + d.scr[0] * w, sy = y + d.scr[1] * h;
        const sw = (d.scr[2] - d.scr[0]) * w, sh = (d.scr[3] - d.scr[1]) * h;
        const holo = d.mode === 'holo';
        const PER = 4.5, FADE = 0.8, n = stores.length;
        const k = Math.floor(t / PER), ph = t - k * PER;
        ctx.save();
        ctx.beginPath(); ctx.roundRect(sx, sy, sw, sh, 2); ctx.clip();
        const bgG = ctx.createLinearGradient(sx, sy, sx, sy + sh);
        bgG.addColorStop(0, holo ? '#06263a' : '#0b1a3a');
        bgG.addColorStop(1, holo ? '#031420' : '#050b1c');
        ctx.fillStyle = bgG; ctx.fillRect(sx, sy, sw, sh);
        const hdrH = sh * 0.09;
        const fit = (txt, weight, size, maxW) => {
          ctx.font = `${weight} ${size}px "Malgun Gothic", sans-serif`;
          const mw = ctx.measureText(txt).width;
          if (mw > maxW) ctx.font = `${weight} ${(size * maxW / mw).toFixed(2)}px "Malgun Gothic", sans-serif`;
        };
        const slide = (idx, alpha, st) => {
          const s = stores[idx];
          ctx.save();
          ctx.globalAlpha = alpha;
          const food = d.view === 'food';
          const px = sx, py = sy + hdrH, pw = sw, phH = food ? sh - hdrH : sh * 0.42;
          // 음식 화면 = 음식 사진, 가게 화면 = 정식 가게 로고·간판 그림(대형 TV와 같은 그림)
          const pim = food ? (imgs.disp?.[s.slug] || imgs.tv?.[s.slug]) : (imgs.tv?.[s.slug] || imgs.disp?.[s.slug]);
          if (pim) {
            const iw = pim.width || pim.naturalWidth, ih = pim.height || pim.naturalHeight;
            const zoom = 1 + 0.07 * Math.min(1, st / PER);
            const sc = Math.max(pw / iw, phH / ih) * zoom;
            const dw = iw * sc, dh = ih * sc;
            ctx.save();
            ctx.beginPath(); ctx.rect(px, py, pw, phH); ctx.clip();
            ctx.drawImage(pim, px + (pw - dw) / 2, py + (phH - dh) / 2, dw, dh);
            const fadeG = ctx.createLinearGradient(0, py + phH * 0.6, 0, py + phH);
            fadeG.addColorStop(0, 'rgba(5,11,28,0)');
            fadeG.addColorStop(1, holo ? 'rgba(3,20,32,0.95)' : 'rgba(5,11,28,0.95)');
            ctx.fillStyle = fadeG; ctx.fillRect(px, py, pw, phH);
            ctx.restore();
          }
          if (food) { ctx.restore(); return; }
          // 정식 배지 + 가게 이름 + 지역·업종
          const tx = sx + sw * 0.08, by0 = py + phH + sh * 0.06;
          const bw = sw * 0.3, bh = sh * 0.06;
          ctx.fillStyle = 'rgba(250,204,21,0.22)';
          ctx.beginPath(); ctx.roundRect(tx, by0, bw, bh, 2); ctx.fill();
          ctx.strokeStyle = 'rgba(250,204,21,0.8)'; ctx.lineWidth = 0.6; ctx.stroke();
          ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
          fit('정식', 800, bh * 0.72, bw * 0.9);
          ctx.fillStyle = '#fef08a';
          ctx.fillText('정식', tx + bw / 2, by0 + bh * 0.55);
          ctx.textAlign = 'left';
          fit(s.name, 800, sh * 0.11, sw * 0.84);
          ctx.fillStyle = '#ffffff';
          ctx.fillText(s.name, tx, by0 + bh + sh * 0.09);
          fit(s.sub, 600, sh * 0.058, sw * 0.84);
          ctx.fillStyle = holo ? '#67e8f9' : '#93c5fd';
          ctx.fillText(s.sub, tx, by0 + bh + sh * 0.19);
          ctx.restore();
        };
        const cur = (k + d.off) % n;
        if (ph < FADE && k > 0) {
          slide((k - 1 + d.off) % n, 1, ph + PER);
          slide(cur, ph / FADE, ph);
        } else slide(cur, 1, ph);
        // 위 띠: QR MENU 글씨
        ctx.fillStyle = holo ? 'rgba(8,145,178,0.55)' : 'rgba(4,11,26,0.85)';
        ctx.fillRect(sx, sy, sw, hdrH);
        ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
        fit('QR MENU', 800, hdrH * 0.62, sw * 0.8);
        ctx.fillStyle = holo ? '#e0f7ff' : '#fde047';
        ctx.fillText('QR MENU', sx + sw / 2, sy + hdrH * 0.55);
        // 아래: 미니 QR 기호 + 넘김 점
        const qs = sw * 0.17, qx = sx + sw - qs - sw * 0.07, qy = sy + sh - qs - sh * 0.03;
        // 2026-12-01 캡틴 요청: 우측 하단 미니 QR 기호는 뺌(넘김 점만 남김)
        const dots = Math.min(n, 6), act = cur % dots;
        for (let i = 0; i < dots; i++) {
          ctx.fillStyle = i === act ? (holo ? '#67e8f9' : '#fde047') : 'rgba(255,255,255,0.3)';
          ctx.beginPath(); ctx.arc(sx + sw * 0.1 + i * sw * 0.075, qy + qs / 2, sw * 0.022, 0, Math.PI * 2); ctx.fill();
        }
        if (holo) {
          // 홀로그램: 푸른 빛 + 흐르는 가로줄 + 살짝 깜빡임
          ctx.fillStyle = 'rgba(56,189,248,0.10)'; ctx.fillRect(sx, sy, sw, sh);
          ctx.fillStyle = 'rgba(165,243,252,0.07)';
          const off = (t * 10) % 3;
          for (let ly = sy + off; ly < sy + sh; ly += 3) ctx.fillRect(sx, ly, sw, 0.8);
          const band = sy + ((t * 0.35) % 1) * sh;
          const bG = ctx.createLinearGradient(0, band - 8, 0, band + 8);
          bG.addColorStop(0, 'rgba(165,243,252,0)'); bG.addColorStop(0.5, 'rgba(165,243,252,0.16)'); bG.addColorStop(1, 'rgba(165,243,252,0)');
          ctx.fillStyle = bG; ctx.fillRect(sx, band - 8, sw, 16);
        } else {
          // 스탠드형: 유리 반사광
          const gl = ctx.createLinearGradient(sx, sy, sx + sw, sy + sh * 0.6);
          gl.addColorStop(0, 'rgba(255,255,255,0.14)'); gl.addColorStop(0.4, 'rgba(255,255,255,0.02)'); gl.addColorStop(0.41, 'rgba(255,255,255,0)');
          ctx.fillStyle = gl; ctx.fillRect(sx, sy, sw, sh);
        }
        ctx.restore();
      };

      // 🌧️🌇 창밖 전용 하늘·비·별·달·야경 불빛 (픽셀 정밀 창문 마스크, 캐릭터·책상·난간 뒤쪽에만 그려짐!)
      drawWindowOutside(t, dt, viewX0, viewX1);

      // 통합 Y-깊이(앞/뒤 가림) 정렬: 모든 캐릭터와 모든 책상·의자 전경 마스크 + 신관 샌드백을 발 위치(y) 순으로 그림!
      const drawList = [
        ...Object.values(npcs).map(n => ({ y: n.y, draw: () => drawNpc(n, t) })),
        ...DISPLAYS.filter(d => d.cx <= 100 || viewX1 > W).map(d => ({ y: d.by, draw: () => drawDisplay(d) })),
        ...PROPS.map(p => ({
          y: p.sortY,
          draw: () => {
            const im = imgs.masks[p.key];
            if (im) ctx.drawImage(im, (p.x0 / 100) * W, (p.y0 / 100) * H, ((p.x1 - p.x0) / 100) * W, ((p.y1 - p.y0) / 100) * H);
          }
        })),
        {
          y: BAG.cy,
          draw: () => {
            const im = imgs.punchBag;
            if (!im) return;
            const px = (BAG.pivotX / 100) * W;
            const py = (BAG.pivotY / 100) * H;
            const bw = ((BAG.x1 - BAG.x0) / 100) * W;
            const bh = ((BAG.y1 - BAG.y0) / 100) * H;
            // 바닥 동적 그림자 (샌드백 흔들림에 따라 같이 이동!)
            const shX = px + Math.sin(bagState.angle) * bh * 0.72;
            ctx.save();
            ctx.fillStyle = 'rgba(0,0,0,0.28)';
            ctx.beginPath();
            ctx.ellipse(shX, (77.0 / 100) * H, bw * 0.44, 14, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
            // 체인 피벗 기준 진자 회전 + 타격 찌그러짐(스쿼시) 연출!
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(-bagState.angle);
            const sxBag = 1 + bagState.squash;
            const syBag = 1 - bagState.squash * 0.45;
            ctx.scale(sxBag, syBag);
            ctx.drawImage(im, -bw * 0.5, 0, bw, bh);
            ctx.restore();
          }
        },
      ];
      // 🥊 신관 복싱짐 스파링 라이벌 렌더링 (스파링 대전 중일 때)
      if (sparState.active) {
        drawList.push({ y: sparState.ry, draw: () => drawSparringRival(t, dt) });
      }
      drawList.sort((a, b) => a.y - b.y);
      for (const item of drawList) item.draw();

      // 🌇 살아있는 오피스: 시간대 조명 · 비 · 별빛 · 컨페티 · 깜짝 고양이 렌더링
      drawWorldAtmosphere(t, dt);

      // 🥊 샌드백 타격 충격파 링 렌더링
      for (let i = bagState.shockwaves.length - 1; i >= 0; i--) {
        const sw = bagState.shockwaves[i];
        const age = (now - sw.born) / (sw.heavy ? 380 : 280);
        if (age >= 1) { bagState.shockwaves.splice(i, 1); continue; }
        ctx.save();
        ctx.strokeStyle = sw.heavy ? `rgba(239, 68, 68, ${1 - age})` : `rgba(250, 204, 21, ${1 - age})`;
        ctx.lineWidth = (sw.heavy ? 10 : 6) * (1 - age * 0.6);
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, 18 + age * (sw.heavy ? 115 : 75), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 황금 파티클 & 플로팅 +EXP 텍스트 렌더링
      for (let i = bursts.length - 1; i >= 0; i--) {
        const pt = bursts[i];
        pt.life += dt;
        if (pt.life >= pt.max) { bursts.splice(i, 1); continue; }
        pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 320 * dt;
        const a = 1 - pt.life / pt.max;
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      for (let i = floats.length - 1; i >= 0; i--) {
        const fl = floats[i];
        fl.life += dt;
        if (fl.life >= fl.max) { floats.splice(i, 1); continue; }
        fl.y -= 55 * dt;
        const a = 1 - Math.pow(fl.life / fl.max, 1.5);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.font = '900 34px "Malgun Gothic", sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 6;
        ctx.strokeStyle = '#0f172a';
        ctx.strokeText(fl.text, fl.x, fl.y);
        ctx.fillStyle = '#fde047';
        ctx.fillText(fl.text, fl.x, fl.y);
        ctx.restore();
      }

      // 보고 중 2.4배 확대일 때 말풍선·이름표가 같이 커져 화면을 가리지 않게 '전체 보기' 때 크기로 되돌림(폰 포함) — 평소 추적·전체 보기는 그대로(1)
      const uiS = briefingActive ? 1 / (cam.z || 1) : 1;
      const tagTf = uiS < 0.999 ? `translate(-50%, 0) scale(${uiS.toFixed(3)})` : '';
      const bubTf = uiS < 0.999 ? `translate(-50%, -100%) scale(${uiS.toFixed(3)})` : '';
      for (const [id, n] of Object.entries(npcs)) {
        if (n.hidden) {
          if (tagEls[id]) tagEls[id].hidden = true;
          if (bubEls[id]) bubEls[id].hidden = true;
          if (questEls[id]) questEls[id].hidden = true;
          continue;
        }
        if (tagEls[id]) tagEls[id].hidden = false;
        const walking = n.mode === 'walk';
        tagEls[id].style.transform = tagTf; tagEls[id].style.transformOrigin = tagTf ? '50% 0' : '';
        bubEls[id].style.transform = bubTf; bubEls[id].style.transformOrigin = bubTf ? '50% 100%' : '';
        tagEls[id].style.left = `${n.x}%`;
        const isStanding = (n.mode === 'walk' || n.mode === 'stand' || n.mode === 'emote');
        const tagTop = n.customSeat
          ? (n.y + 1.4)
          : ((id === 'captain' && n.mode === 'idle')
            ? 16.8
            : (n.y + (isStanding ? 1.2 : (CHARS[id].facing === 'front' ? 4.8 : 1.5))));
        tagEls[id].style.top  = `${tagTop}%`;
        // RPG 퀘스트 마커(! / ?) 머리 위 표시 (말풍선이 없을 때 깔끔하게 통통 뜀 — 착석·회의실·신관 소파 시 실측 headTopY 기준 머리 위로 띄움!)
        const q = activeQuests[id];
        const qEl = questEls[id];
        const standing = (n.mode === 'walk' || n.mode === 'stand' || n.mode === 'emote');
        const curSeat = n.customSeat ? n.customSeat : ((n.mode === 'conf' && CONF_SEATS[id]) ? CONF_SEATS[id] : CHARS[id]?.seat);
        const headY = standing ? (n.y - standPct(id)) : (curSeat?.headTopY ?? (n.y - 12.0));
        if (q && qEl && !(n.bubble && (n.bubbleType === 'ok' || (n.bubbleType === 'meet' && activeTalkNpc === n)))) {
          qEl.hidden = false;
          qEl.textContent = q.type === 'deploy' ? '배' : (q.type === 'exc' ? '!' : '?');
          qEl.className = `oa-quest ${q.type === 'deploy' ? 'deploy' : (q.type === 'exc' ? 'exc' : 'ask')}`;
          qEl.style.left = `${n.x}%`;
          qEl.style.top = `${Math.max(3.5, headY - (standing ? 1.4 : 1.2))}%`;
        } else if (qEl) {
          qEl.hidden = true;
        }
        const showBub = n.bubble && (n.bubbleType === 'ok' || (n.bubbleType === 'meet' && activeTalkNpc === n));
        if (showBub) {
          tagEls[id].classList.add('speaking');
          bubEls[id].hidden = false;
          let bt = noEmoji(n.bubble);
          if (bt.length > 34) bt = bt.slice(0, 34) + '…';
          if (bubEls[id].textContent !== bt) bubEls[id].textContent = bt;
          bubEls[id].className = `oa-bub ${n.bubbleType}`;
          let bx = n.x;
          let by = Math.max(5.0, headY - (standing ? 1.8 : 1.5));
          // 캡틴 착석 시 말풍선이 캡틴 얼굴·피통 게이지를 가리지 않도록 배치!
          if (id === 'captain' && !standing) {
            if (n.customSeat) {
              bx = n.x;
              by = Math.max(4.5, headY - 4.4);
            } else {
              bx = 60.5;
              by = 10.2;
            }
          } else if (briefingActive && id === 'claude' && n.y < 24) {
            // 보고 진행 중 비서실장이 단상 위에 있을 때 좌측 상단 HUD(Lv/퀘스트/전체보기)에 가리지 않게 아래쪽 빈 창가로 배치!
            bx = 34.5;
            by = 11.5;
          } else if (id === 'captain' && standing) {
            // 캡틴 서 있을 때도 머리 위 피통 게이지(standPct + 0.6) 위쪽으로 여유 확보
            by = Math.max(4.8, n.y - (standPct(id) + 3.4));
          }
          bubEls[id].style.left = `${bx}%`;
          bubEls[id].style.top  = `${by}%`;
        } else {
          tagEls[id].classList.remove('speaking');
          bubEls[id].hidden = true;
        }
        // 하단 직원 호출 프로필 바 상태 동기화 (작업 중·완료·배포확인·추가수정·퀘스트)
        const dBtn = dockBtns[id];
        if (dBtn) {
          dBtn.classList.toggle('work', tagEls[id].classList.contains('work'));
          dBtn.classList.toggle('done', tagEls[id].classList.contains('done'));
          dBtn.classList.toggle('calling', activeTalkNpc?.id === id);
          dBtn.classList.toggle('deploy', q?.type === 'deploy');
          dBtn.classList.toggle('fix', q?.type === 'exc');
          const dq = dBtn.querySelector('.oa-dock-q');
          if (dq) {
            if (q) {
              dq.hidden = false;
              dq.textContent = q.type === 'deploy' ? '배' : (q.type === 'exc' ? '!' : '?');
              dq.className = `oa-dock-q ${q.type}`;
            } else {
              dq.hidden = true;
            }
          }
        }
      }

      // 캡틴 머리 위 RPG HP/MP 피통 게이지 + 실시간 상태 표시 배지 + 타원형 링 메뉴 위치 추적
      if (capHpEl) {
        const capStanding = (cap.mode === 'walk' || cap.mode === 'stand' || cap.mode === 'emote');
        const hpTop = (cap.customSeat && !capStanding)
          ? Math.max(4.5, cap.customSeat.headTopY - 2.6)
          : Math.max(5.0, cap.y - (capStanding ? standPct('captain') + 0.6 : 12.2));
        capHpEl.style.left = `${cap.x}%`;
        capHpEl.style.top  = `${hpTop}%`;
        if (capHitEl) {
          const nowH = performance.now() / 1000;
          const comboOn = isComboAction(cap.fightKind) && cap.comboStage > 0 && cap.kickUntil && nowH < cap.kickUntil;
          if (comboOn) {
            // 화면에서 실제로 재생된 단까지만 센다(눌러 둔 단을 미리 세지 않음)
            const elF = Math.floor(Math.max(0, nowH - (cap.kickStart || nowH)) * COMBO_FPS);
            let shown = 1;
            while (shown < cap.comboStage && comboStageEndF(shown) <= elF) shown++;
            if (shown !== capHitShown) {
              capHitShown = shown;
              capHitNum.textContent = String(shown);
              capHitEl.className = 'oa-hit' + (shown >= 30 ? ' lv3' : shown >= 20 ? ' lv2' : shown >= 10 ? ' lv1' : '');
              void capHitEl.offsetWidth;
              capHitEl.classList.add('pop');
            }
            capHitEl.hidden = false;
            capHitEl.style.left = `${cap.x}%`;
            capHitEl.style.top = `${Math.max(9.0, cap.y - standPct('captain') * 1.28 - 1.2)}%`;
          } else if (!capHitEl.hidden) {
            capHitEl.hidden = true;
            capHitShown = 0;
          }
        }
        if (capStatusEl) {
          capStatusEl.style.left = `${cap.x}%`;
          capStatusEl.style.top  = `${Math.max(0.8, hpTop - 4.0)}%`;
        }
        if (capNearEl) {
          const list = findNearbyCapActions();
          nearActions = list; // 선택창이 닫혀 있어도 F 키는 이 목록을 씀
          if (cap.mode === 'walk' || !list.length) nearOpen = false;
          if (nearOpen && list.length) {
            const sig = list.map(a => a.id).join('|');
            if (sig !== nearSig) {
              nearSig = sig;
              capNearEl.innerHTML = list.map((a, i) =>
                `<button type="button" class="oa-near-btn${i === 0 ? ' main' : ''}" data-near-i="${i}">${i === 0 ? '<span class="oa-near-k">F</span>' : '<span class="oa-near-dot"></span>'}<span class="oa-near-t">${a.label}</span></button>`
              ).join('');
            }
            capNearEl.hidden = false;
            const flipLeft = (cap.x > 180) || (cap.x > 82 && cap.x < 100);
            capNearEl.classList.toggle('flip-l', flipLeft);
            capNearEl.style.left = `${cap.x + (flipLeft ? -2.8 : 2.8)}%`;
            capNearEl.style.top  = `${Math.max(8.0, cap.y - 10.5)}%`;
          } else {
            nearSig = '';
            capNearEl.hidden = true;
          }
        }
        if (capRingEl) {
          capRingEl.style.left = `${cap.x}%`;
          capRingEl.style.top  = `${Math.max(8, cap.y - (capStanding ? standPct('captain') + 1.5 : 13.5))}%`;
          if (capRingOpen && (cap.mode === 'walk' || Math.hypot(cap.x - capRingOrigin.x, cap.y - capRingOrigin.y) > 0.35)) {
            setCapRing(false);
          }
        }
      }

      // 대화창이 열려 있으면 0.2초마다 캐릭터(카메라 확대 반영) 화면 위치를 다시 보고, 가리면 다른 자리로 옮김
      if (!modalBack.hidden && now - modalPlaceAt > 200) { modalPlaceAt = now; placeModal(); }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);

    // 역할별 RPG 대화 멘트 + 빠른 지시 버튼
    const DIALOG_CFG = {
      // 상태창에서 PC·폰 모두 한 줄로 보이게 짧게(캡틴 지시 2026-11-27). 버튼 = [보이는 말, 실제로 보내는 지시 글]
      captain:    { greet: '오늘 어떤 지시를 내릴까요?', quick: [['새 가게 지시', '🏪 새 가게 찾기 제작 지시'], ['커피 휴식', '☕ 커피 한 잔 하며 휴식'], ['직원 격려', '👋 전체 직원 격려 인사'], ['대표석 복귀', '🪑 대표석으로 복귀']] },
      claude:     { greet: '캡틴, 지시하실 일 있으세요?', quick: [['진행 현황 보고', '📋 현재 전체 진행 현황 보고'], ['팀장 회의 소집', '💬 팀장급 복도 회의 소집'], ['수아 초안 받기', '수아 초안 넘기기']] },
      finder:     { greet: '캡틴, 사진 작업 있으세요?', quick: [['사진 고르기', '📸 새 가게 음식 사진 고르기'], ['사진 화질 개선', '✨ 흐린 메뉴 사진 화질 개선'], ['작업 현황 보고', '📋 현재 사진 작업 현황 보고']] },
      agy:        { greet: '어느 가게 메뉴판 볼까요?', quick: [['가격·오타 점검', '🔍 메뉴판 가격·오타 전수 점검'], ['폰 화면 확인', '📱 모바일 화면 깨짐 확인'], ['검수 현황 보고', '📋 검수 완료 리스트 보고']] },
      translator: { greet: '캡틴, 번역할 메뉴 있으세요?', quick: [['새 메뉴 번역', '🌐 새 메뉴 4개국어 번역 시작'], ['베트남어 다듬기', '✍️ 베트남어 현지 표현 자연스럽게 다듬기'], ['번역 현황 보고', '📋 번역 완료 현황 보고'], ['💃 번역관 댄스', '번역관 댄스']] },
      sorter:     { greet: '방문 현황은 30분마다 보고해요.', quick: [['지금 보고해', '📊 지금 보고해'], ['상세 보기', '🔍 상세 보기'], ['어제와 비교', '📅 어제와 비교']] },
      inspector:  { greet: '2차 감찰할 가게 있으세요?', quick: [['2차 교차 감찰', '🛡️ 배포 예정 가게 2차 교차 감찰'], ['오타·링크 확인', '🔎 오타·링크 깨짐 최종 확인'], ['감찰 현황 보고', '📋 감찰 통과 현황 보고']] },
      staffing:   { greet: '오늘 인력 현황 보실까요?', quick: [['인력 배치 보고', '📅 오늘 주·야간 인력 배치 보고'], ['거래처 실적', '📊 이번 달 거래처 실적 확인'], ['💃 팀장 댄스', '인력 댄스'], ['미보고 거래처', '📋 미보고 거래처 점검']] },
      reader:     { greet: '새 메뉴판 사진 읽을까요?', quick: [['메뉴판 해석', '📑 신규 메뉴판 원문 해석 시작'], ['가격 누락 대조', '💰 가격·옵션 누락 정밀 대조'], ['해석 현황 보고', '📋 해석 완료 리스트 보고']] },
      auditor:    { greet: '배포 전 최종 점검할까요?', quick: [['최종 데이터 감사', '📊 전체 메뉴 데이터 최종 감사'], ['링크·사진 점검', '🔗 배포 링크·이미지 깨짐 점검'], ['감사 보고서 제출', '📋 감사 완료 보고서 제출']] },
      // 수아 업무 버튼(2026-11-29 캡틴 지시): 대시보드 '수아' 탭과 같은 일. 입력창에 폴더 이름·가게id를 적고 누른다(museAction)
      sua:        { greet: '캡틴, 메뉴판 초안 맡겨 주세요!', quick: [['지시문 만들기', '수아 지시문 만들기'], ['초안 처리', '수아 초안 처리'], ['비서실장에게 넘기기', '수아 초안 넘기기']] },
      yuri:       { greet: '캡틴, 홍보글이나 프롬프트 바로 도와드릴까요?', quick: [['SNS·블로그 홍보글', '유리 SNS 홍보글'], ['에셋 프롬프트 작성', '유리 에셋 프롬프트'], ['💃 유리 댄스', '유리 댄스'], ['이미지 보정 지시', '유리 이미지 보정']] },
      vip_jung:   { greet: '아우님! 커피 한잔 할까?', quick: [['커피 대접', '☕ 형님 커피 한 잔 대접하기'], ['사무실 안내', '🤝 직원들 둘러보시게 안내']] },
    };

    // 전체화면 상태창 가운데 캐릭터: 기본은 걷기 그림 정면 1장. 제미나이 영상을 넣으면 video: 'fullbody/<파일>.mp4'
    const FULLBODY = {
      // 비서실장(2026-12-02 캡틴): '프로필 영상new'에서 전신 구간만 누끼 → 투명 webm(앞뒤 반복). 예전 claude-full/idle/talk.mp4는 지우지 않음
      claude:     { video: 'status/claude-full.webm?v=1' },
      sorter:     { bgVideo: 'status/sorter-full.mp4?v=2' },
      staffing:   { bgVideo: 'status/staffing-full.mp4?v=2' },
      translator: { bgVideo: 'status/translator-full.mp4?v=2' },
      auditor:    { bgVideo: 'status/auditor-full.mp4?v=2' },
      sua:        { bgVideo: 'status/sua-full.mp4?v=3' },
      yuri:       { bgVideo: 'status/yuri-full.mp4?v=1' },
      // 운영 감찰관(2026-12-02 캡틴): '수석 감찰관-프로필 영상new'(초록 배경) 누끼 → 투명 webm(앞뒤 반복). 예전 inspector-full.mp4는 지우지 않음
      inspector:  { video: 'status/inspector-full.webm?v=1' },
      // 시각 정보 비서: 초록 배경을 지운 투명 영상(webm 알파)을 상태창 배경 위에 얹음
      finder:     { video: 'status/finder-full.webm?v=2' },
      agy: { dir: 'front' },
      // 자료 해석 비서(2026-12-02 캡틴): '자료 해석 비서-프로필 영상new'(초록 배경) 누끼 → 투명 webm(앞뒤 반복, 0.75배속)
      reader:     { video: 'status/reader-full.webm?v=1' },
    };

    // 상태창 글자에서 이모지 빼기(캡틴 지시 2026-11-27). 버튼의 data-q 값(지시 판단용)은 그대로 둔다
    function stripEmoji(el) {
      const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let t = w.nextNode(); t; t = w.nextNode()) {
        const raw = t.nodeValue, cut = raw.replace(EMOJI_RE, '');
        if (cut === raw) continue;
        t.nodeValue = cut.replace(/^\s+/, '').replace(/\s{2,}/g, ' ');
      }
      el.querySelectorAll('input[placeholder]').forEach(i => {
        const v = i.placeholder.replace(EMOJI_RE, '').trim();
        if (v !== i.placeholder) i.placeholder = v;
      });
    }

    const vEsc = s =>String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
    function visitBlock() {
      const v = latestVisits;
      if (!v) return `<div class="oa-m-visit" data-visit><p class="oa-v-empty">아직 오늘 방문 기록이 없어요. [📊 지금 보고해]를 누르면 바로 읽어 와요.</p></div>`;
      return `<div class="oa-m-visit" data-visit>
          <div class="oa-v-head"><b>📊 ${vEsc(v.hm)} 방문 보고</b><span>오늘 ${v.vis}명${v.d30 ? ` · 30분 새 ${v.d30}명` : ''}</span></div>
          <ul>${v.lines.map(l => `<li>${vEsc(l)}</li>`).join('')}</ul>
        </div>`;
    }

    // 새 30분 보고가 오면 선별팀 팀장이 캡틴 앞으로 걸어와 말풍선으로 보고 → 자리로 돌아감 (한 보고에 한 번)
    function visitWalkReport() {
      const v = latestVisits, n = npcs.sorter, c = CHARS.sorter;
      if (!v || !n || !c || String(v.id) === lsGet('oa_visit_shown')) return;
      if (briefingActive || document.hidden || n.mode !== 'idle' || realBusySet.has('sorter') || activeTalkNpc) return;
      lsSet('oa_visit_shown', v.id);
      const [tx, ty] = getSpotNearCaptain();
      log(`📊 선별팀 팀장이 ${v.hm} 방문 현황 보고하러 캡틴에게 갑니다`);
      walkNpcSafe('sorter', tx, ty, {
        bubble: '📊 방문 현황 보고드리러 갑니다!', bubbleType: 'ok',
        onArrive: () => {
          n.mode = 'stand';
          faceEachOther(n, npcs.captain);
          n.bubble = v.speech; n.bubbleType = 'ok';
          voice('sorter', 'visit', 0.1);
          setTimeout(() => {
            if (activeTalkNpc && activeTalkNpc.id === 'sorter') return; // 캡틴이 눌러 대화 중이면 그대로
            if (n.bubble === v.speech) n.bubble = '';
            if (!briefingActive) walkNpcSafe('sorter', c.home[0], c.home[1], { onArrive: () => seatNpc('sorter') });
          }, 9000);
        },
      });
    }

    function faceEachOther(a, b) {
      const dx = b.x - a.x, dy = b.y - a.y;
      a.dir = Math.abs(dy) >= Math.abs(dx) ? (dy < 0 ? 'back' : 'front') : (dx >= 0 ? 'east' : 'west');
      b.dir = Math.abs(dy) >= Math.abs(dx) ? (dy > 0 ? 'back' : 'front') : (dx < 0 ? 'east' : 'west');
    }

    let activeTalkNpc = null;

    function resumeTalkNpc(keepOrderBubble = false) {
      if (!activeTalkNpc) return;
      const n = activeTalkNpc;
      activeTalkNpc = null;
      const st = n.pausedState;
      n.pausedState = null;
      if (!st) return;

      // 대화창을 닫으면 직원이 캡틴 앞에서 A* 안전 동선으로 자기 자리로 걸어 돌아가 착석!
      const c = CHARS[n.id];
      n.emote = null; n.emoteLoop = false;
      n.path = []; n.onArrive = null;
      if (Math.hypot(n.x - c.home[0], n.y - c.home[1]) < 3.5) {
        seatNpc(n.id);
        if (keepOrderBubble) { n.bubble = st.orderBubble || n.bubble; }
      } else {
        walkNpcSafe(n.id, c.home[0], c.home[1], {
          bubble: keepOrderBubble ? n.bubble : '↩ 자리로 돌아가겠습니다!',
          bubbleType: keepOrderBubble ? n.bubbleType : '',
          onArrive: () => seatNpc(n.id)
        });
      }
    }

    function getSpotNearCaptain() {
      const cap = npcs.captain;
      const atDesk = (cap.mode === 'idle') || Math.hypot(cap.x - CHARS.captain.home[0], cap.y - CHARS.captain.home[1]) < 4.5;
      if (atDesk) return [50.0, 29.8]; // 캡틴이 대표석에 앉아 있으면 단상 앞 정중앙 보고 위치!
      const cands = [
        [cap.x, cap.y + 4.8], [cap.x + 5.0, cap.y], [cap.x - 5.0, cap.y],
        [cap.x, cap.y - 4.8], [cap.x + 4.0, cap.y + 4.0], [cap.x - 4.0, cap.y + 4.0],
        [cap.x + 4.0, cap.y - 4.0], [cap.x - 4.0, cap.y - 4.0],
        // 좁은 방·책상 옆에서도 대표석으로 튀지 않도록 더 가까운 반경(2.8~3.2) → 캡틴 본인 좌표까지 단계 탐색!
        [cap.x, cap.y + 3.0], [cap.x + 3.0, cap.y], [cap.x - 3.0, cap.y], [cap.x, cap.y - 3.0],
        [cap.x + 2.2, cap.y + 2.2], [cap.x - 2.2, cap.y + 2.2], [cap.x + 2.2, cap.y - 2.2], [cap.x - 2.2, cap.y - 2.2],
        [cap.x, cap.y],
      ];
      for (const [tx, ty] of cands) {
        if (canWalk(tx, ty)) return [tx, ty];
      }
      return [cap.x, cap.y];
    }

    // ---- 대화창 자리 정하기: 확대 카메라까지 반영한 '실제 화면 위치'로 캡틴·대화 상대(말풍선 포함)를 피함
    function charScreenBox(p) {
      const z = cam.z || 1, tx = cam.tx || 0, ty = cam.ty || 0;
      // 머리 위 말풍선까지 가리지 않게 위쪽 여유를 넉넉히(-24, 키 232 기준)
      return { x0: tx + (p.x - 5) * z, x1: tx + (p.x + 5) * z, y0: ty + (p.y - 24) * z, y1: ty + (p.y + 4) * z };
    }
    function placeModal() {
      if (modalBack.hidden || !modalTargets.length || modal.classList.contains('kbd-top') || modal.classList.contains('oa-full')) return;
      const wrap = root.querySelector('.oa-rot-wrap');
      const W = wrap.clientWidth || 1, H = wrap.clientHeight || 1;
      const mw = modal.offsetWidth / W * 100, mh = modal.offsetHeight / H * 100;
      // 위 HUD(레벨·전체 보기)·아래 직원 바를 되도록 피하되, 자리가 모자라면 여백을 줄임
      let padT = 9, padB = 12;
      if (mh + padT + padB > 98) { padT = 1; padB = 1; }
      const padX = 1;
      const span = (lo, hi) => lo <= hi ? [lo, (lo + hi) / 2, hi] : [50];
      const xs = span(mw / 2 + padX, 100 - mw / 2 - padX);
      const ys = span(mh / 2 + padT, 100 - mh / 2 - padB);
      const boxes = modalTargets.map(charScreenBox);
      const overlap = (cx, cy) => boxes.reduce((s, b) => {
        const ox = Math.max(0, Math.min(cx + mw / 2, b.x1) - Math.max(cx - mw / 2, b.x0));
        const oy = Math.max(0, Math.min(cy + mh / 2, b.y1) - Math.max(cy - mh / 2, b.y0));
        return s + ox * oy;
      }, 0);
      // 지금 자리가 아무도 안 가리면 그대로 둠(창이 이리저리 흔들리지 않게)
      if (modalSlot && overlap(modalSlot.x, modalSlot.y) === 0
          && xs.some(x => Math.abs(x - modalSlot.x) < 0.5) && ys.some(y => Math.abs(y - modalSlot.y) < 0.5)) return;
      let best = null, bestScore = Infinity;
      for (const x of xs) for (const y of ys) {
        let minDist = Infinity;
        for (const b of boxes) minDist = Math.min(minDist, Math.hypot(x - (b.x0 + b.x1) / 2, y - (b.y0 + b.y1) / 2));
        const score = overlap(x, y) * 1000 - minDist;
        if (score < bestScore) { bestScore = score; best = { x, y }; }
      }
      modalSlot = best;
      modal.style.left = `${best.x}%`;
      modal.style.top = `${best.y}%`;
    }

    let statusAnimTimer = null;
    function stopStatusCharAnim() {
      if (statusAnimTimer) { clearTimeout(statusAnimTimer); statusAnimTimer = null; }
    }
    const STATUS_ACT_ORDER = {
      reader:     ['analyze', 'cheer', 'coffee', 'dance'],
      finder:     ['photo'],
      agy:        ['inspect'],
      translator: [],
      sorter:     [],
      staffing:   [],
      inspector:  ['sideBow', 'dance'],
      auditor:    [],
      captain:    ['greet', 'coffee', 'praise'],
      vip_jung:   ['greet', 'talk', 'thumb', 'coffee'],
    };
    function startStatusCharAnim(hit, imgEl, baseSrc) {
      stopStatusCharAnim();
      if (!imgEl) return;
      const wset = imgs.walk[hit];
      if (!wset) return;
      const order = STATUS_ACT_ORDER[hit] || ['drink', 'snack'];
      const clips = [];
      for (const act of order) {
        const arr = (wset[act] || []).filter(im => im && im.complete && im.naturalWidth > 0).map(im => im.src);
        if (arr.length >= 2) clips.push({ act, frames: arr });
      }
      if (!clips.length) return;
      let clipIdx = 0, frameIdx = 0, resting = true;
      const step = () => {
        if (modalBack.hidden || !document.body.contains(imgEl)) { stopStatusCharAnim(); return; }
        if (resting) {
          imgEl.src = baseSrc;
          resting = false;
          frameIdx = 0;
          statusAnimTimer = setTimeout(step, 1500);
          return;
        }
        const clip = clips[clipIdx % clips.length];
        const isShort = clip.frames.length <= 4;
        const totalFrames = isShort ? clip.frames.length * 2 : clip.frames.length;
        if (frameIdx < totalFrames) {
          imgEl.src = clip.frames[frameIdx % clip.frames.length];
          frameIdx++;
          statusAnimTimer = setTimeout(step, isShort ? 680 : 220);
        } else {
          clipIdx = (clipIdx + 1) % clips.length;
          resting = true;
          statusAnimTimer = setTimeout(step, 260);
        }
      };
      statusAnimTimer = setTimeout(step, 1200);
    }

    // 📱 폰 뒤로가기 = Esc: 대화창을 열 때 기록 1칸(oaModal)을 넣어, 뒤로가기 한 번은 대화창만 닫고 한 번 더면 전체화면을 닫음(2026-11-29)
    let modalHist = false;      // 대화창용 기록 칸이 있는지
    let modalHistBack = false;  // 코드가 그 칸을 빼는 중(history.back 결과 popstate는 무시)
    let modalHistWant = false;  // 빼는 중에 새 대화창이 열림 → 다 뺀 뒤 다시 넣기
    function pushModalHist() {
      if (modalHist) return;
      if (modalHistBack) { modalHistWant = true; return; }
      try { history.pushState(Object.assign({}, history.state || {}, { oaModal: 1 }), ''); modalHist = true; } catch {}
    }
    window.addEventListener('popstate', () => {
      if (modalHistBack) {
        modalHistBack = false;
        if (modalHistWant) { modalHistWant = false; if (!modalBack.hidden || (westModalBack && !westModalBack.hidden)) pushModalHist(); }
        return;
      }
      if (modalHist && !(history.state && history.state.oaModal)) {
        modalHist = false;
        if (!modalBack.hidden) closeTalkModal(false);
        if (westModalBack && !westModalBack.hidden) closeWestModal();
      }
    });

    // 영업 화면(#tab-sales)을 프로필 안으로 잠깐 옮겨 온다. 닫으면 원래 자리로(sales.js 가 #tab-sales 를 id로 찾기 때문에 복사 대신 이동)
    let salesHome = null;
    function mountSales(slot) {
      const t = document.getElementById('tab-sales'); if (!t || !slot) return;
      if (!salesHome) salesHome = { parent: t.parentNode, next: t.nextSibling, hidden: t.hidden };
      slot.append(t); t.hidden = false;
      if (window.Sales) window.Sales.open();
      // 영업 화면이 그려지면서 브라우저가 게임 화면(.oa-rot-wrap)을 옆으로 밀어 창이 잘려 보이는 것을 막는다
      const wrap = slot.closest('.oa-rot-wrap');
      const fix = () => { if (wrap) { wrap.scrollLeft = 0; wrap.scrollTop = 0; } };
      fix(); [100, 400, 1200].forEach(ms => setTimeout(fix, ms));
    }
    function unmountSales() {
      const t = document.getElementById('tab-sales'); if (!t || !salesHome) return;
      salesHome.parent.insertBefore(t, salesHome.next && salesHome.next.parentNode === salesHome.parent ? salesHome.next : null);
      t.hidden = salesHome.hidden; salesHome = null;
    }
    function closeTalkModal(keepOrderBubble = false) {
      if (modalHist && !modalBack.hidden) {
        modalHist = false;
        modalHistBack = true;
        try { history.back(); } catch { modalHistBack = false; }
      }
      stopStatusCharAnim();
      if (!modalBack.hidden) SFX.close();
      modal.classList.remove('kbd-top');
      modalBack.hidden = true;
      resumeTalkNpc(keepOrderBubble);
    }

    // 모바일·낮은 화면에서 입력창에 포커스(키보드 올라옴) 시 대화창을 화면 최상단 슬림 입력바로 고정해 키보드 가림 방지!
    const isCompactKbd = () => window.matchMedia('(pointer: coarse), (max-width: 960px), (max-height: 540px)').matches;
    let kbdBlurTimer = null;
    modal.addEventListener('focusin', e => {
      if (!e.target?.matches?.('input, textarea')) return;
      if (kbdBlurTimer) { clearTimeout(kbdBlurTimer); kbdBlurTimer = null; }
      if (isCompactKbd()) {
        modal.classList.add('kbd-top');
        modal.scrollTop = 0;
        // 모바일 키보드에서 커서 앞쪽('<가게명>')이 보이도록 좌측 스크롤 보정
        requestAnimationFrame(() => { try { e.target.scrollLeft = 0; } catch {} });
      }
    });
    modal.addEventListener('focusout', e => {
      if (!e.target?.matches?.('input, textarea')) return;
      if (kbdBlurTimer) clearTimeout(kbdBlurTimer);
      kbdBlurTimer = setTimeout(() => {
        if (!modal.contains(document.activeElement) || !document.activeElement?.matches?.('input, textarea')) {
          modal.classList.remove('kbd-top');
          if (!modalBack.hidden) placeModal();
        }
      }, 220);
    });

    function openTalkModal(hit) {
      // 이전 대화 중인 직원이 있었다면 먼저 자기 자리로 복귀
      if (activeTalkNpc && activeTalkNpc.id !== hit) resumeTalkNpc(false);

      const c = CHARS[hit], n = npcs[hit], cap = npcs.captain;
      const dcfg = DIALOG_CFG[hit] || { greet: '캡틴, 지시하실 일 있으세요?', quick: [['업무 보고', '📋 현재 업무 보고']] };

      if (hit !== 'captain') {
        const wasSeated = (n.mode === 'idle' || n.mode === 'work');
        if (!n.pausedState) {
          n.pausedState = {
            mode: n.mode,
            dir: n.dir,
            wasSeated,
            path: n.path.map(p => [p[0], p[1]]),
            onArrive: n.onArrive,
            bubble: n.bubble,
            bubbleType: n.bubbleType,
          };
        }
        n.emote = null; n.emoteLoop = false;
        n.path = []; n.onArrive = null;
        activeTalkNpc = n;

        // 직원을 클릭하면 무조건 캡틴 앞으로 걸어와서 마주 보고 대기!
        const [tx, ty] = getSpotNearCaptain();
        const alreadyClose = !wasSeated && Math.hypot(n.x - tx, n.y - ty) < 3.2;
        if (alreadyClose) {
          n.mode = 'stand';
          faceEachOther(n, cap);
          n.bubble = '💬 캡틴, 지시하실 게 있으신가요?';
          n.bubbleType = 'meet';
        } else {
          if (wasSeated && c.standPos) { n.x = c.standPos[0]; n.y = c.standPos[1]; }
          walkNpcSafe(hit, tx, ty, {
            force: true,
            speedMult: 2.4, // 2026-12-02 캡틴 요청: 직원을 누르면 빠른 걸음으로 캡틴 앞으로
            bubble: '🏃 네 캡틴, 바로 가겠습니다!',
            bubbleType: 'meet',
            onArrive: () => {
              if (activeTalkNpc !== n) return;
              n.mode = 'stand';
              faceEachOther(n, cap);
              n.bubble = '💬 캡틴, 지시하실 게 있으신가요?';
              n.bubbleType = 'meet';
            }
          });
        }
      }

      const escHtml = s => String(s || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
      const parseApprovalChoices = ord => {
        if (!ord) return [];
        const lastAi = [...(ord.turns || [])].reverse().find(t => t.by === 'claude')?.text || '';
        const src = `${ord.approval || ''}\n${lastAi}`;
        const found = [];
        const seen = new Set();
        // 1) "1. ...", "2) ...", "① ..." 또는 "가-1 ..." 패턴 파싱
        for (const raw of src.split(/\r?\n/)) {
          const line = raw.trim();
          let m = line.match(/^(?:([1-4])[.)]|([①②③④]))\s+(.{2,60})/);
          if (m) {
            const circ = { '①': '1', '②': '2', '③': '3', '④': '4' };
            const num = m[1] || circ[m[2]];
            const lbl = m[3].replace(/\*\*/g, '').trim().slice(0, 34);
            if (!seen.has(num)) { seen.add(num); found.push({ num, label: lbl, replyText: `${num}번으로 진행해 주세요 (${lbl})`, approve: false }); }
            continue;
          }
          m = line.match(/^([가나다라]-[1-4])[.:)\s]+(.{2,60})/);
          if (m && found.length < 4) {
            const key = m[1], lbl = m[2].replace(/\*\*/g, '').trim().slice(0, 30);
            if (!seen.has(key)) { seen.add(key); found.push({ num: String(found.length + 1), label: `${key} ${lbl}`, replyText: key, approve: false }); }
          }
        }
        if (found.length >= 2) return found.slice(0, 4);
        // 2) 번호 선택지가 따로 없으면 기본 1·2·3 결재 선택지 제공
        const isDeployOnly = !ord.approval && ord.deploy?.length && ord.deployState !== 'done';
        return [
          isDeployOnly
            ? { num: '1', label: '배포 확정', action: 'deploy' }
            : { num: '1', label: '✅ 확정 진행 (승인)', replyText: '확정합니다. 진행해 주세요.', approve: true },
          { num: '2', label: '✏️ 수정 요청 (직접 입력)', action: 'edit' },
          { num: '3', label: '📋 결재 내용 자세히 보기', action: 'openOrder' },
        ];
      };

      const OA_TO_DASH = {
        captain: 'captain', claude: 'claude', finder: 'finder', agy: 'agy',
        reader: 'menu-reader', inspector: 'codex', auditor: 'reviewer',
        translator: 'polisher', staffing: 'staffing', sorter: 'sorting'
      };
      const dashId = OA_TO_DASH[hit] || hit;
      // 이 직원에게 걸려 있는 결재 대기 건 (비서실장/캡틴은 첫 결재 건, 다른 직원은 본인 참여 결재 건)
      const npcAppr = pendingApprovals.find(o => (hit === 'claude' || hit === 'captain') || (o.worked || []).includes(dashId))
        || (hit === 'claude' ? pendingApprovals[0] : null);
      const apprChoices = npcAppr ? parseApprovalChoices(npcAppr) : [];
      const apprHtml = npcAppr ? `
        <div class="oa-m-appr">
          <div class="oa-appr-head">
            <span class="oa-appr-badge">🔔 결재 대기</span>
            <strong class="oa-appr-title">${escHtml((npcAppr.title || npcAppr.text || '결재 건').slice(0, 26))}</strong>
            <button type="button" class="oa-appr-go" data-open-order="${escHtml(npcAppr.id)}">📋 결재 내용</button>
          </div>
          ${npcAppr.approval ? `<p class="oa-appr-desc">${escHtml(npcAppr.approval.slice(0, 95))}</p>` : (npcAppr.deploy?.length ? `<p class="oa-appr-desc">배포 대기: ${escHtml(npcAppr.deploy.join(', '))}</p>` : '')}
          <div class="oa-appr-choices">
            ${apprChoices.map((ch, idx) => `<button type="button" class="oa-appr-opt" data-appr-idx="${idx}"><span class="oa-appr-num">${escHtml(ch.num)}</span><span class="oa-appr-lbl">${escHtml(ch.label)}</span></button>`).join('')}
          </div>
        </div>` : '';

      const fallbackOrder = npcAppr || latestOrders.find(o => (o.worked || []).includes(dashId)) || latestOrders[0];
      const orderBtn = (opts.onOpenOrder && fallbackOrder)
        ? `<button type="button" class="oa-q-btn appr-link" data-open-order="${escHtml(fallbackOrder.id)}">📋 ${npcAppr ? '결재 내용 보기' : '결재·지시 보기'}</button>` : '';
      const salesBtn = (hit === 'claude' && window.Sales) ? `<button type="button" class="oa-q-btn" data-open-sales>영업 자료</button>` : '';
      const detailBtn = opts.onOpenDetail
        ? `<button type="button" class="oa-q-btn detail" data-open-detail>👤 직원 상세</button>` : '';
      const q = activeQuests[hit];
      const questHtml = (!npcAppr && q && q.kind !== 'visits') ? `
        <div class="oa-m-quest ${q.type === 'ask' ? 'done' : ''}">
          <span class="oa-m-quest-txt">${q.type === 'exc' ? '❗ [퀘스트] ' : '✅ [완료 보고] '}${q.title}</span>
          <button type="button" class="oa-m-quest-btn" data-quest-act>${q.actionLabel}</button>
        </div>` : '';
      const visitHtml = (hit === 'sorter') ? visitBlock() : '';
      if (hit === 'sorter' && latestVisits) { lsSet('oa_visit_read', latestVisits.id); if (activeQuests.sorter?.kind === 'visits') { delete activeQuests.sorter; updateRpgHud(); } }
      SFX.tap();
      if (hit !== 'captain') voice(hit, 'call', 0.12, { interrupt: true });
      // 전체화면 상태창: 게임 안에서는 NPC처럼 짧게 말하고, 자세한 내용은 대시보드에서(캡틴 지시 2026-11-27)
      const cut = (t, n) => { t = noEmoji(t).replace(/["“”]/g, ''); return t.length > n ? t.slice(0, n) + '…' : t; };
      const talk = [];
      let choices = '';
      if (npcAppr) {
        talk.push('결재 기다리는 게 있어요.');
        talk.push(`"${cut(npcAppr.title || npcAppr.text || '결재 건', 13)}"`);
        choices = apprChoices.map((ch, idx) => `<button type="button" class="oa-f-choice" data-appr-idx="${idx}">${escHtml(cut(ch.label, 12))}</button>`).join('');
      } else if (hit === 'sorter' && latestVisits) {
        const v = latestVisits;
        const diff = v.ydayVis == null ? null : v.vis - v.ydayVis;
        talk.push(`오늘 ${v.vis}명 다녀갔어요. (${v.hm})`);
        if (diff != null) talk.push(diff > 0 ? `어제보다 ${diff}명 많아요!` : diff < 0 ? `어제보다 ${-diff}명 적어요.` : '어제랑 똑같아요.');
      } else if (q && q.kind !== 'visits') {
        talk.push(q.type === 'exc' ? '확인하실 게 있어요!' : '작업 하나 끝냈어요!');
        talk.push(cut(q.title, 15));
        choices = `<button type="button" class="oa-f-choice" data-quest-act>${escHtml(cut(q.actionLabel, 12))}</button>`;
      } else {
        talk.push(dcfg.greet);
      }
      const tabs = [{ id: 'work', label: '대화' }];
      const firstTab = 'work';
      const fb = FULLBODY[hit] || {};
      const bodyV = (hit === 'claude' || hit === 'inspector') ? 'swap1' : 'orig2k_df4';
      const bodyImg = `/static/office-anime/assets/walk/${c.asset || hit}-${fb.dir || 'front'}-${fb.frame || 1}.webp?v=${bodyV}`;
      const bgVidHtml = fb.bgVideo
        ? `<video class="oa-f-bgvid" src="/static/office-anime/assets/${fb.bgVideo}" autoplay muted loop playsinline></video>`
        : '';
      const bodyHtml = fb.bgVideo ? '' : (fb.video
        ? `<video class="oa-f-body" src="/static/office-anime/assets/${fb.video}" poster="${bodyImg}" autoplay muted loop playsinline></video>`
        : `<img class="oa-f-body" src="${bodyImg}" alt="${c.name}">`);
      modal.classList.add('oa-full');
      modal.innerHTML = `
        <div class="oa-f-bg">${bgVidHtml}</div>
        <button type="button" class="oa-f-close" data-close aria-label="닫기">×</button>
        <div class="oa-f-left">
          <div class="oa-f-tabs">
            ${tabs.map(t => `<button type="button" class="oa-f-tab ${t.id === firstTab ? 'on' : ''}" data-tab="${t.id}">${t.label}</button>`).join('')}
          </div>
          <div class="oa-f-panel">
            <div class="oa-f-page" data-page="work">
              <div class="oa-f-say"><span class="oa-f-who">${c.name}</span>${talk.map(t => `<p>${escHtml(t)}</p>`).join('')}</div>
              <div class="oa-m-res oa-f-say oa-f-reply" data-res hidden></div>
              <div class="oa-f-choices oa-f-muse-list" data-muse-list hidden></div>
              ${choices ? `<div class="oa-f-choices">${choices}</div>` : ''}
            </div>
          </div>
        </div>
        <div class="oa-f-char">${bodyHtml}</div>
        <div class="oa-f-right">
          <div class="oa-f-name"><b>${c.name}</b><span>${c.role}</span></div>
          <div class="oa-f-btns">
            ${orderBtn}
            ${dcfg.quick.map(q => { const [lb, od] = Array.isArray(q) ? q : [q, q]; return `<button type="button" class="oa-q-btn" data-q="${escHtml(od)}">${escHtml(lb)}</button>`; }).join('')}
            ${salesBtn}
            ${detailBtn}
          </div>
        </div>
        <form class="oa-m-form oa-f-form" data-order-form>
          <input type="text" name="msg" placeholder="${hit === 'sua' ? '드라이브 가게 폴더 이름(예: 기사식당) 또는 가게id' : `${c.name}에게 직접 지시할 내용을 입력하세요…`}" autocomplete="off" required>
          <button type="submit">📣 지시 전달</button>
        </form>`;
      stripEmoji(modal);
      if (!fb.bgVideo && !fb.video) {
        startStatusCharAnim(hit, modal.querySelector('.oa-f-body'), bodyImg);
      } else {
        stopStatusCharAnim();
      }
      if (!modal._noEmojiObs) {
        // 나중에 바뀌는 안내 글(지시 전달 결과 등)에도 이모지가 들어가지 않게
        modal._noEmojiObs = new MutationObserver(() => { if (modal.classList.contains('oa-full')) stripEmoji(modal); });
        modal._noEmojiObs.observe(modal, { childList: true, subtree: true, characterData: true });
      }
      modal.querySelectorAll('[data-tab]').forEach(tb => tb.addEventListener('click', () => {
        SFX.tap();
        modal.querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('on', x === tb));
        modal.querySelectorAll('[data-page]').forEach(p => { p.hidden = p.dataset.page !== tb.dataset.tab; });
      }));

      modal.querySelectorAll('[data-open-order]').forEach(btn => {
        btn.addEventListener('click', () => {
          SFX.tap();
          const oid = btn.dataset.openOrder;
          closeTalkModal(false);
          if (opts.onOpenOrder && oid) opts.onOpenOrder(oid);
          else if (opts.onOpenDetail) opts.onOpenDetail(dashId);
        });
      });
      modal.querySelectorAll('[data-appr-idx]').forEach(btn => {
        btn.addEventListener('click', async () => {
          const ch = apprChoices[Number(btn.dataset.apprIdx)];
          if (!ch || !npcAppr) return;
          if (ch.action === 'deploy') {
            btn.disabled = true;
            const resEl = modal.querySelector('[data-res]');
            if (resEl) { resEl.hidden = false; resEl.textContent = '배포 준비할게요, 잠시만요…'; }
            if (opts.onDeployOrder) {
              const r = await opts.onDeployOrder(npcAppr.id);
              if (r?.error) {
                btn.disabled = false;
                if (resEl) resEl.textContent = '잘 안 됐어요. 다시 해 주세요.';
                return;
              }
            } else if (opts.onOpenOrder) {
              closeTalkModal(false);
              opts.onOpenOrder(npcAppr.id);
              return;
            }
            SFX.fanfare();
            playCaptainAction('stamp');
            spawnBurst(n.x, n.y, '🚀 배포 시작! +150 EXP', 150);
            n.bubble = `🚀 [${(npcAppr.deploy || []).join(', ') || '가게'}] 배포를 바로 시작합니다!`;
            n.bubbleType = 'ok';
            if (resEl) resEl.textContent = '배포 시작했어요!';
            setTimeout(() => closeTalkModal(true), 900);
            return;
          }
          if (ch.action === 'openOrder') {
            SFX.tap();
            closeTalkModal(false);
            if (opts.onOpenOrder) opts.onOpenOrder(npcAppr.id);
            return;
          }
          if (ch.action === 'edit') {
            SFX.tap();
            const inp = modal.querySelector('input[name="msg"]');
            if (inp) { inp.value = '수정 요청: '; inp.focus(); }
            const resEl = modal.querySelector('[data-res]');
            if (resEl) { resEl.hidden = false; resEl.textContent = '어떻게 고칠까요? 적어 주세요.'; }
            return;
          }
          const resEl = modal.querySelector('[data-res]');
          if (resEl) { resEl.hidden = false; resEl.textContent = '네, 전달할게요…'; }
          if (opts.onReplyOrder) {
            const r = await opts.onReplyOrder({ id: npcAppr.id, text: ch.replyText || ch.label, approve: !!ch.approve });
            if (r?.error) { if (resEl) resEl.textContent = '잘 안 됐어요. 다시 해 주세요.'; return; }
          }
          SFX.fanfare();
          if (ch.approve) playCaptainAction('stamp');
          else if (hit !== 'captain') voice(hit, 'ok', 0.25);
          spawnBurst(n.x, n.y, '✅ 결재 완료! +100 EXP', 100);
          n.bubble = `✅ [${ch.num}번] 결재 확인했습니다! 바로 진행합니다!`;
          n.bubbleType = 'ok';
          if (resEl) resEl.textContent = '알겠습니다, 진행할게요!';
          setTimeout(() => closeTalkModal(true), 850);
        });
      });
      modal.querySelector('[data-open-sales]')?.addEventListener('click', () => { SFX.tap(); closeTalkModal(false); openWestModal('west_sales'); });
      modal.querySelector('[data-open-detail]')?.addEventListener('click', () => {
        SFX.tap();
        closeTalkModal(false);
        opts.onOpenDetail(dashId);
      });
      modal.querySelector('[data-quest-act]')?.addEventListener('click', async () => {
        if (!q) return;
        if (q.kind === 'visits') {
          SFX.tap();
          lsSet('oa_visit_read', q.reportId);
          delete activeQuests[hit];
          updateRpgHud();
          closeTalkModal(false);
          opts.onOpenVisits?.();
        } else if (q.kind === 'newshop' && q.shopName) {
          SFX.send();
          spawnBurst(n.x, n.y, '+100 EXP', 100);
          sendOrder(`${q.shopName} 사진 수집기로 올렸어. 가게 찾기용으로 만들어줘`);
        } else if (q.kind === 'seen' && q.orderId && opts.onMarkSeen) {
          SFX.fanfare();
          voice(hit, 'done', 0.3);
          spawnBurst(n.x, n.y, '🎉 +50 EXP', 50);
          delete activeQuests[hit];
          updateRpgHud();
          closeTalkModal(false);
          await opts.onMarkSeen(q.orderId);
        } else if (opts.onOpenDetail) {
          SFX.tap();
          closeTalkModal(false);
          opts.onOpenDetail(OA_TO_DASH[hit] || hit);
        }
      });

      const sendOrder = async text => {
        const resEl = modal.querySelector('[data-res]');
        resEl.hidden = false;
        resEl.textContent = '잠시만요, 전달할게요…';
        log(`📣 캡틴 → ${c.name}: "${text}"`);

        if (hit === 'captain') {
          if (text.includes('새 가게')) {
            const inp = modal.querySelector('input[name="msg"]');
            if (inp) {
              inp.value = '가게명 사진 수집기로 올렸어. 가게 찾기용으로 만들어줘';
              inp.focus();
              inp.setSelectionRange(0, 3); // '가게명'만 바로 선택되어 치자마자 교체 가능!
            }
            resEl.hidden = false;
            resEl.textContent = '"가게명"만 바꿔서 보내 주세요.';
            return;
          }
          if (text.includes('커피')) { closeTalkModal(false); playCaptainAction('coffee'); return; }
          if (text.includes('인사')) { closeTalkModal(false); playCaptainAction('greet'); return; }
          if (text.includes('발차기') || text.includes('태권도')) { closeTalkModal(false); playCaptainAction('kick'); return; }
          if (['주먹', '펀치', '복싱', '격투'].some(w => text.includes(w))) { closeTalkModal(false); playCaptainAction('punch'); return; }
          if (text.includes('복귀')) { closeTalkModal(false); sitCaptainBack(); return; }
        }
        if (hit === 'sorter' && text === '🔍 상세 보기') { closeTalkModal(false); opts.onOpenVisits?.(); return; }
        if (hit === 'sorter' && text === '📅 어제와 비교') {
          const v = latestVisits;
          resEl.textContent = !v ? '아직 오늘 방문 기록이 없어요.'
            : v.ydayVis == null ? '어제 기록은 아직 없어요.'
            : (v.vis - v.ydayVis > 0 ? `어제보다 ${v.vis - v.ydayVis}명 많아요!` : v.vis - v.ydayVis < 0 ? `어제보다 ${v.ydayVis - v.vis}명 적어요.` : '어제랑 똑같아요.');
          return;
        }
        if (hit === 'sorter' && text === '📊 지금 보고해') {
          resEl.textContent = '📡 방문 기록을 새로 읽는 중…';
          const r = opts.onVisitsRefresh ? await opts.onVisitsRefresh().catch(() => null) : null;
          if (!r || r.error || !r.report) { resEl.textContent = `⚠️ 못 읽었어요: ${r?.error || '대시보드 서버(다시 켜야 할 수 있어요) 또는 관리자 키 확인'}`; return; }
          latestVisits = r.report;
          lsSet('oa_visit_shown', r.report.id); lsSet('oa_visit_read', r.report.id);
          const box = modal.querySelector('[data-visit]');
          if (box) box.outerHTML = visitBlock();
          resEl.textContent = `오늘 ${r.report.vis}명이에요. (${r.report.hm})`;
          voice(hit, 'done', 0.2);
          n.bubble = r.report.speech; n.bubbleType = 'ok';
          setTimeout(() => { if (n.bubble === r.report.speech) n.bubble = ''; }, 9000);
          placeModal();
          return;
        }
        if (hit === 'sua' || text === '수아 초안 넘기기') { await museAction(text, resEl); return; }
        if (hit === 'yuri') { await yuriAction(text, resEl); return; }
        if (hit === 'staffing' && (text === '인력 댄스' || /인력\s*댄스|팀장\s*댄스|춤춰|댄스\s*해/.test(text))) {
          closeTalkModal(false);
          staffingSoloDance();
          return;
        }
        if (hit === 'translator' && (text === '번역관 댄스' || /번역관\s*댄스|춤춰|댄스\s*해/.test(text))) {
          closeTalkModal(false);
          translatorSoloDance();
          return;
        }
        if (hit === 'claude' && text.includes('커피')) {
          activeTalkNpc = null; n.pausedState = null; modalBack.hidden = true; serveCoffee(); return;
        }

        const fullOrder = (hit === 'claude' || hit === 'captain') ? text : `[${c.name} 담당] ${text}`;
        try {
          if (opts.onSendOrder) {
            const r = await opts.onSendOrder({ text: fullOrder, when: '', argon: false });
            resEl.textContent = r?.error ? '전달이 안 됐어요. 다시 해 주세요.' : '네, 바로 시작할게요!';
          } else {
            const r = await fetch('/api/order', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'X-Dashboard': '1' },
              body: JSON.stringify({ text: fullOrder })
            });
            resEl.textContent = r.ok ? '네, 바로 시작할게요!' : '네, 알겠습니다! (시연)';
          }
        } catch {
          resEl.textContent = '네, 알겠습니다!';
        }
        SFX.send();
        if (hit !== 'captain') voice(hit, 'ok', 0.25);
        spawnBurst(n.x, n.y, '+80 EXP', 80);
        n.bubble = `✅ 네 캡틴! "${text.slice(0, 14)}${text.length > 14 ? '…' : ''}" 진행하겠습니다!`;
        n.bubbleType = 'ok';
        setTimeout(() => closeTalkModal(true), 850);
        setTimeout(() => { if (n.bubble.startsWith('✅ 네 캡틴')) n.bubble = ''; }, 4500);
      };

      // 수아 업무(대시보드 수아 탭과 같은 서버 기능 /api/muse*, 2026-11-29). 지시문은 복사만 하고 뮤즈에 보내기는 캡틴이 직접(외부 발송)
      const yuriAction = async (text, resEl) => {
        const inp = modal.querySelector('input[name="msg"]');
        const listEl = modal.querySelector('[data-muse-list]');
        const typed = (inp?.value || '').trim();
        const hideList = () => { if (listEl) { listEl.hidden = true; listEl.innerHTML = ''; } };
        const say = t => { resEl.hidden = false; resEl.textContent = t; placeModal(); };
        const copyText = async str => {
          try { await navigator.clipboard.writeText(str); return true; } catch {}
          const ta = document.createElement('textarea');
          ta.value = str; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
          document.body.appendChild(ta); ta.select();
          let ok = false; try { ok = document.execCommand('copy'); } catch {}
          ta.remove(); return ok;
        };
        const buildStorePromo = st => {
          if (!st) {
            return `[수행비서 유리 · QR메뉴 서비스 전체 SNS·블로그 홍보 작성 지시]\n서비스: 베트남·한국 다국어 QR 디지털 메뉴판 (https://stores.qrmenuasia.com)\n\n1) 네이버 블로그용 소개글 (제목 3안 + 본문 800자 + 핵심 해시태그 10개)\n2) 인스타그램·스레드·페이스북용 짧은 홍보 문구 3종 (이모지·CTA 포함)\n3) 사장님·손님 공감 포인트(5개국어 자동 번역, 음식 사진 보며 간편 주문, 무료 등록 가능)를 자연스럽게 녹여서 작성해 주세요.`;
          }
          const kindKo = st.kind === 'full' ? '정식 계약 매장' : '가게 찾기용 매장';
          return `[수행비서 유리 · 가게 맞춤 SNS·블로그 홍보 작성 지시]\n가게명: ${st.name} (${kindKo})\n대표 메뉴: ${st.sub || '인기 메뉴'}\n등록 메뉴 수: ${st.menuItems || '?'}개\nQR메뉴판 주소: ${st.url || ''}\n\n1) 네이버 블로그용 매장 소개글 (제목 3안 + 본문 800자 + 위 QR메뉴판 링크 + 핵심 해시태그 10개)\n2) 인스타그램·스레드·페이스북용 짧은 홍보 문구 3종 (대표 메뉴 강조 + QR메뉴판 링크 CTA)\n3) 외국인·현지 손님도 5개국어(한·베·영·중·일) 사진 메뉴판으로 편하게 볼 수 있다는 장점을 자연스럽게 녹여서 작성해 주세요.`;
        };
        if (text === '유리 댄스' || /유리\s*댄스|춤춰|댄스\s*해/.test(text)) {
          closeTalkModal(false);
          yuriSoloDance();
          return;
        }
        if (text === '유리 SNS 홍보글' || /홍보|블로그|sns/i.test(text)) {
          say('운영 중인 가게 목록을 불러오는 중…');
          const d = await fetch('/api/stores', { cache: 'no-store' }).then(r => r.json()).catch(() => ({ error: '가게 목록을 못 읽었어요' }));
          if (d.error) return say(`목록을 못 읽었어요: ${d.error}`);
          const all = (d.stores || []).slice().sort((a, b) => {
            if ((a.kind === 'full') !== (b.kind === 'full')) return a.kind === 'full' ? -1 : 1;
            return String(b.lastFile || '').localeCompare(String(a.lastFile || ''));
          });
          const q = (text === '유리 SNS 홍보글' ? typed : '').toLowerCase();
          const filtered = q ? all.filter(s => `${s.name} ${s.id} ${s.sub || ''}`.toLowerCase().includes(q)) : all;
          const shown = filtered.slice(0, 40);
          say(q
            ? `"${q}" 검색 결과 ${filtered.length}곳이에요. 가게를 누르면 맞춤 홍보글 지시문이 복사돼요!`
            : `운영 중인 가게 ${all.length}곳(정식 우선)이에요. 누르면 맞춤 홍보글 지시문이 바로 복사돼요!`);
          if (listEl) {
            const items = [
              { id: '__all__', label: 'QR메뉴 서비스 전체 홍보글', st: null },
              ...shown.map(st => ({ id: st.id, label: `${st.kind === 'full' ? '[정식] ' : ''}${st.name}`, st })),
            ];
            listEl.innerHTML = items.map((it, idx) =>
              `<button type="button" class="oa-f-choice" data-yuri-store="${idx}">${escHtml(it.label)}</button>`
            ).join('');
            listEl.hidden = false;
            listEl.querySelectorAll('[data-yuri-store]').forEach(btn => {
              btn.addEventListener('click', async () => {
                const it = items[Number(btn.dataset.yuriStore)];
                const ok = await copyText(buildStorePromo(it?.st));
                if (inp) inp.value = '';
                SFX.send();
                voice('yuri', 'ok', 0.15, { interrupt: true });
                say(ok
                  ? `${it?.st ? it.st.name : 'QR메뉴 전체'} 홍보글 지시문을 복사했어요! AI 채팅창에 바로 붙여넣으세요.`
                  : '지시문을 만들었지만 이 화면에선 자동 복사가 막혔어요.');
              });
            });
          }
          return;
        }
        if (text === '유리 에셋 프롬프트' || /프롬프트|영상|에셋/i.test(text)) {
          const topic = (text === '유리 에셋 프롬프트' ? typed : text) || '';
          const presets = [
            {
              group: 'char', sample: 'walk/claude-seat-1.webp',
              label: '[사진1] 책상 앞모습 앉기 4컷 시트',
              desc: '본관·서관 책상에 앞을 보고 앉아 일하는 직원의 상반신 4가지 동작(타이핑·통화·메모·응원)을 한 번에 뽑는 16:9 가로 4컷 시트입니다.',
              ref: '해당 직원의 정면 전신 기준 PNG 1장 (예: 비서실장-원본.png, 자료 해석 비서.png)',
              save: 'assets/ 폴더에 저장 → AI가 4장으로 자동 분할해 <직원>-seat-1~4.webp로 적용합니다.',
              prompt: `Using the attached Korean webtoon 2D anime character as 100% exact reference (keep identical face, hairstyle, outfit, ID lanyard). Pure flat solid light-gray background (#E8ECF2), ZERO desk, ZERO chair, ZERO shadows, ZERO text, ZERO borders. 4x1 horizontal sprite sheet of 4 equal-sized upper-body front-facing seated desk poses cleanly cropped straight at desk-top waist level: (1) typing focused with both hands resting at bottom edge, (2) smiling brightly talking on smartphone held to ear, (3) looking down writing notes with a pen, (4) cheerful encouraging smile raising one fist lightly. Crisp Korean webtoon cel-shaded illustration style, identical scale across all 4 panels.`
            },
            {
              group: 'char', sample: 'walk/sua-seat-1.webp',
              label: '[사진2] 책상 뒷모습 앉기 4컷 시트 (수아·감찰관 등)',
              desc: '모니터를 바라보며 등을 보이고 앉아 일하는 직원의 뒷모습 4컷 시트입니다. 서관 수아 책상이나 본관 북향 책상에 쓰입니다.',
              ref: '해당 직원의 뒷모습 기준 PNG 1장 (예: sua-ref-back.png)',
              save: 'assets/ 폴더에 저장 → AI가 의자 등받이 마스크와 각도를 맞춰 착석 적용합니다.',
              prompt: `Using the attached Korean webtoon 2D anime character as 100% exact reference (keep identical back hairstyle, jacket, skirt, posture). Pure flat solid light-gray background (#E8ECF2), ZERO desk, ZERO chair, ZERO shadows, ZERO text, ZERO borders. 4x1 horizontal sprite sheet of 4 equal-sized rear-view seated desk poses facing directly away from camera, cleanly cropped at hip/seat level: (1) hands up typing/working at desk, (2) left hand raised adjusting hair or glasses, (3) poised upright working posture, (4) right hand holding a pen lightly raised while reviewing. Crisp Korean webtoon cel-shaded illustration style, identical scale across all 4 panels.`
            },
            {
              group: 'char', sample: 'walk/yuri-sofa_front-1.webp',
              label: '[사진3] 신관 12컷 휴식 시트 (소파8·음료2·스낵2)',
              desc: '신관 라운지 소파에 앉아 쉬거나 냉장고 음료·스낵바 커피와 크루아상을 즐기는 전신 12가지 동작 시트(세로 2:3)입니다.',
              ref: '해당 직원의 정면 전신 기준 PNG 1장 (예: yuri-ref-front.png, sua-ref-front.png)',
              save: 'assets/ 폴더에 "<이름>-12컷.png"로 저장 → AI가 소파·음료·스낵 동작으로 분할 적용합니다.',
              prompt: `Using the attached Korean webtoon 2D anime character as 100% exact reference (keep identical face, hair, outfit, shoes across all 12 poses). Pure solid flat white background (#FFFFFF), ZERO sofa, ZERO chair, ZERO box, ZERO floor shadow, ZERO text, ZERO grid lines. Clean invisible 4-column x 3-row grid (12 separate full-body poses with generous white spacing):\n- Row 1 (4 front-facing seated poses, legs together/crossed, no chair): (1) hands folded politely, (2) holding clipboard, (3) friendly presenting gesture, (4) relaxed hands resting at sides.\n- Row 2 (4 side-facing LEFT seated poses, legs crossed, no chair): (1) poised glancing front, (2) reading clipboard, (3) graceful open-hand gesture, (4) thoughtful chin rest.\n- Row 3 (4 front-facing standing full-body poses): (1) holding beverage cup/can, (2) sipping beverage happily, (3) holding coffee mug and small croissant plate, (4) winking smile holding coffee mug and croissant plate.\nCrisp Korean webtoon 2D anime style, identical character height and clean edges.`
            },
            {
              group: 'char', sample: 'walk/captain-front-1.webp',
              label: '[사진4] 새 캐릭터 4방향 전신 턴어라운드 시트',
              desc: '새로운 직원이나 VIP 손님을 사무실에 추가할 때 가장 먼저 만드는 정면·뒷면·좌측·우측 4방향 전신 기준 이미지입니다.',
              ref: '새로 만들 캐릭터 참고 사진(선택) 또는 텍스트 설명만 입력',
              save: 'assets/ 폴더에 "<이름>-턴어라운드.png"로 저장 → 이후 걷기·앉기·상태창의 원본이 됩니다.',
              prompt: `Korean 2D webtoon manhwa anime character turnaround sheet of the attached reference character, full-body standing poses arranged cleanly side by side in 4 equal views: (1) Front view, (2) Right side profile view, (3) Back view, (4) Left side profile view. Pure flat solid bright chroma-key green background (#00FF00), ZERO floor shadows, ZERO props, ZERO text, ZERO labels, ZERO grid lines. Keep 100% identical face, hairstyle, outfit details, proportions, and shoe height aligned on the exact same horizontal floor line across all 4 views. Crisp clean anime cel-shaded line art, 16:9 high resolution.`
            },
            {
              group: 'env', sample: 'bg-office-left.webp',
              label: '[사진5] 오피스 배경·신관/서관 확장 16:9 쇼룸',
              desc: '본관 사무실과 바닥 나무결·가구 크기가 1:1로 자연스럽게 이어지는 서관·신관 확장 배경 이미지를 생성하는 프롬프트입니다.',
              ref: '기존 본관 배경(bg-office.webp)을 스타일·가구 비율 참고 이미지로 첨부',
              save: 'assets/ 폴더에 저장 → AI가 경량 WebP로 변환해 본관 옆 확장 맵으로 연결합니다.',
              prompt: `High-angle isometric cutaway 2D Korean webtoon anime illustration of a bright sunlit modern futuristic office extension wing, matching the EXACT warm honey-oak wood floor tone, compact miniature furniture scale, lighting, and clean anime line art of the attached main office background. Generous open walkable wood-floor corridors connecting smoothly to the right edge with no dividing wall. Clean architectural layout with compact desks, glowing wall displays, indoor green plants, and warm sunlight through panoramic windows. ZERO characters, ZERO people, ZERO text, ZERO watermarks. Ultra-crisp 16:9 resolution.`
            },
            {
              group: 'env', sample: 'west-map-vn-kr.webp',
              label: '[사진6] 베트남·한국 전술 지도 (서관 대형 스크린용)',
              desc: '서관 대형 벽면 스크린에 들어가는 실제 지리 비율의 베트남·한국 빛의 궤적 전술 지도 이미지 생성 프롬프트입니다.',
              ref: '첨부 이미지 없음 (텍스트 프롬프트만 입력)',
              save: 'assets/ 폴더에 저장 → AI가 west-map-vn-kr.webp로 교체하고 6개 거점 레이더를 띄웁니다.',
              prompt: `Futuristic high-tech 2D anime command-center tactical map display (16:9), showing geographically accurate East and Southeast Asia in glowing deep cobalt-blue holographic grid style. Highlight the exact real geographic silhouette of Vietnam (S-shaped country) in radiant luminous gold-amber glow, and highlight South Korea in bright neon cyan-blue glow. Connect northern Vietnam and South Korea with a sleek glowing golden arc of light. Subtle futuristic HUD grid lines and thin glowing cyan corner border frame. ZERO text, ZERO city names, ZERO pins, ZERO UI clutter, crisp ultra-clean vector-like digital display.`
            },
            {
              group: 'env', sample: 'ui-interact-main.webp',
              label: '[사진7] RPG 게임 UI 창·버튼 스킨 (크로마키 #00FF00)',
              desc: '웹창 느낌을 없애고 사무실 황금 게임창(내용창·[F] 상호작용 버튼 등)과 통일된 딥네이비+황금 테두리 게임 UI 파츠를 만드는 프롬프트입니다.',
              ref: '내용창.png (스타일·황금 광택 통일용 참고 이미지로 첨부)',
              save: 'assets/ 폴더에 저장 → AI가 초록 배경(#00FF00)을 깔끔하게 제거해 게임 UI에 입힙니다.',
              prompt: `2D mobile RPG anime game UI asset matching the exact deep glossy navy-blue and brushed metallic gold beveled trim style of the attached reference image. Pure flat solid bright chroma-key green background (#00FF00) ONLY, ZERO drop shadows outside the frame, ZERO text, ZERO letters, ZERO numbers anywhere. Clean chamfered metallic gold corners, subtle inner blue-gold glow, completely blank dark-navy interior space for in-game text. Crisp vector-like game UI edges, 16:9 high resolution.`
            },
            {
              group: 'action', sample: 'walk/captain-combo-6.webp',
              label: '[사진8] 게임 스킬 12컷 스프라이트 시트 (4×3 크로마키)',
              desc: '조운 용담창 같은 캐릭터 스킬을 게임 동작으로 바로 넣기 위한 4열×3행 12컷 스프라이트 시트입니다. 모든 컷의 캐릭터 크기·발바닥 선을 100% 통일하고 테두리·글자·배경을 제거해 뽑습니다.',
              ref: '스킬을 쓸 캐릭터의 전신 단독 기준 이미지 1장 (예: 조운 SD 전신 이미지)',
              save: 'assets/ 폴더에 저장 → AI가 초록 배경(#00FF00) 제거 후 12등분 투명 프레임으로 자동 분할합니다.',
              prompt: `2D mobile game sprite sheet animation using the attached character as 100% exact reference across all 12 frames (keep identical face, hair, armor/outfit, weapon, and accessories).\nArrange 12 equal-sized full-body frames in an invisible 4-column x 3-row grid (left-to-right, top-to-bottom) on a PURE FLAT SOLID #00FF00 CHROMA-KEY GREEN BACKGROUND.\nCRITICAL RULES: ZERO panel borders, ZERO grid lines, ZERO boxes, ZERO text, ZERO numbers, ZERO floor shadows, ZERO full-panel background fills. IDENTICAL character scale, camera distance, and foot baseline across ALL 12 frames (NO close-ups, NO zoom-in). Facing RIGHT in all 12 frames with generous empty green margin around weapon tips and energy effects.\nRow 1: (1) ready combat stance, (2) charging glowing cyan energy on weapon, (3) crisp wind-up spin, (4) low forward dash stance.\nRow 2: (5) swirling cyan energy aura around body, (6) translucent glowing blue dragon coiling behind weapon, (7) powerful forward lunge thrust with cyan burst, (8) peak impact flash (full-body same scale).\nRow 3: (9) piercing follow-through strike with sharp sparks, (10) sweeping spin-slash, (11) graceful landing crouch, (12) calm finish stance.\nCrisp 2D cel-shaded game art style, clean dark outlines, ultra-clean edges against #00FF00 green.`
            },
            {
              group: 'char', sample: 'walk/yuri-yoga-1.webp',
              label: '[사진9] 캐릭터 레깅스·요가 기준 사진 (16:9 크로마키)',
              desc: '복싱짐 요가·필라테스 영상의 첫 프레임으로 쓸 레깅스 운동복 + 요가매트 기준 사진을 뽑는 프롬프트입니다. 기존 얼굴을 유지하면서 복장만 운동복으로 바꿉니다.',
              ref: '해당 캐릭터의 정면 전신 기준 PNG 1장 (예: yuri-ref-front.png)',
              save: 'assets/ 폴더에 "<이름>-요가-기준.png"로 저장 → 이후 요가 영상 1편의 기준 사진으로 사용합니다.',
              prompt: `Using the attached Korean webtoon 2D anime female character as 100% exact face and hair reference (keep identical face, eyes, warm smile, and long wavy hair). Change her outfit to chic athletic yoga wear: a fitted ivory/white athletic sports crop top and sleek charcoal-black high-waisted yoga leggings, barefoot, kneeling gracefully in a 3/4 front-facing yoga prayer pose on a sleek slate-blue yoga mat laid flat. Pure flat solid bright chroma-key green background (#00FF00) ONLY, ZERO floor shadows, ZERO gym background, ZERO text, ZERO watermarks. Wide 16:9 full-body framing with generous empty green margin on all four sides. Crisp Korean webtoon cel-shaded illustration style.`
            },
            {
              group: 'motion', sample: 'walk/yuri-east-4.webp',
              label: '[영상1] 캐릭터 걷기·인사 영상 (9:16 크로마키)',
              desc: '사무실을 걸어 다니거나 45도 공손히 인사하는 캐릭터 12~24프레임 스프라이트 추출용 9:16 크로마키 영상 프롬프트입니다.',
              ref: '해당 캐릭터의 정면/측면/뒷면 전신 기준 PNG 1장',
              save: 'assets/ 폴더에 저장 → AI가 초록 배경을 제거해 12~24프레임 걷기/인사 WebP로 추출합니다.',
              prompt: `Animate the attached Korean 2D webtoon anime character (preserve 100% identical face, hairstyle, outfit, and shoes) in a smooth 5-second seamless loop.\nAction: Performs a steady, natural in-place treadmill walk cycle with clean arm swing, alternating footwork, and constant head height returning cleanly to frame 1.\nSTRICT TECHNICAL RULES: Pure flat solid #00FF00 chroma-key green background everywhere. ZERO floor shadows, ZERO props, ZERO gradients, ZERO text, ZERO watermarks. 100% STATIC LOCKED TRIPOD CAMERA (ZERO zoom, ZERO pan, ZERO shake). Keep full body from head to shoes centered in the middle 60% of the frame with generous green margin on all sides. NO extra limbs, NO outfit morphing, crisp 2D cel-shaded 24fps.`
            },
            {
              group: 'motion', sample: 'status-bg-pc.webp',
              label: '[영상2] 상태창 16:9 프로필 영상 (황금 러그 · 고정 카메라)',
              desc: '직원을 클릭했을 때 열리는 전체화면 상태창 배경 영상입니다. 반드시 UI 없는 황금 러그 단일 기준 이미지 1장만 첨부해야 합니다.',
              ref: '상태창-영상기준-<직원이름>.png 1장만 첨부 (예: 상태창-영상기준-수아.png · 2장 첨부 금지!)',
              save: 'assets/ 폴더에 "<이름>-상태창-영상.mp4"로 저장 → AI가 status/<id>-full.mp4로 고화질 적용합니다.',
              prompt: `Animate from this exact 16:9 first frame in ultra-sharp Korean 2D webtoon anime illustration quality (crisp line art, clear facial details, zero blur).\n100% STATIC LOCKED TRIPOD CAMERA: ZERO zoom, ZERO pan, ZERO tilt, ZERO camera movement.\nThe entire office background, panoramic windows, city skyline, wooden executive desk, plants, polished floor, and golden oval floor rug must remain 100% frozen and unchanged.\nPreserve the EXACT character face, eyes, hair, outfit, accessories, and shoes from frame 1 without ANY alteration. Both feet stay planted cleanly on the center of the golden oval rug.\nSmooth 6-second seamless loop: Standing poised on the golden oval rug, breathes gently, blinks naturally with a warm smile, gracefully raises one hand slightly in a polite welcoming gesture with a gentle nod, and smoothly lowers the hand back to the exact starting pose of frame 1.\nZERO text, ZERO UI boxes, ZERO watermark, NO morphing, smooth 24fps.`
            },
            {
              group: 'motion', sample: 'walk/sua-stretch-10.webp',
              label: '[영상3] 신관 대기·스트레칭·휴식 동작 (9:16 크로마키)',
              desc: '직원이 제자리에 서서 가볍게 스트레칭하거나 메모·휴식을 취하는 24프레임 대기 동작 추출용 영상 프롬프트입니다.',
              ref: '해당 직원의 정면 전신 기준 PNG 1장',
              save: 'assets/ 폴더에 저장 → AI가 초록 배경을 제거해 24프레임 대기 WebP로 추출합니다.',
              prompt: `Animate the attached Korean 2D webtoon anime character (preserve 100% identical face, hair, outfit, and shoes) in a smooth 5-second seamless loop.\nAction: Starts in a relaxed upright standing pose, gently raises both arms for a light refreshing stretch with a bright smile, rolls shoulders smoothly, and lowers arms back to the exact starting pose.\nSTRICT TECHNICAL RULES: Pure flat solid #00FF00 chroma-key green background everywhere. ZERO floor shadows, ZERO props, ZERO text, ZERO watermarks. 100% STATIC LOCKED TRIPOD CAMERA (ZERO zoom, ZERO pan, ZERO shake). Generous empty green margin above raised hands and below shoes. Feet stay anchored on the exact same floor spot. NO morphing, crisp 2D cel-shaded 24fps.`
            },
            {
              group: 'motion', sample: 'walk/captain-idle2-6.webp',
              label: '[영상4] 캡틴 서서 대기 모션 (손목시계·넥타이 정돈)',
              desc: '캡틴이 바닥에 가만히 서 있을 때 손목시계를 확인하고 정장 소매·넥타이를 정돈한 뒤 팔짱을 끼는 CEO 대기 모션 프롬프트입니다.',
              ref: '캡틴-3D변환용-기준.png (네이비 정장 · 버건디 넥타이 전신 기준)',
              save: 'assets/캡틴-대기모션.mp4로 저장 → AI가 24프레임(captain-idle2-1~24.webp)으로 적용합니다.',
              prompt: `Animate the attached Korean 2D webtoon anime male CEO character (preserve 100% identical face, short black hair, tailored dark navy suit, white shirt, burgundy tie, and black dress shoes) in a smooth 5-second seamless loop.\nAction: Starts in a poised upright standing pose, raises left wrist briefly to check a wristwatch, smoothly lowers arm to adjust right suit cuff and tie with calm confidence, and returns smoothly to the exact starting standing pose.\nSTRICT TECHNICAL RULES: Pure flat solid #00FF00 chroma-key green background everywhere. ZERO floor shadows, ZERO background objects, ZERO text, ZERO watermarks. 100% STATIC LOCKED TRIPOD CAMERA (ZERO zoom, ZERO pan, ZERO shake). Character stays centered in the middle 60% of the frame with feet anchored on the exact same ground line. NO extra limbs, NO suit morphing, crisp 2D cel-shaded 24fps.`
            },
            {
              group: 'motion', sample: 'walk/yuri-wait2-6.webp',
              label: '[영상5] 수행비서 유리 서서 대기 모션 (스마트폰·머리 넘기기)',
              desc: '수행비서 유리가 대기할 때 스마트폰 일정을 확인하고 긴 웨이브 머리를 귀 뒤로 넘기며 미소 짓는 대기 모션 프롬프트입니다.',
              ref: 'yuri-ref-front.png (베이지 투피스 정장 전신 기준)',
              save: 'assets/유리-대기모션.mp4로 저장 → AI가 24프레임(yuri-wait2-1~24.webp)으로 적용합니다.',
              prompt: `Animate the attached Korean 2D webtoon anime female secretary character (preserve 100% identical face, long dark brown wavy hair, light beige cropped jacket, white top, beige mini-skirt, and beige heels) in a smooth 5-second seamless loop.\nAction: Starts in a poised standing pose holding a slim smartphone, glances briefly at the screen with a gentle smile, lowers phone and gracefully tucks a strand of wavy hair behind one ear, and returns smoothly to the exact starting standing pose.\nSTRICT TECHNICAL RULES: Pure flat solid #00FF00 chroma-key green background everywhere. ZERO floor shadows, ZERO background objects, ZERO text, ZERO watermarks. 100% STATIC LOCKED TRIPOD CAMERA (ZERO zoom, ZERO pan, ZERO shake). Character stays centered in the middle 60% of the frame with feet anchored on the exact same ground line. NO morphing, crisp 2D cel-shaded 24fps.`
            },
            {
              group: 'action', sample: 'tv/jinmi.webp',
              label: '[영상6] 매장·음식 SNS 홍보 숏폼 영상 (9:16 릴스·쇼츠)',
              desc: '인스타그램 릴스·틱톡·유튜브 쇼츠에 바로 올릴 수 있는 매장 음식 시네마틱 홍보 영상 프롬프트와 한글 자막 카피 3줄을 요청합니다.',
              ref: '홍보할 매장의 대표 음식 사진 1~2장 (선택)',
              save: '생성된 9:16 숏폼 영상은 인스타그램·틱톡·유튜브 쇼츠 및 서관 홍보 스크린에 활용합니다.',
              prompt: `Cinematic mouth-watering 9:16 vertical short-form restaurant food commercial video (8 seconds). Ultra-sharp macro food cinematography, warm appetizing restaurant lighting, rising steam, glistening textures, smooth slow-motion camera glide, vibrant natural colors, ZERO text overlays, ZERO watermarks, 24fps high clarity.\n\n[SNS 한글 자막·카피 추가 요청]\n1) 시선을 끄는 3초 후킹 자막 + 본문 한글 자막 3줄\n2) 마지막 다국어 QR메뉴판 안내 CTA 문구\n3) 베트남·한국 손님 검색용 해시태그 10개`
            },
            {
              group: 'action', sample: 'walk/captain-combo3-12.webp',
              label: '[영상7] 캡틴 격투·태권도 콤보 영상 (16:9 크로마키)',
              desc: '캡틴의 9번 [필살] 연속 30단 콤보에 들어가는 고화질 격투·태권도 콤보 영상 생성용 순수 영문 프롬프트입니다.',
              ref: '캡틴-10단콤보-기준.png (또는 정장 차림의 격투 자세 남성.png)',
              save: 'assets/ 폴더에 저장 → AI가 48프레임 투명 WebP(captain-combo3)로 추출해 스킬에 연결합니다.',
              prompt: `Animate the attached Korean 2D webtoon anime male character (preserve 100% identical face, short black hair, tailored dark navy suit, white shirt, burgundy tie, black dress shoes) performing a crisp martial-arts combo facing RIGHT in-place.\nFocused 3-beat continuous 6-second animation:\n1) Preparation: Starts in tight martial-arts guard stance with feet anchored cleanly.\n2) Core Action: Executes a snappy 4-hit Taekwondo combo in-place: fast jab, cross punch, spinning mid-kick, and high roundhouse kick with sharp clean silhouettes.\n3) Clean Return: Lands cleanly on the exact same floor spot and returns smoothly to the starting guard stance.\nSTRICT TECHNICAL RULES: Pure flat solid #00FF00 chroma-key green background everywhere. ZERO floor shadows, ZERO props, ZERO hit-spark VFX, ZERO text, ZERO watermarks. 100% STATIC LOCKED TRIPOD CAMERA (ZERO zoom, ZERO pan, ZERO shake). Character stays centered in the middle 60% of the 16:9 frame with generous green margin. NO extra limbs, NO suit morphing, crisp 2D cel-shaded 24fps.`
            },
            {
              group: 'action', sample: 'walk/captain-combo-6.webp',
              label: '[영상8] 게임 스킬 애니메이션 영상 (16:9 크로마키 · 추천)',
              desc: '12컷 사진 시트보다 훨씬 부드럽고 얼굴·의상 깨짐 없이 게임 스킬(예: 조운 용담창/백룡회오리)을 뽑는 6초 집중 크로마키 영상 프롬프트입니다.',
              ref: '스킬을 쓸 캐릭터의 전신 단독 기준 이미지 1장 (예: 조운 SD 전신 이미지)',
              save: 'assets/ 폴더에 저장 → AI가 초록 배경(#00FF00)을 제거해 24~36프레임 투명 스킬 동작으로 추출합니다.',
              prompt: `Animate the attached 2D chibi/SD game character (preserve 100% identical face, hair, armor, weapon, and accessories) performing a clean 2D mobile RPG special skill facing RIGHT in-place.\nFocused 3-beat continuous 6-second animation:\n1) Preparation: Starts in ready combat stance and gathers crackling cyan-blue energy along the weapon tip with a crisp wind-up.\n2) Core Action: Executes one explosive forward signature lunge thrust in-place, unleashing a focused glowing cyan-blue energy burst and translucent dragon aura from the weapon tip.\n3) Clean Return: Recovers balance smoothly as the aura fades and returns cleanly to the exact starting ready stance.\nSTRICT TECHNICAL RULES: Pure flat solid #00FF00 chroma-key green background everywhere. ZERO floor shadows, ZERO background scenery, ZERO full-screen color flashes, ZERO text, ZERO watermarks. 100% STATIC LOCKED TRIPOD CAMERA (ZERO zoom, ZERO pan, ZERO tilt, ZERO camera shake, ZERO cutaways). Character stays centered in the middle 60% of the 16:9 frame with generous empty green margin on all four sides and feet anchored on the exact same horizontal ground line. Strict anatomy and weapon lock: NO extra limbs, NO weapon morphing, crisp 2D cel-shaded 24fps.`
            },
            {
              group: 'action', sample: 'walk/yuri-yoga-12.webp',
              label: '[영상9] 요가 손동작·상체 스트레칭 (1편 · 16:9 크로마키)',
              desc: '요가 매트 위에서 합장 시작 → 팔 들기 스트레칭 → 좌/우 옆구리 스트레칭 → 호흡 후 합장 복귀까지 이어지는 1편 요가 루프 영상 프롬프트입니다.',
              ref: '유리-요가-기준.png (16:9 레깅스·요가매트 크로마키 기준 사진 1장)',
              save: 'assets/ 폴더에 "<이름>-요가-1편.mp4"로 저장 → 2편 필라테스 영상과 48프레임 연속 루프로 합칩니다.',
              prompt: `Animate smoothly from this exact 16:9 first frame in crisp Korean 2D webtoon anime style. Preserve the EXACT character face, long dark brown wavy hair, white athletic crop top, black high-waisted yoga leggings, and slate-blue yoga mat from frame 1 without ANY alteration.\nFocused 3-beat 8-second loop on the fixed yoga mat:\n1) Preparation: Starts kneeling gracefully in prayer pose on the mat and slowly raises both arms overhead in a serene upward stretch.\n2) Core Action: Gently tilts upper body right and then left in smooth side-body yoga stretches with a calm smile.\n3) Clean Return: Brings both hands smoothly back together in front of chest into the exact starting kneeling prayer pose of frame 1.\nThe yoga mat stays 100% locked in the exact same screen position throughout the clip.\nSTRICT TECHNICAL RULES: Pure flat solid #00FF00 chroma-key green background everywhere. ZERO floor shadows, ZERO gym walls, ZERO text, ZERO watermarks. 100% STATIC LOCKED TRIPOD CAMERA (ZERO zoom, ZERO pan, ZERO tilt, ZERO shake). Generous green margin above raised hands. NO morphing, crisp 2D cel-shaded 24fps.`
            },
            {
              group: 'action', sample: 'walk/yuri-yoga-32.webp',
              label: '[영상10] 필라테스 다리 찢기 연결 영상 (2편 · 1편 끝장면 연결)',
              desc: '1편 요가 영상의 마지막 프레임을 그대로 첫 프레임으로 넣어, 무릎 합장 → 다리 찢기 스트레칭 → 상체 앞으로 숙이기 → 무릎 합장 복귀까지 1편과 끊김 없이 연결하는 2편 프롬프트입니다.',
              ref: '유리-필라테스-연결기준.png (1편 요가 영상의 마지막 프레임 PNG 1장)',
              save: 'assets/ 폴더에 "<이름>-필라테스-2편.mp4"로 저장 → 1편+2편을 48프레임 무한 루프로 연결합니다.',
              prompt: `Animate smoothly from this exact 16:9 first frame in crisp Korean 2D webtoon anime style. Preserve the EXACT character face, eyes, long dark brown wavy hair, white athletic crop top, black high-waisted yoga leggings, bare feet, and slate-blue yoga mat from frame 1 without ANY alteration.\nFocused 3-beat 8-second loop on the fixed yoga mat:\n1) Preparation: Starting from the exact kneeling prayer pose of frame 1, places hands lightly on the mat, shifts gracefully onto her seat, and extends both legs wide into a sleek seated Pilates straddle leg-split stretch.\n2) Core Action: Holding the wide leg-split gracefully, reaches smoothly toward the right foot, then left foot, then leans forward gently in a poised straddle stretch with a calm smile.\n3) Clean Return: Lifts torso smoothly back up and draws both legs back together into the exact starting kneeling prayer pose of frame 1.\nThe slate-blue yoga mat stays 100% locked in the exact same screen position throughout the clip.\nSTRICT TECHNICAL RULES: Pure flat solid #00FF00 chroma-key green background everywhere. ZERO floor shadows, ZERO gym walls, ZERO text, ZERO watermarks. 100% STATIC LOCKED TRIPOD CAMERA (ZERO zoom, ZERO pan, ZERO tilt, ZERO shake). Generous green margin around extended legs and raised arms. NO morphing, crisp 2D cel-shaded 24fps.`
            },
            {
              group: 'action', sample: 'walk/staffing-dance-24.webp?v=sd1',
              label: '[영상11] 캐릭터 2D 댄스 영상 (실사화 방지 · 크로마키)',
              desc: '캐릭터 얼굴이 실사(진짜 사람)로 바뀌는 현상을 막고, 기존 2D 한국 웹툰 선화·얼굴 그대로 10초 댄스 영상을 뽑는 공용 영문 프롬프트입니다.',
              ref: '춤출 직원의 2D 전신 정면 기준 이미지 1장 (예: 인력 공급팀 팀장.png, 유리.png)',
              save: 'assets/ 폴더에 "<이름>-댄스.mp4"로 저장 → AI가 48프레임 투명 누끼 + 영상 속 배경음(-11 LUFS)까지 한 번에 추출해 사무실 댄스 버튼으로 연결합니다.',
              prompt: `Animate the attached 2D Korean webtoon anime character performing a smooth 10-second full-body dance facing FRONT in-place.\nSTRICT 2D ART STYLE LOCK: Pure flat 2D Korean webtoon cel-shaded anime illustration ONLY with crisp dark ink outlines. Preserve 100% IDENTICAL 2D anime face, anime eyes, hairstyle, outfit, and proportions from the attached reference image. ZERO photorealism, ZERO real human face or skin texture, ZERO live-action look, ZERO 3D rendering.\nFocused 3-beat continuous 10-second loop:\n1) Preparation: Starts in a clean front-facing standing pose with feet planted neatly, nodding lightly to the beat and lifting hands into the opening dance position.\n2) Core Action: Performs a lively K-POP idol dance in-place with crisp crossed-arm choreography, rhythmic hip sways, lifted hand poses, and a bright joyful anime smile.\n3) Clean Return: Finishes with a poised hands-on-hips smile pose and settles smoothly back into the exact starting front-facing standing stance.\nSTRICT TECHNICAL RULES: Pure flat solid #00FF00 chroma-key green background everywhere. ZERO floor shadows, ZERO studio floor, ZERO props, ZERO text, ZERO watermarks. 100% STATIC LOCKED TRIPOD CAMERA (ZERO zoom, ZERO pan, ZERO tilt, ZERO camera shake). Character stays centered in the middle 70% of the frame with generous empty green margin on all four sides (head to shoes 100% visible, never clipped). NO extra limbs, NO outfit morphing, crisp 2D cel-shaded 24fps.`
            },
            {
              group: 'char', sample: 'walk/sparring-idle-1.webp',
              label: '[사진10] 스파링 라이벌 2D 기준 이미지 (좌측 응시 · 크로마키)',
              desc: '신관 복싱짐 스파링 대전 미니게임에서 캡틴(왼쪽)과 마주 서는 2D 웹툰 스타일 스파링 상대 캐릭터 기준 이미지(16:9 #00FF00) 생성용 순수 영문 프롬프트입니다.',
              ref: '그림체 통일을 원하면 캡틴-10단콤보-기준.png를 스타일 참고용으로 함께 첨부 (단독 생성도 가능)',
              save: 'assets/ 폴더에 "스파링-라이벌-기준.png"로 저장 → [영상12] 프롬프트의 기준 이미지로 바로 사용합니다.',
              prompt: `Full-body 2D Korean webtoon cel-shaded anime character illustration of an athletic male boxing gym sparring rival coach in a 16:9 horizontal frame.\nPose & Framing: Athletic martial-arts / boxing sparring rival (late 20s, sharp charismatic anime face, tousled dark hair, lean muscular build) standing in a crisp 3/4 fighting guard stance facing LEFT (fists raised in front of chin/chest, knees slightly bent, ready to spar). Full body head-to-shoes 100% visible centered in the middle 65% of the 16:9 frame with generous empty margin on all four sides.\nOutfit: Sleek dark charcoal and crimson-red short-sleeve MMA/boxing compression rashguard, dark athletic fighting shorts with gold trim, black-and-red boxing gloves, and dark boxing sneakers.\nSTRICT 2D ART STYLE LOCK: Pure flat 2D Korean modern webtoon / mobile RPG anime illustration with crisp dark ink outlines and clean cel-shading. ZERO photorealism, ZERO 3D rendering, ZERO realistic human skin texture.\nSTRICT BACKGROUND: Pure flat solid #00FF00 chroma-key green background everywhere. ZERO floor shadows, ZERO gym walls, ZERO props, ZERO text, ZERO watermarks.`
            },
            {
              group: 'action', sample: 'walk/sparring-atk-16.webp',
              label: '[영상12] 스파링 라이벌 격투 동작 영상 (대기·공격·피격·KO 공용)',
              desc: '스파링 라이벌 기준 이미지를 첨부해 좌측(캡틴 쪽)을 향해 싸우는 대기·공격·피격·KO 동작 영상을 16:9 크로마키로 뽑는 공용 영문 프롬프트입니다.',
              ref: '스파링-라이벌-기준.png (또는 스파링 상대로 쓸 2D 전신 좌측 가드 이미지 1장)',
              save: 'assets/ 폴더에 "스파링-공격.mp4 / 스파링-대기.mp4" 등으로 저장 → AI가 투명 프레임으로 추출해 복싱짐 보스 대전에 연결합니다.',
              prompt: `Animate the attached 2D Korean webtoon anime sparring rival performing a smooth 6-second fighting game animation facing LEFT in-place.\nSTRICT 2D ART STYLE LOCK: Pure flat 2D Korean webtoon cel-shaded anime illustration ONLY with crisp dark ink outlines. Preserve 100% IDENTICAL face, hairstyle, rashguard outfit, boxing gloves, and proportions from the attached reference image. ZERO photorealism, ZERO 3D, ZERO realistic human skin.\nFocused 3-beat continuous 6-second animation:\n1) Preparation: Starts in tight boxing guard stance facing LEFT and coils shoulders back.\n2) Core Action: Unleashes a crisp, snappy 3-hit boxing combination facing LEFT in-place: fast left jab, sharp right cross, and powerful stepping hook with clean silhouettes.\n3) Clean Return: Pulls fists smoothly back to chin and returns cleanly to the exact starting guard stance.\nSTRICT TECHNICAL RULES: Pure flat solid #00FF00 chroma-key green background everywhere. ZERO floor shadows, ZERO gym scenery, ZERO hit-spark VFX, ZERO text, ZERO watermarks. 100% STATIC LOCKED TRIPOD CAMERA (ZERO zoom, ZERO pan, ZERO tilt, ZERO shake). Character stays centered in the middle 65% of the 16:9 frame with generous empty green margin on all four sides. NO extra limbs, NO glove morphing, crisp 2D cel-shaded 24fps.`
            },
            {
              group: 'env', sample: '선별팀-컨베이어-기준.png',
              label: '[영상13] 사무실 소품 움직임 루프 영상 (컨베이어·기계 · 9:16 고정 카메라)',
              desc: '배경 그림의 한 구역(컨베이어·기계·모니터 등)을 그대로 잘라 만든 기준 이미지를 첨부해, 그 자리에 덮어씌울 이음매 없는 6초 반복 영상(배경 포함, 크로마키 아님)을 뽑는 프롬프트입니다. 예: 선별팀 컨베이어 벨트 위 박스 이동.',
              ref: '선별팀-컨베이어-기준.png (bg-office.webp 우하단 x90.0~100%, y52.0~83.5% 구역을 810×1440으로 자른 것). 다른 소품은 같은 방식으로 잘라 첨부',
              save: 'assets/ 폴더에 "선별팀-컨베이어.mp4"로 저장 → AI가 위 구역 좌표에 맞춰 배경 위에 반복 재생(루프)으로 얹습니다.',
              prompt: `Animate the attached 2D Korean webtoon anime illustration (a warehouse sorting-room corner with an L-shaped conveyor: a horizontal blue roller conveyor along the bottom and a vertical gray conveyor on the right going up to a steel shelf) into a SEAMLESS 6-second LOOPING video at 9:16.\nMOTION: The belt surfaces and roller stripes of BOTH conveyors scroll continuously and smoothly. On the bottom horizontal conveyor the two cardboard boxes ride steadily to the RIGHT, the right-hand box slides around the corner onto the vertical conveyor and travels UP toward the shelf while a new identical box appears softly at the left end of the horizontal belt. Constant gentle speed, no jerks. Subtle roller rotation on the blue conveyor's round wheel side panel.\nSEAMLESS LOOP: the last frame must match the first frame exactly (boxes advance by exactly one box-spacing so positions repeat; the box reaching the top fades behind the shelf edge while the new box fades in at the left).\nSTRICT RULES: 100% STATIC LOCKED TRIPOD CAMERA (ZERO zoom, ZERO pan, ZERO tilt, ZERO shake). Keep the framing, walls, floor, shelf, lighting, colors and line art 100% IDENTICAL to the attached image; only the belts and boxes move. ZERO characters, ZERO people, ZERO text, ZERO watermarks, ZERO new objects, ZERO photorealism, NO 3D. Crisp 2D cel-shaded Korean webtoon anime style, 24fps.`
            },
            {
              group: 'action', sample: '캡틴유리-하이파이브-기준.png',
              label: '[영상14] 두 캐릭터 하이파이브 영상 (4초 · 16:9 크로마키)',
              desc: '마주 선 두 캐릭터(왼쪽·오른쪽)가 웃으며 하이파이브를 하고 처음 자세로 돌아오는 4초 영상용 공용 영문 프롬프트입니다. 캐릭터만 바꿔 기준 이미지를 새로 합성하면 누구에게나 씁니다.',
              ref: '캡틴유리-하이파이브-기준.png (캡틴 왼쪽 오른쪽 보기 + 유리 오른쪽 왼쪽 보기, 1280×720 #00FF00). 다른 두 명은 각자의 옆모습 전신 이미지를 마주 보게 합성해 첨부',
              save: 'assets/ 폴더에 "캡틴유리-하이파이브.mp4"로 저장 → AI가 초록 배경을 제거해 투명 프레임으로 추출하고 동작 버튼(두 사람 함께)에 연결합니다.',
              prompt: `Animate the two attached 2D Korean webtoon anime characters (the LEFT one faces RIGHT, the RIGHT one faces LEFT, standing apart facing each other) performing a friendly in-place HIGH-FIVE in a smooth 4-second video at 16:9.
STRICT 2D ART STYLE LOCK: Pure flat 2D Korean webtoon cel-shaded anime illustration ONLY with crisp dark ink outlines. Preserve 100% IDENTICAL faces, hairstyles, outfits, shoes, bags/accessories, body proportions and the height difference of BOTH characters from the attached reference image. ZERO photorealism, ZERO real human skin, ZERO 3D rendering.
Focused 3-beat continuous 4-second animation (feet stay planted on the same ground line, no walking):
1) 0.0-1.2s Preparation: Both start in the exact reference pose, glance at each other and smile brightly; each lifts the inner arm (the arm nearest the other character) from the elbow up to shoulder height with an open palm facing the partner. The outer hand keeps holding its prop or rests at the side.
2) 1.2-2.6s Core Action: Both swing the open palms toward the empty gap between them and meet in a crisp, snappy high-five exactly at the horizontal center, hands at about head height, with a small happy bounce and slight lean toward each other; both laugh or grin with bright anime eyes. The hands touch only for a moment (no hand clasp).
3) 2.6-4.0s Clean Return: Both lower their hands smoothly and settle back into the EXACT starting reference pose with a warm smile so the video can loop.
STRICT TECHNICAL RULES: Pure flat solid #00FF00 chroma-key green background everywhere. ZERO floor shadows, ZERO props other than what the characters already hold, ZERO impact flash or spark effects, ZERO motion-blur streaks, ZERO text, ZERO watermarks, ZERO audio. 100% STATIC LOCKED TRIPOD CAMERA (ZERO zoom, ZERO pan, ZERO tilt, ZERO camera shake). Both characters stay inside the middle 70% of the frame with generous empty green margin on all four sides (head to shoes 100% visible, never clipped) and never overlap or swap sides. NO extra limbs, NO merged hands, NO outfit or hair morphing, crisp 2D cel-shaded 24fps.`
            },
            {
              group: 'action', sample: 'yuri-ref-front.png',
              label: '[영상15] 정면 댄스 → 뒤돌아 엉덩이 댄스 (10초 · 16:9 크로마키)',
              desc: '캐릭터가 정면을 보고 춤을 추다 제자리에서 뒤로 돌아, 뒷모습으로 골반·엉덩이를 흔드는 큐트 섹시 댄스를 추고 다시 정면으로 돌아오는 10초 공용 영문 프롬프트입니다. 옷은 그대로 유지(노출 없음).',
              ref: '<이름>의 정면 전신 기준 PNG 1장을 첫 프레임으로 + 뒷면 전신 PNG 1장을 외형 참고로 첨부 (유리: yuri-ref-front.png + yuri-ref-back.png)',
              save: 'assets/ 폴더에 "<이름>-앞뒤댄스.mp4"로 저장 → AI가 초록 배경을 제거해 48프레임 투명 누끼로 추출해 댄스 버튼에 연결합니다.',
              prompt: `Animate the attached 2D Korean webtoon anime character (first image = FRONT view used as the exact first frame, second image = BACK view used as the appearance reference for her back, hair and outfit) in a smooth 10-second full-body dance video at 16:9, dancing in place.
STRICT 2D ART STYLE LOCK: Pure flat 2D Korean webtoon cel-shaded anime illustration ONLY with crisp dark ink outlines. Preserve 100% IDENTICAL 2D anime face, hairstyle, outfit, shoes, accessories and body proportions in every frame, including while turned around. ZERO photorealism, ZERO real human skin texture, ZERO 3D rendering.
Focused 4-beat continuous 10-second animation (feet stay on the same ground spot, no travelling):
1) 0.0-4.0s FRONT DANCE: Facing the camera, starts in a clean standing pose and dances to a steady pop beat: rhythmic side-to-side hip sways, alternating arm waves above the shoulders, a playful wink and a bright confident smile.
2) 4.0-5.5s TURN AROUND: Spins smoothly 180 degrees on the spot with one graceful pivot (hair swirling) until her back faces the camera; the face is never shown during the back phase.
3) 5.5-8.5s BACK DANCE: With her back to the camera, performs a cute-sexy, playful K-POP hip dance: slow rhythmic hip sways left and right, a small bounce with a bent-knee hip pop on each beat, hands lightly on her waist, then one hand swaying her long hair. The outfit stays completely in place and fully covering her (the skirt hem does not lift), tasteful and stylish rather than explicit.
4) 8.5-10.0s CLEAN RETURN: Pivots smoothly 180 degrees back to face the camera, glances with a wink and settles into the EXACT starting front-facing pose of frame 1 so the video can loop.
STRICT TECHNICAL RULES: Pure flat solid #00FF00 chroma-key green background everywhere. ZERO floor shadows, ZERO props, ZERO text, ZERO watermarks. 100% STATIC LOCKED TRIPOD CAMERA (ZERO zoom, ZERO pan, ZERO tilt, ZERO camera shake, ZERO cutaways). Character stays centered in the middle 70% of the frame with generous empty green margin on all four sides (head to shoes 100% visible, never clipped). NO extra limbs, NO outfit or hair morphing, NO face swap on the back turn, crisp 2D cel-shaded 24fps.`
            },
            {
              group: 'action', sample: '캡틴비서실장-하이파이브-기준.png',
              label: '[영상16] 두 캐릭터 두 손 하이파이브 영상 (4초 · 16:9 크로마키)',
              desc: '마주 선 두 캐릭터가 양손을 들어 두 손(양손) 하이파이브를 하고 처음 자세로 돌아오는 4초 공용 영문 프롬프트입니다. [영상14]의 한 손 버전과 달리 두 손을 맞부딪힙니다.',
              ref: '캡틴비서실장-하이파이브-기준.png (캡틴 왼쪽 오른쪽 보기 + 비서실장 오른쪽 왼쪽 보기, 1280×720 #00FF00). 다른 두 명은 각자의 옆모습 전신 이미지를 마주 보게 합성해 첨부',
              save: 'assets/ 폴더에 "캡틴비서실장-두손하이파이브.mp4"로 저장 → AI가 초록 배경을 제거해 투명 프레임으로 추출하고 동작 버튼(두 사람 함께)에 연결합니다.',
              prompt: `Animate the two attached 2D Korean webtoon anime characters (the LEFT one faces RIGHT, the RIGHT one faces LEFT, standing apart facing each other) performing a friendly in-place TWO-HAND HIGH-FIVE in a smooth 4-second video at 16:9.
STRICT 2D ART STYLE LOCK: Pure flat 2D Korean webtoon cel-shaded anime illustration ONLY with crisp dark ink outlines. Preserve 100% IDENTICAL faces, glasses, hairstyles, outfits, shoes, held items, body proportions and the height difference of BOTH characters from the attached reference image. ZERO photorealism, ZERO real human skin, ZERO 3D rendering.
Focused 3-beat continuous 4-second animation (feet stay planted on the same ground line, no walking):
1) 0.0-1.2s Preparation: Both start in the exact reference pose, glance at each other and smile brightly; each raises BOTH hands from the elbows up to about head height with open palms facing the partner (the woman sets her held folder against her side or tucks it under her arm so both hands are free).
2) 1.2-2.6s Core Action: Both swing both open palms toward the empty gap between them and meet in a crisp, snappy double high-five exactly at the horizontal center, hands at about head height, with a small happy bounce and slight lean toward each other; both laugh with bright anime eyes. The palms touch only for a moment (no hand clasp, no interlocking fingers).
3) 2.6-4.0s Clean Return: Both lower their hands smoothly and settle back into the EXACT starting reference pose with a warm smile so the video can loop.
STRICT TECHNICAL RULES: Pure flat solid #00FF00 chroma-key green background everywhere. ZERO floor shadows, ZERO props other than what the characters already hold, ZERO impact flash or spark effects, ZERO motion-blur streaks, ZERO text, ZERO watermarks, ZERO audio. 100% STATIC LOCKED TRIPOD CAMERA (ZERO zoom, ZERO pan, ZERO tilt, ZERO camera shake). Both characters stay inside the middle 70% of the frame with generous empty green margin on all four sides (head to shoes 100% visible, never clipped) and never overlap or swap sides. NO extra limbs, NO merged hands, NO outfit or hair morphing, crisp 2D cel-shaded 24fps.`
            },
            {
              group: 'action', sample: '수석번역관-기준.png',
              label: '[영상17] 클럽 댄스 영상 (제자리 10초 · 16:9 크로마키 · 공용)',
              desc: '캐릭터가 제자리에서 세련된 클럽 스타일 댄스를 10초 추고 처음 자세로 돌아오는 공용 영문 프롬프트입니다. 크로마키(#00FF00) 배경이라 누끼 따기 좋고, 머리·옷에 초록 반사가 묻지 않게 막아 두었습니다.',
              ref: '수석번역관-기준.png (4면 시트에서 정면 전신 1장만 자른 것). 다른 캐릭터는 각자의 2D 정면 전신 이미지 1장을 첨부',
              save: 'assets/ 폴더에 "<이름>-클럽댄스.mp4"로 저장 → AI가 초록 배경을 제거해 투명 프레임 + 배경음을 추출하고 캐릭터 클릭 동작에 연결합니다.',
              prompt: `Animate the attached 2D Korean webtoon anime character performing a smooth 10-second stylish CLUB-STYLE dance facing FRONT, strictly in-place, in a 16:9 video.
STRICT 2D ART STYLE LOCK: Pure flat 2D Korean webtoon cel-shaded anime illustration ONLY with crisp dark ink outlines. Preserve 100% IDENTICAL 2D anime face, eyes, hairstyle, earrings, necklace, ID badge, outfit, shoes, and body proportions from the attached reference image. ZERO photorealism, ZERO real human face or skin texture, ZERO live-action look, ZERO 3D rendering.
Focused 4-beat continuous 10-second loop (feet stay on the same ground spot the whole time, NO walking, NO travelling across the frame):
1) 0.0-1.5s Preparation: Starts in the exact reference standing pose, then picks up the beat with a light head nod and a small knee bounce, lifting both hands to waist height.
2) 1.5-5.5s Groove: Performs an elegant, confident club dance in-place with smooth hip sways, rhythmic knee bounces, alternating shoulder rolls, and flowing arm waves up to chest height, with her short bob hair swinging naturally to the beat and a cool, charming smile.
3) 5.5-8.5s Peak: A little more energy with a stylish body wave, one hand running through her hair, a playful one-hand point toward the viewer on the beat, and a quick wink with a bright smile. Tasteful and classy, NOT suggestive.
4) 8.5-10.0s Clean Return: Slows the groove down, strikes a confident hand-on-hip smile pose, and settles smoothly back into the EXACT starting reference pose so the video can loop.
AUDIO: Upbeat club-style electronic dance beat, around 120 BPM, instrumental only, ZERO vocals, ZERO speech.
STRICT TECHNICAL RULES: Pure flat solid #00FF00 chroma-key green background everywhere, perfectly even and unlit. ZERO green reflections, ZERO green rim light, ZERO green color spill on skin, hair, or clothes. ZERO floor, ZERO floor shadows, ZERO reflections under the shoes, ZERO club lights, ZERO strobe or color flashes, ZERO props, ZERO text, ZERO watermarks. 100% STATIC LOCKED TRIPOD CAMERA (ZERO zoom, ZERO pan, ZERO tilt, ZERO camera shake). The character stays centered in the middle 70% of the frame with generous empty green margin on all four sides (head to shoes 100% visible, never clipped). Sharp crisp outlines with NO motion blur. NO extra limbs, NO outfit or hair morphing, crisp 2D cel-shaded 24fps.`
            },
          ];
          say(`카테고리별로 정리된 ${presets.length}종 프롬프트예요! 누르면 순수 영문만 자동 복사되고 견본 사진 창이 열려요.`);
          if (listEl) {
            const GROUPS = [
              ['all', `전체(${presets.length})`],
              ['char', '🖼️ 캐릭터·앉기'],
              ['env', '🏢 배경·UI'],
              ['motion', '🎬 대기·상태창'],
              ['action', '⚔️ 스킬·운동·SNS'],
            ];
            let activeGrp = 'all';
            const renderPresetList = () => {
              const tabsHtml = `<div class="oa-yuri-tabs">${GROUPS.map(([g, lbl]) =>
                `<button type="button" class="oa-yuri-tab${g === activeGrp ? ' on' : ''}" data-yuri-grp="${g}">${lbl}</button>`
              ).join('')}</div>`;
              const btnsHtml = presets.map((pr, idx) => {
                if (activeGrp !== 'all' && pr.group !== activeGrp) return '';
                const th = pr.sample ? `<img class="oa-f-choice-th" src="/static/office-anime/assets/${wEsc(pr.sample)}" alt="">` : '';
                return `<button type="button" class="oa-f-choice with-thumb" data-yuri-preset="${idx}">${th}<span>${escHtml(pr.label)}</span></button>`;
              }).join('');
              listEl.innerHTML = tabsHtml + btnsHtml;
              listEl.hidden = false;
              listEl.querySelectorAll('[data-yuri-grp]').forEach(tb => {
                tb.addEventListener('click', () => {
                  activeGrp = tb.dataset.yuriGrp || 'all';
                  SFX.tap();
                  renderPresetList();
                });
              });
              listEl.querySelectorAll('[data-yuri-preset]').forEach(btn => {
                btn.addEventListener('click', async () => {
                  const pr = presets[Number(btn.dataset.yuriPreset)];
                  const liveTopic = (inp?.value || '').trim() || topic;
                  const finalPrompt = liveTopic ? buildSmartYuriPrompt(pr, liveTopic, '') : pr.prompt;
                  const ok = await copyText(finalPrompt);
                  if (inp) inp.value = '';
                  SFX.send();
                  voice('yuri', 'ok', 0.15, { interrupt: true });
                  say(ok
                    ? `"${pr.label}"${liveTopic ? ` (${liveTopic})` : ''} 순수 영문 복사 완료! 견본 창에서 바로 확인·수정하세요.`
                    : `"${pr.label}" 견본 창을 열었어요. 창 안에서 [맞춤 생성 & 복사]를 눌러 주세요.`);
                  openYuriPromptModal(pr, ok, liveTopic);
                });
              });
            };
            renderPresetList();
          }
          return;
        }
        hideList();
        const topic = (text.startsWith('유리 ') ? typed : text) || '<가게명 또는 주제>';
        const label = '이미지 보정 지시문';
        const promptTxt = `[수행비서 유리 · 이미지 디테일 보정 지시]\n대상 이미지/주제: ${topic}\n\n원본 구도와 피사체(얼굴·음식 색감·텍스트)는 유지하면서 선명도·조명·색감 밸런스·배경 깔끔함을 고화질로 디테일하게 보정해 주세요. 과도한 변형이나 글자 깨짐은 금지합니다.`;
        const ok = await copyText(promptTxt);
        if (inp) inp.value = '';
        SFX.send();
        voice('yuri', 'ok', 0.15, { interrupt: true });
        return say(ok
          ? `${label}을 복사했어요! 원하시는 AI 채팅창에 바로 붙여넣으세요.`
          : `${label}을 만들었지만 이 화면에선 자동 복사가 막혔어요.`);
      };
      modal._museWaitDraft = null;
      modal._museConfirm = null;
      if (hit === 'sua') fetch('/api/muse', { cache: 'no-store' }).catch(() => {});
      const museAction = async (text, resEl) => {
        const inp = modal.querySelector('input[name="msg"]');
        const listEl = modal.querySelector('[data-muse-list]');
        const typed = (inp?.value || '').trim();
        const hideList = () => { if (listEl) { listEl.hidden = true; listEl.innerHTML = ''; } };
        const say = t => { resEl.hidden = false; resEl.textContent = t; placeModal(); };
        const ask = t => { say(t); if (inp) inp.focus(); };
        const jget = p => fetch(p, { cache: 'no-store' }).then(r => r.json()).catch(() => ({ error: '대시보드 서버에 닿지 않았어요' }));
        const jpost = (p, b) => fetch(p, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Dashboard': '1' }, body: JSON.stringify(b) })
          .then(r => r.json()).catch(() => ({ error: '대시보드 서버에 닿지 않았어요(다시 켜야 할 수 있어요)' }));
        const idOk = v => /^[a-z0-9][a-z0-9-]{1,40}$/.test(v);
        const cleanShopId = raw => {
          let s = String(raw || '').trim().toLowerCase();
          s = s.replace(/초안\s*처리|초안|처리/g, '').trim();
          s = s.replace(/^https?:\/\//, '').replace(/^www\./, '');
          s = s.replace(/\.(qrmenuasia\.com|vercel\.app).*$/, '').replace(/[/?#].*$/, '').trim();
          return idOk(s) ? s : '';
        };
        const folderOf = it => it.where === '드라이브' ? it.path.split(/[\\/]/).slice(-2, -1)[0] : it.name.replace(/_?메뉴판.*$/, '');
        const copyText = async str => {
          try { await navigator.clipboard.writeText(str); return true; } catch { /* http 폰 접속 등 → 아래 예전 방식 */ }
          const ta = document.createElement('textarea');
          ta.value = str; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
          document.body.appendChild(ta); ta.select();
          let ok = false;
          try { ok = document.execCommand('copy'); } catch { ok = false; }
          ta.remove();
          return ok;
        };
        const makeAndCopyPrompt = async (folder, kind = 'listing') => {
          say(`${folder} 지시문 만드는 중…`);
          const r = await jpost('/api/muse/prompt', { folder, kind });
          if (r.error || !r.text) return say(`못 만들었어요: ${r.error || '지시문 틀 없음'}`);
          const copied = await copyText(r.text);
          if (inp) inp.value = '';
          SFX.send();
          return say(copied
            ? `${folder}(${kind === 'full' ? '정식' : '가게 찾기용'}) 지시문을 복사했어요! 뮤즈(muse.ai)에 바로 붙여넣으세요.`
            : `${folder} 지시문을 만들었지만 이 화면에선 복사가 막혔어요. 대시보드 수아 탭에서 복사해 주세요.`);
        };
        const runProcess = async (it, id) => {
          hideList();
          modal._museWaitDraft = null;
          say(`${it.name} (${id}) 초안 처리 중이에요…`);
          const r = await jpost('/api/muse/process', { id, path: it.path, folder: folderOf(it), kind: 'listing' });
          if (r.error) return say(`처리 못 했어요: ${r.error}`);
          if (inp) inp.value = '';
          const m = /메뉴 (\d+)개/.exec(r.summary || '');
          SFX.send();
          return say(`${r.folder || id} 처리 끝! 메뉴 ${m ? m[1] : '?'}개 · 오류 ${r.errors} · 경고 ${r.warnings}. 이제 비서실장에게 넘기기를 눌러 주세요.`);
        };

        // 1) 초안 처리 버튼 또는 초안 ID 대기 중 영문 ID·주소 전송
        const isProcBtn = text === '수아 초안 처리';
        const isHandBtn = text === '수아 초안 넘기기';
        const isPromptBtn = text === '수아 지시문 만들기';
        const candId = (!isProcBtn && !isHandBtn && !isPromptBtn) ? cleanShopId(text) : cleanShopId(typed);

        if (isProcBtn || modal._museWaitDraft || (candId && !/[가-힣]/.test(text))) {
          const d = await jget('/api/muse');
          if (d.error) return say(`못 읽었어요: ${d.error}`);
          const all = d.inbox || [];
          // 안 만든 가게 초안 먼저, 이미 만든 가게·처리한 초안은 뒤로(2026-11-30 캡틴: 처리할 가게를 고를 수 있게)
          const rank = x => (x.built ? 2 : 0) + (x.done ? 1 : 0);
          const drafts = all.slice().sort((a, b) => rank(a) - rank(b) || b.mtime - a.mtime);
          if (isProcBtn || modal._museWaitDraft || drafts.length) {
            if (!drafts.length) {
              modal._museWaitDraft = null;
              hideList();
              return say('받은 초안이 없어요. 수아가 드라이브 가게 폴더나 내려받기 폴더에 ...메뉴판.html 을 저장하면 처리할 수 있어요.');
            }
            // 1) 고른 초안이 있으면 그것을 처리(영문 가게id는 입력칸 → 추측 순서)
            const waiting = modal._museWaitDraft && drafts.find(x => x.path === modal._museWaitDraft.path);
            if (waiting) {
              const id = candId || waiting.guessId;
              if (!id) { if (inp) inp.focus(); return ask(`${waiting.name} 처리할 영문 가게id(예: naegohyang-bn)를 적고 지시 전달을 눌러 주세요.`); }
              return runProcess(waiting, id);
            }
            // 2) 초안 목록 버튼: 누르면 그 가게 처리(id를 입력칸에 미리 적어 둔 경우도 사용)
            say(`처리할 초안을 골라 주세요 (${drafts.length}개). 안 만든 가게가 위에 있어요.`);
            if (listEl) {
              listEl.innerHTML = drafts.map((x, i) => {
                const tag = x.built ? ' · 이미 제작됨' : (x.done ? ' · 처리함' : '');
                return `<button type="button" class="oa-f-choice" data-muse-draft="${i}">${escHtml(folderOf(x))}${tag}</button>`;
              }).join('');
              listEl.hidden = false;
              listEl.querySelectorAll('[data-muse-draft]').forEach(btn => {
                btn.addEventListener('click', () => {
                  const x = drafts[+btn.dataset.museDraft];
                  const id = cleanShopId(inp?.value) || x.guessId;
                  if (id) return runProcess(x, id);
                  modal._museWaitDraft = x;
                  hideList();
                  if (inp) { inp.value = ''; inp.placeholder = '영문 가게id 입력 (예: naegohyang-bn)'; }
                  ask(`${folderOf(x)} 처리할 영문 가게id(예: naegohyang-bn)를 아래 칸에 적고 지시 전달을 눌러 주세요.`);
                });
              });
            }
            return;
          }
        }

        if (isHandBtn) {
          modal._museWaitDraft = null;
          hideList();
          const d = await jget('/api/muse');
          if (d.error) return say(`못 읽었어요: ${d.error}`);
          const last = Object.entries(d.log || {}).sort((a, b) => b[1].at - a[1].at)[0];
          if (!last) return say('처리한 수아 초안이 없어요. 먼저 수아에게 초안 처리를 시켜 주세요.');
          const [id, rec] = last;
          if (modal._museConfirm !== id) {
            modal._museConfirm = id;
            return say(`${rec.folder || id}(${id}) 초안(오류 ${rec.errors} · 경고 ${rec.warnings})을 비서실장에게 넘길까요? 같은 버튼을 한 번 더 누르면 보내요.`);
          }
          modal._museConfirm = null;
          const t = await jpost('/api/muse/order-text', { id });
          if (t.error) return say(`못 만들었어요: ${t.error}`);
          const r = opts.onSendOrder ? await opts.onSendOrder({ text: t.text, when: '', argon: false })
            : await jpost('/api/order', { text: t.text });
          if (r?.error) return say(`전달이 안 됐어요: ${r.error}`);
          SFX.send();
          log(`캡틴 → 비서실장: ${rec.folder || id} 수아 초안으로 메뉴판 만들기`);
          return say(`${rec.folder || id} 메뉴판 만들기를 비서실장에게 맡겼어요. 진행은 팀 대화방에서 볼 수 있어요.`);
        }

        // 2) 지시문 만들기: 입력이 비어 있으면 아직 제작 전인 가게 목록을 버튼으로 띄워 터치·클릭 즉시 지시문 복사!
        modal._museWaitDraft = null;
        const src = isPromptBtn ? typed : text;
        const folder = src.replace(/정식|가게\s*찾기용/g, '').trim();
        const kind = /정식/.test(src) ? 'full' : 'listing';
        if (folder) {
          hideList();
          return makeAndCopyPrompt(folder, kind);
        }
        say('제작 전 가게 목록을 불러오는 중…');
        const d = await jget('/api/muse');
        if (d.error) return say(`목록을 못 읽었어요: ${d.error}`);
        const pending = d.pendingFolders || d.folders || [];
        if (!pending.length) {
          hideList();
          return say('제작 대기 중인 새 가게가 없어요. 드라이브에 가게 폴더를 올리면 바로 떠요.');
        }
        say(`제작 전 가게 ${pending.length}곳이에요. 누르면 지시문이 바로 복사돼요!`);
        if (listEl) {
          listEl.innerHTML = pending.map(f =>
            `<button type="button" class="oa-f-choice" data-muse-shop="${escHtml(f)}">${escHtml(f)}${(d.pendingSimilar || {})[f] ? ' · 다른 지점' : ''}</button>`
          ).join('');
          listEl.hidden = false;
          listEl.querySelectorAll('[data-muse-shop]').forEach(btn => {
            btn.addEventListener('click', () => makeAndCopyPrompt(btn.dataset.museShop, kind));
          });
        }
      };

      modal.querySelectorAll('[data-q]').forEach(btn => {
        btn.addEventListener('click', () => sendOrder(btn.dataset.q));
      });
      modal.querySelector('[data-order-form]').addEventListener('submit', e => {
        e.preventDefault();
        const val = e.target.msg.value.trim();
        if (val) sendOrder(val);
      });
      modalTargets = (hit === 'captain') ? [cap] : [cap, n];
      modalSlot = null;
      modalBack.hidden = false;
      pushModalHist();
      // 전체화면 상태창이 잘리지 않게, 밀려 있던 사무실 틀 스크롤을 맨 위로
      const rotWrap = root.querySelector('.oa-rot-wrap');
      if (rotWrap) { rotWrap.scrollTop = 0; rotWrap.scrollLeft = 0; }
      placeModal();
      // 모바일에서 캐릭 터치 시 키보드가 자동 팝업되지 않도록 자동 focus 제거 (입력창을 직접 터치할 때만 자판 열림!)
    }

    // 캐릭터 클릭 → 캡틴 쪽 바라보며 RPG 대화·지시창 열기 / 빈 바닥 클릭 → A* 길찾기로 장애물 우회 이동!
    canvas.addEventListener('click', e => {
      if (sparState.active) return;
      const r = canvas.getBoundingClientRect();
      let px, py;
      if (stage.classList.contains('oa-fs-rot')) {
        // 90도 시계방향 회전 상태 터치 좌표 정확 변환!
        px = ((e.clientY - r.top) / r.height) * 100;
        py = (1 - (e.clientX - r.left) / r.width) * 100;
      } else {
        px = ((e.clientX - r.left) / r.width) * 100;
        py = ((e.clientY - r.top) / r.height) * 100;
      }
      // 화면 위치 → 사무실(확대 전) 좌표로 바꿈 (카메라 확대·이동은 그림판 안에서 하므로)
      px = (px - (cam.tx || 0)) / (cam.z || 1);
      py = (py - (cam.ty || 0)) / (cam.z || 1);
      // 🐱 깜짝 길고양이 치즈 클릭 시 쓰다듬기 보너스!
      if (visitorCat && Math.hypot(px - visitorCat.x, py - (visitorCat.y - 2.5)) < 6.5) {
        SFX.praise();
        haptic([18, 25, 32]);
        visitorCat.bubble = '골골골~ 💖 최고다냥! +30 EXP';
        visitorCat.until = Math.max(visitorCat.until, performance.now() + 8000);
        spawnBurst(visitorCat.x, visitorCat.y - 3, '🐱 골골골~ 💖 +30 EXP', 30);
        return;
      }
      let hit = null, best = 6.8;
      for (const n of Object.values(npcs)) {
        const standing = (n.mode === 'walk' || n.mode === 'stand' || n.mode === 'emote');
        const d = Math.hypot(px - n.x, py - (n.y - (standing ? standPct(n.id) * 0.45 : 4)));
        if (d < best) { best = d; hit = n.id; }
      }
      if (hit) playUiFxOnce('dock');
      if (!hit) {
        touchCaptainInput();
        nearOpen = false;
        if (capRingOpen) setCapRing(false);
        // 🥊 신관 복싱 짐 샌드백을 직접 클릭하면 앞으로 걸어가서 바로 주먹/발차기 타격!
        if (Math.hypot(px - BAG.cx, py - 64.5) < 6.8) {
          if (openNearFor(id => id.startsWith('bag_'))) return;
          const cap = npcs.captain;
          const standX = (cap.x <= BAG.cx) ? 112.2 : 122.8;
          const standY = 76.0;
          const act = (Math.random() < 0.5) ? 'punch' : 'kick';
          SFX.walkClick();
          clickRing = { x: standX, y: standY, born: performance.now() };
          if (Math.hypot(cap.x - BAG.cx, cap.y - BAG.cy) < 10.5) {
            playCaptainAction(act);
          } else {
            walkCaptainSafe(standX, standY, {
              bubble: '🥊 샌드백 치러 가자!',
              onArrive: () => { cap.mode = 'stand'; playCaptainAction(act); }
            });
          }
          return;
        }
        // 🗺️ 왼쪽 서관 5대 디스플레이 직접 클릭 시 해당 대시보드 화면 즉시 열기!
        if (px < 0) {
          const hitWd = WEST_DISPLAYS.find(wd => px >= wd.box[0] && px <= wd.box[2] && py >= wd.box[1] && py <= wd.box[3]);
          if (hitWd) {
            if (openNearFor(id => id === hitWd.id)) return;
            SFX.tap();
            clickRing = { x: px, y: py, born: performance.now() };
            spawnBurst(px, py, hitWd.label, 0);
            hitWd.run();
            return;
          }
        }
        // 🛋️ 신관 회의실 의자 · VIP 소파 · 휴게실 소파 · 스낵바/냉장고 직접 클릭 시 바로 이동해 착석·음료 마시기!
        const hitSpot = CAP_SPOTS.find(sp => sp.box && px >= sp.box[0] && px <= sp.box[2] && py >= sp.box[1] && py <= sp.box[3]);
        if (hitSpot) {
          if (openNearFor(id => id === hitSpot.id)) return;
          SFX.walkClick();
          clickRing = { x: hitSpot.stand[0], y: hitSpot.stand[1], born: performance.now() };
          spawnBurst(hitSpot.stand[0], hitSpot.stand[1], `${hitSpot.name} 선택`, 0);
          goCaptainSpot(hitSpot);
          return;
        }
        if (canWalk(px, py)) {
          npcs.captain.customSeat = null;
          SFX.walkClick();
          clickRing = { x: px, y: py, born: performance.now() };
          walkCaptainSafe(px, py, { bubble: '', onArrive: () => { npcs.captain.mode = 'stand'; } });
        }
        return;
      }
      if (hit === 'captain') {
        onCaptainTap();
        return;
      }
      nearOpen = false;
      if (capRingOpen) setCapRing(false);
      openTalkModal(hit);
    });
    modalBack.addEventListener('click', e => {
      if (e.target === modalBack || e.target.closest('[data-close]')) closeTalkModal(false);
    });
    window.addEventListener('keydown', e => {
      if (e.key !== 'Escape' || e.repeat) return;
      // Esc 한 번 = 열린 창 닫기, 창이 없을 때 한 번 더 = 전체화면 닫기
      if (westModalBack && !westModalBack.hidden) { e.preventDefault(); closeWestModal(); return; }
      if (!modalBack.hidden) { e.preventDefault(); closeTalkModal(false); return; }
      if (document.querySelector('#panel[aria-hidden="false"]')) return; // 대시보드 옆 창은 app.js가 닫음
      if (document.fullscreenElement || fakeFs) { e.preventDefault(); exitFullscreen(false); }
    });

    // ---------------------------------------------------------------- 신관 대회의실 6명 자동 회의 연출 (제작 완료 · 배포 대기 중!)
    let confMeetingActive = false;
    let confChatTimer = null;
    let confChatIdx = 0;
    const CONF_LINES = [
      { id: 'claude',     say: '📋 캡틴 배포 확정 대기 중입니다. 마지막 점검해 볼까요?' },
      { id: 'finder',     say: '📷 메뉴 사진 해상도랑 색감 보정, 깔끔하게 끝냈어요!' },
      { id: 'translator', say: '🌐 한·베·영·중 4개국어 번역 오타 0건 확인했습니다!' },
      { id: 'inspector',  say: '🛡️ 가격·옵션 교차 감찰까지 이상 없습니다.' },
      { id: 'auditor',    say: '📊 링크·데이터 무결성 최종 감사 100% 통과입니다.' },
      { id: 'reader',     say: '📑 메뉴판 구성도 완벽해요! 캡틴 배포 확정만 남았네요~' },
    ];
    function startConfMeeting(depOrder = null) {
      if (briefingActive) return;
      if (!confMeetingActive) {
        confMeetingActive = true;
        const shopNm = depOrder?.title || (depOrder?.deploy || []).join(', ') || '가게';
        log(`🏢 [${shopNm}] 배포 대기 — 6명이 신관 대회의실에 모여 최종 점검 회의를 시작합니다.`);
      }
      for (const id of CONF_IDS) {
        const n = npcs[id], s = CONF_SEATS[id];
        if (!n || !s) continue;
        if (n.mode === 'conf' || n.confWalking) continue;
        if (activeTalkNpc && activeTalkNpc.id === id) continue;
        if (realBusySet.has(id)) continue;
        n.confWalking = true;
        n.emote = null; n.emoteLoop = false;
        const ok = walkNpcSafe(id, s.stand[0], s.stand[1], {
          force: true,
          bubble: '🏢 대회의실로 이동 중…',
          onArrive: () => {
            n.confWalking = false;
            if (!confMeetingActive || briefingActive) return;
            n.x = s.x; n.y = s.y; n.mode = 'conf'; n.dir = s.facing; n.bubble = '';
          }
        });
        if (!ok) {
          n.confWalking = false;
          n.x = s.x; n.y = s.y; n.mode = 'conf'; n.dir = s.facing; n.bubble = '';
        }
      }
      if (!confChatTimer) {
        confChatTimer = setInterval(() => {
          if (!confMeetingActive || briefingActive) return;
          const seatedIds = CONF_IDS.filter(id => npcs[id]?.mode === 'conf');
          if (seatedIds.length < 2) return;
          // 말풍선 겹침 방지: 이전 발언자 말풍선 정리 후 순서대로 1명씩 발언!
          for (const id of CONF_IDS) {
            if (npcs[id]?.mode === 'conf') npcs[id].bubble = '';
          }
          const line = CONF_LINES[confChatIdx % CONF_LINES.length];
          confChatIdx++;
          const sp = npcs[line.id];
          if (sp && sp.mode === 'conf') {
            sp.bubble = line.say;
            sp.bubbleType = line.id === 'claude' ? 'meet' : 'ok';
          }
        }, 4200);
      }
    }
    function endConfMeeting(walkHome = true) {
      if (!confMeetingActive) return;
      confMeetingActive = false;
      if (confChatTimer) { clearInterval(confChatTimer); confChatTimer = null; }
      for (const id of CONF_IDS) {
        const n = npcs[id];
        if (!n) continue;
        n.confWalking = false;
        if (n.mode === 'conf') {
          n.bubble = '';
          if (walkHome && !(activeTalkNpc && activeTalkNpc.id === id)) {
            const s = CONF_SEATS[id];
            n.x = s.stand[0]; n.y = s.stand[1]; n.mode = 'stand';
            walkNpcSafe(id, CHARS[id].home[0], CHARS[id].home[1], {
              force: true,
              bubble: '↩ 자리로 복귀 중…',
              onArrive: () => seatNpc(id),
            });
          } else {
            n.mode = 'stand';
          }
        }
      }
    }

    // ---------------------------------------------------------------- 전체 업무 보고 (캡틴 "보고해" → 비서실장 단상 진행 + 전원 빨간줄 정렬 + 차례 보고 + "오늘은 여기까지 하지" 전원 인사!)
    const briefStartBtn = root.querySelector('[data-brief-start]');
    const briefStopBtn  = root.querySelector('[data-brief-stop]');
    let briefingActive = false;
    let briefingEndingUntil = 0;
    let briefTimers = [];

    const YESTERDAY_REPORTS = {
      finder:     '📷 전일 음식 사진 24장 선별·고화질 보정 완료했습니다!',
      agy:        '🔍 전일 디지털 메뉴판 3곳 가격·오타 전수 검수 마쳤습니다!',
      translator: '🌐 전일 한·베·영·중 4개국어 메뉴 번역 48건 검수 완료했습니다!',
      sorter:     '📦 전일 신규 가게 원본 메뉴·사진 자료 1차 선별 끝냈습니다!',
      inspector:  '🛡️ 전일 배포 예정 메뉴판 2차 교차 감찰 100% 통과 확인했습니다!',
      staffing:   '📅 전일 거래처 주·야간 인력 배치 및 출근 보고 100% 마감했습니다!',
      reader:     '📑 전일 신규 가게 메뉴판 4곳 텍스트·가격 데이터 해석 완료했습니다!',
      auditor:    '📊 전일 전체 가게 데이터·이미지·링크 최종 감사 100% 통과했습니다!',
      sua:        '메뉴판 초안을 만들어 두었어요. 초안 처리를 눌러 주세요!',
    };

    function clearBriefTimers() {
      for (const id of briefTimers) clearTimeout(id);
      briefTimers = [];
    }

    function walkNpcSafe(id, tx, ty, opts2 = {}) {
      const n = npcs[id], c = CHARS[id];
      if (busyBlocked(id, [[tx, ty]], opts2.force)) return false;
      // 이미 자기 자리에 앉아 있는데 '자리로 돌아가기'가 또 오면(늦게 도착한 타이머) 일어서지 않음 (신관 소파 착석 중엔 정상 출발!)
      if (n.mode === 'idle' && !n.customSeat && c && Math.hypot(tx - c.home[0], ty - c.home[1]) < 0.6) return true;
      // 착석 상태에서 출발할 때는 소파 앞 바닥(customSeat.stand) 또는 의자 옆 바닥(standPos)에서 출발해 절대 벽·책상을 뚫지 않음!
      const exitPt = (n.customSeat && n.customSeat.stand) ? n.customSeat.stand : ((n.mode === 'idle' && c?.seat && c?.standPos) ? c.standPos : null);
      const sx = exitPt ? exitPt[0] : n.x;
      const sy = exitPt ? exitPt[1] : n.y;
      const pts = findPath(sx, sy, tx, ty);
      if (!pts) {
        // 경로를 못 찾으면 절대 벽을 직선 통과하지 않고 안전하게 제자리 유지!
        if (opts2.onArrive) opts2.onArrive();
        return false;
      }
      if (exitPt) {
        n.x = sx; n.y = sy;
      }
      n.customSeat = null;
      sendPath(id, pts, opts2);
      return true;
    }

    function startBriefing() {
      if (briefingActive) return;
      stopInspectorSolo(false);
      stopYuriDance();
      stopStaffingDance();
      stopTranslatorDance();
      endConfMeeting(false);
      dismissVipForBriefing();
      briefingActive = true;
      SFX.brief();
      voice('captain', 'brief', 0.5);
      clearBriefTimers();
      if (activeTalkNpc) closeTalkModal(false);
      briefStartBtn.hidden = true;
      briefStopBtn.hidden = false;
      stage.classList.add('oa-briefing');

      const cap = npcs.captain;
      const cl = npcs.claude;
      const yr = npcs.yuri;
      const staffIds = Object.keys(CHARS).filter(id => id !== 'captain' && id !== 'claude' && id !== 'yuri' && !CHARS[id].guest);

      // 캡틴은 대표석으로 착석(또는 단상 중앙)하며 지시
      cap.path = []; cap.onArrive = null;
      cap.x = CHARS.captain.home[0]; cap.y = CHARS.captain.home[1];
      cap.mode = 'idle'; cap.dir = 'front';
      cap.bubble = '📋 전원 단상 앞으로 모여 전일 업무 보고해!';
      cap.bubbleType = 'meet';
      log('📋 캡틴: "전원 보고해!" — 전체 업무 보고 시작');

      // 비서실장: 단상 좌측(x=39.5, y=21.0), 수행비서 유리: 단상 우측(x=60.5, y=21.0)!
      let arrived = 0;
      const need = 1 + (yr ? 1 : 0) + staffIds.length;

      const beginSequence = () => {
        if (!briefingActive) return;
        cap.bubble = '';
        cl.dir = 'front';
        cl.bubble = '📢 전원 정렬 완료! 차례대로 전일 진행 내역 보고하세요.';
        cl.bubbleType = 'meet';
        log('📢 비서실장이 단상에서 전일 업무 보고를 진행합니다');

        let delay = 2200;
        staffIds.forEach((sid, idx) => {
          const c = CHARS[sid];
          const n = npcs[sid];
          briefTimers.push(setTimeout(() => {
            if (!briefingActive) return;
            cl.bubble = idx === 0
              ? `📢 ${c.name}, 전일 진행 내역 보고하세요.`
              : `📢 다음, ${c.name} 보고하세요.`;
            cl.bubbleType = '';
            // 이전 보고자 말풍선 정리
            if (idx > 0) npcs[staffIds[idx - 1]].bubble = '';
            briefTimers.push(setTimeout(() => {
              if (!briefingActive) return;
              n.dir = 'back';
              n.bubble = YESTERDAY_REPORTS[sid] || `📋 ${c.name} 전일 업무 완료 보고드립니다!`;
              n.bubbleType = 'ok';
              voice(sid, 'done');
              log(`${c.name}: "${n.bubble}"`);
            }, 900));
          }, delay));
          delay += 3800;
        });

        // 모든 직원 보고가 자연스럽게 끝나면 마무리 안내
        briefTimers.push(setTimeout(() => {
          if (!briefingActive) return;
          if (staffIds.length) npcs[staffIds[staffIds.length - 1]].bubble = '';
          cl.bubble = '📢 이상 전일 보고를 마쳤습니다, 캡틴!';
          cl.bubbleType = 'ok';
          briefTimers.push(setTimeout(() => { if (briefingActive) endBriefing(); }, 2200));
        }, delay));
      };

      const onOneArrived = () => {
        if (++arrived === need) beginSequence();
      };

      // 비서실장 단상 좌측 이동 (좌측 계단 경유 A* 길찾기)
      cl.emote = null; cl.emoteLoop = false;
      walkNpcSafe('claude', 39.5, 21.0, {
        force: true,
        bubble: '📋 단상에서 보고 진행 준비 중…',
        onArrive: () => { cl.x = 39.5; cl.y = 21.0; cl.mode = 'stand'; cl.dir = 'front'; cl.bubble = ''; onOneArrived(); }
      });

      // 수행비서 유리: 단상 우측(x=61.2, y=22.0)으로 올라가 캡틴 오른편 보좌!
      if (yr) {
        yr.emote = null; yr.emoteLoop = false; yr.customSeat = null;
        walkNpcSafe('yuri', 61.2, 22.0, {
          force: true,
          bubble: '📋 단상 오른편 보좌 이동 중…',
          onArrive: () => { yr.x = 61.2; yr.y = 22.0; yr.mode = 'stand'; yr.dir = 'front'; yr.bubble = ''; onOneArrived(); }
        });
      }

      // 모든 직원 9명 균등 정렬 (y=29.8%, x=37.2..62.8 정중앙 대칭 3.2% 균일 간격 + 도착 시 정확한 좌표 스냅!)
      const count = staffIds.length;
      const span = count >= 9 ? 25.6 : 21.0;
      const startX = 50.0 - span / 2;
      staffIds.forEach((sid, idx) => {
        const n = npcs[sid];
        n.emote = null; n.emoteLoop = false;
        const slotX = count === 1 ? 50.0 : (startX + (idx / (count - 1)) * span);
        const slotY = 29.8;
        walkNpcSafe(sid, slotX, slotY, {
          force: true,
          bubble: '🏃 보고 정렬 이동 중…',
          onArrive: () => { n.x = slotX; n.y = slotY; n.mode = 'stand'; n.dir = 'back'; n.bubble = ''; onOneArrived(); }
        });
      });
    }

    function endBriefing() {
      if (!briefingActive) return;
      briefingActive = false;
      briefingEndingUntil = performance.now() + 4200;
      clearBriefTimers();
      briefStartBtn.hidden = false;
      briefStopBtn.hidden = true;
      stage.classList.remove('oa-briefing');

      const cap = npcs.captain;
      const cl = npcs.claude;
      const staffIds = Object.keys(CHARS).filter(id => id !== 'captain' && id !== 'claude' && id !== 'yuri' && !CHARS[id].guest);

      cap.bubble = '✋ 오늘은 여기까지 하지. 모두 수고했다!';
      cap.bubbleType = 'meet';
      voice('captain', 'end', 0, { interrupt: true });
      log('✋ 캡틴: "오늘은 여기까지 하지." — 보고 종료');

      // 0.7초 뒤 전 직원 전원 12프레임 실제 영상 정중 인사 (0.04초 미세 시차로 자연스럽게!)
      briefTimers.push(setTimeout(() => {
        const nowS = performance.now() / 1000;
        const allStaff = ['claude', ...(npcs.yuri ? ['yuri'] : []), ...staffIds];
        const midIdx = Math.floor(staffIds.length / 2);
        const lastIdx = staffIds.length - 1;
        for (const sid of allStaff) {
          const n = npcs[sid];
          n.path = []; n.onArrive = null;
          const idx = staffIds.indexOf(sid);
          const stagger = (sid === 'claude' || sid === 'yuri') ? 0 : (idx >= 0 ? idx * 0.045 : 0);
          // 말풍선 겹침 방지: 단상 비서실장 + 대열 중앙 대표 1명 총 2곳에만 깔끔하게 표시!
          const endBub = (sid === 'claude') ? '🙇 수고하셨습니다, 캡틴!'
            : (idx === midIdx) ? '🙇 네, 알겠습니다 캡틴!'
            : '';
          if (imgs.walk[sid]?.bow?.length === 12) {
            n.dir = (sid === 'claude') ? 'east' : (sid === 'yuri') ? 'west' : 'back';
            n.mode = 'emote'; n.emote = 'bow'; n.emoteLoop = false;
            n.emoteStart = nowS + stagger;
            n.bubble = endBub;
            n.bubbleType = endBub ? 'ok' : '';
          } else {
            n.mode = 'stand';
            n.dir = (sid === 'claude') ? 'east' : 'back';
            n.bowStart = nowS + stagger;
            n.bowUntil = n.bowStart + 1.95;
            n.bubble = endBub;
            n.bubbleType = endBub ? 'ok' : '';
          }
        }
        voice('claude', 'greet', 0.35);
        log('🙇 비서실장 & 전 직원 9명: 캡틴께 정중히 인사 후 해산 준비');
        SFX.fanfare();
        spawnBurst(50.0, 29.8, '🎉 보고 완료 +50 EXP', 50);

        // 전 직원 12프레임 인사 끝난 뒤(3.1초 후) 각자 자리로 A* 안전 복귀!
        briefTimers.push(setTimeout(() => {
          cap.bubble = '';
          for (const sid of allStaff) {
            const n = npcs[sid];
            const c = CHARS[sid];
            n.emote = null; n.emoteLoop = false;
            n.bubble = '';
            walkNpcSafe(sid, c.home[0], c.home[1], {
              onArrive: () => seatNpc(sid)
            });
          }
        }, 3100));
      }, 650));
    }

    const briefCofBtn   = root.querySelector('[data-brief-cof]');
    root.querySelector('[data-brief-dance]')?.addEventListener('click', () => danceParty());
    root.querySelector('[data-inspector-dance]')?.addEventListener('click', () => inspectorSoloDance());
    root.querySelector('[data-rpg-stat]')?.addEventListener('click', () => openWestModal('west_quest'));
    root.querySelector('[data-spar-btn]')?.addEventListener('click', () => startSparringMatch(1));
    root.querySelector('[data-yuri-dance]')?.addEventListener('click', () => yuriSoloDance());
    root.querySelector('[data-hifive]')?.addEventListener('click', () => startHighFive());

    // ---------------------------------------------------------------- 🥊 신관 복싱짐 1:1 보스 스파링 대전 미니게임
    const sparImgs = { idle: null, atk: [] };
    (() => {
      const im = new Image();
      im.src = '/static/office-anime/assets/walk/sparring-idle-1.webp?v=1';
      im.onload = () => { sparImgs.idle = im; };
      for (let i = 1; i <= 36; i++) {
        const fi = new Image();
        fi.src = `/static/office-anime/assets/walk/sparring-atk-${i}.webp?v=1`;
        fi.onload = () => { sparImgs.atk[i - 1] = fi; };
      }
    })();

    const SPAR_ROUNDS = [
      { round: 1, name: '복싱 코치 강민', maxHp: 110, dmg: 14, cdMin: 2700, cdMax: 3900, warnMs: 920 },
      { round: 2, name: 'MMA 파이터 태오', maxHp: 155, dmg: 18, cdMin: 2200, cdMax: 3300, warnMs: 800 },
      { round: 3, name: '최종 챔피언 레온', maxHp: 210, dmg: 22, cdMin: 1850, cdMax: 2800, warnMs: 700 },
    ];
    const sparState = {
      active: false, round: 1, finished: false, readyUntil: 0,
      capHp: 100, capMaxHp: 100,
      rivHp: 110, rivMaxHp: 110,
      gauge: 0, combo: 0, timeLeft: 60,
      rx: 138.8, ry: 76.5,
      mode: 'idle', // idle | warn | atk | stun | ko
      modeUntil: 0, atkStart: 0, hitFlashUntil: 0,
      nextActionAt: 0, nextCrit: false, lastActAt: 0,
      hudEl: null, timerId: null,
    };

    function drawSparringRival(t, dt) {
      if (!sparState.active) return;
      const nowMs = performance.now();
      // 카운트다운(READY → FIGHT!)이 끝난 뒤부터 AI 반격 시작
      if (!sparState.finished && nowMs >= sparState.readyUntil) {
        if (sparState.mode === 'stun' && nowMs >= sparState.modeUntil) {
          sparState.mode = 'idle';
          sparState.nextActionAt = nowMs + 1400;
        } else if (sparState.mode === 'atk' && nowMs >= sparState.modeUntil) {
          sparState.mode = 'idle';
          const rcfg = SPAR_ROUNDS[sparState.round - 1] || SPAR_ROUNDS[0];
          sparState.nextActionAt = nowMs + rcfg.cdMin + Math.random() * (rcfg.cdMax - rcfg.cdMin);
        } else if (sparState.mode === 'warn' && nowMs >= sparState.modeUntil) {
          // 회피 실패 → 라이벌 36프레임 반격 발동!
          const rcfg = SPAR_ROUNDS[sparState.round - 1] || SPAR_ROUNDS[0];
          sparState.mode = 'atk';
          sparState.atkStart = t;
          sparState.modeUntil = nowMs + 1650;
          sparState.capHp = Math.max(0, sparState.capHp - rcfg.dmg);
          sparState.combo = 0;
          SFX.bagHit(true);
          haptic([30, 20, 40]);
          const cap = npcs.captain;
          if (cap) spawnBurst(cap.x, cap.y - 2.5, `💥 -${rcfg.dmg} HP`, 0);
          updateSparHud();
          if (sparState.capHp <= 0) finishSparringMatch(false);
        } else if (sparState.mode === 'idle' && nowMs >= sparState.nextActionAt) {
          const rcfg = SPAR_ROUNDS[sparState.round - 1] || SPAR_ROUNDS[0];
          sparState.mode = 'warn';
          sparState.modeUntil = nowMs + rcfg.warnMs;
          SFX.tap();
          updateSparHud();
        }
      }

      let im = sparImgs.idle;
      if (sparState.mode === 'atk' && sparImgs.atk.length) {
        const el = Math.max(0, t - sparState.atkStart);
        const idx = Math.min(35, Math.floor((el / 1.65) * 36));
        if (sparImgs.atk[idx]) im = sparImgs.atk[idx];
      }
      if (!im) return;

      const cx = (sparState.rx / 100) * W;
      const cy = (sparState.ry / 100) * H;
      const hitShake = nowMs < sparState.hitFlashUntil ? Math.sin(t * 70) * 8 : 0;
      const bob = sparState.mode === 'idle' ? Math.sin(t * 6.5) * 3.5 : 0;
      const targetH = standPx('captain') * 1.06;
      const targetW = targetH * (im.naturalWidth / im.naturalHeight);

      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
      ctx.beginPath(); ctx.ellipse(cx + hitShake, cy + 6, 36, 10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.translate(cx + hitShake, cy + bob);
      if (sparState.mode === 'ko') {
        ctx.translate(22, -16);
        ctx.rotate(Math.PI * 0.46);
        ctx.globalAlpha = 0.85;
      } else if (nowMs < sparState.hitFlashUntil) {
        ctx.filter = 'brightness(1.45) saturate(1.4)';
      }
      ctx.drawImage(im, -targetW / 2, -targetH, targetW, targetH);
      ctx.restore();

      // 머리 위 경고(!) 또는 기절(💫) 표식
      if (sparState.mode === 'warn') {
        ctx.save();
        const pulse = 1 + Math.sin(t * 28) * 0.14;
        ctx.translate(cx, cy - targetH - 22);
        ctx.scale(pulse, pulse);
        ctx.fillStyle = 'rgba(220, 38, 38, 0.95)';
        ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.roundRect(-78, -22, 156, 38, 12); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.font = '900 18px "Malgun Gothic", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('⚠️ 지금 회피!', 0, -3);
        ctx.restore();
      } else if (sparState.mode === 'stun') {
        ctx.save();
        ctx.fillStyle = 'rgba(234, 179, 8, 0.95)';
        ctx.beginPath(); ctx.roundRect(cx - 58, cy - targetH - 36, 116, 30, 10); ctx.fill();
        ctx.fillStyle = '#451a03'; ctx.font = '900 15px "Malgun Gothic", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('💫 기절! 연타!', cx, cy - targetH - 21);
        ctx.restore();
      }
    }

    function updateSparHud() {
      const el = sparState.hudEl;
      if (!el) return;
      const rcfg = SPAR_ROUNDS[sparState.round - 1] || SPAR_ROUNDS[0];
      const capPct = Math.max(0, Math.round((sparState.capHp / sparState.capMaxHp) * 100));
      const rivPct = Math.max(0, Math.round((sparState.rivHp / sparState.rivMaxHp) * 100));
      const gPct = Math.min(100, Math.round(sparState.gauge));
      el.querySelector('[data-sp-cap-bar]').style.width = `${capPct}%`;
      el.querySelector('[data-sp-cap-txt]').textContent = `${sparState.capHp}/${sparState.capMaxHp}`;
      el.querySelector('[data-sp-riv-bar]').style.width = `${rivPct}%`;
      el.querySelector('[data-sp-riv-txt]').textContent = `${sparState.rivHp}/${sparState.rivMaxHp}`;
      el.querySelector('[data-sp-riv-name]').textContent = `R${sparState.round} ${rcfg.name}`;
      el.querySelector('[data-sp-time]').textContent = `${sparState.timeLeft}s`;
      el.querySelector('[data-sp-combo]').textContent = sparState.combo > 1 ? `🔥 ${sparState.combo} COMBO` : `ROUND ${sparState.round}/3`;
      el.querySelector('[data-sp-gauge]').style.width = `${gPct}%`;
      const ultBtn = el.querySelector('[data-sp-act="ult"]');
      if (ultBtn) {
        ultBtn.disabled = gPct < 100 || sparState.finished;
        ultBtn.classList.toggle('ready', gPct >= 100 && !sparState.finished);
      }
      const dodgeBtn = el.querySelector('[data-sp-act="dodge"]');
      if (dodgeBtn) dodgeBtn.classList.toggle('warn', sparState.mode === 'warn');
    }

    function finishSparringMatch(won) {
      if (sparState.finished) return;
      sparState.finished = true;
      if (sparState.timerId) { clearInterval(sparState.timerId); sparState.timerId = null; }
      if (won) {
        sparState.mode = 'ko';
        SFX.fanfare();
        haptic([30, 35, 30, 35, 65]);
        const exp = 150 + sparState.round * 50;
        const cap = npcs.captain;
        if (cap) spawnBurst(cap.x, cap.y - 3, `🏆 K.O.!! +${exp} EXP`, exp);
        const best = Math.max(parseInt(localStorage.getItem('oa_spar_best') || '0', 10) || 0, sparState.round);
        try { localStorage.setItem('oa_spar_best', String(best)); } catch {}
        // 축하 종이꽃가루
        const colors = ['#facc15', '#fb7185', '#38bdf8', '#4ade80', '#fb923c'];
        for (let i = 0; i < 45; i++) {
          confetti.push({
            x: W + Math.random() * W, y: -20 - Math.random() * 140,
            vx: (Math.random() - 0.5) * 90, vy: 85 + Math.random() * 110,
            rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 8,
            w: 7 + Math.random() * 6, h: 4 + Math.random() * 5,
            color: colors[i % colors.length], life: 0, max: 4.0 + Math.random() * 1.5
          });
        }
      } else {
        SFX.close();
      }
      const resBox = sparState.hudEl?.querySelector('[data-sp-result]');
      if (resBox) {
        resBox.hidden = false;
        const hasNext = won && sparState.round < SPAR_ROUNDS.length;
        resBox.innerHTML = `
          <div class="oa-sp-res-card">
            <b>${won ? (hasNext ? `🏆 ROUND ${sparState.round} K.O. 승리!` : '👑 3라운드 완전 제패! 챔피언!') : '💦 아쉽습니다! 다시 도전해 보세요'}</b>
            <p>${won ? `획득 보상: +${150 + sparState.round * 50} EXP · 최고 기록 R${Math.max(sparState.round, parseInt(localStorage.getItem('oa_spar_best') || '0', 10) || 0)}` : '상대 경고(!)가 뜰 때 [🛡️ 회피]를 누르면 반격 찬스가 열립니다!'}</p>
            <div class="oa-sp-res-btns">
              ${hasNext ? `<button type="button" class="oa-wm-btn ok" data-sp-next>▶ 다음 라운드 (R${sparState.round + 1})</button>` : `<button type="button" class="oa-wm-btn ok" data-sp-retry>🥊 다시 도전</button>`}
              <button type="button" class="oa-wm-btn" data-sp-exit>× 복싱짐 나가기</button>
            </div>
          </div>`;
        resBox.querySelector('[data-sp-next]')?.addEventListener('click', () => startSparringMatch(sparState.round + 1));
        resBox.querySelector('[data-sp-retry]')?.addEventListener('click', () => startSparringMatch(1));
        resBox.querySelector('[data-sp-exit]')?.addEventListener('click', stopSparringMatch);
      }
      updateSparHud();
    }

    function runSparAction(act) {
      if (!sparState.active || sparState.finished) return;
      const nowMs = performance.now();
      if (nowMs < sparState.readyUntil) return;
      if (nowMs - sparState.lastActAt < 140) return;
      sparState.lastActAt = nowMs;
      const cap = npcs.captain;
      if (cap) { cap.dir = 'east'; cap.mode = 'stand'; cap.path = []; cap.onArrive = null; }
      if (act === 'dodge') {
        if (sparState.mode === 'warn') {
          sparState.mode = 'stun';
          sparState.modeUntil = nowMs + 1900;
          sparState.nextCrit = true;
          sparState.gauge = Math.min(100, sparState.gauge + 35);
          sparState.combo += 1;
          SFX.fanfare();
          haptic([20, 25, 40]);
          if (cap) spawnBurst(cap.x, cap.y - 3, '⚡ PERFECT COUNTER! 다음 타격 2배!', 20);
        } else {
          SFX.tap();
          if (cap) spawnBurst(cap.x, cap.y - 2, '🛡️ 가드 자세', 0);
        }
        updateSparHud();
        return;
      }
      const critK = (sparState.nextCrit || sparState.mode === 'stun') ? 1.8 : 1.0;
      sparState.nextCrit = false;
      if (act === 'punch') {
        playCaptainAction('punch');
        if (cap) cap.dir = 'east';
        const dmg = Math.round(11 * critK);
        sparState.rivHp = Math.max(0, sparState.rivHp - dmg);
        sparState.gauge = Math.min(100, sparState.gauge + 18);
        sparState.combo += 1;
        sparState.hitFlashUntil = nowMs + 220;
        SFX.bagHit(false);
        spawnBurst(sparState.rx, sparState.ry - 3, `${critK > 1 ? '⚡CRIT ' : ''}-${dmg}`, 0);
      } else if (act === 'kick') {
        playCaptainAction('kick');
        if (cap) cap.dir = 'east';
        const dmg = Math.round(18 * critK);
        sparState.rivHp = Math.max(0, sparState.rivHp - dmg);
        sparState.gauge = Math.min(100, sparState.gauge + 24);
        sparState.combo += 1;
        sparState.hitFlashUntil = nowMs + 280;
        SFX.bagHit(true);
        spawnBurst(sparState.rx, sparState.ry - 3, `${critK > 1 ? '⚡CRIT ' : ''}-${dmg}`, 0);
      } else if (act === 'ult' && sparState.gauge >= 100) {
        sparState.gauge = 0;
        playCaptainAction('combo3');
        if (cap) cap.dir = 'east';
        const dmg = Math.round(52 * critK);
        sparState.rivHp = Math.max(0, sparState.rivHp - dmg);
        sparState.combo += 5;
        sparState.hitFlashUntil = nowMs + 650;
        sparState.mode = 'stun';
        sparState.modeUntil = nowMs + 1500;
        SFX.fanfare();
        haptic([30, 20, 30, 20, 55]);
        spawnBurst(sparState.rx, sparState.ry - 3.5, `🔥 필살 30단!! -${dmg}`, 30);
      }
      updateSparHud();
      if (sparState.rivHp <= 0) finishSparringMatch(true);
    }

    function stopSparringMatch() {
      sparState.active = false;
      sparActiveFlag = false;
      sparState.finished = true;
      if (sparState.timerId) { clearInterval(sparState.timerId); sparState.timerId = null; }
      if (sparState.hudEl) { sparState.hudEl.remove(); sparState.hudEl = null; }
      stage.classList.remove('oa-sparring');
      log('🥊 스파링 대전 종료 — 사무실로 복귀합니다.');
    }

    // 스파링 중 PC 키보드 단축키 (J/4 주먹 · K/3 발차기 · Space/L 회피 · 9/U 필살 · Esc 종료)
    window.addEventListener('keydown', e => {
      if (!sparState.active || sparState.finished) return;
      if (e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
      const k = e.key.toLowerCase();
      if (k === 'j' || k === '4') { e.preventDefault(); runSparAction('punch'); }
      else if (k === 'k' || k === '3') { e.preventDefault(); runSparAction('kick'); }
      else if (k === ' ' || k === 'l') { e.preventDefault(); runSparAction('dodge'); }
      else if (k === '9' || k === 'u') { e.preventDefault(); runSparAction('ult'); }
      else if (k === 'escape') { e.preventDefault(); stopSparringMatch(); }
    });

    function startSparringMatch(roundNum = 1) {
      if (briefingActive) return;
      stopSparringMatch();
      stopYuriDance();
      stopStaffingDance();
      stopTranslatorDance();
      const rcfg = SPAR_ROUNDS[roundNum - 1] || SPAR_ROUNDS[0];
      const nowMs = performance.now();
      sparState.active = true;
      sparActiveFlag = true;
      sparState.round = rcfg.round;
      sparState.finished = false;
      sparState.readyUntil = nowMs + 1700;
      sparState.capHp = 100; sparState.capMaxHp = 100;
      sparState.rivHp = rcfg.maxHp; sparState.rivMaxHp = rcfg.maxHp;
      sparState.gauge = 0; sparState.combo = 0; sparState.timeLeft = 60;
      sparState.mode = 'idle'; sparState.nextCrit = false; sparState.lastActAt = 0;
      sparState.nextActionAt = nowMs + 4300;

      // 캡틴을 신관 복싱짐 링 왼쪽(오른쪽 응시), 유리는 왼쪽 뒤 응원석에 안전 배치!
      const cap = npcs.captain;
      if (cap) {
        cap.customSeat = null; cap.path = []; cap.onArrive = null;
        cap.x = 131.5; cap.y = 76.5; cap.mode = 'stand'; cap.dir = 'east';
        cap.bubble = '';
      }
      const yr = npcs.yuri;
      if (yr && !yuriYogaActive) {
        yr.customSeat = null; yr.path = []; yr.onArrive = null;
        yr.x = 120.0; yr.y = 74.0; yr.mode = 'stand'; yr.dir = 'east';
        yr.bubble = '📣 캡틴 파이팅!!'; yr.bubbleType = 'ok';
      }
      stage.classList.add('oa-sparring');
      // 카메라를 신관 복싱짐(캡틴 추적 모드)으로 전환
      setCamMode('follow');

      const hud = document.createElement('div');
      hud.className = 'oa-spar-hud';
      hud.innerHTML = `
        <div class="oa-sp-top">
          <div class="oa-sp-side cap">
            <div class="oa-sp-nm"><b>👑 캡틴</b><span data-sp-cap-txt>100/100</span></div>
            <div class="oa-sp-hp"><i data-sp-cap-bar style="width:100%"></i></div>
            <div class="oa-sp-gauge-wrap"><i data-sp-gauge style="width:0%"></i><span>🔥 필살 게이지</span></div>
          </div>
          <div class="oa-sp-mid">
            <b data-sp-time>60s</b>
            <span data-sp-combo>ROUND ${rcfg.round}/3</span>
          </div>
          <div class="oa-sp-side riv">
            <div class="oa-sp-nm"><span data-sp-riv-txt>${rcfg.maxHp}/${rcfg.maxHp}</span><b data-sp-riv-name>R${rcfg.round} ${rcfg.name}</b></div>
            <div class="oa-sp-hp riv"><i data-sp-riv-bar style="width:100%"></i></div>
          </div>
          <button type="button" class="oa-sp-x" data-sp-close title="스파링 종료">×</button>
        </div>
        <div class="oa-sp-banner" data-sp-banner>🥊 ROUND ${rcfg.round} — READY…</div>
        <div class="oa-sp-result" data-sp-result hidden></div>
        <div class="oa-sp-ctrls">
          <button type="button" class="oa-sp-btn punch" data-sp-act="punch">👊 주먹 (J)</button>
          <button type="button" class="oa-sp-btn kick" data-sp-act="kick">🦶 발차기 (K)</button>
          <button type="button" class="oa-sp-btn dodge" data-sp-act="dodge">🛡️ 회피·카운터 (Space)</button>
          <button type="button" class="oa-sp-btn ult" data-sp-act="ult" disabled>🔥 필살 30단 (9)</button>
        </div>`;
      (stage.querySelector('.oa-rot-wrap') || stage).appendChild(hud);
      sparState.hudEl = hud;
      const closeBtn = hud.querySelector('[data-sp-close]');
      closeBtn?.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); stopSparringMatch(); });
      closeBtn?.addEventListener('click', e => { e.stopPropagation(); stopSparringMatch(); });
      hud.querySelectorAll('[data-sp-act]').forEach(b => {
        const fire = e => { e.preventDefault(); e.stopPropagation(); runSparAction(b.dataset.spAct); };
        b.addEventListener('pointerdown', fire);
        b.addEventListener('click', fire);
      });
      updateSparHud();
      SFX.fanfare();
      // READY → FIGHT! 카운트다운 배너
      const bannerEl = hud.querySelector('[data-sp-banner]');
      setTimeout(() => {
        if (!sparState.active || !bannerEl) return;
        bannerEl.textContent = '🔥 FIGHT!!';
        bannerEl.classList.add('fight');
        SFX.stamp();
      }, 1050);
      setTimeout(() => {
        if (bannerEl) bannerEl.hidden = true;
      }, 1750);
      log(`🥊 신관 복싱짐 스파링 R${rcfg.round} (${rcfg.name}) 시작!`);

      sparState.timerId = setInterval(() => {
        if (!sparState.active || sparState.finished || performance.now() < sparState.readyUntil) return;
        sparState.timeLeft = Math.max(0, sparState.timeLeft - 1);
        updateSparHud();
        if (sparState.timeLeft <= 0) {
          finishSparringMatch(sparState.capHp >= sparState.rivHp);
        }
      }, 1000);
    }
    root.querySelector('[data-staffing-dance]')?.addEventListener('click', () => staffingSoloDance());

    // PC·모바일 공통: 모든 버튼 및 하단 직원 프로필 터치/클릭 시 즉시 클릭음 + 모바일 진동(햅틱) 제공
    if (!window.__jinwooUiClickFxBound) {
      window.__jinwooUiClickFxBound = true;
      document.addEventListener('pointerdown', e => {
        const el = e.target?.closest?.('button, [role="button"], .oa-dock-btn, .oa-sk, .oa-f-choice, .oa-q-btn, .oa-yuri-tab, .oa-near-btn, .nav-item, .sb-item');
        if (!el || el.disabled) return;
        ensureAudio();
        if (el.classList.contains('oa-dock-btn')) playUiFxOnce('dock');
        else if (el.classList.contains('oa-sk')) playUiFxOnce('skill');
        else playUiFxOnce('btn');
      }, { passive: true, capture: true });
    }
    root.querySelector('[data-cap-greet]')?.addEventListener('click', () => playCaptainAction('greet'));
    const yogaBtn = root.querySelector('[data-yuri-yoga]');
    function toggleYuriYoga(forceState) {
      const yr = npcs.yuri, cap = npcs.captain;
      if (!yr || !cap || briefingActive) return;
      const next = (typeof forceState === 'boolean') ? forceState : !yuriYogaActive;
      yuriYogaActive = next;
      yogaBtn?.classList.toggle('on', yuriYogaActive);
      SFX.tap();
      if (yuriYogaActive) {
        if (yr.customSeat) {
          const st = yr.customSeat.stand;
          yr.customSeat = null; yr.mode = 'stand';
          if (st) { yr.x = st[0]; yr.y = st[1]; }
        }
        const capDest = (cap.path && cap.path.length) ? cap.path[cap.path.length - 1] : [cap.x, cap.y];
        const inGymBox = (px, py) => (px >= 102.0 && px <= 152.0 && py >= 49.0 && py <= 90.0);
        const capInGym = inGymBox(cap.x, cap.y) || inGymBox(capDest[0], capDest[1]);
        let tx = 135.0, ty = 76.5;
        if (capInGym) {
          const gymSpots = [[135.5, 76.5], [137.2, 74.0], [129.5, 76.5], [122.5, 76.0]];
          const pick = gymSpots.find(([gx, gy]) => canWalk(gx, gy) && Math.hypot(gx - cap.x, gy - cap.y) >= 5.0) || gymSpots[0];
          tx = pick[0]; ty = pick[1];
        } else {
          if (canWalk(yr.x, yr.y) && Math.hypot(yr.x - cap.x, yr.y - cap.y) >= 6.5) {
            tx = yr.x; ty = yr.y;
          } else if (canWalk(cap.x + 9.0, cap.y)) {
            tx = cap.x + 9.0; ty = cap.y;
          } else if (canWalk(cap.x - 9.0, cap.y)) {
            tx = cap.x - 9.0; ty = cap.y;
          } else {
            tx = yr.x; ty = yr.y;
          }
        }
        const startYoga = () => {
          if (!yuriYogaActive || briefingActive) return;
          yr.path = [];
          yr.dir = 'front';
          yr.mode = 'emote';
          yr.emote = 'yoga';
          yr.emoteLoop = true;
          yr.emoteStart = performance.now() / 1000;
          yr.bubble = '🧘‍♀️ 레깅스로 갈아입고 요가·필라테스 시작할게요!';
          yr.bubbleType = 'ok';
          log('🧘‍♀️ 수행비서 유리 — 레깅스 요가·필라테스 연속 루프 시작 (2번 다시 누르면 종료)');
          setTimeout(() => { if (yr.bubble?.includes('요가·필라테스 시작')) yr.bubble = ''; }, 4500);
        };
        if (Math.hypot(yr.x - tx, yr.y - ty) < 1.8) {
          startYoga();
        } else {
          walkNpcSafe('yuri', tx, ty, {
            force: true,
            speedMult: 3.0,
            bubble: '🧘‍♀️ 요가 매트 펴러 이동할게요~',
            onArrive: startYoga
          });
        }
      } else {
        yr.path = [];
        yr.emote = null;
        yr.emoteLoop = false;
        yr.mode = 'stand';
        yr.dir = 'front';
        yr.bubble = '✨ 요가·필라테스 종료! 다시 정장으로 복귀할게요, 캡틴!';
        yr.bubbleType = 'ok';
        log('✨ 수행비서 유리 — 요가·필라테스 종료 및 수행 복귀');
        setTimeout(() => { if (yr.bubble?.includes('요가·필라테스 종료')) yr.bubble = ''; }, 3800);
      }
    }
    yogaBtn?.addEventListener('click', () => toggleYuriYoga());
    root.querySelector('[data-cap-praise]')?.addEventListener('click', () => playCaptainAction('praise'));
    root.querySelector('[data-cap-stamp]')?.addEventListener('click', () => playCaptainAction('stamp'));
    // 모바일 멀티터치(왼손 조이스틱 드래그 + 오른손 발차기 탭)에서 즉시 발동하도록 pointerdown 사용!
    [['[data-cap-kick]', 'kick'], ['[data-cap-punch]', 'punch'], ['[data-cap-combo]', 'combo'], ['[data-cap-baek]', 'baek'], ['[data-cap-combo3]', 'combo3']].forEach(([sel, act]) => {
      const btn = root.querySelector(sel);
      if (!btn) return;
      // 연속 클릭 = 콤보 단 올리기: 누를 때마다 한 번씩. 같은 누름의 click(pointerdown 뒤 따라옴)만 걸러 냄
      let downAt = -1e9;
      btn.addEventListener('pointerdown', e => {
        e.preventDefault(); e.stopPropagation();
        downAt = performance.now();
        playCaptainAction(act);
      });
      btn.addEventListener('click', e => {
        e.preventDefault(); e.stopPropagation();
        if (performance.now() - downAt < 800) return;
        playCaptainAction(act); // 키보드(Enter·Space)로 누른 경우
      });
    });
    root.querySelector('[data-cap-sit]')?.addEventListener('click', sitCaptainBack);
    // 스킬 버튼 묶음만 따로 접었다 폈다(2026-12-01 캡틴 요청): 접으면 '▸ 스킬' 칩 하나만 남음. 키 1·2·3·4·7·8·9·E는 접어도 그대로 동작. 선택은 이 기기에 기억.
    const skillsEl = root.querySelector('.oa-skills');
    const skFoldBtn = root.querySelector('[data-sk-fold]');
    const setSkFold = (fold, save = true) => {
      skillsEl.classList.toggle('folded', fold);
      skFoldBtn.textContent = fold ? '▸ 스킬' : '▾ 접기';
      skFoldBtn.setAttribute('aria-expanded', String(!fold));
      if (save) lsSet('oa_sk_fold', fold ? '1' : '0');
    };
    skFoldBtn.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); SFX.tap(); setSkFold(!skillsEl.classList.contains('folded')); });
    setSkFold(lsGet('oa_sk_fold') === '1', false);
    briefCofBtn.addEventListener('click', serveCoffee);
    briefStartBtn.addEventListener('click', startBriefing);
    briefStopBtn.addEventListener('click', endBriefing);

    // ---------------------------------------------------------------- 실전 대시보드 실시간 데이터 연동 (syncReal)
    const DASH_TO_OA = {
      captain: 'captain', claude: 'claude', finder: 'finder', agy: 'agy',
      'menu-reader': 'reader', codex: 'inspector', reviewer: 'auditor',
      polisher: 'translator', staffing: 'staffing', sorting: 'sorter'
    };
    let prevReal = null;

    function syncReal({ orders = [], jobs = [], collector = null, hr = null, quota = null, newshops = [], storesCount = 0, talk = [], visits = null } = {}) {
      latestVisits = visits || latestVisits;
      if (storesCount > 0) totalStoresCount = storesCount;
      // 캡틴 머리 위 클로드 사용량 HP(5시간=녹색)/MP(주간=파랑) 피통 게이지 업데이트! (0% 사용 = 100% 풀, 많이 쓸수록 깎이고 위험 시 빨강)
      const cq = quota?.claude;
      if (cq?.status === 'ok' && Array.isArray(cq.bars) && capHp5h && capHpWk) {
        const b5 = cq.bars.find(b => /5시간|5h/i.test(b.label || '')) || cq.bars[0];
        const bw = cq.bars.find(b => /주간|week/i.test(b.label || '')) || cq.bars[1];
        const u5 = Math.max(0, Math.min(100, Number(b5?.used ?? 0)));
        const uw = Math.max(0, Math.min(100, Number(bw?.used ?? 0)));
        latestQuota = { u5, uw };
        const rem5 = Math.max(2, 100 - u5);
        const remW = Math.max(2, 100 - uw);
        capHp5h.style.width = `${rem5}%`;
        capHp5h.classList.toggle('warn', u5 >= 65 && u5 < 80);
        capHp5h.classList.toggle('low',  u5 >= 80);
        capHpWk.style.width = `${remW}%`;
        capHpWk.classList.toggle('warn', uw >= 70 && uw < 85);
        capHpWk.classList.toggle('low',  uw >= 85);
        capHpEl.title = `클로드 잔여량 · 5시간 ${100 - u5}% 남음(${u5}% 사용) · 주간 ${100 - uw}% 남음(${uw}% 사용)`;
      }
      const busy = new Set();
      for (const j of jobs) {
        if (j.status === 'running' && DASH_TO_OA[j.desk]) busy.add(DASH_TO_OA[j.desk]);
      }
      if (collector?.job?.status === 'running') busy.add('finder');
      const liveOrders = orders.filter(o => o.status === 'running' || o.status === 'stopping');
      if (liveOrders.length) busy.add('claude');
      for (const o of liveOrders) {
        for (const d of (o.active || [])) if (DASH_TO_OA[d]) busy.add(DASH_TO_OA[d]);
      }
      realBusySet = busy;
      syncBgmByWork(busy.size > 0);
      if (!briefingActive) {
        for (const id of busy) {
          const n = npcs[id], c = CHARS[id];
          if (!n || !c || id === 'captain' || n.mode === 'idle' || n.goingToWork) continue;
          if (activeTalkNpc && activeTalkNpc.id === id) continue;
          n.goingToWork = true;
          n.emote = null; n.emoteLoop = false;
          walkNpcSafe(id, c.home[0], c.home[1], {
            bubble: '⚡ 일 들어왔어요, 자리로 갑니다!', bubbleType: 'ok',
            onArrive: () => { n.goingToWork = false; seatNpc(id); },
          });
        }
      }

      const done = new Set();
      const doneOrderOf = {};
      const cleared = o => o.deployState === 'done' || (!o.deployable && o.seenAt);
      for (const o of orders.filter(o => o.status === 'done' && !cleared(o))) {
        for (const d of (o.worked || [])) {
          const oaId = DASH_TO_OA[d];
          if (oaId) { done.add(oaId); if (!doneOrderOf[oaId]) doneOrderOf[oaId] = o; }
        }
      }

      // RPG 퀘스트(! / ?) 및 캡틴 실시간 상태 배지 갱신 (실제 대시보드 데이터 기반!)
      latestOrders = orders || [];
      pendingApprovals = latestOrders.filter(o =>
        o.status !== 'running' && o.status !== 'stopping' &&
        (o.approval || o.status === 'wait' || o.needAnswer || (o.deploy?.length && o.deployState !== 'done' && o.deployState !== 'running'))
      );
      // 배포 대기(제작 완료 · 배포 미확정) 시 6명 신관 대회의실 자동 회의 연출 연동!
      const hasDeployWait = liveOrders.length === 0 && latestOrders.some(o =>
        o.status === 'done' && o.deploy?.length && o.deployState !== 'done' && o.deployState !== 'running'
      );
      if (hasDeployWait && !briefingActive) {
        startConfMeeting(latestOrders.find(o => o.status === 'done' && o.deploy?.length && o.deployState !== 'done' && o.deployState !== 'running'));
      } else if (!hasDeployWait && confMeetingActive) {
        endConfMeeting(true);
      }

      if (capStatusEl) {
        capStatusEl.classList.remove('st-wait', 'st-work', 'st-done');
        if (pendingApprovals.length > 0) {
          capStatusEl.textContent = `🔔 결재 ${pendingApprovals.length}건 대기`;
          capStatusEl.classList.add('st-wait');
          capStatusEl.hidden = false;
        } else if (busy.size > 0) {
          capStatusEl.textContent = `⚡ ${busy.size}명 작업 중`;
          capStatusEl.classList.add('st-work');
          capStatusEl.hidden = false;
        } else if (done.size > 0) {
          capStatusEl.textContent = `✅ 완료 보고 ${done.size}건`;
          capStatusEl.classList.add('st-done');
          capStatusEl.hidden = false;
        } else {
          capStatusEl.textContent = '';
          capStatusEl.hidden = true;
        }
      }
      const ringFirst = capRingEl?.querySelector('.oa-cr-item.i0');
      if (ringFirst) {
        if (pendingApprovals.length > 0) {
          ringFirst.dataset.cr = 'approval';
          ringFirst.textContent = `🔔 결재함 (${pendingApprovals.length}건)`;
        } else {
          ringFirst.dataset.cr = 'newshop';
          ringFirst.textContent = '🏪 새 가게 제작';
        }
      }
      const nextQ = {};
      // 1) 배포 확인 대기(파랑 '배') vs 추가·수정 확인 필요(주황 '!') 구분 표시
      const waitOrder = pendingApprovals[0];
      if (waitOrder) {
        const wTitle = (waitOrder.title || waitOrder.text || '결재·배포 건').replace(/\s+/g, ' ').slice(0, 20);
        const isDeployAsk = !waitOrder.approval && !waitOrder.needAnswer && waitOrder.status !== 'wait'
          && !!(waitOrder.deploy?.length && waitOrder.deployState !== 'done' && waitOrder.deployState !== 'running');
        nextQ.claude = isDeployAsk ? {
          type: 'deploy', kind: 'detail', orderId: waitOrder.id,
          title: `배포 확인 대기: "${wTitle}"`,
          actionLabel: '🚀 배포 확인'
        } : {
          type: 'exc', kind: 'detail', orderId: waitOrder.id,
          title: `추가·수정 확인 필요: "${wTitle}"`,
          actionLabel: '✏️ 확인·수정 열기'
        };
      }
      // 2) 드라이브 새 가게(메뉴판 사진 있음) -> 선별팀 팀장 머리 위 노란 '!'
      const freshShop = (newshops || []).find(s => s.status === 'new' && s.hasMenu);
      if (freshShop) {
        nextQ.sorter = {
          type: 'exc', kind: 'newshop', shopName: freshShop.name || freshShop.folder,
          title: `새 가게 도착: "${freshShop.name || freshShop.folder}"`,
          actionLabel: '🚀 바로 제작 지시 (+100 EXP)'
        };
      }
      // 2-1) 아직 열어 보지 않은 30분 방문 보고 -> 선별팀 팀장 머리 위 초록 '?' (새 가게 알림이 먼저)
      if (latestVisits && !nextQ.sorter && String(latestVisits.id) !== lsGet('oa_visit_read')) {
        nextQ.sorter = {
          type: 'ask', kind: 'visits', reportId: latestVisits.id,
          title: `${latestVisits.hm} 방문 보고: 오늘 ${latestVisits.vis}명`,
          actionLabel: '🔍 상세 보기'
        };
      }
      // 3) 방금 완료된 담당 -> 초록 '?' (완료 확인 & 보상 수령!)
      for (const oaId of done) {
        if (oaId === 'captain' || nextQ[oaId]) continue;
        const ord = doneOrderOf[oaId];
        const oTitle = (ord?.title || ord?.text || '최근 업무').replace(/\s+/g, ' ').slice(0, 18);
        nextQ[oaId] = {
          type: 'ask', kind: 'seen', orderId: ord?.id,
          title: `"${oTitle}" 완료 보고!`,
          actionLabel: '🎉 확인 & +50 EXP'
        };
      }
      activeQuests = nextQ;
      updateRpgHud();

      // 이름표 실시간 상태 배지 갱신 (작업 중 파랑 / 완료 초록 / 대기 기본)
      for (const [id, cfg] of Object.entries(CHARS)) {
        const el = tagEls[id];
        if (!el) continue;
        const small = el.querySelector('small');
        el.classList.toggle('work', busy.has(id));
        el.classList.toggle('done', !busy.has(id) && done.has(id));
        if (small) {
          small.textContent = busy.has(id) ? '⚡ 작업 중…' : (done.has(id) ? '✔ 작업 완료' : cfg.role);
        }
      }

      // 전일/최근 실제 완료 지시 데이터를 [📋 보고해] 멘트에 실시간 반영!
      const recentDone = orders.filter(o => o.status === 'done').slice(0, 6);
      for (const o of recentDone) {
        const title = (o.title || o.text || '').replace(/\s+/g, ' ').slice(0, 22);
        if (!title) continue;
        for (const d of (o.worked || [])) {
          const oaId = DASH_TO_OA[d];
          if (oaId && oaId !== 'captain' && oaId !== 'claude') {
            YESTERDAY_REPORTS[oaId] = `✅ 최근 "${title}…" 작업 완료 보고드립니다!`;
          }
        }
      }
      if (latestVisits) YESTERDAY_REPORTS.sorter = latestVisits.speech;
      visitWalkReport();
      if (hr?.report) {
        const dayOk = hr.report.day ? '주간 ✔' : '주간 대기';
        const nightOk = hr.report.night ? '야간 ✔' : '야간 대기';
        YESTERDAY_REPORTS.staffing = `📅 인력 현황 보고: ${dayOk} · ${nightOk} 확인 완료했습니다!`;
      }

      // 새로 완료된 담당이 있으면 복도로 걸어 나와 보고 모션 자동 실행!
      if (prevReal && !briefingActive && !document.hidden) {
        for (const id of prevReal.busy) {
          if (!busy.has(id) && id !== 'claude' && id !== 'captain' && npcs[id]?.mode === 'idle') {
            walkNpcSafe(id, 50 + (Math.random() * 6 - 3), 46.5, {
              bubble: '✅ 작업 완료 보고드립니다!',
              bubbleType: 'ok',
              onArrive: () => {
                npcs[id].mode = 'stand'; npcs[id].dir = 'back';
                voice(id, 'done');
                setTimeout(() => {
                  if (!briefingActive) walkNpcSafe(id, CHARS[id].home[0], CHARS[id].home[1], { onArrive: () => seatNpc(id) });
                }, 2200);
              }
            });
          }
        }
        const prevLiveIds = new Set(prevReal.liveIds);
        if (orders.some(o => prevLiveIds.has(o.id) && o.status === 'done')) {
          serveCoffee();
        }
      }
      prevReal = { busy, liveIds: liveOrders.map(o => o.id) };
    }

    function stroll() {
      if (briefingActive) return;
      const idleIds = Object.keys(CHARS).filter(id => id !== 'captain' && id !== 'claude' && id !== 'yuri' && !CHARS[id].guest && npcs[id]?.mode === 'idle');
      if (!idleIds.length) return;
      const pick = idleIds[Math.floor(Math.random() * idleIds.length)];
      walkNpcSafe(pick, 15.5, 22.0, {
        bubble: '☕ 잠시 커피 휴식 중…',
        onArrive: () => {
          npcs[pick].mode = 'stand'; npcs[pick].dir = 'back';
          setTimeout(() => {
            if (!briefingActive) walkNpcSafe(pick, CHARS[pick].home[0], CHARS[pick].home[1], { onArrive: () => seatNpc(pick) });
          }, 2200);
        }
      });
    }

    // ---------------------------------------------------------------- 대기 중 자율 사무실 생활 엔진 (12종: 화분 물주기·청소·책상 닦기·커피·테라스 환기·부서 수다 등!)
    const isFree = id => {
      const n = npcs[id];
      if (!n) return false;
      if (id === 'staffing' && staffingDanceActive) return false;
      if (id === 'translator' && translatorDanceActive) return false;
      if (id === 'yuri' && (yuriDanceActive || yuriYogaActive)) return false;
      return n.mode === 'idle' && !n.vipReserved && !realBusySet.has(id) && (!activeTalkNpc || activeTalkNpc.id !== id);
    };

    function doChore(id, tx, ty, workDir, goMsg, workMsg, workMs, returnMsg = '', emoteKey = null, exactPos = null) {
      if (briefingActive || !isFree(id)) return false;
      return walkNpcSafe(id, tx, ty, {
        bubble: goMsg,
        onArrive: () => {
          if (briefingActive) return;
          const n = npcs[id];
          if (exactPos) { n.x = exactPos[0]; n.y = exactPos[1]; }
          n.dir = workDir; n.bubble = workMsg; n.bubbleType = 'ok';
          if (emoteKey && imgs.walk[id]?.[emoteKey]?.length) {
            n.mode = 'emote'; n.emote = emoteKey; n.emoteLoop = true; n.emoteStart = performance.now() / 1000;
            if (emoteKey === 'water') { SFX.water(); if (id === 'sorter') voice('sorter', 'water', 0.25); }
            else if (emoteKey === 'clean') { SFX.sweep(); if (id === 'staffing') voice('staffing', 'clean', 0.25); }
            else if (emoteKey === 'sweep') { SFX.sweep(); if (id === 'claude') voice('claude', 'sweep', 0.25); }
            else if (emoteKey === 'photo') {
              n.emoteLoop = false;
              setTimeout(() => { if (!briefingActive && n.emote === 'photo') triggerCameraFlash(); }, 1050);
              setTimeout(() => { if (!briefingActive && n.emote === 'photo') { triggerCameraFlash(); voice('finder', 'snap', 0.1); } }, 1850);
            }
            else if (emoteKey === 'review') { n.emoteLoop = false; voice('translator', 'chat', 0.25); }
            else if (emoteKey === 'inspect') { n.emoteLoop = false; voice('agy', 'wow', 1.2); }
            else if (emoteKey === 'analyze') { n.emoteLoop = false; voice('reader', 'work', 0.2); }
            else if (emoteKey === 'cheer') { n.emoteLoop = false; voice('reader', 'aha', 0.35); }
            else if (emoteKey === 'coffee') { n.emoteLoop = false; SFX.coffee(); }
            else if (emoteKey === 'stretch') { n.emoteLoop = false; }
          } else {
            n.mode = 'stand';
            if (id === 'sorter' && workMsg.includes('포장')) voice('sorter', 'check', 0.2);
            else if (id === 'finder' && workMsg.includes('크로마키')) voice('finder', 'studio', 0.2);
            else if (id === 'translator' && workMsg.includes('번역')) voice('translator', 'chat', 0.2);
            else if (voiceKinds(id).includes('rest') && (workMsg.includes('커피') || workMsg.includes('환기'))) voice(id, 'rest', 0.25);
          }
          setTimeout(() => {
            if (briefingActive || (activeTalkNpc && activeTalkNpc.id === id)) return;
            if (id === 'staffing' && staffingDanceActive) return;
            if (id === 'translator' && translatorDanceActive) return;
            if (id === 'yuri' && (yuriDanceActive || yuriYogaActive)) return;
            n.emote = null; n.emoteLoop = false;
            walkNpcSafe(id, CHARS[id].home[0], CHARS[id].home[1], {
              bubble: returnMsg,
              onArrive: () => seatNpc(id)
            });
          }, workMs);
        }
      });
    }

    function doPairChat(idA, idB, ax, ay, bx, by, msgA, msgB) {
      if (briefingActive || !isFree(idA) || !isFree(idB)) return false;
      let ready = 0;
      const onMeet = () => {
        if (briefingActive || ++ready < 2) return;
        const a = npcs[idA], b = npcs[idB];
        a.mode = 'stand'; b.mode = 'stand';
        if (Math.abs(ax - bx) < 2) { a.dir = 'front'; b.dir = 'back'; }
        else { a.dir = 'east'; b.dir = 'west'; }
        a.bubble = msgA; a.bubbleType = 'meet';
        if (voiceKinds(idA).includes('chat')) voice(idA, 'chat', 0.15);
        setTimeout(() => {
          if (briefingActive) return;
          a.bubble = ''; b.bubble = msgB; b.bubbleType = 'ok';
          if (voiceKinds(idB).includes('chat')) voice(idB, 'chat', 0.15);
          setTimeout(() => {
            if (briefingActive) return;
            b.bubble = '';
            walkNpcSafe(idA, CHARS[idA].home[0], CHARS[idA].home[1], { onArrive: () => seatNpc(idA) });
            walkNpcSafe(idB, CHARS[idB].home[0], CHARS[idB].home[1], { onArrive: () => seatNpc(idB) });
          }, 2600);
        }, 2500);
      };
      walkNpcSafe(idA, ax, ay, { onArrive: onMeet });
      walkNpcSafe(idB, bx, by, { onArrive: onMeet });
      return true;
    }

    const LIFE_EVENTS = [
      // 1. 선별팀 팀장: 중앙 복도 좌/우 화분 물주기 (화분 바로 옆 밀착 + 물뿌리개 12프레임 애니메이션!)
      () => {
        const leftPlant = Math.random() < 0.5;
        return doChore('sorter', leftPlant ? 32.8 : 67.4, 37.4, leftPlant ? 'west' : 'east',
          '🪴 물뿌리개 들고 화분 관리 가는 중…', '💧 화분에 물 주는 중… 쑥쑥 자라라!', 3800, '', 'water',
          leftPlant ? [32.4, 37.4] : [67.7, 37.4]);
      },
      // 2. 비서실장: 복도 화분과 비서실장 책상 사이 공간 바닥 빗자루 청소
      () => {
        const leftSide = Math.random() < 0.5;
        return doChore('claude', leftSide ? 37.0 : 63.0, 41.2, 'front',
          '🧹 화분 옆 복도 청소하러 나왔습니다!', '🧹 복도 바닥 빗자루질 중… 깔끔하게!', 3600, '', 'sweep');
      },
      // 3. 인력 공급팀 팀장: 캡틴 책상 먼지 털기 (책상 좌측 앞쪽 y=23.0 밀착 → 먼지털이가 책상 상판 위를 직접 닦음!)
      () => doChore('staffing', 41.0, 22.4, 'east',
        '🪶 캡틴 책상 정돈하러 올라가는 중…', '✨ 캡틴 책상 먼지 닦아드렸습니다!', 3600, '', 'clean',
        [43.8, 22.2]),
      // 4. 운영 감찰관: 캡틴 커피 서빙 & 안부 여쭙기
      () => {
        if (!isFree('inspector')) return false;
        serveCoffee(); return true;
      },
      // 5. 시각 정보 비서: 스튜디오 카메라 촬영 (12프레임 + 하얀 플래시 + '찰칵! 완벽해요!')
      () => doChore('finder', 20.6, 43.2, 'front',
        '📷 카메라 들고 스튜디오 촬영 준비 중…', '📸 찰칵! 완벽한 메뉴판 사진이에요!', 3400, '', 'photo'),
      // 6. 감사실 2인방(운영 감찰관 + 데이터 감사관): 좌측 복도 또는 커피 라운지 교차 토론
      () => {
        const atLounge = Math.random() < 0.5;
        return doPairChat('inspector', 'auditor',
          atLounge ? 22.5 : 31.0, atLounge ? 20.0 : 45.5,
          atLounge ? 27.5 : 36.5, atLounge ? 20.0 : 45.5,
          '🛡️ 방금 검수한 가격표 교차 확인했나요?', '📊 네! 오타 0건, 100% 일치합니다!');
      },
      // 7. 수석 번역관: 좌측 복도에서 5개 언어 번역 검수 & 표현 다듬기 (비서실장 자리 가리지 않게 중앙 제외!)
      () => {
        if (!isFree('translator')) return false;
        return doChore('translator', 35.5, 45.5, 'front',
          '🌐 번역 톤 점검하러 가는 중…', '💬 베트남어·영어 메뉴 표현 자연스럽게 다듬었어요!', 3600, '', 'review');
      },
      // 8. 디지털 메뉴 통제실 2인방(메뉴 검사관 + 자료 해석 비서): 우측 테라스 또는 우측 복도 데이터 수다
      () => {
        const atTerrace = Math.random() < 0.5;
        return doPairChat('reader', 'agy',
          atTerrace ? 75.5 : 60.5, atTerrace ? 19.8 : 45.5,
          atTerrace ? 81.5 : 66.0, atTerrace ? 19.8 : 45.5,
          '📑 방금 해석한 메뉴 JSON 넘겼어요!', '🔍 좋아요, 모바일 화면 바로 대조할게요!');
      },
      // 9. 랜덤 대기 직원: 커피바 휴식 & 스트레칭 (위치 분산)
      () => {
        const pool = ['finder', 'agy', 'translator', 'sorter', 'inspector', 'staffing', 'reader', 'auditor'].filter(isFree);
        if (!pool.length) return false;
        const pick = pool[Math.floor(Math.random() * pool.length)];
        const hr = new Date().getHours();
        const msg = (hr >= 11 && hr <= 13) ? '☕ 점심 식후 아아 한 잔 추출 중…' : '☕ 시원한 커피 한 잔 하며 스트레칭 중…';
        const cx = [10.5, 15.0, 19.5][Math.floor(Math.random() * 3)];
        return doChore(pick, cx, 22.0, pick === 'reader' ? 'front' : 'back', '☕ 커피바 휴식 가는 중…', msg, 3400, '', pick === 'reader' ? 'coffee' : '');
      },
      // 10. 랜덤 대기 직원: 우측 테라스 창밖 구경(환기, 자료 해석 비서는 우아한 기지개 12프레임!)
      () => {
        const pool = ['finder', 'agy', 'translator', 'sorter', 'inspector', 'staffing', 'reader', 'auditor'].filter(isFree);
        if (!pool.length) return false;
        const pick = pool[Math.floor(Math.random() * pool.length)];
        const tx = [76.5, 82.5, 88.5][Math.floor(Math.random() * 3)];
        return doChore(pick, tx, 19.8, pick === 'reader' ? 'front' : 'back', '🌤️ 테라스 바람 좀 쐬러 가는 중…', pick === 'reader' ? '🙆‍♀️ 후~ 기지개 쭉! 상쾌해요!' : '🌤️ 창밖 풍경이 좋네요… 잠시 환기 중!', 3400, '', pick === 'reader' ? 'stretch' : '');
      },
      // 11. 서로 다른 부서 2명 사무실 전역 빈 공간 분산 수다(Banter)
      () => {
        const pool = ['finder', 'translator', 'sorter', 'staffing', 'inspector', 'auditor'].filter(isFree);
        if (pool.length < 2) return false;
        const a = pool[Math.floor(Math.random() * pool.length)];
        const rest = pool.filter(x => x !== a);
        const b = rest[Math.floor(Math.random() * rest.length)];
        const pairs = [
          ['😊 오늘 점심 쌀국수 어때요?', '🍜 좋아요! 일 끝나고 같이 가요!'],
          ['☕ 커피 한 잔 하셨어요?', '😄 방금 마셨어요! 오후도 파이팅!'],
          ['📁 오늘 새 가게 메뉴 깔끔하네요!', '👍 사진이 잘 나와서 작업이 빨라요!'],
        ];
        const spots = [
          [22.5, 20.0, 27.5, 20.0], // 좌측 커피 라운지
          [75.5, 19.8, 81.5, 19.8], // 우측 햇살 테라스
          [34.5, 45.5, 40.0, 45.5], // 좌측 복도
          [60.0, 45.5, 65.5, 45.5], // 우측 복도
          [31.0, 93.5, 37.0, 93.5], // 맨 아래 나무 바닥(왼쪽)
          [62.0, 93.5, 68.0, 93.5], // 맨 아래 나무 바닥(오른쪽)
        ];
        const [m1, m2] = pairs[Math.floor(Math.random() * pairs.length)];
        const [ax, ay, bx, by] = spots[Math.floor(Math.random() * spots.length)];
        return doPairChat(a, b, ax, ay, bx, by, m1, m2);
      },
      // 12. 선별팀 팀장: 방 안 컨베이어 옆 박스 점검
      () => doChore('sorter', 85.4, 80.8, 'east',
        '📦 컨베이어 분류 상태 확인 중…', '✅ 포장 라인·분류함 이상 없음!', 2800),
      // 13. 비서실장 + 자료 해석 비서: 분산 무대 합동 아이돌 댄스 타임!
      () => (isFree('inspector') && isFree('reader')) ? danceParty() : false,
      // 14. 신관 직원 휴게실 소파 휴식 (본관 직원 9명 12컷 sofa_front / sofa_left 활용! 수아는 서관 공방 책상 고정 근무)
      () => {
        const pool = ['claude', 'finder', 'agy', 'translator', 'sorter', 'inspector', 'staffing', 'reader', 'auditor'].filter(id => isFree(id) && !npcs[id].customSeat);
        if (!pool.length) return false;
        const sofaSpots = [
          { id: 'lounge_top_l',  pose: 'sofa_front', x: 161.2, y: 69.5, headTopY: 58.8, clipY: 69.2, h: 158, facing: 'front', stand: [173.5, 69.5], msg: '🛋️ 휴게실 소파에서 잠깐 쉬고 갈게요~' },
          { id: 'lounge_top_r',  pose: 'sofa_front', x: 167.8, y: 69.5, headTopY: 58.8, clipY: 69.2, h: 158, facing: 'front', stand: [173.5, 69.5], msg: '☕ 소파에 앉으니 피로가 싹 풀리네요!' },
          { id: 'lounge_r_sofa', pose: 'sofa_left',  x: 192.7, y: 76.0, headTopY: 64.6, clipY: 100.0, h: 168, facing: 'west',  stand: [189.2, 81.5], msg: '🛋️ 창가 소파 자리 너무 편해요~' },
          { id: 'vip_sofa_l',    pose: 'sofa_front', x: 173.0, y: 24.0, headTopY: 13.8, clipY: 23.8, h: 162, facing: 'front', stand: [173.0, 32.5], msg: '📋 VIP 접견실 소파에서 자료 정리 중…' },
        ];
        const freeSpots = sofaSpots.filter(sp => !Object.values(npcs).some(o => o.customSeat && Math.hypot(o.customSeat.x - sp.x, o.customSeat.y - sp.y) < 2.2));
        if (!freeSpots.length) return false;
        const pick = pool[Math.floor(Math.random() * pool.length)];
        const sp = freeSpots[Math.floor(Math.random() * freeSpots.length)];
        return walkNpcSafe(pick, sp.stand[0], sp.stand[1], {
          bubble: '🚶 신관 라운지 휴식 가는 중…',
          onArrive: () => {
            if (briefingActive) return;
            const n = npcs[pick];
            n.x = sp.x; n.y = sp.y; n.dir = sp.facing; n.mode = 'idle';
            n.customSeat = sp; n.bubble = sp.msg; n.bubbleType = 'ok';
            setTimeout(() => {
              if (briefingActive || (activeTalkNpc && activeTalkNpc.id === pick)) return;
              if (n.customSeat === sp) {
                n.x = sp.stand[0]; n.y = sp.stand[1];
                n.customSeat = null; n.mode = 'stand';
              }
              walkNpcSafe(pick, CHARS[pick].home[0], CHARS[pick].home[1], {
                bubble: '↩ 충전 완료! 자리로 복귀해요',
                onArrive: () => seatNpc(pick)
              });
            }, 9500 + Math.random() * 4500);
          }
        });
      },
      // 15. 신관 휴게실 음료 냉장고(drink) & 스낵바 커피·크루아상(snack) 체험! (수아는 서관 공방 책상 고정 근무)
      () => {
        const pool = ['claude', 'finder', 'agy', 'translator', 'sorter', 'inspector', 'staffing', 'reader', 'auditor'].filter(id => isFree(id) && !npcs[id].customSeat);
        if (!pool.length) return false;
        const pick = pool[Math.floor(Math.random() * pool.length)];
        const isDrink = Math.random() < 0.5;
        return doChore(
          pick,
          isDrink ? 186.0 : 176.5, 68.4, 'front',
          isDrink ? '🥤 휴게실 냉장고 음료 마시러 가는 중…' : '🥐 스낵바 커피랑 크루아상 챙기러 가는 중…',
          isDrink ? '🥤 와~ 시원한 캔 음료 한 잔 최고예요!' : '☕ 갓 구운 크루아상이랑 커피 꿀맛이에요!',
          4800, '↩ 간식 충전 끝! 복귀해요', isDrink ? 'drink' : 'snack'
        );
      },
      // 14. 메뉴 검사관: 복도에서 스마트폰 메뉴판 정밀 점검 & 엄지척! (12프레임)
      () => doChore('agy', 63.0, 45.5, 'front',
        '📱 모바일 메뉴판 점검하러 가는 중…', '👍 우와, 모바일 메뉴판 진짜 깔끔하네요!', 3600, '', 'inspect'),
      // 15. 자료 해석 비서: 복도에서 메뉴 데이터 정밀 해석(analyze) 또는 아하! 기쁨(cheer) (12프레임)
      () => {
        const isCheer = Math.random() < 0.5;
        return doChore('reader', isCheer ? 60.0 : 37.5, 45.5, 'front',
          isCheer ? '💡 데이터 정리 완료! 잠깐 기분 전환 중…' : '📑 메뉴 가격표 데이터 해석 점검 중…',
          isCheer ? '✨ 아하! 딱 맞아떨어졌어요! 👍' : '👓 메뉴랑 가격표 빠짐없이 해석 완료!',
          3600, '', isCheer ? 'cheer' : 'analyze');
      },
    ];

    let lastDanceStage = -1;
    let soloDanceTimer = null, lastSoloStage = -1;
    const soloBtn = root.querySelector('[data-inspector-dance]');
    function stopInspectorSolo(returnHome = true) {
      if (soloDanceTimer) { clearTimeout(soloDanceTimer); soloDanceTimer = null; }
      soloBtn?.classList.remove('on');
      const cl = npcs.claude;
      if (!cl) return;
      if (cl.mode === 'emote' && cl.emote === 'dance') {
        stopDanceMusic();
        cl.emote = null; cl.emoteLoop = false; cl.bubble = '';
        if (returnHome && !briefingActive && !(activeTalkNpc && activeTalkNpc.id === 'claude')) {
          walkNpcSafe('claude', CHARS.claude.home[0], CHARS.claude.home[1], {
            onArrive: () => seatNpc('claude')
          });
        }
      }
    }
    function inspectorSoloDance() {
      if (briefingActive) return false;
      const cl = npcs.claude;
      if (!cl) return false;
      // 이미 솔로 댄스 중이면 한 번 더 눌러서 깔끔하게 종료·복귀
      if (soloDanceTimer || (cl.mode === 'emote' && cl.emote === 'dance')) {
        stopInspectorSolo(true);
        log('👍 비서실장 솔로 댄스 종료 — 자리로 복귀합니다.');
        return true;
      }
      // 2026-12-02 캡틴 요청: 솔로 댄스는 캡틴 바로 앞으로 와서 춘다
      const st = { name: '캡틴 앞', pos: getSpotNearCaptain() };
      soloBtn?.classList.add('on');
      cl.emote = null; cl.emoteLoop = false;
      log(`👍 비서실장 — ${st.name} 솔로 아이돌 댄스 무대!`);
      walkNpcSafe('claude', st.pos[0], st.pos[1], {
        speedMult: 1.8,
        bubble: `👍 캡틴 앞으로 이동 중…`,
        onArrive: () => {
          if (briefingActive) { soloBtn?.classList.remove('on'); return; }
          cl.dir = 'front';
          cl.mode = 'emote'; cl.emote = 'dance'; cl.emoteLoop = true;
          cl.emoteStart = performance.now() / 1000;
          cl.bubble = '👍✨ 비서실장 솔로 댄스 타임!';
          cl.bubbleType = 'meet';
          playDanceMusic('inspector');
          spawnBurst(st.pos[0], st.pos[1] - 1.8, '👍 비서실장 솔로 댄스! +25 EXP', 25);
          soloDanceTimer = setTimeout(() => {
            soloDanceTimer = null;
            soloBtn?.classList.remove('on');
            stopDanceMusic();
            if (briefingActive || (activeTalkNpc && activeTalkNpc.id === 'claude')) return;
            cl.emote = null; cl.emoteLoop = false; cl.bubble = '';
            walkNpcSafe('claude', CHARS.claude.home[0], CHARS.claude.home[1], {
              bubble: '😎 솔로 무대 끝! 자리로 복귀합니다.',
              onArrive: () => seatNpc('claude')
            });
          }, 17350);
        }
      });
      return true;
    }

    let yuriDanceTimer = null;
    let yuriNextDance = 'dance';
    const yuriDanceBtn = root.querySelector('[data-yuri-dance]');
    function stopYuriDance() {
      if (yuriDanceTimer) { clearTimeout(yuriDanceTimer); yuriDanceTimer = null; }
      yuriDanceActive = false;
      yuriDanceBtn?.classList.remove('on');
      const yr = npcs.yuri;
      if (!yr) return;
      if (yr.mode === 'emote' && (yr.emote === 'dance' || yr.emote === 'dance2')) {
        stopDanceMusic();
        yr.emote = null; yr.emoteLoop = false; yr.mode = 'stand'; yr.dir = 'front'; yr.bubble = '';
      }
    }
    function yuriSoloDance() {
      if (briefingActive) return false;
      const yr = npcs.yuri;
      if (!yr) return false;
      if (yuriDanceActive || yuriDanceTimer || (yr.mode === 'emote' && (yr.emote === 'dance' || yr.emote === 'dance2'))) {
        stopYuriDance();
        log('💃 수행비서 유리 댄스 종료 — 다시 캡틴을 수행합니다.');
        return true;
      }
      if (yuriYogaActive) toggleYuriYoga(false);
      stopInspectorSolo(true);
      stopStaffingDance();
      stopTranslatorDance();
      if (yr.customSeat) {
        const st = yr.customSeat.stand;
        yr.customSeat = null; yr.mode = 'stand';
        if (st) { yr.x = st[0]; yr.y = st[1]; }
      }
      const pos = getSpotNearCaptain();
      const danceKey = yuriNextDance; // 누를 때마다 댄스 ↔ 댄스2 번갈아
      yuriNextDance = danceKey === 'dance' ? 'dance2' : 'dance';
      yuriDanceActive = true;
      yuriDanceBtn?.classList.add('on');
      yr.emote = null; yr.emoteLoop = false;
      log('💃 수행비서 유리 — 캡틴 앞 전용 댄스 무대! (10.03초 박자 동기화)');
      const startDanceNow = () => {
        if (!yuriDanceActive || briefingActive) { yuriDanceActive = false; yuriDanceBtn?.classList.remove('on'); return; }
        yr.dir = 'front';
        yr.mode = 'emote'; yr.emote = danceKey; yr.emoteLoop = false;
        yr.emoteStart = performance.now() / 1000;
        yr.bubble = '💃✨ 캡틴을 위한 유리 전용 댄스 타임!';
        yr.bubbleType = 'meet';
        playDanceMusic(danceKey === 'dance2' ? 'yuri2' : 'yuri');
        spawnBurst(yr.x, yr.y - 1.8, '💃 유리 댄스! +25 EXP', 25);
        yuriDanceTimer = setTimeout(() => {
          yuriDanceTimer = null;
          yuriDanceActive = false;
          yuriDanceBtn?.classList.remove('on');
          stopDanceMusic();
          if (briefingActive || (activeTalkNpc && activeTalkNpc.id === 'yuri')) return;
          yr.emote = null; yr.emoteLoop = false; yr.mode = 'stand'; yr.dir = 'front';
          yr.bubble = '✨ 댄스 끝! 캡틴, 어땠어요?';
          yr.bubbleType = 'ok';
          setTimeout(() => { if (yr.bubble?.includes('댄스 끝')) yr.bubble = ''; }, 3200);
        }, 10030);
      };
      if (Math.hypot(yr.x - pos[0], yr.y - pos[1]) < 2.2) {
        startDanceNow();
      } else {
        walkNpcSafe('yuri', pos[0], pos[1], {
          force: true,
          speedMult: 2.2,
          bubble: '💃 캡틴 앞으로 댄스하러 갈게요~',
          onArrive: startDanceNow
        });
      }
      return true;
    }

    let staffingDanceActive = false;
    // ✋ 캡틴·유리 하이파이브 버튼(2026-12-04): 유리가 캡틴 옆으로 와서 4초 동작 → 각자 자리로 (캡틴이 움직이면 바로 멈춤)
    let hfTimer = null, hfClapTimer = null;
    const hfBtn = root.querySelector('[data-hifive]');
    function stopHighFive() {
      if (hfTimer) { clearTimeout(hfTimer); hfTimer = null; }
      if (hfClapTimer) { clearTimeout(hfClapTimer); hfClapTimer = null; }
      const was = !!hfState;
      hfState = null;
      hfBtn?.classList.remove('on');
      if (was) {
        for (const id of ['captain', hfPartnerId]) {
          const n = npcs[id]; if (!n) continue;
          n.mode = 'stand'; n.dir = 'front'; n.emote = null; n.emoteLoop = false;
        }
        // 비서실장은 끝나면 자기 자리로 돌아가 앉음(유리는 캡틴 곁에 그대로)
        if (hfPartnerId === 'claude' && !briefingActive && !(activeTalkNpc && activeTalkNpc.id === 'claude')) {
          walkNpcSafe('claude', CHARS.claude.home[0], CHARS.claude.home[1], { onArrive: () => seatNpc('claude') });
        }
      }
    }
    function startHighFive() {
      if (briefingActive) { log('✋ 보고 중에는 하이파이브를 할 수 없어요.'); return false; }
      if (hfState || hfTimer) { stopHighFive(); return true; }
      const pid = hfNextPartner; // 누를 때마다 유리 ↔ 비서실장 번갈아
      const hset = HF_SETS[pid];
      const pname = pid === 'claude' ? '비서실장' : '유리';
      const cap = npcs.captain, yr = npcs[pid];
      if (!cap || !yr || !imgs.walk.captain?.[hset.key]?.[0]?.naturalWidth) { log('✋ 하이파이브 그림을 아직 불러오는 중이에요. 잠시 뒤 다시 눌러 주세요.'); if (cap) { cap.bubble = '✋ 그림 불러오는 중… 화면을 Ctrl+F5로 새로고침해 주세요'; cap.bubbleType = ''; } return false; }
      HF = hset; hfPartnerId = pid;
      if (yuriYogaActive) toggleYuriYoga(false);
      stopInspectorSolo(pid !== 'claude');
      stopStaffingDance();
      stopTranslatorDance();
      stopYuriDance();
      // 캡틴이 앉아 있으면 일어서고, 상대도 자리에서 일어남
      if (cap.customSeat) { const st = cap.customSeat.stand; cap.customSeat = null; if (st) { cap.x = st[0]; cap.y = st[1]; } }
      if (cap.mode === 'idle') { const sp = CHARS.captain.standPos; if (sp) { cap.x = sp[0]; cap.y = sp[1]; } }
      cap.mode = 'stand'; cap.path = [];
      if (yr.customSeat) { const st = yr.customSeat.stand; yr.customSeat = null; yr.mode = 'stand'; if (st) { yr.x = st[0]; yr.y = st[1]; } }
      const gap = hfGapPct();
      // 상대가 설 자리: 캡틴 오른쪽 → 안 되면 왼쪽(그림을 좌우로 뒤집어 사용)
      let sign = 0;
      const sgOrder = [1, -1];
      // 비서실장 차례엔 유리가 캡틴 옆에 서 있을 수 있으므로, 유리에게서 먼 쪽을 먼저 고른다(겹침 방지, 2026-12-05)
      const yuriN = pid === 'claude' ? npcs.yuri : null;
      if (yuriN) sgOrder.sort((a, b) => Math.abs(yuriN.x - (cap.x + b * gap)) - Math.abs(yuriN.x - (cap.x + a * gap)));
      for (const sg of sgOrder) {
        const tx = cap.x + sg * gap;
        if (tx > -97 && tx < 197 && canWalk(tx, cap.y) && canWalk(cap.x + sg * gap / 2, cap.y)) { sign = sg; break; }
      }
      if (!sign) { log('✋ 여기는 좁아서 하이파이브를 할 수 없어요. 넓은 곳으로 이동해 다시 눌러 주세요.'); cap.bubble = '✋ 여기는 좁아요. 넓은 곳에서 다시!'; cap.bubbleType = ''; return false; }
      hfNextPartner = pid === 'yuri' ? 'claude' : 'yuri';
      // 유리가 두 사람 자리(캡틴~상대 사이와 양옆)에 있으면 바깥쪽으로 비켜 줌
      if (yuriN && !yuriN.hidden && !(yuriN.mode === 'emote') && !yuriN.customSeat) {
        const lo = Math.min(cap.x, cap.x + sign * gap) - gap * 0.7, hi = Math.max(cap.x, cap.x + sign * gap) + gap * 0.7;
        if (yuriN.x > lo && yuriN.x < hi && Math.abs(yuriN.y - cap.y) < 9) {
          const cands = [[cap.x - sign * gap * 1.7, cap.y], [cap.x - sign * gap * 1.7, cap.y + 6], [cap.x + sign * gap * 2.7, cap.y], [cap.x - sign * gap * 1.2, cap.y + 8]];
          const sp = cands.find(c => c[0] > -97 && c[0] < 197 && canWalk(c[0], c[1]));
          if (sp) walkNpcSafe('yuri', sp[0], sp[1], { force: true, speedMult: 2.2, bubble: '😊 비서실장님 차례네요~ 비켜 있을게요' });
        }
      }
      hfBtn?.classList.add('on');
      hfTimer = setTimeout(() => { hfTimer = null; }, 60000); // 상대가 걸어오는 동안 중복 클릭 방지용 표식(시작되면 아래에서 교체)
      cap.dir = sign > 0 ? 'east' : 'west';
      const begin = () => {
        if (!hfTimer || briefingActive) { stopHighFive(); return; }
        clearTimeout(hfTimer);
        yr.x = cap.x + sign * gap; yr.y = cap.y; yr.path = [];
        yr.mode = 'stand';
        hfState = { start: performance.now() / 1000, x: cap.x, y: cap.y, sign };
        cap.bubble = '✋ 하이파이브!'; cap.bubbleType = 'ok';
        yr.bubble = '✋ 캡틴, 짝!'; yr.bubbleType = 'ok';
        hfClapTimer = setTimeout(() => { hfClapTimer = null; SFX.highfive(); spawnBurst(cap.x + sign * gap / 2, cap.y - 7, '✋ 짝! +15 EXP', 15); }, HF.clapAt * 1000);
        hfTimer = setTimeout(() => {
          hfTimer = null;
          stopHighFive();
          cap.bubble = ''; yr.bubble = pid === 'claude' ? '😊 좋습니다, 캡틴!' : '😊 좋아요, 캡틴!'; yr.bubbleType = 'ok';
          setTimeout(() => { if (yr.bubble?.includes('캡틴!') && yr.bubble.startsWith('😊')) yr.bubble = ''; }, 2600);
        }, 4000);
      };
      if (Math.hypot(yr.x - (cap.x + sign * gap), yr.y - cap.y) < 1.2) begin();
      else walkNpcSafe(pid, cap.x + sign * gap, cap.y, { force: true, speedMult: 2.2, bubble: pid === 'claude' ? '✋ 캡틴, 하이파이브 하러 갑니다!' : '✋ 캡틴, 하이파이브요~', onArrive: begin });
      return true;
    }

    let staffingDanceTimer = null;
    let staffingReturnTimer = null;
    const staffingDanceBtn = root.querySelector('[data-staffing-dance]');
    function returnStaffingToDesk() {
      const st = npcs.staffing;
      const cfg = CHARS.staffing;
      if (!st || !cfg || briefingActive || staffingDanceActive || (activeTalkNpc && activeTalkNpc.id === 'staffing')) return;
      const sp = cfg.standPos || cfg.home;
      walkNpcSafe('staffing', sp[0], sp[1], {
        force: true,
        speedMult: 1.5,
        bubble: '↩ 인력 공급팀 자리로 복귀합니다!',
        onArrive: () => {
          if (briefingActive || staffingDanceActive || (activeTalkNpc && activeTalkNpc.id === 'staffing')) return;
          st.x = cfg.home[0];
          st.y = cfg.home[1];
          st.mode = 'idle';
          st.dir = 'front';
          st.bubble = '';
        }
      });
    }
    function stopStaffingDance() {
      if (staffingDanceTimer) { clearTimeout(staffingDanceTimer); staffingDanceTimer = null; }
      if (staffingReturnTimer) { clearTimeout(staffingReturnTimer); staffingReturnTimer = null; }
      staffingDanceActive = false;
      staffingDanceBtn?.classList.remove('on');
      const st = npcs.staffing;
      if (!st) return;
      if (st.mode === 'emote' && st.emote === 'dance') {
        stopDanceMusic();
        st.emote = null; st.emoteLoop = false; st.mode = 'stand'; st.dir = 'front'; st.bubble = '';
      }
    }
    function staffingSoloDance() {
      if (briefingActive) return false;
      const st = npcs.staffing;
      if (!st) return false;
      if (staffingDanceActive || staffingDanceTimer || (st.mode === 'emote' && st.emote === 'dance')) {
        stopStaffingDance();
        stopTranslatorDance();
        log('💃 인력 공급팀 팀장 댄스 종료 — 자리로 복귀합니다.');
        staffingReturnTimer = setTimeout(() => { staffingReturnTimer = null; returnStaffingToDesk(); }, 600);
        return true;
      }
      if (staffingReturnTimer) { clearTimeout(staffingReturnTimer); staffingReturnTimer = null; }
      stopYuriDance();
      stopInspectorSolo(true);
      if (st.customSeat) {
        const sp = st.customSeat.stand;
        st.customSeat = null; st.mode = 'stand';
        if (sp) { st.x = sp[0]; st.y = sp[1]; }
      } else if (st.mode === 'seat' || st.mode === 'idle') {
        const sp = CHARS.staffing?.standPos;
        st.mode = 'stand';
        if (sp) { st.x = sp[0]; st.y = sp[1]; }
      }
      const pos = getSpotNearCaptain();
      staffingDanceActive = true;
      staffingDanceBtn?.classList.add('on');
      st.path = []; st.onArrive = null;
      st.emote = null; st.emoteLoop = false;
      log('💃 인력 공급팀 팀장 — 캡틴 앞 전용 댄스 무대! (10.03초 전용 BGM 동기화)');
      const startDanceNow = () => {
        if (!staffingDanceActive || briefingActive) { staffingDanceActive = false; staffingDanceBtn?.classList.remove('on'); return; }
        st.path = []; st.onArrive = null;
        st.dir = 'front';
        st.mode = 'emote'; st.emote = 'dance'; st.emoteLoop = false;
        st.emoteStart = performance.now() / 1000;
        st.bubble = '💃✨ 캡틴, 인력팀 파이팅 댄스 봐주세요!';
        st.bubbleType = 'meet';
        Promise.resolve(playDanceMusic('staffing')).catch(() => {});
        spawnBurst(st.x, st.y - 1.8, '💃 인력팀장 댄스! +25 EXP', 25);
        if (staffingDanceTimer) clearTimeout(staffingDanceTimer);
        staffingDanceTimer = setTimeout(() => {
          staffingDanceTimer = null;
          staffingDanceActive = false;
          staffingDanceBtn?.classList.remove('on');
          stopDanceMusic();
          if (briefingActive || (activeTalkNpc && activeTalkNpc.id === 'staffing')) return;
          st.emote = null; st.emoteLoop = false; st.mode = 'stand'; st.dir = 'front';
          st.bubble = '✨ 댄스 끝! 오늘도 인력 배치 파이팅!';
          st.bubbleType = 'ok';
          staffingReturnTimer = setTimeout(() => {
            staffingReturnTimer = null;
            returnStaffingToDesk();
          }, 2200);
        }, 10030);
      };
      if (Math.hypot(st.x - pos[0], st.y - pos[1]) < 2.2) {
        startDanceNow();
      } else {
        const started = walkNpcSafe('staffing', pos[0], pos[1], {
          force: true,
          speedMult: 2.2,
          bubble: '💃 캡틴 앞으로 댄스하러 갈게요!',
          onArrive: startDanceNow
        });
        if (!started && staffingDanceActive && st.mode !== 'emote') {
          startDanceNow();
        }
      }
      return true;
    }

    // 수석 번역관 프로필 댄스(2026-12-05 캡틴 요청): 대화창 '💃 번역관 댄스' 버튼 → 캡틴 앞에서 10.1초 클럽 댄스 → 자리로 복귀
    let translatorDanceActive = false, translatorDanceTimer = null, translatorReturnTimer = null;
    function returnTranslatorToDesk() {
      const tr = npcs.translator, cfg = CHARS.translator;
      if (!tr || !cfg || briefingActive || translatorDanceActive || (activeTalkNpc && activeTalkNpc.id === 'translator')) return;
      const sp = cfg.standPos || cfg.home;
      walkNpcSafe('translator', sp[0], sp[1], {
        force: true, speedMult: 1.5, bubble: '↩ 번역 자리로 복귀합니다!',
        onArrive: () => {
          if (briefingActive || translatorDanceActive || (activeTalkNpc && activeTalkNpc.id === 'translator')) return;
          tr.x = cfg.home[0]; tr.y = cfg.home[1]; tr.mode = 'idle'; tr.dir = 'front'; tr.bubble = '';
        }
      });
    }
    function stopTranslatorDance() {
      if (translatorDanceTimer) { clearTimeout(translatorDanceTimer); translatorDanceTimer = null; }
      if (translatorReturnTimer) { clearTimeout(translatorReturnTimer); translatorReturnTimer = null; }
      translatorDanceActive = false;
      const tr = npcs.translator;
      if (tr && tr.mode === 'emote' && tr.emote === 'dance') {
        stopDanceMusic();
        tr.emote = null; tr.emoteLoop = false; tr.mode = 'stand'; tr.dir = 'front'; tr.bubble = '';
      }
    }
    function translatorSoloDance() {
      if (briefingActive) return false;
      const tr = npcs.translator;
      if (!tr) return false;
      if (!imgs.walk.translator?.dance?.[0]?.naturalWidth) { log('💃 번역관 댄스 그림을 아직 불러오는 중이에요. 잠시 뒤 다시 눌러 주세요.'); return false; }
      if (translatorDanceActive || translatorDanceTimer || (tr.mode === 'emote' && tr.emote === 'dance')) {
        stopTranslatorDance();
        log('💃 수석 번역관 댄스 종료 — 자리로 복귀합니다.');
        translatorReturnTimer = setTimeout(() => { translatorReturnTimer = null; returnTranslatorToDesk(); }, 600);
        return true;
      }
      if (translatorReturnTimer) { clearTimeout(translatorReturnTimer); translatorReturnTimer = null; }
      stopYuriDance();
      stopStaffingDance();
      stopInspectorSolo(true);
      if (tr.customSeat) {
        const sp = tr.customSeat.stand;
        tr.customSeat = null; tr.mode = 'stand';
        if (sp) { tr.x = sp[0]; tr.y = sp[1]; }
      } else if (tr.mode === 'seat' || tr.mode === 'idle') {
        const sp = CHARS.translator?.standPos;
        tr.mode = 'stand';
        if (sp) { tr.x = sp[0]; tr.y = sp[1]; }
      }
      const pos = getSpotNearCaptain();
      translatorDanceActive = true;
      tr.path = []; tr.onArrive = null;
      tr.emote = null; tr.emoteLoop = false;
      log('💃 수석 번역관 — 캡틴 앞 클럽 댄스 무대! (10.1초 전용 음악 동기화)');
      const startDanceNow = () => {
        if (!translatorDanceActive || briefingActive) { translatorDanceActive = false; return; }
        tr.path = []; tr.onArrive = null;
        tr.dir = 'front';
        tr.mode = 'emote'; tr.emote = 'dance'; tr.emoteLoop = false;
        tr.emoteStart = performance.now() / 1000;
        tr.bubble = '💃✨ 캡틴, 번역관의 클럽 댄스예요!';
        tr.bubbleType = 'meet';
        Promise.resolve(playDanceMusic('translator')).catch(() => {});
        spawnBurst(tr.x, tr.y - 1.8, '💃 번역관 댄스! +25 EXP', 25);
        if (translatorDanceTimer) clearTimeout(translatorDanceTimer);
        translatorDanceTimer = setTimeout(() => {
          translatorDanceTimer = null;
          translatorDanceActive = false;
          stopDanceMusic();
          if (briefingActive || (activeTalkNpc && activeTalkNpc.id === 'translator')) return;
          tr.emote = null; tr.emoteLoop = false; tr.mode = 'stand'; tr.dir = 'front';
          tr.bubble = '✨ 댄스 끝! 다시 번역 들어갈게요!';
          tr.bubbleType = 'ok';
          translatorReturnTimer = setTimeout(() => { translatorReturnTimer = null; returnTranslatorToDesk(); }, 2200);
        }, 10100);
      };
      if (Math.hypot(tr.x - pos[0], tr.y - pos[1]) < 2.2) {
        startDanceNow();
      } else {
        const started = walkNpcSafe('translator', pos[0], pos[1], {
          force: true, speedMult: 2.2, bubble: '💃 캡틴 앞으로 댄스하러 갈게요!', onArrive: startDanceNow
        });
        if (!started && translatorDanceActive && tr.mode !== 'emote') startDanceNow();
      }
      return true;
    }

    function danceParty() {
      if (briefingActive) return false;
      stopInspectorSolo(true);
      stopYuriDance();
      stopStaffingDance();
      stopTranslatorDance();
      // 2026-12-02 캡틴 요청: 댄스도 캡틴 앞으로 와서 춘다(캡틴 앞 중심에서 좌우로 나란히)
      const [cx0, cy0] = getSpotNearCaptain();
      const side = (dx) => (canWalk(cx0 + dx, cy0) ? [cx0 + dx, cy0] : [cx0, cy0]);
      const st = { name: '캡틴 앞', a: side(-3.0), b: side(3.0), bx: cx0, by: cy0 - 1.8 };
      const dancers = [
        { id: 'inspector', tx: st.a[0], ty: st.a[1], go: `💃 캡틴 앞으로 이동 중…`, msg: '💃✨ 신나는 아이돌 댄스 타임!' },
        { id: 'reader', tx: st.b[0], ty: st.b[1], go: '🎶 같이 춤추러 가요!', msg: '🎶 같이 춤춰요 캡틴! ✨' },
      ];
      // 2명 모두 도착 → 먼저 인트로 멘트("자, 음악 주세요!" 등) 끝까지 말함 → 멘트 끝나자마자 음악 + 2인 칼군무 동시 시작 + 7.2초 뒤 동시 종료!
      const validDancers = dancers.filter(d => npcs[d.id]);
      let arrivedCount = 0;
      log(`💃 운영 감찰관 · 자료 해석 비서 — ${st.name} 합동 아이돌 댄스 타임!`);
      const startDuoSync = () => {
        if (briefingActive) return;
        const theme = (danceThemeIdx++ % 2 === 0) ? 'inspector' : 'reader';
        let launched = false;
        const launchMusicAndDance = () => {
          if (launched || briefingActive) return;
          launched = true;
          const syncStart = performance.now() / 1000;
          playDanceMusic(theme === 'inspector' ? 'claude' : 'reader');
          spawnBurst(st.bx, st.by, theme === 'inspector' ? '💃 운영 감찰관 댄스! +20 EXP' : '🎶 자료해석 댄스! +20 EXP', 20);
          for (const d of validDancers) {
            const dn = npcs[d.id];
            dn.dir = 'front';
            dn.mode = 'emote'; dn.emote = 'dance'; dn.emoteLoop = true;
            dn.emoteStart = syncStart;
            dn.bubble = d.msg; dn.bubbleType = 'meet';
          }
          setTimeout(() => {
            stopDanceMusic();
            for (const d of validDancers) {
              const dn = npcs[d.id];
              if (briefingActive || (activeTalkNpc && activeTalkNpc.id === d.id)) continue;
              dn.emote = null; dn.emoteLoop = false; dn.bubble = '';
              walkNpcSafe(d.id, CHARS[d.id].home[0], CHARS[d.id].home[1], {
                onArrive: () => seatNpc(d.id)
              });
            }
          }, 7200);
        };
        // 1) 두 사람이 무대에 정렬해 서서 인트로 멘트 먼저 말함!
        for (const d of validDancers) {
          const dn = npcs[d.id];
          dn.dir = 'front'; dn.mode = 'stand';
          dn.bubble = (d.id === theme)
            ? (theme === 'inspector' ? '🎤 캡틴! 분위기 좀 띄워볼까요? 자, 음악 주세요!' : '🎤 자~ 신나게 같이 춤춰요, 캡틴!')
            : '🎶 준비 완료! 큐 사인 대기 중…';
          dn.bubbleType = 'meet';
        }
        // 2) 멘트 음성이 끝나는 순간(onEnd) 즉시 음악과 춤 동시 시작! (안전 폴백 6.5초)
        voice(theme === 'reader' ? 'reader' : 'inspector', 'dance', 0, { interrupt: true, onEnd: launchMusicAndDance });
        setTimeout(launchMusicAndDance, 6500);
      };
      for (const d of validDancers) {
        const n = npcs[d.id];
        n.emote = null; n.emoteLoop = false;
        walkNpcSafe(d.id, d.tx, d.ty, {
          speedMult: 1.8,
          bubble: d.go,
          onArrive: () => {
            if (briefingActive) return;
            n.dir = 'front';
            n.mode = 'stand';
            if (++arrivedCount < validDancers.length) {
              n.bubble = '🎶 준비 완료! 기다리는 중…';
              n.bubbleType = '';
            } else {
              startDuoSync();
            }
          }
        });
      }
      return true;
    }

    let lastLifeIdx = -1;
    function scheduleIdleLife() {
      const waitMs = 6500 + Math.floor(Math.random() * 4500);
      setTimeout(() => {
        scheduleIdleLife();
        if (document.hidden || briefingActive || !modalBack.hidden) return;
        // 동시에 너무 많이 돌아다니지 않도록 현재 걷고 있는 직원이 3명 이하일 때만 새 생활 이벤트 시작!
        const walkingCount = Object.values(npcs).filter(n => n.id !== 'captain' && n.mode !== 'idle').length;
        if (walkingCount >= 3) return;
        for (let tries = 0; tries < 5; tries++) {
          const idx = Math.floor(Math.random() * LIFE_EVENTS.length);
          if (idx === lastLifeIdx) continue;
          if (LIFE_EVENTS[idx]()) { lastLifeIdx = idx; break; }
        }
      }, waitMs);
    }
    scheduleIdleLife();

    // ---------------------------------------------------------------- 서관 큰 화면 관찰 (2026-12-01 캡틴 요청, 개별 행동)
    // 쉬는 직원이 평소 걸음으로 '따로따로' 서관에 와서 영업 지도 또는 실시간 관제판을 8~12초 올려다보다가 자리로 돌아간다.
    // 생활 이벤트(LIFE_EVENTS)에 들어 있어 수시로, 한 번에 한두 명씩만 일어난다. 유리·캡틴·VIP는 제외.
    const WW_MAP_SPOTS   = [[-80, 43.5], [-74, 43.5], [-68, 43.5], [-62, 43.5], [-56, 43.5], [-52, 34.0]]; // 지도 작전 테이블 앞
    const WW_BOARD_SPOTS = [[-38, 51.5], [-32, 51.5], [-26, 51.5], [-20, 51.5], [-14, 51.5], [-8, 56.0]];  // 관제판 콘솔 앞
    const WW_LINES = {
      map:   ['👀 베트남 지도에 가게가 정말 많아졌네요', '🗺️ 하노이·호치민 쪽이 제일 빽빽해요', '✨ 이 선이 한국과 이어진 길이죠?', '📍 새 가게 핀이 또 늘었어요'],
      board: ['📊 오늘 방문자 숫자 올라가는 것 좀 봐요', '📈 인기 가게 순위가 또 바뀌었네요', '👀 클로드 사용량도 한눈에 보이네요', '✅ 208곳이 한 화면에 다 있어요'],
    };
    function westWatchOne(kind) {
      if (briefingActive || confMeetingActive || performance.now() < briefingEndingUntil) return false;
      const ids = Object.keys(CHARS).filter(id => id !== 'captain' && id !== 'yuri' && !CHARS[id].guest && isFree(id));
      if (!ids.length) return false;
      const id = ids[Math.floor(Math.random() * ids.length)];
      const spots = (kind === 'map' ? WW_MAP_SPOTS : WW_BOARD_SPOTS).filter(s => !spotBlocked(id, s[0], s[1]));
      if (!spots.length) return false;
      const spot = spots[Math.floor(Math.random() * spots.length)];
      const lines = WW_LINES[kind];
      const n = npcs[id];
      const goHome = () => {
        if (briefingActive) return;
        if (activeTalkNpc && activeTalkNpc.id === id) { setTimeout(goHome, 2500); return; } // 캡틴과 대화 중이면 끝나길 기다림
        n.bubble = '👌 잘 봤어요, 자리로 갈게요'; n.bubbleType = 'ok';
        setTimeout(() => {
          if (briefingActive) return;
          walkNpcSafe(id, CHARS[id].home[0], CHARS[id].home[1], { force: true, bubble: '↩ 자리로 복귀 중…', onArrive: () => seatNpc(id) });
        }, 1200);
      };
      return walkNpcSafe(id, spot[0], spot[1], {
        bubble: kind === 'map' ? '🗺️ 서관 영업 지도 보러 가요' : '📊 서관 관제판 보러 가요',
        onArrive: () => {
          if (briefingActive || Math.hypot(n.x - spot[0], n.y - spot[1]) > 9) return; // 길을 못 찾았으면 그 자리에서 끝(보고·회의가 이어받음)
          n.mode = 'stand'; n.dir = 'back'; n.bubble = ''; n.emote = null; n.emoteLoop = false;
          const text = lines[Math.floor(Math.random() * lines.length)];
          setTimeout(() => {
            if (briefingActive || n.mode !== 'stand') return;
            n.bubble = text; n.bubbleType = '';
            setTimeout(() => { if (n.bubble === text) n.bubble = ''; }, 3200);
          }, 1200 + Math.random() * 1500);
          setTimeout(goHome, 8000 + Math.random() * 4000);
        },
      });
    }
    LIFE_EVENTS.push(() => westWatchOne('map'), () => westWatchOne('board'), () => westWatchOne('map'), () => westWatchOne('board'));

    // ---------------------------------------------------------------- 수아(뮤즈AI) 신관 전용 순환 대기 루프:
    // 제자리 서서 스트레칭 ↔ 정면·창가 옆 소파 오래 앉아 대기 ↔ 수시로 스낵바·냉장고 음료!
    let suaStepIdx = 0;
    let suaLoopTimer = null;
    const SUA_SOFAS = [
      { id: 'lounge_top_r',  pose: 'sofa_front', x: 167.8, y: 69.5, headTopY: 58.8, clipY: 69.2, h: 158, facing: 'front', stand: [173.5, 69.5], msg: '🛋️ 소파에서 잠깐 쉬며 다음 메뉴 구상 중이에요~' },
      { id: 'lounge_r_sofa', pose: 'sofa_left',  x: 192.7, y: 76.0, headTopY: 64.6, clipY: 100.0, h: 168, facing: 'west',  stand: [189.2, 81.5], msg: '☕ 창가 옆 소파 자리 정말 편하네요~' },
      { id: 'lounge_top_l',  pose: 'sofa_front', x: 161.2, y: 69.5, headTopY: 58.8, clipY: 69.2, h: 158, facing: 'front', stand: [173.5, 69.5], msg: '📋 휴게실 소파에서 초안 자료 정리 중이에요!' },
      { id: 'vip_sofa_l',    pose: 'sofa_front', x: 173.0, y: 24.0, headTopY: 13.8, clipY: 23.8, h: 162, facing: 'front', stand: [173.0, 32.5], msg: '🛋️ VIP 접견실 소파에서 잠깐 대기 중이에요~' },
    ];
    function scheduleSuaLounge(delayMs = 9000) {
      if (suaLoopTimer) clearTimeout(suaLoopTimer);
      suaLoopTimer = setTimeout(runSuaLoungeStep, delayMs);
    }
    function runSuaLoungeStep() {
      suaLoopTimer = null;
      const n = npcs.sua;
      if (!n) return;
      if (briefingActive || realBusySet.has('sua') || (activeTalkNpc && activeTalkNpc.id === 'sua') || n.mode === 'walk' || n.mode === 'emote') {
        scheduleSuaLounge(6000);
        return;
      }
      const step = suaStepIdx++ % 6;
      const standUpIfSeated = () => {
        if (n.customSeat) {
          if (n.customSeat.stand) { n.x = n.customSeat.stand[0]; n.y = n.customSeat.stand[1]; }
          n.customSeat = null; n.mode = 'stand';
        }
      };
      const sitOnSofa = sp => {
        if (briefingActive || (activeTalkNpc && activeTalkNpc.id === 'sua')) { scheduleSuaLounge(6000); return; }
        const taken = Object.values(npcs).some(o => o !== n && o.customSeat && Math.hypot(o.customSeat.x - sp.x, o.customSeat.y - sp.y) < 2.2);
        if (taken) {
          const alt = SUA_SOFAS.find(s => !Object.values(npcs).some(o => o !== n && o.customSeat && Math.hypot(o.customSeat.x - s.x, o.customSeat.y - s.y) < 2.2));
          if (!alt) { scheduleSuaLounge(10000); return; }
          sp = alt;
        }
        const doSit = () => {
          if (briefingActive || (activeTalkNpc && activeTalkNpc.id === 'sua')) { scheduleSuaLounge(6000); return; }
          n.x = sp.x; n.y = sp.y; n.dir = sp.facing; n.mode = 'idle';
          n.customSeat = sp; n.bubble = sp.msg; n.bubbleType = 'ok';
          setTimeout(() => { if (n.bubble === sp.msg) n.bubble = ''; }, 5500);
          scheduleSuaLounge(28000 + Math.random() * 10000);
        };
        standUpIfSeated();
        if (Math.hypot(n.x - sp.stand[0], n.y - sp.stand[1]) < 1.2) {
          doSit();
        } else {
          walkNpcSafe('sua', sp.stand[0], sp.stand[1], {
            bubble: '🚶 소파에 앉아서 잠깐 쉴게요~',
            onArrive: doSit
          });
        }
      };
      const doRefresh = isDrink => {
        standUpIfSeated();
        const tx = isDrink ? 186.0 : 176.5, ty = 68.4;
        const goMsg = isDrink ? '🥤 시원한 음료 한 잔 마시러 가요~' : '🥐 스낵바 커피랑 크루아상 챙기러 가요~';
        const actMsg = isDrink ? '🥤 와~ 시원한 음료 최고예요!' : '☕ 갓 구운 크루아상이랑 커피 꿀맛이에요!';
        const emoteKey = isDrink ? 'drink' : 'snack';
        walkNpcSafe('sua', tx, ty, {
          bubble: goMsg,
          onArrive: () => {
            if (briefingActive || (activeTalkNpc && activeTalkNpc.id === 'sua')) { scheduleSuaLounge(6000); return; }
            n.dir = 'front'; n.mode = 'emote'; n.emote = emoteKey; n.emoteLoop = true;
            n.emoteStart = performance.now() / 1000;
            n.bubble = actMsg; n.bubbleType = 'ok';
            if (Math.random() < 0.45) voice('sua', 'rest', 0.25);
            setTimeout(() => {
              if (briefingActive || (activeTalkNpc && activeTalkNpc.id === 'sua')) { scheduleSuaLounge(6000); return; }
              n.emote = null; n.emoteLoop = false; n.bubble = '';
              scheduleSuaLounge(1200);
            }, 6800 + Math.random() * 1800);
          }
        });
      };
      const doStandStretch = () => {
        standUpIfSeated();
        const hx = CHARS.sua.home[0], hy = CHARS.sua.home[1];
        const stayStretch = () => {
          seatNpc('sua');
          scheduleSuaLounge(18000 + Math.random() * 6000);
        };
        if (Math.hypot(n.x - hx, n.y - hy) < 1.2) {
          stayStretch();
        } else {
          walkNpcSafe('sua', hx, hy, {
            bubble: '🙆‍♀️ 잠깐 서서 스트레칭 좀 할게요~',
            onArrive: stayStretch
          });
        }
      };

      if (step === 0) sitOnSofa(Math.random() < 0.65 ? SUA_SOFAS[0] : SUA_SOFAS[2]);
      else if (step === 1) doRefresh(false);
      else if (step === 2) doStandStretch();
      else if (step === 3) doRefresh(true);
      else if (step === 4) sitOnSofa(Math.random() < 0.78 ? SUA_SOFAS[1] : SUA_SOFAS[3]);
      else doStandStretch();
    }
    // 2026-12-01 캡틴 지시: 수아를 서관 AI 공방 책상 착석 시작·기본 근무로 전환하여 옛 신관 휴게실 순환 루프는 중단
    // scheduleSuaLounge(48000);

    // ---------------------------------------------------------------- 유리(수행비서) 캡틴 밀착 수행 + 소파 동반 착석 + 복싱짐 거울 앞 운동 벤치 착석!
    // 🚫 겹침 감시(0.3초마다): 멈춰 있는 두 사람이 겹치면 '늦게 온 쪽·낮은 순위'가 옆 빈 바닥으로 비킴
    // 순위: 회의 자리·VIP 손님(4) > 캡틴(3) > 자기 책상(2.5) > 캡틴 옆 유리 자리(2) > 소파(1) > 서 있음(0)
    // 캡틴이 걸어갈 때 앞길(지금 자리 + 가는 방향 3·6·9칸)에 서 있는 직원은 옆 빈 바닥으로 비켜 줌.
    // 앉아 있는 사람(자기 책상·소파·회의 자리·손님)은 일어나지 않고, 캡틴이 그냥 지나감.
    const capYieldAt = {};
    function capMakeWay(ux, uy) {
      const cap = npcs.captain, now = performance.now();
      const ahead = [0, 3, 6, 9].map(k => [cap.x + ux * k, cap.y + uy * k]);
      const inWay = (x, y) => ahead.some(p => tooClose(x, y, p[0], p[1]));
      for (const o of Object.values(npcs)) {
        if (o === cap || o.hidden || o.customSeat || overlapRank(o) > 0) continue;
        if (o.mode === 'emote' && (o.emote === 'dance' || o.emote === 'dance2' || o.emote === 'yoga')) continue;
        if (hfState && o.id === hfPartnerId) continue;
        if ((o.id === 'translator' && translatorDanceActive) || (o.id === 'staffing' && staffingDanceActive) || (o.id === 'yuri' && (yuriDanceActive || yuriYogaActive))) continue;
        if (o.path && o.path.length) continue; // 걷는 중인 사람은 그대로 지나감
        if (!inWay(o.x, o.y) || now - (capYieldAt[o.id] || 0) < 900) continue;
        let spot = null;
        for (const [dx, dy] of FREE_OFFS) {
          const x = o.x + dx, y = o.y + dy;
          if (canWalk(x, y) && !inWay(x, y) && !spotBlocked(o.id, x, y)) { spot = [x, y]; break; }
        }
        if (!spot) continue;
        capYieldAt[o.id] = now;
        if (o.mode === 'emote') { o.emote = null; o.emoteLoop = false; o.mode = 'stand'; }
        walkNpcSafe(o.id, spot[0], spot[1], { force: true, bubble: o.bubble, bubbleType: o.bubbleType, onArrive: () => { if (o.mode === 'walk') o.mode = 'stand'; } });
      }
    }
    const settleSince = {};
    function overlapRank(o) {
      if (o.mode === 'conf' || CHARS[o.id]?.guest) return 4;
      if (o.id === 'captain') return 3;
      const c = CHARS[o.id];
      if (!o.customSeat && c?.seat && (o.mode === 'idle' || o.mode === 'work') && Math.hypot(o.x - c.home[0], o.y - c.home[1]) < 0.6) return 2.5;
      if (o.customSeat?.companion) return 2;
      if (o.customSeat) return 1;
      return 0;
    }
    function moveAside(m) {
      if (m.id === 'captain') {
        // 캡틴은 회의 자리·VIP 손님 자리와 겹칠 때만 소파에서 일어나 앞 바닥에 섬
        if (m.customSeat) {
          const st = m.customSeat.stand;
          m.customSeat = null; m.mode = 'stand';
          if (st) { m.x = st[0]; m.y = st[1]; }
        }
        return;
      }
      if (m.customSeat) {
        const st = m.customSeat.stand;
        m.customSeat = null; m.mode = 'stand';
        if (st) { m.x = st[0]; m.y = st[1]; }
        const c = CHARS[m.id];
        if (c) walkNpcSafe(m.id, c.home[0], c.home[1], { force: true, bubble: '↩ 자리 양보하고 돌아갈게요', onArrive: () => seatNpc(m.id) });
        return;
      }
      if (sparState.active && (m.id === 'captain' || m.id === 'yuri')) return;
      if ((hfState || hfTimer) && (m.id === 'captain' || m.id === hfPartnerId)) return;
      if (m.mode === 'emote' && (m.emote === 'dance' || m.emote === 'dance2' || m.emote === 'yoga')) return;
      if (m.id === 'yuri' && (yuriDanceActive || yuriYogaActive)) return;
      if (m.id === 'staffing' && staffingDanceActive) return;
      if (m.mode === 'emote') { m.emote = null; m.emoteLoop = false; m.mode = 'stand'; }
      const p = settledPos(m);
      const alt = freeSpotNear(m.id, p[0], p[1]);
      if (alt) walkNpcSafe(m.id, alt[0], alt[1], { force: true, bubble: m.bubble, bubbleType: m.bubbleType, onArrive: () => { if (m.mode === 'walk') m.mode = 'stand'; } });
    }
    setInterval(() => {
      if (briefingActive || performance.now() < briefingEndingUntil) return;
      const now = performance.now();
      const list = Object.values(npcs).filter(o => !o.hidden);
      for (const o of list) {
        const p = settledPos(o);
        const key = (o.path && o.path.length) ? 'walk' : `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
        if (!settleSince[o.id] || settleSince[o.id].key !== key) settleSince[o.id] = { key, t: now };
      }
      for (let i = 0; i < list.length; i++) {
        const a = list[i];
        if (a.path && a.path.length) continue;
        for (let j = i + 1; j < list.length; j++) {
          const b = list[j];
          if (b.path && b.path.length) continue;
          const pa = settledPos(a), pb = settledPos(b);
          if (!tooClose(pa[0], pa[1], pb[0], pb[1])) continue;
          const ra = overlapRank(a), rb = overlapRank(b);
          // 캡틴이 지나가는 중이면 앉은 사람은 일어나지 않음, 자기 책상에 앉은 사람은 캡틴 때문에 자리를 뜨지 않음
          const capPair = a.id === 'captain' ? b : (b.id === 'captain' ? a : null);
          if (capPair && (overlapRank(capPair) >= 2.5 || (capPair.customSeat && npcs.captain.mode === 'walk'))) continue;
          const mover = (ra !== rb) ? (ra < rb ? a : b) : (settleSince[a.id].t >= settleSince[b.id].t ? a : b);
          moveAside(mover);
          return; // 한 번에 한 명씩만 비킴
        }
      }
    }, 300);
    // 시험용(주소 끝에 ?oadebug=1 일 때만): 겹침 점검 도구가 캐릭터 위치를 읽음
    if (/[?&]oadebug=1/.test(location.search)) window.__oaDebug = { npcs, westWatchOne, CAP_SPOTS, goCaptainSpot, walkNpcSafe, settledPos, tooClose, findNearbyCapActions: () => findNearbyCapActions() };

    const YURI_GYM_BENCH = {
      id: 'gym_bench', pose: 'sofa_front', x: 137.2, y: 69.2, headTopY: 56.4, clipY: 100.0, h: 166, facing: 'front', stand: [137.2, 72.8]
    };
    const YURI_CAP_SOFAS = {
      vip_sofa:        { id: 'yuri_vip_sofa',    companion: true, pose: 'bench',      x: 173.0, y: 24.0, headTopY: 14.3, clipY: 23.8,  h: 158, facing: 'front', stand: [173.0, 32.5], msg: '🛋️ 캡틴 옆에서 일정 정리하며 함께 쉴게요~' },
      lounge_top_sofa: { id: 'yuri_lounge_top',  companion: true, pose: 'sofa_front', x: 167.8, y: 69.5, headTopY: 58.8, clipY: 69.2,  h: 158, facing: 'front', stand: [173.5, 69.5], msg: '☕ 캡틴 옆 소파에 같이 앉아 대기할게요~' },
    };
    let yuriLastTarget = null;
    let yuriLoungeRefreshAt = 0;
    setInterval(() => {
      const yr = npcs.yuri, cap = npcs.captain;
      if (!yr || !cap || briefingActive || yuriYogaActive || yuriDanceActive || sparActiveFlag || performance.now() < briefingEndingUntil || yr.mode === 'emote' || realBusySet.has('yuri')) return;
      if (activeTalkNpc && activeTalkNpc.id === 'yuri') return;
      const standUpYuri = () => {
        if (yr.customSeat) {
          if (yr.customSeat.stand) { yr.x = yr.customSeat.stand[0]; yr.y = yr.customSeat.stand[1]; }
          yr.customSeat = null; yr.mode = 'stand';
          yuriLastTarget = null;
        }
      };
      // 1) 캡틴이 창가 오른쪽 소파(lounge_r_sofa)에 앉으면 유리는 스낵바·냉장고에서 실제 음료·스낵 모션으로 번갈아 즐김!
      const capSofaId = cap.customSeat?.id;
      if (capSofaId === 'lounge_r_sofa') {
        standUpYuri();
        const nowMs = performance.now();
        if (yr.mode === 'walk' && (yuriLastTarget === 'yuri_snack' || yuriLastTarget === 'yuri_drink')) return;
        if (nowMs < yuriLoungeRefreshAt) return;
        const goDrink = (yuriLastTarget === 'yuri_snack');
        yuriLastTarget = goDrink ? 'yuri_drink' : 'yuri_snack';
        yuriLoungeRefreshAt = nowMs + 10500;
        const tx = goDrink ? 186.0 : 176.5, ty = 68.4;
        const emoteKey = goDrink ? 'drink' : 'snack';
        const msg = goDrink ? '🥤 냉장고에서 시원한 음료 챙겨 마시는 중이에요~' : '🥐 스낵바에서 커피랑 크루아상 챙겨 먹는 중이에요~';
        const arriveRefresh = () => {
          if (briefingActive || (activeTalkNpc && activeTalkNpc.id === 'yuri')) return;
          yr.dir = 'front'; yr.mode = 'emote'; yr.emote = emoteKey; yr.emoteLoop = true;
          yr.emoteStart = performance.now() / 1000;
          yr.bubble = msg; yr.bubbleType = 'ok';
          setTimeout(() => {
            if (yr.emote === emoteKey) { yr.emote = null; yr.emoteLoop = false; yr.mode = 'stand'; }
            if (yr.bubble === msg) yr.bubble = '';
          }, 7000);
        };
        if (Math.hypot(yr.x - tx, yr.y - ty) < 1.5) arriveRefresh();
        else walkNpcSafe('yuri', tx, ty, { bubble: goDrink ? '🥤 시원한 음료 챙기러 가요~' : '🥐 스낵바 간식 챙기러 가요~', onArrive: arriveRefresh });
        return;
      }
      // 2) 캡틴이 VIP 소파·휴게실 위쪽 소파에 앉으면 유리도 바로 옆 소파 자리에 함께 착석!
      const companionSofa = capSofaId ? YURI_CAP_SOFAS[capSofaId] : null;
      if (companionSofa) {
        if (yr.customSeat?.id === companionSofa.id) return;
        if (yr.mode === 'walk' && yuriLastTarget === companionSofa.id) return;
        standUpYuri();
        yuriLastTarget = companionSofa.id;
        const sitSofa = () => {
          if (briefingActive || (activeTalkNpc && activeTalkNpc.id === 'yuri')) return;
          if (npcs.captain?.customSeat?.id !== capSofaId) return;
          yr.x = companionSofa.x; yr.y = companionSofa.y; yr.dir = companionSofa.facing; yr.mode = 'idle';
          yr.customSeat = companionSofa;
          yr.bubble = companionSofa.msg; yr.bubbleType = 'ok';
          setTimeout(() => { if (yr.bubble === companionSofa.msg) yr.bubble = ''; }, 5000);
        };
        if (Math.hypot(yr.x - companionSofa.stand[0], yr.y - companionSofa.stand[1]) < 1.5) {
          sitSofa();
        } else {
          walkNpcSafe('yuri', companionSofa.stand[0], companionSofa.stand[1], { onArrive: sitSofa });
        }
        return;
      }
      // 2) 캡틴이 복싱짐에 들어가면 유리는 거울 앞 운동 벤치에 착석!
      const capInGym = (cap.x >= 104.0 && cap.x <= 148.5 && cap.y >= 49.0 && cap.y <= 87.5);
      if (capInGym) {
        if (yr.customSeat?.id === 'gym_bench') return;
        if (yr.mode === 'walk' && yuriLastTarget === 'gym_bench') return;
        standUpYuri();
        yuriLastTarget = 'gym_bench';
        const sitBench = () => {
          if (briefingActive || (activeTalkNpc && activeTalkNpc.id === 'yuri')) return;
          yr.x = YURI_GYM_BENCH.x; yr.y = YURI_GYM_BENCH.y; yr.dir = 'front'; yr.mode = 'idle';
          yr.customSeat = YURI_GYM_BENCH;
          yr.bubble = '💪 캡틴 운동하시는 동안 여기서 메모하며 대기할게요!';
          yr.bubbleType = 'ok';
          voice('yuri', 'rest', 0.2);
          setTimeout(() => { if (yr.bubble?.includes('운동하시는')) yr.bubble = ''; }, 5000);
        };
        if (Math.hypot(yr.x - YURI_GYM_BENCH.stand[0], yr.y - YURI_GYM_BENCH.stand[1]) < 1.5) {
          sitBench();
        } else {
          walkNpcSafe('yuri', YURI_GYM_BENCH.stand[0], YURI_GYM_BENCH.stand[1], { onArrive: sitBench });
        }
        return;
      }
      // 3) 캡틴이 소파/복싱짐 밖으로 나오면 자리에서 일어나 캡틴을 따라 이동!
      standUpYuri();
      const capAtDesk = (!cap.customSeat && Math.hypot(cap.x - CHARS.captain.home[0], cap.y - CHARS.captain.home[1]) < 3.0);
      const refX = capAtDesk ? 60.4 : cap.x;
      const refY = capAtDesk ? 18.6 : cap.y;
      const dist = Math.hypot(yr.x - refX, yr.y - refY);
      const wantDist = capAtDesk ? 1.0 : 6.2;
      if (dist <= wantDist) return;
      if (yr.mode === 'walk' && yr.path?.length) {
        const lastP = yr.path[yr.path.length - 1];
        if (Math.hypot(lastP[0] - refX, lastP[1] - refY) <= (capAtDesk ? 1.5 : 6.0)) return;
      }
      const cands = capAtDesk
        ? [[60.4, 18.6], [60.8, 19.2]]
        : [[cap.x + 5.2, cap.y], [cap.x - 5.2, cap.y], [cap.x + 5.2, cap.y + 3.5], [cap.x - 5.2, cap.y + 3.5], [cap.x + 5.2, cap.y - 3.5], [cap.x - 5.2, cap.y - 3.5]];
      // 캡틴·다른 직원과 겹치지 않는 자리만 고름(없으면 그대로 기다림)
      const spot = cands.find(([tx, ty]) => canWalk(tx, ty) && (capAtDesk || !spotBlocked('yuri', tx, ty)));
      if (!spot) return;
      yuriLastTarget = `${spot[0].toFixed(1)},${spot[1].toFixed(1)}`;
      walkNpcSafe('yuri', spot[0], spot[1], {
        onArrive: () => { if (capAtDesk) { yr.x = 60.4; yr.y = 18.6; } yr.mode = 'stand'; yr.dir = 'front'; }
      });
    }, 550);

    // ---------------------------------------------------------------- NANA VINA 정은수 대표님(VIP 손님) 자동 방문·커피·직원 순회·퇴장 반복 루프!
    if (npcs.vip_jung) {
      npcs.vip_jung.hidden = true;
      npcs.vip_jung.mode = 'stand';
    }
    let vipActive = false;
    let vipTimers = [];
    let nextVipTimer = null;
    const vipSetTimeout = (fn, ms) => { const id = setTimeout(fn, ms); vipTimers.push(id); return id; };
    const clearVipTimers = () => { vipTimers.forEach(id => { clearTimeout(id); clearInterval(id); }); vipTimers = []; };
    function dismissVipForBriefing() {
      clearVipTimers();
      // 모든 직원의 VIP 예약 플래그 즉시 해제 → 보고 정렬에 100% 정상 합류!
      for (const n of Object.values(npcs)) { n.vipReserved = false; }
      const v = npcs.vip_jung;
      if (!v || v.hidden) { vipActive = false; return; }
      v.emote = null; v.emoteLoop = false;
      v.path = []; v.onArrive = null;
      log('👋 전체 보고 시작 — 정은수 대표님께서 자리를 비워주시고 사무실 밖으로 나가십니다.');
      const ok = walkNpcSafe('vip_jung', 50.0, 96.5, {
        force: true,
        bubble: (voice('vip_jung', 'meeting'), '👋 회의 시작하네! 아우님, 나 먼저 나가 있을게~'),
        bubbleType: 'meet',
        onArrive: () => {
          v.hidden = true; v.bubble = ''; v.mode = 'stand';
          vipActive = false;
          scheduleNextVip();
        }
      });
      if (!ok) {
        v.hidden = true; v.bubble = ''; v.mode = 'stand';
        vipActive = false;
        scheduleNextVip();
      }
    }
    function startVipVisit() {
      const v = npcs.vip_jung;
      if (!v || vipActive || briefingActive) return false;
      clearVipTimers();
      if (nextVipTimer) { clearTimeout(nextVipTimer); nextVipTimer = null; }
      vipActive = true;
      lsSet('oa_vip_last_at', String(Date.now()));
      let vipGreetVoiced = false;
      const pickOne = arr => arr[Math.floor(Math.random() * arr.length)];
      const arriveSay = pickOne([
        '🤝 아우님! NANA VINA 정은수 왔어!',
        '👋 아우님~ 지나가는 길에 얼굴 보러 들렀어!',
        '😊 아우님! 오늘도 열심히 일하고 있나 보네!',
        '🤝 NANA VINA 정은수 형님이야! 잠깐 들렀어!',
      ]);
      const greetSay = pickOne([
        '🤝 아우님! 요즘 사업 잘 되지? 잠깐 들렀어!',
        '😄 아우님, QR메뉴 사업 날로 번창하네! 멋지다!',
        '✨ 오늘 사무실 분위기 진짜 활기차네! 잘하고 있어!',
        '🤝 아우님, 바쁜데 잠깐 얼굴만 보고 갈게!',
      ]);
      const capGreetReply = pickOne([
        '😄 형님 오셨어요! 커피 한 잔 하시고 편히 보세요!',
        '😄 어서 오세요 형님! 마침 잘 오셨습니다!',
        '😊 형님, 늘 응원해 주셔서 감사해요! 커피 한 잔 하세요!',
        '😄 정은수 형님! 오늘도 편하게 둘러보고 가세요!',
      ]);
      const coffeeSay = pickOne([
        '☕ 여기 사무실 커피 향이 진짜 좋네~',
        '☕ 크~ 역시 아우님네 사무실 커피가 제일 맛있어!',
        '☕ 커피 한 잔 마시니까 피로가 싹 풀리네~',
        '☕ 이 원두 어디 거지? 향이 끝내주는데!',
      ]);
      const byeSay = pickOne([
        '👋 아우님, 나 먼저 들어가 볼게! 조만간 한잔하자!',
        '👋 잘 쉬다 간다 아우님! 저녁에 연락할게!',
        '👋 아우님, 오늘도 대박 나라! 또 놀러 올게!',
        '👋 다들 고생 많고, 아우님 조만간 식사 한번 하자!',
      ]);
      const capByeReply = pickOne([
        '😄 조심히 들어가세요 형님! 곧 연락드릴게요!',
        '😄 형님, 들어가세요! 조만간 한잔 모시겠습니다!',
        '😊 와주셔서 감사해요 형님! 또 들러 주세요!',
        '😄 네 형님! 안전 운전하시고 이따 연락드릴게요!',
      ]);
      v.hidden = false;
      v.x = 50.0; v.y = 96.5; v.dir = 'back'; v.mode = 'walk';
      v.emote = null; v.emoteLoop = false;
      log('🤝 NANA VINA 정은수 대표님(VIP)이 사무실에 방문하셨습니다!');

      const cap = npcs.captain;
      // 캡틴이 자리에 앉아 있으면 단상 앞, 돌아다니고 있으면 실제 캡틴 캐릭터 바로 앞으로 찾아감!
      const greetSpot = getSpotNearCaptain();
      const coffeeSpot = [15.5, 22.0];
      // 대표님이 담당자 standPos 바로 옆(4.5~5% 거리)에 서서, 담당자가 일어났을 때 깔끔하게 마주 보고 대화!
      const tourStops = [
        {
          id: 'claude', pos: [38.5, 35.2], dir: 'east',
          vipSays: ['✨ 비서실장님, 우리 아우님 잘 보좌해 주셔서 감사해요!', '✨ 비서실장님 덕분에 회사가 척척 돌아가네요!', '😊 오늘도 일정 관리하느라 고생 많으시죠?'],
          npcSays: ['😊 정은수 대표님, 언제든 편히 쉬다 가세요!', '😊 감사합니다 대표님! 커피 한 잔 더 드릴까요?', '😊 늘 응원해 주셔서 감사합니다, 정은수 대표님!'],
        },
        {
          id: 'finder', pos: [25.5, 43.2], dir: 'west',
          vipSays: ['📷 스튜디오 시설이 아주 끝내주네요! 고생 많으세요!', '📷 사진 보정 퀄리티가 전문 스튜디오급이네요!', '✨ 오늘도 예쁜 메뉴 사진 많이 고르셨나요?'],
          npcSays: ['😊 감사합니다 정은수 대표님!', '😄 좋게 봐주셔서 기분 좋네요 대표님!', '😊 대표님, 다음에 프로필 사진도 한 장 찍어드릴게요!'],
        },
        {
          id: 'translator', pos: [48.0, 71.5], dir: 'west',
          vipSays: ['🌐 5개국어 번역 퀄리티가 정말 대단하시던데요!', '🌐 베트남 현지 손님들도 메뉴판 보고 감탄하겠어요!', '✨ 번역팀 덕분에 글로벌 진출도 문제없겠네요!'],
          npcSays: ['😊 좋게 봐주셔서 감사합니다 대표님!', '😄 현지 말투까지 꼼꼼히 다듬고 있어요!', '😊 응원 감사합니다 정은수 대표님!'],
        },
        {
          id: 'staffing', pos: [53.5, 71.4], dir: 'east',
          vipSays: ['💪 현장 인력 관리 꼼꼼하시네요! 파이팅입니다!', '💪 일정이랑 인력 배치가 아주 빈틈없군요!', '✨ 오늘도 현장 지원하느라 수고 많으세요!'],
          npcSays: ['😄 감사합니다! NANA VINA도 파이팅입니다!', '😊 덕분에 힘이 나네요, 대표님!', '😄 늘 격려해 주셔서 감사합니다 대표님!'],
        },
        {
          id: 'sorter', pos: [74.5, 70.6], dir: 'east',
          vipSays: ['📦 선별팀이랑 방문 현황까지 완벽하군요!', '📦 오늘도 신규 가게 자료 엄청 많이 들어왔네요!', '✨ 방문 현황 실시간으로 챙기시느라 고생 많으세요!'],
          npcSays: ['😊 정은수 대표님 또 놀러 오세요!', '😄 감사합니다 대표님! 오늘 방문자도 쑥쑥 늘고 있어요!', '😊 다음에도 편하게 들러 주세요 대표님!'],
        },
        {
          id: 'inspector', pos: [15.8, 82.6], dir: 'west', voiceKey: 'chat',
          vipSays: ['🛡️ 운영 감찰관님, 2차 교차 감찰까지 꼼꼼히 챙겨 주셔서 든든해요!', '✨ 감찰관님 덕분에 메뉴판 완성도가 확실히 다르네요!', '😊 오늘도 최종 점검하느라 고생 많으십니다!'],
          npcSays: ['😊 감사합니다, 정은수 대표님! 꼼꼼하게 점검하겠습니다!', '😊 대표님, 늘 응원해 주셔서 큰 힘이 됩니다!', '😊 언제든 편하게 들러 주세요, 정은수 대표님!'],
        },
      ].map(s => ({ ...s, vipSay: pickOne(s.vipSays), npcSay: pickOne(s.npcSays) }));
      // 옆으로 정중 인사(12프레임) 보유 직원: 운영 감찰관(sideBow)·비서실장(bow) 모두 정은수 대표님 대화 후 방향 맞춰 인사!
      const HAS_SIDE_BOW = { inspector: true, claude: true };
      // 매 방문마다 2곳의 담당자 공간을 랜덤 선택해 순회 방문!
      const picked = [...tourStops].sort(() => Math.random() - 0.5).slice(0, 2);

      const exitOffice = () => {
        if (!v || v.hidden) { vipActive = false; return; }
        v.dir = 'front';
        if (imgs.walk.vip_jung?.greet?.length === 12) {
          v.mode = 'emote'; v.emote = 'greet'; v.emoteLoop = true; v.emoteStart = performance.now() / 1000;
        } else {
          v.emote = null; v.emoteLoop = false;
        }
        v.bubble = byeSay;
        voice('vip_jung', 'bye');
        v.bubbleType = 'meet';
        // 말풍선 겹침 방지: 대표님 작별 인사(2.0초) → 대표님 말풍선 닫고 캡틴 화답(2.2초)
        vipSetTimeout(() => {
          v.emote = null; v.emoteLoop = false;
          v.bubble = '';
          if (cap && !briefingActive) {
            const prev = cap.bubble;
            cap.bubble = capByeReply;
            cap.bubbleType = 'ok';
            setTimeout(() => { if (cap.bubble === capByeReply) cap.bubble = prev || ''; }, 2400);
          }
          walkNpcSafe('vip_jung', 50.0, 96.5, {
            force: true,
            bubble: '🚶 NANA VINA로 복귀 중…',
            onArrive: () => {
              v.hidden = true; v.bubble = ''; v.mode = 'stand';
              vipActive = false;
              log('👋 정은수 대표님께서 인사를 마치고 사무실을 나가셨습니다.');
              scheduleNextVip();
            }
          });
        }, 2000);
      };

      const visitStop = idx => {
        if (briefingActive) return;
        if (idx >= picked.length) { exitOffice(); return; }
        const st = picked[idx];
        const tn = npcs[st.id];
        const tc = CHARS[st.id];
        let vipArrived = false;
        let npcReady = !tn || (tn.mode === 'idle' && Math.hypot(tn.x - tc.home[0], tn.y - tc.home[1]) < 3.5);
        let started = false;
        let guardTimer = null;
        if (tn) tn.vipReserved = true;

        const startMeeting = () => {
          if (started) return;
          started = true;
          if (guardTimer) { clearTimeout(guardTimer); guardTimer = null; }
          if (briefingActive) {
            if (tn) tn.vipReserved = false;
            return;
          }
          v.dir = st.dir; v.mode = 'stand';
          // 1) 대표님이 먼저 말풍선 표시 + 친근한 대화(talk) 동작 + 담당자는 일어서서 대표님 쪽을 마주 보며 경청! (말풍선 겹침 0%)
          if (imgs.walk.vip_jung?.talk?.length === 12) {
            v.mode = 'emote'; v.emote = 'talk'; v.emoteLoop = true; v.emoteStart = performance.now() / 1000;
          }
          v.bubble = st.vipSay; v.bubbleType = 'meet';
          voice('vip_jung', st.voiceKey || st.id);
          if (tn && tc && !(activeTalkNpc && activeTalkNpc.id === st.id)) {
            tn.bubble = ''; // 이전 "기다리는 중" 말풍선 제거해 겹침 방지
            if (tc.standPos) { tn.x = tc.standPos[0]; tn.y = tc.standPos[1]; }
            tn.mode = 'stand'; tn.emote = null; tn.emoteLoop = false;
            faceEachOther(tn, v);
            faceEachOther(v, tn);
          }

          // 2) 2.2초 뒤: 대표님 말풍선을 닫고 담당자가 대답 + 대표님은 시원한 엄지척(thumb) 격려!
          vipSetTimeout(() => {
            v.bubble = '';
            if (imgs.walk.vip_jung?.thumb?.length === 12) {
              v.mode = 'emote'; v.emote = 'thumb'; v.emoteLoop = true; v.emoteStart = performance.now() / 1000;
            }
            if (tn && !briefingActive && !(activeTalkNpc && activeTalkNpc.id === st.id)) {
              tn.bubble = st.npcSay; tn.bubbleType = 'ok';
              if (!vipGreetVoiced) {
                vipGreetVoiced = true;
                voice(st.id, st.id === 'claude' ? 'greet-vip' : 'greet', 0.1);
              }
            }
          }, 2200);

          // 3) 4.5초 뒤: 대화 종료 → 옆으로 인사 보유 직원(운영 감찰관·비서실장)은 정은수 대표님 방향으로 보고 정중 인사 후 착석!
          vipSetTimeout(() => {
            v.emote = null; v.emoteLoop = false;
            v.bubble = '';
            const sideEmote = (st.id === 'inspector' && imgs.walk.inspector?.sideBow?.length === 12) ? 'sideBow' : 'bow';
            const canSideBow = tn && HAS_SIDE_BOW[st.id] && imgs.walk[st.id]?.[sideEmote]?.length === 12
              && !briefingActive && !(activeTalkNpc && activeTalkNpc.id === st.id);
            if (canSideBow) {
              tn.dir = (v.x < tn.x) ? 'west' : 'east';
              tn.mode = 'emote'; tn.emote = sideEmote; tn.emoteLoop = false;
              tn.emoteStart = performance.now() / 1000;
              tn.bubble = '🙇 감사합니다, 정은수 대표님!';
              tn.bubbleType = 'ok';
              vipSetTimeout(() => {
                tn.vipReserved = false;
                if (!briefingActive && !(activeTalkNpc && activeTalkNpc.id === st.id)) {
                  tn.emote = null; tn.emoteLoop = false;
                  tn.bubble = '';
                  seatNpc(st.id);
                }
                visitStop(idx + 1);
              }, 3000);
              return;
            }
            if (tn) {
              tn.vipReserved = false;
              if (!briefingActive && !(activeTalkNpc && activeTalkNpc.id === st.id)) {
                tn.bubble = '';
                seatNpc(st.id);
              }
            }
            visitStop(idx + 1);
          }, 4500);
        };

        const markNpcReady = () => {
          if (briefingActive) return;
          npcReady = true;
          if (tn && !started) {
            seatNpc(st.id);
            if (!vipArrived) tn.bubble = '😊 정은수 대표님 기다리는 중…';
          }
          if (vipArrived && !started) startMeeting();
        };

        // 담당자가 자리 밖에 있으면 즉시 자리로 복귀! (경로 실패/근접 시 즉시 ready 처리 -> 데드락 0%)
        if (tn && tc && !npcReady && !(activeTalkNpc && activeTalkNpc.id === st.id)) {
          tn.emote = null; tn.emoteLoop = false; tn.path = []; tn.onArrive = null;
          const okNpc = walkNpcSafe(st.id, tc.home[0], tc.home[1], {
            force: true,
            bubble: '🏃 정은수 대표님 오신대요! 자리로 복귀 중…',
            onArrive: markNpcReady
          });
          if (!okNpc) markNpcReady();
        } else if (tn && npcReady && !briefingActive) {
          tn.bubble = '😊 정은수 대표님 기다리는 중…';
        }

        // 정은수 대표님 출발 (도착 시 담당자가 아직 오는 중이면 기다리되, 최대 8초 안전 폴백으로 절대 멈추지 않음!)
        const okVip = walkNpcSafe('vip_jung', st.pos[0], st.pos[1], {
          force: true,
          bubble: `🚶 ${tc?.name || '직원'} 자리 들르는 중…`,
          onArrive: () => {
            if (briefingActive) return;
            v.dir = st.dir; v.mode = 'stand';
            vipArrived = true;
            if (npcReady) {
              startMeeting();
            } else {
              v.bubble = '😊 잠깐 기다려 볼까…';
              voice('vip_jung', 'wait');
              v.bubbleType = '';
              // 0.3초마다 담당자가 자리에 도착했는지 재확인 + 최대 8초 뒤 자동 진행
              const poll = setInterval(() => {
                if (started || briefingActive) { clearInterval(poll); return; }
                if (!tn || tn.mode === 'idle' || Math.hypot(tn.x - tc.home[0], tn.y - tc.home[1]) < 4.0) {
                  clearInterval(poll);
                  npcReady = true;
                  startMeeting();
                }
              }, 300);
              vipTimers.push(poll);
              guardTimer = vipSetTimeout(() => { clearInterval(poll); startMeeting(); }, 8000);
            }
          }
        });
        if (!okVip) {
          if (tn) tn.vipReserved = false;
          visitStop(idx + 1);
        }
      };

      // 1) 입장 → 캡틴 실시간 위치로 추적해 인사(이동 중 캡틴이 자리를 옮겨도 끝까지 따라감!) → 2) 커피바 → 3) 직원 공간 2곳 방문 → 4) 작별 & 퇴장!
      let capTarget = greetSpot;
      let greetedCap = false;
      let capTrackPoll = null;
      const stopCapTrack = () => {
        if (capTrackPoll) { clearInterval(capTrackPoll); capTrackPoll = null; }
      };
      const doGreetCaptain = () => {
        if (greetedCap || briefingActive) return;
        greetedCap = true;
        stopCapTrack();
        v.mode = 'stand';
        if (cap) faceEachOther(v, cap);
        else v.dir = 'back';
        if (imgs.walk.vip_jung?.greet?.length === 12) {
          v.mode = 'emote'; v.emote = 'greet'; v.emoteLoop = true; v.emoteStart = performance.now() / 1000;
        }
        v.bubble = greetSay;
        voice('vip_jung', 'greet');
        v.bubbleType = 'meet';
        spawnBurst(v.x, v.y - 4, '🤝 NANA VINA VIP 방문!', 0);
        // 2.0초 뒤 대표님 말풍선 닫고 캡틴 화답 + 대표님 엄지척 격려 (겹침 방지!)
        vipSetTimeout(() => {
          v.bubble = '';
          if (imgs.walk.vip_jung?.thumb?.length === 12) {
            v.mode = 'emote'; v.emote = 'thumb'; v.emoteLoop = true; v.emoteStart = performance.now() / 1000;
          }
          if (cap && !briefingActive) {
            const prev = cap.bubble;
            cap.bubble = capGreetReply;
            cap.bubbleType = 'ok';
            setTimeout(() => { if (cap.bubble === capGreetReply) cap.bubble = prev || ''; }, 2400);
          }
        }, 2000);
        vipSetTimeout(() => {
          if (briefingActive) return;
          v.emote = null; v.emoteLoop = false;
          walkNpcSafe('vip_jung', coffeeSpot[0], coffeeSpot[1], {
            force: true,
            bubble: '☕ 커피 한 잔 마시러 가는 중…',
            onArrive: () => {
              if (briefingActive) return;
              v.dir = 'front';
              if (imgs.walk.vip_jung?.coffee?.length === 12) {
                v.mode = 'emote'; v.emote = 'coffee'; v.emoteLoop = true; v.emoteStart = performance.now() / 1000;
              } else {
                v.mode = 'stand';
              }
              SFX.coffee();
              v.bubble = coffeeSay;
              voice('vip_jung', 'coffee');
              v.bubbleType = 'ok';
              vipSetTimeout(() => {
                v.emote = null; v.emoteLoop = false; v.bubble = '';
                visitStop(0);
              }, 3800);
            }
          });
        }, 4200);
      };
      let rerouteCount = 0;
      const walkToCaptainNow = (spot) => {
        capTarget = spot;
        const ok = walkNpcSafe('vip_jung', spot[0], spot[1], {
          force: true,
          bubble: arriveSay,
          bubbleType: 'meet',
          onArrive: () => {
            if (greetedCap || briefingActive) return;
            const fresh = getSpotNearCaptain();
            if (rerouteCount < 6 && Math.hypot(v.x - fresh[0], v.y - fresh[1]) > 8.0) {
              rerouteCount++;
              walkToCaptainNow(fresh);
            } else {
              doGreetCaptain();
            }
          }
        });
        if (!ok) doGreetCaptain();
      };
      // 입장 인사 음성은 경로 재탐색 때 반복되지 않도록 입장 시 딱 1번만 재생!
      voice('vip_jung', 'arrive');
      walkToCaptainNow(capTarget);
      // 대표님이 걸어오는 동안(0.7초마다) 캡틴이 다른 곳으로 이동했으면 새 위치로 실시간 경로 재탐색!
      capTrackPoll = setInterval(() => {
        if (greetedCap || briefingActive || !vipActive || v.hidden) { stopCapTrack(); return; }
        const fresh = getSpotNearCaptain();
        if (Math.hypot(fresh[0] - capTarget[0], fresh[1] - capTarget[1]) > 5.5 && rerouteCount < 6) {
          rerouteCount++;
          walkToCaptainNow(fresh);
        }
      }, 700);
      vipTimers.push(capTrackPoll);
      return true;
    }
    // 정은수 대표님 방문 주기: 15분~20분마다 한 번씩 등장 (새로고침해도 마지막 방문 시각 기억!)
    const VIP_MIN_MS = 15 * 60 * 1000;
    const VIP_MAX_MS = 20 * 60 * 1000;
    function scheduleNextVip(delayMs) {
      if (nextVipTimer) { clearTimeout(nextVipTimer); nextVipTimer = null; }
      const wait = delayMs ?? (VIP_MIN_MS + Math.floor(Math.random() * (VIP_MAX_MS - VIP_MIN_MS)));
      nextVipTimer = setTimeout(() => {
        nextVipTimer = null;
        if (document.hidden || briefingActive || vipActive) { scheduleNextVip(60 * 1000); return; }
        startVipVisit();
      }, wait);
    }
    (() => {
      const lastAt = Number(lsGet('oa_vip_last_at') || 0);
      const elapsed = lastAt ? (Date.now() - lastAt) : VIP_MIN_MS;
      const rem = Math.max(0, VIP_MIN_MS - elapsed);
      const initWait = rem + Math.floor(Math.random() * (VIP_MAX_MS - VIP_MIN_MS));
      scheduleNextVip(lastAt ? Math.max(60 * 1000, initWait) : (VIP_MIN_MS + Math.floor(Math.random() * (VIP_MAX_MS - VIP_MIN_MS))));
    })();

    if (opts.autoDemo !== false) setTimeout(runDemo, 1500);
    return { runDemo, serveCoffee, captainWalk, hallChat, sitCaptainBack, playCaptainAction, startBriefing, endBriefing, syncReal, stroll, danceParty, inspectorSoloDance, startVipVisit };
  }

  window.OfficeAnime = { create };
})();
