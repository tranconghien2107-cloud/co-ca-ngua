// Chưng cất bộ não từ cách đánh giá của Máy mạnh: sinh thế cờ từ ván máy nền tự chơi, đích của mỗi thế cờ là trung bình
// K lần chơi thử ngắn (D lần gieo rồi bộ não máy nền đoán), rồi rèn bộ não (có thể có đầu vào thêm, src/nao.js) đoán
// đích đó. Bắt đầu từ bộ não máy nền (thêm trọng số 0 cho đầu vào thêm) hoặc từ bộ não mới.
//   node scripts/chung_cat_nao.js --nen v010 --mau 2000000 --k 32 --do-sau 16 --luot 4 --toc-do 0.002 --them --ten nao_019
//   node scripts/chung_cat_nao.js --nen v010 --moi 256 --them --ten nao_020       # bộ não mới 256 nơ-ron
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { nuocHopLe, apDung, saoChep, taoVanMoi } from '../src/engine.js';
import { choiThuMotLan } from '../src/may_suy_nghi.js';
import { XucXacSeed } from '../src/rng.js';
import { Nao, maHoa, dacTrungThem, SO_DAU_VAO, SO_DAU_VAO_THEM } from '../src/nao.js';
import { taoChonNuocMay, docNao } from '../src/may_mo_rong.js';
import { LUAT } from '../src/luat.config.js';

const KHE = 80; // số đầu vào khác 0 tối đa (cũ tối đa 48, thêm 28)

// ------------------------------------------------------------------ luồng phụ: sinh mẫu
if (!isMainThread) {
  const { may, tu, den, seed, tiLe, K, D } = workerData;
  const chon = taoChonNuocMay(may);
  const nao = docNao(may);
  const x = new Float32Array(SO_DAU_VAO_THEM);
  const idx = [], val = [], dich = [];
  for (let v = tu; v < den; v++) {
    const xx = new XucXacSeed((seed + v * 7919) >>> 0);
    const chonMau = new XucXacSeed(((seed ^ 0x5bd1e995) + v) >>> 0);
    let tt = taoVanMoi(v % 4);
    for (let buoc = 0; buoc < 2000 && tt.thang === null; buoc++) {
      const g = xx.gieo();
      const ds = nuocHopLe(tt, g);
      const doi = tt.luot;
      tt = apDung(tt, g, ds[ds.length === 1 ? 0 : chon(tt, g, ds)]).tt;
      if (tt.thang !== null || chonMau.nguyen(10000) >= tiLe * 10000) continue;
      let tong = 0;
      for (let j = 0; j < K; j++) tong += choiThuMotLan(saoChep(tt), doi, new XucXacSeed((seed * 31 + v * 1009 + buoc * 97 + j * 13) >>> 0), chon, nao, D);
      maHoa(tt, doi, LUAT, x);
      dacTrungThem(tt, doi, x, SO_DAU_VAO);
      let n = 0;
      for (let t = 0; t < SO_DAU_VAO_THEM && n < KHE; t++) if (x[t] !== 0) { idx.push(t); val.push(x[t]); n++; }
      for (; n < KHE; n++) { idx.push(-1); val.push(0); }
      dich.push((tong / K - LUAT.coBanDau) / 40);
    }
  }
  const I = Int16Array.from(idx), V = Float32Array.from(val), Y = Float32Array.from(dich);
  parentPort.postMessage({ I, V, Y }, [I.buffer, V.buffer, Y.buffer]);
}

