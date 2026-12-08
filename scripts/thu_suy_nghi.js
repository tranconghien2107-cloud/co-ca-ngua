// So hai cách Máy mạnh dùng cùng một số ván chơi thử (mặc định 3.300 ván, khoảng 6 giây trên điện thoại với v007):
//   "đều":   chia đều ván cho mọi nước (cách đang dùng trong game);
//   "loại dần": chơi thử theo đợt 10 ván, bỏ sớm nước kém rõ ràng so với nước đang dẫn đầu, dồn ván cho các nước còn lại.
// Thước đo: số cỏ thiệt so với nước tốt nhất "thật", ước lượng bằng nhiều ván chơi thử khác (không dùng chung với ván
// mà hai cách được thấy). Mọi nước dùng chung dãy xúc xắc từng ván (như trong game).
//   node scripts/thu_suy_nghi.js [--the 120] [--ngan-sach 3300] [--that 8000] [--may v007] [--seed 20261208]

import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import os from 'node:os';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { nuocHopLe, apDung, saoChep } from '../src/engine.js';
import { XucXacSeed } from '../src/rng.js';
import { choiTiep } from '../src/phan_tich.js';
import { choiVan } from '../src/van.js';
import { taoChonNuocMay } from '../src/may_mo_rong.js';

const DOT = 10;
const docMay = (t) => {
  const j = JSON.parse(fs.readFileSync(`tri_thuc/may_choi/${t}.json`, 'utf8'));
  return { ten: j.ten, trongSo: j.trongSo, ...(j.moRong ? { moRong: j.moRong } : {}), ...(j.nao ? { nao: j.nao, heSoNao: j.heSoNao } : {}) };
};

if (!isMainThread) {
  const chon = taoChonNuocMay(workerData.may);
  parentPort.on('message', (m) => {
    if (m === null) return process.exit(0);
    // Tổng cỏ từng đợt 10 ván cho từng nước.
    const ds = nuocHopLe(m.tt, m.g);
    const dot = ds.map((n) => {
      const sau = apDung(m.tt, m.g, n).tt;
      const ra = new Float64Array(m.soDot);
      for (let d = 0; d < m.soDot; d++) {
        let t = 0;
        for (let j = d * DOT; j < (d + 1) * DOT; j++) t += choiTiep(saoChep(sau), m.tt.luot, new XucXacSeed((m.seed + j * 7919) >>> 0), chon).tt.co[m.tt.luot];
        ra[d] = t;
      }
      return Array.from(ra);
    });
    parentPort.postMessage({ id: m.id, dot });
  });
} else {
  const arg = (t, md) => { const i = process.argv.indexOf('--' + t); return i > 0 ? process.argv[i + 1] : md; };
  const soThe = +arg('the', 120), nganSach = +arg('ngan-sach', 3300), that = +arg('that', 8000), seed = +arg('seed', 20261208) >>> 0;
  const may = docMay(arg('may', 'v007'));
  const chon = taoChonNuocMay(may);
  // 1. Lấy thế cờ: các lần phải chọn (không bị buộc, từ 3 nước) trong ván máy tự chơi.
  const the = [];
  for (let k = 0; the.length < soThe; k++) {
    choiVan({ xucXac: new XucXacSeed(seed + k), chonNuoc: (tt, g, ds) => {
      if (ds.length >= 3 && ds[0].uuTien !== 'da' && ds[0].uuTien !== 'raQuan' && (k * 7 + the.length) % 9 === 0 && the.length < soThe) the.push({ tt: saoChep(tt), g: g.slice(), m: ds.length });
      return chon(tt, g, ds);
    } });
  }
  // Mỗi nước cần đủ ván cho cả ngân sách (một nước có thể nhận gần hết) và phần "thật" riêng.
  const soDotThay = Math.ceil(nganSach / DOT);
  const soDotThat = Math.ceil(that / DOT);
  const bd = Date.now();
  const kq = new Array(the.length);
  const workers = Array.from({ length: Math.max(1, os.cpus().length - 1) }, () => new Worker(fileURLToPath(import.meta.url), { workerData: { may } }));
  await new Promise((resolve) => {
    let tiep = 0, xong = 0;
    for (const w of workers) {
      const giao = () => {
        if (tiep >= the.length) return;
        const i = tiep++;
        w.once('message', (r) => { kq[r.id] = r.dot; if (++xong === the.length) resolve(); else giao(); });
        w.postMessage({ id: i, tt: the[i].tt, g: the[i].g, seed: (seed ^ 0x5bd1e995) + i * 100003, soDot: soDotThay + soDotThat });
      };
      giao();
    }
  });
  workers.forEach((w) => w.postMessage(null));
  console.log(`${the.length} thế cờ, trung bình ${(the.reduce((a, t) => a + t.m, 0) / the.length).toFixed(1)} nước, chơi thử xong sau ${((Date.now() - bd) / 1000).toFixed(0)} giây.`);

  const tb = (a, tu, den) => { let s = 0; for (let d = tu; d < den; d++) s += a[d]; return s / ((den - tu) * DOT); };
  const deu = (dot) => {
    const n = Math.max(1, Math.floor(nganSach / DOT / dot.length));
    const v = dot.map((a) => tb(a, 0, n));
    return v.indexOf(Math.max(...v));
  };
  const loaiDan = (dot, z, toiThieu) => {
    const m = dot.length;
    const conLai = new Set(dot.map((_, i) => i));
    let n = 0, daDung = 0;
    while (daDung + conLai.size * DOT <= nganSach && n < soDotThay) {
      n++;
      daDung += conLai.size * DOT;
      if (n < toiThieu || conLai.size === 1) continue;
      const ds = [...conLai];
      const v = ds.map((i) => tb(dot[i], 0, n));
      const dan = ds[v.indexOf(Math.max(...v))];
      for (const i of ds) {
        if (i === dan) continue;
        // Độ lệch chuẩn của hiệu từng đợt (cùng xúc xắc) giữa nước i và nước dẫn đầu.
        let s = 0, s2 = 0;
        for (let d = 0; d < n; d++) { const h = (dot[dan][d] - dot[i][d]) / DOT; s += h; s2 += h * h; }
        const tbH = s / n, ss = Math.sqrt(Math.max(1e-9, (s2 / n - tbH * tbH) / Math.max(1, n - 1)));
        if (tbH > z * ss) conLai.delete(i);
      }
    }
    const ds = [...conLai];
    const v = ds.map((i) => tb(dot[i], 0, n));
    return ds[v.indexOf(Math.max(...v))];
  };
  const thiet = (f) => {
    let t = 0, sai = 0;
    kq.forEach((dot) => {
      const vThat = dot.map((a) => tb(a, soDotThay, soDotThay + soDotThat));
      const i = f(dot);
      const h = Math.max(...vThat) - vThat[i];
      t += h;
      if (h > 0) sai++;
    });
    return `thiệt ${(t / kq.length).toFixed(3)} cỏ mỗi lần chọn, chọn khác nước tốt nhất ${(100 * sai / kq.length).toFixed(0)}%`;
  };
  console.log(`Ngân sách ${nganSach} ván mỗi lần nghĩ; "thật" = ${that} ván khác mỗi nước.`);
  console.log(`  Chia đều: ${thiet(deu)}`);
  for (const z of [1.5, 2, 2.5, 3]) for (const t of [5, 10]) console.log(`  Loại dần z=${z}, sau ít nhất ${t * DOT} ván: ${thiet((d) => loaiDan(d, z, t))}`);
}
