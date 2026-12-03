// Engine luật Cờ cá ngựa (luật riêng của chủ dự án). Dùng chung cho trình duyệt và Node.
//
// Mã hoá vị trí một ngựa bằng "bước" kể từ ô ra quân của đội đó:
//   -1        : còn ở chuồng xuất phát
//   0..55     : trên đường vòng (0 = ô ra quân, 55 = tâm)
//   56..61    : trong chuồng đích, nấc 1..6 (nấc k = 55 + k)
// Cách mã hoá này trùng với "độ xa" dùng để xếp hạng cuối ván.
//
// Ô tuyệt đối trên đường vòng: (14 * doi + buoc) mod 56. Chiều đi và thứ tự lượt đều
// ngược chiều kim đồng hồ, tức là chỉ số ô tăng dần và đội kế tiếp là (doi + 1) mod 4.

import { LUAT } from './luat.config.js';

export const CHUONG = -1;
export const TAM = LUAT.buocToiTam; // 55
export const nac = (k) => TAM + k; // nấc k -> mã vị trí
export const laNac = (p) => p > TAM; // đang trong chuồng đích
export const soNac = (p) => (p > TAM ? p - TAM : 0);

export function oTuyetDoi(doi, buoc, L = LUAT) {
  return (doi * L.soOMoiDoi + buoc) % L.soODuongVong;
}

/** Trạng thái mới đầu ván. */
export function taoVanMoi(doiDiTruoc = 0, L = LUAT) {
  return {
    ngua: Array.from({ length: L.soDoi }, () => Array(L.soNguaMoiDoi).fill(CHUONG)),
    co: Array(L.soDoi).fill(L.coBanDau),
    thau: null, // đội có ngựa Thầu (null nếu chưa có)
    luot: doiDiTruoc,
    thang: null, // đội thắng khi ván kết thúc
  };
}

export function saoChep(tt) {
  return {
    ngua: tt.ngua.map((a) => a.slice()),
    co: tt.co.slice(),
    thau: tt.thau,
    luot: tt.luot,
    thang: tt.thang,
  };
}

// ---------------------------------------------------------------- tiện ích cú gieo

export function laDoi(g) {
  return g[0] === g[1];
}
export function la16(g) {
  return (g[0] === 1 && g[1] === 6) || (g[0] === 6 && g[1] === 1);
}
export function choRaQuan(g) {
  return laDoi(g) || la16(g);
}
export function duocGieoThem(g) {
  return laDoi(g) || la16(g);
}
export function coMoiConBiDa(g, L = LUAT) {
  if (laDoi(g)) return g[0] === 1 || g[0] === 6 ? L.coDa.doi16 : L.coDa.doiKhac;
  return L.coDa.thuong;
}

// ---------------------------------------------------------------- bàn cờ

/** Mảng 56 ô: -1 nếu trống, ngược lại doi*4 + chỉ số ngựa. */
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

/** Các ô từ buoc+1 đến den-1 (theo bước của đội) đều trống. */
function duongTrong(o, doi, tu, den, L) {
  for (let b = tu + 1; b < den; b++) if (o[oTuyetDoi(doi, b, L)] >= 0) return false;
  return true;
}

/** Số mốc đội đã chốt, tính từ trên xuống: 0 (chưa có 6), 1 (có 6), 2 (6,5), 3 (6,5,4), 4 (6,5,4,3 = thắng). */
export function soMocDaChot(nguaDoi) {
  let k = 0;
  for (let n = 6; n >= 3; n--) {
    if (nguaDoi.includes(nac(n))) k++;
    else break;
  }
  return k;
}
export const mocTuSoMoc = (k) => 7 - k; // 1 -> mốc 6, 2 -> mốc 5, 3 -> mốc 4, 4 -> mốc 3

/** Có ngựa mình nào trong chuồng đích ở nấc <= k không (chặn vào nấc k). */
function chanTrongChuong(nguaDoi, k) {
  for (const p of nguaDoi) if (laNac(p) && soNac(p) <= k) return true;
  return false;
}

/**
 * Thử đi ngựa một số bước (không đá). Trả về vị trí đích, hoặc null nếu không hợp lệ.
 * Dùng cho nước đi thường và lên chuồng. Ô đích phải trống.
 */
