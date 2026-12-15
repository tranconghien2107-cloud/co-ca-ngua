// Tiếng hí theo nước đi (anh Hiền yêu cầu 10/12/2026), kiểm bằng các nước đi thật của engine.
import test from 'node:test';
import assert from 'node:assert/strict';
import { the, di, dich, DO, XANH, VANG, LUC, nac } from './troGiup.js';
import { tiengHiCuaNuoc } from '../src/am_thanh_nuoc.js';
import { nuocHopLe, apDung } from '../src/engine.js';
import { XucXacSeed } from '../src/rng.js';
import { taoChonNuoc } from '../src/may.js';
import { VanChoi } from '../web/dieu_khien.js';

function hi(tt, g, moTa) {
  const ds = nuocHopLe(tt, g);
  const kq = di(tt, g, moTa);
  const nuoc = ds.find((n) => JSON.stringify(apDung(tt, g, n).tt) === JSON.stringify(kq.tt));
  return tiengHiCuaNuoc(g, nuoc, kq.suKien);
}

test('ra quân: hí 1 tiếng', () => {
  const tt = the({ ngua: { [DO]: [] } });
  const ds = nuocHopLe(tt, [1, 6]);
  const n = ds.find((x) => x.loai === 'raQuan');
  assert.equal(tiengHiCuaNuoc([1, 6], n, apDung(tt, [1, 6], n).suKien), 'mot');
});

test('đá 1 con bằng số thường: hí 1 tiếng', () => {
  const tt = the({ ngua: { [DO]: [10], [XANH]: [dich(XANH, 17)] } });
  assert.equal(hi(tt, [2, 5], 'da:0:10>17'), 'mot');
});

test('đá bằng đôi, đá bằng 6-6, đá nối 2 con: hí 2 tiếng', () => {
  assert.equal(hi(the({ ngua: { [DO]: [10], [XANH]: [dich(XANH, 13)] } }), [3, 3], 'da:0:10>13'), 'hai');
  assert.equal(hi(the({ ngua: { [DO]: [10], [XANH]: [dich(XANH, 22)] } }), [6, 6], 'da:0:10>22'), 'hai');
  assert.equal(hi(the({ ngua: { [DO]: [10], [XANH]: [dich(XANH, 13)], [VANG]: [dich(VANG, 16)] } }), [3, 3], 'da:0:10>13,0:13>16'), 'hai');
});

test('lên Thầu: hí vang mạnh 2 hồi', () => {
  assert.equal(hi(the({ ngua: { [DO]: [50] } }), [5, 6], 'di:0:50>61'), 'manh2');
});

test('lên thẳng mốc 5: hí vang mạnh 1 hồi; nhích lên mốc 5: hí 2 tiếng', () => {
  assert.equal(hi(the({ ngua: { [DO]: [nac(6), 52], [XANH]: [nac(6)] }, thau: XANH }), [2, 6], 'di:1:52>60'), 'manh1');
  assert.equal(hi(the({ ngua: { [DO]: [nac(6), nac(4)], [XANH]: [nac(6), nac(5)] }, thau: XANH }), [2, 3], 'nhich:1:59>60'), 'hai');
});

test('chốt mốc 3 thắng ván: hí vang mạnh 2 hồi', () => {
  const tt = the({
    ngua: { [DO]: [nac(6), nac(5), nac(4), nac(2)], [XANH]: [nac(6), 40], [VANG]: [30], [LUC]: [nac(6), 20] },
    thau: XANH,
  });
  assert.equal(hi(tt, [1, 2], 'nhich:3:57>58'), 'manh2');
});

test('sập chuồng: hí ngắn trầm', () => {
  assert.equal(hi(the({ ngua: { [DO]: [54] } }), [1, 1], 'di:0:54>56'), 'buon');
});

test('đi thường không đổi cỏ: không hí', () => {
  assert.equal(hi(the({ ngua: { [DO]: [10] } }), [2, 5], 'di:0:10>17'), null);
});

test('mọi nước có đổi cỏ hoặc ra quân đều có tiếng (500 ván máy)', () => {
  const chon = taoChonNuoc();
  let soNuoc = 0;
  for (let s = 1; s <= 500; s++) {
    const v = new VanChoi({ vaiTro: ['may', 'may', 'may', 'may'], xucXac: new XucXacSeed(s) });
    while (!v.ketThuc) {
      v.gieo();
      const i = v.ds.length === 1 ? 0 : chon(v.tt, v.g, v.ds);
      const g = v.g, nuoc = v.ds[i];
      const { suKien } = v.di(i);
      if (suKien.some((x) => x.loai === 'co') || nuoc.loai === 'raQuan') {
        soNuoc++;
        assert.ok(tiengHiCuaNuoc(g, nuoc, suKien), `ván ${s}: nước ${nuoc.loai} đổi cỏ mà không có tiếng`);
      }
    }
  }
  assert.ok(soNuoc > 1000);
});
