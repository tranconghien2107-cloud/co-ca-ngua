// Rèn bộ não bằng phân tích sâu (giai đoạn 5, anh Hiền đề nghị 08/12): lấy thế cờ thật trong ván máy mạnh nhất tự chơi,
// mỗi nước hợp lệ được chơi thử nhiều ván (cùng dãy xúc xắc cho mọi nước), lấy cỏ kỳ vọng làm đáp án cho thế cờ ngay sau
// nước đó. Đáp án này ít nhiễu hơn nhiều so với cỏ cuối của một ván. Rồi dạy tiếp bộ não của máy ghép, và đấu thử máy
// ghép mới với máy mạnh nhất hiện tại.
//   node scripts/ren_nao_sau.js --the 15000 --van 200 [--may v007] [--seed 20261260] [--ten nao_006] [--luot 6]

import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import os from 'node:os';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { nuocHopLe, apDung, saoChep } from '../src/engine.js';
import { XucXacSeed } from '../src/rng.js';
import { choiTiep } from '../src/phan_tich.js';
import { choiVan } from '../src/van.js';
import { taoChonNuocMay } from '../src/may_mo_rong.js';
import { Nao, maHoa, SO_DAU_VAO } from '../src/nao.js';
import { NhomLuong } from './nhom_luong.js';
import { ketQuaMay, banThu } from '../src/giai_dau.js';
import { LUAT } from '../src/luat.config.js';

const docMay = (t) => {
  const j = JSON.parse(fs.readFileSync(`tri_thuc/may_choi/${t}.json`, 'utf8'));
  return { ten: j.ten, trongSo: j.trongSo, ...(j.moRong ? { moRong: j.moRong } : {}), ...(j.nao ? { nao: j.nao, heSoNao: j.heSoNao } : {}) };
};
const thua = (x) => { const a = [], b = []; for (let t = 0; t < SO_DAU_VAO; t++) if (x[t] !== 0) { a.push(t); b.push(x[t]); } return [a, b]; };

