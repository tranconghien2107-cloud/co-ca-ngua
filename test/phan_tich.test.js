// Giai đoạn 2: bộ phân tích nước đi (YEU_CAU.md mục 2, 3.C, 3.C.1, 4).
import test from 'node:test';
import assert from 'node:assert/strict';
import { the, dich, DO, XANH, VANG, LUC, nac } from './troGiup.js';
import { nuocHopLe, apDung, saoChep, taoVanMoi, CHUONG } from '../src/engine.js';
import { XucXacSeed } from '../src/rng.js';
import { KHA_NANG_DA_MOT_LAN, taoChonNuoc } from '../src/may.js';
import { phanTich, moPhongNuoc, gopSoLieu, tongHop, choiTiep, chenhGiua, KHOAN } from '../src/phan_tich.js';
import { khaNangBiDa } from '../src/rui_ro.js';
import { giaiThich, moTaNuoc } from '../src/giai_thich.js';
import { maTheCo, docMaTheCo } from '../src/the_co.js';
import { banGhiMoi, phanKetQua, congDon } from '../src/tri_thuc.js';

test('Mục 5: bảng khả năng một ngựa địch đá trúng trong một lần gieo khớp bảng tham khảo', () => {
  const bang = [2.8, 5.6, 8.3, 11.1, 13.9, 16.7, 16.7, 13.9, 11.1, 8.3, 5.6, 2.8];
  for (let d = 1; d <= 12; d++) assert.equal(+(KHA_NANG_DA_MOT_LAN[d] * 100).toFixed(1), bang[d - 1], `cách ${d}`);
});

test('Mã thế cờ: mã hoá rồi đọc lại ra đúng thế cờ, các ngựa cùng đội đổi chỗ vẫn cùng mã', () => {
  const tt = the({ luot: VANG, thau: XANH, ngua: { [DO]: [CHUONG, 30, nac(3)], [XANH]: [nac(6), 12] }, co: [310, 318, 290, 282] });
  const ma = maTheCo(tt);
  assert.equal(maTheCo(docMaTheCo(ma)), ma);
  const doiCho = the({ luot: VANG, thau: XANH, ngua: { [DO]: [nac(3), CHUONG, 30], [XANH]: [12, nac(6)] }, co: [310, 318, 290, 282] });
  assert.equal(maTheCo(doiCho), ma);
  assert.equal(maTheCo(taoVanMoi(0)), '0x-0000000000000000-300,300,300,300');
});

test('Rủi ro (chính xác): ngựa đứng ở ô ra quân của đội chỉ có ngựa trong chuồng thì bị đá đúng 8/36 (gieo đôi hoặc 1-6 là ra quân đá)', () => {
  const tt = the({ luot: XANH, ngua: { [DO]: [14] } }); // ô 14 của Đỏ là ô ra quân của Xanh
  const [r] = khaNangBiDa(tt, DO);
  assert.ok(Math.abs(r.theoDoi[XANH] - 8 / 36) < 1e-12, String(r.theoDoi[XANH]));
  // Vàng, Lục ra quân xa hơn nhiều, chỉ tới được khi gieo tiếp nhiều lần liền: rất nhỏ.
  assert.ok(r.theoDoi[VANG] < 0.001);
  assert.ok(r.theoDoi[LUC] < 0.001);
});

test('Rủi ro: ngựa trong chuồng đích không bị tính; địch không còn ngựa nào ngoài đường hay trong chuồng xuất phát thì khả năng bằng 0', () => {
  const ve = [nac(1), nac(2), nac(3), nac(4)];
  const r = khaNangBiDa(the({ ngua: { [DO]: [20, nac(4)], [XANH]: ve, [VANG]: ve, [LUC]: ve } }), DO);
  assert.equal(r.length, 1);
  assert.equal(r[0].tong, 0);
});

