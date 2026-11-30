// Giai đoạn 3: phần logic của giao diện (không cần trình duyệt).
import test from 'node:test';
import assert from 'node:assert/strict';
import { O_DUONG, oNac, gocChuong, CO_CHUONG, toaDo, viTriTuO, O_GIUA } from '../web/ban_co.js';

test('Bàn cờ: 56 ô đường vòng khác nhau, ô liền nhau thì sát nhau (kể cả ô góc), đi ngược chiều kim đồng hồ', () => {
  assert.equal(O_DUONG.length, 56);
  assert.equal(new Set(O_DUONG.map((o) => o.join(','))).size, 56);
  for (let i = 0; i < 56; i++) {
    const [a, b] = O_DUONG[i], [c, d] = O_DUONG[(i + 1) % 56];
    assert.ok(Math.max(Math.abs(a - c), Math.abs(b - d)) === 1, `ô ${i} và ${i + 1}`);
  }
  // Từ nhánh trên đi sang nhánh trái rồi nhánh dưới: ngược chiều kim đồng hồ trên màn hình.
  assert.deepEqual(O_DUONG[0], [0, 6]);
  assert.deepEqual(O_DUONG[13], [7, 0]);
  assert.deepEqual(O_DUONG[27], [14, 7]);
});

test('Bàn cờ: tâm mỗi đội là ô đầu nhánh, nấc 1 sát tâm, nấc 6 sát ô giữa; chuồng không đè lên đường hay nấc', () => {
  const daDung = new Set(O_DUONG.map((o) => o.join(',')));
  for (let d = 0; d < 4; d++) {
    const tam = toaDo(d, 55);
    const nac1 = oNac(d, 1), nac6 = oNac(d, 6);
    assert.equal(Math.abs(tam[0] - nac1[0]) + Math.abs(tam[1] - nac1[1]), 1, `đội ${d} tâm sát nấc 1`);
    assert.equal(Math.abs(O_GIUA[0] - nac6[0]) + Math.abs(O_GIUA[1] - nac6[1]), 1, `đội ${d} nấc 6 sát giữa`);
    for (let k = 1; k <= 6; k++) {
      const o = oNac(d, k).join(',');
      assert.ok(!daDung.has(o));
      daDung.add(o);
    }
    const [gh, gc] = gocChuong(d);
    for (let h = gh; h < gh + CO_CHUONG; h++) for (let c = gc; c < gc + CO_CHUONG; c++) assert.ok(!daDung.has(`${h},${c}`), `chuồng đội ${d}`);
    // Ô ra quân nằm gần chuồng xuất phát của đội (cách một dải ô trống).
    const [rh, rc] = toaDo(d, 0);
    const kc = Math.max(Math.max(gh - rh, rh - (gh + CO_CHUONG - 1), 0), Math.max(gc - rc, rc - (gc + CO_CHUONG - 1), 0));
    assert.ok(kc <= 2, `đội ${d} ô ra quân gần chuồng`);
  }
});

test('Bàn cờ: đổi ô trên màn hình ra vị trí của đội và ngược lại', () => {
  for (let d = 0; d < 4; d++) {
    for (let p = 0; p <= 61; p++) {
      const [h, c] = toaDo(d, p);
      assert.equal(viTriTuO(d, h, c), p, `đội ${d} vị trí ${p}`);
    }
    const [h, c] = toaDo(d, -1, 2);
    assert.equal(viTriTuO(d, h, c), -1);
  }
  assert.equal(viTriTuO(0, 7, 7), null);
});

import { VanChoi, phatLaiBanGhi, nguaCuaNuoc } from '../web/dieu_khien.js';
import { XucXacSeed } from '../src/rng.js';
import { taoChonNuoc } from '../src/may.js';
import { docMaTheCo, maTheCo } from '../src/the_co.js';

function choiHet(van, chon) {
  for (let k = 0; k < 1_000_000 && !van.ketThuc; k++) {
    van.gieo();
    van.di(van.ds.length === 1 ? 0 : chon(van.tt, van.g, van.ds));
  }
}

test('Chơi (3.A): ván 4 máy chơi đến hết, nhật ký có từng nước, bản ghi phát lại ra đúng thế cờ cuối', () => {
  const van = new VanChoi({ vaiTro: ['may', 'may', 'may', 'may'], xucXac: new XucXacSeed(42) });
  choiHet(van, taoChonNuoc());
  assert.ok(van.ketThuc);
  const ghi = van.banGhi();
  assert.equal(ghi.ketQua.thang, van.tt.thang);
  assert.ok(van.nhatKy.length > ghi.buoc.length);
  assert.match(van.nhatKy.at(-1), /thắng ván/);
  const { cuoi, cacBuoc } = phatLaiBanGhi(JSON.parse(JSON.stringify(ghi)));
  assert.equal(cacBuoc.length, ghi.buoc.length);
  assert.deepEqual(cuoi, van.tt);
});

test('Chơi (3.A): hoàn tác chỉ có ở chế độ tập, trở về lúc vừa gieo xong và bản ghi bỏ nước đó', () => {
  const thuong = new VanChoi({ vaiTro: ['nguoi', 'may', 'may', 'may'], xucXac: new XucXacSeed(1) });
  thuong.gieo();
  thuong.di(0);
  assert.throws(() => thuong.hoanTac(), /chế độ tự chơi tập/);
  const tap = new VanChoi({ vaiTro: ['nguoi', 'may', 'may', 'may'], xucXac: new XucXacSeed(1), tap: true });
  const truoc = JSON.stringify(tap.tt);
  const g = tap.gieo().length && tap.g.slice();
  const dongTruoc = tap.nhatKy.length;
  tap.di(0);
  assert.ok(tap.hoanTac());
  assert.equal(JSON.stringify(tap.tt), truoc);
  assert.deepEqual(tap.g, g);
  assert.equal(tap.nhatKy.length, dongTruoc);
  assert.equal(tap.ghi.buoc.length, 0);
});

test('Chơi tiếp từ thế cờ đã sắp: dùng cú gieo chọn sẵn, ngựa đánh số lại theo mã, phát lại đúng', () => {
  const ma = '0x-rL00V00090000000-300,300,300,300';
  const van = new VanChoi({ vaiTro: ['nguoi', 'may', 'may', 'may'], xucXac: new XucXacSeed(3), theCo: docMaTheCo(ma) });
  assert.equal(van.banGhi().theCoDau, ma);
  const ds = van.gieo([4, 5]);
  const i = ds.findIndex((n) => n.den === 61);
  assert.deepEqual(nguaCuaNuoc(ds[i], 0), [[0, 0]]);
  van.di(i);
  assert.equal(van.tt.thau, 0);
  assert.match(van.nhatKy.at(-1), /lên Thầu/);
  assert.deepEqual(phatLaiBanGhi(van.banGhi()).cuoi, van.tt);
  assert.equal(maTheCo(phatLaiBanGhi(van.banGhi()).cacBuoc[0].tt), ma);
});
