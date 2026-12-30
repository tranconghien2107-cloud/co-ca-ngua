// Rèn "bộ não" (src/nao.js) bằng tự chơi (giai đoạn 5).
//
// Mỗi vòng:
//   1. Sinh dữ liệu: các máy tự chơi với nhau (vòng đầu dùng máy v006, các vòng sau dùng chính bộ não vừa rèn).
//      Sau mỗi nước, lấy thế cờ ngay sau nước đó, nhìn từ đội vừa đi, đích là số cỏ cuối ván thật của đội đó.
//   2. Học: bộ não đoán cỏ cuối ván từ thế cờ, sửa dần cho đoán đúng (nhiều lượt trên dữ liệu).
//   3. Đấu thử: 1 máy bộ não với 3 máy v006, chênh cỏ mỗi ván.
//
//   --them: bộ não mới có đầu vào thêm (bộ não --tu thì theo bộ não đó).
//   node scripts/ren_nao.js --vong 3 --van 20000 [--tu nao_001] [--an 64] [--seed 20261205] [--ten nao_002] [--ti-le 0.3] [--luot 3] [--toc-do 0.01] [--ghep 4]

import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { nuocHopLe, apDung, saoChep } from '../src/engine.js';
import { choiThuMotLan } from '../src/may_suy_nghi.js';
import { XucXacSeed } from '../src/rng.js';
import { Nao, maHoa, dacTrungThem, SO_DAU_VAO, SO_DAU_VAO_THEM, taoChonNuocNao, taoChonNuocGhep } from '../src/nao.js';
import { taoChonNuocMay } from '../src/may_mo_rong.js';
import { NhomLuong } from './nhom_luong.js';
import { ketQuaMay, banThu } from '../src/giai_dau.js';
import { LUAT } from '../src/luat.config.js';

const GOC = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const THU_MUC = path.join(GOC, 'tri_thuc', 'may_choi');
const docMay = (t) => {
  const j = JSON.parse(fs.readFileSync(path.join(THU_MUC, t + '.json'), 'utf8'));
  return { ten: j.ten, trongSo: j.trongSo, ...(j.moRong ? { moRong: j.moRong } : {}), ...(j.nao ? { nao: j.nao, heSoNao: j.heSoNao } : {}) };
};
const taoChon = (m) => (m.nao && m.trongSo ? taoChonNuocGhep(Nao.tuJson(m.nao), m, m.heSoNao) : m.nao ? taoChonNuocNao(Nao.tuJson(m.nao)) : taoChonNuocMay(m));
const MAX_KHAC0 = 80; // số đầu vào khác 0 tối đa của một thế cờ (48 cũ + 28 đầu vào thêm)

