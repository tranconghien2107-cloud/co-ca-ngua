// Hình học bàn cờ: lưới 15 × 15 ô hình chữ thập, mỗi nhánh rộng 3 ô.
//   - Đường vòng 56 ô chạy ngược chiều kim đồng hồ quanh hình chữ thập: mỗi nhánh có 6 ô cột trái, 1 ô đầu nhánh,
//     6 ô cột phải, cộng 1 ô góc trong chỗ hai nhánh gặp nhau (đi tới ô thứ 6 rồi rẽ vuông góc). 4 × 14 = 56 ô.
//   - Ô đầu nhánh là tâm của một đội (bước 55); ô kế tiếp theo chiều đi là ô ra quân của đội đó (bước 0).
//   - Chuồng đích 6 nấc là cột giữa của nhánh, từ đầu nhánh đi vào giữa bàn (nấc 6 sát ô giữa có cúp).
//   - Chuồng xuất phát là ô vuông 6 × 6 ở góc, ngay cạnh ô ra quân của đội.
// Không phụ thuộc DOM, dùng chung cho vẽ và kiểm thử.

import { LUAT } from '../src/luat.config.js';
import { oTuyetDoi, TAM } from '../src/engine.js';

export const KICH_THUOC = 15;
export const MAU_DOI = Object.freeze(['#d93a3a', '#2f6fd6', '#e0a019', '#2e9e4f']);
export const MAU_NHAT = Object.freeze(['#fbe3e3', '#e1ebfb', '#fbf0d6', '#ddf2e3']);

// Quay một điểm (hàng, cột) quanh tâm lưới 90° ngược chiều kim đồng hồ, k lần.
function quay([h, c], k) {
  let r = [h, c];
  for (let i = 0; i < k; i++) r = [KICH_THUOC - 1 - r[1], r[0]];
  return r;
}

// 14 ô của đoạn đường thuộc nhánh trên (đội 0), bắt đầu từ ô ra quân, theo chiều đi ngược chiều kim đồng hồ.
// Nhánh trên: hàng 0..5, cột 6..8. Đầu nhánh (tâm đội 0) là (0, 7); ô ra quân đội 0 là (0, 6).
const DOAN_DOI_0 = [
  [0, 6], [1, 6], [2, 6], [3, 6], [4, 6], [5, 6], // cột trái nhánh trên, đi xuống
  [6, 6], // ô góc: ô góc trong của hình chữ thập, nên đường đi rẽ vuông góc liền mạch
  [6, 5], [6, 4], [6, 3], [6, 2], [6, 1], [6, 0], // hàng trên nhánh trái, đi sang trái
  [7, 0], // đầu nhánh trái (tâm đội 1)
];

/** Toạ độ (hàng, cột) của ô tuyệt đối 0..55 trên đường vòng. Ô tuyệt đối 14d là ô ra quân đội d. */
export const O_DUONG = (() => {
  const ds = [];
  for (let d = 0; d < 4; d++) for (const o of DOAN_DOI_0) ds.push(quay(o, d));
  return ds;
})();

/** Toạ độ nấc k (1..6) của đội d. Đội 0: cột 7, hàng 1..6. */
export function oNac(d, k) {
  return quay([k, 7], d);
}

/** Ô giữa bàn (cúp). */
export const O_GIUA = [7, 7];

export const CO_CHUONG = 6;

/** Góc trên trái của chuồng xuất phát 6 × 6 của đội d (đội 0 ở góc trên trái). */
export function gocChuong(d) {
  const [h, c] = quay([0, 0], d);
  const [h2, c2] = quay([CO_CHUONG - 1, CO_CHUONG - 1], d);
  return [Math.min(h, h2), Math.min(c, c2)];
}

/**
 * 4 chỗ đứng trong chuồng xuất phát của đội d, xếp một hàng ngang ở đáy chuồng (toạ độ thực, cùng hệ với ô:
 * vẽ ở (cột + 0,5, hàng + 0,5)). Phần trên của chuồng để trống cho tên đội và xúc xắc.
 */
export function choTrongChuong(d) {
  const [h, c] = gocChuong(d);
  return [0, 1, 2, 3].map((i) => [h + 4.45, c + 0.4 + i * 1.4]);
}

/** Ô (hàng, cột) của vị trí p (bước của đội d). Ngựa trong chuồng dùng chỗ đứng thứ i. */
export function toaDo(d, p, iTrongChuong = 0, L = LUAT) {
  if (p < 0) return choTrongChuong(d)[iTrongChuong % 4];
  if (p <= TAM) return O_DUONG[oTuyetDoi(d, p, L)];
  return oNac(d, p - TAM);
}

/** Tìm vị trí (bước của đội d) ứng với ô (hàng, cột), dùng khi chạm hoặc thả ngựa. null nếu không hợp lệ cho đội d. */
export function viTriTuO(d, h, c, L = LUAT) {
  for (let k = 1; k <= L.soNacChuong; k++) {
    const [a, b] = oNac(d, k);
    if (a === h && b === c) return TAM + k;
  }
  const i = O_DUONG.findIndex(([a, b]) => a === h && b === c);
  if (i >= 0) return (i - 14 * d + 56 * 4) % 56;
  const [gh, gc] = gocChuong(d);
  if (h >= gh && h < gh + CO_CHUONG && c >= gc && c < gc + CO_CHUONG) return -1;
  return null;
}