function thuDi(tt, o, doi, h, buoc, L) {
  const p = tt.ngua[doi][h];
  if (p < 0 || p > TAM) return null;
  const q = p + buoc;
  if (q <= TAM) {
    if (!duongTrong(o, doi, p, q, L)) return null;
    if (o[oTuyetDoi(doi, q, L)] >= 0) return null;
    return q;
  }
  // Lên chuồng: không vượt ngựa nào trên đường còn lại (kể cả ở tâm), nấc <= 6, không vượt ngựa mình trong chuồng.
  const k = q - TAM;
  if (k > L.soNacChuong) return null;
  if (!duongTrong(o, doi, p, TAM + 1, L)) return null;
  if (chanTrongChuong(tt.ngua[doi], k)) return null;
  return q;
}

// ---------------------------------------------------------------- sinh nước đi

/**
 * Liệt kê mọi nước hợp lệ của đội đang đi với cú gieo g, đã áp dụng thứ tự ưu tiên bắt buộc.
 * Mỗi nước là một object:
 *   { loai: 'da', buoc: [{ngua, tu, den, biDa: {doi, ngua}}...], soCon }
 *   { loai: 'raQuan', ngua }
 *   { loai: 'di', ngua, tu, den, motNua: bool }   (đi trên đường hoặc lên chuồng)
 *   { loai: 'nhich', ngua, tu, den }              (trong chuồng lên 1 nấc)
 *   { loai: 'boLuot' }                            (không có nước hợp lệ)
 * Mỗi nước kèm `buocBuoc`: lý do ưu tiên áp dụng ('da' | 'raQuan' | 'doi' | 'tuDo').
 */
export function nuocHopLe(tt, g, L = LUAT) {
  if (tt.thang !== null) return [];
  const doi = tt.luot;
  const doiGieo = laDoi(g);
  const tong = g[0] + g[1];
  const nua = g[0];
  const tam = doiGieo ? [nua, tong] : [tong];
  const o = banDo(tt.ngua, L);
  const nguaMinh = tt.ngua[doi];

  // ---- Ưu tiên 1: buộc đá
  const da = sinhNuocDa(tt, g, tam, L);
  if (da.length) return da;

  // ---- Ưu tiên 2: buộc ra quân
  const conTrongChuong = nguaMinh.indexOf(CHUONG);
  const oRaQuan = oTuyetDoi(doi, 0, L);
  const raQuanDuoc = choRaQuan(g) && conTrongChuong >= 0 && o[oRaQuan] < 0;
  const raQuan = raQuanDuoc ? { loai: 'raQuan', ngua: conTrongChuong } : null;
  if (raQuanDuoc && buocRaQuan(o, doi, L)) return [{ ...raQuan, uuTien: 'raQuan' }];

  // ---- Ưu tiên 3 và 4
  const ds = [];
  if (raQuan) ds.push(raQuan);
  let coNuocDuTong = false;
  for (let h = 0; h < nguaMinh.length; h++) {
    const q = thuDi(tt, o, doi, h, tong, L);
    if (q !== null) {
      ds.push({ loai: 'di', ngua: h, tu: nguaMinh[h], den: q, motNua: false });
      coNuocDuTong = true;
    }
  }
  let coNhich = false;
  for (let h = 0; h < nguaMinh.length; h++) {
    const p = nguaMinh[h];
    if (!laNac(p)) continue;
    const k = soNac(p);
    if (k >= L.soNacChuong) continue;
    if (!(doiGieo || tong === k + 1)) continue;
    if (nguaMinh.includes(p + 1)) continue;
    ds.push({ loai: 'nhich', ngua: h, tu: p, den: p + 1 });
    coNhich = true;
  }
  if (doiGieo) {
    // Được dùng một nửa để lên chuồng. Luật 1.2.0 (anh Hiền chốt 03/12/2026): nếu ngựa đó vào chuồng được bằng
    // cả đôi thì không đưa ra cách vào bằng một nửa (vào nấc thấp hơn là nước bất lợi, không ai chọn).
    for (let h = 0; h < nguaMinh.length; h++) {
      const q = thuDi(tt, o, doi, h, nua, L);
      if (q === null || !laNac(q)) continue;
      if (L.nuaVaoChuongChiKhiKhongVaoHet && thuDi(tt, o, doi, h, tong, L) !== null) continue;
      ds.push({ loai: 'di', ngua: h, tu: nguaMinh[h], den: q, motNua: true });
    }
    // Mục 1.3(c): một nửa ngoài đường chỉ khi không đi đủ tổng, không ra quân, không nhích được.
    if (!coNuocDuTong && !raQuan && !coNhich) {
      for (let h = 0; h < nguaMinh.length; h++) {
        const q = thuDi(tt, o, doi, h, nua, L);
        if (q !== null && !laNac(q)) ds.push({ loai: 'di', ngua: h, tu: nguaMinh[h], den: q, motNua: true });
      }
    }
  }
  const uuTien = doiGieo ? 'doi' : 'tuDo';
  if (!ds.length) return [{ loai: 'boLuot', uuTien }];
  return ds.map((n) => ({ ...n, uuTien }));
}

