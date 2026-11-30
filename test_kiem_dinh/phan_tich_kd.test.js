// Kiểm định giai đoạn 2: bộ phân tích. KĐ2-01 và KĐ2-02 đã sửa ở commit baee177, test đã thành bắt buộc.
import test from 'node:test';
import assert from 'node:assert/strict';
import { taoVanMoi, nuocHopLe, apDung, saoChep } from '../src/engine.js';
import { XucXacSeed } from '../src/rng.js';
import { MAY_V001, taoChonNuoc } from '../src/may.js';
import { khaNangBiDa } from '../src/rui_ro.js';
import { phanTich, chenhGiua } from '../src/phan_tich.js';
import { giaiThich } from '../src/giai_thich.js';
import { ruiRoMoPhong } from './rui_ro_mc.js';

function the(ngua, luot = 0) {
  const t = taoVanMoi(luot);
  ngua.forEach((a, d) => a.forEach((p, h) => (t.ngua[d][h] = p)));
  return t;
}

// Thế cờ lấy từ ván chơi ngẫu nhiên, ngay sau khi Đỏ hết lượt.
const THE_18 = [[61, 15, 0, -1], [61, 35, 17, 60], [61, 45, 35, -1], [61, 59, 57, 6]];
const THE_16 = [[61, 22, 4, -1], [38, 60, 32, -1], [57, 51, 56, -1], [58, 27, 6, -1]];

test('KĐ2 Rủi ro theo từng đội (theoDoi, theo đúng thứ tự đi) khớp mô phỏng độc lập, sai lệch trong mức nhiễu', () => {
  for (const ngua of [THE_18, THE_16]) {
    const tt = the(ngua, 1);
    const a = khaNangBiDa(tt, 0);
    const b = ruiRoMoPhong(tt, 0, 12000, 5);
    for (const r of a) {
      const m = b.find((x) => x.ngua === r.ngua);
      for (const e of [1, 2, 3]) assert.ok(Math.abs(r.theoDoi[e] - m.noiTiep[e]) < 0.015, `ngựa ${r.ngua} đội ${e}: ${r.theoDoi[e]} so với ${m.noiTiep[e]}`);
    }
  }
});

test('KĐ2-01 Rủi ro gộp 3 đội phải tính đúng thứ tự đi (đội trước làm đổi thế cờ đội sau)', () => {
  // Đỏ ngựa ở ô 15: bản cũ báo 17,1%, mô phỏng 3 đội đi nối tiếp cho khoảng 13,3–13,7%.
  const tt = the(THE_18, 1);
  const a = khaNangBiDa(tt, 0).find((r) => r.ngua === 1);
  const b = ruiRoMoPhong(tt, 0, 20000, 9).find((r) => r.ngua === 1);
  assert.ok(Math.abs(a.tong - b.tong) < 0.01 + a.saiSoToiDa, `rui_ro ${a.tong.toFixed(4)}, thật ${b.tong.toFixed(4)}`);
});

test('KĐ2-02 Nước còn được gieo tiếp thì không được báo "ở lượt sau bị đá x%" như thể địch đi ngay', () => {
  // Đỏ ở tâm, gieo 1-1, nước tốt nhất là ra quân rồi gieo tiếp.
  const tt = the([[55, 10, 5, -1], [40, 30, -1, -1], [3, -1, -1, -1], [28, -1, -1, -1]]);
  const g = [1, 1];
  const { ds, soLieu, bang } = phanTich(tt, g, { soVan: 300, seed: 3 });
  const sauNuoc = ds.map((n) => apDung(tt, g, n));
  const tot = bang[0];
  assert.equal(sauNuoc[tot.chiSo].tt.luot, 0, 'nước tốt nhất phải là nước được gieo tiếp');
  const ruiRo = { [tot.chiSo]: khaNangBiDa(sauNuoc[tot.chiSo].tt, 0) };
  const gt = giaiThich({ bang, chenh: (i, k) => chenhGiua(soLieu, i, k), sauNuoc, ruiRo, doi: 0 });
  const dong = gt.chiTiet.find((s) => s.includes('Sau nước này, ở lượt sau'));
  assert.ok(!dong || /gieo tiếp/.test(dong), dong);
});

