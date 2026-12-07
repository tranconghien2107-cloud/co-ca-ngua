// Dạy máy bằng đúng các tình huống yếu (anh Hiền nêu 02/12/2026, xem tri_thuc/nhan_xet_chu_du_an.md):
//   1. Cho máy gốc tự chơi, gom các lần phải chọn KHÔNG bị buộc và có từ 2 nước, ưu tiên các loại: gieo đôi / 1-6,
//      có thể nhích trong chuồng, có nước vào sát chuồng đối phương, có nguy cơ sập 1, có nguy cơ bị đá nối.
//   2. Gán nhãn: chơi thử từng nước N ván (máy gốc chơi tiếp, số ngẫu nhiên chung) để biết cỏ kỳ vọng từng nước.
//   3. Học trọng số (gốc + mở rộng) sao cho máy chọn đúng nước tốt nhất, ưu tiên những lần chọn sai thì thiệt nhiều.
//   4. Đấu xác nhận với máy gốc.
//
//   node scripts/hoc_tu_tinh_huong.js --goc v005 --so-tinh-huong 1500 --van 300 --ten v006 [--seed 20261203] [--bai-hoc] [--van-nguoi] [--the-co]
//
// --bai-hoc: nạp thêm các bài học của Máy mạnh trong game (mỗi lần suy nghĩ 6 giây), lấy từ các file dữ liệu anh Hiền
// xuất ra và chép vào tri_thuc/van_nguoi_choi/ (trường bai_hoc). Đây là cách kết quả suy nghĩ được tận dụng lâu dài.

import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { nuocHopLe, apDung, saoChep, laDoi, la16, laNac, TAM, CHUONG, oTuyetDoi } from '../src/engine.js';
import { choiTiep } from '../src/phan_tich.js';
import { XucXacSeed } from '../src/rng.js';
import { taoChonNuoc, dacTrung, YEU_TO } from '../src/may.js';
import { taoChonNuocMoRong, taoChonNuocMay, dacTrungMoRong, YEU_TO_MO_RONG } from '../src/may_mo_rong.js';
import { moTaNuoc } from '../src/giai_thich.js';
import { choiVan } from '../src/van.js';
import { NhomLuong } from './nhom_luong.js';
import { ketQuaMay, banThu } from '../src/giai_dau.js';
import { LUAT } from '../src/luat.config.js';
import { phatLaiBanGhi } from '../web/dieu_khien.js';
import { docMaTheCo } from '../src/the_co.js';

const GOC = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const docMay = (t) => {
  const j = JSON.parse(fs.readFileSync(path.join(GOC, 'tri_thuc', 'may_choi', t + '.json'), 'utf8'));
  return { ten: j.ten, trongSo: j.trongSo, ...(j.moRong ? { moRong: j.moRong } : {}), ...(j.nao ? { nao: j.nao, heSoNao: j.heSoNao } : {}) };
};
const taoChon = (m) => taoChonNuocMay(m);

