// Giao diện Cờ cá ngựa: Chơi, Sắp thế cờ, Ván đã lưu, Mẹo ưu tiên, và bảng phân tích.

import { TEN_DOI } from '../src/luat.config.js';
import { taoVanMoi, saoChep, kiemTraBatBien, soMocDaChot, mocTuSoMoc, nac, nuocHopLe, apDung } from '../src/engine.js';
import { hieuUngCuaNuoc } from '../src/hieu_ung_co.js';
import { tiengHiCuaNuoc } from '../src/am_thanh_nuoc.js';
import * as amThanh from './am_thanh.js';
import { XucXacThat } from '../src/rng.js';
import { taoChonNuoc } from '../src/may.js';
import { moTaNuoc, soDep } from '../src/giai_thich.js';
import { maTheCo, docMaTheCo } from '../src/the_co.js';
import { CAC_CU_GIEO } from '../src/phan_tich.js';
import { toaDo, viTriTuO, gocChuong, MAU_DOI, MAU_NHAT, KICH_THUOC } from './ban_co.js';
import { VanChoi, nguaCuaNuoc, dichCuaNgua, phatLaiBanGhi, sapXepNgua } from './dieu_khien.js';
import { NhomWorker, phanTichNen, bangChoNguoiXem, suyNghiNuoc } from './phan_tich_nen.js';
import { taoChonNuocMay } from '../src/may_mo_rong.js';
import { taoKho } from './kho.js';
import { LichTuDong } from './tu_dong.js';
import { veBan as veBanSvg, muiTenCuaNuoc, nuocAnCo, hoatHinhNuoc } from './ve.js';

const $ = (id) => document.getElementById(id);
const SVG = 'http://www.w3.org/2000/svg';
// Phân tích (anh Hiền yêu cầu 01/12/2026): lần đầu chạy đủ 100.000 ván mỗi nước; bấm lại trên cùng thế cờ thì
// chạy thêm 50.000 ván, cộng dồn. Gợi ý khi đang chơi: dừng khi kết quả đã chắc, tối đa 30.000 ván để không chờ lâu.
const SO_VAN_LAN_DAU = 100000;
const SO_VAN_LAN_SAU = 50000;
const SO_VAN_TOI_THIEU = 10000;
const SO_VAN_GOI_Y = 30000;
// Máy đối thủ trong ván: máy mạnh nhất đã rèn luyện (tên ghi ở tri_thuc/phien_ban.json), tải xong thì thay v001.
// "Máy nhanh" chấm điểm từng nước ngay; "Máy mạnh" chơi thử các nước tối đa 6 giây rồi mới chọn.
let mayNen = null;
let chonNhanh = taoChonNuoc();
function chonMay(tt, g, ds, vaiTro) {
  if (vaiTro === 'may_manh' && mayNen) return mayManhSuyNghi(tt, g, ds);
  return chonNhanh(tt, g, ds);
}

// Máy mạnh suy nghĩ tối đa 6 giây (anh Hiền chốt 03/12/2026): chờ 1 giây, rồi đếm 5 › 4 › 3 › 2 › 1 trong chuồng, rồi đi.
const THOI_GIAN_SUY_NGHI = 6000;
// Mỗi lần chơi thử chỉ đi DO_SAU_CHOI_THU lần gieo rồi để bộ não đoán phần còn lại (NHAT_KY 29/12/2026): chơi tới hết
// ván thì quá nhiễu, Máy mạnh còn kém Máy nhanh.
const DO_SAU_CHOI_THU = 16;
async function mayManhSuyNghi(tt, g, ds) {
  const doi = tt.luot;
  const bd = Date.now();
  const dongHo = setInterval(() => {
    const conLai = Math.ceil((THOI_GIAN_SUY_NGHI - (Date.now() - bd)) / 1000);
    hienDemNguoc(doi, conLai >= 1 && conLai <= 5 ? conLai : null);
  }, 200);
  try {
    // Nghĩ lỗi (worker hỏng) hoặc chưa chơi thử xong đợt nào thì đi theo Máy nhanh, không đứng yên (KĐ5-04).
    const kq = await suyNghiNuoc(ung.nhomMay, tt, g, ds, mayNen, { thoiGianMs: THOI_GIAN_SUY_NGHI - 400, doSau: DO_SAU_CHOI_THU }).catch(() => null);
    // Chờ cho đủ 6 giây để số đếm chạy hết rồi mới đi.
    const conCho = THOI_GIAN_SUY_NGHI - (Date.now() - bd);
    if (conCho > 0) await new Promise((r) => setTimeout(r, conCho));
    if (!kq || !kq.soVan) return chonNhanh(tt, g, ds);
    luuBaiHoc(tt, g, ds, kq);
    return kq.i;
  } finally {
    clearInterval(dongHo);
    hienDemNguoc(doi, null);
  }
}

/** Số đếm ngược trong chuồng của đội đang nghĩ (cạnh dãy ngựa chưa ra). so = null thì ẩn. */
function hienDemNguoc(doi, so) {
  const svg = $('ban');
  svg.querySelector('#demNguoc')?.remove();
  if (so === null) return;
  const [h, c] = gocChuong(doi);
  // Đặt ở chỗ trống cuối dãy ngựa chưa ra (đáy chuồng); nếu chuồng còn đủ 4 con thì đặt ở góc trên bên phải.
  const soTrongChuong = ung.van ? ung.van.tt.ngua[doi].filter((p) => p < 0).length : 4;
  const [x, y] = soTrongChuong < 4 ? [c + 5.1, h + 4.95] : [c + 5.25, h + 0.8];
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  g.setAttribute('id', 'demNguoc');
  g.innerHTML = `<circle cx="${x}" cy="${y}" r="0.55" fill="#1f2a37"/><text x="${x}" y="${y + 0.22}" text-anchor="middle" font-size="0.66" font-weight="800" fill="#fff">${so}</text>`;
  svg.append(g);
}

/** Lưu kết quả suy nghĩ của máy mạnh thành bài học (rèn máy về sau, xem scripts/hoc_tu_tinh_huong.js --bai-hoc). */
function luuBaiHoc(tt, g, ds, kq) {
  if (!ung.kho || !kq || kq.soVan < 20) return;
  ung.kho.luuBaiHoc({
    id: 'bh-' + Date.now() + '-' + Math.floor(Math.random() * 1e6),
    ngay: new Date().toISOString(),
    may: mayNen?.ten,
    tt: { ngua: tt.ngua, co: tt.co, thau: tt.thau, luot: tt.luot },
    gieo: g,
    nuoc: ds.map((n) => moTaNuoc(n)),
    coKyVong: kq.coKyVong.map((x) => +x.toFixed(3)),
    soVan: kq.soVan,
    chon: kq.i,
  }).catch(() => {});
}
const xucXac = new XucXacThat();

const ung = {
  che: 'choi',
  van: null, // VanChoi đang chơi
  idVan: null,
  coHien: [300, 300, 300, 300], // số cỏ đang hiện (đổi chậm cho người xem kịp thấy)
  nhanDoi: null, // nhãn thua cuối ván trong ô từng đội (Thua nhì – 8 cỏ...)
  phienHieuUng: 0, // tăng khi ván mới hay hoàn tác để dừng chuỗi hiệu ứng cỏ đang chạy
  hen: null, // hẹn giờ cho máy đi
  sap: taoVanMoi(0), // thế cờ trong chế độ Sắp
  xemLai: null, // { ghi, cacBuoc, cuoi, i }
  phanTich: null, // { dung: bool }
  goiY: null, // nước tốt nhất để tô sáng (chỉ số trong ds)
  kho: null,
  nhom: null,
};

