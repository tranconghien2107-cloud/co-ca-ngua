// Máy chơi: chọn nước bằng điểm số có trọng số. Dùng để mô phỏng "chơi tiếp đến hết ván" khi phân tích,
// và làm đối thủ giả định khi tính khả năng bị đá. Không phụ thuộc Node, dùng được trong trình duyệt.
//
// Mỗi phiên bản máy là một bộ trọng số (tri_thuc/may_choi/vNNN.json). Giai đoạn 4 tự điều chỉnh trọng số
// (scripts/toi_uu_may.js) và dùng các biến thể máy để kiểm chứng giả thuyết mẹo (scripts/kiem_gia_thuyet.js).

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

/**
 * Các yếu tố chiến thuật (giai đoạn 4). Máy nào không có trọng số cho yếu tố thì yếu tố đó không được tính,
 * nên máy v001 vẫn chơi y như trước. Mỗi yếu tố ứng với một nhóm giả thuyết mẹo (YEU_CAU.md mục 5).
 */
export const YEU_TO = Object.freeze({
  co: 'Cỏ thu (hoặc mất) ngay trong nước đi: đá, Thầu, mốc, sập 1',
  tien: 'Số bước đi được',
  nguy: 'Mức bị đe doạ sau nước đi (trừ điểm)',
  raQuan: 'Ra thêm một quân',
  vaoChuong: 'Đưa ngựa vào chuồng đích',
  chanChuong: 'Ngựa đứng trong 12 ô phía trước ô ra quân của địch còn quân trong chuồng (G1)',
  moChuongDichChuaRa: 'Mở chuồng (đi con đang đứng ở ô ra quân, còn quân trong chuồng) khi địch chưa có quân trên sân (A1, A2)',
  moChuongDichDaRa: 'Mở chuồng khi địch đã có quân trên sân (A1, A2)',
  moChuongSoNho: 'Mở chuồng bằng số nhỏ, đi 2–5 ô (A3)',
  moChuongSoVua: 'Mở chuồng bằng số vừa, đi 6–8 ô (A3)',
  moChuongSoLon: 'Mở chuồng bằng số lớn, đi 9–12 ô (A3)',
  diBay: 'Số ngựa có ngựa mình đi sau trong 12 ô (đi bầy) (B1)',
  dauDan: 'Số bước con đầu đàn tiến thêm (chạy đầu đàn) (B1)',
  nacThap: 'Vào chuồng ở nấc thấp 2 hoặc 3 (F1)',
  choThau: 'Ván chưa có Thầu: số ngựa mình đứng trong 7 ô cuối trước tâm, sẵn sàng lên Thầu (F3)',
  tranhSap1: 'Vào nấc 1 (sập 1), ngoài khoản mất 6 cỏ (F4)',
});

/** Giá trị các yếu tố cho một nước đi (chỉ tính những yếu tố có trong danh sách can). */
export function dacTrung(ttTruoc, ttSau, doi, can, L = LUAT) {
  const f = {};
  const truoc = ttTruoc.ngua[doi], sau = ttSau.ngua[doi];
  let tien = 0, raQuan = 0, vaoChuong = 0, nacThap = 0, sap1 = 0;
  let moChuong = 0, buocMo = 0;
  const conChuong = truoc.includes(CHUONG);
  for (let h = 0; h < sau.length; h++) {
    if (sau[h] === truoc[h]) continue;
    if (truoc[h] === CHUONG && sau[h] >= 0) raQuan++;
    else if (sau[h] > truoc[h]) tien += sau[h] - truoc[h];
    if (laNac(sau[h]) && !laNac(truoc[h])) {
      vaoChuong++;
      const k = sau[h] - TAM;
      if (k === 2 || k === 3) nacThap++;
      if (k === 1) sap1++;
    }
    if (truoc[h] === 0 && sau[h] > 0 && conChuong) {
      moChuong++;
      buocMo = sau[h];
    }
  }
  f.co = ttSau.co[doi] - ttTruoc.co[doi];
  f.tien = tien;
  f.raQuan = raQuan;
  f.vaoChuong = vaoChuong;
  if (can.nguy) f.nguy = -mucNguy(ttSau.ngua, doi, L);
  if (can.chanChuong) f.chanChuong = soNguaChanChuong(ttSau.ngua, doi, L);
  if (can.moChuongDichChuaRa || can.moChuongDichDaRa) {
    let dichCoQuan = false;
    for (let e = 0; e < L.soDoi && !dichCoQuan; e++) if (e !== doi) dichCoQuan = ttTruoc.ngua[e].some((p) => p >= 0 && p <= TAM);
    f.moChuongDichChuaRa = dichCoQuan ? 0 : moChuong;
    f.moChuongDichDaRa = dichCoQuan ? moChuong : 0;
  }
  f.moChuongSoNho = moChuong && buocMo <= 5 ? 1 : 0;
  f.moChuongSoVua = moChuong && buocMo >= 6 && buocMo <= 8 ? 1 : 0;
  f.moChuongSoLon = moChuong && buocMo >= 9 ? 1 : 0;
  if (can.diBay) {
    const tren = sau.filter((p) => p >= 0 && p <= TAM);
    f.diBay = tren.filter((p) => tren.some((q) => q < p && p - q <= 12)).length;
  }
  if (can.dauDan) {
    const dau = (a) => Math.max(-1, ...a.filter((p) => p >= 0 && p <= TAM));
    f.dauDan = Math.max(0, dau(sau) - dau(truoc));
  }
  f.nacThap = nacThap;
  if (can.choThau) f.choThau = ttSau.thau === null && !sau.some(laNac) ? sau.filter((p) => p >= TAM - 6 && p <= TAM).length : 0;
  f.tranhSap1 = -sap1;
  return f;
}

/** Điểm của trạng thái sau nước đi, nhìn từ đội `doi`. */
export function diemNuoc(ttTruoc, ttSau, doi, may = MAY_V001, L = LUAT) {
  const w = may.trongSo;
  const f = dacTrung(ttTruoc, ttSau, doi, w, L);
  // Cộng đúng thứ tự cũ cho các yếu tố của v001 (giữ nguyên cách chơi của v001), rồi các yếu tố mới.
  let d = (w.co || 0) * f.co + (w.tien || 0) * f.tien + (w.raQuan || 0) * f.raQuan + (w.vaoChuong || 0) * f.vaoChuong + (w.nguy || 0) * (f.nguy ?? 0) + (w.chanChuong || 0) * (f.chanChuong ?? 0);
  for (const k in w) {
    if (k === 'co' || k === 'tien' || k === 'raQuan' || k === 'vaoChuong' || k === 'nguy' || k === 'chanChuong') continue;
    if (w[k]) d += w[k] * (f[k] ?? 0);
  }
  return d;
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
