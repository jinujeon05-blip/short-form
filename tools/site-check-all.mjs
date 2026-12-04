// 모든 가게 메뉴판 사이트가 열리는지 하루 한 번 확인(읽기만, AI·토큰 0). 2026-12-03 캡틴 가-1.
// 가게 목록 = sales/stores/data.js 의 STORES(url) + 가게 찾기 첫 화면 → register-shop 으로 등록한 새 가게는 자동으로 들어간다.
// 결과: dashboard/out/site-health.json(마지막 결과) · dashboard/out/site-health.log(하루 한 줄)
// 매번 dashboard/orders/site-<날짜>.json 결재 카드를 만든다(문제 있음/이상 없음) → 대시보드 결재함에 뜬다(서버가 20초마다 새 지시 파일을 읽음).
// 사용: node tools/site-check-all.mjs   (윈도우 작업 스케줄러 'QR메뉴 서버 점검'이 매일 07:30에 돌림 — docs/tools.md)
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "dashboard", "out");
const ORDERS = path.join(ROOT, "dashboard", "orders");
const SLOW_MS = 6000;

const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(ROOT, "sales/stores/data.js"), "utf8"), ctx);
const stores = (ctx.window.STORES || []).filter((s) => s.url).map((s) => ({ id: s.id, name: s.name, url: s.url }));
stores.unshift({ id: "qrmenuasia", name: "가게 찾기(첫 화면)", url: "https://qrmenuasia.com" });
const TEST = process.argv.includes("--test"); // 결재 카드 시험: 없는 주소 하나를 넣어 일부러 실패시킨다(카드 id site-test)
if (TEST) stores.push({ id: "zz-test", name: "시험용(없는 가게)", url: "https://zz-test-none.qrmenuasia.com" });

async function hit(url) {
  const t0 = Date.now();
  try {
    const r = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(20000), headers: { "user-agent": "qrmenu-site-check" } });
    const body = await r.text();
    const ms = Date.now() - t0;
    if (!r.ok) return { ok: false, ms, why: `응답 ${r.status}` };
    if (body.length < 300) return { ok: false, ms, why: `내용이 너무 짧음(${body.length}자)` };
    return { ok: true, ms };
  } catch (e) {
    return { ok: false, ms: Date.now() - t0, why: e.name === "TimeoutError" ? "20초 안에 응답 없음" : `접속 실패(${e.cause?.code || e.name})` };
  }
}

async function check(s) {
  let r = await hit(s.url);
  if (!r.ok) r = await hit(s.url); // 순간 끊김은 한 번 더 본다
  return { ...s, ...r, slow: r.ok && r.ms > SLOW_MS };
}

const t0 = Date.now();
const res = [];
for (let i = 0; i < stores.length; i += 8) res.push(...(await Promise.all(stores.slice(i, i + 8).map(check))));
const bad = res.filter((r) => !r.ok);
const slow = res.filter((r) => r.slow);
const now = new Date();
const day = now.toLocaleDateString("sv-SE"); // 2026-12-03
const stamp = now.toLocaleString("sv-SE").slice(0, 16);

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, "site-health.json"), JSON.stringify({ at: stamp, total: res.length, bad, slow, secs: Math.round((Date.now() - t0) / 1000) }, null, 1));
const line = `${stamp} 전체 ${res.length} · 문제 ${bad.length} · 느림 ${slow.length}` + (bad.length ? ` — ${bad.map((b) => `${b.id}(${b.why})`).join(", ")}` : "");
fs.appendFileSync(path.join(OUT, "site-health.log"), line + "\n");
console.log(line);
for (const s of slow) console.log(`  느림: ${s.id} ${s.ms}ms`);

// 결재 카드는 문제가 없어도 만든다(2026-12-04 캡틴 가-1 — 카드가 없으면 점검이 돌았는지 알 수 없었음)
{
  const id = TEST ? "site-test" : "site-" + day.replace(/-/g, "");
  const slowTxt = slow.length ? `\n느린 곳: ${slow.map((s) => s.id).join(", ")}` : "";
  let title, text, approval;
  if (bad.length) {
    const list = bad.map((b) => `- ${b.name} (${b.url}) — ${b.why}`).join("\n");
    title = `서버 점검: ${bad.length}곳 안 열림`;
    text = `서버 점검(${stamp}): 메뉴판 ${res.length}곳 중 ${bad.length}곳이 안 열려요.\n${list}` + slowTxt +
      `\n\n고치려면 지시창에 "○○ 사이트 안 열려, 원인 확인해"라고 보내 주세요. 확인만 했으면 [닫기](토큰 0).`;
    approval = `서버 점검 — ${bad.map((b) => b.id).join(", ")} 안 열림. 확인 후 [닫기]`;
  } else {
    title = `서버 점검: ${res.length}곳 이상 없음`;
    text = `서버 점검(${stamp}): 메뉴판 ${res.length}곳 모두 잘 열려요.` + slowTxt + `\n\n확인했으면 [닫기](토큰 0).`;
    approval = `서버 점검 — ${res.length}곳 이상 없음. 확인 후 [닫기]`;
  }
  const at = Date.now() / 1000;
  const o = { id, title, status: "done", via: "pc", createdAt: at, endedAt: at, turns: [{ by: "system", text, at }], steps: [], last: text, approval };
  fs.mkdirSync(ORDERS, { recursive: true });
  fs.writeFileSync(path.join(ORDERS, id + ".json"), JSON.stringify(o, null, 1));
  console.log("결재함 카드:", id);
}
process.exit(bad.length ? 1 : 0);
