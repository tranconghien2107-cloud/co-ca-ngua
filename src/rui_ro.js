// Khả năng bị đá ở lượt sau, tính chính xác bằng cách duyệt hết các khả năng gieo (không mô phỏng ngẫu nhiên).
//
// "Lượt sau" = từ lúc mình đi xong cho tới khi đến lượt mình lần sau:
//   1. Nếu mình còn được gieo tiếp (vừa gieo đôi hoặc 1-6) thì mình gieo tiếp trước, nước đi chọn như máy chơi.
//   2. Ba đội địch lần lượt đi trọn lượt của mình theo đúng thứ tự chơi. Thế cờ sau lượt đội thứ nhất là đầu vào
//      của đội thứ hai, nên đội đi trước đá nhau, chắn đường hay mở đường cho đội đi sau đều được tính.
// Mỗi lượt duyệt cả 36 khả năng gieo (gộp thành 21 cú gieo có trọng số), cú gieo được gieo tiếp thì duyệt tiếp lần
// gieo sau, có tính đá nối, đá dây chuyền, ra quân đá. Khi một đội có nhiều nước được chọn, giả định họ chọn như
// máy chơi (mặc định v001); nước bị buộc thì đúng luật.
//
// Duyệt theo từng lớp (lần gieo thứ 1, 2, ...) và gộp các thế cờ trùng nhau ở mỗi lớp, nên không bị bùng nổ.
// Hai chỗ làm con số tính ra có thể thấp hơn con số thật một chút (không bao giờ cao hơn), và phần chênh tối đa
// được cộng vào saiSoToiDa của kết quả:
//   - Giới hạn số lần gieo tiếp liên tiếp mỗi lượt (mặc định 4, tức tối đa 5 lần gieo), sau đó coi như hết lượt.
//     Phần này rất nhỏ: (8/36)^5 ≈ 0,05% mỗi lượt.
//   - Bỏ các nhánh có xác suất nhỏ nhất (NGAN_SACH, mặc định tổng 1%). Không bỏ thì số thế cờ phải duyệt lên tới
//     hàng trăm nghìn. saiSoToiDa là mức chặn trên rất rộng: đo thực tế, bỏ nhánh làm con số đổi dưới 0,05 điểm %.
//
// Cắt nhánh (không làm sai kết quả): chỉ áp dụng cho đội địch đi cuối cùng. Một nhánh dừng khi không ngựa nào của
// đội đó có thể tới ngựa mình trong số lần gieo còn lại. Tầm tới được tính rộng: mỗi lần gieo đi 1–12 ô, và nếu
// gặp ngựa đội khác trong tầm thì tính thêm 1–12 ô nữa từ đó (đá dây chuyền), không xét ngựa chắn đường.

import { LUAT } from './luat.config.js';
import { nuocHopLe, apDung, doiBuoc, TAM, CHUONG } from './engine.js';
import { MAY_V001 } from './may.js';
import { taoChonNuocMay } from './may_mo_rong.js';
import { CAC_CU_GIEO } from './phan_tich.js';

const khoa = (t) => t.ngua.map((a) => a.join(',')).join('|') + '#' + t.thau + '#' + t.thang;
const trenDuong = (p) => p >= 0 && p <= TAM;

/** Các bước (theo đội e) mà ngựa đội e có thể tới trong soLan lần gieo, tính rộng như mô tả ở đầu file. */
function tamToi(tt, e, soLan, L) {
  const coNgua = new Uint8Array(TAM + 1); // bước (theo e) có ngựa đội khác
  for (let d = 0; d < L.soDoi; d++) {
    if (d === e) continue;
    for (const p of tt.ngua[d]) if (trenDuong(p)) coNgua[doiBuoc(d, p, e, L)] = 1;
  }
  let nguon = new Uint8Array(TAM + 1);
  for (const p of tt.ngua[e]) if (trenDuong(p)) nguon[p] = 1;
  const toi = new Uint8Array(TAM + 1);
  if (tt.ngua[e].includes(CHUONG)) {
    toi[0] = 1; // ra quân (kể cả ra quân đá)
    nguon[0] = 1;
  }
  for (let lan = 0; lan < soLan; lan++) {
    const moi = new Uint8Array(TAM + 1);
    const hang = [];
    for (let b = 0; b <= TAM; b++) if (nguon[b]) hang.push(b);
    while (hang.length) {
      const b = hang.pop();
      for (let s = 1; s <= 12 && b + s <= TAM; s++) {
        const c = b + s;
        if (!moi[c]) {
          moi[c] = 1;
          if (coNgua[c]) hang.push(c); // đá dây chuyền: đi tiếp từ ô có ngựa
        }
      }
    }
    for (let b = 0; b <= TAM; b++) if (moi[b]) { toi[b] = 1; nguon[b] = 1; }
  }
  return toi;
}

