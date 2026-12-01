// Dựng máy mô phỏng người thật từ các ván chủ dự án tự chơi (YEU_CAU.md mục 3.D).
//
// Mỗi lần người chơi phải chọn (có từ 2 nước trở lên) là một dữ kiện: các nước có thể đi, mỗi nước một bộ yếu tố
// (dacTrung trong may.js), và nước người đã chọn. Mô hình: người chọn nước i với khả năng tỉ lệ exp(w · f_i).
// Tìm w làm cho các lựa chọn thật có khả năng cao nhất (hồi quy logistic nhiều lựa chọn, có phạt trọng số lớn).
// Trọng số tìm được dùng luôn làm máy chơi (máy chọn nước có w · f lớn nhất), tức là máy chơi giống người nhất.

import { LUAT } from './luat.config.js';
import { apDung } from './engine.js';
import { dacTrung, YEU_TO } from './may.js';

export const TEN_YEU_TO = Object.keys(YEU_TO);
const CAN_TAT_CA = Object.fromEntries(TEN_YEU_TO.map((k) => [k, 1]));

/** Vector yếu tố của từng nước trong ds. */
export function vectoNuoc(tt, g, ds, L = LUAT) {
  return ds.map((n) => {
    const f = dacTrung(tt, apDung(tt, g, n, L).tt, tt.luot, CAN_TAT_CA, L);
    return TEN_YEU_TO.map((k) => f[k] ?? 0);
  });
}

/**
 * Lấy dữ kiện từ các bản ghi ván (định dạng của web/dieu_khien.js), chỉ các nước của vị trí "nguoi".
 * phatLai: hàm phát lại bản ghi -> { cacBuoc: [{ tt, g, ds, i }] } (truyền vào để module này không phụ thuộc web/).
 */
export function layDuKien(cacBanGhi, phatLai, L = LUAT) {
  const ra = [];
  for (const ghi of cacBanGhi) {
    if (ghi.phienBanLuat && ghi.phienBanLuat !== L.phienBan) continue; // không trộn luật khác
    let cacBuoc;
    try {
      cacBuoc = phatLai(ghi, L).cacBuoc;
    } catch {
      continue;
    }
    for (const b of cacBuoc) {
      if (b.ds.length < 2 || ghi.vaiTro?.[b.tt.luot] !== 'nguoi') continue;
      ra.push({ f: vectoNuoc(b.tt, b.g, b.ds, L), chon: b.i });
    }
  }
  return ra;
}

/**
 * Tìm trọng số. Các yếu tố được chuẩn hoá (chia độ lệch chuẩn) khi tối ưu rồi đổi lại thang gốc.
 * @returns {{ trongSo: object, trungKhop: number, logLik: number }}
 */
export function hocTrongSo(duKien, { vong = 400, buoc = 0.5, phat = 0.01 } = {}) {
  const K = TEN_YEU_TO.length;
  // Độ lệch chuẩn từng yếu tố (trên mọi nước), để chuẩn hoá.
  const tong = Array(K).fill(0), tongBP = Array(K).fill(0);
  let dem = 0;
  for (const d of duKien) for (const v of d.f) { v.forEach((x, k) => { tong[k] += x; tongBP[k] += x * x; }); dem++; }
  const dl = tong.map((t, k) => { const tb = t / dem; const ps = tongBP[k] / dem - tb * tb; return ps > 1e-12 ? Math.sqrt(ps) : 0; });
  const w = Array(K).fill(0);
  const diem = (v) => v.reduce((a, x, k) => a + (dl[k] ? (w[k] * x) / dl[k] : 0), 0);
  for (let it = 0; it < vong; it++) {
    const grad = Array(K).fill(0);
    for (const d of duKien) {
      const s = d.f.map(diem);
      const m = Math.max(...s);
      const e = s.map((x) => Math.exp(x - m));
      const z = e.reduce((a, b) => a + b, 0);
      d.f.forEach((v, i) => {
        const p = e[i] / z;
        const he = (i === d.chon ? 1 : 0) - p;
        v.forEach((x, k) => { if (dl[k]) grad[k] += (he * x) / dl[k]; });
      });
    }
    for (let k = 0; k < K; k++) w[k] += (buoc * (grad[k] / duKien.length - phat * w[k]));
  }
  let trung = 0, logLik = 0;
  for (const d of duKien) {
    const s = d.f.map(diem);
    const m = Math.max(...s);
    const z = s.reduce((a, x) => a + Math.exp(x - m), 0);
    logLik += s[d.chon] - m - Math.log(z);
    if (s.indexOf(m) === d.chon) trung++;
  }
  const trongSo = {};
  TEN_YEU_TO.forEach((k, i) => { if (dl[i] && Math.abs(w[i] / dl[i]) > 1e-6) trongSo[k] = +(w[i] / dl[i]).toFixed(4); });
  if (!trongSo.co) trongSo.co = 1e-4; // máy chơi luôn cần một chút "thích cỏ"
  return { trongSo, trungKhop: duKien.length ? trung / duKien.length : 0, logLik, soDuKien: duKien.length };
}

/** Tỉ lệ nước của một máy trùng với nước người đã chọn. */
export function tiLeTrung(duKien, trongSo) {
  if (!duKien.length) return 0;
  let trung = 0;
  for (const d of duKien) {
    const s = d.f.map((v) => v.reduce((a, x, k) => a + (trongSo[TEN_YEU_TO[k]] || 0) * x, 0));
    if (s.indexOf(Math.max(...s)) === d.chon) trung++;
  }
  return trung / duKien.length;
}
