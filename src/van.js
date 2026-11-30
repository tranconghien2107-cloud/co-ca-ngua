// Chạy một ván từ đầu đến cuối, ghi lại mọi lần gieo và nước đi để xem lại và phân tích.

import { LUAT } from './luat.config.js';
import { taoVanMoi, nuocHopLe, apDung, chonNguoiDiTruoc, kiemTraBatBien } from './engine.js';

/**
 * @param {object} o
 * @param {{gieo: () => number[]}} o.xucXac
 * @param {(tt, g, ds) => number} o.chonNuoc  trả về chỉ số nước trong ds (chỉ gọi khi có >= 2 nước)
 * @param {number} [o.gioiHanGieo]  chỉ dùng trong kiểm thử để phát hiện treo; luật không giới hạn số lượt
 * @param {boolean} [o.kiemTra]     kiểm tra bất biến sau mỗi nước
 */
export function choiVan({ xucXac, chonNuoc, gioiHanGieo = Infinity, kiemTra = false, L = LUAT }) {
  const { doi, lich } = chonNguoiDiTruoc(xucXac, L);
  let tt = taoVanMoi(doi, L);
  const nhatKy = { phienBanLuat: L.phienBan, gieoDiTruoc: lich.map((v) => v.map((x) => [x.doi, x.g])), diTruoc: doi, buoc: [] };
  let soGieo = 0;
  while (tt.thang === null) {
    if (++soGieo > gioiHanGieo) throw new Error(`Ván vượt ${gioiHanGieo} lần gieo (nghi treo)`);
    const g = xucXac.gieo();
    const ds = nuocHopLe(tt, g, L);
    const i = ds.length === 1 ? 0 : chonNuoc(tt, g, ds);
    if (!(i >= 0 && i < ds.length)) throw new Error('Chọn nước ngoài danh sách');
    nhatKy.buoc.push([tt.luot, g[0], g[1], i]);
    tt = apDung(tt, g, ds[i], L).tt;
    if (kiemTra) kiemTraBatBien(tt, L);
  }
  return { tt, soGieo, nhatKy };
}

/** Phát lại ván từ nhật ký. Ném lỗi nếu nhật ký không khớp luật hiện tại. */
export function phatLai(nhatKy, L = LUAT) {
  let tt = taoVanMoi(nhatKy.diTruoc, L);
  for (const [doi, a, b, i] of nhatKy.buoc) {
    if (tt.luot !== doi) throw new Error('Nhật ký sai lượt');
    const ds = nuocHopLe(tt, [a, b], L);
    if (!(i < ds.length)) throw new Error('Nhật ký có nước không còn hợp lệ');
    tt = apDung(tt, [a, b], ds[i], L).tt;
  }
  return tt;
}
