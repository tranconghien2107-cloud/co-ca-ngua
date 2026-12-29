// Chạy phân tích nền trong trình duyệt bằng nhiều Web Worker.
// Thứ tự hiện kết quả (kiểm định KĐ2-09): bảng lợi thế bằng cỏ hiện ngay và cập nhật dần trong lúc mô phỏng;
// phần khả năng bị đá (tốn thời gian nhất) tính sau, xong thì hiện thêm. Người chơi dừng được bất cứ lúc nào.

import { nuocHopLe, apDung } from '../src/engine.js';
import { soLieuRong, gopSoLieu, tongHop, chenhGiua, NGUONG_NGANG } from '../src/phan_tich.js';
import { cacLuotRuiRo, gopPhanPhoi, ketQuaRuiRo } from '../src/rui_ro.js';
import { giaiThich } from '../src/giai_thich.js';
import { banGhiMoi, maBanGhi, phanKetQua, congDon, FILE_VAN_TAY } from '../src/tri_thuc.js';
import { MAY_V001 } from '../src/may.js';

const KHOI = 20; // số lần mô phỏng mỗi việc giao cho một worker

// Khả năng bị đá đã tính, theo thế cờ ngay sau nước đi (tính lại tốn thời gian, nhất là khi còn gieo tiếp).
const boNhoRuiRo = new Map();
const khoaRuiRo = (tt, doi, may) => `${doi}|${tt.ngua.map((a) => a.join(',')).join('|')}|${tt.luot}|${tt.thau}|${may.ten}`;

/** Nhóm worker. chay(viec, moiKetQua) giao lần lượt các việc, gọi moiKetQua(viec, kq) khi từng việc xong. */
export class NhomWorker {
  constructor(soLuong) {
    this.soLuong = Math.max(1, soLuong);
    this._tao();
  }
  _tao() {
    this.workers = Array.from({ length: this.soLuong }, () => new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }));
    this._dem = 0;
  }
  /** Dừng ngay mọi việc đang chạy (huỷ worker rồi tạo lại). */
  huy() {
    for (const w of this.workers) w.terminate();
    this._tao();
    if (this._huyHienTai) this._huyHienTai();
  }
  chay(viec, moiKetQua, dungSom = () => false) {
    return new Promise((resolve, reject) => {
      const hang = viec.slice();
      let dangChay = 0;
      let xong = false;
      const ketThuc = () => {
        if (!xong) {
          xong = true;
          this._huyHienTai = null;
          resolve();
        }
      };
      this._huyHienTai = () => {
        xong = true;
        reject(new Error('Đã dừng'));
      };
      const giao = (w) => {
        if (xong) return;
        if (dungSom() || !hang.length) {
          if (dangChay === 0) ketThuc();
          return;
        }
        const v = hang.shift();
        const maViec = ++this._dem;
        dangChay++;
        w.onmessage = (ev) => {
          if (ev.data.maViec !== maViec || xong) return;
          dangChay--;
          if (ev.data.loi) {
            xong = true;
            reject(new Error(ev.data.loi));
            return;
          }
          moiKetQua(v, ev.data);
          giao(w);
        };
        // Bộ não của máy ghép khá nặng (khoảng 240 KB): mỗi worker chỉ nhận một lần, các việc sau gửi tên máy.
        let may = v.may;
        if (may && may.nao) {
          w._daGui = w._daGui || new Set();
          if (w._daGui.has(may.ten)) may = { ten: may.ten, naoTheoTen: true };
          else w._daGui.add(may.ten);
        }
        w.postMessage({ ...v, ...(v.may ? { may } : {}), maViec });
      };
      for (const w of this.workers) giao(w);
    });
  }
}

/** Vân tay mã giống scripts/phan_tich.js, để bản ghi tri thức của điện thoại và máy tính trộn được với nhau. */
let vanTayDaTinh = null;
export async function vanTayMa() {
  if (vanTayDaTinh) return vanTayDaTinh;
  const goc = new URL('../', import.meta.url);
  const phan = [];
  for (const f of FILE_VAN_TAY) {
    const chu = (await (await fetch(new URL(f, goc))).text()).replace(/\r\n/g, '\n');
    phan.push(f + '\0' + chu);
  }
  const bytes = new TextEncoder().encode(phan.join(''));
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  vanTayDaTinh = [...h].map((x) => x.toString(16).padStart(2, '0')).join('').slice(0, 16);
  return vanTayDaTinh;
}

/** Bỏ các con số không được hiện cho người xem (KĐ2-08): sai số, tỉ lệ thắng. */
export function bangChoNguoiXem(gt) {
  return gt.bangNuoc.map((x) => ({ thuHang: x.thuHang, moTa: x.moTa, loiThe: x.loiThe, ngangNuocTot: x.ngangNuocTot }));
}

