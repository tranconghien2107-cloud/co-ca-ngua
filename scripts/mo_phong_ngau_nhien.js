// Chạy N ván với nước đi chọn ngẫu nhiên để kiểm tra engine: không lỗi, không treo, bất biến luôn đúng.
// Dùng nhiều nhân CPU (worker_threads), có seed để tái lập, có checkpoint để chạy tiếp.
//
//   node scripts/mo_phong_ngau_nhien.js [--van 100000] [--seed 20261130] [--luong 0] [--checkpoint <file>] [--chay-lai]
//
// Checkpoint chỉ dùng để chạy tiếp một đợt bị dừng giữa chừng (Ctrl+C, tắt máy). Đợt đã xong,
// hoặc mã engine/luật đã đổi, thì luôn chạy lại từ đầu. --chay-lai: luôn bỏ checkpoint.
//
// Mỗi ván i dùng seed xúc xắc = seed + i, seed chọn nước = seed + i + 0x40000000, nên kết quả không phụ thuộc số luồng.

import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { XucXacSeed } from '../src/rng.js';
import { choiVan } from '../src/van.js';
import { kiemTraBatBien } from '../src/engine.js';
import { LUAT } from '../src/luat.config.js';

const GIOI_HAN_GIEO = 1_000_000; // chỉ để phát hiện treo trong kiểm thử, luật không giới hạn số lượt
const KHOI = 1000; // số ván mỗi khối giao cho một luồng

function chayKhoi(seed, tu, den) {
  const tk = { soVan: 0, tongGieo: 0, maxGieo: 0, vanMaxGieo: -1, thang: [0, 0, 0, 0], coTheoDoi: [0, 0, 0, 0], coThau: 0, loi: [] };
  for (let i = tu; i < den; i++) {
    try {
      const xx = new XucXacSeed((seed + i) >>> 0);
      const chon = new XucXacSeed((seed + i + 0x40000000) >>> 0);
      const { tt, soGieo } = choiVan({ xucXac: xx, chonNuoc: (t, g, ds) => chon.nguyen(ds.length), kiemTra: true, gioiHanGieo: GIOI_HAN_GIEO });
      kiemTraBatBien(tt);
      tk.soVan++;
      tk.tongGieo += soGieo;
      if (soGieo > tk.maxGieo) { tk.maxGieo = soGieo; tk.vanMaxGieo = i; }
      tk.thang[tt.thang]++;
      for (let d = 0; d < 4; d++) tk.coTheoDoi[d] += tt.co[d];
      if (tt.thau !== null) tk.coThau++;
    } catch (e) {
      tk.loi.push({ van: i, loi: String(e && e.stack || e) });
    }
  }
  return tk;
}

/** Hash nội dung mã ảnh hưởng tới kết quả mô phỏng. */
function vanTayMa() {
  const goc = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
  const h = crypto.createHash('sha256');
  for (const f of ['src/engine.js', 'src/luat.config.js', 'src/rng.js', 'src/van.js', 'scripts/mo_phong_ngau_nhien.js']) {
    h.update(f + '\0');
    h.update(fs.readFileSync(path.join(goc, f)).toString('utf8').replace(/\r\n/g, '\n'));
  }
  return h.digest('hex').slice(0, 16);
}

function gop(a, b) {
  a.soVan += b.soVan;
  a.tongGieo += b.tongGieo;
  if (b.maxGieo > a.maxGieo) { a.maxGieo = b.maxGieo; a.vanMaxGieo = b.vanMaxGieo; }
  for (let d = 0; d < 4; d++) { a.thang[d] += b.thang[d]; a.coTheoDoi[d] += b.coTheoDoi[d]; }
  a.coThau += b.coThau;
  a.loi.push(...b.loi);
  return a;
}

