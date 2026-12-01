// Sinh lời giải thích tiếng Việt từ số liệu phân tích. Chạy không cần mạng.
//
// Cách trình bày theo YEU_CAU.md mục 3.C.1:
//   - Kết quả chính: lợi thế bằng cỏ tính đến cuối ván so với từng nước khác (ví dụ +5 cỏ).
//   - Ngắn hạn: điều xảy ra ngay trong nước đi và khả năng bị đá ở lượt sau.
//   - Dài hạn: các khoản cỏ về sau chênh nhau thế nào (Thầu, mốc, bị đá, cháy...).
//   - Không hiện xác suất thắng hay sai số. Chênh nhỏ hơn sai số thì nói "gần như ngang nhau".

import { LUAT, TEN_DOI } from './luat.config.js';
import { TAM, CHUONG, laNac, soNac, oTuyetDoi } from './engine.js';
import { KHOAN, congKhoan, NGUONG_NGANG } from './phan_tich.js';

export function soDep(x, chuSo = 1) {
  const r = Math.round(x * 10 ** chuSo) / 10 ** chuSo;
  return (Object.is(r, -0) ? 0 : r).toLocaleString('vi-VN', { maximumFractionDigits: chuSo });
}
const coDau = (x) => (x > 0 ? '+' : x < 0 ? '−' : '') + soDep(Math.abs(x));
const phanTram = (p) => (p < 0.005 && p > 0 ? 'dưới 1%' : soDep(p * 100, 0) + '%');

export function viTriChu(p) {
  if (p === CHUONG) return 'chuồng xuất phát';
  if (p === 0) return 'ô ra quân';
  if (p === TAM) return 'tâm';
  if (laNac(p)) return 'nấc ' + soNac(p);
  return 'ô ' + p;
}

/** Mô tả một nước bằng lời. Ngựa đánh số từ 1. Ô tính theo số bước từ ô ra quân của đội mình. */
export function moTaNuoc(nuoc) {
  const ten = (h) => 'ngựa ' + (h + 1);
  switch (nuoc.loai) {
    case 'raQuan':
      return `Ra quân (${ten(nuoc.ngua)})`;
    case 'di':
      return `Đi ${ten(nuoc.ngua)} từ ${viTriChu(nuoc.tu)} ${laNac(nuoc.den) ? 'lên' : 'tới'} ${viTriChu(nuoc.den)}${nuoc.motNua ? ' (dùng một nửa)' : ''}`;
    case 'nhich':
      return `Nhích ${ten(nuoc.ngua)} từ ${viTriChu(nuoc.tu)} lên ${viTriChu(nuoc.den)}`;
    case 'da': {
      const cac = nuoc.buoc.map((b) => `${b.tu === CHUONG ? 'ra quân' : ten(b.ngua)} đá ${TEN_DOI[b.biDa.doi]} ở ${viTriChu(b.den)}`);
      return `Đá ${nuoc.soCon} con: ${cac.join(', ')}`;
    }
    case 'boLuot':
      return 'Không có nước đi';
    default:
      return nuoc.loai;
  }
}

/** Mô tả các khoản cỏ phát sinh ngay trong nước đi, nhìn từ đội `doi`. */
export function suKienNgay(suKien, doi) {
  const ra = [];
  const da = suKien.filter((s) => s.loai === 'co' && s.lyDo === 'da' && s.den === doi);
  if (da.length) {
    const theoDoi = {};
    for (const s of da) theoDoi[s.tu] = (theoDoi[s.tu] || 0) + s.co;
    const tong = da.reduce((a, s) => a + s.co, 0);
    ra.push(`đá ${da.length} con (${Object.keys(theoDoi).map((d) => TEN_DOI[d]).join(', ')}), thu ${tong} cỏ`);
  }
  const thau = suKien.find((s) => s.loai === 'thau');
  if (thau) {
    const thu = suKien.filter((s) => s.loai === 'co' && s.lyDo.startsWith('thau')).reduce((a, s) => a + s.co, 0);
    ra.push(`${thau.motQuan ? 'lên Thầu 1 quân' : 'lên Thầu'}, thu ${thu} cỏ`);
  }
  for (const s of suKien.filter((x) => x.loai === 'chotMoc')) {
    if (s.moc === 3) ra.push('chốt mốc 3, thắng ván');
    else {
      const thu = suKien.filter((x) => x.loai === 'co' && x.lyDo === 'moc' + s.moc).reduce((a, x) => a + x.co, 0);
      ra.push(`chốt mốc ${s.moc}${thu ? `, thu ${thu} cỏ` : ' (không thu được cỏ vì các đội kia đã có mốc này)'}`);
    }
  }
  const ketThuc = suKien.find((s) => s.loai === 'ketThuc');
  if (ketThuc) {
    const thu = ketThuc.chiTiet.reduce((a, x) => a + x.co, 0);
    ra.push(`thu ${thu} cỏ thắng ván`);
  }
  if (suKien.some((s) => s.loai === 'sap1')) ra.push('rơi vào nấc 1 nên bị sập 1, mất 6 cỏ');
  if (suKien.some((s) => s.loai === 'raQuan')) ra.push('ra thêm 1 quân');
  if (suKien.some((s) => s.loai === 'gieoTiep')) ra.push('được gieo tiếp');
  return ra;
}

