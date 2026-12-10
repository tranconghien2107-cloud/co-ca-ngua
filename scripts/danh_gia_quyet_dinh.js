// Đánh giá các lần phải chọn nước (không bị buộc, có từ 2 nước) trong ván người chơi: với mỗi lần, chơi thử mọi nước
// N ván (máy nền chơi tiếp) để tìm nước tốt nhất, rồi so nước người đã đi và nước các máy sẽ đi.
//   node scripts/danh_gia_quyet_dinh.js [--file tri_thuc/van_nguoi_choi/xuat_2026-12-02.json] [--van 2000] [--nen v004]
// Theo quy ước của anh Hiền: nước bị buộc hoặc chỉ có một nước thì bỏ qua.

import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { nuocHopLe, apDung, laDoi, la16, laNac, TAM, oTuyetDoi, CHUONG } from '../src/engine.js';
import { moPhongNuoc, tongHop } from '../src/phan_tich.js';
import { taoChonNuoc } from '../src/may.js';
import { taoChonNuocMoRong, taoChonNuocMay } from '../src/may_mo_rong.js';
import { phatLaiBanGhi } from '../web/dieu_khien.js';
import { moTaNuoc } from '../src/giai_thich.js';
import { LUAT } from '../src/luat.config.js';

const GOC = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const docMay = (t) => {
  const j = JSON.parse(fs.readFileSync(path.join(GOC, 'tri_thuc', 'may_choi', t + '.json'), 'utf8'));
  return { ten: j.ten, trongSo: j.trongSo, ...(j.moRong ? { moRong: j.moRong } : {}), ...(j.nao ? { nao: j.nao, heSoNao: j.heSoNao } : {}) };
};