if (isMainThread) {
  const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
  const co = (k) => process.argv.includes('--' + k);
  const tenNen = arg('nen', 'v010'), soMau = +arg('mau', 2000000), luot = +arg('luot', 4), seed = +arg('seed', 1007000001) >>> 0;
  const K = +arg('k', 32), D = +arg('do-sau', 16), tiLe = +arg('ti-le', 0.1), tocDo = +arg('toc-do', 0.002);
  const them = co('them'), moi = arg('moi', null), ten = arg('ten', 'thu_chung_cat');
  const GOC = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
  const THU_MUC = path.join(GOC, 'tri_thuc/may_choi');
  const may = JSON.parse(fs.readFileSync(path.join(THU_MUC, tenNen + '.json'), 'utf8'));
  const t0 = Date.now(), giay = () => ((Date.now() - t0) / 1000).toFixed(0) + ' giây';

  // ---- sinh mẫu
  const soLuong = Math.max(1, os.cpus().length - 1), khoi = 40;
  const phan = [];
  let tiep = 0, daCo = 0;
  await new Promise((xong, loi) => {
    let dangChay = 0;
    const giao = () => {
      if (daCo >= soMau) { if (!dangChay) xong(); return; }
      const tu = tiep; tiep += khoi; dangChay++;
      const w = new Worker(fileURLToPath(import.meta.url), { workerData: { may, tu, den: tu + khoi, seed, tiLe, K, D } });
      w.on('message', (m) => { phan.push(m); daCo += m.Y.length; });
      w.on('error', loi);
      w.on('exit', () => { dangChay--; giao(); });
    };
    for (let i = 0; i < soLuong; i++) giao();
  });
  const n = Math.min(soMau, daCo);
  const I = new Int16Array(n * KHE), V = new Float32Array(n * KHE), Y = new Float32Array(n);
  let o = 0;
  for (const p of phan) {
    const m = Math.min(p.Y.length, n - o);
    if (m <= 0) break;
    I.set(p.I.subarray(0, m * KHE), o * KHE); V.set(p.V.subarray(0, m * KHE), o * KHE); Y.set(p.Y.subarray(0, m), o);
    o += m;
  }
  phan.length = 0;
  console.log(`Sinh ${n} thế cờ từ ván ${tenNen} tự chơi, đích ${K} lần chơi thử ${D} lần gieo (${giay()}).`);

  // ---- bộ não ban đầu
  const Dv = them ? SO_DAU_VAO_THEM : SO_DAU_VAO;
  let nao;
  if (moi) nao = new Nao(+moi, (() => { const r = new XucXacSeed(seed + 5); return () => r.u32() / 4294967296; })(), Dv);
  else {
    const j = may.nao;
    if (j.soDauVao === Dv) nao = Nao.tuJson(j);
    else {
      // Thêm cột trọng số 0 cho đầu vào thêm: bộ não mới đoán y hệt bộ não nền lúc bắt đầu.
      nao = new Nao(j.soAn, () => 0.5, Dv);
      for (let h = 0; h < j.soAn; h++) for (let i = 0; i < j.soDauVao; i++) nao.W1[h * Dv + i] = j.W1[h * j.soDauVao + i];
      nao.b1.set(j.b1); nao.W2.set(j.W2); nao.b2 = j.b2;
      for (let h = 0; h < j.soAn; h++) for (let i = j.soDauVao; i < Dv; i++) nao.W1[h * Dv + i] = 0;
    }
    nao._WT = null;
  }
  const nKiem = Math.floor(n / 20);
  const lay = (s) => {
    const a = [], b = [];
    for (let t = s * KHE; t < (s + 1) * KHE; t++) { const i = I[t]; if (i < 0) break; if (i < Dv) { a.push(i); b.push(V[t]); } }
    return [a, b];
  };
  const kiem = () => { let e = 0; for (let s = 0; s < nKiem; s++) { const [a, b] = lay(s); e += (nao.doanThua(a, b, a.length) - Y[s]) ** 2; } return Math.sqrt(e / nKiem) * 40; };
  console.log(`Bộ não ban đầu (${nao.soAn} nơ-ron, ${Dv} đầu vào): sai số phần kiểm ${kiem().toFixed(3)} cỏ.`);
  const thuTu = Uint32Array.from({ length: n - nKiem }, (_, i) => nKiem + i);
  const r = new XucXacSeed(seed + 77);
  for (let l = 0; l < luot; l++) {
    for (let i = thuTu.length - 1; i > 0; i--) { const j = r.nguyen(i + 1); const t = thuTu[i]; thuTu[i] = thuTu[j]; thuTu[j] = t; }
    const lr = tocDo * (l === luot - 1 ? 0.3 : 1);
    let e = 0;
    for (const s of thuTu) { const [a, b] = lay(s); e += nao.hocThua(a, b, a.length, Y[s], lr) ** 2; }
    console.log(`Lượt ${l + 1}: sai số học ${(Math.sqrt(e / thuTu.length) * 40).toFixed(3)}, kiểm ${kiem().toFixed(3)} cỏ (${giay()}).`);
  }
  const ra = { ...may, ten, nao: nao.sangJson(), thanhTich: [], moTa: `Máy ${tenNen} với bộ não chưng cất từ ${K} lần chơi thử ${D} lần gieo${them ? ', có đầu vào thêm' : ''}` };
  fs.writeFileSync(path.join(THU_MUC, ten + '.json'), JSON.stringify(ra) + '\n');
  console.log(`Đã lưu ${ten}.`);
}
