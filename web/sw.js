// Service worker: cho ứng dụng chạy khi không có mạng. Mạng có thì luôn lấy bản mới (và cập nhật bộ nhớ đệm);
// mất mạng thì dùng bản đã lưu.

const BO_NHO = 'co-ca-ngua-v21';
const TEP = [
  './', './index.html', './app.css', './app.js', './ban_co.js', './dieu_khien.js', './kho.js', './phan_tich_nen.js', './worker.js', './ve.js', './tu_dong.js', './am_thanh.js',
  './manifest.webmanifest', './bieu_tuong/bieu_tuong_180.png', './bieu_tuong/bieu_tuong_192.png', './bieu_tuong/bieu_tuong_512.png',
  '../src/engine.js', '../src/luat.config.js', '../src/rng.js', '../src/may.js', '../src/phan_tich.js', '../src/rui_ro.js',
  '../src/giai_thich.js', '../src/the_co.js', '../src/tri_thuc.js', '../src/may_mo_rong.js', '../src/nao.js', '../src/hieu_ung_co.js', '../src/am_thanh_nuoc.js', '../src/may_suy_nghi.js', '../tri_thuc/MEO_UU_TIEN.md', '../tri_thuc/phien_ban.json',
];

self.addEventListener('install', (e) => {
  // Tải sẵn cả tệp máy mạnh nhất (tên đọc từ phien_ban.json), để lần đầu mở mà mất mạng vẫn có đúng máy (KĐ5-06).
  const taiMay = (c) =>
    fetch('../tri_thuc/phien_ban.json')
      .then((r) => r.json())
      .then((pb) => c.add(`../tri_thuc/may_choi/${pb.mayManhNhat}.json`))
      .catch(() => {});
  e.waitUntil(caches.open(BO_NHO).then((c) => c.addAll(TEP).then(() => taiMay(c))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((ds) => Promise.all(ds.filter((k) => k !== BO_NHO).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request)
      .then((r) => {
        if (r.ok) {
          const ban = r.clone();
          caches.open(BO_NHO).then((c) => c.put(e.request, ban));
        }
        return r;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
