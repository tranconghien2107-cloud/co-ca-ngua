// Bộ luật THAM CHIẾU của luồng kiểm định, viết lại độc lập từ file luật Word và YEU_CAU.md,
// không dùng lại hàm nào của src/engine.js. Dùng để so chéo: với cùng thế cờ và cú gieo,
// tập các thế cờ sau nước đi (vị trí, cỏ, Thầu, lượt, đội thắng) phải trùng với engine.
//
// Mã hoá vị trí giống engine (để so được): -1 chuồng xuất phát, 0..55 đường (55 tâm), 56..61 nấc 1..6.
// Theo luật 1.1.0 (chủ dự án quyết định 30/11/2026):
// - Buộc ra quân xét 12 ô PHÍA TRƯỚC ô ra quân, theo chiều mình đi (ngựa địch trong tầm đá của con mới ra).
// - Thầu 1 quân: lúc lên Thầu mà đội không còn ngựa nào khác trên đường vòng (ô ra quân .. tâm) thì
//   mỗi đội kia trả 12 thay vì 6.
// Theo luật 1.2.0 (chủ dự án chốt 03/12/2026): gieo đôi, ngựa vào chuồng được bằng cả đôi thì không được vào bằng
// một nửa; chỉ dùng một nửa để vào chuồng khi cả đôi không vào được.

const O = 56, MOI = 14, TAM = 55;
const abs = (d, p) => (MOI * d + p) % O;

function khoiTao(tt) {
  return { ngua: tt.ngua.map((a) => a.slice()), co: tt.co.slice(), thau: tt.thau, luot: tt.luot, thang: tt.thang };
}

function aiO(ngua, x) {
  for (let d = 0; d < 4; d++) for (let h = 0; h < 4; h++) {
    const p = ngua[d][h];
    if (p >= 0 && p <= TAM && abs(d, p) === x) return [d, h];
  }
  return null;
}

/** Đường đi từ bước p tới bước q (q <= 55) của đội d: các ô ở giữa đều trống. */
function giuaTrong(ngua, d, p, q) {
  for (let b = p + 1; b < q; b++) if (aiO(ngua, abs(d, b))) return false;
  return true;
}

/** Kết quả đi ngựa h của đội d thêm s bước, không đá. null nếu không được. */
function diThuong(ngua, d, h, s) {
  const p = ngua[d][h];
  if (p < 0 || p > TAM) return null;
  const q = p + s;
  if (q <= TAM) return giuaTrong(ngua, d, p, q) && !aiO(ngua, abs(d, q)) ? q : null;
  const k = q - TAM;
  if (k > 6) return null;
  if (!giuaTrong(ngua, d, p, TAM + 1)) return null; // kể cả ô tâm phải trống
  for (const x of ngua[d]) if (x > TAM && x - TAM <= k) return null;
  return q;
}

function soMoc(nd) {
  let k = 0;
  for (const n of [6, 5, 4, 3]) { if (nd.includes(TAM + n)) k++; else break; }
  return k;
}

function chuyenCo(tt, tu, den, c) { tt.co[tu] -= c; tt.co[den] += c; }

/** Thành tích: mảng độ xa giảm dần. */
const thanhTich = (nd) => nd.slice().sort((a, b) => b - a);
function cmpTT(a, b) { for (let i = 0; i < 4; i++) if (a[i] !== b[i]) return a[i] - b[i]; return 0; }

function ketThuc(tt, w) {
  const thua = [0, 1, 2, 3].filter((d) => d !== w);
  const chay = thua.filter((d) => !tt.ngua[d].includes(TAM + 6));
  const con = thua.filter((d) => tt.ngua[d].includes(TAM + 6));
  if (chay.length === 3) { for (const d of chay) chuyenCo(tt, d, w, 40); return; }
  for (const d of chay) chuyenCo(tt, d, w, 20);
  // Xếp hạng các đội không cháy, mức 6, 8, 10; hoà thì cùng mức của hạng thấp hơn trong nhóm hoà.
  const muc = [6, 8, 10];
  for (const d of con) {
    const t = thanhTich(tt.ngua[d]);
    const hon = con.filter((e) => cmpTT(thanhTich(tt.ngua[e]), t) > 0).length;
    const hoa = con.filter((e) => cmpTT(thanhTich(tt.ngua[e]), t) === 0).length; // gồm cả chính nó
    chuyenCo(tt, d, w, muc[hon + hoa - 1]);
  }
}

function vaoNac(tt, d, h, tu, den) {
  const truoc = soMoc(tt.ngua[d]);
  tt.ngua[d][h] = den;
  const k = den - TAM;
  const khac = [0, 1, 2, 3].filter((e) => e !== d);
  if (k === 1) for (const e of khac) chuyenCo(tt, d, e, 2);
  const sau = soMoc(tt.ngua[d]);
  if (sau === truoc) return;
  const moc = 7 - sau;
  const thang = tu <= TAM;
  if (moc === 3) { tt.thang = d; ketThuc(tt, d); return; }
  if (moc === 6 && thang && tt.thau === null) {
    tt.thau = d;
    const conNguaTrenSan = tt.ngua[d].some((p) => p >= 0 && p <= TAM); // con Thầu đã ở nấc 6
    for (const e of khac) chuyenCo(tt, e, d, conNguaTrenSan ? 6 : 12);
    return;
  }
  for (const e of khac) if (soMoc(tt.ngua[e]) < sau) chuyenCo(tt, e, d, thang ? 3 : 2);
}

