// 손님 화면이 menu.js 바로 뒤에서 불러오는 스크립트. 점주가 고친 메뉴가 있으면 window.MENU 를 바꿔 끼우고, 없으면 아무것도 안 한다.
// 사진(메뉴 항목 옆 작은 사진)도 여기서 붙인다. 실패해도 손님 화면은 기본 menu.js 로 그대로 나온다.
const L = require('./_lib');
const S = require('./_store');
const M = require('./_menu');

const RUNTIME = `(function(){var M=window.MENU;if(!M)return;var SO={ko:'품절',vi:'Hết món',en:'Sold out',zh:'售罄',ja:'売り切れ'};var st=document.createElement('style');st.textContent='.qm-photo{float:right;width:84px;height:84px;object-fit:cover;border-radius:12px;margin:2px 0 6px 10px;cursor:zoom-in;background:rgba(128,128,128,.15)}#menu li::after{content:"";display:block;clear:both}.qm-zoom{position:fixed;inset:0;z-index:2147483000;display:none;place-items:center;padding:16px;background:rgba(15,15,15,.88);cursor:zoom-out}.qm-zoom.show{display:grid}.qm-zoom figure{margin:0;max-width:640px;width:100%}.qm-zoom img{width:100%;max-height:78vh;object-fit:contain;border-radius:16px;display:block;background:#fff}.qm-zoom figcaption{margin-top:10px;text-align:center;font:800 16px/1.4 system-ui,sans-serif;color:#fff}.qm-soldout{opacity:.45}.qm-soldout .qm-so{display:inline-block;margin-left:6px;padding:1px 7px;border-radius:999px;background:#e03131;color:#fff;font:700 11px/1.6 system-ui,sans-serif;vertical-align:middle}';document.head.appendChild(st);function apply(){var lg=(document.documentElement.lang||'').toLowerCase().split('-')[0],soTxt=SO[lg]||SO.en,secs=document.querySelectorAll('#menu > section');for(var i=0;i<secs.length;i++){var cat=M[i];if(!cat||!cat.items)continue;var lis=secs[i].querySelectorAll(':scope > ul > li');for(var j=0;j<lis.length;j++){var it=cat.items[j],li=lis[j];if(!it)continue;if(it.soldOut){if(!li.classList.contains('qm-soldout'))li.classList.add('qm-soldout');var so=li.querySelector('.qm-so');if(!so){so=document.createElement('span');so.className='qm-so';so.textContent=soTxt;var b=li.querySelector('.row b, b');if(b&&b.parentNode)b.parentNode.insertBefore(so,b.nextSibling);else li.appendChild(so)}else if(so.textContent!==soTxt)so.textContent=soTxt}if(!it.photo||li.querySelector('img'))continue;var im=document.createElement('img');im.className='qm-photo';im.loading='lazy';im.alt='';im.src=it.photo;im.tabIndex=0;li.insertBefore(im,li.firstChild)}}}var z,zi,zc;function open(im){if(!z){z=document.createElement('div');z.className='qm-zoom';z.innerHTML='<figure><img alt=""><figcaption></figcaption></figure>';document.body.appendChild(z);zi=z.querySelector('img');zc=z.querySelector('figcaption');z.addEventListener('click',function(){z.classList.remove('show')})}var li=im.closest('li'),b=li&&li.querySelector('.row b, b');zi.src=im.currentSrc||im.src;zc.textContent=b?b.textContent:'';z.classList.add('show')}document.addEventListener('click',function(e){var t=e.target;if(t&&t.classList&&t.classList.contains('qm-photo'))open(t)});document.addEventListener('keydown',function(e){if(e.key==='Escape'&&z)z.classList.remove('show');if(e.key==='Enter'&&e.target&&e.target.classList&&e.target.classList.contains('qm-photo'))open(e.target)});document.addEventListener('DOMContentLoaded',function(){var m=document.getElementById('menu');if(!m)return;apply();new MutationObserver(apply).observe(m,{childList:true,subtree:true})})})();`;