// ------------------------------------------------------------------ khởi động

/** Tải máy mạnh nhất cho đối thủ trong ván. Không tải được (mất mạng lần đầu) thì vẫn dùng v001. */
async function taiMayManh() {
  try {
    const pb = await fetch('../tri_thuc/phien_ban.json').then((r) => r.json());
    const j = await fetch(`../tri_thuc/may_choi/${pb.mayManhNhat}.json`).then((r) => r.json());
    mayNen = { ten: j.ten, trongSo: j.trongSo, ...(j.moRong ? { moRong: j.moRong } : {}), ...(j.nao ? { nao: j.nao, heSoNao: j.heSoNao } : {}) };
    chonNhanh = taoChonNuocMay(mayNen);
    ung.tenMay = j.ten;
  } catch {
    ung.tenMay = 'v001';
  }
}

/**
 * Thống kê người chơi trên máy này: cộng dồn cỏ thắng thua của các vị trí "Người" qua các ván đã chơi xong
 * (không tính ván tự chơi tập vì có hoàn tác). So với máy: tổng cỏ của các vị trí "Máy" trong cùng các ván.
 */
async function veThongKe() {
  const o = $('thongKe');
  if (!o) return;
  if (!ung.kho) { o.textContent = ''; return; }
  const ds = (await ung.kho.dsVan()).filter((x) => x.ketQua && !x.tap && x.vaiTro.includes('nguoi') && x.vaiTro.some((v) => v !== 'nguoi'));
  if (!ds.length) { o.textContent = 'Chưa có ván nào chơi xong với máy (không tính ván tự chơi tập).'; return; }
  let coNguoi = 0, coMay = 0, soNguoi = 0, soMay = 0, thangNguoi = 0;
  for (const x of ds) {
    x.vaiTro.forEach((v, d) => {
      const chenh = x.ketQua.co[d] - 300;
      if (v === 'nguoi') { coNguoi += chenh; soNguoi++; if (x.ketQua.thang === d) thangNguoi++; }
      else { coMay += chenh; soMay++; }
    });
  }
  const dau = (x) => (x > 0 ? '+' : x < 0 ? '−' : '') + Math.abs(Math.round(x * 10) / 10).toLocaleString('vi-VN');
  const tbN = coNguoi / soNguoi, tbM = coMay / soMay;
  o.innerHTML = `<b>Thành tích của anh</b> (${ds.length} ván với máy): tổng <b>${dau(coNguoi)} cỏ</b>, trung bình ${dau(tbN)} cỏ mỗi ván, thắng ${thangNguoi} ván. Máy trung bình ${dau(tbM)} cỏ mỗi ván. ${tbN > tbM ? 'Anh đang hơn máy.' : tbN < tbM ? 'Máy đang hơn anh.' : 'Đang ngang máy.'}`;
}

const cho = (ms) => new Promise((r) => setTimeout(r, ms));

/** Chữ hiệu ứng cỏ hiện gần giữa bàn cờ, hơi chếch lên trên, trong ms mili giây (như game 2). */
function hienChu(chu, ms, mau) {
  const o = $('chuHieuUng');
  o.textContent = chu;
  o.style.setProperty('--mau', mau);
  o.style.animationDuration = ms + 'ms';
  o.classList.remove('hien');
  void o.offsetWidth;
  o.classList.add('hien');
  return cho(ms).then(() => o.classList.remove('hien'));
}

/** Pháo hoa trên bàn cờ trong ms mili giây (Thầu 3 giây, kết thúc ván 5 giây). */
function phaoHoa(mau, ms = 3000) {
  const c = document.createElement('canvas');
  c.className = 'phao-hoa';
  const khung = $('khungBan');
  khung.append(c);
  const r = khung.getBoundingClientRect();
  const dpr = devicePixelRatio || 1;
  c.width = r.width * dpr;
  c.height = r.height * dpr;
  const ctx = c.getContext('2d');
  const mauDs = [mau, '#f5b301', '#ffffff', mau, '#ff7043'];
  const hat = [];
  const soLoat = Math.max(4, Math.round(ms / 600));
  for (let k = 0; k < soLoat; k++) {
    const x = c.width * (0.15 + 0.7 * Math.random()), y = c.height * (0.15 + 0.45 * Math.random());
    const tre = (k * (ms - 1500)) / soLoat;
    for (let i = 0; i < 40; i++) {
      const goc = (i / 40) * Math.PI * 2, v = (1.5 + Math.random() * 2.5) * dpr;
      hat.push({ x, y, vx: Math.cos(goc) * v, vy: Math.sin(goc) * v, tre, mau: mauDs[(k + i) % mauDs.length] });
    }
  }
  const bd = performance.now();
  const ve = (t) => {
    const tg = t - bd;
    ctx.clearRect(0, 0, c.width, c.height);
    for (const h of hat) {
      const s = (tg - h.tre) / 16;
      if (s < 0) continue;
      const song = 1 - s / 90;
      if (song <= 0) continue;
      ctx.globalAlpha = song;
      ctx.fillStyle = h.mau;
      ctx.beginPath();
      ctx.arc(h.x + h.vx * s, h.y + h.vy * s + 0.02 * s * s * dpr, 2.4 * dpr, 0, Math.PI * 2);
      ctx.fill();
    }
    if (tg < ms) requestAnimationFrame(ve);
    else c.remove();
  };
  requestAnimationFrame(ve);
}

/**
 * Hiệu ứng cỏ của một nước (anh Hiền 15/12/2026, như game 2): chữ gần giữa bàn, số cỏ +/− bay lên, pháo hoa khi Thầu
 * và kết thúc ván. Thầu 3 giây, kết thúc ván 5 giây, còn lại 2 giây. Chạy xong mới tới lượt kế tiếp.
 */
async function chayHieuUng(van, kq) {
  const phien = ung.phienHieuUng;
  const conDung = () => phien === ung.phienHieuUng && ung.van === van;
  const ds = hieuUngCuaNuoc(kq.g, kq.nuoc, kq.suKien, kq.doi);
  if (!ds.length) {
    if (kq.suKien.some((s) => s.loai === 'co')) hienCo(van.tt.co, 2000);
    return;
  }
  let daHienCo = false;
  for (const hu of ds) {
    if (!conDung()) return;
    if (hu.nhanDoi) {
      ung.nhanDoi = hu.nhanDoi;
      veBangCo(van.tt, null, van.vaiTro);
    }
    if (!daHienCo) {
      hienCo(van.tt.co, hu.ms);
      daHienCo = true;
    }
    if (hu.phaoHoa) phaoHoa(MAU_DOI[hu.doi], hu.ms);
    await hienChu(hu.chu, hu.ms, MAU_DOI[hu.doi]);
  }
}

async function khoiDong() {
  try {
    ung.kho = await taoKho();
  } catch {
    ung.kho = null; // trình duyệt không cho IndexedDB (ví dụ chế độ riêng tư): vẫn chơi được, chỉ không lưu
  }
  const soLuong = Math.min(4, Math.max(1, (navigator.hardwareConcurrency || 2) - 1));
  ung.nhom = new NhomWorker(soLuong);
  ung.nhomMay = new NhomWorker(soLuong);
  dungChonVaiTro();
  dungNhapSap();
  ganSuKien();
  for (const n of document.querySelectorAll('.nut-am-thanh')) amThanh.ganNut(n);
  datTocDoChu();
  capNhatTatCa();
  hienCo(ung.coHien, 0);
  taiMayManh();
  veThongKe();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}

