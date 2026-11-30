// Tạo biểu tượng PNG cho ứng dụng (màn hình chính iPhone, tab trình duyệt) mà không cần thư viện ngoài.
// Hình: nền tối bo góc, chữ thập 4 màu như bàn cờ, ô giữa màu vàng.
//   npm run bieu-tuong

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const GOC = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const RA = path.join(GOC, 'web', 'bieu_tuong');

const crcBang = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = crcBang[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function khoi(loai, du) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(du.length);
  const t = Buffer.concat([Buffer.from(loai), du]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(t));
  return Buffer.concat([len, t, crc]);
}
function png(w, h, mau) {
  const hang = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    hang[y * (w * 4 + 1)] = 0;
    for (let x = 0; x < w; x++) {
      const [r, g, b, a] = mau(x / w, y / h);
      const i = y * (w * 4 + 1) + 1 + x * 4;
      hang[i] = r; hang[i + 1] = g; hang[i + 2] = b; hang[i + 3] = a;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), khoi('IHDR', ihdr), khoi('IDAT', zlib.deflateSync(hang)), khoi('IEND', Buffer.alloc(0))]);
}

const NEN = [31, 42, 55, 255];
const MAU = [[217, 58, 58], [47, 111, 214], [224, 160, 25], [46, 158, 79]];
function ve(u, v, boGoc) {
  // Nền bo góc (iOS tự bo góc, nên bản 180 để vuông).
  if (boGoc) {
    const r = 0.18, dx = Math.max(r - u, u - (1 - r), 0), dy = Math.max(r - v, v - (1 - r), 0);
    if (dx * dx + dy * dy > r * r) return [0, 0, 0, 0];
  }
  const x = (u - 0.1) / 0.8, y = (v - 0.1) / 0.8; // lưới 15 × 15 trong khung 80%
  if (x < 0 || x >= 1 || y < 0 || y >= 1) return NEN;
  const c = Math.floor(x * 15), h = Math.floor(y * 15);
  const trongNhanhDoc = c >= 6 && c <= 8, trongNhanhNgang = h >= 6 && h <= 8;
  if (!(trongNhanhDoc || trongNhanhNgang)) return NEN;
  if (c === 7 && h === 7) return [245, 179, 1, 255];
  if (c === 7 && h < 7) return [...MAU[0], 255];
  if (h === 7 && c < 7) return [...MAU[1], 255];
  if (c === 7 && h > 7) return [...MAU[2], 255];
  if (h === 7 && c > 7) return [...MAU[3], 255];
  return [244, 241, 234, 255];
}

fs.mkdirSync(RA, { recursive: true });
for (const [co, boGoc] of [[180, false], [192, true], [512, true]]) {
  fs.writeFileSync(path.join(RA, `bieu_tuong_${co}.png`), png(co, co, (u, v) => ve(u, v, boGoc)));
}
console.log('Đã tạo biểu tượng trong', RA);
