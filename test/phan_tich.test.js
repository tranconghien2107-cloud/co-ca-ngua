// Giai đoạn 2: bộ phân tích nước đi (YEU_CAU.md mục 2, 3.C, 3.C.1, 4).
import test from 'node:test';
import assert from 'node:assert/strict';
import { the, dich, DO, XANH, VANG, LUC, nac } from './troGiup.js';
import { nuocHopLe, apDung, saoChep, taoVanMoi, CHUONG } from '../src/engine.js';
import { XucXacSeed } from '../src/rng.js';
import { KHA_NANG_DA_MOT_LAN, taoChonNuoc } from '../src/may.js';
import { phanTich, moPhongNuoc, gopSoLieu, tongHop, choiTiep, chenhGiua, KHOAN } from '../src/phan_tich.js';
import { khaNangBiDa } from '../src/rui_ro.js';
import { giaiThich, moTaNuoc, yeuToTheCo } from '../src/giai_thich.js';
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

test('Rủi ro (KĐ2-01): 3 đội địch đi nối tiếp đúng thứ tự, kết quả duyệt chính xác khớp với mô phỏng 40.000 lần', () => {
  const tt = the({ luot: XANH, ngua: { [DO]: [30, 10, 0], [XANH]: [dich(XANH, 24), dich(XANH, 2)], [VANG]: [dich(VANG, 22)], [LUC]: [dich(LUC, 50)] } });
  const r = khaNangBiDa(tt, DO);
  const chon = taoChonNuoc();
  const N = 40000;
  const trung = [0, 0, 0];
  for (let j = 0; j < N; j++) {
    const x = new XucXacSeed(j + 1);
    let s = saoChep(tt);
    for (const e of [XANH, VANG, LUC]) {
      s.luot = e;
      for (let lan = 0; s.luot === e && s.thang === null && lan < 5; lan++) {
        const g = x.gieo();
        const ds = nuocHopLe(s, g);
        s = apDung(s, g, ds[ds.length === 1 ? 0 : chon(s, g, ds)]).tt;
      }
      if (s.thang !== null) break;
    }
    for (let h = 0; h < 3; h++) if (s.ngua[DO][h] === CHUONG) trung[h]++;
  }
  for (const x of r) {
    const mc = trung[x.ngua] / N;
    assert.ok(Math.abs(mc - x.tong) < 0.006 + x.saiSoToiDa, `ngựa ${x.ngua}: chính xác ${x.tong}, mô phỏng ${mc}`);
    assert.ok(Math.abs(x.theoDoi.reduce((a, b) => a + b, 0) - x.tong) < 1e-12);
  }
  assert.ok(r[0].saiSoToiDa <= 0.011);
});

