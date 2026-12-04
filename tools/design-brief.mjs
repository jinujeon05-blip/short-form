// 꾸미기 담당(designer)용 짐 꾸러미 — 화면 파일을 통째로 열지 않게 필요한 부분만 짧게 보여 준다(2026-12-04 캡틴 가-1, 연경감자탕 designer 27만 건).
//   node tools/design-brief.mjs <가게id>          → 간판·로고 경로 + <style>·<header> 줄(줄 번호, 200자까지) + 다음 할 일
//   node tools/design-brief.mjs <가게id> --check  → check-standard 결과 요약 + 맨 위만 자른 폰 캡처 .scratch/<가게id>/top.png
//                                                   + 제목 한 줄 여부·가로 넘침을 숫자로(캡처는 이 작은 그림 1장만 본다)
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { ROOT, chromium, serve } from './pw.mjs';

const [id, flag] = process.argv.slice(2);
if (!id || !/^[a-z][a-z0-9]*$/.test(id)) { console.error('사용법: node tools/design-brief.mjs <가게id> [--check]'); process.exit(1); }
const dir = `${ROOT}/restaurants/${id}`, file = `${dir}/index.html`;
if (!fs.existsSync(file)) { console.error(`멈춤: ${file} 없음`); process.exit(1); }
const scratch = `${ROOT}/.scratch/${id}`;
fs.mkdirSync(scratch, { recursive: true });
const cut = (s) => (s.length > 200 ? s.slice(0, 200) + '…' : s);

if (flag !== '--check') {
  const lines = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n').split('\n');
  const top = ['logo.png', 'sign.jpg'].filter((f) => fs.existsSync(`${dir}/img/${f}`)).map((f) => `restaurants/${id}/img/${f}`);
  console.log(`■ 맨 위 그림(이것만 보고 특징 5~7개): ${top.join(' · ') || '없음'}`);
  console.log(`■ 파일: restaurants/${id}/index.html (CRLF 일 수 있음 — 바꾸기가 안 맞으면 줄바꿈 의심). 파일을 통째로 Read 하지 않는다 — 고칠 땐 python 문자열 바꾸기 한 번, Edit 가 필요하면 Read 에 offset·limit 으로 아래 줄 범위만.`);
  let inStyle = false, inHeader = false;
  lines.forEach((l, i) => {
    const show = inStyle || inHeader || /<style|<\/style>|<header|<\/header>|theme-color/.test(l);
    if (/<style/.test(l)) inStyle = true;
    if (/<header/.test(l)) inHeader = true;
    if (show && l.trim()) console.log(`${String(i + 1).padStart(4)}| ${cut(l)}`);
    if (/<\/style>/.test(l)) inStyle = false;
    if (/<\/header>/.test(l)) inHeader = false;
  });
  console.log(`■ 고친 뒤: node tools/design-brief.mjs ${id} --check (캡처는 .scratch/${id}/top.png 1장만 보기)`);
  process.exit(0);
}

// --check
const cs = spawnSync('node', ['tools/check-standard.mjs', id], { cwd: ROOT, encoding: 'utf8' });
const csOut = (cs.stdout + cs.stderr).split('\n').filter((l) => /✘|오류|ERR|FAIL|통과|주의|^\s*- /.test(l)).slice(0, 8);
console.log(`■ 가마솥 표준: ${cs.status === 0 ? '통과' : '✘ 실패'}`);
csOut.forEach((l) => console.log('  ' + cut(l.trim())));

const site = await serve(), b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
const errs = [];
p.on('pageerror', (e) => errs.push(e.message));
await p.goto(`${site.url}/restaurants/${id}/index.html?lang=ko`); await p.waitForTimeout(800);
const m = await p.evaluate(() => {
  const h = document.querySelector('h1'); const cs = h && getComputedStyle(h);
  const lh = cs ? (parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2) : 0;
  return { wide: document.documentElement.scrollWidth - document.documentElement.clientWidth, h1: h ? Math.round(h.getBoundingClientRect().height) : 0, lh: Math.round(lh) };
});
await p.screenshot({ path: `${scratch}/top.png`, clip: { x: 0, y: 0, width: 390, height: 1000 }, fullPage: true });
await b.close(); site.close();
const oneLine = m.h1 && m.h1 < m.lh * 1.6;
console.log(`■ 폰 폭 390: 가로 넘침 ${m.wide}px · 제목(h1) ${oneLine ? '한 줄' : `✘ 두 줄 이상(높이 ${m.h1}px, 줄 높이 ${m.lh}px)`} · 오류 ${errs.length ? errs.slice(0, 3).join(' | ') : '없음'}`);
console.log(`■ 캡처: .scratch/${id}/top.png (맨 위 1000px, 이것만 1번 본다)`);
process.exit(cs.status === 0 && m.wide <= 0 && oneLine && !errs.length ? 0 : 1);