/**
 * Lời giải thích cho một lần phân tích.
 * @param {object} o
 * @param {object[]} o.bang       kết quả tongHop (đã sắp xếp, phần tử đầu là nước tốt nhất)
 * @param {Function} o.chenh      (i, k) -> { hieu, saiSo, ngang } theo chỉ số nước gốc
 * @param {object[]} o.sauNuoc    sauNuoc[chiSo] = { tt, suKien } khi áp dụng nước đó
 * @param {object} o.ruiRo        ruiRo[chiSo] = kết quả khaNangBiDa sau nước đó (có thể thiếu)
 * @param {object} o.ruiRoTruoc   khaNangBiDa của thế cờ trước khi đi (có thể thiếu)
 * @param {number} o.doi
 * @returns {{ tomTat: string, chiTiet: string[], bangNuoc: object[] }}
 */
export function giaiThich({ bang, chenh, sauNuoc, ruiRo = {}, doi }) {
  const tot = bang[0];
  const bangNuoc = bang.map((x, thuHang) => ({
    thuHang: thuHang + 1,
    moTa: moTaNuoc(x.nuoc),
    loiThe: x === tot ? null : -x.chenhSoVoiTot, // nước tốt nhất hơn nước này bao nhiêu cỏ
    ngangNuocTot: x.ngangVoiTot,
    coCuoiVan: x.coKyVong,
  }));

  if (bang.length === 1) {
    const tomTat = `Chỉ có một nước hợp lệ: ${moTaNuoc(tot.nuoc)}.`;
    const chiTiet = [];
    const ngay = suKienNgay(sauNuoc[tot.chiSo].suKien, doi);
    if (ngay.length) chiTiet.push('Ngay trong nước này: ' + ngay.join('; ') + '.');
    chiTiet.push(`Tính đến cuối ván, đội ${TEN_DOI[doi]} dự kiến còn khoảng ${soDep(tot.coKyVong, 0)} cỏ.`);
    return { tomTat, chiTiet, bangNuoc };
  }

  // Kết quả chính: lợi thế so với từng nước khác.
  const nhi = bang[1];
  const ngangHet = bang.slice(1).filter((x) => x.ngangVoiTot);
  let tomTat;
  if (nhi.ngangVoiTot) {
    tomTat = `${moTaNuoc(tot.nuoc)} và ${ngangHet.length === 1 ? moTaNuoc(nhi.nuoc).toLowerCase() : ngangHet.length + ' nước khác'} gần như ngang nhau. Nhỉnh nhất là ${moTaNuoc(tot.nuoc).toLowerCase()}.`;
  } else {
    tomTat = `Nên ${moTaNuoc(tot.nuoc).toLowerCase()}: lợi hơn nước tốt thứ hai khoảng ${coDau(-nhi.chenhSoVoiTot)} cỏ tính đến cuối ván.`;
  }

  const chiTiet = [];
  chiTiet.push('Lợi thế tính đến cuối ván so với từng nước khác:');
  for (const x of bang.slice(1)) {
    chiTiet.push(
      x.ngangVoiTot
        ? `  • So với "${moTaNuoc(x.nuoc)}": gần như ngang nhau (chênh ${soDep(Math.abs(x.chenhSoVoiTot))} cỏ, ${Math.abs(x.chenhSoVoiTot) < NGUONG_NGANG ? 'dưới ' + soDep(NGUONG_NGANG) + ' cỏ' : `nhưng sau ${x.soVan.toLocaleString('vi-VN')} ván vẫn chưa chắc bên nào hơn`}).`
        : `  • Hơn "${moTaNuoc(x.nuoc)}" khoảng ${coDau(-x.chenhSoVoiTot)} cỏ.`
    );
  }

  // Ngắn hạn: so nước tốt nhất với nước tốt thứ hai.
  const nganHan = [];
  const ngayTot = suKienNgay(sauNuoc[tot.chiSo].suKien, doi);
  const ngayNhi = suKienNgay(sauNuoc[nhi.chiSo].suKien, doi);
  if (ngayTot.length) nganHan.push('Ngay trong nước này: ' + ngayTot.join('; ') + '.');
  if (ngayNhi.length) nganHan.push(`Nếu ${moTaNuoc(nhi.nuoc).toLowerCase()} thì: ${ngayNhi.join('; ')}.`);
  const nguyTot = nguaNguyHiem(ruiRo[tot.chiSo]);
  const nguyNhi = nguaNguyHiem(ruiRo[nhi.chiSo]);
  // Nước còn được gieo tiếp: rủi ro đã tính cả các lần gieo tiếp của mình (đi như máy) rồi mới tới địch.
  const gieoTiep = (x) => sauNuoc[x.chiSo].tt.thang === null && sauNuoc[x.chiSo].tt.luot === doi;
  const moDau = (x, nguy) => {
    const tien = x === tot ? 'Sau nước này' : `Nếu ${moTaNuoc(x.nuoc).toLowerCase()}`;
    const thoiDiem = gieoTiep(x)
      ? 'mình còn được gieo tiếp; tính cả các lần gieo tiếp (giả định đi như máy) rồi tới lượt 3 đội địch'
      : 'ở lượt sau';
    return nguy.length
      ? `${tien}, ${thoiDiem}: ${nguy.map(moTaNguy).join('; ')}.`
      : `${tien}, ${thoiDiem}: không ngựa nào của mình đáng lo bị đá.`;
  };
  if (ruiRo[tot.chiSo]) nganHan.push(moDau(tot, nguyTot));
  if (ruiRo[nhi.chiSo]) nganHan.push(moDau(nhi, nguyNhi));
  if (nganHan.length) chiTiet.push('Ngắn hạn:', ...nganHan.map((s) => '  • ' + s));

  // Dài hạn: các khoản cỏ về sau (trừ phần phát sinh ngay) chênh nhau thế nào.
  const ngayKhoan = (x) => {
    const k = Array(KHOAN.length).fill(0);
    congKhoan(sauNuoc[x.chiSo].suKien, doi, k);
    return k;
  };
  const kTot = ngayKhoan(tot), kNhi = ngayKhoan(nhi);
  const veSau = KHOAN.map((ten, c) => ({ ten, hieu: tot.khoanTB[c] - kTot[c] - (nhi.khoanTB[c] - kNhi[c]) }))
    .filter((x) => Math.abs(x.hieu) >= 0.3)
    .sort((a, b) => Math.abs(b.hieu) - Math.abs(a.hieu));
  const daiHan = veSau.slice(0, 4).map((x) => loiDaiHan(x.ten, x.hieu));
  if (daiHan.length) {
    chiTiet.push(`Dài hạn (so với ${moTaNuoc(nhi.nuoc).toLowerCase()}, tính trung bình từ sau nước này đến cuối ván):`, ...daiHan.map((s) => '  • ' + s));
  }

  // Yếu tố khác: thế cờ sau nước được chọn (ngựa địch phía sau, tầm ra quân của địch, Thầu), và nước
  // nhìn có vẻ lợi ngay mà về lâu dài kém.
  const khac = yeuToTheCo(sauNuoc[tot.chiSo].tt, doi);
  const coNgay = (x) => ngayKhoan(x).reduce((a, b) => a + b, 0);
  for (const x of bang.slice(1)) {
    if (coNgay(x) > coNgay(tot) && !x.ngangVoiTot) {
      khac.push(`"${moTaNuoc(x.nuoc)}" thu được nhiều cỏ hơn ngay (${coDau(coNgay(x))} so với ${coDau(coNgay(tot))}), nhưng tính đến cuối ván vẫn kém ${soDep(-x.chenhSoVoiTot)} cỏ.`);
    }
  }
  if (nguyTot.length && nguyNhi.length === 0 && !nhi.ngangVoiTot) {
    khac.push('Nước được chọn để ngựa đứng trong tầm đá, nhưng tính cả ván vẫn lợi hơn nước an toàn.');
  }
  chiTiet.push('Yếu tố khác (sau nước được chọn):', ...(khac.length ? khac : ['Không có gì khác đáng chú ý.']).map((s) => '  • ' + s));

  chiTiet.push(`Dự kiến cỏ cuối ván của đội ${TEN_DOI[doi]} nếu đi nước được chọn: khoảng ${soDep(tot.coKyVong, 0)} cỏ.`);
  return { tomTat, chiTiet, bangNuoc };
}