function hetNuoc(tt, g) {
  if (tt.thang !== null) return tt;
  const them = g[0] === g[1] || g[0] + g[1] === 7 && (g[0] === 1 || g[0] === 6);
  if (!them) tt.luot = (tt.luot + 1) % 4;
  return tt;
}

/** Danh sách thế cờ sau nước đi (đã gồm cỏ, lượt). */
export function thamChieu(tt0, g) {
  const d = tt0.luot;
  const doi = g[0] === g[1];
  const S = g[0] + g[1];
  const ra = doi || (g[0] + g[1] === 7 && (g[0] === 1 || g[0] === 6));
  const tam = doi ? [g[0], S] : [S];
  const giaDa = doi ? (g[0] === 1 || g[0] === 6 ? 4 : 2) : 1;

  // ---- Ưu tiên 1: tìm mọi chuỗi đá, giữ chuỗi nhiều con nhất
  const ketQua = new Map();
  let maxCon = 0;
  const daGap = new Set();
  function timDa(tt, n) {
    const k = JSON.stringify(tt.ngua);
    if (daGap.has(k)) return;
    daGap.add(k);
    let co = false;
    for (let h = 0; h < 4; h++) {
      const p = tt.ngua[d][h];
      if (p < 0 || p > TAM) continue;
      for (const s of new Set(tam)) {
        const q = p + s;
        if (q > TAM || !giuaTrong(tt.ngua, d, p, q)) continue;
        const ai = aiO(tt.ngua, abs(d, q));
        if (!ai || ai[0] === d) continue;
        co = true;
        const t2 = khoiTao(tt);
        t2.ngua[ai[0]][ai[1]] = -1; t2.ngua[d][h] = q; chuyenCo(t2, ai[0], d, giaDa);
        timDa(t2, n + 1);
      }
    }
    if (ra) {
      const c = tt.ngua[d].indexOf(-1);
      const ai = aiO(tt.ngua, abs(d, 0));
      if (c >= 0 && ai && ai[0] !== d) {
        co = true;
        const t2 = khoiTao(tt);
        t2.ngua[ai[0]][ai[1]] = -1; t2.ngua[d][c] = 0; chuyenCo(t2, ai[0], d, giaDa);
        timDa(t2, n + 1);
      }
    }
    if (!co && n > 0) {
      if (n > maxCon) { maxCon = n; ketQua.clear(); }
      if (n === maxCon) ketQua.set(khoa(tt), tt);
    }
  }
  timDa(khoiTao(tt0), 0);
  if (ketQua.size) return [...ketQua.values()].map((t) => hetNuoc(t, g));

  const ds = [];
  const nd = tt0.ngua[d];
  const coTrongChuong = nd.includes(-1);
  const raDuoc = ra && coTrongChuong && !aiO(tt0.ngua, abs(d, 0));
  const lamRa = () => { const t = khoiTao(tt0); t.ngua[d][nd.indexOf(-1)] = 0; return t; };

  // ---- Ưu tiên 2
  if (raDuoc) {
    for (let x = 1; x <= 12; x++) {
      const ai = aiO(tt0.ngua, abs(d, x)); // ô thứ x phía trước ô ra quân
      if (ai) { if (ai[0] !== d) return [hetNuoc(lamRa(), g)]; break; }
    }
  }
  const diToi = (h, q) => {
    const t = khoiTao(tt0);
    const tu = t.ngua[d][h];
    if (q > TAM) vaoNac(t, d, h, tu, q);
    else t.ngua[d][h] = q;
    return t;
  };
  if (raDuoc) ds.push(lamRa());
  let duTong = false, nhich = false;
  for (let h = 0; h < 4; h++) {
    const q = diThuong(tt0.ngua, d, h, S);
    if (q !== null) { duTong = true; ds.push(diToi(h, q)); }
  }
  for (let h = 0; h < 4; h++) {
    const p = nd[h];
    if (p <= TAM || p === TAM + 6) continue;
    const k = p - TAM;
    if (nd.includes(p + 1)) continue;
    if (doi || S === k + 1) { nhich = true; ds.push(diToi(h, p + 1)); }
  }
  if (doi) {
    for (let h = 0; h < 4; h++) {
      const q = diThuong(tt0.ngua, d, h, g[0]);
      if (q === null) continue;
      // Luật 1.2.0: một nửa để vào chuồng chỉ khi ngựa đó không vào được bằng cả đôi (quá nấc 6 hoặc vướng ngựa mình).
      if (q > TAM) { if (diThuong(tt0.ngua, d, h, S) === null) ds.push(diToi(h, q)); }
      else if (!duTong && !raDuoc && !nhich) ds.push(diToi(h, q));
    }
  }
  if (!ds.length) ds.push(khoiTao(tt0));
  return ds.map((t) => hetNuoc(t, g));
}

/** Khoá so sánh: ngựa mỗi đội sắp xếp (ngựa cùng đội hoán đổi được), cỏ, Thầu, lượt, thắng. */
export function khoa(t) {
  return JSON.stringify([t.ngua.map((a) => a.slice().sort((x, y) => x - y)), t.co, t.thau, t.thang === null ? t.luot : -1, t.thang]);
}
