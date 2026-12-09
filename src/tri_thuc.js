// Kho tri thức thế cờ (YEU_CAU.md mục 4): mỗi thế cờ + cú gieo một bản ghi, số liệu mô phỏng cộng dồn
// theo từng cặp (phiên bản máy, phiên bản luật). Không đọc ghi file ở đây để dùng được cả trong trình duyệt
// (IndexedDB) lẫn Node (thư mục tri_thuc/the_co/).
//
// Cộng dồn đúng: mỗi bản ghi có một seed cố định; lần chạy sau tiếp tục chỉ số mô phỏng j từ chỗ lần trước dừng,
// nên không lần mô phỏng nào bị lặp lại và vẫn giữ số ngẫu nhiên chung giữa các nước.
// Đổi luật hoặc đổi mã (engine, máy chơi, cách tính: so bằng vân tay) thì kết quả cũ được đánh dấu lỗi thời,
// không trộn vào số liệu mới.

import { LUAT } from './luat.config.js';
import { maTheCo } from './the_co.js';
import { soLieuRong, gopSoLieu, tongHop } from './phan_tich.js';
import { moTaNuoc } from './giai_thich.js';

export function maBanGhi(tt, g) {
  return `${maTheCo(tt)}_g${g[0]}${g[1]}`;
}

/** Seed cố định của bản ghi, lấy từ mã (FNV-1a 32 bit). */
export function seedBanGhi(ma) {
  let h = 0x811c9dc5;
  for (let i = 0; i < ma.length; i++) {
    h ^= ma.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

export function banGhiMoi(tt, g) {
  const ma = maBanGhi(tt, g);
  return { ma, maTheCo: maTheCo(tt), gieo: g.slice(), ketQua: {}, lichSu: [] };
}

const khoaKetQua = (may, L) => `${may}@luat${L.phienBan}`;

/**
 * Các file mã ảnh hưởng tới kết quả phân tích, dùng để tính vân tay (KĐ2-03). Dùng chung cho script trên máy tính
 * (scripts/phan_tich.js) và bản web (web/phan_tich_nen.js) để tri thức của hai bên trộn được với nhau (KĐ6-01).
 * Thêm file mới mà máy phân tích dùng (như src/nao.js của máy ghép) thì phải thêm vào đây.
 */
export const FILE_VAN_TAY = ['src/engine.js', 'src/luat.config.js', 'src/may.js', 'src/phan_tich.js', 'src/rng.js', 'src/may_mo_rong.js', 'src/nao.js'];

/**
 * Lấy (hoặc tạo) phần số liệu cộng dồn cho máy, luật và vân tay mã hiện tại.
 * vanTay: dấu vân tay mã ảnh hưởng tới kết quả (engine, luật, máy chơi, cách tính, xúc xắc). Khác luật, khác
 * vân tay, hoặc khác danh sách nước thì kết quả cũ bị đánh dấu lỗi thời và làm lại từ 0, không trộn.
 */
export function phanKetQua(banGhi, ds, may, { L = LUAT, vanTay = null } = {}) {
  for (const v of Object.values(banGhi.ketQua)) if (v.phienBanLuat !== L.phienBan) v.loiThoi = true;
  const k = khoaKetQua(may, L);
  const moTa = ds.map(moTaNuoc);
  let kq = banGhi.ketQua[k];
  if (kq) {
    const lyDo = kq.vanTay !== vanTay ? 'mã máy chơi hoặc cách tính đã đổi (khác vân tay)'
      : JSON.stringify(kq.nuoc) !== JSON.stringify(moTa) ? 'danh sách nước khác'
      : null;
    if (lyDo) {
      kq.loiThoi = true;
      kq.lyDoLoiThoi = lyDo;
      banGhi.ketQua[`${k}@cu${Object.keys(banGhi.ketQua).length}`] = kq;
      kq = null;
    }
  }
  if (!kq) {
    kq = banGhi.ketQua[k] = { may, phienBanLuat: L.phienBan, vanTay, seed: seedBanGhi(banGhi.ma), nuoc: moTa, soLieu: soLieuRong(ds.length), loiThoi: false };
  }
  return kq;
}

/** Cộng số liệu mới vào bản ghi và ghi một dòng lịch sử. */
export function congDon(banGhi, kq, slMoi, ds, ngay = new Date().toISOString()) {
  gopSoLieu(kq.soLieu, slMoi);
  const bang = tongHop(kq.soLieu, ds);
  banGhi.lichSu.push({
    ngay,
    may: kq.may,
    phienBanLuat: kq.phienBanLuat,
    vanTay: kq.vanTay,
    soVanThem: slMoi.n,
    soVanCongDon: kq.soLieu.n,
    nuocTot: moTaNuoc(bang[0].nuoc),
    bang: bang.map((x) => ({
      nuoc: moTaNuoc(x.nuoc),
      coKyVong: +x.coKyVong.toFixed(3),
      saiSo: +x.saiSo.toFixed(3),
      chenhSoVoiTot: +x.chenhSoVoiTot.toFixed(3),
      saiSoChenh: +x.saiSoChenh.toFixed(3),
      tiLeThang: +x.tiLeThang.toFixed(4),
    })),
  });
  return bang;
}
