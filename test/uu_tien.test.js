// Mục IV của file luật Word: thứ tự ưu tiên bắt buộc.
import test from 'node:test';
import assert from 'node:assert/strict';
import { the, nuoc, tomTat, di, dich, DO, XANH, VANG, LUC, CHUONG, nac } from './troGiup.js';

test('IV.1 Có ngựa địch cách 7 ô, gieo 1+6 thì bắt buộc đá, không được ra quân', () => {
  const tt = the({ ngua: { [DO]: [10], [XANH]: [dich(XANH, 17)] } });
  assert.deepEqual(tomTat(nuoc(tt, [1, 6])), ['da:0:10>17']);
  const { tt: sau } = di(tt, [1, 6], 'da:0:10>17');
  assert.equal(sau.ngua[XANH][0], CHUONG);
  assert.deepEqual(sau.co, [301, 299, 300, 300]);
});

test('IV.1 Bắt buộc đá hết: ngựa 1 cách địch 4 ô, ngựa 2 cách địch 8 ô, gieo 4-4 thì đi cả 2 ngựa', () => {
  const tt = the({ ngua: { [DO]: [10, 20], [XANH]: [dich(XANH, 14)], [VANG]: [dich(VANG, 28)] } });
  const ds = nuoc(tt, [4, 4]);
  assert.equal(ds.length, 1);
  assert.equal(ds[0].soCon, 2);
  const { tt: sau } = di(tt, [4, 4], tomTat(ds)[0]);
  assert.deepEqual(sau.ngua[DO].slice(0, 2), [14, 28]);
  assert.deepEqual(sau.co, [304, 298, 298, 300]);
});

test('IV.1 Đá dây chuyền với số thường: mỗi bước nối đúng bằng tổng', () => {
  const tt = the({ ngua: { [DO]: [10], [XANH]: [dich(XANH, 17), dich(XANH, 24)], [VANG]: [dich(VANG, 30)] } });
  const ds = nuoc(tt, [3, 4]);
  assert.deepEqual(tomTat(ds), ['da:0:10>17,0:17>24']); // 24 -> 31 trống, Vàng ở 30 không đúng tầm
  assert.deepEqual(di(tt, [3, 4], tomTat(ds)[0]).tt.co, [302, 298, 300, 300]);
});

test('IV.1 Đá dây chuyền với đôi: mỗi bước dùng nửa hoặc cả tổng, xen kẽ tuỳ ý (5-5 nối 5 hoặc 10)', () => {
  const tt = the({ ngua: { [DO]: [3], [XANH]: [dich(XANH, 8), dich(XANH, 18)], [LUC]: [dich(LUC, 23)] } });
  const ds = nuoc(tt, [5, 5]);
  assert.deepEqual(tomTat(ds), ['da:0:3>8,0:8>18,0:18>23']);
});

test('IV.1 Ra quân đá: gieo 5-5, địch ở ô ra quân, con 2 cách 5 ô, con 3 cách con 2 thêm 10 ô', () => {
  const tt = the({ ngua: { [XANH]: [dich(XANH, 0), dich(XANH, 5), dich(XANH, 15)] } });
  const ds = nuoc(tt, [5, 5]);
  assert.deepEqual(tomTat(ds), [`da:0:${CHUONG}>0,0:0>5,0:5>15`]);
  const { tt: sau } = di(tt, [5, 5], tomTat(ds)[0]);
  // Ví dụ mục V.1: gieo 5-5 đá 3 con của cùng một đội thì đội đó mất 6 cỏ.
  assert.deepEqual(sau.co, [306, 294, 300, 300]);
  assert.deepEqual(sau.ngua[XANH].slice(0, 3), [CHUONG, CHUONG, CHUONG]);
});

test('IV.1 Ô ra quân trống mà địch cách 5 ô, gieo 5-5 thì chỉ được ra quân, không được đá', () => {
  const tt = the({ ngua: { [XANH]: [dich(XANH, 5)] } });
  assert.deepEqual(tomTat(nuoc(tt, [5, 5])), ['raQuan:0']);
});

test('IV.1 Đôi được dùng một nửa để đá: gieo 3-3, địch cách 3 ô thì đi 3 và đá', () => {
  const tt = the({ ngua: { [DO]: [10], [XANH]: [dich(XANH, 13)] } });
  assert.deepEqual(tomTat(nuoc(tt, [3, 3])), ['da:0:10>13']);
  assert.deepEqual(di(tt, [3, 3], 'da:0:10>13').tt.co, [302, 298, 300, 300]);
});

test('IV.1 Không được đá ngựa mình', () => {
  const tt = the({ ngua: { [DO]: [10, 13] } });
  assert.ok(nuoc(tt, [3, 3]).every((n) => n.loai !== 'da'));
});

test('IV.1 Buộc đá đứng trên buộc ra quân và buộc đi hết', () => {
  // Có địch 3 ô phía trước ô ra quân (sẽ buộc ra quân) nhưng có nước đá thì phải đá.
  const tt = the({ ngua: { [DO]: [10], [XANH]: [dich(XANH, 16)], [VANG]: [dich(VANG, 3)] } });
  assert.deepEqual(tomTat(nuoc(tt, [3, 3])), ['da:0:10>16']);
});

