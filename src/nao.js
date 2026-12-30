// "Bộ não" của máy (giai đoạn 5): mạng nơ-ron nhỏ đoán số cỏ cuối ván của một đội từ thế cờ.
// Máy chọn nước bằng cách thử từng nước hợp lệ và chọn nước mà bộ não đoán có lợi nhất cho mình.
// Không phụ thuộc Node, chạy được trong trình duyệt (đủ nhỏ để chạy nhanh trên điện thoại).
//
// Mã hoá thế cờ nhìn từ đội "minh": các đội được xoay để đội mình là đội 0, đội đi ngay sau là đội 1, ...
// và đường vòng được xoay để ô ra quân của đội mình là ô 0. Như vậy một tình huống giống nhau ở bất kỳ màu nào
// đều cho cùng một đầu vào, bộ não học một lần dùng cho cả 4 màu.

import { LUAT } from './luat.config.js';
import { apDung, nuocHopLe, TAM, CHUONG, soMocDaChot } from './engine.js';
import { diemNuocMay } from './may_mo_rong.js';

const N = 56;
// Đầu vào: 4 đội × 56 ô (ô có ngựa của đội đó) + 4 đội × 6 nấc + 4 × số ngựa trong chuồng (one-hot 0..4)
// + 4 × số mốc đã chốt (0..3) + Thầu (đội nào, 4 + chưa có) + lượt kế là ai (4) + chênh cỏ 4 đội so với 300.
export const SO_DAU_VAO = 4 * N + 4 * 6 + 4 * 5 + 4 * 4 + 5 + 4 + 4;
// Đầu vào thêm (bộ não có soDauVao = SO_DAU_VAO_THEM, NHAT_KY 30/12/2026): với mỗi cặp (đội đá, đội bị đá) khác nhau
// (12 cặp): số ngựa bị đe doạ / 4 và tổng khả năng bị đá ước lượng ở một lần gieo; cộng tiến độ mỗi đội (tổng bước / 224).
export const SO_THEM = 12 * 2 + 4;
export const SO_DAU_VAO_THEM = SO_DAU_VAO + SO_THEM;
// Khả năng một lần gieo (hai xúc xắc) có một mặt bằng k hoặc tổng bằng k.
const P_TAM = new Float32Array(13);
for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) for (let k = 1; k <= 12; k++) if (a === k || b === k || a + b === k) P_TAM[k] += 1 / 36;

/** Ghi đầu vào thêm (nhìn từ đội minh) vào ra[tu .. tu + SO_THEM). Không xét ngựa chắn đường: chỉ là ước lượng. */
export function dacTrungThem(tt, minh, ra, tu = 0) {
  for (let i = 0; i < SO_THEM; i++) ra[tu + i] = 0;
  const xoay = (d) => (d - minh + 4) % 4;
  const oCua = (d, p) => (d * 14 + p) % N;
  for (let a = 0; a < 4; a++) {
    for (let t = 0; t < 4; t++) {
      if (a === t) continue;
      let dem = 0, kn = 0;
      for (const q of tt.ngua[t]) {
        if (q < 0 || q >= TAM) continue; // chỉ ngựa trên đường vòng, không tính tâm và chuồng
        const oT = oCua(t, q);
        let pMax = 0;
        for (const p of tt.ngua[a]) {
          if (p > TAM || p === TAM) continue;
          const k = (oT - oCua(a, p < 0 ? 0 : p) + N) % N; // ngựa ở chuồng: tính từ ô ra quân
          if (k >= 1 && k <= 12 && P_TAM[k] > pMax) pMax = P_TAM[k];
          if (p < 0 && k === 0 && pMax < 1 / 6) pMax = 1 / 6; // ra quân đá
        }
        if (pMax > 0) { dem++; kn += pMax; }
      }
      const c = xoay(a) * 3 + ((xoay(t) - xoay(a) + 4) % 4) - 1;
      ra[tu + c * 2] = dem / 4;
      ra[tu + c * 2 + 1] = kn;
    }
  }
  for (let d = 0; d < 4; d++) {
    let s = 0;
    for (const p of tt.ngua[d]) if (p > 0) s += p;
    ra[tu + 24 + xoay(d)] = s / 224;
  }
  return ra;
}