function dungChonVaiTro() {
  const k = $('chonVaiTro');
  k.innerHTML = '';
  for (let d = 0; d < 4; d++) {
    const l = document.createElement('label');
    l.style.setProperty('--mau', MAU_DOI[d]);
    l.style.setProperty('--mau-nhat', MAU_NHAT[d]);
    l.innerHTML = `<b>${TEN_DOI[d]}</b> <select data-doi="${d}"><option value="nguoi">Người</option><option value="may">Máy nhanh</option><option value="may_manh">Máy mạnh</option></select>`;
    l.querySelector('select').value = d === 2 ? 'nguoi' : 'may'; // mặc định anh Hiền cầm quân Vàng (phía người ngồi), 3 máy
    k.append(l);
  }
}

function dungNhapSap() {
  const k = $('nhapCo');
  k.innerHTML = '';
  for (let d = 0; d < 4; d++) {
    const l = document.createElement('label');
    l.style.setProperty('--mau', MAU_DOI[d]);
    l.style.setProperty('--mau-nhat', MAU_NHAT[d]);
    l.innerHTML = `<b>${TEN_DOI[d]}</b> cỏ <input type="number" step="1" data-doi="${d}">`;
    l.querySelector('input').addEventListener('change', (e) => {
      ung.sap.co[d] = Math.round(+e.target.value || 0);
      capNhatTatCa();
    });
    k.append(l);
  }
  for (let d = 0; d < 4; d++) {
    $('chonThau').append(new Option(TEN_DOI[d], d));
    $('chonLuot').append(new Option(TEN_DOI[d], d));
  }
  for (const s of [$('xx1'), $('xx2')]) {
    s.append(new Option('Ngẫu nhiên', ''));
    for (let i = 1; i <= 6; i++) s.append(new Option(String(i), i));
  }
  $('chonThau').addEventListener('change', (e) => {
    ung.sap.thau = e.target.value === '' ? null : +e.target.value;
    capNhatTatCa();
  });
  $('chonLuot').addEventListener('change', (e) => {
    ung.sap.luot = +e.target.value;
    capNhatTatCa();
  });
}

// ------------------------------------------------------------------ vẽ bàn cờ

/** Vẽ bàn cờ (web/ve.js). Xúc xắc đang hiện (ung.xxHien) được vẽ trong chuồng của đội vừa gieo. */
function veBan(tt, tuyChon = {}) {
  veBanSvg($('ban'), tt, { xucXac: ung.xxHien, ...tuyChon });
}

// Bụi cỏ 3 lá vẽ sau số cỏ, để biết đơn vị là cỏ.
const BUI_CO = '<svg class="bui-co" viewBox="0 0 24 24" aria-label="cỏ"><path d="M12 22 C11 15 7 9 3 7 C7 12 9 17 9.5 22 Z" fill="#3a9a46"/><path d="M12 22 C12 14 12 7 12 2 C14 8 14.5 15 13.5 22 Z" fill="#2e8b3e"/><path d="M12.5 22 C13.5 16 17 10 21 8 C17.5 13 15.5 18 15 22 Z" fill="#4caf50"/></svg>';

/** Bảng 4 đội: tên, vai trò, cỏ, mốc đã chốt (6T nếu lên mốc 6 bằng Thầu). */
function veBangCo(tt, doiDangDi, vaiTro) {
  const k = $('bangCo');
  if (k.children.length !== 4) {
    k.innerHTML = '';
    for (let d = 0; d < 4; d++) {
      const the = document.createElement('div');
      the.className = 'the-doi';
      the.style.setProperty('--mau', MAU_DOI[d]);
      the.style.setProperty('--mau-nhat', MAU_NHAT[d]);
      the.innerHTML = `<div class="ten">${TEN_DOI[d]} <span class="vai"></span></div><div class="co"><span class="so"></span>${BUI_CO}</div><div class="phu"></div>`;
      k.append(the);
    }
  }
  for (let d = 0; d < 4; d++) {
    const the = k.children[d];
    the.classList.toggle('dang-di', d === doiDangDi);
    the.querySelector('.vai').textContent = vaiTro ? ({ may: 'Máy', may_manh: 'Máy mạnh', nguoi: 'Người' }[vaiTro[d]] || '') : '';
    const phu = the.querySelector('.phu');
    const nhan = ung.nhanDoi?.[d];
    phu.classList.toggle('nhan-thua', !!nhan);
    if (nhan) { phu.textContent = nhan; continue; }
    const moc = soMocDaChot(tt.ngua[d]);
    const ds = [];
    // "6T": đội lên mốc 6 bằng Thầu. Đội có mốc 6 mà không Thầu thì chỉ ghi 6.
    if (moc > 0) ds.push('mốc ' + Array.from({ length: Math.min(moc, 4) }, (_, i) => mocTuSoMoc(i + 1) + (i === 0 && tt.thau === d ? 'T' : '')).join(','));
    if (tt.thang === d) ds.push('THẮNG');
    the.querySelector('.phu').textContent = ds.join(' · ');
  }
}

/** Hiện cỏ; ms > 0 thì số +/− bay lên và số cỏ nhấp nháy trong ms mili giây, số đổi chậm. ms = 0: hiện ngay. */
function hienCo(coMoi, ms = 2000) {
  const k = $('bangCo');
  for (let d = 0; d < 4; d++) {
    const the = k.children[d];
    if (!the) continue;
    const o = the.querySelector('.co .so');
    const cu = ung.coHien[d];
    const moi = coMoi[d];
    if (!ms || cu === moi) {
      o.textContent = moi;
      continue;
    }
    const so = document.createElement('div');
    so.className = 'so-bay ' + (moi > cu ? 'duoc' : 'mat');
    so.textContent = (moi > cu ? '+' : '−') + Math.abs(moi - cu);
    so.style.animationDuration = ms + 'ms';
    the.append(so);
    setTimeout(() => so.remove(), ms + 100);
    const khung = the.querySelector('.co');
    khung.classList.remove('nhap-nhay');
    void khung.offsetWidth;
    khung.style.setProperty('--so-lan', Math.max(2, Math.round(ms / 450)));
    khung.classList.add('nhap-nhay');
    // Đổi số chậm vừa phải.
    const batDau = performance.now();
    const thoi = Math.min(1200, ms * 0.6);
    const buoc = (t) => {
      const x = Math.min(1, (t - batDau) / thoi);
      o.textContent = Math.round(cu + (moi - cu) * x);
      if (x < 1) requestAnimationFrame(buoc);
    };
    requestAnimationFrame(buoc);
  }
  ung.coHien = coMoi.slice();
}

/** Ghi lại xúc xắc đang hiện; veBan vẽ nó to trong chuồng của đội vừa gieo. nhapNhay: lượt có nước ăn cỏ. */
function hienXucXac(g, doi = null, nhapNhay = false) {
  ung.xxHien = g ? { g, doi: doi ?? 0, nhapNhay } : null;
}

function thongBao(chu) {
  $('thongBao').textContent = chu || '';
}

function veNhatKy(dong) {
  const ol = $('nhatKy');
  ol.innerHTML = '';
  for (const d of dong.slice().reverse()) {
    const li = document.createElement('li');
    li.textContent = d;
    ol.append(li);
  }
}

// ------------------------------------------------------------------ cập nhật theo chế độ

