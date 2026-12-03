// 가게 사이트가 실제로 열리는지 보기(읽기만). 대시보드 AI는 curl 이 막혀 있어서 이 도구로만 인터넷 확인을 한다.
// 2026-12-03 캡틴 가-1: 진미식당 QR 확인 때 curl·node 인터넷 명령이 4번 막혀 왕복만 늘고(약 18만 토큰) 사이트는 못 봤다.
// 사용: node tools/site-check.mjs <가게id> [경로 ...]   예) node tools/site-check.mjs jinmi (첫 화면·menu.js)  /  node tools/site-check.mjs jinmi index.html order.js (경로는 / 없이 — Git Bash 가 / 를 C:/Program Files/Git/ 로 바꾼다)
// 주소는 https://<가게id>.qrmenuasia.com 으로 고정(다른 사이트는 못 연다). GET 만 한다.
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const [id, ...paths] = process.argv.slice(2);
if (!id || !/^[a-z0-9][a-z0-9-]{0,40}$/.test(id)) {
  console.error("사용: node tools/site-check.mjs <가게id> [경로 ...] (가게id 는 영문 소문자·숫자·-)");
  process.exit(2);
}
const base = `https://${id}.qrmenuasia.com`;
const list = (paths.length ? paths : ["/", "/menu.js"]).map((p) => {
  if (/^[a-z]+:|\/\/|\.\./i.test(p)) { console.error("경로만 적으세요(다른 주소·..은 안 됨):", p); process.exit(2); }
  return "/" + p.replace(/^\/+/, "");
});

let bad = 0;
for (const p of list) {
  const t0 = Date.now();
  try {
    const r = await fetch(base + p, { redirect: "follow", signal: AbortSignal.timeout(15000), headers: { "user-agent": "qrmenu-site-check" } });
    const body = Buffer.from(await r.arrayBuffer());
    const moved = r.url !== base + p ? ` → ${r.url}` : "";
    console.log(`${r.ok ? "OK " : "!! "} ${r.status} ${p}  ${Date.now() - t0}ms ${body.length}B${moved}`);
    if (!r.ok) bad++;
  } catch (e) {
    console.log(`!!  실패 ${p}  ${Date.now() - t0}ms ${e.cause?.code || e.name}: ${String(e.message).slice(0, 120)}`);
    bad++;
  }
}

// QR 그림이 이 주소를 가리키는지(파일이 있으면): qr-check.py 가 하는 해독은 아니고, 카드에 적힌 주소만 본다
const card = path.join(ROOT, "restaurants", id, "print", "table-card.html");
if (existsSync(card)) {
  const urls = [...new Set(readFileSync(card, "utf8").match(/https?:\/\/[a-z0-9.-]*qrmenuasia\.com[^\s"'<)]*/gi) || [])];
  console.log(`카드 주소: ${urls.join(", ") || "(없음)"}${urls.some((u) => u.startsWith(base)) ? "" : "  !! 가게 주소와 다름"}`);
}
process.exit(bad ? 1 : 0);