/** Mã hoá thế cờ nhìn từ đội `minh`. */
export function maHoa(tt, minh, L = LUAT, ra = new Float32Array(SO_DAU_VAO)) {
  ra.fill(0);
  let k = 0;
  const xoay = (d) => (d - minh + 4) % 4; // đội d trở thành đội xoay(d)
  for (let d = 0; d < 4; d++) {
    const r = xoay(d);
    for (const p of tt.ngua[d]) {
      if (p >= 0 && p <= TAM) {
        // Ô tuyệt đối của ngựa, xoay để ô ra quân của đội mình là 0.
        const o = ((d * 14 + p) - minh * 14 + N * 4) % N;
        ra[k + r * N + o] = 1;
      }
    }
  }
  k += 4 * N;
  for (let d = 0; d < 4; d++) {
    const r = xoay(d);
    for (const p of tt.ngua[d]) if (p > TAM) ra[k + r * 6 + (p - TAM - 1)] = 1;
  }
  k += 4 * 6;
  for (let d = 0; d < 4; d++) {
    const r = xoay(d);
    const c = tt.ngua[d].filter((p) => p === CHUONG).length;
    ra[k + r * 5 + c] = 1;
  }
  k += 4 * 5;
  for (let d = 0; d < 4; d++) {
    const r = xoay(d);
    ra[k + r * 4 + Math.min(3, soMocDaChot(tt.ngua[d]))] = 1;
  }
  k += 4 * 4;
  ra[k + (tt.thau === null ? 4 : xoay(tt.thau))] = 1;
  k += 5;
  ra[k + xoay(tt.luot)] = 1;
  k += 4;
  for (let d = 0; d < 4; d++) ra[k + xoay(d)] = (tt.co[d] - L.coBanDau) / 50;
  return ra;
}

/** Mạng 1 lớp ẩn: đầu vào → ẩn (tanh) → 1 đầu ra = (cỏ cuối ván của đội mình − 300) / 40. */
/** tanh xấp xỉ Padé bậc 7/6, sai lệch lớn nhất khoảng 0,0001. */
function tanhNhanh(x) {
  if (x > 4.97) return 1;
  if (x < -4.97) return -1;
  const x2 = x * x;
  return (x * (135135 + x2 * (17325 + x2 * (378 + x2)))) / (135135 + x2 * (62370 + x2 * (3150 + x2 * 28)));
}

export class Nao {
  constructor(soAn = 64, ngauNhien = Math.random, D = SO_DAU_VAO) {
    this.soAn = soAn;
    this.D = D; // SO_DAU_VAO, hoặc SO_DAU_VAO_THEM nếu có đầu vào thêm
    this.W1 = new Float32Array(soAn * D);
    this.b1 = new Float32Array(soAn);
    this.W2 = new Float32Array(soAn);
    this.b2 = 0;
    const s = 1 / Math.sqrt(SO_DAU_VAO);
    for (let i = 0; i < this.W1.length; i++) this.W1[i] = (ngauNhien() * 2 - 1) * s;
    for (let i = 0; i < soAn; i++) this.W2[i] = (ngauNhien() * 2 - 1) / Math.sqrt(soAn);
    this._an = new Float32Array(soAn);
  }

  /** Đoán (cỏ − 300) / 40. Chỉ đọc các đầu vào khác 0 cho nhanh. */
  doan(x) {
    const H = this.soAn, D = this.D, an = this._an;
    for (let j = 0; j < H; j++) an[j] = this.b1[j];
    const WT = this._WT;
    if (WT) {
      // Bản chuyển vị (chỉ có ở bộ não đã nạp để chơi): đọc bộ nhớ liền nhau nên nhanh hơn, kết quả y hệt.
      for (let i = 0; i < D; i++) {
        const v = x[i];
        if (v === 0) continue;
        const o = i * H;
        for (let j = 0; j < H; j++) an[j] += WT[o + j] * v;
      }
    } else {
      for (let i = 0; i < D; i++) {
        const v = x[i];
        if (v === 0) continue;
        for (let j = 0; j < H; j++) an[j] += this.W1[j * D + i] * v;
      }
    }
    let y = this.b2;
    if (WT) {
      // Bộ não nạp để chơi dùng tanh xấp xỉ (sai lệch dưới 0,0001, nhanh gấp khoảng 5 lần); lúc học vẫn dùng Math.tanh.
      for (let j = 0; j < H; j++) y += this.W2[j] * tanhNhanh(an[j]);
      return y;
    }
    for (let j = 0; j < H; j++) {
      an[j] = Math.tanh(an[j]);
      y += this.W2[j] * an[j];
    }
    return y;
  }

