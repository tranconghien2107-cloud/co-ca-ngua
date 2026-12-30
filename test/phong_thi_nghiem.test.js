// Giai đoạn 4: phòng thí nghiệm (giải đấu máy, yếu tố chiến thuật, máy mô phỏng người, kết luận giả thuyết).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { the, dich, DO, XANH, nac } from './troGiup.js';
import { nuocHopLe, apDung, saoChep } from '../src/engine.js';
import { MAY_V001, diemNuoc, dacTrung, mucNguy, taoChonNuoc } from '../src/may.js';
import { dauBan, ketQuaMay, banThu } from '../src/giai_dau.js';
import { layDuKien, hocTrongSo, tiLeTrung } from '../src/may_nguoi.js';
import { VanChoi, phatLaiBanGhi } from '../web/dieu_khien.js';
import { XucXacSeed } from '../src/rng.js';

const docMayFile = (ten) => JSON.parse(fs.readFileSync(new URL(`../tri_thuc/may_choi/${ten}.json`, import.meta.url), 'utf8'));

test('Máy v001 vẫn chấm điểm đúng công thức cũ sau khi thêm yếu tố mới', () => {
  const x = new XucXacSeed(5);
  let tt = the({ ngua: { [DO]: [0, 20, -1, -1], [XANH]: [dich(XANH, 15), dich(XANH, 40)] } });
  for (let k = 0; k < 300 && tt.thang === null; k++) {
    const g = x.gieo();
    const ds = nuocHopLe(tt, g);
    for (const n of ds) {
      const sau = apDung(tt, g, n).tt;
      const truoc = tt.ngua[tt.luot], s = sau.ngua[tt.luot];
      let tien = 0, ra = 0, vao = 0;
      for (let h = 0; h < 4; h++) {
        if (s[h] === truoc[h]) continue;
        if (truoc[h] === -1 && s[h] >= 0) ra++;
        else if (s[h] > truoc[h]) tien += s[h] - truoc[h];
        if (s[h] > 55 && truoc[h] <= 55) vao++;
      }
      const w = MAY_V001.trongSo;
      const f = dacTrung(tt, sau, tt.luot, { chanChuong: 1 });
      const cu = w.co * (sau.co[tt.luot] - tt.co[tt.luot]) + w.tien * tien + w.raQuan * ra + w.vaoChuong * vao - w.nguy * mucNguy(sau.ngua, tt.luot) + w.chanChuong * f.chanChuong;
      assert.equal(diemNuoc(tt, sau, tt.luot), cu);
    }
    tt = apDung(tt, g, ds[0]).tt;
  }
});

test('Yếu tố mở chuồng: đi con ở ô ra quân khi còn quân trong chuồng, phân theo địch đã có quân chưa và theo số bước', () => {
  const tt = the({ ngua: { [DO]: [0, -1, -1, -1] } });
  const g = [2, 3];
  const [n] = nuocHopLe(tt, g);
  const f = dacTrung(tt, apDung(tt, g, n).tt, DO, { moChuongDichChuaRa: 1 });
  assert.equal(f.moChuongDichChuaRa, 1);
  assert.equal(f.moChuongDichDaRa, 0);
  assert.equal(f.moChuongSoNho, 1);
  const tt2 = the({ ngua: { [DO]: [0, -1], [XANH]: [dich(XANH, 40)] } });
  const [n2] = nuocHopLe(tt2, [4, 5]);
  const f2 = dacTrung(tt2, apDung(tt2, [4, 5], n2).tt, DO, { moChuongDichDaRa: 1 });
  assert.equal(f2.moChuongDichDaRa, 1);
  assert.equal(f2.moChuongSoLon, 1);
});

test('Giải đấu: cùng seed thì cùng kết quả, tổng cỏ luôn 1.200 mỗi ván, mỗi máy ngồi đều 4 vị trí', () => {
  const ban = [MAY_V001, MAY_V001, MAY_V001, MAY_V001];
  const a = dauBan(ban, { seed: 7, tu: 0, den: 40 });
  const b = dauBan(ban, { seed: 7, tu: 0, den: 40 });
  assert.deepEqual(a, b);
  assert.equal(a.tong.reduce((x, y) => x + y, 0), 1200 * 40);
  assert.equal(a.thang.reduce((x, y) => x + y, 0), 40);
  const r = ketQuaMay(a, 0);
  assert.equal(r.soVan, 40);
  assert.ok(Math.abs(r.chenh - (r.coTrungBinh - 300)) < 1e-9);
});

test('Máy v002, v003 đã lưu có trọng số và thành tích xác nhận hơn máy trước có ý nghĩa thống kê', () => {
  for (const ten of ['v002', 'v003']) {
    const m = docMayFile(ten);
    assert.ok(m.trongSo.co > 0);
    const xn = m.thanhTich[0];
    assert.ok(xn.soVan >= 100000 && xn.chenh > 2 * xn.saiSo, `${ten}: ${xn.chenh} ± ${xn.saiSo}`);
  }
});

