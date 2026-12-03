// 휴대폰 알림 보류(PUSH_ON=false) 시험: 열쇠가 서버에 있어도 꺼져 있어야 한다. 서버는 push-server.cjs(열쇠 있음, 가짜 web-push)
import { chromium } from '../../tools/pw.mjs';
const B='http://localhost:5182',A={'x-admin-key':'test-admin-1','content-type':'application/json'},shop='testshop';
const ok=(n,c,x='')=>{console.log((c?'PASS ':'FAIL ')+n,x);if(!c)process.exitCode=1;};
const j=async r=>({s:r.status,b:await r.json().catch(()=>null)});
const post=(u,b,h=A)=>fetch(B+u,{method:'POST',headers:{'content-type':'application/json',...h},body:JSON.stringify(b)}).then(j);
const spy=()=>fetch('http://localhost:5183/').then(r=>r.json());
await post('/api/kitchen?action=k-set',{shop,patch:{on:true}});
const pin=(await post('/api/kitchen?action=k-pin',{shop})).b.pin, token=(await post('/api/kitchen?action=login',{shop,pin},{})).b.token;
const K={'x-kitchen-token':token};
const s0=await spy(); ok('시험 서버에 VAPID 열쇠가 있음(가짜 열쇠 생성됨)',!!s0.key);
const k=await fetch(B+'/api/kitchen?action=push-key&shop='+shop,{headers:K}).then(j);
ok('(a) 열쇠가 있어도 push-key enabled:false',k.b.enabled===false&&k.b.key==='',JSON.stringify(k.b));
const on=await post('/api/kitchen?action=push-on',{shop,sub:{endpoint:'https://fcm.example.com/send/z1',keys:{p256dh:'B'+'x'.repeat(86),auth:'a'.repeat(22)}},name:'폰',dev:'d1'},K); ok('알림 켜기 요청 503',on.s===503,on.s);
const t=await post('/api/kitchen?action=push-test',{shop},K); ok('알림 시험 503',t.s===503,t.s);
// 접수 → 발송 0건
const tk=(await fetch(`${B}/api/order?shop=${shop}&t=5`).then(j)).b.ticket.tk;
const o=await post('/api/order',{shop,table:'5',tk,items:[{name:'Canh kimchi',sub:'김치찌개',q:1,price:120000}]},{});
await fetch('http://localhost:5183/reset');
const st=await post('/api/kitchen?action=status',{shop,id:o.b.id,status:'cooking',dev:'zz'},K);
const s=await spy(); ok('(b) 접수 성공 + 발송 0건',st.s===200&&s.log.length===0,`status=${st.s} sent=${s.log.length}`);
const br=await chromium.launch(); const p=await br.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(tk=>localStorage.setItem('qk_testshop_token',tk),token);
await p.goto(B+'/kitchen/?shop='+shop); await p.click('#sGo'); await p.click('#hSet'); await p.waitForTimeout(800);
ok('(c) 주방 설정에 알림 줄 안 보임',!(await p.isVisible('#pushRow')),'errs='+errs.length);
await br.close();
