// Phân tích nước đi cho một thế cờ, chạy nhiều luồng, lưu và cộng dồn tri thức vào tri_thuc/the_co/.
//
//   node scripts/phan_tich.js --the <mã thế cờ | file .json> [--gieo 3-3] [--van 2000] [--luong 0] [--khong-luu] [--json]
//
// --the   mã ngắn (xem src/the_co.js) hoặc file JSON dạng { luot, thau, co, ngua: [[...],[...],[...],[...]] }
//         (ngua cũng có thể là object {"0": [...]} và thiếu ngựa thì coi như còn ở chuồng xuất phát).
// --gieo  cú gieo, ví dụ 3-3. Không có thì đánh giá thế cờ khi chưa gieo: trung bình 36 khả năng gieo,
//         mỗi khả năng lấy nước tốt nhất (khi đó --van là số ván mỗi nước của mỗi cú gieo).
// --van   số lần mô phỏng thêm cho mỗi nước (cộng dồn với số liệu đã lưu).
//
// Ngựa được đánh số lại theo thứ tự đi xa nhất trước (ngựa 1 là con đầu đàn), để cùng thế cờ luôn cùng mã.

import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { LUAT, TEN_DOI } from '../src/luat.config.js';
import { nuocHopLe, apDung, taoVanMoi, kiemTraBatBien } from '../src/engine.js';
import { moPhongNuoc, soLieuRong, gopSoLieu, tongHop, chenhGiua, CAC_CU_GIEO } from '../src/phan_tich.js';
import { MAY_V001 } from '../src/may.js';

// Máy dùng để chơi tiếp khi phân tích: máy mạnh nhất (anh Hiền chốt 03/12/2026: phân tích bằng máy cùng trình độ cho khách quan).
const MAY_PT = (() => {
  const goc = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
  const pb = JSON.parse(fs.readFileSync(path.join(goc, 'tri_thuc', 'phien_ban.json'), 'utf8'));
  const j = JSON.parse(fs.readFileSync(path.join(goc, 'tri_thuc', 'may_choi', pb.mayManhNhat + '.json'), 'utf8'));
  return { ten: j.ten, trongSo: j.trongSo, ...(j.moRong ? { moRong: j.moRong } : {}), ...(j.nao ? { nao: j.nao, heSoNao: j.heSoNao } : {}) };
})();
import { cacLuotRuiRo, ruiRoMotLuot, gopPhanPhoi, ketQuaRuiRo } from '../src/rui_ro.js';
import { giaiThich, soDep, moTaNuoc } from '../src/giai_thich.js';
import { maTheCo, docMaTheCo } from '../src/the_co.js';
import { banGhiMoi, maBanGhi, phanKetQua, congDon } from '../src/tri_thuc.js';

const KHOI = 50; // số lần mô phỏng mỗi khối giao cho một luồng
const GOC = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const THU_MUC = path.join(GOC, 'tri_thuc', 'the_co');

if (!isMainThread) {
  parentPort.on('message', (m) => {
    if (m === null) return process.exit(0);
    if (m.loai === 'ruiRo') {
      parentPort.postMessage({ id: m.id, ruiRo: ruiRoMotLuot(m.phanPhoi, m.doiMinh, m.luot, { may: MAY_PT }, m.phanSo) });
      return;
    }
    const ds = nuocHopLe(m.tt, m.g);
    parentPort.postMessage({ id: m.id, sl: moPhongNuoc(m.tt, m.g, ds, { seed: m.seed, tu: m.tu, den: m.den, may: MAY_PT }) });
  });
}

/** Vân tay sha256 của mã ảnh hưởng tới kết quả phân tích (KĐ2-03). Bỏ khác biệt xuống dòng CRLF/LF. */
const FILE_VAN_TAY = ['src/engine.js', 'src/luat.config.js', 'src/may.js', 'src/phan_tich.js', 'src/rng.js', 'src/may_mo_rong.js'];
function vanTayMa() {
  const h = crypto.createHash('sha256');
  for (const f of FILE_VAN_TAY) {
    h.update(f + '\0');
    h.update(fs.readFileSync(path.join(GOC, f), 'utf8').replace(/\r\n/g, '\n'));
  }
  return h.digest('hex').slice(0, 16);
}