/**
 * Ưu tiên 2: quân gần nhất trong 1..12 ô PHÍA TRƯỚC ô ra quân (theo chiều mình đi, tức bước 1..12
 * của đội mình) là ngựa địch, nghĩa là con mới ra có thể đá nó ở nước sau. Chủ dự án xác nhận 30/11/2026.
 */
function buocRaQuan(o, doi, L) {
  for (let d = 1; d <= L.tamBuocRaQuan; d++) {
    const v = o[oTuyetDoi(doi, d, L)];
    if (v >= 0) return Math.floor(v / L.soNguaMoiDoi) !== doi;
  }
  return false;
}

/**
 * Ưu tiên 1. Duyệt mọi chuỗi đá (đá hết, đá dây chuyền, ra quân đá), giữ các kết cục
 * đá được nhiều con nhất. Mỗi kết cục khác nhau là một nước để người chơi chọn.
 */
function sinhNuocDa(tt, g, tam, L) {
  const doi = tt.luot;
  const choRa = choRaQuan(g);
  const motNguaThoi = !laDoi(g) && !L.daHetKhiKhongPhaiDoi;
  const ketCuc = new Map(); // khoá trạng thái -> {buoc, soCon}
  const daXet = new Set();

  const ngua = tt.ngua.map((a) => a.slice());

  function cacBuocDa(nguaDaDa) {
    const o = banDo(ngua, L);
    const res = [];
    const minh = ngua[doi];
    for (let h = 0; h < minh.length; h++) {
      if (nguaDaDa !== null && nguaDaDa !== h) continue;
      const p = minh[h];
      if (p < 0 || p > TAM) continue;
      for (const s of tam) {
        const q = p + s;
        if (q > TAM) continue;
        if (!duongTrong(o, doi, p, q, L)) continue;
        const v = o[oTuyetDoi(doi, q, L)];
        if (v < 0) continue;
        const dv = Math.floor(v / L.soNguaMoiDoi);
        if (dv === doi) continue;
        res.push({ ngua: h, tu: p, den: q, biDa: { doi: dv, ngua: v % L.soNguaMoiDoi } });
      }
    }
    // Ra quân đá: ô ra quân có ngựa địch.
    if (choRa && nguaDaDa === null) {
      const c = minh.indexOf(CHUONG);
      if (c >= 0) {
        const v = o[oTuyetDoi(doi, 0, L)];
        if (v >= 0 && Math.floor(v / L.soNguaMoiDoi) !== doi) {
          res.push({ ngua: c, tu: CHUONG, den: 0, biDa: { doi: Math.floor(v / L.soNguaMoiDoi), ngua: v % L.soNguaMoiDoi } });
        }
      }
    }
    return res;
  }

  function duyet(chuoi, nguaDaDa) {
    const khoa = ngua.map((a) => a.join(',')).join('|') + '#' + (motNguaThoi ? nguaDaDa : '');
    if (daXet.has(khoa)) return;
    daXet.add(khoa);
    const buoc = cacBuocDa(nguaDaDa);
    if (!buoc.length) {
      if (chuoi.length) {
        const k = ngua.map((a) => a.join(',')).join('|');
        if (!ketCuc.has(k)) ketCuc.set(k, { buoc: chuoi.slice(), soCon: chuoi.length });
      }
      return;
    }
    for (const b of buoc) {
      const viTriBiDa = ngua[b.biDa.doi][b.biDa.ngua];
      ngua[doi][b.ngua] = b.den;
      ngua[b.biDa.doi][b.biDa.ngua] = CHUONG;
      chuoi.push(b);
      duyet(chuoi, motNguaThoi ? b.ngua : null);
      chuoi.pop();
      ngua[b.biDa.doi][b.biDa.ngua] = viTriBiDa;
      ngua[doi][b.ngua] = b.tu;
    }
  }

  duyet([], null);
  if (!ketCuc.size) return [];
  let max = 0;
  for (const v of ketCuc.values()) max = Math.max(max, v.soCon);
  const ds = [];
  for (const v of ketCuc.values()) if (v.soCon === max) ds.push({ loai: 'da', buoc: v.buoc, soCon: v.soCon, uuTien: 'da' });
  return ds;
}