/** Chừa chỗ ở đáy trang bằng đúng chiều cao thanh nút ghim (trên điện thoại), để không che nội dung. */
function chuaChoThanhDay() {
  requestAnimationFrame(() => {
    const t = $('thanhDay');
    const ghim = getComputedStyle(t).position === 'fixed' && t.getClientRects().length > 0;
    document.body.style.paddingBottom = ghim ? t.offsetHeight + 8 + 'px' : '';
  });
}

function capNhatTatCa() {
  for (const b of document.querySelectorAll('#thanhChe button')) b.classList.toggle('dang-chon', b.dataset.che === ung.che);
  $('dkChoi').classList.toggle('an', ung.che !== 'choi');
  $('dkSap').classList.toggle('an', ung.che !== 'sap');
  $('dkVan').classList.toggle('an', ung.che !== 'van');
  $('dkMeo').classList.toggle('an', ung.che !== 'meo');
  // Nhạc nền khi mở giao diện; trong lúc đang chơi ván thì không có nhạc, chỉ có tiếng vó và tiếng hí.
  amThanh.nhacNen(!(ung.che === 'choi' && ung.van && !ung.van.ketThuc));
  if (ung.che === 'choi') capNhatChoi();
  else if (ung.che === 'sap') capNhatSap();
  else if (ung.che === 'van') capNhatXemLai();
  chuaChoThanhDay();
}

function capNhatChoi() {
  const v = ung.van;
  $('caiDatVan').classList.toggle('an', !!v);
  $('dangChoi').classList.toggle('an', !v);
  if (!v) {
    const tuSap = ung.theCoBatDau;
    const tt = tuSap || taoVanMoi(0);
    hienXucXac(tuSap ? ung.gieoBatDau : null, tt.luot);
    veBan(tt);
    veBangCo(tt, tuSap ? tt.luot : null, null);
    hienCo(tt.co, 0);
    $('nutVanMoi').textContent = tuSap ? 'Chơi tiếp từ thế cờ đã sắp' : 'Bắt đầu ván mới';
    thongBao(tuSap
      ? `Sẽ chơi tiếp từ thế cờ đã sắp, đến lượt ${TEN_DOI[tt.luot]}${ung.gieoBatDau ? `, cú gieo đầu là ${ung.gieoBatDau[0]}-${ung.gieoBatDau[1]}` : ''}. Chọn Người hoặc Máy cho từng đội rồi bấm nút bên dưới.`
      : 'Chọn Người hoặc Máy cho từng đội rồi bắt đầu ván mới.');
    veNhatKy([]);
    $('dsNuoc').innerHTML = '';
    veThongKe();
    return;
  }
  const tt = v.tt;
  const doi = tt.luot;
  const nguoiDi = !v.laMay() && !v.ketThuc;
  const chonDuoc = new Set();
  const totNhat = new Set();
  const nhapNhay = new Set();
  let muiTen = [];
  if (v.ds && !v.ketThuc) {
    // Mũi tên cho mọi nước hợp lệ (buộc đá thì chỉ con đá có mũi tên), cho cả người và máy.
    if (!(v.ds.length === 1 && v.ds[0].loai === 'boLuot')) muiTen = muiTenCuaNuoc(tt, v.ds);
    // Nước làm đổi cỏ (đá, Thầu, mốc): ngựa đó nhấp nháy, xúc xắc nhấp nháy.
    v.ds.forEach((n) => { if (nuocAnCo(tt, v.g, n)) nguaCuaNuoc(n, doi).forEach(([d, h]) => nhapNhay.add(`${d},${h}`)); });
    if (nguoiDi) v.ds.forEach((n) => nguaCuaNuoc(n, doi).forEach(([d, h]) => chonDuoc.add(`${d},${h}`)));
    if (nguoiDi && ung.goiY !== null && v.ds[ung.goiY]) nguaCuaNuoc(v.ds[ung.goiY], doi).forEach(([d, h]) => totNhat.add(`${d},${h}`));
  }
  hienXucXac(v.g, doi, nhapNhay.size > 0);
  veBan(tt, { chonDuoc, totNhat, nhapNhay, muiTen, mauMuiTen: MAU_DOI[doi] });
  veBangCo(tt, v.ketThuc ? null : doi, v.vaiTro);
  veNhatKy(v.nhatKy);
  $('nutGieo').disabled = !nguoiDi || !!v.g;
  $('nutGoiY').disabled = !(nguoiDi && v.ds && v.ds.length > 1);
  $('nutHoanTac').classList.toggle('an', !v.tap);
  $('nutHoanTac').disabled = !v.tap || !v.lichSu.length;
  // Danh sách nước
  const k = $('dsNuoc');
  k.innerHTML = '';
  if (v.ds && nguoiDi) {
    v.ds.forEach((n, i) => {
      const b = document.createElement('button');
      b.textContent = moTaNuoc(n);
      if (i === ung.goiY) b.classList.add('tot-nhat');
      b.addEventListener('click', () => nguoiDi_(i));
      b.addEventListener('pointerenter', () => toSangNuoc(n, doi));
      k.append(b);
    });
  }
  if (v.ketThuc) {
    thongBao(`${TEN_DOI[tt.thang]} thắng ván! Cỏ cuối ván: ${tt.co.map((c, d) => `${TEN_DOI[d]} ${c}`).join(', ')}.`);
  }
  else if (v.laMay()) thongBao(v.vaiTro[doi] === 'may_manh' && v.g && v.ds?.length > 1 ? `Máy mạnh (${TEN_DOI[doi]}) đang suy nghĩ…` : `Máy (${TEN_DOI[doi]}) đang đi…`);
  else if (!v.g) thongBao(`Đến lượt ${TEN_DOI[doi]}: bấm Gieo.`);
  else if (v.ds.length === 1 && v.ds[0].loai === 'boLuot') thongBao(`${TEN_DOI[doi]} gieo ${v.g[0]}-${v.g[1]}: không có nước đi.`);
  else thongBao(`${TEN_DOI[doi]} gieo ${v.g[0]}-${v.g[1]}: chạm ngựa đang nhấp nháy hoặc chọn nước bên dưới.`);
}

/** Khi rê vào một nước trong danh sách: tô ngựa và ô đích của nước đó. */
function toSangNuoc(n, doi) {
  const v = ung.van;
  if (!v) return;
  const ngua = nguaCuaNuoc(n, doi);
  const chonDuoc = new Set(ngua.map(([d, h]) => `${d},${h}`));
  veBan(v.tt, { chonDuoc, muiTen: muiTenCuaNuoc(v.tt, [n]), mauMuiTen: MAU_DOI[doi] });
}

// ------------------------------------------------------------------ luồng chơi

function batDauVan() {
  const vaiTro = [...document.querySelectorAll('#chonVaiTro select')].map((s) => s.value);
  ung.van = new VanChoi({ vaiTro, xucXac, tap: $('cheDoTap').checked, theCo: ung.theCoBatDau || null });
  lich.datVan(ung.van, ung.theCoBatDau ? ung.gieoBatDau : null);
  ung.theCoBatDau = null;
  ung.gieoBatDau = null;
  ung.idVan = 'van-' + Date.now();
  ung.goiY = null;
  ung.coHien = ung.van.tt.co.slice();
  ung.phienHieuUng++;
  ung.nhanDoi = null;
  veBangCo(ung.van.tt, ung.van.tt.luot, vaiTro);
  hienCo(ung.coHien, 0);
  capNhatTatCa();
  buocTiep();
}