/**
 * Kết quả đã chắc chưa: mọi nước khác hoặc chắc chắn kém nước tốt nhất (chênh từ 0,5 cỏ và lớn hơn sai số),
 * hoặc chắc chắn ngang (chênh cộng cả sai số vẫn dưới 0,5 cỏ). Để dừng sớm thì đòi hỏi thêm khoảng an toàn
 * (heSo > 1), tránh trường hợp sát ngưỡng: vừa dừng thì đủ chắc, chạy thêm chút lại thành chưa chắc.
 */
export function daChac(bang, heSo = 1) {
  if (bang.length < 2) return true;
  return bang.slice(1).every((x) => {
    const h = Math.abs(x.chenhSoVoiTot);
    return (h >= NGUONG_NGANG && h > heSo * x.saiSoChenh) || h + heSo * x.saiSoChenh < NGUONG_NGANG;
  });
}

/**
 * Phân tích một thế cờ với cú gieo g.
 * @param {object} o
 * @param {NhomWorker} o.nhom
 * @param {object} [o.kho]      kho IndexedDB (web/kho.js) để đọc và cộng dồn tri thức; thiếu thì không lưu
 * @param {number|Function} o.soVanThem  số lần mô phỏng thêm mỗi nước, hoặc hàm (số ván đã có) -> số ván thêm
 * @param {Function} o.khiCoBang (gt, soVan) gọi mỗi khi bảng lợi thế cập nhật
 * @param {Function} o.khiCoRuiRo (gt) gọi khi tính xong khả năng bị đá
 * @param {Function} o.canDung   trả true khi người dùng bấm dừng phần mô phỏng
 * @param {number} [o.dungKhiChacSau] nếu có: khi tổng số ván (kể cả đã cộng dồn) đạt mức này mà kết quả đã chắc
 *                                    (xem daChac) thì dừng sớm, không cần chạy hết soVanThem
 */
export async function phanTichNen(tt, g, { nhom, kho = null, soVanThem = 1000, khiCoBang, khiCoRuiRo, canDung = () => false, dungKhiChacSau = null, may = MAY_V001 }) {
  const ds = nuocHopLe(tt, g);
  const doi = tt.luot;
  const sauNuoc = ds.map((n) => apDung(tt, g, n));
  const vanTay = await vanTayMa();
  const bg = (kho && (await kho.layTheCo(maBanGhi(tt, g)))) || banGhiMoi(tt, g);
  const kq = phanKetQua(bg, ds, may.ten, { vanTay });
  const tu = kq.soLieu.n;
  if (typeof soVanThem === 'function') soVanThem = soVanThem(tu);
  const moi = soLieuRong(ds.length);
  let daGop = false; // phần mới đã cộng vào kq.soLieu chưa
  const hienBang = (ruiRo = {}) => {
    const sl = daGop ? kq.soLieu : gopSoLieu(gopSoLieu(soLieuRong(ds.length), kq.soLieu), moi);
    const bang = tongHop(sl, ds);
    const gt = giaiThich({ bang, chenh: (i, k) => chenhGiua(sl, i, k), sauNuoc, ruiRo, doi });
    return { gt, bang, soVan: sl.n };
  };

  // 1. Mô phỏng: cập nhật bảng lợi thế dần dần.
  if (ds.length > 1 || tu === 0) {
    const den = tu + (ds.length > 1 ? soVanThem : Math.ceil(soVanThem / 4));
    const viec = [];
    for (let a = tu; a < den; a += KHOI) viec.push({ loai: 'moPhong', tt, g, seed: kq.seed, tu: a, den: Math.min(den, a + KHOI), may });
    // Việc phải giao theo thứ tự và chỉ dừng giữa hai việc, để các lần mô phỏng đã chạy luôn liền nhau (cộng dồn đúng).
    let lanCuoi = 0;
    let chac = false;
    await nhom.chay(viec, (_, r) => {
      gopSoLieu(moi, r.sl);
      const bay = Date.now();
      if (bay - lanCuoi > 250) {
        lanCuoi = bay;
        const { gt, bang, soVan } = hienBang();
        khiCoBang(gt, soVan);
        if (dungKhiChacSau !== null && soVan >= dungKhiChacSau && daChac(bang, 1.25)) chac = true;
      }
    }, () => canDung() || chac);
  }
  const bangDau = hienBang();
  khiCoBang(bangDau.gt, bangDau.soVan, { daChac: daChac(bangDau.bang) });
  if (kho && moi.n > 0) {
    // Chỉ cộng phần mô phỏng liền mạch từ tu: các việc đã giao đều chạy xong trước khi chay() trả về.
    congDon(bg, kq, moi, ds);
    await kho.luuTheCo(bg);
  } else if (moi.n > 0) {
    gopSoLieu(kq.soLieu, moi);
  }
  daGop = true;

  // 2. Khả năng bị đá cho 2 nước đứng đầu: tính sau, theo từng lượt, chia cho các worker.
  const ruiRo = {};
  for (const x of bangDau.bang.slice(0, 2)) {
    const s = sauNuoc[x.chiSo].tt;
    if (s.thang !== null) continue;
    const khoa = khoaRuiRo(s, doi, may);
    if (boNhoRuiRo.has(khoa)) {
      ruiRo[x.chiSo] = boNhoRuiRo.get(khoa);
      continue;
    }
    const cacPhan = [];
    let phanPhoi = [{ tt: s, p: 1 }];
    for (const luot of cacLuotRuiRo(s, doi)) {
      const soPhan = Math.max(1, Math.min(nhom.soLuong * 3, Math.ceil(phanPhoi.length / 100)));
      const viec = [];
      for (let k = 0; k < soPhan; k++) viec.push({ loai: 'ruiRo', doiMinh: doi, luot, phanSo: 1 / soPhan, phanPhoi: phanPhoi.filter((_, j) => j % soPhan === k), may });
      const ketQua = [];
      await nhom.chay(viec, (_, r) => ketQua.push(r.ruiRo));
      cacPhan.push(...ketQua);
      phanPhoi = gopPhanPhoi(ketQua.map((r) => r.phanPhoi));
    }
    ruiRo[x.chiSo] = ketQuaRuiRo(s, doi, cacPhan);
    if (boNhoRuiRo.size > 300) boNhoRuiRo.delete(boNhoRuiRo.keys().next().value);
    boNhoRuiRo.set(khoa, ruiRo[x.chiSo]);
    const { gt } = hienBang(ruiRo);
    khiCoRuiRo(gt, false);
  }
  const cuoi = hienBang(ruiRo);
  khiCoRuiRo(cuoi.gt, true);
  return cuoi;
}