  /** Một bước học (giảm sai số bình phương) cho cặp (x, đích). Trả về sai số trước khi học. */
  hoc(x, dich, tocDo) {
    this._WT = null; // đang học thì W1 đổi, bỏ bản chuyển vị
    const y = this.doan(x);
    const e = y - dich;
    const H = this.soAn, D = this.D, an = this._an;
    this.b2 -= tocDo * e;
    for (let j = 0; j < H; j++) {
      const g = e * this.W2[j] * (1 - an[j] * an[j]);
      this.W2[j] -= tocDo * e * an[j];
      if (g === 0) continue;
      this.b1[j] -= tocDo * g;
      for (let i = 0; i < D; i++) {
        const v = x[i];
        if (v !== 0) this.W1[j * D + i] -= tocDo * g * v;
      }
    }
    return e;
  }

  /** Bản thưa (chỉ các đầu vào khác 0: chỉ số idx, giá trị val) để học nhanh trên dữ liệu lớn. */
  doanThua(idx, val, n) {
    const H = this.soAn, D = this.D, an = this._an;
    for (let j = 0; j < H; j++) an[j] = this.b1[j];
    for (let t = 0; t < n; t++) {
      const i = idx[t], v = val[t];
      for (let j = 0; j < H; j++) an[j] += this.W1[j * D + i] * v;
    }
    let y = this.b2;
    for (let j = 0; j < H; j++) { an[j] = Math.tanh(an[j]); y += this.W2[j] * an[j]; }
    return y;
  }

  hocThua(idx, val, n, dich, tocDo) {
    this._WT = null;
    const y = this.doanThua(idx, val, n);
    const e = y - dich;
    const H = this.soAn, D = this.D, an = this._an;
    this.b2 -= tocDo * e;
    for (let j = 0; j < H; j++) {
      const g = e * this.W2[j] * (1 - an[j] * an[j]);
      this.W2[j] -= tocDo * e * an[j];
      this.b1[j] -= tocDo * g;
      for (let t = 0; t < n; t++) this.W1[j * D + idx[t]] -= tocDo * g * val[t];
    }
    return e;
  }

  sangJson() {
    return { soAn: this.soAn, soDauVao: this.D, W1: Array.from(this.W1, (v) => +v.toFixed(5)), b1: Array.from(this.b1, (v) => +v.toFixed(5)), W2: Array.from(this.W2, (v) => +v.toFixed(5)), b2: +this.b2.toFixed(5) };
  }

  static tuJson(j) {
    if (j.soDauVao !== SO_DAU_VAO && j.soDauVao !== SO_DAU_VAO_THEM) throw new Error('Bộ não khác cách mã hoá');
    const n = new Nao(j.soAn, () => 0.5, j.soDauVao);
    n.W1.set(j.W1); n.b1.set(j.b1); n.W2.set(j.W2); n.b2 = j.b2;
    const H = n.soAn, D = n.D, WT = new Float32Array(H * D);
    for (let jj = 0; jj < H; jj++) for (let i = 0; i < D; i++) WT[i * H + jj] = n.W1[jj * D + i];
    n._WT = WT;
    return n;
  }
}

/** Giá trị (cỏ đoán được) của thế cờ với đội `minh`. Ván đã xong thì lấy đúng số cỏ. */
export function giaTri(nao, tt, minh, L = LUAT, dem) {
  if (tt.thang !== null) return tt.co[minh] - L.coBanDau;
  const x = maHoa(tt, minh, L, dem && dem.length >= nao.D ? dem : new Float32Array(nao.D));
  if (nao.D > SO_DAU_VAO) dacTrungThem(tt, minh, x, SO_DAU_VAO);
  return nao.doan(x) * 40;
}

