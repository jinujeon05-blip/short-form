// Jinwoo 애니 사무실 모바일·PC 에셋 전용 오프라인 캐시 (Service Worker)
// - /static/office-anime/assets/ 아래 이미지·음성 파일만 휴대폰 전용 보관함(Cache Storage)에 저장
// - 두 번째 접속부터는 네트워크 다운로드 없이 즉시 0ms로 꺼내 표시
// - HTML/JS/CSS/API/MP4는 절대 건드리지 않아 최신 수정과 실시간 데이터에 영향 없음

const CACHE_NAME = 'oa-assets-v1';
const CACHE_EXT_RE = /\.(webp|png|jpe?g|gif|svg|mp3|wav|ogg)$/i;

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(k => k.startsWith('oa-assets-') && k !== CACHE_NAME).map(k => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch { return; }
  if (url.origin !== self.location.origin) return;
  if (!url.pathname.startsWith('/static/office-anime/assets/')) return;
  if (!CACHE_EXT_RE.test(url.pathname)) return;

  event.respondWith(
    caches.open(CACHE_NAME).then(async cache => {
      const hit = await cache.match(req);
      if (hit) return hit;
      const resp = await fetch(req);
      if (resp && resp.status === 200 && resp.type === 'basic') {
        cache.put(req, resp.clone()).catch(() => {});
      }
      return resp;
    })
  );
});
