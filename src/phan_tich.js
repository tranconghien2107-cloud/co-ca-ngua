// Bộ phân tích: cỏ kỳ vọng của cả ván cho từng nước hợp lệ, tính bằng mô phỏng chơi tiếp đến hết ván.
// Không phụ thuộc Node, dùng được trong trình duyệt (Web Worker) và script nhiều luồng.
//
// Cách tính: với nước i và lần mô phỏng j, áp dụng nước i rồi để máy chơi tiếp đến hết ván với xúc xắc
// seed (seed + j). Mọi nước dùng chung dãy xúc xắc cho cùng j (số ngẫu nhiên chung), nên chênh lệch giữa hai
// nước ít nhiễu hơn nhiều so với chạy độc lập. Giá trị một lần mô phỏng = cỏ cuối ván của đội đang đi.

import { LUAT } from './luat.config.js';
import { nuocHopLe, apDung, saoChep } from './engine.js';
import { XucXacSeed } from './rng.js';
import { MAY_V001 } from './may.js';
import { taoChonNuocMay } from './may_mo_rong.js';

/** Chênh dưới mức này (cỏ) thì luôn coi là ngang nhau (chủ dự án chốt 30/11/2026, YEU_CAU.md mục 3.C.1). */
export const NGUONG_NGANG = 0.5;

/** Các khoản cỏ dùng để giải thích "dài hạn": cỏ cuối ván = cỏ hiện tại + tổng các khoản. */
export const KHOAN = Object.freeze(['daDuoc', 'biDa', 'thau', 'moc', 'sap1', 'ketThuc']);
export const TEN_KHOAN = Object.freeze({
  daDuoc: 'đá được ngựa địch',
  biDa: 'bị đá',
  thau: 'Thầu',
  moc: 'đối kháng mốc 6, 5, 4',
  sap1: 'sập 1',
  ketThuc: 'thắng thua cuối ván',
});

function khoanCua(lyDo) {
  if (lyDo === 'da') return 'da';
  if (lyDo === 'thau' || lyDo === 'thauMotQuan') return 'thau';
  if (lyDo.startsWith('moc')) return 'moc';
  if (lyDo === 'sap1') return 'sap1';
  return 'ketThuc'; // chay, thuaHang*
}

/** Cộng các khoản cỏ của đội `doi` từ danh sách sự kiện vào mảng kq (theo thứ tự KHOAN). */
export function congKhoan(suKien, doi, kq) {
  for (const s of suKien) {
    if (s.loai !== 'co') continue;
    let k = khoanCua(s.lyDo);
    let gt;
    if (s.den === doi) gt = s.co;
    else if (s.tu === doi) gt = -s.co;
    else continue;
    if (k === 'da') k = gt > 0 ? 'daDuoc' : 'biDa';
    kq[KHOAN.indexOf(k)] += gt;
  }
}

/** Chơi tiếp từ tt đến hết ván. Trả về { tt, khoan } với khoan là các khoản cỏ của đội `doi` phát sinh. */
export function choiTiep(tt, doi, xucXac, chonNuoc, L = LUAT, gioiHanGieo = 1_000_000) {
  const khoan = new Float64Array(KHOAN.length);
  let soGieo = 0;
  while (tt.thang === null) {
    if (++soGieo > gioiHanGieo) throw new Error('Mô phỏng vượt giới hạn gieo (nghi treo)');
    const g = xucXac.gieo();
    const ds = nuocHopLe(tt, g, L);
    const i = ds.length === 1 ? 0 : chonNuoc(tt, g, ds);
    const r = apDung(tt, g, ds[i], L);
    congKhoan(r.suKien, doi, khoan);
    tt = r.tt;
  }
  return { tt, khoan };
}

/**
 * Số liệu thô của một đợt mô phỏng, cộng dồn được (mọi trường là tổng).
 *   n          số lần mô phỏng mỗi nước
 *   tong[i]    tổng cỏ cuối ván khi đi nước i
 *   tongBP[i]  tổng bình phương
 *   hieuBP[i][k] tổng bình phương của (giá trị nước i − giá trị nước k) trên cùng j
 *   thang[i]   số lần đội đang đi thắng (chỉ dùng bên trong, không hiển thị)
 *   khoan[i][c] tổng khoản cỏ c (gồm cả khoản phát sinh ngay trong nước i)
 */
export function soLieuRong(soNuoc) {
  const m = () => Array.from({ length: soNuoc }, () => 0);
  return {
    n: 0,
    tong: m(),
    tongBP: m(),
    hieuBP: Array.from({ length: soNuoc }, m),
    thang: m(),
    khoan: Array.from({ length: soNuoc }, () => Array(KHOAN.length).fill(0)),
  };
}

export function gopSoLieu(a, b) {
  a.n += b.n;
  for (let i = 0; i < a.tong.length; i++) {
    a.tong[i] += b.tong[i];
    a.tongBP[i] += b.tongBP[i];
    a.thang[i] += b.thang[i];
    for (let k = 0; k < a.tong.length; k++) a.hieuBP[i][k] += b.hieuBP[i][k];
    for (let c = 0; c < KHOAN.length; c++) a.khoan[i][c] += b.khoan[i][c];
  }
  return a;
}

