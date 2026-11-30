// Máy chủ tĩnh nhỏ để chạy giao diện trên máy tính (không cần cài thêm gì):
//   npm run web            rồi mở http://localhost:8080/web/
// Điện thoại cùng mạng Wi-Fi mở được bằng địa chỉ IP của máy tính, ví dụ http://192.168.1.10:8080/web/
// (chế độ ngoại tuyến và "Thêm vào Màn hình chính" trên iPhone cần https, tức là khi đã đưa lên mạng).

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const GOC = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const CONG = +(process.argv[2] || process.env.PORT || 8080);
const KIEU = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.md': 'text/markdown; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
};

http
  .createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p === '/') {
      res.writeHead(302, { Location: '/web/' });
      return res.end();
    }
    if (p.endsWith('/')) p += 'index.html';
    const f = path.normalize(path.join(GOC, p));
    if (!f.startsWith(GOC) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Không tìm thấy');
    }
    res.writeHead(200, { 'Content-Type': KIEU[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    fs.createReadStream(f).pipe(res);
  })
  .listen(CONG, () => console.log(`Mở http://localhost:${CONG}/web/`));