module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=15, stale-while-revalidate=300');
  res.setHeader('Access-Control-Allow-Origin', '*');
  const shop = String(req.query.shop || '');
  if (!L.validShop(shop)) return res.status(200).send('/* - */');
  try {
    // 단골 적립·오늘의 할인 배너(2026-11-17): 켜진 가게만 설정을 붙이고 /loyal-rt.js 를 불러온다. 실패해도 메뉴판은 그대로.
    let loyal = '';
    try {
      const Y = require('./loyal'), c = Y.publicCfg(await Y.readCfg(shop));
      if (c.on || c.banner) loyal = `window.QM_LOYAL=Object.assign(${JSON.stringify({ shop, ...c }).replace(/</g, '\\u003c').replace(new RegExp('[\\u2028\\u2029]', 'g'), '')},{base:new URL(document.currentScript.src).origin});(function(){var s=document.createElement('script');s.src=window.QM_LOYAL.base+'/loyal-rt.js?v=1';s.async=true;document.head.appendChild(s)})();`;
    } catch (e) { console.error('override loyal 실패', shop, e && e.message); }
    // 시크릿 고객 소리함(2026-11-18): 켜진 가게만 /voice-rt.js 를 불러온다
    try {
      const v = await require('./loyal').readVoice(shop);
      if (v.on) loyal += `window.QM_VOICE=Object.assign(${JSON.stringify({ shop, review: v.review }).replace(/</g, '\\u003c').replace(new RegExp('[\\u2028\\u2029]', 'g'), '')},{base:new URL(document.currentScript.src).origin});(function(){var s=document.createElement('script');s.src=window.QM_VOICE.base+'/voice-rt.js?v=1';s.async=true;document.head.appendChild(s)})();`;
    } catch (e) { console.error('override voice 실패', shop, e && e.message); }
    // QR메뉴 운영자 팝업(2026-12-02): 켜진 가게만 /popup-rt.js 를 불러온다(기본값: 가게 찾기용만 켜짐)
    try {
      const PP = require('./_popup');
      // 꺼진 가게(정식 가게 등)도 주소 끝에 ?owner=1 을 붙여 열면 영업용 팝업만 뜬다(2026-12-02 캡틴)
      const popOn = await PP.isOn(shop);
      const popJs = `window.QM_POPUP={shop:${JSON.stringify(shop)},design:${JSON.stringify(await PP.designOf(shop))},msg:${JSON.stringify(await PP.msgOf(shop))},base:new URL(document.currentScript.src).origin};(function(){var s=document.createElement('script');s.src=window.QM_POPUP.base+'/popup-rt.js?v=6';s.async=true;document.head.appendChild(s)})();`;
      loyal += popOn ? popJs : `if(/[?&]owner=1(&|$)/.test(location.search)){${popJs}}`;
    } catch (e) { console.error('override popup 실패', shop, e && e.message); }
    const doc = await S.getJson(`menu/${shop}.json`);
    if (!doc || !Array.isArray(doc.menu)) return res.status(200).send(loyal || '/* default */');
    if (!doc.v) { try { const d = await M.loadDefault(shop); doc.menu = M.restoreFromDefault(doc.menu, d.menu); } catch {} } // 예전 저장본 복구
    const info = doc.info || {};
    const safe = (o) => JSON.stringify(o).replace(/</g, '\\u003c').replace(new RegExp('[\\u2028\\u2029]', 'g'), '');
    return res.status(200).send(`window.MENU=${safe(doc.menu)};window.RESTAURANT=Object.assign(window.RESTAURANT||{},${safe(info)});${RUNTIME}${loyal}`);
  } catch (e) {
    console.error('override 실패', shop, e && e.message);
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=5');
    return res.status(200).send('/* error */');
  }
};
