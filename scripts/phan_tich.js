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
import { fileURLToPath } from 'node:url';
import { LUAT, TEN_DOI } from '../src/luat.config.js';
import { nuocHopLe, apDung, taoVanMoi, kiemTraBatBien } from '../src/engine.js';
import { moPhongNuoc, soLieuRong, gopSoLieu, tongHop, chenhGiua, CAC_CU_GIEO } from '../src/phan_tich.js';
import { MAY_V001 } from '../src/may.js';
import { khaNangBiDa } from '../src/rui_ro.js';
import { giaiThich, soDep, moTaNuoc } from '../src/giai_thich.js';
import { maTheCo, docMaTheCo } from '../src/the_co.js';
import { banGhiMoi, maBanGhi, phanKetQua, congDon } from '../src/tri_thuc.js';

const KHOI = 50; // số lần mô phỏng mỗi khối giao cho một luồng
const GOC = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const THU_MUC = path.join(GOC, 'tri_thuc', 'the_co');

if (!isMainThread) {
  parentPort.on('message', (m) => {
    if (m === null) return process.exit(0);
    const ds = nuocHopLe(m.tt, m.g);
    parentPort.postMessage({ id: m.id, sl: moPhongNuoc(m.tt, m.g, ds, { seed: m.seed, tu: m.tu, den: m.den, may: MAY_V001 }) });
  });
} else {
  await chinh();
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
          w.once('message', ({ id, sl }) => {
            dangCho--;
            kq.set(id, kq.has(id) ? gopSoLieu(kq.get(id), sl) : sl);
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
  const kq = phanKetQua(bg, ds, MAY_V001.ten);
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

async function chinh() {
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
      const ruiRo = {};
      for (const x of bang.slice(0, 3)) {
        const s = sauNuoc[x.chiSo].tt;
        if (s.thang === null) ruiRo[x.chiSo] = khaNangBiDa(s, doi);
      }
      const gt = giaiThich({ bang, chenh: (i, k) => chenhGiua(soLieu, i, k), sauNuoc, ruiRo, doi });
      if (xuatJson) {
        console.log(JSON.stringify({ maTheCo: maTheCo(tt), gieo: g, phienBanLuat: LUAT.phienBan, may: MAY_V001.ten, soVan: soLieu.n, ...gt, bangKyThuat: bang.map(boNuoc) }, null, 2));
      } else {
        console.log(`Thế cờ ${maTheCo(tt)}, đội ${TEN_DOI[doi]} gieo ${g[0]}-${g[1]}\n`);
        console.log(gt.tomTat + '\n');
        for (const d of gt.chiTiet) console.log(d);
        console.log(`\n(${soLieu.n} ván mô phỏng mỗi nước, máy ${MAY_V001.ten}, luật ${LUAT.phienBan}, ${((Date.now() - batDau) / 1000).toFixed(1)} giây)`);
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
        console.log(JSON.stringify({ maTheCo: maTheCo(tt), phienBanLuat: LUAT.phienBan, may: MAY_V001.ten, coKyVong: tong, theoCuGieo: dong }, null, 2));
      } else {
        console.log(`Thế cờ ${maTheCo(tt)}, đến lượt đội ${TEN_DOI[doi]}, chưa gieo\n`);
        console.log(`Tính trung bình 36 khả năng gieo, đội ${TEN_DOI[doi]} dự kiến còn khoảng ${soDep(tong, 1)} cỏ cuối ván (đầu ván là 300).\n`);
        console.log('Nước nên đi với từng cú gieo:');
        for (const d of dong) console.log(`  ${d.g[0]}-${d.g[1]}: ${d.tot}${d.soNuoc > 1 ? '' : ' (chỉ có nước này)'}, cỏ cuối ván khoảng ${soDep(d.co, 0)}`);
        console.log(`\n(máy ${MAY_V001.ten}, luật ${LUAT.phienBan}, ${((Date.now() - batDau) / 1000).toFixed(1)} giây)`);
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

