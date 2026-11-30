// Tiện ích dựng thế cờ cho kiểm thử. Mọi vị trí đều theo "bước" của từng đội,
// trừ hàm diche() đặt ngựa địch theo toạ độ bước của đội Đỏ (đội 0) cho dễ đọc.

import { CHUONG, taoVanMoi, doiBuoc, nuocHopLe, apDung, nac } from '../src/engine.js';

export const DO = 0, XANH = 1, VANG = 2, LUC = 3;
export { CHUONG, nac };

/** Dựng thế cờ. ngua: {doi: [vị trí...]} thiếu thì coi như ngựa còn ở chuồng. */
export function the({ luot = DO, ngua = {}, thau = null, co } = {}) {
  const tt = taoVanMoi(luot);
  for (const [d, ds] of Object.entries(ngua)) {
    ds.forEach((p, h) => (tt.ngua[+d][h] = p));
  }
  tt.thau = thau;
  if (co) tt.co = co.slice();
  return tt;
}

/** Vị trí (bước của đội doiDich) của ô đang là bước `buocCuaDo` của đội Đỏ. */
export const dich = (doiDich, buocCuaDo) => doiBuoc(DO, buocCuaDo, doiDich);

/** Danh sách nước dạng chuỗi ngắn, sắp xếp để so sánh không phụ thuộc thứ tự. */
export function tomTat(ds) {
  return ds
    .map((n) => {
      if (n.loai === 'da') return 'da:' + n.buoc.map((b) => `${b.ngua}:${b.tu}>${b.den}`).join(',');
      if (n.loai === 'raQuan') return `raQuan:${n.ngua}`;
      if (n.loai === 'boLuot') return 'boLuot';
      return `${n.loai}:${n.ngua}:${n.tu}>${n.den}${n.motNua ? ':nua' : ''}`;
    })
    .sort();
}

export function nuoc(tt, g) {
  return nuocHopLe(tt, g);
}

/** Tìm nước theo mô tả tomTat rồi áp dụng. */
export function di(tt, g, moTa) {
  const ds = nuocHopLe(tt, g);
  const t = tomTat(ds.map((x) => x).slice());
  const i = ds.findIndex((n) => tomTat([n])[0] === moTa);
  if (i < 0) throw new Error(`Không có nước "${moTa}". Có: ${t.join(' | ')}`);
  return apDung(tt, g, ds[i]);
}

/** Đưa toàn bộ ngựa còn lại của các đội không nhắc tới về chuồng: mặc định của the(). */
export const chuong = (n) => Array(n).fill(CHUONG);