test('Rủi ro (KĐ2-02): nước còn được gieo tiếp thì tính cả các lần gieo tiếp của mình trước khi địch đi', () => {
  // Ngựa Đỏ đứng ở ô ra quân của Xanh. Nếu Đỏ còn gieo tiếp thì ngựa thường chạy khỏi đó trước khi Xanh đi.
  const tt = the({ luot: XANH, ngua: { [DO]: [14] } });
  const ketThucLuot = khaNangBiDa(tt, DO)[0].tong;
  const conGieo = khaNangBiDa({ ...tt, luot: DO }, DO)[0].tong;
  assert.ok(conGieo < ketThucLuot, `${conGieo} < ${ketThucLuot}`);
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

test('Chủ dự án chốt 30/11: chênh dưới 0,5 cỏ thì luôn là "ngang nhau", dù sai số nhỏ', () => {
  const sl = { n: 1000, tong: [300400, 300000], tongBP: [0, 0], hieuBP: [[0, 160.01], [160.01, 0]], thang: [0, 0], khoan: [Array(6).fill(0), Array(6).fill(0)] };
  const ds = [{ loai: 'raQuan', ngua: 3 }, { loai: 'di', ngua: 0, tu: 5, den: 7 }];
  const bang = tongHop(sl, ds); // chênh 0,4 cỏ, sai số khoảng 0,0x
  assert.ok(bang[1].saiSoChenh < 0.1);
  assert.equal(bang[1].ngangVoiTot, true);
  const sl2 = { ...sl, tong: [300600, 300000], hieuBP: [[0, 360.01], [360.01, 0]] }; // chênh 0,6 cỏ
  assert.equal(tongHop(sl2, ds)[1].ngangVoiTot, false);
});

test('KĐ2-04 Yếu tố khác: số ngựa địch phía sau trong 12 ô, tầm ra quân của địch, đội sắp Thầu', () => {
  // Xanh ở ô 9 (theo bước của Đỏ) đã gần tâm Xanh, không đi tới ô 18 được nên không tính. Lục ở ô 7 thì tính, nhưng bị ngựa 3 ở ô 15 chắn.
  const tt = the({ ngua: { [DO]: [52, 18, 15], [XANH]: [dich(XANH, 9)], [VANG]: [dich(VANG, 44), dich(VANG, 30)], [LUC]: [dich(LUC, 7)] } });
  const ds = yeuToTheCo(tt, DO);
  const chu = ds.join(' | ');
  assert.match(chu, /Ngựa 1 \(ô 52\): phía sau trong 12 ô có 1 ngựa địch đá tới được: Vàng cách 8 ô\./);
  assert.match(chu, /Ngựa 2 \(ô 18\): phía sau trong 12 ô không có ngựa địch nào đá tới được; còn Lục cách 11 ô \(bị ngựa 3 của mình chắn/);
  // Ngựa 3 ở ô 15 cách ô ra quân Xanh (ô 14 của Đỏ) 1 ô, Xanh còn quân trong chuồng.
  assert.match(chu, /Ngựa 3 đứng cách ô ra quân của Xanh 1 ô/);
  assert.match(chu, /Ván chưa có Thầu\. Đội có ngựa đủ gần để lên thẳng nấc 6: mình \(cách nấc 6 là 9 bước\), Xanh \(cách nấc 6 là 10 bước\)\./);
});

test('KĐ2-10: ngựa địch phía sau bị ngựa khác chắn thì ghi rõ là không đá thẳng tới được', () => {
  const ds = yeuToTheCo(the({ ngua: { [DO]: [20, 15], [VANG]: [dich(VANG, 10)] } }), DO);
  assert.equal(ds[0], 'Ngựa 1 (ô 20): phía sau trong 12 ô không có ngựa địch nào đá tới được; còn Vàng cách 10 ô (bị ngựa 2 của mình chắn, không đá thẳng tới được).');
  assert.equal(ds[1], 'Ngựa 2 (ô 15): phía sau trong 12 ô có 1 ngựa địch đá tới được: Vàng cách 5 ô.');
});

test('Mô tả nước bằng lời', () => {
  assert.equal(moTaNuoc({ loai: 'raQuan', ngua: 2 }), 'Ra quân ngựa 3');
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
  const kq = phanKetQua(bg, ds, 'v001', { vanTay: 'abc' });
  for (let lan = 0; lan < 2; lan++) {
    const tu = kq.soLieu.n;
    congDon(bg, kq, moPhongNuoc(tt, g, ds, { seed: kq.seed, tu, den: tu + 30 }), ds);
  }
  assert.deepEqual(kq.soLieu, moPhongNuoc(tt, g, ds, { seed: kq.seed, tu: 0, den: 60 }));
  assert.equal(bg.lichSu.length, 2);
  assert.equal(bg.lichSu[1].soVanCongDon, 60);
  // KĐ2-03: cùng luật nhưng mã máy chơi hoặc cách tính đổi (khác vân tay) thì không cộng dồn vào số cũ.
  const kq3 = phanKetQua(bg, ds, 'v001', { vanTay: 'xyz' });
  assert.notEqual(kq3, kq);
  assert.equal(kq.loiThoi, true);
  assert.equal(kq3.soLieu.n, 0);
  const kq2 = phanKetQua(bg, ds, 'v001', { L: { phienBan: '9.9.9' }, vanTay: 'xyz' });
  assert.notEqual(kq2, kq3);
  assert.equal(kq3.loiThoi, true);
  assert.equal(kq2.soLieu.n, 0);
});

test('KĐ6-01: vân tay mã dùng một danh sách chung cho máy tính và web, có đủ mọi file mà máy phân tích dùng', async () => {
  const fs = await import('node:fs');
  const { FILE_VAN_TAY } = await import('../src/tri_thuc.js');
  // Hai nơi tính vân tay đều lấy danh sách từ src/tri_thuc.js, không tự khai báo riêng.
  for (const f of ['scripts/phan_tich.js', 'web/phan_tich_nen.js']) {
    const chu = fs.readFileSync(f, 'utf8');
    assert.match(chu, /import \{[^}]*FILE_VAN_TAY[^}]*\} from '\.\.\/src\/tri_thuc\.js'/, f);
    assert.doesNotMatch(chu, /const FILE_VAN_TAY/, f);
  }
  // Mọi file src/ mà phép phân tích (src/phan_tich.js) và máy chơi (src/may_mo_rong.js) nạp, trực tiếp hay gián tiếp.
  const daThay = new Set();
  const duyet = (f) => {
    if (daThay.has(f)) return;
    daThay.add(f);
    for (const m of fs.readFileSync(f, 'utf8').matchAll(/from '\.\/([\w.]+\.js)'/g)) duyet('src/' + m[1]);
  };
  duyet('src/phan_tich.js');
  duyet('src/may_mo_rong.js');
  for (const f of daThay) assert.ok(FILE_VAN_TAY.includes(f), `thiếu ${f} trong FILE_VAN_TAY`);
});
