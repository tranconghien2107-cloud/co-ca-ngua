// Yếu tố mở rộng cho máy thí nghiệm (giả thuyết anh Hiền gửi ngày 02/12/2026). Tách riêng khỏi src/may.js để
// không đổi cách chơi và vân tay của các máy đang dùng; chỉ máy có trường moRong mới dùng tới.
// Không phụ thuộc Node.

import { LUAT } from './luat.config.js';
import { apDung, oTuyetDoi, TAM, CHUONG, laNac } from './engine.js';
import { diemNuoc, KHA_NANG_DA_MOT_LAN, taoChonNuoc } from './may.js';
import { Nao, taoChonNuocNao, taoChonNuocGhep, taoChonNuocGhepNhinTruoc } from './nao.js';

export const YEU_TO_MO_RONG = Object.freeze({
  nhichChuong: 'Nhích ngựa trong chuồng đích lên một nấc (thay vì ra quân hay đi con khác)',
  nguyGiua: 'Đứng trong tầm 5–8 ô phía trước ngựa địch (tầm dễ bị đá nhất), trừ điểm',
  canh6: 'Số ngựa mình có ngựa địch đứng đúng 6 ô phía trước (canh tầm đá 6, dễ trúng 6-6 được 4 cỏ)',
  chanSat: 'Số ngựa mình đứng ô 1–2 ngay trước ô ra quân của địch còn quân trong chuồng (chặn sát chuồng địch)',
  vaoNacKhiChuaThau: 'Ván chưa có Thầu, đội chưa có nấc 6: vào thẳng nấc 4, 5 (bỏ cơ hội Thầu)',
  vaoNacKhiDichCo6: 'Có đội địch đã có nấc 6: vào nấc 4 trở lên sớm',
  chanDichGanChuong: 'Số ngựa mình đứng chặn trước (trong 12 ô) ngựa địch đã gần tâm (đi được từ 43 bước)',
});

const banDo = (ngua, L) => {
  const o = new Int16Array(L.soODuongVong).fill(-1);
  ngua.forEach((a, d) => a.forEach((p, h) => { if (p >= 0 && p <= TAM) o[oTuyetDoi(d, p, L)] = d * L.soNguaMoiDoi + h; }));
  return o;
};

/** Giá trị các yếu tố mở rộng cho một nước đi. */
export function dacTrungMoRong(ttTruoc, ttSau, doi, L = LUAT) {
  const f = {};
  const truoc = ttTruoc.ngua[doi], sau = ttSau.ngua[doi];
  const N = L.soODuongVong;
  f.nhichChuong = sau.filter((p, h) => laNac(p) && laNac(truoc[h]) && p > truoc[h]).length;
  const o = banDo(ttSau.ngua, L);
  let nguyGiua = 0, canh6 = 0, chanDichGanChuong = 0;
  for (const p of sau) {
    if (p < 0 || p > TAM) continue;
    const x = oTuyetDoi(doi, p, L);
    // Phía sau: ngựa địch đầu tiên trong 12 ô
    for (let d = 1; d <= 12; d++) {
      const v = o[(x - d + N) % N];
      if (v < 0) continue;
      const dv = (v / L.soNguaMoiDoi) | 0;
      if (dv !== doi) {
        const q = ttSau.ngua[dv][v % L.soNguaMoiDoi];
        if (q + d <= TAM) {
          if (d >= 5 && d <= 8) nguyGiua += KHA_NANG_DA_MOT_LAN[d];
          if (q >= 43) chanDichGanChuong++;
        }
      }
      break;
    }
    // Phía trước: ngựa đầu tiên phía trước là ngựa địch đứng đúng 6 ô
    for (let d = 1; d <= 6 && p + d <= TAM; d++) {
      const v = o[(x + d) % N];
      if (v < 0) continue;
      if (d === 6 && ((v / L.soNguaMoiDoi) | 0) !== doi) canh6++;
      break;
    }
  }
  f.nguyGiua = -nguyGiua;
  f.canh6 = canh6;
  f.chanDichGanChuong = chanDichGanChuong;
  let chanSat = 0;
  for (let e = 0; e < L.soDoi; e++) {
    if (e === doi || !ttSau.ngua[e].includes(CHUONG)) continue;
    const oRa = oTuyetDoi(e, 0, L);
    for (const p of sau) {
      if (p < 0 || p > TAM) continue;
      const kc = (oTuyetDoi(doi, p, L) - oRa + N) % N;
      if (kc >= 1 && kc <= 2) chanSat++;
    }
  }
  f.chanSat = chanSat;
  const moiVao = sau.map((p, h) => (laNac(p) && !laNac(truoc[h]) ? p - TAM : 0));
  const coNac6 = truoc.includes(TAM + 6);
  f.vaoNacKhiChuaThau = ttTruoc.thau === null && !coNac6 ? moiVao.filter((k) => k === 4 || k === 5).length : 0;
  const dichCo6 = ttTruoc.ngua.some((a, e) => e !== doi && a.includes(TAM + 6));
  f.vaoNacKhiDichCo6 = dichCo6 ? moiVao.filter((k) => k >= 4).length : 0;
  return f;
}

/** Điểm một nước của máy (gồm cả yếu tố mở rộng nếu máy có moRong). */
export function diemNuocMay(tt, sau, doi, may, L = LUAT) {
  let d = diemNuoc(tt, sau, doi, may, L);
  const w = may.moRong;
  if (w) {
    const f = dacTrungMoRong(tt, sau, doi, L);
    for (const k in w) d += w[k] * (f[k] || 0);
  }
  return d;
}

/** Điểm = điểm máy gốc + các yếu tố mở rộng có trọng số trong may.moRong. */
export function taoChonNuocMoRong(may, L = LUAT) {
  return (tt, g, ds) => {
    if (ds.length === 1) return 0;
    let tot = 0, max = -Infinity;
    for (let i = 0; i < ds.length; i++) {
      const d = diemNuocMay(tt, apDung(tt, g, ds[i], L).tt, tt.luot, may, L);
      if (d > max) { max = d; tot = i; }
    }
    return tot;
  };
}

const naoDaDoc = new WeakMap();
/** Bộ não của máy (đọc một lần, dùng lại theo đối tượng máy). */
export const docNao = (may) => {
  let n = naoDaDoc.get(may);
  if (!n) naoDaDoc.set(may, (n = Nao.tuJson(may.nao)));
  return n;
};

/**
 * Hàm chọn nước của một máy bất kỳ: máy ghép (trọng số + bộ não, giai đoạn 5), bộ não đơn, máy có yếu tố mở rộng
 * (moRong), hoặc máy thường.
 */
export function taoChonNuocMay(may, L = LUAT) {
  if (may && may.nao && may.trongSo && may.nhinTruoc) return taoChonNuocGhepNhinTruoc(docNao(may), may, may.heSoNao ?? 1, may.nhinTruoc, L);
  if (may && may.nao) return may.trongSo ? taoChonNuocGhep(docNao(may), may, may.heSoNao ?? 1, L) : taoChonNuocNao(docNao(may), L);
  return may && may.moRong ? taoChonNuocMoRong(may, L) : taoChonNuoc(may, L);
}