test('KĐ2 Lời giải thích không có xác suất thắng, sai số, khoảng tin cậy; có lợi thế bằng cỏ, ngắn hạn', () => {
  const ca = [
    { ngua: [[52, 20], [30], [8], []], g: [4, 5] },
    { ngua: [[24, 12], [4], [], []], g: [2, 3] },
    { ngua: [[55, 10, 5], [40, 30], [3], [28]], g: [1, 1] },
  ];
  for (const { ngua, g } of ca) {
    const tt = the(ngua);
    const { ds, soLieu, bang } = phanTich(tt, g, { soVan: 200, seed: 11 });
    const sauNuoc = ds.map((n) => apDung(tt, g, n));
    const ruiRo = {};
    for (const x of bang.slice(0, 2)) ruiRo[x.chiSo] = khaNangBiDa(sauNuoc[x.chiSo].tt, 0);
    const gt = giaiThich({ bang, chenh: (i, k) => chenhGiua(soLieu, i, k), sauNuoc, ruiRo, doi: 0 });
    const chu = [gt.tomTat, ...gt.chiTiet].join('\n');
    assert.ok(!/sai số|tin cậy|xác suất thắng|tỉ lệ thắng|±/i.test(chu), chu);
    assert.ok(/cỏ/.test(gt.tomTat) || /ngang nhau/.test(gt.tomTat), gt.tomTat);
    assert.ok(chu.includes('Ngắn hạn:'), chu);
    for (const x of bang.slice(1)) assert.ok(chu.includes(x.ngangVoiTot ? 'gần như ngang nhau' : 'Hơn "'), chu);
  }
});

test('KĐ2 Cỏ kỳ vọng khớp ước lượng độc lập (xúc xắc khác hẳn, mỗi nước chạy riêng)', () => {
  const tt = the([[52, 20], [30], [8], []]);
  const g = [4, 5];
  const { ds, bang } = phanTich(tt, g, { soVan: 600, seed: 1 });
  const chon = taoChonNuoc(MAY_V001);
  for (const x of bang) {
    let s = 0, s2 = 0;
    const n = 600;
    for (let j = 0; j < n; j++) {
      let t = apDung(tt, g, ds[x.chiSo]).tt;
      const xx = new XucXacSeed(0x5000000 + j * 7919 + x.chiSo);
      while (t.thang === null) {
        const gg = xx.gieo();
        const d2 = nuocHopLe(t, gg);
        t = apDung(t, gg, d2[d2.length === 1 ? 0 : chon(t, gg, d2)]).tt;
      }
      s += t.co[0];
      s2 += t.co[0] ** 2;
    }
    const m = s / n, se = 1.96 * Math.sqrt((s2 / n - m * m) / n);
    assert.ok(Math.abs(m - x.coKyVong) < 1.5 * Math.hypot(se, x.saiSo), `nước ${x.chiSo}: ${x.coKyVong} so với ${m}`);
  }
});

test('KĐ2-03 Kho tri thức: khác vân tay mã thì kết quả cũ lỗi thời, làm lại từ 0, không trộn', async () => {
  const { banGhiMoi, phanKetQua } = await import('../src/tri_thuc.js');
  const { moPhongNuoc, gopSoLieu } = await import('../src/phan_tich.js');
  const tt = the([[10, 30], [40], [], []]);
  const g = [2, 2];
  const ds = nuocHopLe(tt, g);
  const bg = banGhiMoi(tt, g);
  const kq = phanKetQua(bg, ds, 'v001', { vanTay: 'aaaa' });
  gopSoLieu(kq.soLieu, moPhongNuoc(tt, g, ds, { seed: kq.seed, tu: 0, den: 20 }));
  assert.equal(phanKetQua(bg, ds, 'v001', { vanTay: 'aaaa' }).soLieu.n, 20); // cùng vân tay: cộng dồn tiếp
  const kq2 = phanKetQua(bg, ds, 'v001', { vanTay: 'bbbb' });
  assert.equal(kq2.soLieu.n, 0);
  assert.equal(kq.loiThoi, true);
  assert.ok(Object.values(bg.ketQua).some((v) => v.vanTay === 'aaaa' && v.loiThoi)); // kết quả cũ vẫn giữ lại
});

test('KĐ2 Ngưỡng ngang nhau 0,5 cỏ (chủ dự án chốt 30/11): chênh dưới 0,5 luôn là ngang nhau dù sai số nhỏ', async () => {
  const { tongHop } = await import('../src/phan_tich.js');
  // 2 nước, 1000 ván, nước 1 luôn hơn nước 0 đúng 0,4 cỏ (sai số chênh = 0).
  const sl = { n: 1000, tong: [300000, 300400], tongBP: [300 * 300 * 1000, 300.4 * 300.4 * 1000], hieuBP: [[0, 160], [160, 0]], thang: [0, 0], khoan: [[0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0]] };
  const bang = tongHop(sl, [{ loai: 'raQuan', ngua: 0 }, { loai: 'raQuan', ngua: 1 }]);
  assert.equal(bang[1].ngangVoiTot, true);
  sl.tong[1] = 300600; sl.hieuBP = [[0, 360], [360, 0]]; sl.tongBP[1] = 300.6 * 300.6 * 1000;
  assert.equal(tongHop(sl, [{ loai: 'raQuan', ngua: 0 }, { loai: 'raQuan', ngua: 1 }])[1].ngangVoiTot, false);
});