test('Rủi ro: kết quả duyệt chính xác khớp với mô phỏng 40.000 lần (có gieo tiếp, đá nối, ra quân)', () => {
  const tt = the({ ngua: { [DO]: [30, 10, 0], [XANH]: [dich(XANH, 24), dich(XANH, 2)], [VANG]: [dich(VANG, 22)] } });
  const r = khaNangBiDa(tt, DO);
  const chon = taoChonNuoc();
  const N = 40000;
  const trung = [0, 0, 0];
  for (let j = 0; j < N; j++) {
    const x = new XucXacSeed(j + 1);
    let s = { ...saoChep(tt), luot: XANH };
    for (let lan = 0; s.luot === XANH && s.thang === null && lan < 5; lan++) {
      const g = x.gieo();
      const ds = nuocHopLe(s, g);
      s = apDung(s, g, ds[ds.length === 1 ? 0 : chon(s, g, ds)]).tt;
    }
    for (let h = 0; h < 3; h++) if (s.ngua[DO][h] === CHUONG) trung[h]++;
  }
  for (const x of r) {
    const mc = trung[x.ngua] / N;
    assert.ok(Math.abs(mc - x.theoDoi[XANH]) < 0.01, `ngựa ${x.ngua}: chính xác ${x.theoDoi[XANH]}, mô phỏng ${mc}`);
  }
});

test('Mô phỏng: các khoản cỏ cộng lại đúng bằng cỏ cuối ván trừ cỏ hiện tại', () => {
  const tt = the({ ngua: { [DO]: [40, 12], [XANH]: [dich(XANH, 20)] } });
  const { tt: cuoi, khoan } = choiTiep(saoChep(tt), DO, new XucXacSeed(7), taoChonNuoc());
  assert.equal(khoan.length, KHOAN.length);
  assert.equal(khoan.reduce((a, b) => a + b, 0), cuoi.co[DO] - tt.co[DO]);
});

test('Phân tích: lên Thầu tốt hơn rõ rệt so với đi con khác (chênh lớn hơn sai số)', () => {
  const tt = the({ ngua: { [DO]: [52, 20], [XANH]: [30], [VANG]: [8] } });
  const { bang } = phanTich(tt, [4, 5], { soVan: 300, seed: 11 });
  assert.equal(bang[0].nuoc.den, nac(6));
  assert.ok(-bang[1].chenhSoVoiTot > 10, String(bang[1].chenhSoVoiTot));
  assert.equal(bang[1].ngangVoiTot, false);
});

test('Phân tích: cùng seed thì cùng kết quả; chia đợt rồi gộp bằng chạy một lần', () => {
  const tt = the({ ngua: { [DO]: [10, 30], [XANH]: [dich(XANH, 40)] } });
  const g = [2, 2];
  const ds = nuocHopLe(tt, g);
  const mot = moPhongNuoc(tt, g, ds, { seed: 5, tu: 0, den: 40 });
  const hai = gopSoLieu(moPhongNuoc(tt, g, ds, { seed: 5, tu: 0, den: 25 }), moPhongNuoc(tt, g, ds, { seed: 5, tu: 25, den: 40 }));
  assert.deepEqual(hai, mot);
  assert.deepEqual(phanTich(tt, g, { soVan: 20, seed: 3 }).bang, phanTich(tt, g, { soVan: 20, seed: 3 }).bang);
});

test('Phân tích: hai nước chênh nhỏ hơn sai số thì là "ngang nhau"', () => {
  // Số liệu dựng tay: nước 0 và 1 chênh 0,1 cỏ nhưng dao động lớn; nước 2 kém rõ.
  const sl = { n: 4, tong: [1204, 1203.6, 1160], tongBP: [0, 0, 0], hieuBP: [[0, 40, 500], [40, 0, 500], [500, 500, 0]], thang: [0, 0, 0], khoan: [Array(6).fill(0), Array(6).fill(0), Array(6).fill(0)] };
  const ds = [{ loai: 'raQuan', ngua: 3 }, { loai: 'di', ngua: 0, tu: 5, den: 7 }, { loai: 'di', ngua: 1, tu: 9, den: 11 }];
  const bang = tongHop(sl, ds);
  assert.equal(bang[0].chiSo, 0);
  assert.equal(bang[1].ngangVoiTot, true);
  assert.equal(bang[2].ngangVoiTot, false);
  assert.equal(chenhGiua(sl, 0, 1).ngang, true);
});

