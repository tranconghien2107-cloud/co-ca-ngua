// Giải đấu máy (phòng thí nghiệm, YEU_CAU.md mục 3.D). Không phụ thuộc Node.
//
// Một "bàn" gồm 4 máy. Ván thứ k dùng xúc xắc seed (seed + k) và xoay chỗ ngồi: máy thứ i ngồi vị trí (i + k) mod 4,
// nên mỗi máy ngồi đều 4 vị trí (vị trí ảnh hưởng tới ai đi trước, ai đứng sau ai). Thước đo là cỏ cuối ván.

import { LUAT } from './luat.config.js';
import { taoChonNuoc } from './may.js';
import { taoChonNuocSuyNghi } from './may_suy_nghi.js';
import { taoChonNuocMoRong } from './may_mo_rong.js';
import { Nao, taoChonNuocNao, taoChonNuocGhep } from './nao.js';
import { XucXacSeed } from './rng.js';
import { choiVan } from './van.js';

/** Số liệu cộng dồn được của một đợt đấu. Mỗi mảng theo thứ tự máy trong bàn. */
export function soLieuGiaiDauRong(soMay = 4) {
  const m = () => Array(soMay).fill(0);
  return { n: 0, tong: m(), tongBP: m(), thang: m(), gieo: 0 };
}

export function gopGiaiDau(a, b) {
  a.n += b.n;
  a.gieo += b.gieo;
  for (let i = 0; i < a.tong.length; i++) {
    a.tong[i] += b.tong[i];
    a.tongBP[i] += b.tongBP[i];
    a.thang[i] += b.thang[i];
  }
  return a;
}

/**
 * Chơi các ván k trong [tu, den) giữa 4 máy.
 * @param {object[]} ban  4 máy ({ ten, trongSo })
 */
export function dauBan(ban, { seed, tu, den, L = LUAT }) {
  // Máy có suyNghi: { K, catBot } thì chơi thử từng nước trước khi chọn (chậm hơn nhiều).
  const chon = ban.map((m, i) => (m.suyNghi ? taoChonNuocSuyNghi(m, m.suyNghi.K, (seed ^ 0x9e3779b9) + i * 101 + tu * 7, m.suyNghi.catBot ?? Infinity, L, m.suyNghi.doSau ?? Infinity, m.suyNghi) : m.nao && m.trongSo ? taoChonNuocGhep(Nao.tuJson(m.nao), m, m.heSoNao ?? 1, L) : m.nao ? taoChonNuocNao(Nao.tuJson(m.nao), L) : m.moRong ? taoChonNuocMoRong(m, L) : taoChonNuoc(m, L)));
  const sl = soLieuGiaiDauRong(4);
  for (let k = tu; k < den; k++) {
    const r = k % 4;
    // Vị trí d do máy (d - r) mod 4 ngồi.
    const mayO = (d) => (d - r + 4) % 4;
    const { tt, soGieo } = choiVan({ xucXac: new XucXacSeed((seed + k) >>> 0), chonNuoc: (t, g, ds) => chon[mayO(t.luot)](t, g, ds), L });
    for (let d = 0; d < 4; d++) {
      const i = mayO(d);
      sl.tong[i] += tt.co[d];
      sl.tongBP[i] += tt.co[d] * tt.co[d];
      if (tt.thang === d) sl.thang[i]++;
    }
    sl.n++;
    sl.gieo += soGieo;
  }
  return sl;
}

/**
 * Kết quả của một máy trong bàn: cỏ trung bình mỗi ván, chênh so với 300 (mức hoà vốn), nửa khoảng tin cậy 95%.
 * Bàn "1 máy thử + 3 máy gốc": chenh > 0 nghĩa là máy thử lấy cỏ của máy gốc.
 */
export function ketQuaMay(sl, i) {
  const n = sl.n;
  const tb = sl.tong[i] / n;
  const phuongSai = Math.max(0, sl.tongBP[i] / n - tb * tb);
  const saiSo = n > 1 ? 1.96 * Math.sqrt(phuongSai / (n - 1)) : Infinity;
  return { coTrungBinh: tb, chenh: tb - LUAT.coBanDau, saiSo, tiLeThang: sl.thang[i] / n, soVan: n };
}

/** Bàn 1 máy thử + 3 máy gốc. */
export const banThu = (thu, goc) => [thu, goc, goc, goc];
