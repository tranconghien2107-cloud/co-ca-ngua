// Vẽ bàn cờ, ngựa 2D, xúc xắc, mũi tên nước đi, và hiệu ứng ngựa đi từng ô (anh Hiền góp ý 01/12/2026).

import { TEN_DOI } from '../src/luat.config.js';
import { TAM, CHUONG, apDung } from '../src/engine.js';
import { O_DUONG, oNac, O_GIUA, gocChuong, CO_CHUONG, toaDo, MAU_DOI, MAU_NHAT } from './ban_co.js';

const SVG = 'http://www.w3.org/2000/svg';
export const MAU_DAM = Object.freeze(['#8f1d1d', '#163f86', '#8a5c00', '#185c2c']);
const MS_MOI_O = 165; // thời gian ngựa đi qua một ô (chậm hơn 1,5 lần theo anh Hiền 10/12/2026)

export function tao(ten, thuocTinh = {}, cha = null) {
  const e = document.createElementNS(SVG, ten);
  for (const [k, v] of Object.entries(thuocTinh)) e.setAttribute(k, v);
  if (cha) cha.append(e);
  return e;
}

// Hình quân cá ngựa quay mặt sang phải, khung 100 × 100 (đã được anh Hiền xem mẫu).
const HINH_NGUA = `
  <path d="M26,90 L74,90 L70,80 L30,80 Z" fill="var(--dam)"/>
  <path d="M32,80 C30,66 36,56 44,48 C36,44 30,36 33,26 C36,16 46,10 55,12 L58,4 L63,13 C72,16 81,25 83,35 C85,42 81,47 74,45 C69,44 65,40 61,43 C59,52 64,62 68,72 L70,80 Z" fill="var(--mau)" stroke="var(--dam)" stroke-width="3" stroke-linejoin="round"/>
  <path d="M44,20 C40,28 40,38 46,46" fill="none" stroke="var(--dam)" stroke-width="3" stroke-linecap="round"/>
  <circle cx="62" cy="24" r="3.6" fill="#fff"/><circle cx="63" cy="24" r="1.8" fill="#1f2a37"/>
  <path d="M38,30 C38,22 44,16 50,16" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="3" stroke-linecap="round"/>`;

// Chấm xúc xắc: mặt 1 chấm đỏ đậm to (diện tích gấp khoảng 5,5 lần), mặt 4 chấm đỏ, các mặt khác chấm đen.
const CHAM = { 1: [[.5, .5]], 2: [[.27, .27], [.73, .73]], 3: [[.25, .25], [.5, .5], [.75, .75]], 4: [[.28, .28], [.72, .28], [.28, .72], [.72, .72]], 5: [[.26, .26], [.74, .26], [.5, .5], [.26, .74], [.74, .74]], 6: [[.28, .24], [.72, .24], [.28, .5], [.72, .5], [.28, .76], [.72, .76]] };

/**
 * Hướng ngựa theo nửa bàn cờ: nửa dưới (từ tâm Xanh tới sát tâm Lục) thân nghiêng trái, mặt quay phải;
 * nửa trên (từ tâm Lục tới sát tâm Xanh) nghiêng phải, mặt quay trái. Trong chuồng đích và chuồng xuất phát: đứng thẳng.
 */
export function huongNgua(d, p) {
  if (p < 0 || p > TAM) return 'thang';
  const [h, c] = toaDo(d, p);
  if (h > 7) return 'duoi';
  if (h < 7) return 'tren';
  return c === 0 ? 'duoi' : 'tren';
}

function bienDoiHuong(huong, co) {
  const lat = huong === 'tren' ? -1 : 1;
  const xoay = huong === 'duoi' ? -9 : huong === 'tren' ? 9 : 0;
  return `rotate(${xoay}) scale(${lat * co} ${co}) translate(-0.5 -0.55)`;
}

/** Ô (toạ độ thực) của ngựa h đội d trong thế cờ tt. Ngựa chưa ra xếp một hàng ở đáy chuồng. */
export function oCuaNgua(tt, d, h) {
  const p = tt.ngua[d][h];
  if (p >= 0) return toaDo(d, p);
  const thu = tt.ngua[d].slice(0, h).filter((x) => x < 0).length;
  return toaDo(d, CHUONG, thu);
}

