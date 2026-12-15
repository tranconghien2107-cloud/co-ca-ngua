// Chữ hiệu ứng cỏ (anh Hiền yêu cầu 09/12/2026), kiểm bằng các nước đi thật của engine.
import test from 'node:test';
import assert from 'node:assert/strict';
import { the, di, dich, DO, XANH, VANG, LUC, CHUONG, nac } from './troGiup.js';
import { hieuUngCuaNuoc, chuDa, nhanThua } from '../src/hieu_ung_co.js';
import { nuocHopLe, apDung } from '../src/engine.js';

/** Đi nước theo mô tả và trả về các hiệu ứng. */
function hu(tt, g, moTa) {
  const ds = nuocHopLe(tt, g);
  const kq = di(tt, g, moTa);
  const nuoc = ds.find((n) => JSON.stringify(apDung(tt, g, n).tt) === JSON.stringify(kq.tt));
  return hieuUngCuaNuoc(g, nuoc, kq.suKien, tt.luot);
}

test('chuDa theo cú gieo', () => {
  assert.equal(chuDa([2, 5]), 'Đá x 1');
  assert.equal(chuDa([1, 6]), 'Đá x 1');
  assert.equal(chuDa([3, 3]), 'Đá cặp x 2');
  assert.equal(chuDa([1, 1]), 'Đá cặp mạnh x 4');
  assert.equal(chuDa([6, 6]), 'Đá cặp mạnh x 4');
});

test('đá 1 con bằng số thường: Đá x 1, 2 giây', () => {
  const tt = the({ ngua: { [DO]: [10], [XANH]: [dich(XANH, 17)] } });
  const ds = hu(tt, [2, 5], 'da:0:10>17');
  assert.deepEqual(ds.map((x) => [x.chu, x.ms, x.phaoHoa]), [['Đá x 1', 2000, false]]);
});

test('đá nối 2 con bằng đôi 3-3: Đá cặp x 2 x 2', () => {
  const tt = the({ ngua: { [DO]: [10], [XANH]: [dich(XANH, 13)], [VANG]: [dich(VANG, 16)] } });
  const ds = hu(tt, [3, 3], 'da:0:10>13,0:13>16');
  assert.equal(ds[0].chu, 'Đá cặp x 2 x 2');
});

test('đá bằng 6-6: Đá cặp mạnh x 4', () => {
  const tt = the({ ngua: { [DO]: [10], [XANH]: [dich(XANH, 22)] } });
  assert.equal(hu(tt, [6, 6], 'da:0:10>22')[0].chu, 'Đá cặp mạnh x 4');
});

test('Thầu 1 quân: chữ, 3 giây, pháo hoa', () => {
  const tt = the({ ngua: { [DO]: [50] } });
  const ds = hu(tt, [5, 6], 'di:0:50>61');
  assert.deepEqual(ds.map((x) => [x.loai, x.chu, x.ms, x.phaoHoa]), [['thau', 'Thầu 1 quân 12 x 3', 3000, true]]);
});

test('Thầu thường khi còn ngựa khác trên sân', () => {
  const tt = the({ ngua: { [DO]: [50, 5] } });
  assert.equal(hu(tt, [5, 6], 'di:0:50>61')[0].chu, 'Thầu thường 6 x 3');
});

test('Sập chuồng – 6', () => {
  const tt = the({ ngua: { [DO]: [54] } });
  const ds = hu(tt, [1, 1], 'di:0:54>56');
  assert.deepEqual(ds.map((x) => x.chu), ['Sập chuồng – 6']);
});

test('lên thẳng mốc 5, 3 đội chưa có mốc 5 phải trả: Lên thẳng x 3 x 3', () => {
  const tt = the({ ngua: { [DO]: [nac(6), 52], [XANH]: [nac(6)] }, thau: XANH });
  assert.deepEqual(hu(tt, [2, 6], 'di:1:52>60').map((x) => x.chu), ['Lên thẳng x 3 x 3']);
});

test('nhích lên mốc 5, 2 đội phải trả: Lên thường x 2 x 2', () => {
  const tt = the({ ngua: { [DO]: [nac(6), nac(4)], [XANH]: [nac(6), nac(5)] }, thau: XANH });
  assert.deepEqual(hu(tt, [2, 3], 'nhich:1:59>60').map((x) => x.chu), ['Lên thường x 2 x 2']);
});

test('người lên mốc cuối cùng: Lên thường x 2 x 0', () => {
  const tt = the({ ngua: { [DO]: [nac(6), nac(4)], [XANH]: [nac(6), nac(5)], [VANG]: [nac(6), nac(5)], [LUC]: [nac(6), nac(5)] }, thau: XANH });
  assert.deepEqual(hu(tt, [2, 3], 'nhich:1:59>60').map((x) => x.chu), ['Lên thường x 2 x 0']);
});

test('kết thúc ván: Thưởng thắng, 5 giây, pháo hoa, nhãn từng đội thua', () => {
  const tt = the({
    ngua: { [DO]: [nac(6), nac(5), nac(4), nac(2)], [XANH]: [nac(6), 40], [VANG]: [30], [LUC]: [nac(6), 20] },
    thau: XANH,
  });
  const ds = hu(tt, [1, 2], 'nhich:3:57>58');
  assert.equal(ds.length, 1);
  const kt = ds[0];
  assert.equal(kt.loai, 'ketThuc');
  assert.equal(kt.ms, 5000);
  assert.equal(kt.phaoHoa, true);
  // Vàng cháy trả 20; Xanh (ngựa 2 ở ô 40) hơn Lục (ô 20): Xanh trả 6, Lục trả 8. Đỏ thu 34.
  assert.equal(kt.chu, 'Thưởng thắng + 34');
  assert.deepEqual(kt.nhanDoi, { [XANH]: 'Thua nhất – 6 cỏ', [LUC]: 'Thua nhì – 8 cỏ', [VANG]: 'Thua cháy – 20' });
});

test('nhãn thua: cuối, cháy 3 nhà, hoà', () => {
  assert.equal(nhanThua({ co: 10, chay: false }), 'Thua cuối – 10 cỏ');
  assert.equal(nhanThua({ co: 40, chay: true }), 'Thua cháy 3 nhà – 40');
  assert.equal(nhanThua({ co: 8, chay: false }), 'Thua nhì – 8 cỏ');
});

test('nước không đổi cỏ thì không có hiệu ứng', () => {
  const tt = the({ ngua: { [DO]: [10] } });
  assert.deepEqual(hu(tt, [2, 5], 'di:0:10>17'), []);
});