if (!isMainThread && workerData?.loai === 'gan_nhan') {
  const chon = taoChon(workerData.may);
  parentPort.on('message', (m) => {
    if (m === null) return process.exit(0);
    const ds = nuocHopLe(m.tt, m.g);
    const tong = ds.map((n) => {
      const sau = apDung(m.tt, m.g, n).tt;
      let t = 0;
      for (let j = 0; j < m.soVan; j++) t += choiTiep(saoChep(sau), m.tt.luot, new XucXacSeed((m.seed + j * 7919) >>> 0), chon).tt.co[m.tt.luot];
      return t / m.soVan;
    });
    parentPort.postMessage({ id: m.id, coKyVong: tong });
  });
} else if (isMainThread) {
  const arg = (t, md) => { const i = process.argv.indexOf('--' + t); return i > 0 ? process.argv[i + 1] : md; };
  const goc = docMay(arg('goc', 'v005'));
  const soTinhHuong = +arg('so-tinh-huong', 1500);
  const soVan = +arg('van', 300);
  const ten = arg('ten', 'v006');
  const seed = +arg('seed', 20261203) >>> 0;
  const bd = Date.now();
  const giay = () => ((Date.now() - bd) / 1000).toFixed(0) + ' giây';

  // ---- 1. Gom tình huống từ máy gốc tự chơi
  const chonGoc = taoChon(goc);
  const loaiCua = (tt, g, ds) => {
    const doi = tt.luot, r = [];
    if (laDoi(g) || la16(g)) r.push('doi_16');
    if (ds.some((n) => n.loai === 'nhich')) r.push('nhich');
    const sat = (n) => {
      if (n.loai !== 'di' || laNac(n.den)) return false;
      const x = oTuyetDoi(doi, n.den);
      for (let e = 0; e < 4; e++) if (e !== doi && tt.ngua[e].includes(CHUONG)) { const kc = (x - oTuyetDoi(e, 0) + 56) % 56; if (kc <= 2) return true; }
      return false;
    };
    if (ds.some(sat)) r.push('vao_chuong_dich');
    // Có ngựa (bất kỳ màu) đứng ở ô ra quân của đội khác màu còn quân trong chuồng (anh Hiền bổ sung 02/12).
    if (tt.ngua.some((a, d) => a.some((p) => p >= 0 && p <= TAM && [0, 1, 2, 3].some((e) => e !== d && tt.ngua[e].includes(CHUONG) && oTuyetDoi(d, p) === oTuyetDoi(e, 0))))) r.push('ngua_o_cua_dich');
    if (tt.ngua[doi].some((p) => p >= TAM - 6 && p <= TAM)) r.push('gan_chuong');
    return r;
  };
  const tinhHuong = [];
  for (let k = 0; tinhHuong.length < soTinhHuong && k < 100000; k++) {
    choiVan({
      xucXac: new XucXacSeed((seed + k) >>> 0),
      chonNuoc: (tt, g, ds) => {
        const i = chonGoc(tt, g, ds);
        if (ds[0].uuTien !== 'da' && ds[0].uuTien !== 'raQuan') {
          const l = loaiCua(tt, g, ds);
          // Lấy hết các loại yếu, lấy 1/4 các lần chọn khác cho đủ đa dạng.
          if ((l.length || (k * 31 + tinhHuong.length) % 4 === 0) && tinhHuong.length < soTinhHuong) tinhHuong.push({ tt: saoChep(tt), g: g.slice(), loai: l.length ? l : ['khac'] });
        }
        return i;
      },
    });
  }
  console.log(`1. Gom ${tinhHuong.length} tình huống (${giay()}).`);
  if (process.argv.includes('--van-nguoi')) {
    // Thế cờ trong ván anh Hiền chơi (mọi lần phải chọn, không bị buộc). Chỉ lấy thế cờ làm đề bài: đáp án vẫn do chơi thử
    // quyết định, không lấy nước người đã đi (anh Hiền dặn 07/12: nước anh chọn chưa chắc tối ưu).
    const thuMuc = path.join(GOC, 'tri_thuc', 'van_nguoi_choi');
    let them = 0;
    const vanDaCo = new Set(); // cùng một ván có thể nằm trong nhiều file xuất: chỉ tính một lần
    for (const f of fs.readdirSync(thuMuc).filter((x) => x.startsWith('xuat_') && x.endsWith('.json'))) {
      const j = JSON.parse(fs.readFileSync(path.join(thuMuc, f), 'utf8'));
      for (const v of j.van || []) {
        if (v.phienBanLuat !== LUAT.phienBan || vanDaCo.has(v.id)) continue;
        vanDaCo.add(v.id);
        let cacBuoc;
        try { cacBuoc = phatLaiBanGhi(v).cacBuoc; } catch { continue; }
        for (const b of cacBuoc) {
          if (v.vaiTro[b.tt.luot] !== 'nguoi' || b.ds.length < 2 || b.ds[0].uuTien === 'da' || b.ds[0].uuTien === 'raQuan') continue;
          const l = loaiCua(b.tt, b.g, b.ds);
          tinhHuong.push({ tt: saoChep(b.tt), g: b.g.slice(), loai: [...(l.length ? l : ['khac']), 'van_nguoi'] });
          them++;
        }
      }
    }
    console.log(`   Thêm ${them} thế cờ từ ván người chơi (luật ${LUAT.phienBan}).`);
  }

  // ---- 2. Gán nhãn bằng chơi thử
  const workers = Array.from({ length: Math.max(1, os.cpus().length - 1) }, () => new Worker(fileURLToPath(import.meta.url), { workerData: { loai: 'gan_nhan', may: goc } }));
  await new Promise((resolve) => {
    let tiep = 0, xong = 0;
    for (const w of workers) {
      const giao = () => {
        if (tiep >= tinhHuong.length) return;
        const i = tiep++;
        w.once('message', (m) => { tinhHuong[m.id].coKyVong = m.coKyVong; if (++xong === tinhHuong.length) resolve(); else giao(); });
        w.postMessage({ id: i, tt: tinhHuong[i].tt, g: tinhHuong[i].g, seed: (seed ^ 0x5bd1e995) + i * 100003, soVan });
      };
      giao();
    }
  });
  workers.forEach((w) => w.postMessage(null));
  console.log(`2. Gán nhãn xong, mỗi nước ${soVan} ván (${giay()}).`);
  if (process.argv.includes('--bai-hoc')) {
    // Bài học của Máy mạnh trong game: dùng thẳng cỏ kỳ vọng máy mạnh đã tính (bỏ những bài không khớp luật hiện tại).
    const thuMuc = path.join(GOC, 'tri_thuc', 'van_nguoi_choi');
    const daCo = new Set();
    let them = 0;
    for (const f of fs.readdirSync(thuMuc).filter((x) => x.endsWith('.json'))) {
      const j = JSON.parse(fs.readFileSync(path.join(thuMuc, f), 'utf8'));
      for (const b of j.bai_hoc || []) {
        if (daCo.has(b.id)) continue;
        daCo.add(b.id);
        const tt = { ...b.tt, thang: null };
        const ds = nuocHopLe(tt, b.gieo);
        if (ds.length !== b.nuoc.length || ds.some((n, i) => moTaNuoc(n) !== b.nuoc[i])) continue;
        tinhHuong.push({ tt, g: b.gieo, loai: ['bai_hoc_may_manh'], coKyVong: b.coKyVong });
        them++;
      }
    }
    console.log(`   Nạp thêm ${them} bài học của Máy mạnh từ dữ liệu game.`);
  }

  if (process.argv.includes('--the-co')) {
    // Kết quả Phân tích thế cờ anh Hiền đã chạy trong game (xuất kèm dữ liệu): mỗi nước chơi thử rất nhiều ván, dùng thẳng
    // cỏ kỳ vọng làm nhãn. Khớp nước theo nội dung, bỏ số ngựa (các thế phân tích trước bản sửa 07/12 có thể lệch tên ngựa).
    const thuMuc = path.join(GOC, 'tri_thuc', 'van_nguoi_choi');
    const boSo = (m) => m.replace(/ngựa \d+/g, 'ngựa');
    // Cùng một thế cờ có thể có trong nhiều file xuất (anh Hiền chưa xoá rồi phân tích tiếp): kết quả trong game là cộng dồn,
    // nên chỉ lấy một bản, bản có nhiều ván nhất, không cộng hai lần.
    const totNhat = new Map();
    for (const f of fs.readdirSync(thuMuc).filter((x) => x.startsWith('xuat_') && x.endsWith('.json'))) {
      const j = JSON.parse(fs.readFileSync(path.join(thuMuc, f), 'utf8'));
      for (const r of j.the_co || []) {
        if (!r.gieo || !r.maTheCo) continue;
        const kq = Object.values(r.ketQua || {}).filter((x) => x.phienBanLuat === LUAT.phienBan && x.soLieu?.n >= 1000).sort((a, b) => b.soLieu.n - a.soLieu.n)[0];
        if (!kq) continue;
        const cu = totNhat.get(r.ma);
        if (!cu || kq.soLieu.n > cu.kq.soLieu.n) totNhat.set(r.ma, { r, kq });
      }
    }
    let them = 0;
    {
      for (const { r, kq } of totNhat.values()) {
        const tt = docMaTheCo(r.maTheCo);
        const ds = nuocHopLe(tt, r.gieo);
        if (ds.length < 2 || ds.length !== kq.nuoc.length || ds[0].uuTien === 'da' || ds[0].uuTien === 'raQuan') continue;
        const cu = kq.nuoc.map(boSo);
        const viTri = ds.map((n) => cu.indexOf(boSo(moTaNuoc(n))));
        if (viTri.some((x) => x < 0) || new Set(viTri).size !== ds.length || new Set(cu).size !== cu.length) continue;
        tinhHuong.push({ tt, g: r.gieo.slice(), loai: [...loaiCua(tt, r.gieo, ds), 'the_co_phan_tich'], coKyVong: viTri.map((x) => kq.soLieu.tong[x] / kq.soLieu.n) });
        them++;
      }
    }
    console.log(`   Nạp thêm ${them} thế cờ anh Hiền đã phân tích trong game.`);
  }

  // ---- 3. Học trọng số
  const TEN = [...Object.keys(YEU_TO), ...Object.keys(YEU_TO_MO_RONG)];
  const can = Object.fromEntries(Object.keys(YEU_TO).map((k) => [k, 1]));
  const duKien = tinhHuong.map((t) => {
    const ds = nuocHopLe(t.tt, t.g);
    const f = ds.map((n) => {
      const sau = apDung(t.tt, t.g, n).tt;
      const a = dacTrung(t.tt, sau, t.tt.luot, can), b = dacTrungMoRong(t.tt, sau, t.tt.luot);
      return TEN.map((k) => a[k] ?? b[k] ?? 0);
    });
    return { f, v: t.coKyVong, loai: t.loai };
  });
  const wGoc = TEN.map((k) => goc.trongSo[k] ?? goc.moRong?.[k] ?? 0);
  const thietCua = (w) => {
    const tk = {};
    let tong = 0;
    for (const d of duKien) {
      const s = d.f.map((v) => v.reduce((a, x, k) => a + w[k] * x, 0));
      const i = s.indexOf(Math.max(...s));
      const th = Math.max(...d.v) - d.v[i];
      tong += th;
      for (const l of d.loai) { const o = (tk[l] = tk[l] || { n: 0, t: 0 }); o.n++; o.t += th; }
    }
    return { tb: tong / duKien.length, tk };
  };
  // Tối ưu trực tiếp số cỏ thiệt (không trơn) bằng dò từng trọng số, bắt đầu từ máy gốc; giữ phần học ra để kiểm tra.
  const chia = Math.floor(duKien.length * 0.8);
  const hoc = duKien.slice(0, chia), kiem = duKien.slice(chia);
  const thietTren = (w, ds) => ds.reduce((a, d) => { const s = d.f.map((v) => v.reduce((x, y, k) => x + w[k] * y, 0)); return a + Math.max(...d.v) - d.v[s.indexOf(Math.max(...s))]; }, 0) / ds.length;
  let w = wGoc.slice();
  let tot = thietTren(w, hoc);
  const thang = TEN.map((k, i) => Math.max(0.05, Math.abs(wGoc[i]) * 0.5, k === 'tien' || k === 'dauDan' || k === 'tienKhiChuaMoc6' ? 0.05 : 1));
  for (let vong = 0; vong < 6; vong++) {
    for (let k = 0; k < TEN.length; k++) {
      for (const h of [-2, -1, -0.5, 0.5, 1, 2]) {
        const thu = w.slice();
        thu[k] = +(thu[k] + h * thang[k] / (vong + 1)).toFixed(4);
        const t = thietTren(thu, hoc);
        if (t < tot - 1e-9) { tot = t; w = thu; }
      }
    }
  }
  const truoc = thietCua(wGoc), sau = thietCua(w);
  console.log(`3. Học xong (${giay()}). Thiệt tb mỗi lần chọn: máy gốc ${truoc.tb.toFixed(3)} → máy mới ${sau.tb.toFixed(3)} cỏ; trên phần giữ lại để kiểm tra: ${thietTren(wGoc, kiem).toFixed(3)} → ${thietTren(w, kiem).toFixed(3)}`);
  for (const l of Object.keys(sau.tk)) console.log(`   ${l} (${sau.tk[l].n}): ${(truoc.tk[l].t / truoc.tk[l].n).toFixed(3)} → ${(sau.tk[l].t / sau.tk[l].n).toFixed(3)}`);

  const trongSo = {}, moRong = {};
  TEN.forEach((k, i) => { if (Math.abs(w[i]) > 1e-6) (k in YEU_TO ? trongSo : moRong)[k] = w[i]; });
  if (!trongSo.co) trongSo.co = 0.1;
  const moi = { ten, trongSo, ...(Object.keys(moRong).length ? { moRong } : {}) };

  // ---- 4. Đấu xác nhận
  const nhom = new NhomLuong();
  const xn = ketQuaMay(await nhom.dau(banThu(moi, goc), { seed: (seed + 990000001) >>> 0, soVan: 100000 }), 0);
  nhom.dong();
  console.log(`4. Đấu xác nhận 1 ${ten} với 3 ${goc.ten}, 100.000 ván: ${xn.chenh >= 0 ? '+' : ''}${xn.chenh.toFixed(2)} ± ${xn.saiSo.toFixed(2)} cỏ mỗi ván (${giay()}).`);
  const ketQua = { ngay: new Date().toISOString(), goc: goc.ten, soTinhHuong: tinhHuong.length, soVanMoiNuoc: soVan, seed, thietTruoc: truoc, thietSau: sau, xacNhan: xn, trongSo, moRong };
  fs.writeFileSync(path.join(GOC, 'tri_thuc', 'may_choi', `hoc_tinh_huong_${ten}.json`), JSON.stringify(ketQua, null, 1) + '\n');
  if (xn.chenh > 2 * xn.saiSo) {
    fs.writeFileSync(path.join(GOC, 'tri_thuc', 'may_choi', ten + '.json'), JSON.stringify({ ten, ngay: new Date().toISOString().slice(0, 10), phienBanLuat: LUAT.phienBan, moTa: `Máy học từ ${tinhHuong.length} tình huống yếu (anh Hiền nêu 02/12), gán nhãn bằng chơi thử, từ ${goc.ten}.`, trongSo, ...(Object.keys(moRong).length ? { moRong } : {}), nguon: { tu: goc.ten, script: 'scripts/hoc_tu_tinh_huong.js', seed }, thanhTich: [{ ngay: new Date().toISOString().slice(0, 10), doiThu: `${goc.ten} (3 máy)`, soVan: 100000, seed: (seed + 990000001) >>> 0, chenh: +xn.chenh.toFixed(3), saiSo: +xn.saiSo.toFixed(3), tiLeThang: +xn.tiLeThang.toFixed(4) }] }, null, 2) + '\n');
    console.log(`Đã lưu ${ten}.`);
  } else console.log('Chưa hơn rõ ràng, không lưu máy mới.');
}
