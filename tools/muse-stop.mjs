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