test('Máy mô phỏng người: học từ các lựa chọn của một "người" giả (là máy v003) thì chọn trùng phần lớn', () => {
  const nguoi = docMayFile('v003');
  const chon = taoChonNuoc(nguoi);
  const banGhi = [];
  for (let s = 1; s <= 6; s++) {
    const van = new VanChoi({ vaiTro: ['nguoi', 'nguoi', 'nguoi', 'nguoi'], xucXac: new XucXacSeed(s) });
    for (let k = 0; k < 1_000_000 && !van.ketThuc; k++) {
      van.gieo();
      van.di(van.ds.length === 1 ? 0 : chon(van.tt, van.g, van.ds));
    }
    banGhi.push(van.banGhi());
  }
  const duKien = layDuKien(banGhi, phatLaiBanGhi);
  assert.ok(duKien.length > 200, String(duKien.length));
  assert.ok(tiLeTrung(duKien, nguoi.trongSo) > 0.97);
  const hoc = hocTrongSo(duKien, { vong: 150 });
  assert.ok(hoc.trungKhop > 0.75, String(hoc.trungKhop));
  assert.ok(hoc.trungKhop > tiLeTrung(duKien, MAY_V001.trongSo) - 0.02);
});

test('Báo cáo Mẹo ưu tiên có kết luận bằng số cỏ, giả thuyết đã kiểm có bằng chứng kèm số ván và máy', () => {
  const meo = fs.readFileSync(new URL('../tri_thuc/MEO_UU_TIEN.md', import.meta.url), 'utf8');
  assert.match(meo, /[+−]\d+,\d cỏ mỗi ván/);
  const gt = JSON.parse(fs.readFileSync(new URL('../tri_thuc/gia_thuyet.json', import.meta.url), 'utf8'));
  const daKiem = gt.giaThuyet.filter((g) => g.trangThai !== 'chua_kiem');
  assert.ok(daKiem.length >= 8);
  for (const g of daKiem) {
    const bc = g.bangChung.at(-1);
    assert.ok(bc.may && bc.phienBanLuat, g.ma);
  }
});

test('Máy mạnh chơi thử ngắn: không giới hạn độ sâu thì đúng như chơi tới hết ván; độ sâu 0 thì đúng số cỏ bộ não đoán', async () => {
  const { choiThuMotLan } = await import('../src/may_suy_nghi.js');
  const { taoChonNuocMay, docNao } = await import('../src/may_mo_rong.js');
  const { choiTiep } = await import('../src/phan_tich.js');
  const { giaTri } = await import('../src/nao.js');
  const may = docMayFile('v009');
  const nhanh = taoChonNuocMay(may);
  const nao = docNao(may);
  const tt = the({ ngua: { [DO]: [0, 20, -1, -1], [XANH]: [dich(XANH, 15), dich(XANH, 40)] } });
  const het = choiThuMotLan(saoChep(tt), DO, new XucXacSeed(7), nhanh, nao, Infinity);
  assert.equal(het, choiTiep(saoChep(tt), DO, new XucXacSeed(7), nhanh).tt.co[DO]);
  assert.equal(choiThuMotLan(saoChep(tt), DO, new XucXacSeed(7), nhanh, nao, 0), giaTri(nao, tt, DO) + 300);
  const ngan = choiThuMotLan(saoChep(tt), DO, new XucXacSeed(7), nhanh, nao, 8);
  assert.ok(Number.isFinite(ngan) && ngan > 0 && ngan < 1200);
});

test('Bộ não có đầu vào thêm: thêm cột trọng số 0 thì đoán y hệt bộ não gốc; đọc/ghi JSON giữ nguyên', async () => {
  const { Nao, giaTri, SO_DAU_VAO, SO_DAU_VAO_THEM, dacTrungThem, SO_THEM } = await import('../src/nao.js');
  const { taoVanMoi } = await import('../src/engine.js');
  const goc = new Nao(8, (() => { const r = new XucXacSeed(3); return () => r.u32() / 4294967296; })());
  const moi = new Nao(8, () => 0.5, SO_DAU_VAO_THEM);
  for (let h = 0; h < 8; h++) for (let i = 0; i < SO_DAU_VAO; i++) moi.W1[h * SO_DAU_VAO_THEM + i] = goc.W1[h * SO_DAU_VAO + i];
  moi.b1.set(goc.b1); moi.W2.set(goc.W2); moi.b2 = goc.b2;
  const tt = taoVanMoi(0);
  tt.ngua[0] = [5, -1, -1, -1]; tt.ngua[1] = [50, 3, -1, -1];
  assert.ok(Math.abs(giaTri(goc, tt, 0) - giaTri(moi, tt, 0)) < 1e-4);
  const doc = Nao.tuJson(moi.sangJson());
  assert.equal(doc.D, SO_DAU_VAO_THEM);
  assert.ok(Math.abs(giaTri(doc, tt, 2) - giaTri(moi, tt, 2)) < 1e-3);
  const x = dacTrungThem(tt, 0, new Float32Array(SO_THEM));
  assert.ok(x.some((v) => v > 0) && x.every(Number.isFinite));
});