/**
 * Các yếu tố đáng chú ý của thế cờ, nhìn từ đội `doi`:
 *   - từng ngựa mình trên đường có mấy ngựa địch phía sau trong 12 ô (đội nào, cách mấy ô);
 *   - ngựa mình đứng trong 12 ô phía trước ô ra quân của đội địch còn quân trong chuồng (dễ bị buộc ra quân đá);
 *   - ván chưa có Thầu thì đội nào có ngựa đủ gần để lên thẳng nấc 6.
 */
export function yeuToTheCo(tt, doi, L = LUAT) {
  const ra = [];
  const N = L.soODuongVong;
  // Ô nào có ngựa (ai cũng được): ngựa địch phía sau bị ngựa nào đó chắn giữa thì không đá thẳng tới được.
  const coNgua = new Map();
  for (let e = 0; e < L.soDoi; e++) tt.ngua[e].forEach((q, k) => { if (q >= 0 && q <= TAM) coNgua.set(oTuyetDoi(e, q, L), { e, k }); });
  const thuTu = tt.ngua[doi].map((p, h) => ({ p, h })).filter((x) => x.p >= 0 && x.p <= TAM).sort((a, b) => b.p - a.p);
  for (const { p, h } of thuTu) {
    const x = oTuyetDoi(doi, p, L);
    const sau = [];
    for (let e = 0; e < L.soDoi; e++) {
      if (e === doi) continue;
      tt.ngua[e].forEach((q) => {
        if (q < 0 || q > TAM) return;
        const kc = (x - oTuyetDoi(e, q, L) + N) % N;
        if (!(kc >= 1 && kc <= 12 && q + kc <= TAM)) return;
        let chan = null;
        for (let b = 1; b < kc && !chan; b++) chan = coNgua.get((x - b + N) % N) || null;
        sau.push({ e, kc, chan });
      });
    }
    sau.sort((a, b) => a.kc - b.kc);
    const toi = sau.filter((s) => !s.chan);
    const biChan = sau.filter((s) => s.chan);
    const moTaChan = (s) =>
      `${TEN_DOI[s.e]} cách ${s.kc} ô (bị ${s.chan.e === doi ? 'ngựa ' + (s.chan.k + 1) + ' của mình' : 'ngựa ' + TEN_DOI[s.chan.e]} chắn, không đá thẳng tới được)`;
    let cau = `Ngựa ${h + 1} (${viTriChu(p)}): `;
    cau += toi.length
      ? `phía sau trong 12 ô có ${toi.length} ngựa địch đá tới được: ${toi.map((s) => `${TEN_DOI[s.e]} cách ${s.kc} ô`).join(', ')}`
      : 'phía sau trong 12 ô không có ngựa địch nào đá tới được';
    if (biChan.length) cau += `; còn ${biChan.map(moTaChan).join(', ')}`;
    ra.push(cau + '.');
  }
  for (let e = 0; e < L.soDoi; e++) {
    if (e === doi || !tt.ngua[e].includes(CHUONG)) continue;
    const oRa = oTuyetDoi(e, 0, L);
    // Quân gần nhất trong 12 ô phía trước ô ra quân của e (luật buộc ra quân).
    for (let d = 1; d <= L.tamBuocRaQuan; d++) {
      const o = (oRa + d) % N;
      let ai = null;
      for (let k = 0; k < L.soDoi && !ai; k++) {
        tt.ngua[k].forEach((q, h) => {
          if (q >= 0 && q <= TAM && oTuyetDoi(k, q, L) === o) ai = { k, h };
        });
      }
      if (!ai) continue;
      if (ai.k === doi) {
        ra.push(`Ngựa ${ai.h + 1} đứng cách ô ra quân của ${TEN_DOI[e]} ${d} ô: ${TEN_DOI[e]} gieo đôi hoặc 1-6 là bị buộc ra quân, con mới ra có thể đá ngựa này ở lượt kế.`);
      }
      break;
    }
  }
  if (tt.thau === null) {
    const ganThau = [];
    for (let e = 0; e < L.soDoi; e++) {
      if (tt.ngua[e].some(laNac)) continue; // đã có ngựa trong chuồng đích thì không lên Thầu được
      const xa = Math.max(...tt.ngua[e].filter((q) => q >= 0 && q <= TAM), -Infinity);
      if (xa >= TAM + L.soNacChuong - 12) ganThau.push(`${e === doi ? 'mình' : TEN_DOI[e]} (cách nấc 6 là ${TAM + L.soNacChuong - xa} bước)`);
    }
    if (ganThau.length) ra.push(`Ván chưa có Thầu. Đội có ngựa đủ gần để lên thẳng nấc 6: ${ganThau.join(', ')}.`);
  }
  return ra;
}