/** Trọng số máy trong tri_thuc/may_choi/<tên>.json phải khớp với mã, nếu không thì dừng. */
function kiemTraMay() {
  const f = path.join(GOC, 'tri_thuc', 'may_choi', MAY_V001.ten + '.json');
  const j = JSON.parse(fs.readFileSync(f, 'utf8'));
  if (JSON.stringify(j.trongSo) !== JSON.stringify(MAY_V001.trongSo)) {
    throw new Error(`Trọng số máy ${MAY_V001.ten} trong ${f} khác với src/may.js. Đổi trọng số thì phải đặt tên máy mới.`);
  }
}

function docTheCo(s) {
  if (fs.existsSync(s)) {
    const j = JSON.parse(fs.readFileSync(s, 'utf8'));
    const tt = taoVanMoi(j.luot ?? 0);
    const ngua = Array.isArray(j.ngua) ? Object.fromEntries(j.ngua.map((a, d) => [d, a])) : j.ngua || {};
    for (const [d, ds] of Object.entries(ngua)) ds.forEach((p, h) => (tt.ngua[+d][h] = p));
    tt.thau = j.thau ?? null;
    if (j.co) tt.co = j.co.slice();
    return tt;
  }
  return docMaTheCo(s);
}

/** Bộ chạy nhiều luồng: nhận danh sách việc { tt, g, seed, tu, den }, trả số liệu gộp theo id. */
function taoBoChay(soLuong) {
  const file = fileURLToPath(import.meta.url);
  const workers = Array.from({ length: soLuong }, () => new Worker(file));
  let loi = (e) => { throw e; };
  for (const w of workers) w.on('error', (e) => loi(e));
  return {
    async chay(viec) {
      const kq = new Map();
      const hang = viec.slice();
      await new Promise((resolve, reject) => {
        let dangCho = 0;
        const giao = (w) => {
          const v = hang.shift();
          if (!v) {
            if (dangCho === 0) resolve();
            return;
          }
          dangCho++;
          w.once('message', ({ id, sl, ruiRo }) => {
            dangCho--;
            if (ruiRo) kq.set(id, [...(kq.get(id) || []), ruiRo]);
            else kq.set(id, kq.has(id) ? gopSoLieu(kq.get(id), sl) : sl);
            giao(w);
          });
          w.postMessage(v);
        };
        loi = reject;
        for (const w of workers) giao(w);
        if (!hang.length && dangCho === 0) resolve();
      });
      return kq;
    },
    dong() {
      for (const w of workers) w.postMessage(null);
    },
  };
}

/**
 * Khả năng bị đá (chính xác) sau các nước cho trước. Phần đầu chạy ở luồng chính; lượt của đội địch đi cuối
 * (tốn nhất) chia nhỏ phân bố thế cờ cho các luồng.
 */