function veXucXac(cha, g, doi, nhapNhay) {
  const [h, c] = gocChuong(doi);
  const co = 2.25;
  const nhom = tao('g', { class: 'xuc-xac' + (nhapNhay ? ' nhap-nhay-xx' : '') }, cha);
  g.forEach((n, i) => {
    const x = c + 0.55 + i * (co + 0.5), y = h + 1.0;
    tao('rect', { x, y, width: co, height: co, rx: 0.35, fill: '#fff', stroke: '#1f2a37', 'stroke-width': 0.08 }, nhom);
    for (const [a, b] of CHAM[n]) tao('circle', { cx: x + a * co, cy: y + b * co, r: n === 1 ? 0.45 : 0.19, fill: n === 1 ? '#b00020' : n === 4 ? '#d93a3a' : '#1f2a37' }, nhom);
  });
}

function veNgua(lop, d, h, p, o, tuyChon) {
  const khoa = `${d},${h}`;
  const g = tao('g', { class: 'ngua', 'data-doi': d, 'data-ngua': h, transform: `translate(${o[1] + 0.5} ${o[0] + 0.5})` }, lop);
  if (tuyChon.totNhat?.has(khoa)) tao('circle', { r: 0.5, fill: 'none', stroke: '#f5b301', 'stroke-width': 0.12 }, g);
  if (tuyChon.chonDuoc?.has(khoa)) g.classList.add('chon-duoc');
  if (tuyChon.nhapNhay?.has(khoa)) g.classList.add('nhap-nhay-ngua');
  if (tuyChon.keoTha) g.classList.add('keo');
  // Vùng chạm trong suốt đủ to cho ngón tay.
  tao('circle', { r: 0.45, fill: 'transparent' }, g);
  const hinh = tao('g', { class: 'hinh', transform: bienDoiHuong(huongNgua(d, p), p < 0 ? 1.05 : 0.86) }, g);
  hinh.style.setProperty('--mau', MAU_DOI[d]);
  hinh.style.setProperty('--dam', MAU_DAM[d]);
  const sv = tao('svg', { viewBox: '0 0 100 100', width: 1, height: 1 }, hinh);
  sv.innerHTML = HINH_NGUA;
  return g;
}

/**
 * Vẽ bàn cờ. tuyChon:
 *   chonDuoc, nhapNhay, totNhat: Set('đội,ngựa');  dich: [[hàng, cột]];  muiTen: [[[hàng, cột], ...], ...]
 *   xucXac: { g, doi, nhapNhay };  keoTha: bool
 */