function nguaNguyHiem(rr) {
  if (!rr) return [];
  return rr.filter((r) => r.tong >= 0.02).sort((a, b) => b.tong - a.tong);
}

function moTaNguy(r) {
  const doi = r.theoDoi
    .map((p, e) => ({ p, e }))
    .filter((x) => x.p >= 0.01)
    .sort((a, b) => b.p - a.p)
    .map((x) => `${TEN_DOI[x.e]} ${phanTram(x.p)}`);
  const noi = r.viTri === CHUONG ? 'nếu ra quân trong các lần gieo tiếp' : viTriChu(r.viTri);
  return `ngựa ${r.ngua + 1} (${noi}) có khả năng bị đá ${phanTram(r.tong)}${doi.length ? ' (' + doi.join(', ') + ')' : ''}`;
}

function loiDaiHan(ten, hieu) {
  const so = soDep(Math.abs(hieu));
  const tot = hieu > 0;
  switch (ten) {
    case 'daDuoc':
      return tot ? `Về sau đá được địch nhiều hơn, thêm khoảng ${so} cỏ.` : `Về sau đá được địch ít hơn, kém khoảng ${so} cỏ.`;
    case 'biDa':
      return tot ? `Về sau ít bị đá hơn, đỡ mất khoảng ${so} cỏ.` : `Về sau dễ bị đá hơn, mất thêm khoảng ${so} cỏ.`;
    case 'thau':
      return tot ? `Cơ hội Thầu (hoặc tránh mất cỏ vì đội khác Thầu) tốt hơn, lợi khoảng ${so} cỏ.` : `Cơ hội Thầu kém hơn, thiệt khoảng ${so} cỏ.`;
    case 'moc':
      return tot ? `Chốt các mốc 6, 5, 4 thuận lợi hơn, lợi khoảng ${so} cỏ.` : `Chốt các mốc 6, 5, 4 kém hơn, thiệt khoảng ${so} cỏ.`;
    case 'sap1':
      return tot ? `Ít phải sập 1 hơn, đỡ mất khoảng ${so} cỏ.` : `Dễ phải sập 1 hơn, mất thêm khoảng ${so} cỏ.`;
    case 'ketThuc':
      return tot ? `Lúc kết thúc ván lợi hơn (dễ thắng hơn, ít bị cháy hơn, xếp hạng tốt hơn), thêm khoảng ${so} cỏ.` : `Lúc kết thúc ván kém hơn (khó thắng hơn hoặc dễ cháy hơn), thiệt khoảng ${so} cỏ.`;
    default:
      return `${ten}: ${coDau(hieu)} cỏ.`;
  }
}
