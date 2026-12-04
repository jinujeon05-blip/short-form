// 사장님 자료실(/guide) 공개 스위치 (2026-12-04 캡틴: 만들었지만 잠시 숨김, 바-1).
// PDF 는 무작위 이름이라 이 파일(서버 코드, 공개 안 됨)에만 적혀 있고, 스위치가 켜졌을 때만 /api/hit?guide=1 이 알려 준다.
// 전자책을 다시 만들면 새 무작위 이름으로 sales/guide/ 에 넣고 여기 이름을 고친다.
const S = require('./_store');
const FILES = { ko: 'owner-book-ko-0509e3b4f61dc198.pdf', vi: 'owner-book-vi-0509e3b4f61dc198.pdf', zh: 'owner-book-zh-0509e3b4f61dc198.pdf' };
const NAME = 'sec/guide'; // 비밀 저장소(경로에 무작위 글자)
async function readCfg() { return (await S.getSecret(NAME, null)) || { on: false }; }
async function setOn(on) { const c = { on: !!on, at: Date.now() }; await S.setSecret(NAME, c); return c; }
module.exports = { FILES, readCfg, setOn };