async function tinhRuiRo(boChay, chiSo, sauNuoc, doi, soLuong) {
  // Mỗi nước một dãy lượt (gieo tiếp của mình nếu có, rồi 3 đội địch). Các nước chạy song song; trong mỗi lượt,
  // phân bố thế cờ được chia nhỏ cho các luồng rồi gộp lại trước lượt kế tiếp.
  const tienDo = {};
  for (const i of chiSo) {
    const s = sauNuoc[i].tt;
    if (s.thang !== null) continue;
    tienDo[i] = { luot: cacLuotRuiRo(s, doi), buoc: 0, phanPhoi: [{ tt: s, p: 1 }], cacPhan: [] };
  }
  for (;;) {
    const viec = [];
    for (const [i, t] of Object.entries(tienDo)) {
      if (t.buoc >= t.luot.length) continue;
      const pp = t.phanPhoi;
      const soPhan = Math.max(1, Math.min(soLuong * 3, Math.ceil(pp.length / 100)));
      for (let k = 0; k < soPhan; k++) {
        viec.push({ loai: 'ruiRo', id: +i, doiMinh: doi, luot: t.luot[t.buoc], phanSo: 1 / soPhan, phanPhoi: pp.filter((_, j) => j % soPhan === k) });
      }
    }
    if (!viec.length) break;
    const kq = await boChay.chay(viec);
    for (const [i, t] of Object.entries(tienDo)) {
      if (t.buoc >= t.luot.length) continue;
      const phan = kq.get(+i) || [];
      t.cacPhan.push(...phan.map((x) => ({ biDa: x.biDa, saiSoToiDa: x.saiSoToiDa })));
      t.phanPhoi = gopPhanPhoi(phan.map((x) => x.phanPhoi));
      t.buoc++;
    }
  }
  const ra = {};
  for (const [i, t] of Object.entries(tienDo)) ra[i] = ketQuaRuiRo(sauNuoc[i].tt, doi, t.cacPhan);
  return ra;
}

function chiaKhoi(id, tt, g, seed, tu, den) {
  const ra = [];
  for (let a = tu; a < den; a += KHOI) ra.push({ id, tt, g, seed, tu: a, den: Math.min(den, a + KHOI) });
  return ra;
}

function docBanGhi(tt, g) {
  const f = path.join(THU_MUC, maBanGhi(tt, g) + '.json');
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : banGhiMoi(tt, g);
}
function luuBanGhi(bg) {
  fs.mkdirSync(THU_MUC, { recursive: true });
  const f = path.join(THU_MUC, bg.ma + '.json');
  fs.writeFileSync(f + '.tmp', JSON.stringify(bg, null, 1) + '\n');
  fs.renameSync(f + '.tmp', f);
}

/** Phân tích một cú gieo: chạy thêm soVan lần mỗi nước, cộng dồn, trả bảng xếp hạng. */
async function phanTichGieo(boChay, tt, g, soVan, luu) {
  const ds = nuocHopLe(tt, g);
  const bg = docBanGhi(tt, g);
  const kq = phanKetQua(bg, ds, MAY_PT.ten, { vanTay: VAN_TAY });
  let slMoi = soLieuRong(ds.length);
  if (ds.length > 1 && soVan > 0) {
    const tu = kq.soLieu.n;
    const r = await boChay.chay(chiaKhoi(0, tt, g, kq.seed, tu, tu + soVan));
    slMoi = r.get(0);
  } else if (ds.length === 1) {
    // Chỉ một nước: vẫn cần cỏ kỳ vọng (để đánh giá thế cờ) nhưng ít ván hơn.
    const tu = kq.soLieu.n;
    const r = await boChay.chay(chiaKhoi(0, tt, g, kq.seed, tu, tu + Math.ceil(soVan / 4)));
    slMoi = r.get(0);
  }
  const bang = congDon(bg, kq, slMoi, ds);
  if (luu) luuBanGhi(bg);
  return { ds, bang, soLieu: kq.soLieu, banGhi: bg };
}

let VAN_TAY = null;