if (!isMainThread) {
  const chon = taoChonNuocMay(workerData.may);
  const x = new Float32Array(SO_DAU_VAO);
  parentPort.on('message', (m) => {
    if (m === null) return process.exit(0);
    const ds = nuocHopLe(m.tt, m.g);
    const doi = m.tt.luot;
    const ra = ds.map((n) => {
      const sau = apDung(m.tt, m.g, n).tt;
      let t = 0;
      for (let j = 0; j < m.soVan; j++) t += choiTiep(saoChep(sau), doi, new XucXacSeed((m.seed + j * 7919) >>> 0), chon).tt.co[doi];
      // Ván đã xong ngay sau nước này thì không cần bộ não đoán (giá trị lấy đúng số cỏ), bỏ khỏi dữ liệu học.
      const [a, b] = sau.thang === null ? thua(maHoa(sau, doi, LUAT, x)) : [null, null];
      return { a, b, v: t / m.soVan };
    });
    parentPort.postMessage({ id: m.id, ra });
  });
} else {
  const arg = (t, md) => { const i = process.argv.indexOf('--' + t); return i > 0 ? process.argv[i + 1] : md; };
  const soThe = +arg('the', 15000), soVan = +arg('van', 200), seed = +arg('seed', 20261260) >>> 0, ten = arg('ten', 'nao_006'), soLuot = +arg('luot', 6);
  const may = docMay(arg('may', 'v007'));
  const bd = Date.now();
  const giay = () => ((Date.now() - bd) / 1000).toFixed(0) + ' giây';
  // 1. Thế cờ: những lần phải chọn (không bị buộc) trong ván máy mạnh nhất tự chơi.
  const chon = taoChonNuocMay(may);
  const the = [];
  for (let k = 0; the.length < soThe; k++) {
    choiVan({ xucXac: new XucXacSeed((seed + k) >>> 0), chonNuoc: (tt, g, ds) => {
      if (ds.length >= 2 && ds[0].uuTien !== 'da' && ds[0].uuTien !== 'raQuan' && (k * 13 + the.length) % 5 === 0 && the.length < soThe) the.push({ tt: saoChep(tt), g: g.slice() });
      return chon(tt, g, ds);
    } });
  }
  console.log(`1. Lấy ${the.length} thế cờ (${giay()}).`);
  // 2. Phân tích sâu từng thế cờ (lưu lại để lần sau dạy tiếp không phải chạy lại).
  const fileDuLieu = `checkpoints/phan_tich_sau_${may.ten}_${seed}_${the.length}_${soVan}.json`;
  let kq = fs.existsSync(fileDuLieu) ? JSON.parse(fs.readFileSync(fileDuLieu, 'utf8')) : null;
  if (kq) console.log(`   Dùng dữ liệu đã phân tích: ${fileDuLieu}`);
  else {
  kq = new Array(the.length);
  const workers = Array.from({ length: Math.max(1, os.cpus().length - 1) }, () => new Worker(fileURLToPath(import.meta.url), { workerData: { may } }));
  await new Promise((resolve) => {
    let tiep = 0, xong = 0;
    for (const w of workers) {
      const giao = () => {
        if (tiep >= the.length) return;
        const i = tiep++;
        w.once('message', (r) => {
          kq[r.id] = r.ra;
          if (++xong % 2000 === 0) console.log(`   ${xong}/${the.length} thế cờ (${giay()})`);
          if (xong === the.length) resolve(); else giao();
        });
        w.postMessage({ id: i, tt: the[i].tt, g: the[i].g, seed: (seed ^ 0x5bd1e995) + i * 100003, soVan });
      };
      giao();
    }
  });
  workers.forEach((w) => w.postMessage(null));
  fs.mkdirSync('checkpoints', { recursive: true });
  fs.writeFileSync(fileDuLieu, JSON.stringify(kq));
  }
  console.log(`2. Phân tích xong, mỗi nước ${soVan} ván (${giay()}).`);
  fs.mkdirSync('tri_thuc/thi_nghiem', { recursive: true });
  // 3. Dạy tiếp bộ não của máy (giữ 10% thế cờ để kiểm tra: đoán đúng nước tốt nhất không, thiệt bao nhiêu cỏ).
  const nao = Nao.tuJson(may.nao);
  const soKiem = Math.floor(kq.length * 0.1);
  const kiem = kq.slice(0, soKiem), hoc = kq.slice(soKiem);
  // Học theo CHÊNH LỆCH giữa các nước của cùng một thế cờ (máy chỉ cần xếp đúng thứ tự các nước), không theo giá trị
  // tuyệt đối: lần thử học giá trị tuyệt đối (08/12) làm máy yếu đi 1,2 cỏ mỗi ván.
  const mau = hoc.filter((ra) => ra.filter((r) => r.a).length >= 2);
  const danhGia = () => {
    let thiet = 0, dung = 0;
    for (const ra of kiem) {
      // Như máy ghép chọn: phần trọng số giống nhau giữa các bản bộ não nên chỉ so phần bộ não ở đây (gần đúng).
      const d = ra.map((r) => (r.a ? nao.doanThua(r.a, r.b, r.a.length) * 40 : r.v - 300));
      const i = d.indexOf(Math.max(...d));
      const tot = Math.max(...ra.map((r) => r.v));
      thiet += tot - ra[i].v;
      if (ra[i].v === tot) dung++;
    }
    return `bộ não một mình chọn đúng nước tốt nhất ${(100 * dung / kiem.length).toFixed(0)}%, thiệt ${(thiet / kiem.length).toFixed(3)} cỏ mỗi lần`;
  };
  console.log(`3. ${mau.length} thế cờ để học (chênh lệch giữa các nước). Trước khi học: ${danhGia()}`);
  const r = new XucXacSeed(seed + 1);
  for (let l = 0; l < soLuot; l++) {
    for (let i = mau.length - 1; i > 0; i--) { const j = r.nguyen(i + 1); [mau[i], mau[j]] = [mau[j], mau[i]]; }
    const tocDo = 0.004 / (1 + l * 0.5);
    for (const ra of mau) {
      const co = ra.filter((r) => r.a);
      const p = co.map((r) => nao.doanThua(r.a, r.b, r.a.length));
      const tbP = p.reduce((x, y) => x + y, 0) / p.length, tbV = co.reduce((x, r) => x + r.v, 0) / co.length;
      co.forEach((r, i) => {
        const e = (p[i] - tbP) - (r.v - tbV) / 40; // sai lệch phần chênh, đơn vị của bộ não
        nao.hocThua(r.a, r.b, r.a.length, nao.doanThua(r.a, r.b, r.a.length) - e, tocDo);
      });
    }
    console.log(`   Lượt ${l + 1}: ${danhGia()} (${giay()})`);
  }
  // 4. Đấu thử máy ghép mới (cùng trọng số, bộ não mới) với 3 máy mạnh nhất hiện tại.
  const moi = { ...may, ten, nao: nao.sangJson() };
  const nhom = new NhomLuong();
  const xn = ketQuaMay(await nhom.dau(banThu(moi, may), { seed: (seed + 990000001) >>> 0, soVan: 60000 }), 0);
  nhom.dong();
  console.log(`4. 1 máy mới với 3 ${may.ten}, 60.000 ván: ${xn.chenh >= 0 ? '+' : ''}${xn.chenh.toFixed(2)} ± ${xn.saiSo.toFixed(2)} cỏ mỗi ván (${giay()}).`);
  fs.writeFileSync(`tri_thuc/may_choi/${ten}.json`, JSON.stringify({ ten, ngay: new Date().toISOString(), phienBanLuat: LUAT.phienBan, moTa: `Bộ não của ${may.ten} dạy tiếp bằng phân tích sâu ${the.length} thế cờ (mỗi nước ${soVan} ván chơi thử).`, nao: moi.nao, heSoNao: may.heSoNao, nguon: { tu: may.ten, seed, soThe: the.length, soVan }, thuVoi: { doiThu: `${may.ten} (3 máy)`, soVan: 60000, seed: (seed + 990000001) >>> 0, chenh: +xn.chenh.toFixed(3), saiSo: +xn.saiSo.toFixed(3) } }) + '\n');
}
