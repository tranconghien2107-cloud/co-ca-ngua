// Khả năng bị đá ở lượt sau, tính chính xác bằng cách duyệt hết các khả năng gieo (không mô phỏng ngẫu nhiên).
//
// Với một đội địch E, duyệt cả 36 khả năng gieo (gộp thành 21 cú gieo có trọng số). Cú gieo nào được gieo
// tiếp (đôi, 1-6) thì duyệt tiếp 36 khả năng của lần gieo sau, có tính đá nối, đá dây chuyền, ra quân đá.
// Khi đội địch có nhiều nước được chọn, giả định họ chọn như máy chơi (mặc định v001); nước bị buộc thì đúng luật.
//
// "Lượt sau" = trọn lượt của từng đội địch (kể cả các lần gieo tiếp) trước khi đến lượt mình.
//
// Cắt tỉa không làm sai kết quả: một nhánh dừng sớm khi không còn ngựa nào của đội địch đang xét (kể cả con
// mới ra quân) có thể tới ngựa mình trong số lần gieo còn lại (mỗi lần đi tối đa 12 ô).
// Giới hạn số lần gieo tiếp liên tiếp được duyệt (mặc định 4): phần xác suất bị cắt là (8/36)^5 ≈ 0,05%.

import { LUAT } from './luat.config.js';
import { nuocHopLe, apDung, oTuyetDoi, TAM, CHUONG } from './engine.js';
import { MAY_V001, taoChonNuoc } from './may.js';
import { CAC_CU_GIEO } from './phan_tich.js';

/** Khoảng cách ngắn nhất (số ô, theo chiều đi) từ một ngựa của đội e (hoặc ô ra quân nếu còn quân trong chuồng) tới ngựa mình. */
function khoangCachGanNhat(tt, e, oMinh, L) {
  let min = Infinity;
  const N = L.soODuongVong;
  const nguaE = tt.ngua[e];
  for (const p of nguaE) {
    if (p < 0 || p > TAM) continue;
    const x = oTuyetDoi(e, p, L);
    for (const o of oMinh) {
      const d = (o.x - x + N) % N;
      if (d > 0 && p + d <= TAM) min = Math.min(min, d);
    }
  }
  if (nguaE.includes(CHUONG)) {
    const x = oTuyetDoi(e, 0, L);
    for (const o of oMinh) {
      const d = (o.x - x + N) % N;
      min = Math.min(min, d); // d = 0: ra quân đá ngay
    }
  }
  return min;
}

/**
 * Duyệt trọn lượt của đội tt.luot. Gọi ketThuc(ttSau, xacSuat) cho mỗi kết cục (đã gộp các kết cục trùng).
 * diemCat(tt, soGieoConLai) trả true nếu nhánh này chắc chắn không ảnh hưởng (dừng duyệt, giữ nguyên thế cờ).
 */
function duyetLuot(tt, chon, L, gioiHanGieoTiep, diemCat) {
  const doi = tt.luot;
  const ketCuc = new Map();
  const them = (t, p) => {
    const k = t.ngua.map((a) => a.join(',')).join('|') + '#' + t.luot + '#' + t.thang;
    const c = ketCuc.get(k);
    if (c) c.p += p;
    else ketCuc.set(k, { tt: t, p });
  };
  const de = (t, p, lan) => {
    if (diemCat(t, gioiHanGieoTiep - lan + 1)) {
      // Không còn gì ảnh hưởng tới ngựa mình: coi như hết lượt, các ngựa mình giữ nguyên.
      const t2 = { ...t, luot: (doi + 1) % L.soDoi };
      them(t2, p);
      return;
    }
    for (const { g, trongSo } of CAC_CU_GIEO) {
      const q = (p * trongSo) / 36;
      const ds = nuocHopLe(t, g, L);
      const i = ds.length === 1 ? 0 : chon(t, g, ds);
      const sau = apDung(t, g, ds[i], L).tt;
      if (sau.thang === null && sau.luot === doi && lan < gioiHanGieoTiep) de(sau, q, lan + 1);
      else them(sau.thang === null && sau.luot === doi ? { ...sau, luot: (doi + 1) % L.soDoi } : sau, q);
    }
  };
  de(tt, 1, 0);
  return [...ketCuc.values()];
}

/**
 * Khả năng từng ngựa của đội `doiMinh` bị đá trước khi đến lượt mình lần sau.
 * Thế cờ tt được coi như đội mình vừa đi xong.
 * theoDoi[e]: khả năng bị đội e đá trong trọn lượt của e, tính chính xác trên thế cờ hiện tại.
 * tong: gộp 3 đội theo 1 − (1 − p1)(1 − p2)(1 − p3). Đội địch đi trước có thể làm đổi thế cờ của đội đi sau
 * (đá nhau, chắn đường); phần gộp này bỏ qua ảnh hưởng đó. Riêng đội địch đi ngay sau mình là chính xác hoàn toàn.
 * @returns {{ ngua: number, viTri: number, theoDoi: number[], tong: number }[]}
 */
export function khaNangBiDa(tt, doiMinh, { may = MAY_V001, L = LUAT, gioiHanGieoTiep = 4 } = {}) {
  const chon = taoChonNuoc(may, L);
  const kq = [];
  tt.ngua[doiMinh].forEach((p, h) => {
    if (p >= 0 && p <= TAM) kq.push({ ngua: h, viTri: p, theoDoi: Array(L.soDoi).fill(0), tong: 0 });
  });
  if (!kq.length || tt.thang !== null) return kq;
  const oMinh = kq.map((r) => ({ h: r.ngua, x: oTuyetDoi(doiMinh, r.viTri, L) }));
  for (let buoc = 1; buoc < L.soDoi; buoc++) {
    const e = (doiMinh + buoc) % L.soDoi;
    const ttE = { ...tt, ngua: tt.ngua.map((a) => a.slice()), luot: e };
    const diemCat = (tc, soGieoConLai) => khoangCachGanNhat(tc, e, oMinh, L) > 12 * soGieoConLai;
    for (const kc of duyetLuot(ttE, chon, L, gioiHanGieoTiep, diemCat)) {
      for (const r of kq) if (kc.tt.ngua[doiMinh][r.ngua] === CHUONG) r.theoDoi[e] += kc.p;
    }
  }
  for (const r of kq) r.tong = 1 - r.theoDoi.reduce((a, p) => a * (1 - p), 1);
  return kq;
}
