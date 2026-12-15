// Giai đoạn 3: phần logic của giao diện (không cần trình duyệt).
import test from 'node:test';
import assert from 'node:assert/strict';
import { O_DUONG, oNac, gocChuong, CO_CHUONG, toaDo, viTriTuO, O_GIUA } from '../web/ban_co.js';

test('Bàn cờ: 56 ô đường vòng khác nhau, ô liền nhau thì sát cạnh nhau (rẽ vuông góc, không đi chéo), đi ngược chiều kim đồng hồ', () => {
  assert.equal(O_DUONG.length, 56);
  assert.equal(new Set(O_DUONG.map((o) => o.join(','))).size, 56);
  for (let i = 0; i < 56; i++) {
    const [a, b] = O_DUONG[i], [c, d] = O_DUONG[(i + 1) % 56];
    assert.equal(Math.abs(a - c) + Math.abs(b - d), 1, `ô ${i} và ${i + 1}`);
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
    // Ô ra quân nằm sát chuồng xuất phát của đội.
    const [rh, rc] = toaDo(d, 0);
    const kc = Math.max(Math.max(gh - rh, rh - (gh + CO_CHUONG - 1), 0), Math.max(gc - rc, rc - (gc + CO_CHUONG - 1), 0));
    assert.ok(kc <= 1, `đội ${d} ô ra quân sát chuồng`);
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

import { LichTuDong } from '../web/tu_dong.js';

/** Đồng hồ giả: chạy hết các hẹn giờ theo thời gian. */
function dongHoGia() {
  let bay = 0, so = 0;
  const hang = new Map();
  return {
    hen: (f, ms) => { hang.set(++so, { f, luc: bay + ms }); return so; },
    huy: (id) => hang.delete(id),
    toi(ms) {
      const dich = bay + ms;
      for (;;) {
        let tot = null;
        for (const [id, x] of hang) if (x.luc <= dich && (!tot || x.luc < tot[1].luc)) tot = [id, x];
        if (!tot) break;
        hang.delete(tot[0]);
        bay = tot[1].luc;
        tot[1].f();
      }
      bay = dich;
    },
  };
}

function taoLich(van, caiDat) {
  const dh = dongHoGia();
  const lich = new LichTuDong({ chonMay: taoChonNuoc(), caiDat: () => ({ tocDo: 700, tuGieo: false, tuDiMotNuoc: true, dangChoi: true, ...caiDat }), hen: dh.hen, huy: dh.huy });
  return { dh, lich };
}

test('KĐ3-01: người chơi với 3 máy, người không bấm gì thì máy không gieo hộ, không đi hộ', () => {
  // Thế cờ của kiểm định: Xanh đi trước, Đỏ có 2 ngựa trên đường.
  const tt = { ngua: [[10, 20, -1, -1], [5, -1, -1, -1], [-1, -1, -1, -1], [-1, -1, -1, -1]], co: [300, 300, 300, 300], thau: null, luot: 1, thang: null };
  for (let seed = 1; seed <= 30; seed++) {
    const van = new VanChoi({ vaiTro: ['nguoi', 'may', 'may', 'may'], xucXac: new XucXacSeed(seed), theCo: tt });
    const { dh, lich } = taoLich(van);
    lich.datVan(van);
    lich.tiep();
    dh.toi(60_000);
    assert.equal(van.tt.luot, 0, `seed ${seed}: đến lượt Đỏ`);
    assert.equal(van.g, null, `seed ${seed}: không ai gieo hộ Đỏ`);
    assert.ok(van.ghi.buoc.every(([doi]) => doi !== 0), `seed ${seed}: không có nước nào của Đỏ`);
    // Người bấm Gieo: có từ 2 nước trở lên thì máy không chọn hộ.
    const ds = lich.nguoiGieo();
    dh.toi(60_000);
    if (ds.length > 1) {
      assert.ok(van.g, `seed ${seed}: vẫn chờ người chọn`);
      assert.ok(van.ghi.buoc.every(([doi]) => doi !== 0));
    }
  }
});

test('KĐ3-01: hẹn giờ của lượt máy cũ không chạy sau khi đổi tab, ván mới hoặc hoàn tác', () => {
  const van = new VanChoi({ vaiTro: ['may', 'may', 'may', 'may'], xucXac: new XucXacSeed(9) });
  const cd = { dangChoi: true };
  const { dh, lich } = taoLich(van, cd);
  lich.caiDat = () => ({ tocDo: 700, tuGieo: false, tuDiMotNuoc: true, ...cd });
  lich.datVan(van);
  lich.tiep();
  dh.toi(5000);
  const daDi = van.ghi.buoc.length;
  assert.ok(daDi > 0);
  cd.dangChoi = false; // sang tab khác
  dh.toi(60_000);
  assert.equal(van.ghi.buoc.length, daDi);
  lich.datVan(null); // bỏ ván
  cd.dangChoi = true;
  dh.toi(60_000);
  assert.equal(van.ghi.buoc.length, daDi);
});

test('Tự gieo cho người chỉ gieo, chỉ tự đi khi đúng một nước', () => {
  for (let seed = 1; seed <= 30; seed++) {
    const van = new VanChoi({ vaiTro: ['nguoi', 'nguoi', 'nguoi', 'nguoi'], xucXac: new XucXacSeed(seed) });
    const { dh, lich } = taoLich(van, { tuGieo: true, tuDiMotNuoc: true });
    lich.datVan(van);
    lich.tiep();
    dh.toi(120_000);
    // Dừng lại đúng ở lần gieo có từ 2 nước trở lên, chờ người chọn.
    assert.ok(van.g && van.ds.length > 1, `seed ${seed}`);
    for (const [doi, a, b, i] of van.ghi.buoc) assert.equal(i, 0);
  }
});

test('Anh Hiền chốt 01/12: ngựa đánh số theo độ xa (ngựa 1 xa nhất, quân chưa ra ở cuối), kể cả sau khi bị đá; bản ghi vẫn phát lại đúng', () => {
  const van = new VanChoi({ vaiTro: ['may', 'may', 'may', 'may'], xucXac: new XucXacSeed(11) });
  const chon = taoChonNuoc();
  let soLanBiDa = 0;
  for (let k = 0; k < 1_000_000 && !van.ketThuc; k++) {
    van.gieo();
    const { suKien } = van.di(van.ds.length === 1 ? 0 : chon(van.tt, van.g, van.ds));
    if (suKien.some((s) => s.loai === 'da')) soLanBiDa++;
    for (const a of van.tt.ngua) assert.deepEqual(a, a.slice().sort((x, y) => y - x));
  }
  assert.ok(soLanBiDa > 0);
  assert.deepEqual(phatLaiBanGhi(JSON.parse(JSON.stringify(van.banGhi()))).cuoi, van.tt);
});

test('Máy mạnh (02/12): máy chọn nước trả Promise vẫn đi đúng lượt; người không bị đi hộ; vai trò may_manh là máy', async () => {
  const van = new VanChoi({ vaiTro: ['may_manh', 'may', 'nguoi', 'may_manh'], xucXac: new XucXacSeed(21) });
  assert.equal(van.laMay(0), true);
  assert.equal(van.laMay(2), false);
  const dh = dongHoGia();
  const chonNhanh = taoChonNuoc();
  const lich = new LichTuDong({
    chonMay: (tt, g, ds, vai) => (vai === 'may_manh' ? Promise.resolve(chonNhanh(tt, g, ds)) : chonNhanh(tt, g, ds)),
    caiDat: () => ({ tocDo: 700, tuGieo: false, tuDiMotNuoc: false, dangChoi: true }),
    hen: dh.hen,
    huy: dh.huy,
  });
  lich.datVan(van);
  lich.tiep();
  for (let k = 0; k < 400 && !(van.tt.luot === 2 && !van.g); k++) {
    dh.toi(5000);
    await new Promise((r) => setImmediate(r));
  }
  assert.equal(van.tt.luot, 2, 'dừng ở lượt người (Vàng)');
  assert.ok(van.ghi.buoc.length > 0);
  assert.ok(van.ghi.buoc.every(([doi]) => doi !== 2));
});

test('KĐ5-01: xem lại ván luật 1.1.0 dùng đúng luật lúc chơi (ở tâm gieo 2-2, dùng một nửa lên nấc 2)', async () => {
  const { luatTheoPhienBan, LUAT: luatNay } = await import('../src/luat.config.js');
  const { nuocHopLe: hopLe, apDung: ad, TAM: tam, taoVanMoi: vanMoi } = await import('../src/engine.js');
  const { maTheCo: ma } = await import('../src/the_co.js');
  const L11 = luatTheoPhienBan('1.1.0');
  assert.equal(L11.phienBan, '1.1.0');
  assert.equal(L11.nuaVaoChuongChiKhiKhongVaoHet, false);
  assert.equal(luatTheoPhienBan(undefined), luatNay);
  assert.throws(() => luatTheoPhienBan('1.0.0'));
  const tt = vanMoi(0);
  tt.ngua[0] = [tam, 30, -1, -1];
  const ds11 = hopLe(tt, [2, 2], L11);
  const i = ds11.findIndex((n) => n.loai !== 'da' && n.tu === tam && n.den === tam + 2 && n.motNua);
  assert.ok(i >= 0, 'luật 1.1.0 có nước dùng một nửa từ tâm lên nấc 2');
  assert.ok(!hopLe(tt, [2, 2]).some((n) => n.tu === tam && n.den === tam + 2 && n.motNua), 'luật 1.2.0 bỏ nước này');
  const ghi = { phienBanLuat: '1.1.0', theCoDau: ma(tt), gieoDiTruoc: [], diTruoc: 0, buoc: [[0, 2, 2, i]], sapXep: false };
  const { cacBuoc, cuoi } = phatLaiBanGhi(ghi);
  assert.equal(cacBuoc.length, 1);
  assert.deepEqual(cuoi.ngua, ad(tt, [2, 2], ds11[i], L11).tt.ngua);
});

test('Hiệu ứng cỏ (15/12/2026): máy chỉ gieo lượt kế tiếp sau khi hiệu ứng của nước trước chạy xong', async () => {
  const van = new VanChoi({ vaiTro: ['may', 'may', 'may', 'may'], xucXac: new XucXacSeed(7) });
  const dh = dongHoGia();
  let mo = null;
  let soLanHieuUng = 0;
  const lich = new LichTuDong({
    chonMay: taoChonNuoc(),
    caiDat: () => ({ tocDo: 700, tuGieo: false, tuDiMotNuoc: false, dangChoi: true }),
    hen: dh.hen,
    huy: dh.huy,
    sauKhiDi: (v, kq) => {
      soLanHieuUng++;
      assert.ok(kq.nuoc && kq.g && kq.doi !== undefined, 'kết quả nước có cú gieo, nước đi và đội');
      return new Promise((r) => { mo = r; });
    },
  });
  lich.datVan(van);
  lich.tiep();
  for (let k = 0; k < 20 && soLanHieuUng === 0; k++) dh.toi(1000);
  assert.equal(soLanHieuUng, 1);
  const buoc = van.ghi.buoc.length;
  dh.toi(60_000);
  assert.equal(van.ghi.buoc.length, buoc, 'chưa xong hiệu ứng thì không đi tiếp');
  assert.equal(van.g, null, 'chưa xong hiệu ứng thì không gieo tiếp');
  mo();
  await new Promise((r) => setImmediate(r));
  for (let k = 0; k < 20 && soLanHieuUng === 1; k++) dh.toi(1000);
  assert.equal(soLanHieuUng, 2, 'xong hiệu ứng thì máy chơi tiếp');
});