test('Mục 3.C.1: lời giải thích ghi lợi thế bằng cỏ, có ngắn hạn và dài hạn, không hiện xác suất thắng hay sai số', () => {
  const tt = the({ ngua: { [DO]: [52, 20], [XANH]: [30], [VANG]: [8] } });
  const g = [4, 5];
  const { ds, bang, soLieu } = phanTich(tt, g, { soVan: 200, seed: 2 });
  const sauNuoc = ds.map((n) => apDung(tt, g, n));
  const ruiRo = {};
  for (const x of bang) ruiRo[x.chiSo] = khaNangBiDa(sauNuoc[x.chiSo].tt, DO);
  const gt = giaiThich({ bang, chenh: (i, k) => chenhGiua(soLieu, i, k), sauNuoc, ruiRo, doi: DO });
  const chu = [gt.tomTat, ...gt.chiTiet].join('\n');
  assert.match(gt.tomTat, /^Nên đi ngựa 1 từ ô 52 lên nấc 6: lợi hơn nước tốt thứ hai khoảng \+\d/);
  assert.match(chu, /Ngắn hạn:/);
  assert.match(chu, /lên Thầu, thu 18 cỏ/);
  assert.match(chu, /Dài hạn/);
  assert.doesNotMatch(chu, /xác suất thắng|sai số|khoảng tin cậy/i);
});

test('Mô tả nước bằng lời', () => {
  assert.equal(moTaNuoc({ loai: 'raQuan', ngua: 2 }), 'Ra quân (ngựa 3)');
  assert.equal(moTaNuoc({ loai: 'di', ngua: 0, tu: 55, den: nac(2) }), 'Đi ngựa 1 từ tâm lên nấc 2');
  assert.equal(moTaNuoc({ loai: 'nhich', ngua: 1, tu: nac(4), den: nac(5) }), 'Nhích ngựa 2 từ nấc 4 lên nấc 5');
  assert.equal(
    moTaNuoc({ loai: 'da', soCon: 2, buoc: [{ ngua: 0, tu: 10, den: 14, biDa: { doi: 1, ngua: 0 } }, { ngua: 0, tu: 14, den: 22, biDa: { doi: 2, ngua: 0 } }] }),
    'Đá 2 con: ngựa 1 đá Xanh ở ô 14, ngựa 1 đá Vàng ở ô 22'
  );
});

test('Mục 4.2: tri thức cộng dồn tiếp chỉ số mô phỏng, hai lần 30 ván bằng một lần 60 ván; đổi luật thì kết quả cũ lỗi thời', () => {
  const tt = the({ ngua: { [DO]: [10, 30], [XANH]: [dich(XANH, 40)] } });
  const g = [2, 2];
  const ds = nuocHopLe(tt, g);
  const bg = banGhiMoi(tt, g);
  const kq = phanKetQua(bg, ds, 'v001');
  for (let lan = 0; lan < 2; lan++) {
    const tu = kq.soLieu.n;
    congDon(bg, kq, moPhongNuoc(tt, g, ds, { seed: kq.seed, tu, den: tu + 30 }), ds);
  }
  assert.deepEqual(kq.soLieu, moPhongNuoc(tt, g, ds, { seed: kq.seed, tu: 0, den: 60 }));
  assert.equal(bg.lichSu.length, 2);
  assert.equal(bg.lichSu[1].soVanCongDon, 60);
  const kq2 = phanKetQua(bg, ds, 'v001', { phienBan: '9.9.9' });
  assert.notEqual(kq2, kq);
  assert.equal(kq.loiThoi, true);
  assert.equal(kq2.soLieu.n, 0);
});