// ------------------------------------------------------------------ luồng phụ: sinh dữ liệu
if (!isMainThread && workerData?.loai === 'sinh') {
  const { may, tu, den, seed, tiLe, td, choiThu } = workerData;
  const chon = taoChon(may);
  // --dich-choi-thu K,D: đích của mỗi mẫu là trung bình K lần chơi thử ngắn (D lần gieo rồi bộ não của máy đang chơi
  // đoán), giống cách Máy mạnh đánh giá (NHAT_KY 29/12/2026). Ít nhiễu hơn cỏ cuối ván, có thêm thông tin nhìn trước.
  const naoCT = choiThu && may.nao ? Nao.tuJson(may.nao) : null;
  // --td λ: đích là TD(λ), tức trộn số cỏ bộ não hiện tại đoán ở các nước sau của chính đội đó với cỏ cuối ván.
  // Ít nhiễu hơn cỏ cuối ván (cách rèn TD-Gammon). Cần bộ não sẵn có (--tu).
  const naoTD = td !== null && may.nao ? Nao.tuJson(may.nao) : null;
  // Bộ não có đầu vào thêm (src/nao.js SO_THEM) thì mã hoá cả phần thêm.
  const Dv = workerData.Dv ?? SO_DAU_VAO;
  const x = new Float32Array(SO_DAU_VAO_THEM);
  const idx = [], val = [], dich = [], dem = [];
  const ngauNhien = new XucXacSeed((seed ^ 0x2545f491) + tu);
  for (let k = tu; k < den; k++) {
    const xx = new XucXacSeed((seed + k) >>> 0);
    // Người đi trước: xoay theo k cho đều.
    let tt = { ngua: [[-1, -1, -1, -1], [-1, -1, -1, -1], [-1, -1, -1, -1], [-1, -1, -1, -1]], co: [300, 300, 300, 300], thau: null, luot: k % 4, thang: null };
    const mau = [];
    for (let buoc = 0; buoc < 1_000_000 && tt.thang === null; buoc++) {
      const g = xx.gieo();
      const ds = nuocHopLe(tt, g);
      const i = ds.length === 1 ? 0 : chon(tt, g, ds);
      const doi = tt.luot;
      tt = apDung(tt, g, ds[i]).tt;
      const lay = ngauNhien.u32() / 2 ** 32 < tiLe;
      if (lay || naoTD) {
        maHoa(tt, doi, LUAT, x);
        if (Dv > SO_DAU_VAO) dacTrungThem(tt, doi, x, SO_DAU_VAO);
        const m = { doi, v: naoTD && tt.thang === null ? naoTD.doan(x) : null };
        if (lay && naoCT) {
          let tong = 0;
          for (let j = 0; j < choiThu.K; j++) tong += choiThuMotLan(saoChep(tt), doi, new XucXacSeed((seed * 31 + k * 7919 + buoc * 104729 + j * 15485863) >>> 0), chon, naoCT, choiThu.D);
          m.dichCT = (tong / choiThu.K - 300) / 40;
        }
        if (lay) {
          const a = [], b = [];
          for (let t = 0; t < Dv; t++) if (x[t] !== 0) { a.push(t); b.push(x[t]); }
          m.a = a; m.b = b;
        }
        mau.push(m);
      }
    }
    if (naoTD) {
      // Đi ngược từng đội: đích(t) = G; G = (1 − λ)·đoán(t) + λ·đích(t). Nước cuối của mỗi đội lấy cỏ cuối ván.
      const G = [0, 1, 2, 3].map((d) => (tt.co[d] - 300) / 40);
      for (let i = mau.length - 1; i >= 0; i--) {
        const m = mau[i];
        m.dich = G[m.doi];
        if (m.v !== null) G[m.doi] = (1 - td) * m.v + td * m.dich;
      }
    }
    for (const m of mau) {
      if (!m.a) continue;
      dem.push(m.a.length);
      for (let t = 0; t < MAX_KHAC0; t++) { idx.push(t < m.a.length ? m.a[t] : 0); val.push(t < m.b.length ? m.b[t] : 0); }
      dich.push(m.dichCT !== undefined ? m.dichCT : naoTD ? m.dich : (tt.co[m.doi] - 300) / 40);
    }
  }
  parentPort.postMessage({ idx: Int16Array.from(idx), val: Float32Array.from(val), dich: Float32Array.from(dich), dem: Uint8Array.from(dem) }, []);
} else if (isMainThread) {
  const arg = (t, md) => { const i = process.argv.indexOf('--' + t); return i > 0 ? process.argv[i + 1] : md; };
  const soVong = +arg('vong', 3);
  const soVan = +arg('van', 20000);
  const soAn = +arg('an', 64);
  const seed = +arg('seed', 20261205) >>> 0;
  const ten = arg('ten', 'nao_001');
  const tuNao = arg('tu', null);
  const tiLe = +arg('ti-le', 0.3);
  const soLuot = +arg('luot', 3);
  const tocDoGoc = +arg('toc-do', 0.01);
  // --ghep h: tự chơi và đấu thử bằng máy ghép (v006 + h × bộ não) thay cho bộ não đơn.
  const heSoGhep = arg('ghep', null) === null ? null : +arg('ghep', null);
  const td = arg('td', null) === null ? null : +arg('td', null);
  // --doi-thu: máy đối thủ khi đấu thử (mặc định v006). --van-thu: số ván đấu thử mỗi vòng.
  const doiThu = docMay(arg('doi-thu', 'v006'));
  const soVanThu = +arg('van-thu', 20000);
  const soLuong = Math.max(1, os.cpus().length - 1);
  const goc = docMay('v006');
  const bd = Date.now();
  const giay = () => ((Date.now() - bd) / 1000).toFixed(0) + ' giây';

  // --hoc-tro N: bộ não MỚI có N nơ-ron ẩn (thường lớn hơn) học từ bộ não --tu làm thầy: trong --thay-sau vòng đầu,
  // thầy (máy ghép với bộ não --tu) tự chơi và tính đích TD; sau đó học trò tự chơi và tự tính đích như thường.
  const soAnHocTro = arg('hoc-tro', null) === null ? null : +arg('hoc-tro', null);
  const thaySau = +arg('thay-sau', 0);
  const choiThu = arg('dich-choi-thu', null) === null ? null : (([K, D]) => ({ K: +K, D: +D }))(arg('dich-choi-thu', null).split(','));
  // --thay <máy>: thầy riêng, còn bộ não học trò lấy từ --tu (rèn tiếp bắt chước thầy).
  const tenThay = arg('thay', null);
  const naoThay = tenThay ? docMay(tenThay).nao : soAnHocTro !== null && tuNao ? docMay(tuNao).nao : null;
  let nao = tuNao && soAnHocTro === null ? Nao.tuJson(docMay(tuNao).nao) : null;
  if (!nao) {
    // Khởi tạo có seed để tái lập.
    const r = new XucXacSeed(seed);
    nao = new Nao(soAnHocTro ?? soAn, () => r.u32() / 2 ** 32, process.argv.includes('--them') ? SO_DAU_VAO_THEM : SO_DAU_VAO);
  }
  const nhatKy = [];
  let totNhat = -Infinity;
  for (let vong = 1; vong <= soVong; vong++) {
    // 1. Sinh dữ liệu: vòng đầu (khi chưa có bộ não cũ) dùng v006, sau đó dùng bộ não hiện tại.
    const banNao = () => (heSoGhep === null ? { ten: 'nao', nao: nao.sangJson() } : { ...goc, ten: `ghep${heSoGhep}`, nao: nao.sangJson(), heSoNao: heSoGhep });
    const mayChoi = naoThay && vong <= thaySau ? { ...goc, ten: 'thay', nao: naoThay, heSoNao: heSoGhep ?? 1 }
      : vong === 1 && !tuNao ? goc : banNao();
    const phan = Math.ceil(soVan / soLuong);
    const kq = await Promise.all(Array.from({ length: soLuong }, (_, w) => new Promise((resolve, reject) => {
      const wk = new Worker(fileURLToPath(import.meta.url), { workerData: { loai: 'sinh', may: mayChoi, tu: w * phan, den: Math.min(soVan, (w + 1) * phan), seed: seed + vong * 10_000_019, tiLe, td, choiThu, Dv: nao.D } });
      wk.once('message', resolve);
      wk.once('error', reject);
    })));
    const tong = kq.reduce((a, x) => a + x.dich.length, 0);
    console.log(`Vòng ${vong}: sinh ${soVan} ván bằng ${mayChoi.ten}, ${tong} mẫu (${giay()}).`);

    // 2. Học: trộn mẫu, giữ 5% để kiểm tra.
    const tatCa = [];
    kq.forEach((x, w) => { for (let i = 0; i < x.dich.length; i++) tatCa.push(w * 1e8 + i); });
    const r = new XucXacSeed(seed + vong);
    for (let i = tatCa.length - 1; i > 0; i--) { const j = r.nguyen(i + 1); [tatCa[i], tatCa[j]] = [tatCa[j], tatCa[i]]; }
    const soKiem = Math.floor(tatCa.length * 0.05);
    const lay = (ma) => { const w = Math.floor(ma / 1e8), i = ma % 1e8, x = kq[w]; return [x.idx.subarray(i * MAX_KHAC0, (i + 1) * MAX_KHAC0), x.val.subarray(i * MAX_KHAC0, (i + 1) * MAX_KHAC0), x.dem[i], x.dich[i]]; };
    const saiKiem = () => { let s = 0; for (let t = 0; t < soKiem; t++) { const [a, b, n, d] = lay(tatCa[t]); const e = nao.doanThua(a, b, n) - d; s += e * e; } return Math.sqrt(s / soKiem) * 40; };
    const truoc = saiKiem();
    for (let luot = 0; luot < soLuot; luot++) {
      const tocDo = tocDoGoc / (1 + luot);
      for (let t = soKiem; t < tatCa.length; t++) { const [a, b, n, d] = lay(tatCa[t]); nao.hocThua(a, b, n, d, tocDo); }
    }
    const sau = saiKiem();
    console.log(`   Học ${soLuot} lượt: sai số đoán cỏ cuối ván (trên mẫu kiểm tra) ${truoc.toFixed(1)} → ${sau.toFixed(1)} cỏ (${giay()}).`);

    // 3. Đấu thử với v006.
    const nhom = new NhomLuong(soLuong);
    const xn = ketQuaMay(await nhom.dau(banThu(banNao(), doiThu), { seed: (seed + vong * 77_777) >>> 0, soVan: soVanThu }), 0);
    nhom.dong();
    console.log(`   Đấu 1 ${heSoGhep === null ? 'bộ não' : 'máy ghép'} với 3 ${doiThu.ten}, ${soVanThu} ván: ${xn.chenh >= 0 ? '+' : ''}${xn.chenh.toFixed(2)} ± ${xn.saiSo.toFixed(2)} cỏ mỗi ván (${giay()}).`);
    nhatKy.push({ vong, mayChoi: mayChoi.ten, soMau: tong, saiTruoc: +truoc.toFixed(2), saiSau: +sau.toFixed(2), doiThu: doiThu.ten, chenh: +xn.chenh.toFixed(3), saiSo: +xn.saiSo.toFixed(3) });
    fs.writeFileSync(path.join(THU_MUC, ten + '.json'), JSON.stringify({ ten, ngay: new Date().toISOString(), phienBanLuat: LUAT.phienBan, moTa: 'Bộ não (mạng nơ-ron 1 lớp ẩn) đoán cỏ cuối ván, rèn bằng tự chơi.' + (td === null ? '' : ` Đích TD(λ = ${td}).`), nao: nao.sangJson(), ...(heSoGhep === null ? {} : { heSoNao: heSoGhep }), nhatKy }) + '\n');
    // Giữ thêm bản có kết quả đấu thử tốt nhất (đấu thử 20.000 ván còn nhiễu, vòng sau có thể kém vòng trước).
    if (xn.chenh > totNhat) { totNhat = xn.chenh; fs.writeFileSync(path.join(THU_MUC, ten + '_tot.json'), JSON.stringify({ ten: ten + '_tot', ngay: new Date().toISOString(), phienBanLuat: LUAT.phienBan, moTa: `Bản tốt nhất của ${ten} (vòng ${vong})`, nao: nao.sangJson(), ...(heSoGhep === null ? {} : { heSoNao: heSoGhep }), nhatKy }) + '\n'); }
  }
  console.log(`Xong (${giay()}). Đã lưu tri_thuc/may_choi/${ten}.json`);
}