/** Bước (theo đội doiKhac) của ô đang là bước `buoc` của đội `doi`. */
export function doiBuoc(doi, buoc, doiKhac, L = LUAT) {
  const o = oTuyetDoi(doi, buoc, L);
  return (o - doiKhac * L.soOMoiDoi + L.soODuongVong * 4) % L.soODuongVong;
}

// ---------------------------------------------------------------- áp dụng nước đi

/**
 * Áp dụng một nước (lấy từ nuocHopLe) cho cú gieo g. Trả về { tt, suKien }.
 * suKien là danh sách thay đổi cỏ và diễn biến, đủ để hiển thị +/− và ghi nhật ký:
 *   { loai: 'da' | 'thau' | 'moc' | 'sap1' | 'ketThuc' | ..., tu: doi trả, den: doi nhận, co, ... }
 */
export function apDung(ttCu, g, nuoc, L = LUAT) {
  const tt = saoChep(ttCu);
  const doi = tt.luot;
  const suKien = [];
  const tra = (tu, den, co, lyDo) => {
    if (co === 0 || tu === den) return;
    tt.co[tu] -= co;
    tt.co[den] += co;
    suKien.push({ loai: 'co', tu, den, co, lyDo });
  };

  if (nuoc.loai === 'da') {
    const moiCon = coMoiConBiDa(g, L);
    for (const b of nuoc.buoc) {
      tt.ngua[doi][b.ngua] = b.den;
      tt.ngua[b.biDa.doi][b.biDa.ngua] = CHUONG;
      suKien.push({ loai: 'da', ngua: b.ngua, tu: b.tu, den: b.den, biDa: b.biDa });
      tra(b.biDa.doi, doi, moiCon, 'da');
    }
  } else if (nuoc.loai === 'raQuan') {
    tt.ngua[doi][nuoc.ngua] = 0;
    suKien.push({ loai: 'raQuan', ngua: nuoc.ngua });
  } else if (nuoc.loai === 'di' || nuoc.loai === 'nhich') {
    const truoc = soMocDaChot(tt.ngua[doi]);
    tt.ngua[doi][nuoc.ngua] = nuoc.den;
    suKien.push({ loai: nuoc.loai, ngua: nuoc.ngua, tu: nuoc.tu, den: nuoc.den, motNua: !!nuoc.motNua });
    if (laNac(nuoc.den)) xuLyVaoNac(tt, doi, nuoc, truoc, suKien, tra, L);
  } else if (nuoc.loai === 'boLuot') {
    suKien.push({ loai: 'boLuot' });
  } else {
    throw new Error('Nước không hợp lệ: ' + JSON.stringify(nuoc));
  }

  if (tt.thang === null) {
    const tiep = duocGieoThem(g) && (nuoc.loai !== 'boLuot' || L.gieoTiepKhiKhongCoNuoc);
    if (!tiep) tt.luot = (doi + 1) % L.soDoi;
    suKien.push({ loai: tiep ? 'gieoTiep' : 'hetLuot' });
  }
  return { tt, suKien };
}

function xuLyVaoNac(tt, doi, nuoc, mocTruoc, suKien, tra, L) {
  const k = soNac(nuoc.den);
  const lenThang = !laNac(nuoc.tu); // từ đường hoặc tâm vào thẳng nấc
  const khac = [];
  for (let d = 0; d < L.soDoi; d++) if (d !== doi) khac.push(d);

  if (k === 1) {
    for (const d of khac) tra(doi, d, L.coSap1, 'sap1');
    suKien.push({ loai: 'sap1', doi });
  }

  const mocSau = soMocDaChot(tt.ngua[doi]);
  if (mocSau <= mocTruoc) return;
  if (mocSau - mocTruoc !== 1) throw new Error('Lỗi engine: chốt hơn một mốc trong một nước');
  const moc = mocTuSoMoc(mocSau);

  if (moc === 3) {
    tt.thang = doi;
    suKien.push({ loai: 'chotMoc', doi, moc, lenThang });
    ketThucVan(tt, doi, suKien, tra, L);
    return;
  }
  if (moc === 6 && lenThang && tt.thau === null) {
    tt.thau = doi;
    // Thầu 1 quân: lúc lên Thầu, đội không còn ngựa nào khác trên đường vòng (bước 0..55).
    const motQuan = !tt.ngua[doi].some((p, h) => h !== nuoc.ngua && p >= 0 && p <= TAM);
    suKien.push({ loai: 'thau', doi, motQuan });
    for (const d of khac) tra(d, doi, motQuan ? L.coThauMotQuan : L.coThau, motQuan ? 'thauMotQuan' : 'thau');
    return;
  }
  const muc = lenThang ? L.coMocLenThang : L.coMocNhich;
  suKien.push({ loai: 'chotMoc', doi, moc, lenThang });
  for (const d of khac) if (soMocDaChot(tt.ngua[d]) < mocSau) tra(d, doi, muc, 'moc' + moc);
}

