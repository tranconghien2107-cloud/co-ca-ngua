// Kiểm định: so chéo engine với bộ luật tham chiếu viết độc lập (tham_chieu.js).
// Với mỗi thế cờ và mỗi cú gieo, tập thế cờ sau nước đi của engine phải trùng tập của tham chiếu.
import test from 'node:test';
import assert from 'node:assert/strict';
import { nuocHopLe, apDung, taoVanMoi } from '../src/engine.js';
import { XucXacSeed } from '../src/rng.js';
import { thamChieu, khoa } from './tham_chieu.js';

const TAM = 55;
const GIEO = [];
for (let a = 1; a <= 6; a++) for (let b = a; b <= 6; b++) GIEO.push([a, b]);

function soSanh(tt, g, nhan) {
  const ds = nuocHopLe(tt, g);
  const e = ds.map((n) => khoa(apDung(tt, g, n).tt));
  const r = thamChieu(tt, g).map(khoa);
  const se = new Set(e), sr = new Set(r);
  const thua = [...se].filter((x) => !sr.has(x));
  const thieu = [...sr].filter((x) => !se.has(x));
  if (thua.length || thieu.length) {
    return { nhan, g, the: JSON.stringify({ ngua: tt.ngua, co: tt.co, thau: tt.thau, luot: tt.luot }), engineCoThem: thua, engineThieu: thieu };
  }
  return null;
}

/** Thế cờ ngẫu nhiên hợp lệ (không trùng ô, không trùng nấc, chưa ai thắng). */
function theNgauNhien(r) {
  for (;;) {
    const tt = taoVanMoi(r.nguyen(4));
    const daCo = new Set();
    let ok = true;
    for (let d = 0; d < 4; d++) {
      const nacDung = new Set();
      for (let h = 0; h < 4; h++) {
        let p;
        for (let thu = 0; ; thu++) {
          const u = r.nguyen(10);
          if (u < 3) p = -1;
          else if (u < 8) p = r.nguyen(56);
          else p = TAM + 1 + r.nguyen(6);
          if (p === -1) break;
          if (p <= TAM) { const x = (14 * d + p) % 56; if (!daCo.has(x)) { daCo.add(x); break; } }
          else if (!nacDung.has(p)) { nacDung.add(p); break; }
          if (thu > 20) { p = -1; break; }
        }
        tt.ngua[d][h] = p;
      }
      const n = tt.ngua[d];
      if ([6, 5, 4, 3].every((k) => n.includes(TAM + k))) ok = false;
    }
    if (!ok) continue;
    const coSau = [0, 1, 2, 3].filter((d) => tt.ngua[d].includes(TAM + 6));
    tt.thau = coSau.length && r.nguyen(2) ? coSau[r.nguyen(coSau.length)] : null;
    return tt;
  }
}

test('Kiểm định: so chéo 20.000 thế cờ ngẫu nhiên × 21 cú gieo với bộ luật tham chiếu', () => {
  const r = new XucXacSeed(777);
  const loi = [];
  for (let i = 0; i < 20000 && loi.length < 5; i++) {
    const tt = theNgauNhien(r);
    for (const g of GIEO) { const x = soSanh(tt, g, 'ngẫu nhiên #' + i); if (x) loi.push(x); }
  }
  assert.deepEqual(loi, [], JSON.stringify(loi.slice(0, 3), null, 1));
});

test('Kiểm định: so chéo mọi nước trong 2.000 ván chơi ngẫu nhiên', () => {
  const loi = [];
  for (let v = 0; v < 2000 && loi.length < 5; v++) {
    const xx = new XucXacSeed(9000 + v), chon = new XucXacSeed(19000 + v);
    let tt = taoVanMoi(v % 4);
    for (let n = 0; tt.thang === null && n < 100000; n++) {
      const g = xx.gieo();
      const x = soSanh(tt, g, `ván ${v} nước ${n}`);
      if (x) { loi.push(x); break; }
      const ds = nuocHopLe(tt, g);
      tt = apDung(tt, g, ds[chon.nguyen(ds.length)]).tt;
    }
  }
  assert.deepEqual(loi, [], JSON.stringify(loi.slice(0, 3), null, 1));
});