async function chinh() {
  kiemTraMay();
  VAN_TAY = vanTayMa();
  const arg = (ten, md) => {
    const i = process.argv.indexOf('--' + ten);
    return i > 0 ? process.argv[i + 1] : md;
  };
  const nguon = arg('the');
  if (!nguon) {
    console.error('Thiếu --the <mã thế cờ | file .json>');
    process.exit(2);
  }
  // Chuẩn hoá: đánh số lại ngựa theo mã để cùng thế cờ luôn cùng bản ghi.
  const tt = docMaTheCo(maTheCo(docTheCo(nguon)));
  kiemTraBatBien(tt); // thế cờ nhập vào phải hợp lệ (không hai ngựa cùng ô, tổng cỏ đúng...)
  const gieo = arg('gieo');
  const soVan = +arg('van', 2000);
  const soLuong = +arg('luong', 0) || Math.max(1, os.cpus().length - 1);
  const luu = !process.argv.includes('--khong-luu');
  const xuatJson = process.argv.includes('--json');
  const doi = tt.luot;
  const boChay = taoBoChay(soLuong);
  const batDau = Date.now();

  try {
    if (gieo) {
      const g = gieo.split('-').map(Number);
      if (g.length !== 2 || g.some((x) => !(x >= 1 && x <= 6))) throw new Error('Cú gieo không đúng dạng, ví dụ 3-3');
      const { ds, bang, soLieu } = await phanTichGieo(boChay, tt, g, soVan, luu);
      const sauNuoc = ds.map((n) => apDung(tt, g, n));
      // Khả năng bị đá chỉ tính cho 3 nước đứng đầu (đủ để giải thích, tính chính xác nên tốn thời gian).
      const ruiRo = await tinhRuiRo(boChay, bang.slice(0, 3).map((x) => x.chiSo), sauNuoc, doi, soLuong);
      const gt = giaiThich({ bang, chenh: (i, k) => chenhGiua(soLieu, i, k), sauNuoc, ruiRo, doi });
      if (xuatJson) {
        console.log(JSON.stringify({ maTheCo: maTheCo(tt), gieo: g, phienBanLuat: LUAT.phienBan, may: MAY_PT.ten, soVan: soLieu.n, ...gt, bangKyThuat: bang.map(boNuoc) }, null, 2));
      } else {
        console.log(`Thế cờ ${maTheCo(tt)}, đội ${TEN_DOI[doi]} gieo ${g[0]}-${g[1]}\n`);
        console.log(gt.tomTat + '\n');
        for (const d of gt.chiTiet) console.log(d);
        console.log(`\n(${soLieu.n} ván mô phỏng mỗi nước, máy ${MAY_PT.ten}, luật ${LUAT.phienBan}, ${((Date.now() - batDau) / 1000).toFixed(1)} giây)`);
      }
    } else {
      // Chưa gieo: trung bình qua 36 khả năng gieo, mỗi khả năng lấy nước có cỏ kỳ vọng cao nhất.
      let tong = 0;
      const dong = [];
      for (const { g, trongSo } of CAC_CU_GIEO) {
        const { bang, soLieu } = await phanTichGieo(boChay, tt, g, soVan, luu);
        tong += (bang[0].coKyVong * trongSo) / 36;
        dong.push({ g, trongSo, tot: moTaNuoc(bang[0].nuoc), co: bang[0].coKyVong, soNuoc: bang.length, soVan: soLieu.n });
      }
      if (xuatJson) {
        console.log(JSON.stringify({ maTheCo: maTheCo(tt), phienBanLuat: LUAT.phienBan, may: MAY_PT.ten, coKyVong: tong, theoCuGieo: dong }, null, 2));
      } else {
        console.log(`Thế cờ ${maTheCo(tt)}, đến lượt đội ${TEN_DOI[doi]}, chưa gieo\n`);
        console.log(`Tính trung bình 36 khả năng gieo, đội ${TEN_DOI[doi]} dự kiến còn khoảng ${soDep(tong, 1)} cỏ cuối ván (đầu ván là 300).\n`);
        console.log('Nước nên đi với từng cú gieo:');
        for (const d of dong) console.log(`  ${d.g[0]}-${d.g[1]}: ${d.tot}${d.soNuoc > 1 ? '' : ' (chỉ có nước này)'}, cỏ cuối ván khoảng ${soDep(d.co, 0)}`);
        console.log(`\n(máy ${MAY_PT.ten}, luật ${LUAT.phienBan}, ${((Date.now() - batDau) / 1000).toFixed(1)} giây)`);
      }
    }
  } finally {
    boChay.dong();
  }
}

function boNuoc(x) {
  const { nuoc, ...con } = x;
  return { moTa: moTaNuoc(nuoc), ...con };
}


// Chạy sau khi mọi khai báo ở trên đã có giá trị.
if (isMainThread) await chinh();
