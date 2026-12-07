// Rà phần trả cỏ cuối ván (cháy, xếp hạng, hoà) bằng một cách tính độc lập viết thẳng từ YEU_CAU.md mục "Kết thúc ván",
// không gọi hàm tính của engine. So trên ván người chơi đã xuất và trên nhiều ván máy tự chơi.
//   node scripts/kiem_chay.js [--van 50000] [--file a.json,b.json]
import fs from 'node:fs';
import { apDung, nuocHopLe } from '../src/engine.js';
import { XucXacSeed } from '../src/rng.js';
import { taoChonNuocMay } from '../src/may_mo_rong.js';
import { phatLaiBanGhi } from '../web/dieu_khien.js';
import { luatTheoPhienBan } from '../src/luat.config.js';

const arg = (t, md) => { const i = process.argv.indexOf('--' + t); return i > 0 ? process.argv[i + 1] : md; };

/** Tính độc lập: trả về { [đội]: số cỏ trả } cho đội thắng. */
function traTheoLuat(ngua, thang) {
  const thua = [0, 1, 2, 3].filter((d) => d !== thang);
  const coNac6 = (d) => ngua[d].includes(61);
  const chay = thua.filter((d) => !coNac6(d));
  const tra = {};
  if (chay.length === 3) { for (const d of chay) tra[d] = 40; return tra; }
  for (const d of chay) tra[d] = 20;
  const con = thua.filter(coNac6);
  const doXa = (d) => ngua[d].map((p) => (p < 0 ? -1 : p)).sort((a, b) => b - a);
  const so = (a, b) => { const x = doXa(a), y = doXa(b); for (let i = 0; i < 4; i++) if (x[i] !== y[i]) return y[i] - x[i]; return 0; };
  con.sort(so);
  const muc = chay.length === 0 ? [6, 8, 10] : [6, 8];
  // Các đội hoà cùng trả theo mức của hạng thấp hơn.
  for (let i = 0; i < con.length;) {
    let j = i;
    while (j + 1 < con.length && so(con[i], con[j + 1]) === 0) j++;
    for (let t = i; t <= j; t++) tra[con[t]] = muc[j];
    i = j + 1;
  }
  return tra;
}

const thongKe = { van: 0, sai: 0, chay: [0, 0, 0, 0], hoa: 0, tongKhac1200: 0 };
function kiem(ttTruoc, g, nuoc, L, nhan) {
  const { tt, suKien } = apDung(ttTruoc, g, nuoc, L);
  if (tt.thang === null) return;
  thongKe.van++;
  const mong = traTheoLuat(tt.ngua, tt.thang);
  const that = {};
  for (const s of suKien) if (s.loai === 'co' && (s.lyDo === 'chay' || s.lyDo.startsWith('thuaHang'))) { if (s.den !== tt.thang) throw new Error('trả nhầm đội'); that[s.tu] = (that[s.tu] || 0) + s.co; }
  // Cỏ trước và sau nước cuối: phần chênh của đội thua phải đúng bằng khoản trả (cộng các khoản khác trong cùng nước, ví dụ đá).
  const khac = [0, 1, 2, 3].map((d) => suKien.filter((s) => s.loai === 'co' && !(s.lyDo === 'chay' || s.lyDo.startsWith('thuaHang'))).reduce((a, s) => a + (s.den === d ? s.co : 0) - (s.tu === d ? s.co : 0), 0));
  const tongThu = Object.values(mong).reduce((a, x) => a + x, 0);
  const duKien = [0, 1, 2, 3].map((d) => ttTruoc.co[d] + khac[d] + (d === tt.thang ? tongThu : -(mong[d] || 0)));
  const nChay = Object.values(mong).filter((x) => x >= 20).length;
  thongKe.chay[nChay]++;
  if (tt.co.reduce((a, x) => a + x, 0) !== 1200) thongKe.tongKhac1200++;
  if (JSON.stringify(mong) !== JSON.stringify(that) || JSON.stringify(duKien) !== JSON.stringify(tt.co)) {
    thongKe.sai++;
    if (thongKe.sai <= 5) console.log('LỆCH', nhan, JSON.stringify({ ngua: tt.ngua, thang: tt.thang, mong, that, duKien, co: tt.co }));
  }
}

// 1. Ván người chơi
for (const f of arg('file', 'tri_thuc/van_nguoi_choi/xuat_2026-12-02.json,tri_thuc/van_nguoi_choi/xuat_2026-12-07.json').split(',')) {
  const j = JSON.parse(fs.readFileSync(f, 'utf8'));
  for (const v of j.van.filter((x) => x.ketQua)) {
    const L = luatTheoPhienBan(v.phienBanLuat);
    const { cacBuoc, cuoi } = phatLaiBanGhi(v);
    const b = cacBuoc.at(-1);
    kiem(b.tt, b.g, b.ds[b.i], L, v.id);
    if (JSON.stringify(cuoi.co) !== JSON.stringify(v.ketQua.co)) { thongKe.sai++; console.log('LỆCH cỏ ghi trong ván', v.id, cuoi.co, v.ketQua.co); }
  }
}
console.log('Ván người chơi:', JSON.stringify(thongKe));
const nguoi = { ...thongKe, chay: thongKe.chay.slice() };

// 2. Ván máy tự chơi (v006), nhiều ván để gặp đủ trường hợp cháy 1, 2, 3 đội và hoà.
const may = JSON.parse(fs.readFileSync('tri_thuc/may_choi/v006.json', 'utf8'));
const chon = taoChonNuocMay(may);
const soVan = +arg('van', 50000);
Object.assign(thongKe, { van: 0, sai: 0, chay: [0, 0, 0, 0], tongKhac1200: 0 });
for (let k = 0; k < soVan; k++) {
  const xx = new XucXacSeed(777000 + k);
  let tt = { ngua: [[-1, -1, -1, -1], [-1, -1, -1, -1], [-1, -1, -1, -1], [-1, -1, -1, -1]], co: [300, 300, 300, 300], thau: null, luot: k % 4, thang: null };
  while (tt.thang === null) {
    const g = xx.gieo();
    const ds = nuocHopLe(tt, g);
    const i = ds.length === 1 ? 0 : chon(tt, g, ds);
    if (apDung(tt, g, ds[i]).tt.thang !== null) kiem(tt, g, ds[i], undefined, 'may' + k);
    tt = apDung(tt, g, ds[i]).tt;
  }
}
console.log(`Ván máy tự chơi (${soVan}):`, JSON.stringify(thongKe));
process.exitCode = nguoi.sai || thongKe.sai ? 1 : 0;