function tocDo() {
  return +$('tocDo').value;
}

// Lịch tự động (máy đi, tự gieo, tự đi một nước). Mọi hẹn giờ cũ tự bỏ khi có thay đổi (KĐ3-01).
const lich = new LichTuDong({
  chonMay,
  chonMayDuPhong: (tt, g, ds) => chonNhanh(tt, g, ds),
  caiDat: () => ({ tocDo: tocDo(), tuGieo: $('tuGieo').checked, tuDiMotNuoc: $('tuDiMotNuoc').checked, dangChoi: ung.che === 'choi' && !!ung.van }),
  // Ngựa đi qua từng ô tới ô đích; ngựa bị đá bay về chuồng.
  hoatHinh: (van, i) => {
    $('dsNuoc').innerHTML = '';
    const nuoc = van.ds[i];
    // Tiếng hí theo diễn biến cỏ phát ngay khi ngựa bắt đầu chạy, tiếng vó mỗi bước. Âm thanh không bao giờ được chờ.
    try { amThanh.hi(tiengHiCuaNuoc(van.g, nuoc, apDung(van.tt, van.g, nuoc).suKien)); } catch { /* bỏ qua */ }
    return hoatHinhNuoc($('ban'), van.tt, nuoc, amThanh.coc);
  },
  // Máy gieo xong: mũi tên giữ nguyên ít nhất 1,5 giây cho người xem cảm nhận rồi ngựa máy mới đi (anh Hiền 15/12/2026).
  choSauGieo: () => Math.max(1500, tocDo() * 0.6),
  sauKhiDi: (van, kq) => chayHieuUng(van, kq),
  sauKhiDoi: (kq) => {
    ung.goiY = null;
    if (kq.loai === 'di') {
      dungPhanTich();
      capNhatTatCa();
      luuVan();
    } else capNhatTatCa();
  },
});

function buocTiep() {
  lich.tiep();
}
function gieo_() {
  lich.nguoiGieo();
}
function nguoiDi_(i) {
  lich.nguoiDi(i);
}

/** Chạm vào ngựa trên bàn cờ. */
function chamNgua(d, h) {
  const v = ung.van;
  if (ung.che !== 'choi' || !v || !v.ds || v.laMay()) return;
  const cacNuoc = v.ds.map((n, i) => ({ n, i })).filter(({ n }) => nguaCuaNuoc(n, v.tt.luot).some(([a, b]) => a === d && b === h));
  if (cacNuoc.length === 1) nguoiDi_(cacNuoc[0].i);
  else if (cacNuoc.length > 1) {
    thongBao(`Ngựa ${h + 1} có ${cacNuoc.length} cách đi, chọn trong danh sách bên dưới.`);
    const k = $('dsNuoc');
    [...k.children].forEach((b, i) => (b.style.opacity = cacNuoc.some((x) => x.i === i) ? 1 : 0.35));
  }
}

async function luuVan() {
  if (!ung.kho || !ung.van) return;
  const ghi = ung.van.banGhi();
  await ung.kho.luuVan({ id: ung.idVan, ngay: new Date().toISOString(), ...ghi }).catch(() => {});
  if (ghi.ketQua) veThongKe();
}

// ------------------------------------------------------------------ phân tích (dùng chung cho Gợi ý và Sắp thế cờ)

function dungPhanTich() {
  if (ung.phanTich) {
    ung.phanTich.dung = true;
    ung.phanTich.huy = true;
    ung.nhom.huy();
    ung.phanTich = null;
  }
}

function veKetQuaPhanTich(gt, { soVan, dangChay, dangTinhRuiRo, ghiChu }) {
  $('khungPhanTich').classList.remove('an');
  $('ptTomTat').textContent = gt.tomTat;
  const bang = bangChoNguoiXem(gt);
  const t = $('ptBang');
  t.innerHTML = '<tr><th>#</th><th>Nước đi</th><th class="loi-the">So với nước tốt nhất</th></tr>';
  for (const x of bang) {
    const tr = document.createElement('tr');
    if (x.thuHang === 1) tr.className = 'tot-nhat';
    const loiThe = x.thuHang === 1 ? 'tốt nhất' : x.ngangNuocTot ? 'ngang nhau' : `kém ${soDep(x.loiThe)} cỏ`;
    tr.innerHTML = `<td>${x.thuHang}</td><td></td><td class="loi-the">${loiThe}</td>`;
    tr.children[1].textContent = x.moTa;
    t.append(tr);
  }
  $('ptTrangThai').textContent =
    (dangChay ? `Đang mô phỏng… ${soVan.toLocaleString('vi-VN')} ván mỗi nước.` : `${soVan.toLocaleString('vi-VN')} ván mô phỏng mỗi nước (cộng dồn).${ghiChu ? ' ' + ghiChu : ''}`) +
    (dangTinhRuiRo ? ' Đang tính khả năng bị đá ở lượt sau…' : '');
  const k = $('ptChiTiet');
  k.innerHTML = '';
  for (const d of gt.chiTiet) {
    const p = document.createElement('p');
    if (!d.startsWith('  ')) p.className = 'muc';
    p.textContent = d.trim();
    k.append(p);
  }
  $('nutDungPhanTich').classList.toggle('an', !(dangChay || dangTinhRuiRo));
}

async function chayPhanTich(tt, g, soVanThem, khiXong, dungKhiChacSau = SO_VAN_TOI_THIEU) {
  dungPhanTich();
  const phien = { dung: false, huy: false };
  ung.phanTich = phien;
  $('khungPhanTich').classList.remove('an');
  $('ptTomTat').textContent = 'Đang phân tích…';
  $('ptBang').innerHTML = '';
  $('ptChiTiet').innerHTML = '';
  $('ptTrangThai').textContent = '';
  try {
    await phanTichNen(tt, g, {
      nhom: ung.nhom,
      may: mayNen || undefined,
      kho: ung.kho,
      soVanThem,
      dungKhiChacSau,
      canDung: () => phien.dung,
      khiCoBang: (gt, soVan, thongTin) => {
        if (phien.huy) return;
        veKetQuaPhanTich(gt, { soVan, dangChay: !thongTin });
        if (thongTin) phien.ghiChu = thongTin.daChac ? 'Kết quả đã chắc chắn.' : 'Các nước ghi "ngang nhau" là chưa phân biệt được; bấm Phân tích để chạy thêm.';
        if (khiXong) khiXong(gt, false);
      },
      khiCoRuiRo: (gt, xong) => {
        if (phien.huy) return;
        veKetQuaPhanTich(gt, { soVan: gt.bangNuoc.length ? soVanHienTai() : 0, dangChay: false, dangTinhRuiRo: !xong, ghiChu: phien.ghiChu });
        if (khiXong) khiXong(gt, xong);
      },
    });
  } catch (e) {
    if (!phien.huy) $('ptTrangThai').textContent = 'Lỗi khi phân tích: ' + e.message;
  }
  if (ung.phanTich === phien) ung.phanTich = null;
}

function soVanHienTai() {
  const m = /([\d.]+) ván/.exec($('ptTrangThai').textContent);
  return m ? +m[1].replace(/\./g, '') : 0;
}

