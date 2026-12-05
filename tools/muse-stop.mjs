// 수아 도구의 '멈춤' 두 종류(2026-12-04 캡틴 나-1, 진로 비비큐 70만 건)
//   1) 설정 채우기 멈춤(종료 코드 1, '멈춤:'): TODO·번역 fix·분류 id 처럼 비서실장이 설정을 채우면 되는 것 — 정상 단계.
//   2) 도구 고장 멈춤(종료 코드 3, '도구고장:'): 수아 데이터를 도구가 처리하지 못하거나 도구 규칙끼리 부딪힌 것.
//      비서실장이 설정(skip·add·fix·photo)으로 돌아가면 다음 문제를 만든다(진로: 무료 34개 skip → 유료 38개 add → 중복 배포).
//      그래서 대시보드는 실행 기록에서 '도구고장:'을 보면 비서실장을 그 자리에서 끝내고 결재함에 올린다(dashboard/server.py).
export const BROKEN_CODE = 3;
export const BROKEN_MARK = '도구고장:';
export const BROKEN_TAIL = '→ 설정으로 고칠 일이 아니다. 비서실장은 여기서 멈춘다: 설정(skip·add·fix·photo)·menu.js·사진을 손대지 말고 '
  + "마지막 줄을 '결재: 도구 고장 — <위 내용 한 줄>' 로 끝낸다(대시보드가 이 실행을 끝내고 결재함에 올림).";
export const broken = (what) => {
  console.error(`${BROKEN_MARK} ${String(what).trim()}\n${BROKEN_TAIL}`);
  process.exit(BROKEN_CODE);
};

// 같은 가게를 두 곳(대시보드 비서실장·PC 세션)에서 동시에 돌리지 않게 잠금(2026-12-05 캡틴 라-1, 한라궁 건:
// 두 곳이 같은 가게 파일을 같이 써서 seo.mjs 가 index.html 을 못 열고 '도구 고장'으로 멈춤).
// .scratch/<가게id>/.running 에 실행 중인 프로그램 번호를 적고, 끝나면 지운다. 그 프로그램이 이미 끝났으면 남은 잠금은 무시한다.
import fs from 'node:fs';
export const shopLock = (id, root = '.') => {
  const dir = `${root}/.scratch/${id}`, f = `${dir}/.running`;
  try {
    const o = JSON.parse(fs.readFileSync(f, 'utf8'));
    let alive = false;
    try { process.kill(o.pid, 0); alive = o.pid !== process.pid; } catch (e) { alive = e.code === 'EPERM'; }
    if (alive) broken(`${id} 를 다른 곳에서 작업 중(${o.cmd}, ${o.at} 시작) — 동시에 돌리지 않는다. 그쪽이 끝난 뒤 다시`);
  } catch (e) { if (e.code !== 'ENOENT' && !(e instanceof SyntaxError)) throw e; }
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(f, JSON.stringify({ pid: process.pid, cmd: process.argv.slice(1).map((a) => a.split(/[\/]/).pop()).join(' '), at: new Date().toLocaleTimeString('ko-KR') }));
  process.on('exit', () => { try { if (JSON.parse(fs.readFileSync(f, 'utf8')).pid === process.pid) fs.unlinkSync(f); } catch {} });
};
