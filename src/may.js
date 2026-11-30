// Máy chơi: chọn nước bằng điểm số có trọng số. Dùng để mô phỏng "chơi tiếp đến hết ván" khi phân tích,
// và làm đối thủ giả định khi tính khả năng bị đá. Không phụ thuộc Node, dùng được trong trình duyệt.
//
// Mỗi phiên bản máy là một bộ trọng số (tri_thuc/may_choi/vNNN.json). Giai đoạn 4 sẽ tự điều chỉnh trọng số.

import { LUAT } from './luat.config.js';
import { apDung, oTuyetDoi, TAM, CHUONG, laNac } from './engine.js';

/** Máy v001: trọng số đặt tay, chưa rèn luyện. */
export const MAY_V001 = Object.freeze({
  ten: 'v001',
  moTa: 'Máy đặt tay ban đầu: ưu tiên cỏ thu ngay, tránh đứng trong tầm đá, đi xa, ra quân, vào chuồng.',
  trongSo: Object.freeze({
    co: 1, // mỗi cỏ thu ngay trong nước đi (đá, Thầu, mốc, sập 1)
    tien: 0.08, // mỗi bước đi được
    nguy: 6, // mỗi "ngựa có nguy cơ bị đá" (tổng xác suất bị đá một lần gieo, nhân hệ số độ xa)
    raQuan: 1.5, // ra thêm một quân
    vaoChuong: 2, // đưa ngựa vào chuồng đích (hết bị đá)
    chanChuong: 0.5, // ngựa đứng trong 12 ô phía trước ô ra quân của địch (dễ bị buộc ra quân đá)
  }),
});

// Khả năng MỘT ngựa địch đá trúng ở khoảng cách d (1..12) trong một lần gieo, chưa tính lượt gieo thêm.
// d = 1: chỉ 1-1 (dùng nửa); d = 2: 1-1 cả tổng hoặc nửa 2-2... đếm trực tiếp từ 36 khả năng gieo.
export const KHA_NANG_DA_MOT_LAN = (() => {
  const p = new Float64Array(13);
  for (let a = 1; a <= 6; a++) {
    for (let b = 1; b <= 6; b++) {
      const tam = new Set([a + b]);
      if (a === b) tam.add(a);
      for (const d of tam) if (d <= 12) p[d] += 1 / 36;
    }
  }
  return p;
})();

/** Bàn đồ ô -> đội*4+ngựa, -1 nếu trống. */
function banDo(ngua, L) {
  const o = new Int16Array(L.soODuongVong).fill(-1);
  for (let d = 0; d < ngua.length; d++) {
    for (let h = 0; h < ngua[d].length; h++) {
      const p = ngua[d][h];
      if (p >= 0 && p <= TAM) o[oTuyetDoi(d, p, L)] = d * L.soNguaMoiDoi + h;
    }
  }
  return o;
}

/**
 * Mức nguy hiểm của các ngựa đội `doi` đang trên đường: với mỗi ngựa, cộng khả năng bị đá một lần gieo
 * bởi ngựa địch gần nhất phía sau trong 12 ô (không có ngựa nào chắn giữa), nhân hệ số độ xa (ngựa đi xa mất nhiều hơn).
 */
export function mucNguy(ngua, doi, L = LUAT) {
  const o = banDo(ngua, L);
  const N = L.soODuongVong;
  let tong = 0;
  for (const p of ngua[doi]) {
    if (p < 0 || p > TAM) continue;
    const x = oTuyetDoi(doi, p, L);
    for (let d = 1; d <= 12; d++) {
      const v = o[(x - d + N) % N];
      if (v < 0) continue;
      const dv = (v / L.soNguaMoiDoi) | 0;
      if (dv !== doi) {
        // Ngựa địch chỉ đi tới được nếu ô của mình còn nằm trên đường của nó (chưa qua tâm của nó).
        const buocDich = ngua[dv][v % L.soNguaMoiDoi];
        if (buocDich + d <= TAM) tong += KHA_NANG_DA_MOT_LAN[d] * (1 + p / TAM);
      }
      break; // gặp ngựa đầu tiên phía sau thì dừng: ngựa sau nữa bị chắn
    }
  }
  return tong;
}

/** Số ngựa đội `doi` đứng trong 12 ô phía trước ô ra quân của các đội địch còn ngựa trong chuồng. */
function soNguaChanChuong(ngua, doi, L) {
  let k = 0;
  for (let e = 0; e < L.soDoi; e++) {
    if (e === doi || !ngua[e].includes(CHUONG)) continue;
    const oRa = oTuyetDoi(e, 0, L);
    for (const p of ngua[doi]) {
      if (p < 0 || p > TAM) continue;
      const kc = (oTuyetDoi(doi, p, L) - oRa + L.soODuongVong) % L.soODuongVong;
      if (kc >= 1 && kc <= 12) k++;
    }
  }
  return k;
}

/** Điểm của trạng thái sau nước đi, nhìn từ đội `doi`. */
export function diemNuoc(ttTruoc, ttSau, doi, may = MAY_V001, L = LUAT) {
  const w = may.trongSo;
  let tien = 0, raQuan = 0, vaoChuong = 0;
  const truoc = ttTruoc.ngua[doi], sau = ttSau.ngua[doi];
  for (let h = 0; h < sau.length; h++) {
    if (sau[h] === truoc[h]) continue;
    if (truoc[h] === CHUONG && sau[h] >= 0) raQuan++;
    else if (sau[h] > truoc[h]) tien += sau[h] - truoc[h];
    if (laNac(sau[h]) && !laNac(truoc[h])) vaoChuong++;
  }
  return (
    w.co * (ttSau.co[doi] - ttTruoc.co[doi]) +
    w.tien * tien +
    w.raQuan * raQuan +
    w.vaoChuong * vaoChuong -
    w.nguy * mucNguy(ttSau.ngua, doi, L) +
    w.chanChuong * soNguaChanChuong(ttSau.ngua, doi, L)
  );
}

/** Tạo hàm chọn nước (tt, g, ds) -> chỉ số, dùng được với choiVan. Hoà điểm thì lấy nước đứng trước. */
export function taoChonNuoc(may = MAY_V001, L = LUAT) {
  return (tt, g, ds) => {
    if (ds.length === 1) return 0;
    let tot = 0, max = -Infinity;
    for (let i = 0; i < ds.length; i++) {
      const sau = apDung(tt, g, ds[i], L).tt;
      const d = diemNuoc(tt, sau, tt.luot, may, L);
      if (d > max) { max = d; tot = i; }
    }
    return tot;
  };
}