if (!isMainThread) {
  const may = workerData.may;
  parentPort.on('message', (m) => {
    if (m === null) return process.exit(0);
    const ds = nuocHopLe(m.tt, m.g);
    parentPort.postMessage({ id: m.id, sl: moPhongNuoc(m.tt, m.g, ds, { seed: m.seed, tu: 0, den: m.soVan, may }) });
  });
} else {
  const arg = (t, md) => { const i = process.argv.indexOf('--' + t); return i > 0 ? process.argv[i + 1] : md; };
  const file = arg('file', 'tri_thuc/van_nguoi_choi/xuat_2026-12-02.json');
  const soVan = +arg('van', 2000);
  const nen = docMay(arg('nen', 'v004'));
  const j = JSON.parse(fs.readFileSync(path.join(GOC, file), 'utf8'));
  const may = (arg('may', 'v004,v005,v006')).split(',').map((t) => { const m = docMay(t); return { ten: t, chon: taoChonNuocMay(m) }; });

  // Phân loại tình huống theo các điểm anh Hiền nêu (02/12/2026).
  const loai = (tt, g, ds) => {
    const doi = tt.luot, r = [];
    if (laDoi(g) || la16(g)) r.push('doi_16');
    if (ds.some((n) => n.loai === 'nhich')) r.push('nhich');
    // "Vào chuồng đối phương": nước làm ngựa mình đứng trong 2 ô ngay trước ô ra quân của địch còn quân trong chuồng.
    const vaoCua = (n) => {
      if (n.loai !== 'di' || laNac(n.den)) return false;
      const x = oTuyetDoi(doi, n.den);
      for (let e = 0; e < 4; e++) if (e !== doi && tt.ngua[e].includes(CHUONG)) { const kc = (x - oTuyetDoi(e, 0) + 56) % 56; if (kc <= 2) return true; }
      return false;
    };
    if (ds.some(vaoCua)) r.push('vao_chuong_dich');
    // Có ngựa (bất kỳ màu) đứng ở ô ra quân của đội khác màu còn quân trong chuồng (anh Hiền bổ sung 02/12).
    if (tt.ngua.some((a, d) => a.some((p) => p >= 0 && p <= TAM && [0, 1, 2, 3].some((e) => e !== d && tt.ngua[e].includes(CHUONG) && oTuyetDoi(d, p) === oTuyetDoi(e, 0))))) r.push('ngua_o_cua_dich');
    if (!r.length) r.push('khac');
    return r;
  };

  const viec = [];
  let boQua = 0;
  for (const v of j.van.filter((x) => x.ketQua && !x.tap)) {
    const { cacBuoc } = phatLaiBanGhi(v);
    cacBuoc.forEach((b, k) => {
      if (v.vaiTro[b.tt.luot] !== 'nguoi' || b.ds.length < 2) return;
      if (b.ds[0].uuTien === 'da' || b.ds[0].uuTien === 'raQuan') return; // bị buộc
      // Ván chơi theo luật cũ: phát lại bằng luật lúc chơi; chỉ đánh giá lần chọn mà danh sách nước giống luật hiện tại (KĐ5-01).
      if (v.phienBanLuat && v.phienBanLuat !== LUAT.phienBan) {
        const moi = nuocHopLe(b.tt, b.g);
        if (moi.length !== b.ds.length || moi.some((n, t) => moTaNuoc(n) !== moTaNuoc(b.ds[t]))) { boQua++; return; }
      }
      viec.push({ id: viec.length, tt: b.tt, g: b.g, nguoi: b.i, loai: loai(b.tt, b.g, b.ds), seed: 424242 + viec.length * 100003, soVan, van: v.id, buoc: k });
    });
  }
  if (boQua) console.log(`Bỏ ${boQua} lần chọn của ván luật cũ mà luật hiện tại không còn cùng danh sách nước.`);
  console.log(`${viec.length} lần phải chọn, mỗi nước chơi thử ${soVan} ván bằng máy ${nen.ten}`);
  const kq = new Array(viec.length);
  const workers = Array.from({ length: Math.max(1, os.cpus().length - 1) }, () => new Worker(fileURLToPath(import.meta.url), { workerData: { may: nen } }));
  const bd = Date.now();
  await new Promise((resolve) => {
    let tiep = 0, xong = 0;
    for (const w of workers) {
      const giao = () => {
        if (tiep >= viec.length) return;
        const v = viec[tiep++];
        w.once('message', (m) => { kq[m.id] = m.sl; if (++xong === viec.length) resolve(); else giao(); });
        w.postMessage({ id: v.id, tt: v.tt, g: v.g, seed: v.seed, soVan: v.soVan });
      };
      giao();
    }
  });
  workers.forEach((w) => w.postMessage(null));

  // Thiệt (cỏ) của một lựa chọn = cỏ kỳ vọng nước tốt nhất − cỏ kỳ vọng nước đã chọn (dưới 0,5 cỏ coi như 0).
  const tk = {};
  const them = (l, ai, thiet) => {
    const o = ((tk[l] = tk[l] || {})[ai] = tk[l][ai] || { n: 0, tong: 0, sai: 0 });
    o.n++; o.tong += thiet; if (thiet >= 0.5) o.sai++;
  };
  const chiTiet = [];
  viec.forEach((v, i) => {
    const ds = nuocHopLe(v.tt, v.g);
    const tb = kq[i].tong.map((t) => t / kq[i].n);
    const tot = Math.max(...tb);
    const thiet = (k) => tot - tb[k];
    const lc = { nguoi: v.nguoi };
    for (const m of may) lc[m.ten] = m.chon(v.tt, v.g, ds);
    for (const l of [...v.loai, 'tat_ca']) for (const [ai, k] of Object.entries(lc)) them(l, ai, thiet(k));
    chiTiet.push({ van: v.van, buoc: v.buoc, gieo: v.g, loai: v.loai, soNuoc: ds.length, thiet: Object.fromEntries(Object.entries(lc).map(([ai, k]) => [ai, +thiet(k).toFixed(2)])) });
  });
  console.log(`Xong sau ${((Date.now() - bd) / 1000).toFixed(0)} giây.`);
  for (const [l, o] of Object.entries(tk)) {
    console.log(`${l} (${o.nguoi.n} lần): ` + Object.entries(o).map(([ai, x]) => `${ai} thiệt tb ${(x.tong / x.n).toFixed(2)} cỏ/lần, chọn kém ${(100 * x.sai / x.n).toFixed(0)}%`).join(' | '));
  }
  const ra = arg('ra', null) ?? path.join(GOC, 'tri_thuc', 'van_nguoi_choi', 'danh_gia_' + path.basename(file));
  fs.writeFileSync(ra, JSON.stringify({ ngay: new Date().toISOString(), nen: nen.ten, soVanMoiNuoc: soVan, tongHop: tk, chiTiet }, null, 1) + '\n');
  console.log('Đã lưu', ra);
}