/**
 * Duyệt trọn lượt của đội e trên một phân bố thế cờ. Trả về phân bố sau lượt (đã gộp) và cộng khả năng bị đá
 * của ngựa đội doiMinh vào biDa[h][e].
 * catNhanh(tt, soLanConLai) trả true nếu nhánh không thể đá ngựa mình nữa (chỉ dùng cho đội đi cuối).
 */
function duyetLuot(phanPhoi, e, ctx, catNhanh, luuKetCuc = true) {
  const { chon, L, gioiHan, doiMinh, biDa } = ctx;
  const ra = new Map();
  const them = (m, t, p) => {
    const k = khoa(t);
    const c = m.get(k);
    if (c) c.p += p;
    else m.set(k, { tt: t, p });
  };
  let lop = new Map();
  for (const { tt, p } of phanPhoi) them(lop, tt.luot === e ? tt : { ...tt, luot: e }, p);
  for (let lan = 0; lan <= gioiHan && lop.size; lan++) {
    const tiep = new Map();
    for (const { tt: t, p } of boBotNhanhNho(lop, lan === 0 ? ctx.nganSachDauLuot : ctx.nganSachMoiLop, ctx)) {
      if (t.thang !== null || (catNhanh && catNhanh(t, gioiHan - lan + 1))) {
        if (luuKetCuc) them(ra, t, p);
        continue;
      }
      for (const { g, trongSo } of CAC_CU_GIEO) {
        const q = (p * trongSo) / 36;
        const ds = nuocHopLe(t, g, L);
        const sau = apDung(t, g, ds[ds.length === 1 ? 0 : chon(t, g, ds)], L).tt;
        if (e !== doiMinh) {
          const truoc = t.ngua[doiMinh], sauM = sau.ngua[doiMinh];
          for (let h = 0; h < truoc.length; h++) if (trenDuong(truoc[h]) && sauM[h] === CHUONG) biDa[h][e] += q;
        }
        const conGieo = sau.thang === null && sau.luot === e;
        if (conGieo && lan < gioiHan) them(tiep, sau, q);
        else {
          if (conGieo) ctx.saiSoToiDa += q; // hết số lần gieo tiếp được duyệt: phần này coi như hết lượt
          if (luuKetCuc) them(ra, sau, q);
        }
      }
    }
    lop = tiep;
  }
  return [...ra.values()];
}

/**
 * Bỏ các nhánh có xác suất nhỏ nhất ở một lớp, miễn tổng phần bỏ không quá ngân sách cho mỗi lớp.
 * Phần bỏ được cộng vào ctx.saiSoToiDa: khả năng bị đá thật chỉ có thể lớn hơn con số tính ra, tối đa chừng đó.
 */
function boBotNhanhNho(lop, nganSach, ctx) {
  const ds = [...lop.values()];
  if (ds.length < 64 || nganSach <= 0) return ds;
  ds.sort((a, b) => a.p - b.p);
  let bo = 0, i = 0;
  while (i < ds.length && bo + ds[i].p <= nganSach) bo += ds[i++].p;
  ctx.saiSoToiDa += bo;
  return ds.slice(i);
}

/** Ngân sách mặc định bỏ nhánh rất nhỏ (tổng xác suất), xem boBotNhanhNho. */
export const NGAN_SACH = 0.01;

function taoNguCanh(doiMinh, { may = MAY_V001, L = LUAT, gioiHanGieoTiep = 4, nganSach = NGAN_SACH, ghiLog = null } = {}) {
  return {
    ghiLog,
    saiSoToiDa: 0,
    // Ngân sách bỏ nhánh nhỏ: 70% dành cho đầu mỗi lượt (phân bố lớn nhất, tối đa 4 lượt), 30% chia đều cho
    // các lớp gieo tiếp (tối đa 4 lượt × gioiHan lớp).
    nganSachDauLuot: (0.5 * nganSach) / L.soDoi,
    nganSachMoiLop: (0.5 * nganSach) / (L.soDoi * gioiHanGieoTiep),
    chon: taoChonNuocMay(may, L),
    L,
    gioiHan: gioiHanGieoTiep,
    doiMinh,
    biDa: Array.from({ length: L.soNguaMoiDoi }, () => Array(L.soDoi).fill(0)),
  };
}

const conNguaTrenDuong = (doiMinh) => ({ tt: t }) => t.thang === null && t.ngua[doiMinh].some(trenDuong);

/**
 * Các lượt cần duyệt, theo thứ tự: lượt gieo tiếp của mình (nếu tt.luot vẫn là mình), rồi 3 đội địch.
 * Mỗi phần tử: { doi, cuoi } (cuoi: đội địch đi cuối, được cắt nhánh và không cần giữ phân bố sau lượt).
 */
