// Máy "suy nghĩ kỹ": khi có từ 2 nước trở lên, chơi thử mỗi nước K ván tới hết (máy nền chơi tiếp), chọn nước có cỏ
// cuối ván trung bình cao nhất. Mọi nước dùng chung dãy xúc xắc cho cùng lần chơi thử (số ngẫu nhiên chung).
// Không phụ thuộc Node.

import { LUAT } from './luat.config.js';
import { apDung, saoChep, nuocHopLe } from './engine.js';
import { giaTri } from './nao.js';
import { XucXacSeed } from './rng.js';
import { diemNuoc } from './may.js';
import { taoChonNuocMay, docNao } from './may_mo_rong.js';
import { choiTiep } from './phan_tich.js';

/**
 * @param {object} mayNen   máy nhanh dùng để chơi tiếp ({ ten, trongSo })
 * @param {number} K        số ván chơi thử mỗi nước
 * @param {number} seed     seed gốc (mỗi lần suy nghĩ dùng seed khác nhau theo bộ đếm)
 * @param {number} catBot   chỉ suy nghĩ kỹ các nước có điểm nhanh không kém nước tốt nhất quá mức này (bỏ nước quá kém)
 * @param {number} doSau    chơi thử chỉ doSau lần gieo rồi lấy số cỏ bộ não của máy nền đoán (cần mayNen.nao); Infinity: tới hết ván
 * @param {object} tuyChon  { chiaDoi, doiXung }. doiXung: lần thử lẻ dùng lại xúc xắc của lần chẵn trước nó nhưng mỗi mặt
 *                          đổi thành 7 − mặt (giảm nhiễu bằng cặp đối xứng). chiaDoi: cùng tổng số lần chơi thử (K × số nước) nhưng chia vòng: mỗi vòng bỏ nửa nước kém hơn,
 *                          dồn lần thử cho các nước còn lại (giữ số ngẫu nhiên chung giữa các nước)
 */
export function taoChonNuocSuyNghi(mayNen, K = 100, seed = 1, catBot = Infinity, L = LUAT, doSau = Infinity, { chiaDoi = false, doiXung = false } = {}) {
  const nhanh = taoChonNuocMay(mayNen, L); // có yếu tố mở rộng (moRong) thì dùng luôn (KĐ5-05)
  const nao = Number.isFinite(doSau) ? docNao(mayNen) : null;
  const choiThu = (tt, doi, xx) => choiThuMotLan(tt, doi, xx, nhanh, nao, doSau, L);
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
    const xxLan = (j) => {
      if (!doiXung) return new XucXacSeed((seed + lan * 1_000_003 + j * 7919) >>> 0);
      const xx = new XucXacSeed((seed + lan * 1_000_003 + (j >> 1) * 7919) >>> 0);
      return j & 1 ? { gieo: () => xx.gieo().map((m) => 7 - m) } : xx;
    };
    if (chiaDoi && ung.length > 2) {
      const tong = new Map(ung.map((i) => [i, 0]));
      const soVong = Math.ceil(Math.log2(ung.length));
      const nganSach = K * ung.length;
      let conLai = ung.slice(), daThu = 0;
      for (let v = 0; v < soVong && conLai.length > 1; v++) {
        const moi = Math.max(1, Math.floor(nganSach / soVong / conLai.length));
        for (const i of conLai) for (let j = daThu; j < daThu + moi; j++) tong.set(i, tong.get(i) + choiThu(saoChep(sau[i]), doi, xxLan(j)));
        daThu += moi;
        conLai.sort((a, b) => tong.get(b) - tong.get(a));
        conLai = conLai.slice(0, Math.ceil(conLai.length / 2));
      }
      return conLai[0];
    }
    let tot = ung[0], totNhat = -Infinity;
    for (const i of ung) {
      let tong = 0;
      for (let j = 0; j < K; j++) {
        tong += choiThu(saoChep(sau[i]), doi, xxLan(j));
      }
      if (tong > totNhat) { totNhat = tong; tot = i; }
    }
    return tot;
  };
}

/**
 * Một lần chơi thử từ thế cờ tt (đã sao chép) cho đội doi: số cỏ cuối ván. Có bộ não (nao) thì chỉ chơi doSau lần gieo
 * rồi lấy số cỏ cuối ván bộ não đoán (ít nhiễu và nhanh hơn nhiều so với chơi tới hết ván, NHAT_KY 29/12/2026).
 */
export function choiThuMotLan(tt, doi, xx, nhanh, nao = null, doSau = Infinity, L = LUAT) {
  if (!nao || !Number.isFinite(doSau)) return choiTiep(tt, doi, xx, nhanh, L).tt.co[doi];
  for (let d = 0; d < doSau && tt.thang === null; d++) {
    const g = xx.gieo();
    const ds = nuocHopLe(tt, g, L);
    tt = apDung(tt, g, ds[ds.length === 1 ? 0 : nhanh(tt, g, ds)], L).tt;
  }
  return giaTri(nao, tt, doi, L) + L.coBanDau;
}