function goiY() {
  const v = ung.van;
  if (!v || !v.ds || v.ds.length < 2) return;
  lich.dung();
  const tt = saoChep(v.tt);
  const g = v.g.slice();
  const ds = v.ds;
  chayPhanTich(tt, g, SO_VAN_GOI_Y, (gt) => {
    // Tô sáng nước tốt nhất: tìm theo mô tả (ds của ván và của phân tích là cùng một danh sách).
    const i = ds.findIndex((n) => moTaNuoc(n) === gt.bangNuoc[0].moTa);
    if (i >= 0 && ung.van === v && v.ds === ds) {
      ung.goiY = i;
      capNhatChoi();
    }
  });
}

// ------------------------------------------------------------------ Sắp thế cờ

function capNhatSap() {
  // Đánh số lại ngựa mỗi đội theo độ xa (ngựa 1 đi xa nhất) như trong ván chơi, để Phân tích gọi đúng tên ngựa.
  ung.sap = sapXepNgua(ung.sap);
  const tt = ung.sap;
  const gs = cuGieoSap();
  hienXucXac(gs, tt.luot);
  veBan(tt, { keoTha: true });
  veBangCo(tt, tt.luot, null);
  hienCo(tt.co, 0);
  for (const inp of document.querySelectorAll('#nhapCo input')) inp.value = tt.co[+inp.dataset.doi];
  $('chonThau').value = tt.thau === null ? '' : tt.thau;
  $('chonLuot').value = tt.luot;
  const moc = [0, 1, 2, 3].map((d) => {
    const k = soMocDaChot(tt.ngua[d]);
    return `${TEN_DOI[d]}: ${k ? 'đã chốt mốc ' + Array.from({ length: Math.min(k, 4) }, (_, i) => mocTuSoMoc(i + 1)).join(', ') : 'chưa chốt mốc nào'}`;
  });
  $('mocSap').textContent = 'Mốc tính theo vị trí ngựa trong chuồng đích. ' + moc.join('; ') + '.';
  const loi = loiTheCoSap(tt);
  thongBao(loi || `Mã thế cờ: ${maTheCo(tt)}`);
  $('nutPhanTich').disabled = !!loi;
  $('nutChoiTiep').disabled = !!loi;
  veDsTheCoSap();
}

function loiTheCoSap(tt) {
  const tong = tt.co.reduce((a, b) => a + b, 0);
  if (tong !== 1200) return `Tổng cỏ 4 đội phải là 1.200 (đang là ${tong}).`;
  if (tt.thau !== null && !tt.ngua[tt.thau].includes(nac(6))) return `${TEN_DOI[tt.thau]} có Thầu thì phải có ngựa ở nấc 6.`;
  for (let d = 0; d < 4; d++) if (soMocDaChot(tt.ngua[d]) >= 4) return `${TEN_DOI[d]} đã chốt đủ mốc 6, 5, 4, 3 (ván đã kết thúc).`;
  try {
    kiemTraBatBien({ ...tt, thang: null });
  } catch (e) {
    return 'Thế cờ không hợp lệ: ' + e.message;
  }
  return null;
}

function cuGieoSap() {
  const a = +$('xx1').value, b = +$('xx2').value;
  return a && b ? [a, b] : null;
}