/**
 * Mô phỏng các lần j trong [tu, den) cho mọi nước trong ds.
 * @param {object} tt  thế cờ (đến lượt đội tt.luot)
 * @param {number[]} g cú gieo
 * @param {object[]} ds danh sách nước (từ nuocHopLe)
 * @param {object} o  { seed, tu, den, may }
 */
export function moPhongNuoc(tt, g, ds, { seed, tu, den, may = MAY_V001, L = LUAT }) {
  const doi = tt.luot;
  const chon = taoChonNuocMay(may, L);
  const sl = soLieuRong(ds.length);
  const sauNuoc = ds.map((n) => apDung(tt, g, n, L));
  const gt = new Float64Array(ds.length);
  for (let j = tu; j < den; j++) {
    for (let i = 0; i < ds.length; i++) {
      const khoan = new Float64Array(KHOAN.length);
      congKhoan(sauNuoc[i].suKien, doi, khoan);
      const xx = new XucXacSeed((seed + j) >>> 0);
      const kq = choiTiep(saoChep(sauNuoc[i].tt), doi, xx, chon, L);
      gt[i] = kq.tt.co[doi];
      sl.tong[i] += gt[i];
      sl.tongBP[i] += gt[i] * gt[i];
      if (kq.tt.thang === doi) sl.thang[i]++;
      for (let c = 0; c < KHOAN.length; c++) sl.khoan[i][c] += khoan[c] + kq.khoan[c];
    }
    for (let i = 0; i < ds.length; i++) for (let k = 0; k < ds.length; k++) sl.hieuBP[i][k] += (gt[i] - gt[k]) ** 2;
    sl.n++;
  }
  return sl;
}

/**
 * Tổng hợp số liệu thành bảng xếp hạng. Mỗi nước:
 *   coKyVong, saiSo (nửa khoảng tin cậy 95%), chenhSoVoiTot, ngangVoiTot (chênh nhỏ hơn sai số của hiệu),
 *   tiLeThang (chỉ dùng bên trong), khoanTB (trung bình từng khoản cỏ).
 * Trả về danh sách đã sắp xếp từ tốt nhất.
 */
export function tongHop(sl, ds) {
  const n = sl.n;
  const tb = sl.tong.map((t) => t / n);
  const ss = (bp, m) => (n > 1 ? 1.96 * Math.sqrt(Math.max(0, bp / n - m * m) / (n - 1)) : Infinity);
  const thuTu = tb.map((_, i) => i).sort((a, b) => tb[b] - tb[a] || a - b);
  const tot = thuTu[0];
  return thuTu.map((i) => {
    const hieu = tb[i] - tb[tot];
    const saiSoHieu = i === tot ? 0 : ss(sl.hieuBP[i][tot], hieu);
    return {
      chiSo: i,
      nuoc: ds[i],
      coKyVong: tb[i],
      saiSo: ss(sl.tongBP[i], tb[i]),
      chenhSoVoiTot: hieu,
      saiSoChenh: saiSoHieu,
      ngangVoiTot: i !== tot && (Math.abs(hieu) < NGUONG_NGANG || Math.abs(hieu) <= saiSoHieu),
      tiLeThang: sl.thang[i] / n,
      khoanTB: sl.khoan[i].map((x) => x / n),
      soVan: n,
    };
  });
}

/** Chênh lệch giữa hai nước bất kỳ trong bảng, kèm sai số (dùng số ngẫu nhiên chung). */
export function chenhGiua(sl, i, k) {
  const n = sl.n;
  const hieu = (sl.tong[i] - sl.tong[k]) / n;
  const saiSo = n > 1 ? 1.96 * Math.sqrt(Math.max(0, sl.hieuBP[i][k] / n - hieu * hieu) / (n - 1)) : Infinity;
  return { hieu, saiSo, ngang: Math.abs(hieu) < NGUONG_NGANG || Math.abs(hieu) <= saiSo };
}

/** Phân tích trọn gói trong một luồng (dùng cho test, trình duyệt). Script nhiều luồng chia [tu, den) cho các luồng. */
export function phanTich(tt, g, { soVan = 1000, seed = 1, may = MAY_V001, L = LUAT } = {}) {
  const ds = nuocHopLe(tt, g, L);
  const sl = moPhongNuoc(tt, g, ds, { seed, tu: 0, den: soVan, may, L });
  return { ds, soLieu: sl, bang: tongHop(sl, ds) };
}

/** 21 cú gieo khác nhau với trọng số trên 36 (dùng khi chưa gieo). */
export const CAC_CU_GIEO = (() => {
  const r = [];
  for (let a = 1; a <= 6; a++) for (let b = a; b <= 6; b++) r.push({ g: [a, b], trongSo: a === b ? 1 : 2 });
  return r;
})();