export function veBan(svg, tt, tuyChon = {}) {
  svg.innerHTML = '';
  const nen = tao('g', {}, svg);
  for (let d = 0; d < 4; d++) {
    const [h, c] = gocChuong(d);
    tao('rect', { x: c + 0.15, y: h + 0.15, width: CO_CHUONG - 0.3, height: CO_CHUONG - 0.3, rx: 0.5, fill: MAU_NHAT[d], stroke: MAU_DOI[d], 'stroke-width': 0.08 }, nen);
    tao('text', { x: c + CO_CHUONG / 2, y: h + 0.85, 'text-anchor': 'middle', 'font-size': 0.5, 'font-weight': 700, fill: MAU_DOI[d], opacity: 0.55 }, nen).textContent = TEN_DOI[d];
  }
  O_DUONG.forEach(([h, c], i) => {
    const d = Math.floor(i / 14), b = i % 14;
    const laRaQuan = b === 0, laTam = b === 13, doiTam = (d + 1) % 4;
    tao('circle', { cx: c + 0.5, cy: h + 0.5, r: 0.43, fill: laRaQuan ? MAU_NHAT[d] : '#fff', stroke: laRaQuan ? MAU_DOI[d] : laTam ? MAU_DOI[doiTam] : '#b9b2a3', 'stroke-width': laRaQuan || laTam ? 0.12 : 0.05 }, nen);
    if (laTam) tao('text', { x: c + 0.5, y: h + 0.62, 'text-anchor': 'middle', 'font-size': 0.36, 'font-weight': 700, fill: MAU_DOI[doiTam], opacity: 0.55 }, nen).textContent = 'T';
    if (laRaQuan) tao('text', { x: c + 0.5, y: h + 0.62, 'text-anchor': 'middle', 'font-size': 0.3, fill: MAU_DOI[d], opacity: 0.55 }, nen).textContent = '▶';
  });
  for (let d = 0; d < 4; d++) {
    for (let k = 1; k <= 6; k++) {
      const [h, c] = oNac(d, k);
      tao('rect', { x: c + 0.07, y: h + 0.07, width: 0.86, height: 0.86, rx: 0.12, fill: MAU_DOI[d], opacity: 0.25 + k * 0.08 }, nen);
      tao('text', { x: c + 0.5, y: h + 0.66, 'text-anchor': 'middle', 'font-size': 0.45, 'font-weight': 800, fill: '#fff', opacity: 0.8 }, nen).textContent = k;
    }
  }
  const [gh, gc] = O_GIUA;
  tao('rect', { x: gc + 0.05, y: gh + 0.05, width: 0.9, height: 0.9, rx: 0.15, fill: '#fff6d6', stroke: '#e3c45a', 'stroke-width': 0.05 }, nen);
  tao('text', { x: gc + 0.5, y: gh + 0.72, 'text-anchor': 'middle', 'font-size': 0.6 }, nen).textContent = '🏆';

  for (const [h, c] of tuyChon.dich || []) {
    tao('circle', { cx: c + 0.5, cy: h + 0.5, r: 0.47, fill: 'none', stroke: '#1f2a37', 'stroke-width': 0.07, 'stroke-dasharray': '0.12 0.08' }, nen);
  }
  if (tuyChon.xucXac?.g) veXucXac(nen, tuyChon.xucXac.g, tuyChon.xucXac.doi, tuyChon.xucXac.nhapNhay);

  // Mũi tên: đường đen mảnh đi theo các ô, đầu mũi tên ở giữa ô đích.
  if (tuyChon.muiTen?.length) {
    const defs = tao('defs', {}, svg);
    const m = tao('marker', { id: 'dauMuiTen', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto-start-reverse' }, defs);
    tao('path', { d: 'M0,1 L10,5 L0,9 Z', fill: '#111' }, m);
    const lopMt = tao('g', { class: 'mui-ten' }, svg);
    for (const ds of tuyChon.muiTen) {
      if (ds.length < 2) continue;
      // Ô mũi tên chỉ tới nháy màu quân cờ khoảng 0,5 giây.
      const [dh, dc] = ds.at(-1);
      tao('circle', { class: 'nhay-dich', cx: dc + 0.5, cy: dh + 0.5, r: 0.43, fill: tuyChon.mauMuiTen || '#1f2a37' }, lopMt);
      tao('polyline', { points: ds.map(([h, c]) => `${c + 0.5},${h + 0.5}`).join(' '), fill: 'none', stroke: '#111', 'stroke-width': 0.045, 'stroke-linejoin': 'round', 'marker-end': 'url(#dauMuiTen)' }, lopMt);
    }
  }

  const lop = tao('g', { class: 'lop-ngua' }, svg);
  for (let d = 0; d < 4; d++) tt.ngua[d].forEach((p, h) => veNgua(lop, d, h, p, oCuaNgua(tt, d, h), tuyChon));
  // Mũi tên nằm trên ngựa để luôn thấy đường đi.
  const mt = svg.querySelector('.mui-ten');
  if (mt) svg.append(mt);
}

// ------------------------------------------------------------------ đường đi và hiệu ứng

/** Các vị trí (theo bước của đội) ngựa đi qua, kể cả điểm đầu và điểm cuối. */
export function cacBuocDi(tu, den) {
  if (tu === CHUONG) return [CHUONG, 0];
  if (den <= tu) return [tu, den];
  if (tu > TAM) return [tu, den]; // nhích trong chuồng
  const ra = [];
  for (let p = tu; p <= den; p++) ra.push(p);
  return ra;
}

/** Các đoạn đường của một nước, mỗi đoạn { d, h, buoc: [vị trí...] , biDa? }. */
export function doanDuong(tt, nuoc) {
  const d = tt.luot;
  if (nuoc.loai === 'raQuan') return [{ d, h: nuoc.ngua, buoc: [CHUONG, 0] }];
  if (nuoc.loai === 'di' || nuoc.loai === 'nhich') return [{ d, h: nuoc.ngua, buoc: cacBuocDi(nuoc.tu, nuoc.den) }];
  if (nuoc.loai === 'da') return nuoc.buoc.map((b) => ({ d, h: b.ngua, buoc: cacBuocDi(b.tu, b.den), biDa: b.biDa }));
  return [];
}

/** Mũi tên cho mọi nước hợp lệ (toạ độ ô). Nước đá nhiều bước: nối các bước của cùng một ngựa. */
export function muiTenCuaNuoc(tt, ds) {
  const ra = [];
  for (const n of ds) {
    for (const doan of doanDuong(tt, n)) {
      const pts = doan.buoc.map((p) => (p === CHUONG ? oCuaNgua(tt, doan.d, doan.h) : toaDo(doan.d, p)));
      if (pts.length >= 2) ra.push(pts);
    }
  }
  return ra;
}

/** Nước có làm đổi cỏ của đội đang đi không (đá, Thầu, mốc). Dùng để cho xúc xắc và ngựa nhấp nháy. */
export function nuocAnCo(tt, g, n) {
  if (n.loai === 'boLuot' || n.loai === 'raQuan') return false;
  const { suKien } = apDung(tt, g, n);
  return suKien.some((s) => s.loai === 'co' && s.den === tt.luot);
}

const cho = (ms) => new Promise((r) => setTimeout(r, ms));

function diChuyen(el, tu, den, ms, moiKhung = null) {
  return new Promise((resolve) => {
    const bd = performance.now();
    const buoc = (t) => {
      const x = Math.min(1, (t - bd) / ms);
      const a = tu[0] + (den[0] - tu[0]) * x, b = tu[1] + (den[1] - tu[1]) * x;
      el.setAttribute('transform', `translate(${b + 0.5} ${a + 0.5})`);
      if (moiKhung) moiKhung(a, b);
      if (x < 1) requestAnimationFrame(buoc);
      else resolve();
    };
    requestAnimationFrame(buoc);
  });
}

/**
 * Hiệu ứng ngựa đi từng ô cho nước thứ i (gọi trước khi áp dụng nước vào ván). Ngựa bị đá đỏ lên, nhấp nháy rồi bay về chuồng.
 */
export async function hoatHinhNuoc(svg, tt, nuoc, moiBuoc = null) {
  const lop = svg.querySelector('.lop-ngua');
  if (!lop) return;
  svg.querySelector('.mui-ten')?.remove();
  const tim = (d, h) => lop.querySelector(`.ngua[data-doi="${d}"][data-ngua="${h}"]`);
  const theCo = { ...tt, ngua: tt.ngua.map((a) => a.slice()) };
  const cacDoan = doanDuong(tt, nuoc);
  // Chỉ giữ mũi tên của nước được chọn. Ngựa chạy tới đâu thì đuôi mũi tên mất tới đó; đầu mũi tên giữ đến khi ngựa tới nơi.
  const lopMt = tao('g', { class: 'mui-ten mui-ten-di' }, svg);
  const m = tao('marker', { id: 'dauMuiTenDi', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto-start-reverse' }, tao('defs', {}, lopMt));
  tao('path', { d: 'M0,1 L10,5 L0,9 Z', fill: '#111' }, m);
  const chuoi = (ds) => ds.map(([h, c]) => `${c + 0.5},${h + 0.5}`).join(' ');
  const duong = cacDoan.map((doan) => {
    const pts = doan.buoc.map((p) => (p === CHUONG ? oCuaNgua(tt, doan.d, doan.h) : toaDo(doan.d, p)));
    return pts.length < 2 ? null : { pts, el: tao('polyline', { points: chuoi(pts), fill: 'none', stroke: '#111', 'stroke-width': 0.045, 'stroke-linejoin': 'round', 'marker-end': 'url(#dauMuiTenDi)' }, lopMt) };
  });
  for (const [iDoan, doan] of cacDoan.entries()) {
    const el = tim(doan.d, doan.h);
    if (!el) continue;
    lop.append(el); // ngựa đang đi nằm trên cùng
    svg.append(lopMt); // mũi tên vẫn nằm trên ngựa
    const mt = duong[iDoan];
    let o = oCuaNgua(theCo, doan.d, doan.h);
    for (const [k, p] of doan.buoc.slice(1).entries()) {
      const den = toaDo(doan.d, p);
      const hinh = el.querySelector('.hinh');
      if (hinh) hinh.setAttribute('transform', bienDoiHuong(huongNgua(doan.d, p), 0.86));
      if (moiBuoc) try { moiBuoc(); } catch { /* âm thanh không được làm hỏng hiệu ứng */ }
      const conLai = mt ? mt.pts.slice(k + 1) : [];
      await diChuyen(el, o, den, MS_MOI_O, mt ? (a, b) => mt.el.setAttribute('points', chuoi([[a, b], ...conLai])) : null);
      o = den;
    }
    mt?.el.remove();
    theCo.ngua[doan.d][doan.h] = doan.buoc.at(-1);
    if (doan.biDa) {
      const nan = tim(doan.biDa.doi, doan.biDa.ngua);
      if (nan) {
        nan.classList.add('bi-da');
        await cho(350);
        theCo.ngua[doan.biDa.doi][doan.biDa.ngua] = CHUONG;
        const ve = oCuaNgua(theCo, doan.biDa.doi, doan.biDa.ngua);
        await diChuyen(nan, toaDo(doan.biDa.doi, tt.ngua[doan.biDa.doi][doan.biDa.ngua]), ve, 600);
        const hinh = nan.querySelector('.hinh');
        if (hinh) hinh.setAttribute('transform', bienDoiHuong('thang', 1.05));
      }
    }
  }
  lopMt.remove();
  await cho(120);
}