if (!isMainThread) {
  parentPort.on('message', ({ seed, khoi }) => {
    if (khoi === null) return process.exit(0);
    const tu = khoi * KHOI;
    parentPort.postMessage({ khoi, tk: chayKhoi(seed, tu, Math.min(tu + KHOI, workerData.soVan)) });
  });
} else {
  const arg = (ten, md) => {
    const i = process.argv.indexOf('--' + ten);
    return i > 0 ? process.argv[i + 1] : md;
  };
  const soVan = +arg('van', 100000);
  const seed = +arg('seed', 20261130) >>> 0;
  const soLuong = +arg('luong', 0) || Math.max(1, os.cpus().length - 1);
  const fileCp = arg('checkpoint', `checkpoints/ngau_nhien_${seed}_${soVan}.json`);
  const chayLai = process.argv.includes('--chay-lai');
  const soKhoi = Math.ceil(soVan / KHOI);
  const vanTay = vanTayMa();

  // Checkpoint chỉ dùng để CHẠY TIẾP một đợt bị dừng giữa chừng. Bỏ checkpoint (chạy lại từ đầu) khi:
  //   - có cờ --chay-lai;
  //   - đợt trong checkpoint đã chạy xong (chạy lại lệnh nghĩa là muốn tính lại);
  //   - khác seed, số ván, phiên bản luật, hoặc mã engine/luật/xúc xắc/script đã đổi (vân tay khác).
  let cp = { phienBanLuat: LUAT.phienBan, vanTay, seed, soVan, xong: [], tk: chayKhoi(seed, 0, 0) };
  if (fs.existsSync(fileCp)) {
    const c = JSON.parse(fs.readFileSync(fileCp, 'utf8'));
    const lyDo = chayLai ? 'có cờ --chay-lai'
      : c.seed !== seed || c.soVan !== soVan ? 'khác seed hoặc số ván'
      : c.phienBanLuat !== LUAT.phienBan ? 'khác phiên bản luật'
      : c.vanTay !== vanTay ? 'mã engine/luật đã thay đổi'
      : c.xong.length >= soKhoi ? 'đợt trước đã chạy xong'
      : null;
    if (lyDo) {
      console.log(`Bỏ checkpoint cũ (${lyDo}), chạy lại từ đầu.`);
    } else {
      cp = c;
      console.log(`CẢNH BÁO: chạy tiếp từ checkpoint ${fileCp}: đã xong ${cp.xong.length}/${soKhoi} khối, chỉ chạy phần còn lại.`);
    }
  }
  const conLai = [];
  const daXong = new Set(cp.xong);
  for (let k = 0; k < soKhoi; k++) if (!daXong.has(k)) conLai.push(k);

  const batDau = Date.now();
  const luuCp = () => {
    fs.mkdirSync(path.dirname(fileCp), { recursive: true });
    fs.writeFileSync(fileCp + '.tmp', JSON.stringify(cp));
    fs.renameSync(fileCp + '.tmp', fileCp);
  };

  await new Promise((resolve) => {
    let dangChay = 0;
    const file = fileURLToPath(import.meta.url);
    for (let w = 0; w < Math.min(soLuong, conLai.length); w++) {
      const wk = new Worker(file, { workerData: { soVan } });
      dangChay++;
      const giao = () => wk.postMessage({ seed, khoi: conLai.length ? conLai.shift() : null });
      wk.on('message', ({ khoi, tk }) => {
        gop(cp.tk, tk);
        cp.xong.push(khoi);
        luuCp();
        if (cp.xong.length % 10 === 0) process.stdout.write(`  ${cp.tk.soVan} ván, ${((Date.now() - batDau) / 1000).toFixed(0)} giây\n`);
        giao();
      });
      wk.on('exit', () => { if (--dangChay === 0) resolve(); });
      wk.on('error', (e) => { console.error(e); });
      giao();
    }
    if (dangChay === 0) resolve();
  });

  const tk = cp.tk;
  const ketQua = {
    ngay: new Date().toISOString(),
    phienBanLuat: LUAT.phienBan,
    vanTayMa: vanTay,
    seed,
    soVanYeuCau: soVan,
    soVanXong: tk.soVan,
    soLoi: tk.loi.length,
    loiDauTien: tk.loi.slice(0, 5),
    gieoTrungBinhMoiVan: +(tk.tongGieo / Math.max(1, tk.soVan)).toFixed(1),
    gieoNhieuNhat: tk.maxGieo,
    vanGieoNhieuNhat: tk.vanMaxGieo,
    thangTheoDoi: tk.thang,
    coTrungBinhCuoiVan: tk.coTheoDoi.map((c) => +(c / Math.max(1, tk.soVan)).toFixed(2)),
    tiLeVanCoThau: +(tk.coThau / Math.max(1, tk.soVan)).toFixed(4),
    thoiGianGiay: +((Date.now() - batDau) / 1000).toFixed(1),
    soLuong,
  };
  console.log(JSON.stringify(ketQua, null, 2));
  process.exitCode = tk.loi.length || tk.soVan !== soVan ? 1 : 0;
}
