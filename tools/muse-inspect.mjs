// 운영 감찰관(agy 안 Claude Sonnet, 무료) 가격 대조를 도구 하나로 (2026-11-29 소담 건: 비서실장이 표 만들기·담당 맡기기에 약 8번 움직임)
//   node tools/muse-inspect.mjs <가게id> --run    표 만들기 + 메뉴판 5장씩 agy 대조(muse-build 1단계가 알아서 뒤에서 켠다)
//   node tools/muse-inspect.mjs <가게id> --wait   끝날 때까지 기다렸다가(최대 9분) 결과를 짧게 보여 준다 — 비서실장은 이것만 쓴다
// 결과 파일: .scratch/<가게id>/inspect.txt (맨 끝 줄 '끝'이 있으면 완료)
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(ROOT);
const [ID, MODE] = process.argv.slice(2);
if (!/^[a-z][a-z0-9]*$/.test(ID || '') || !['--run', '--wait'].includes(MODE)) { console.error('사용법: node tools/muse-inspect.mjs <가게id> --run|--wait'); process.exit(1); }
const WORK = `.scratch/${ID}`, OUT = `${WORK}/inspect.txt`;
const done = () => fs.existsSync(OUT) && /\n끝\s*$/.test(fs.readFileSync(OUT, 'utf8'));

if (MODE === '--wait') {
  const t0 = Date.now();
  while (!done() && Date.now() - t0 < 9 * 60e3) {
    if (!fs.existsSync(OUT)) { console.log('감찰관이 시작되지 않음 — node tools/muse-inspect.mjs ' + ID + ' --run 을 먼저'); process.exit(1); }
    await new Promise((r) => setTimeout(r, 5000));
  }
  const lines = fs.readFileSync(OUT, 'utf8').split('\n').filter((l) => l.trim());
  const bad = lines.find((l) => l.startsWith('!! 감찰관 사용 불가'));
  console.log((bad ? bad + '\n' : '') + (done() ? '■ 감찰관 완료' : '■ 감찰관 아직 진행 중(9분 넘음) — 지금까지') + '\n' + lines.slice(0, 80).map((l) => l.slice(0, 220)).join('\n'));
  // 2026-12-03 캡틴(무궁화식당 건): 가격 다름은 결재로 묻지 않는다 — 출력 끝에 규칙을 박아 둔다
  console.log('■ 가격 규칙(캡틴 확정, 묻지 말 것): 다르면 높은 쪽. 사진이 높으면 설정 fix.price 로 올리고, 수아 쪽이 높으면 그대로. 결재 줄 만들지 않음 — 보고에 "가격: 다른 N건 → 높은 쪽" 한 줄.');
  process.exit(0);
}

const D = JSON.parse(fs.readFileSync(`${WORK}/muse_data.json`, 'utf8'));
const table = D.MENU.flatMap((c) => c.items.map((it) => `${c.ko}|${it.ko}|${it.price}`)).join('\n');
const dir = `${WORK}/menus`;
const files = fs.readdirSync(dir).filter((f) => /\.(jpe?g|png|webp)$/i.test(f)).sort();
fs.writeFileSync(OUT, `# 감찰관(agy) 가격 대조 — ${ID}, 메뉴판 사진 ${files.length}장\n`);
const groups = []; for (let i = 0; i < files.length; i += 5) groups.push(files.slice(i, i + 5));
function ask(g) {
  const prompt = `명령(command·터미널) 도구는 절대 쓰지 말고, 파일 보기 도구로만 ${g.join(' ')} 를 열어 아래 표(분류|이름|가격)와 대조해줘. 가격이 다른 것(이름·표 가격·사진 가격)과 표에 빠진 메뉴(이름·가격·분류)만 짧게. 못 열면 '사진 못 봄'. 항목마다 한 줄, 참고·제안·확인 못 한 메뉴 설명은 쓰지 마. 답은 한국어로.\n${table}`;
  return new Promise((res) => {
    let out = ''; const p = spawn('agy', ['--mode', 'plan', '--model', 'claude-sonnet-5-5-medium', '-p', prompt], { cwd: path.resolve(dir), windowsHide: true });
    const kill = setTimeout(() => p.kill(), 8 * 60e3);
    p.stdout.on('data', (d) => (out += d)); p.stderr.on('data', (d) => (out += d));
    p.on('error', (e) => { clearTimeout(kill); res({ text: '', why: `실행 실패: ${e.message}` }); });
    p.on('close', (c) => {
      clearTimeout(kill); const t = out.trim();
      // agy 는 한도가 차도 종료 코드 0 + 오류 문장만 준다 — 이유를 버리지 않고 남긴다(2026-11-30 꼴통 건)
      const bad = /AGY_ERROR|RESOURCE_EXHAUSTED|quota reached|^error:/im.test(t);
      res(c === 0 && t && !bad ? { text: t, why: '' } : { text: '', why: (t.split(/\r?\n/).find((l) => /error|quota|RESOURCE/i.test(l)) || t || `종료 코드 ${c}, 출력 없음`).slice(0, 200), quota: /quota|RESOURCE_EXHAUSTED|429/i.test(t) });
    });
  });
}
let next = 0, quota = '';
async function worker() {
  while (next < groups.length) {
    const g = groups[next++];
    if (quota) { fs.appendFileSync(OUT, `
## ${g[0]}~${g[g.length - 1]}
(건너뜀: ${quota})
`); continue; }
    let r = await ask(g); if (!r.text && !r.quota) r = await ask(g);
    if (r.quota) quota = r.why;
    fs.appendFileSync(OUT, `
## ${g[0]}~${g[g.length - 1]}
${r.text || `(실패: ${r.why})`}
`);
  }
}
await Promise.all([worker(), worker()]);
if (quota) fs.appendFileSync(OUT, `\n!! 감찰관 사용 불가(${quota}) → 비서실장은 reviewer 하나에게 '가격 대조만'을 바로 맡길 것(menus 사진 ${files.length}장·menu.js, 재시도·기다림 금지)\n`);
fs.appendFileSync(OUT, '\n끝\n');