/** Hàm chọn nước bằng bộ não: thử từng nước, chọn nước có giá trị cao nhất cho đội đang đi. */
export function taoChonNuocNao(nao, L = LUAT) {
  const dem = new Float32Array(SO_DAU_VAO_THEM);
  return (tt, g, ds) => {
    if (ds.length === 1) return 0;
    const minh = tt.luot;
    let tot = 0, max = -Infinity;
    for (let i = 0; i < ds.length; i++) {
      const v = giaTri(nao, apDung(tt, g, ds[i], L).tt, minh, L, dem);
      if (v > max) { max = v; tot = i; }
    }
    return tot;
  };
}

/**
 * Máy ghép: điểm của máy trọng số (ví dụ v006) cộng heSo × cỏ bộ não đoán. Hai cách đánh giá sai ở những chỗ khác nhau
 * nên ghép lại có thể bù cho nhau.
 */
export function taoChonNuocGhep(nao, may, heSo = 1, L = LUAT) {
  const dem = new Float32Array(SO_DAU_VAO_THEM);
  return (tt, g, ds) => {
    if (ds.length === 1) return 0;
    const minh = tt.luot;
    let tot = 0, max = -Infinity;
    for (let i = 0; i < ds.length; i++) {
      const sau = apDung(tt, g, ds[i], L).tt;
      const v = diemNuocMay(tt, sau, minh, may, L) + heSo * giaTri(nao, sau, minh, L, dem);
      if (v > max) { max = v; tot = i; }
    }
    return tot;
  };
}

// 21 cú gieo khác nhau của hai con xúc xắc, kèm số cách ra (1 với đôi, 2 với số khác nhau) trên 36.
const CU_GIEO = [];
for (let a = 1; a <= 6; a++) for (let b = a; b <= 6; b++) CU_GIEO.push([[a, b], a === b ? 1 : 2]);

/**
 * Máy ghép nhìn trước một lần gieo: với k nước tốt nhất theo cách chấm thường, thay số cỏ bộ não đoán cho thế cờ
 * ngay sau nước đó bằng trung bình qua 36 khả năng của lần gieo kế tiếp (của đội địch, hoặc của chính mình nếu
 * được gieo tiếp). Ở mỗi cú gieo, đội tới lượt chọn nước theo cách chấm thường của máy ghép.
 */
export function taoChonNuocGhepNhinTruoc(nao, may, heSo = 1, k = 3, L = LUAT) {
  const dem = new Float32Array(SO_DAU_VAO_THEM);
  const chamThuong = (tt, sau, doi) => diemNuocMay(tt, sau, doi, may, L) + heSo * giaTri(nao, sau, doi, L, dem);
  const kyVong = (sau, minh) => {
    if (sau.thang !== null) return giaTri(nao, sau, minh, L, dem);
    let tong = 0;
    for (const [g, w] of CU_GIEO) {
      const ds = nuocHopLe(sau, g, L);
      const p = sau.luot;
      let tt2 = apDung(sau, g, ds[0], L).tt;
      if (ds.length > 1) {
        let max = -Infinity;
        for (const n of ds) {
          const s2 = apDung(sau, g, n, L).tt;
          const v = chamThuong(sau, s2, p);
          if (v > max) { max = v; tt2 = s2; }
        }
      }
      tong += w * giaTri(nao, tt2, minh, L, dem);
    }
    return tong / 36;
  };
  return (tt, g, ds) => {
    if (ds.length === 1) return 0;
    const minh = tt.luot;
    const ung = ds.map((n, i) => {
      const sau = apDung(tt, g, n, L).tt;
      return { i, sau, may: diemNuocMay(tt, sau, minh, may, L), nao: giaTri(nao, sau, minh, L, dem) };
    });
    ung.sort((a, b) => b.may + heSo * b.nao - (a.may + heSo * a.nao));
    let tot = ung[0].i, max = -Infinity;
    for (const u of ung.slice(0, k)) {
      const v = u.may + heSo * kyVong(u.sau, minh);
      if (v > max) { max = v; tot = u.i; }
    }
    return tot;
  };
}