export function cacLuotRuiRo(tt, doiMinh, L = LUAT) {
  const ds = [];
  if (tt.thang === null && tt.luot === doiMinh) ds.push({ doi: doiMinh, cuoi: false });
  for (let buoc = 1; buoc < L.soDoi; buoc++) ds.push({ doi: (doiMinh + buoc) % L.soDoi, cuoi: buoc === L.soDoi - 1 });
  return ds;
}

/**
 * Duyệt một lượt trên một phần phân bố. Chia được cho nhiều luồng: mỗi luồng nhận một phần phân bố và tỉ lệ
 * ngân sách bỏ nhánh (phanSo) tương ứng. Trả về phân bố sau lượt (rỗng nếu là lượt cuối), khả năng bị đá cộng
 * được trong lượt này, và phần sai số tối đa.
 */
export function ruiRoMotLuot(phanPhoi, doiMinh, luot, o = {}, phanSo = 1) {
  const ctx = taoNguCanh(doiMinh, { ...o, nganSach: (o.nganSach ?? NGAN_SACH) * phanSo });
  const L = ctx.L;
  const e = luot.doi;
  const dauVao = e === doiMinh ? phanPhoi : phanPhoi.filter(conNguaTrenDuong(doiMinh));
  const catNhanh = luot.cuoi
    ? (t, soLan) => {
        const toi = tamToi(t, e, soLan, L);
        return !t.ngua[doiMinh].some((p) => trenDuong(p) && toi[doiBuoc(doiMinh, p, e, L)]);
      }
    : null;
  const sau = dauVao.length ? duyetLuot(dauVao, e, ctx, catNhanh, !luot.cuoi) : [];
  return { phanPhoi: luot.cuoi ? [] : sau, biDa: ctx.biDa, saiSoToiDa: ctx.saiSoToiDa };
}

/** Gộp các phần phân bố (từ nhiều luồng), cộng xác suất của các thế cờ trùng nhau. */
export function gopPhanPhoi(cacPhan) {
  const m = new Map();
  for (const ds of cacPhan) {
    for (const { tt, p } of ds) {
      const k = khoa(tt);
      const c = m.get(k);
      if (c) c.p += p;
      else m.set(k, { tt, p });
    }
  }
  return [...m.values()];
}

/** Ghép các phần lại thành kết quả cho từng ngựa. */
export function ketQuaRuiRo(tt, doiMinh, cacPhan) {
  const kq = [];
  const saiSoToiDa = cacPhan.reduce((a, x) => a + x.saiSoToiDa, 0);
  tt.ngua[doiMinh].forEach((p, h) => {
    const theoDoi = cacPhan[0].biDa[h].map((_, e) => cacPhan.reduce((a, x) => a + x.biDa[h][e], 0));
    const tong = theoDoi.reduce((a, b) => a + b, 0);
    if (trenDuong(p) || tong > 0) kq.push({ ngua: h, viTri: p, theoDoi, tong, saiSoToiDa });
  });
  return kq;
}

/**
 * Khả năng từng ngựa của đội `doiMinh` bị đá trước khi đến lượt mình lần sau, tính từ thế cờ tt (ngay sau nước
 * mình vừa đi). Nếu tt.luot vẫn là đội mình (còn được gieo tiếp) thì tính cả các lần gieo tiếp của mình trước.
 * @returns {{ ngua: number, viTri: number, theoDoi: number[], tong: number, saiSoToiDa: number }[]}
 *   theoDoi[e] = khả năng bị đội e đá (theo đúng thứ tự đi; ngựa bị đá rồi nằm ở chuồng, không bị tính lần nữa),
 *   tong = tổng các theoDoi. saiSoToiDa: con số thật chỉ có thể lớn hơn, tối đa chừng này (do bỏ nhánh rất nhỏ
 *   và giới hạn số lần gieo tiếp). Gồm các ngựa trên đường, và ngựa ra quân trong các lần gieo tiếp nếu có thể bị đá.
 */
export function khaNangBiDa(tt, doiMinh, o = {}) {
  const cacPhan = [];
  let phanPhoi = tt.thang === null ? [{ tt, p: 1 }] : [];
  for (const luot of cacLuotRuiRo(tt, doiMinh, o.L)) {
    const r = ruiRoMotLuot(phanPhoi, doiMinh, luot, o);
    cacPhan.push(r);
    phanPhoi = r.phanPhoi;
    if (o.ghiLog) o.ghiLog(luot.doi, phanPhoi.length);
  }
  return ketQuaRuiRo(tt, doiMinh, cacPhan.length ? cacPhan : [{ biDa: taoNguCanh(doiMinh, o).biDa, saiSoToiDa: 0 }]);
}