// ---------------------------------------------------------------- kết thúc ván

/** So thành tích: >0 nếu a tốt hơn b, 0 nếu hoà. */
export function soThanhTich(nguaA, nguaB) {
  const a = nguaA.slice().sort((x, y) => y - x);
  const b = nguaB.slice().sort((x, y) => y - x);
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i];
  return 0;
}

/** Tính mức mỗi đội thua phải trả cho đội thắng. Trả về mảng [{doi, co, chay, hang}]. */
export function tinhTraKetThuc(ngua, doiThang, L = LUAT) {
  const thua = [];
  for (let d = 0; d < L.soDoi; d++) if (d !== doiThang) thua.push(d);
  const chay = thua.filter((d) => soMocDaChot(ngua[d]) === 0);
  const khongChay = thua.filter((d) => soMocDaChot(ngua[d]) > 0);
  const kq = [];
  const caBaChay = chay.length === thua.length;
  for (const d of chay) kq.push({ doi: d, co: caBaChay ? L.coChayCaBa : L.coChay, chay: true, hang: null });

  khongChay.sort((x, y) => soThanhTich(ngua[y], ngua[x]));
  let i = 0;
  while (i < khongChay.length) {
    let j = i;
    while (j + 1 < khongChay.length && soThanhTich(ngua[khongChay[i]], ngua[khongChay[j + 1]]) === 0) j++;
    // Các đội hoà cùng trả theo mức của hạng thấp hơn (hạng j).
    for (let t = i; t <= j; t++) kq.push({ doi: khongChay[t], co: L.coThuaTheoHang[j], chay: false, hang: i + 1 });
    i = j + 1;
  }
  return kq;
}

function ketThucVan(tt, doiThang, suKien, tra, L) {
  const ds = tinhTraKetThuc(tt.ngua, doiThang, L);
  for (const x of ds) tra(x.doi, doiThang, x.co, x.chay ? 'chay' : 'thuaHang' + x.hang);
  suKien.push({ loai: 'ketThuc', thang: doiThang, chiTiet: ds });
}

// ---------------------------------------------------------------- chọn người đi trước

/** Cả 4 đội gieo, tổng cao nhất đi trước, hoà thì những đội hoà gieo lại. */
export function chonNguoiDiTruoc(xucXac, L = LUAT) {
  let ung = Array.from({ length: L.soDoi }, (_, i) => i);
  const lich = [];
  for (;;) {
    const vong = ung.map((d) => ({ doi: d, g: xucXac.gieo() }));
    lich.push(vong);
    const max = Math.max(...vong.map((v) => v.g[0] + v.g[1]));
    ung = vong.filter((v) => v.g[0] + v.g[1] === max).map((v) => v.doi);
    if (ung.length === 1) return { doi: ung[0], lich };
  }
}

// ---------------------------------------------------------------- kiểm tra trạng thái

/** Ném lỗi nếu trạng thái vi phạm bất biến. Dùng trong kiểm thử và mô phỏng. */
export function kiemTraBatBien(tt, L = LUAT) {
  const o = new Map();
  let tong = 0;
  for (let d = 0; d < L.soDoi; d++) {
    tong += tt.co[d];
    const nacDung = new Set();
    for (let h = 0; h < L.soNguaMoiDoi; h++) {
      const p = tt.ngua[d][h];
      if (!Number.isInteger(p) || p < -1 || p > TAM + L.soNacChuong) throw new Error(`Vị trí sai: đội ${d} ngựa ${h} = ${p}`);
      if (p >= 0 && p <= TAM) {
        const x = oTuyetDoi(d, p, L);
        if (o.has(x)) throw new Error(`Hai ngựa cùng ô ${x}`);
        o.set(x, d);
      } else if (p > TAM) {
        if (nacDung.has(p)) throw new Error(`Hai ngựa đội ${d} cùng nấc ${p - TAM}`);
        nacDung.add(p);
      }
    }
  }
  if (tong !== L.coBanDau * L.soDoi) throw new Error(`Tổng cỏ sai: ${tong}`);
  if (tt.thau !== null && !tt.ngua[tt.thau].includes(nac(6))) throw new Error('Có Thầu mà đội đó không có ngựa nấc 6');
}