/** Kéo thả ngựa trong chế độ Sắp thế cờ. */
function ganKeoTha() {
  const svg = $('ban');
  let keo = null;
  const diem = (e) => {
    const r = svg.getBoundingClientRect();
    return [((e.clientY - r.top) / r.height) * KICH_THUOC, ((e.clientX - r.left) / r.width) * KICH_THUOC];
  };
  svg.addEventListener('pointerdown', (e) => {
    const g = e.target.closest('.ngua');
    if (!g) return;
    const d = +g.dataset.doi, h = +g.dataset.ngua;
    if (ung.che === 'choi') {
      chamNgua(d, h);
      return;
    }
    if (ung.che !== 'sap') return;
    keo = { d, h, g };
    svg.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  svg.addEventListener('pointermove', (e) => {
    if (!keo) return;
    const [y, x] = diem(e);
    keo.g.setAttribute('transform', `translate(${x} ${y})`);
  });
  svg.addEventListener('pointerup', (e) => {
    if (!keo) return;
    const [y, x] = diem(e);
    const { d, h } = keo;
    keo = null;
    const p = viTriTuO(d, Math.floor(y), Math.floor(x));
    if (p === null) {
      thongBao(`Ngựa ${TEN_DOI[d]} không đặt được ở đó.`);
      capNhatSap();
      return;
    }
    const thu = saoChep(ung.sap);
    thu.ngua[d][h] = p;
    try {
      kiemTraBatBien({ ...thu, co: [300, 300, 300, 300], thau: null });
      ung.sap = thu;
      capNhatSap();
    } catch {
      thongBao('Ô đó đã có ngựa.');
      capNhatSap();
    }
  });
}

async function veDsTheCoSap() {
  const k = $('dsTheCoSap');
  if (!ung.kho) {
    k.textContent = 'Trình duyệt này không cho lưu dữ liệu.';
    return;
  }
  const ds = (await ung.kho.dsTheCoSap()).sort((a, b) => b.id.localeCompare(a.id));
  k.innerHTML = ds.length ? '<h2>Thế cờ đã lưu</h2>' : '';
  for (const x of ds) {
    const dong = document.createElement('div');
    dong.className = 'dong-luu';
    dong.innerHTML = '<span></span><div class="hang-nut"><button>Mở</button><button>Xoá</button></div>';
    dong.querySelector('span').textContent = x.ten;
    const [mo, xoa] = dong.querySelectorAll('button');
    mo.addEventListener('click', () => {
      ung.sap = docMaTheCo(x.ma);
      if (x.gieo) [$('xx1').value, $('xx2').value] = x.gieo;
      capNhatSap();
    });
    xoa.addEventListener('click', async () => {
      await ung.kho.xoaTheCoSap(x.id);
      veDsTheCoSap();
    });
    k.append(dong);
  }
}

function hopThoai(chu, giaTri = '', coNhap = true) {
  return new Promise((resolve) => {
    const d = $('hopThoai');
    $('hopThoaiChu').textContent = chu;
    const o = $('hopThoaiNhap');
    o.classList.toggle('an', !coNhap);
    o.value = giaTri;
    d.onclose = () => resolve(d.returnValue === 'ok' ? o.value : null);
    d.showModal();
  });
}

/** Thế cờ chưa gieo: trung bình 36 khả năng gieo, mỗi khả năng lấy nước tốt nhất (ít ván, để xem nhanh). */
async function danhGiaChuaGieo(tt) {
  dungPhanTich();
  const phien = { dung: false, huy: false };
  ung.phanTich = phien;
  $('khungPhanTich').classList.remove('an');
  $('ptTomTat').textContent = 'Đang đánh giá thế cờ khi chưa gieo…';
  $('ptBang').innerHTML = '';
  $('ptChiTiet').innerHTML = '';
  let tong = 0, daXong = 0;
  const dong = [];
  try {
    for (const { g, trongSo } of CAC_CU_GIEO) {
      if (phien.huy) return;
      let tot = null;
      await phanTichNen(tt, g, {
        nhom: ung.nhom,
      may: mayNen || undefined,
        kho: ung.kho,
        soVanThem: 200,
        canDung: () => phien.dung,
        khiCoBang: () => {},
        khiCoRuiRo: () => {},
      }).then((r) => (tot = r));
      tong += (tot.bang[0].coKyVong * trongSo) / 36;
      daXong += trongSo;
      dong.push(`${g[0]}-${g[1]}: ${tot.gt.bangNuoc[0].moTa}`);
      $('ptTrangThai').textContent = `Đã xét ${daXong}/36 khả năng gieo.`;
      $('ptChiTiet').innerHTML = '';
      for (const d of dong) {
        const p = document.createElement('p');
        p.textContent = d;
        $('ptChiTiet').append(p);
      }
    }
    $('ptTomTat').textContent = `Tính trung bình 36 khả năng gieo, đội ${TEN_DOI[tt.luot]} dự kiến còn khoảng ${soDep(tong, 0)} cỏ cuối ván. Nước nên đi với từng cú gieo:`;
    $('nutDungPhanTich').classList.add('an');
  } catch (e) {
    if (!phien.huy) $('ptTrangThai').textContent = 'Lỗi: ' + e.message;
  }
  if (ung.phanTich === phien) ung.phanTich = null;
}

// ------------------------------------------------------------------ Ván đã lưu, xem lại

async function veDsVan() {
  const k = $('dsVan');
  if (!ung.kho) {
    k.textContent = 'Trình duyệt này không cho lưu dữ liệu.';
    return;
  }
  const ds = (await ung.kho.dsVan()).sort((a, b) => b.id.localeCompare(a.id));
  k.innerHTML = ds.length ? '' : '<p class="nho">Chưa có ván nào.</p>';
  for (const x of ds) {
    const dong = document.createElement('div');
    dong.className = 'dong-luu';
    const ngay = new Date(x.ngay).toLocaleString('vi-VN');
    const kq = x.ketQua ? `${TEN_DOI[x.ketQua.thang]} thắng` : 'chưa xong';
    const nguoi = x.vaiTro.map((v, d) => (v === 'nguoi' ? TEN_DOI[d] : null)).filter(Boolean).join(', ') || 'không có người';
    dong.innerHTML = '<span></span><div class="hang-nut"><button>Xem lại</button><button>Xoá</button></div>';
    dong.querySelector('span').textContent = `${ngay}: ${kq}, ${x.buoc.length} nước, người chơi: ${nguoi}${x.tap ? ' (tập)' : ''}`;
    const [xem, xoa] = dong.querySelectorAll('button');
    xem.addEventListener('click', () => batDauXemLai(x));
    xoa.addEventListener('click', async () => {
      await ung.kho.xoaVan(x.id);
      veDsVan();
    });
    k.append(dong);
  }
}

function batDauXemLai(ghi) {
  try {
    const { cacBuoc, cuoi } = phatLaiBanGhi(ghi);
    ung.xemLai = { ghi, cacBuoc, cuoi, i: cacBuoc.length };
    $('xemLai').classList.remove('an');
    $('ketQuaDanhGia').innerHTML = '';
    capNhatXemLai();
  } catch (e) {
    thongBao('Không xem lại được ván này: ' + e.message);
  }
}

function capNhatXemLai() {
  const x = ung.xemLai;
  if (!x) {
    hienXucXac(null);
    veBan(taoVanMoi(0));
    veDsVan();
    return;
  }
  const tt = x.i < x.cacBuoc.length ? x.cacBuoc[x.i].tt : x.cuoi;
  if (x.i < x.cacBuoc.length) hienXucXac(x.cacBuoc[x.i].g, x.cacBuoc[x.i].tt.luot);
  else hienXucXac(null);
  veBan(tt, x.i < x.cacBuoc.length ? { muiTen: muiTenCuaNuoc(tt, [x.cacBuoc[x.i].ds[x.cacBuoc[x.i].i]]) } : {});
  veBangCo(tt, tt.thang === null ? tt.luot : null, x.ghi.vaiTro);
  hienCo(tt.co, 0);
  if (x.i < x.cacBuoc.length) {
    const b = x.cacBuoc[x.i];
    thongBao(`Nước ${x.i + 1}/${x.cacBuoc.length}: ${TEN_DOI[b.tt.luot]} gieo ${b.g[0]}-${b.g[1]}, đi: ${moTaNuoc(b.ds[b.i])}.`);
  } else {
    thongBao(`Hết ván (${x.cacBuoc.length} nước).`);
  }
  $('buocXemLai').textContent = `${x.i}/${x.cacBuoc.length}`;
}

/** Xem lại sau ván: phân tích các nước người chơi đã đi, tìm những nước kém nước tối ưu nhiều cỏ nhất. */
async function danhGiaVan() {
  const x = ung.xemLai;
  if (!x) return;
  dungPhanTich();
  const phien = { dung: false, huy: false };
  ung.phanTich = phien;
  const k = $('ketQuaDanhGia');
  const cacQuyetDinh = x.cacBuoc.map((b, i) => ({ ...b, so: i + 1 })).filter((b) => b.ds.length > 1 && x.ghi.vaiTro[b.tt.luot] === 'nguoi');
  if (!cacQuyetDinh.length) {
    k.textContent = 'Ván này không có nước nào người chơi phải chọn.';
    return;
  }
  const kem = [];
  for (let j = 0; j < cacQuyetDinh.length; j++) {
    if (phien.huy) return;
    const b = cacQuyetDinh[j];
    k.textContent = `Đang xem nước ${j + 1}/${cacQuyetDinh.length}…`;
    const r = await phanTichNen(b.tt, b.g, { nhom: ung.nhom,
      may: mayNen || undefined, kho: ung.kho, soVanThem: 300, canDung: () => phien.dung, khiCoBang: () => {}, khiCoRuiRo: () => {} }).catch(() => null);
    if (!r) return;
    const daDi = moTaNuoc(b.ds[b.i]);
    const dongDaDi = r.gt.bangNuoc.find((y) => y.moTa === daDi);
    if (dongDaDi && dongDaDi.thuHang > 1 && !dongDaDi.ngangNuocTot) kem.push({ ...b, thieu: dongDaDi.loiThe, tot: r.gt.bangNuoc[0].moTa, daDi, tomTat: r.gt.tomTat });
  }
  kem.sort((a, c) => c.thieu - a.thieu);
  k.innerHTML = kem.length ? '<h2>Những nước kém nhất</h2>' : '<p>Không có nước nào kém rõ rệt so với nước tối ưu. Tốt lắm!</p>';
  for (const y of kem.slice(0, 8)) {
    const p = document.createElement('div');
    p.className = 'dong-luu';
    p.innerHTML = '<span></span><button>Xem</button>';
    p.querySelector('span').textContent = `Nước ${y.so} (${TEN_DOI[y.tt.luot]} gieo ${y.g[0]}-${y.g[1]}): đã "${y.daDi}", kém khoảng ${soDep(y.thieu)} cỏ so với "${y.tot}". ${y.tomTat}`;
    p.querySelector('button').addEventListener('click', () => {
      x.i = y.so - 1;
      capNhatXemLai();
    });
    k.append(p);
  }
  if (ung.phanTich === phien) ung.phanTich = null;
}

/** Đổi Markdown đơn giản (tiêu đề, đậm, nghiêng, danh sách, đoạn) sang HTML để hiện mục Mẹo ưu tiên. */
function mdSangHtml(md) {
  const thoat = (x) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const dong = (x) => thoat(x).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>');
  const ra = [];
  let trongDs = false;
  for (const l of md.split('\n')) {
    const m = /^(#{1,3}) (.*)$/.exec(l);
    if (!l.startsWith('- ') && trongDs) { ra.push('</ul>'); trongDs = false; }
    if (m) ra.push(`<h${m[1].length + 1}>${dong(m[2])}</h${m[1].length + 1}>`);
    else if (l.startsWith('- ')) { if (!trongDs) { ra.push('<ul>'); trongDs = true; } ra.push(`<li>${dong(l.slice(2))}</li>`); }
    else if (l.trim()) ra.push(`<p>${dong(l)}</p>`);
  }
  if (trongDs) ra.push('</ul>');
  return ra.join('');
}

function taiFile(ten, noiDung) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([noiDung], { type: 'application/json' }));
  a.download = ten;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ------------------------------------------------------------------ gắn sự kiện

function datTocDoChu() {
  const v = tocDo();
  $('tocDoChu').textContent = v === 0 ? 'nhanh nhất' : `${(v / 1000).toLocaleString('vi-VN')} giây mỗi bước`;
}

function ganSuKien() {
  for (const b of document.querySelectorAll('#thanhChe button')) {
    b.addEventListener('click', async () => {
      lich.dung();
      dungPhanTich();
      $('khungPhanTich').classList.add('an');
      ung.che = b.dataset.che;
      if (ung.che === 'meo') {
        const md = await fetch('../tri_thuc/MEO_UU_TIEN.md').then((r) => r.text()).catch(() => null);
        if (md) $('noiDungMeo').innerHTML = mdSangHtml(md);
        else $('noiDungMeo').textContent = 'Không tải được mẹo (cần mở qua mạng hoặc đã lưu ngoại tuyến).';
      }
      capNhatTatCa();
      if (ung.che === 'choi') buocTiep();
    });
  }
  $('nutVanMoi').addEventListener('click', batDauVan);
  $('nutGieo').addEventListener('click', gieo_);
  $('nutGoiY').addEventListener('click', goiY);
  $('nutHoanTac').addEventListener('click', () => {
    lich.dung();
    dungPhanTich();
    if (ung.van?.hoanTac()) {
      ung.goiY = null;
      // Hoàn tác về lúc vừa gieo: nếu là lượt máy thì lùi tiếp tới nước gần nhất của người.
      while (ung.van.laMay() && ung.van.hoanTac());
      ung.phienHieuUng++;
      ung.nhanDoi = null;
      hienCo(ung.van.tt.co);
      capNhatTatCa();
      luuVan();
    }
  });
  $('nutKetThucVan').addEventListener('click', () => {
    lich.datVan(null);
    dungPhanTich();
    ung.van = null;
    $('khungPhanTich').classList.add('an');
    capNhatTatCa();
  });
  $('tuGieo').addEventListener('change', buocTiep);
  $('tuDiMotNuoc').addEventListener('change', buocTiep);
  $('tocDo').addEventListener('input', datTocDoChu);
  $('nutDungPhanTich').addEventListener('click', () => {
    if (!ung.phanTich) return;
    // Lần bấm đầu: dừng mô phỏng, vẫn tính khả năng bị đá. Lần hai: dừng hẳn.
    if (!ung.phanTich.dung) ung.phanTich.dung = true;
    else dungPhanTich();
  });

  // Sắp thế cờ
  $('nutSapTrong').addEventListener('click', () => {
    ung.sap = taoVanMoi(+$('chonLuot').value || 0);
    capNhatSap();
  });
  $('nutSapTuVan').addEventListener('click', () => {
    if (!ung.van) return thongBao('Chưa có ván nào đang chơi.');
    ung.sap = saoChep(ung.van.tt);
    ung.sap.thang = null;
    capNhatSap();
  });
  $('nutPhanTich').addEventListener('click', () => {
    const tt = { ...saoChep(ung.sap), thang: null };
    const g = cuGieoSap();
    const soVan = (daCo) => (daCo > 0 ? SO_VAN_LAN_SAU : SO_VAN_LAN_DAU);
    if (g) {
      veBan(tt);
      $('khungPhanTich').scrollIntoView({ behavior: 'smooth', block: 'start' });
      const ds = nuocHopLe(tt, g);
      chayPhanTich(tt, g, soVan, (gt) => {
        const best = gt.bangNuoc[0];
        thongBao(`Nước tốt nhất: ${best.moTa}.`);
        // Tô sáng nước tốt nhất trên bàn cờ: ngựa đi (viền vàng) và ô đích.
        const n = ds.find((x) => moTaNuoc(x) === best.moTa);
        if (n && ung.che === 'sap') {
          const ngua = nguaCuaNuoc(n, tt.luot);
          const dich = ngua.map(([, h]) => dichCuaNgua(n, h)).filter((p) => p !== null).map((p) => toaDo(tt.luot, p));
          veBan(tt, { totNhat: new Set(ngua.map(([d, h]) => `${d},${h}`)), dich, keoTha: true });
        }
      }, null); // không dừng sớm: chạy đủ số ván
    } else danhGiaChuaGieo(tt);
  });
  $('nutChoiTiep').addEventListener('click', () => {
    ung.theCoBatDau = { ...saoChep(ung.sap), thang: null };
    ung.gieoBatDau = cuGieoSap();
    ung.che = 'choi';
    lich.datVan(null);
    ung.van = null;
    capNhatTatCa();
  });
  $('nutLuuTheCo').addEventListener('click', async () => {
    if (!ung.kho) return;
    const ten = await hopThoai('Đặt tên cho thế cờ này:', `Thế cờ ${new Date().toLocaleString('vi-VN')}`);
    if (!ten) return;
    await ung.kho.luuTheCoSap({ id: 'tc-' + Date.now(), ten, ma: maTheCo(ung.sap), gieo: cuGieoSap() });
    veDsTheCoSap();
  });
  $('nutXuatTheCo').addEventListener('click', () => {
    const g = cuGieoSap();
    const json = JSON.stringify({ luot: ung.sap.luot, thau: ung.sap.thau, co: ung.sap.co, ngua: ung.sap.ngua, ...(g ? { gieo: g } : {}) });
    hopThoai('Mã ngắn của thế cờ (dòng đầu) và dạng JSON (dòng sau). Sao chép để lưu hoặc gửi đi:', `${maTheCo(ung.sap)}\n${json}`, true);
  });
  $('nutNhapTheCo').addEventListener('click', async () => {
    const s = await hopThoai('Dán mã ngắn hoặc JSON của thế cờ:', '');
    if (!s) return;
    try {
      const chu = s.trim().split('\n')[0].trim();
      if (chu.startsWith('{')) {
        const j = JSON.parse(s.trim());
        const tt = taoVanMoi(j.luot ?? 0);
        j.ngua.forEach((a, d) => a.forEach((p, h) => (tt.ngua[d][h] = p)));
        tt.thau = j.thau ?? null;
        if (j.co) tt.co = j.co.slice();
        ung.sap = tt;
        if (j.gieo) [$('xx1').value, $('xx2').value] = j.gieo;
      } else ung.sap = docMaTheCo(chu);
      capNhatSap();
    } catch (e) {
      thongBao('Mã không đọc được: ' + e.message);
    }
  });

  // Ván đã lưu
  $('nutLui').addEventListener('click', () => {
    if (ung.xemLai && ung.xemLai.i > 0) {
      ung.xemLai.i--;
      capNhatXemLai();
    }
  });
  $('nutToi').addEventListener('click', () => {
    if (ung.xemLai && ung.xemLai.i < ung.xemLai.cacBuoc.length) {
      ung.xemLai.i++;
      capNhatXemLai();
    }
  });
  $('nutDanhGiaVan').addEventListener('click', danhGiaVan);
  $('nutXuatDuLieu').addEventListener('click', async () => {
    if (!ung.kho) return;
    taiFile(`co_ca_ngua_du_lieu_${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(await ung.kho.xuat(), null, 1));
  });

  ganKeoTha();
}

khoiDong();

