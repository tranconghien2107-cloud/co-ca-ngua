// Máy "suy nghĩ kỹ": khi có từ 2 nước trở lên, chơi thử mỗi nước K ván tới hết (máy nền chơi tiếp), chọn nước có cỏ
// cuối ván trung bình cao nhất. Mọi nước dùng chung dãy xúc xắc cho cùng lần chơi thử (số ngẫu nhiên chung).
// Không phụ thuộc Node.

import { LUAT } from './luat.config.js';
import { apDung, saoChep } from './engine.js';
import { XucXacSeed } from './rng.js';
import { diemNuoc } from './may.js';
import { taoChonNuocMay } from './may_mo_rong.js';
import { choiTiep } from './phan_tich.js';

/**
 * @param {object} mayNen   máy nhanh dùng để chơi tiếp ({ ten, trongSo })
 * @param {number} K        số ván chơi thử mỗi nước
 * @param {number} seed     seed gốc (mỗi lần suy nghĩ dùng seed khác nhau theo bộ đếm)
 * @param {number} catBot   chỉ suy nghĩ kỹ các nước có điểm nhanh không kém nước tốt nhất quá mức này (bỏ nước quá kém)
 */
export function taoChonNuocSuyNghi(mayNen, K = 100, seed = 1, catBot = Infinity, L = LUAT) {
  const nhanh = taoChonNuocMay(mayNen, L); // có yếu tố mở rộng (moRong) thì dùng luôn (KĐ5-05)
  let dem = 0;
  return (tt, g, ds) => {
    if (ds.length === 1) return 0;
    const doi = tt.luot;
    const sau = ds.map((n) => apDung(tt, g, n, L).tt);
    let ung = ds.map((_, i) => i);
    if (Number.isFinite(catBot)) {
      const diem = sau.map((s) => diemNuoc(tt, s, doi, mayNen, L));
      const max = Math.max(...diem);
      ung = ung.filter((i) => diem[i] >= max - catBot);
      if (ung.length === 1) return ung[0];
    }
    const lan = dem++;
    let tot = ung[0], totNhat = -Infinity;
    for (const i of ung) {
      let tong = 0;
      for (let j = 0; j < K; j++) {
        const xx = new XucXacSeed((seed + lan * 1_000_003 + j * 7919) >>> 0);
        tong += choiTiep(saoChep(sau[i]), doi, xx, nhanh, L).tt.co[doi];
      }
      if (tong > totNhat) { totNhat = tong; tot = i; }
    }
    return tot;
  };
}