/**
 * Máy mạnh suy nghĩ kỹ (anh Hiền yêu cầu 02/12/2026): chơi thử mỗi nước K ván tới hết bằng máy nền, chọn nước có
 * cỏ cuối ván trung bình cao nhất. Mọi nước dùng chung dãy xúc xắc (số ngẫu nhiên chung). Chạy trên các worker.
 */
let demSuyNghi = 0;
/**
 * Máy mạnh suy nghĩ trong thời gian cho phép (mặc định 6 giây, anh Hiền chốt 03/12/2026). Chơi thử từng đợt 10 ván cho
 * mọi nước (cùng dãy xúc xắc), giao tiếp cho tới khi hết giờ. Trả về { i, coKyVong, soVan } để vừa đi vừa lưu bài học.
 */
export async function suyNghiNuoc(nhom, tt, g, ds, mayNen, { thoiGianMs = 6000, toiDa = 40000, doSau = null } = {}) {
  const seed = (Date.now() ^ (++demSuyNghi * 2654435761)) >>> 0;
  // Chơi thử ngắn (doSau lần gieo rồi bộ não đoán) nhanh hơn nhiều nên mỗi đợt chơi nhiều lần hơn.
  const ngan = doSau && mayNen && mayNen.nao;
  const DOT = ngan ? 50 : 10;
  const het = Date.now() + thoiGianMs - 250; // chừa chút thời gian cho các việc đang chạy dở
  const viec = [];
  for (let tu = 0; tu < toiDa; tu += DOT) ds.forEach((nuoc, i) => viec.push({ loai: 'suyNghi', i, tt, g, nuoc, may: mayNen, seed, tu, den: tu + DOT, ...(ngan ? { doSau } : {}) }));
  // Lưu kết quả theo từng đợt (tu) để chỉ so trên các đợt mà mọi nước đều đã chơi xong: cùng dãy xúc xắc (KĐ5-04).
  const theoDot = ds.map(() => new Map());
  await nhom.chay(viec, (v, r) => { theoDot[v.i].set(v.tu, r.tong); }, () => Date.now() >= het);
  const dotChung = [...theoDot[0].keys()].filter((tu) => theoDot.every((m) => m.has(tu)));
  const n = dotChung.length * DOT;
  const coKyVong = theoDot.map((m) => (n ? dotChung.reduce((a, tu) => a + m.get(tu), 0) / n : -Infinity));
  let tot = 0;
  coKyVong.forEach((x, i) => { if (x > coKyVong[tot]) tot = i; });
  return { i: tot, coKyVong, soVan: n };
}
