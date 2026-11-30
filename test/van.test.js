// Bắt đầu ván, xúc xắc, chạy ván đầy đủ, phát lại nhật ký.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chonNguoiDiTruoc, kiemTraBatBien } from '../src/engine.js';
import { XucXacThat, XucXacSeed } from '../src/rng.js';
import { choiVan, phatLai } from '../src/van.js';

const xucXacGia = (ds) => ({ i: 0, gieo() { return ds[this.i++]; } });

test('II. Tổng cao nhất đi trước: 5-4 = 9 thắng 3-3 = 6', () => {
  const r = chonNguoiDiTruoc(xucXacGia([[3, 3], [5, 4], [1, 2], [2, 2]]));
  assert.equal(r.doi, 1);
});

test('II. Nhiều người cùng tổng cao nhất thì chỉ những người hoà gieo lại', () => {
  const r = chonNguoiDiTruoc(xucXacGia([[6, 6], [1, 1], [6, 6], [2, 3], [1, 2], [3, 4]]));
  assert.equal(r.doi, 2);
  assert.deepEqual(r.lich[1].map((x) => x.doi), [0, 2]);
});

test('Xúc xắc thật (crypto) cho 1..6 đều nhau', () => {
  const x = new XucXacThat();
  const dem = Array(7).fill(0);
  const n = 120000;
  for (let i = 0; i < n; i++) dem[x.mat()]++;
  assert.equal(dem[0], 0);
  const kyVong = n / 6;
  const chi2 = dem.slice(1).reduce((s, c) => s + (c - kyVong) ** 2 / kyVong, 0);
  assert.ok(chi2 < 25, `chi2 = ${chi2}`); // 5 bậc tự do, ngưỡng p ~ 0,0001
});

test('Xúc xắc có seed: cùng seed cho cùng dãy, khác seed khác dãy, phân bố đều', () => {
  const a = new XucXacSeed(42), b = new XucXacSeed(42), c = new XucXacSeed(43);
  const da = Array.from({ length: 50 }, () => a.mat());
  assert.deepEqual(da, Array.from({ length: 50 }, () => b.mat()));
  assert.notDeepEqual(da, Array.from({ length: 50 }, () => c.mat()));
  const d = new XucXacSeed(7);
  const dem = Array(7).fill(0);
  for (let i = 0; i < 120000; i++) dem[d.mat()]++;
  const kv = 20000;
  assert.ok(dem.slice(1).reduce((s, x) => s + (x - kv) ** 2 / kv, 0) < 25);
  // checkpoint: lưu rồi khôi phục cho cùng dãy tiếp theo
  const e = new XucXacSeed(9);
  e.mat();
  const f = XucXacSeed.tuTrangThai(e.luuTrangThai());
  assert.deepEqual(Array.from({ length: 20 }, () => e.mat()), Array.from({ length: 20 }, () => f.mat()));
});

test('Chạy 300 ván ngẫu nhiên có kiểm tra bất biến sau từng nước, phát lại nhật ký ra đúng thế cuối', () => {
  for (let s = 1; s <= 300; s++) {
    const xx = new XucXacSeed(s);
    const chon = new XucXacSeed(s + 1000000);
    const { tt, nhatKy } = choiVan({ xucXac: xx, chonNuoc: (t, g, ds) => chon.nguyen(ds.length), kiemTra: true, gioiHanGieo: 200000 });
    assert.notEqual(tt.thang, null);
    kiemTraBatBien(tt);
    assert.deepEqual(phatLai(nhatKy), tt);
  }
});