test('Xác nhận 30/11: gieo số thường mà nhiều ngựa cùng cách địch đúng tổng thì tất cả cùng đá, đá xong hết lượt', () => {
  const tt = the({ ngua: { [DO]: [10, 30], [XANH]: [dich(XANH, 17)], [VANG]: [dich(VANG, 37)] } });
  const ds = nuoc(tt, [2, 5]);
  assert.equal(ds.length, 1);
  assert.equal(ds[0].soCon, 2);
  const { tt: sau } = di(tt, [2, 5], tomTat(ds)[0]);
  assert.deepEqual(sau.co, [302, 299, 299, 300]);
  assert.equal(sau.luot, XANH);
});

test('Xác nhận 30/11: gieo 4-4 đá liên tiếp các ngựa cách 4 hoặc 8 ô, đá xong vẫn gieo tiếp', () => {
  const tt = the({ ngua: { [DO]: [10], [XANH]: [dich(XANH, 14), dich(XANH, 22)], [VANG]: [dich(VANG, 26)] } });
  const ds = nuoc(tt, [4, 4]);
  assert.deepEqual(tomTat(ds), ['da:0:10>14,0:14>22,0:22>26']);
  const { tt: sau } = di(tt, [4, 4], tomTat(ds)[0]);
  assert.deepEqual(sau.co, [306, 296, 298, 300]);
  assert.equal(sau.luot, DO);
});

test('Xác nhận 30/11: gieo số thường chỉ đá đúng tổng, ngựa cách nửa tổng thì không đá được', () => {
  const tt = the({ ngua: { [DO]: [10], [XANH]: [dich(XANH, 13)] } });
  assert.ok(nuoc(tt, [1, 2]).some((n) => n.loai === 'da'));
  assert.ok(nuoc(tt, [2, 4]).every((n) => n.loai !== 'da')); // tổng 6, địch cách 3
});

test('IV.2 (xác nhận 30/11) Buộc ra quân xét các ô PHÍA TRƯỚC ô ra quân: địch cách 2 ô phía trước thì bắt buộc ra quân', () => {
  const tt = the({ ngua: { [DO]: [30], [XANH]: [dich(XANH, 2)] } });
  assert.deepEqual(tomTat(nuoc(tt, [1, 6])), ['raQuan:1']);
});

test('IV.2 (xác nhận 30/11) Địch ở SAU LƯNG ô ra quân thì không buộc ra quân', () => {
  const tt = the({ ngua: { [DO]: [20], [XANH]: [dich(XANH, 56 - 2)] } });
  assert.deepEqual(tomTat(nuoc(tt, [2, 2])), ['di:0:20>24', 'raQuan:1']);
});

test('IV.2 Địch cách ô ra quân 11 ô, ngựa mình cách 6 ô (đứng chắn giữa) thì không bắt buộc ra quân', () => {
  const tt = the({ ngua: { [DO]: [6, 30], [XANH]: [dich(XANH, 11)] } });
  assert.deepEqual(tomTat(nuoc(tt, [1, 6])), ['di:1:30>37', 'raQuan:2']);
});

test('IV.2 Nhưng nếu có địch cách ô ra quân 2 ô (trước ngựa mình) thì bắt buộc ra quân', () => {
  const tt = the({ ngua: { [DO]: [6, 30], [XANH]: [dich(XANH, 11)], [VANG]: [dich(VANG, 2)] } });
  assert.deepEqual(tomTat(nuoc(tt, [1, 6])), ['raQuan:2']);
});

test('IV.2 Buộc ra quân chỉ xét tầm 12 ô: địch cách 13 ô thì không buộc, cách 12 ô thì buộc', () => {
  const tt = the({ ngua: { [DO]: [20], [XANH]: [dich(XANH, 13)] } });
  assert.deepEqual(tomTat(nuoc(tt, [2, 2])), ['di:0:20>24', 'raQuan:1']);
  const tt2 = the({ ngua: { [DO]: [20], [XANH]: [dich(XANH, 12)] } });
  assert.deepEqual(tomTat(nuoc(tt2, [2, 2])), ['raQuan:1']);
});

test('IV.2 Buộc ra quân thì không được nhích trong chuồng bằng đôi (mục III.5)', () => {
  const tt = the({ ngua: { [DO]: [nac(2)], [XANH]: [dich(XANH, 8)] } });
  assert.deepEqual(tomTat(nuoc(tt, [5, 5])), ['raQuan:1']);
  const tt2 = the({ ngua: { [DO]: [nac(2)] } });
  assert.deepEqual(tomTat(nuoc(tt2, [5, 5])), [`nhich:0:${nac(2)}>${nac(3)}`, 'raQuan:1']);
});

test('IV.3 Gieo đôi mà không đá được thì phải đi đủ tổng (3-3 đi 6) hoặc ra quân', () => {
  const tt = the({ ngua: { [DO]: [10] } });
  assert.deepEqual(tomTat(nuoc(tt, [3, 3])), ['di:0:10>16', 'raQuan:1']);
});

test('IV.4 Không bị buộc gì thì chọn tự do, kể cả nhích trong chuồng bằng đôi', () => {
  const tt = the({ ngua: { [DO]: [10, nac(2)] } });
  assert.deepEqual(tomTat(nuoc(tt, [4, 4])), ['di:0:10>18', `nhich:1:${nac(2)}>${nac(3)}`, 'raQuan:2']);
});
