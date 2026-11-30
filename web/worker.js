// Web Worker chạy nền cho phân tích: mô phỏng chơi tiếp đến hết ván và tính khả năng bị đá.
// Giao diện không bị đơ vì mọi phép tính nặng nằm ở đây.

import { nuocHopLe } from '../src/engine.js';
import { moPhongNuoc } from '../src/phan_tich.js';
import { ruiRoMotLuot } from '../src/rui_ro.js';
import { MAY_V001 } from '../src/may.js';

self.onmessage = (ev) => {
  const m = ev.data;
  try {
    if (m.loai === 'moPhong') {
      const ds = nuocHopLe(m.tt, m.g);
      const sl = moPhongNuoc(m.tt, m.g, ds, { seed: m.seed, tu: m.tu, den: m.den, may: MAY_V001 });
      self.postMessage({ maViec: m.maViec, sl });
    } else if (m.loai === 'ruiRo') {
      self.postMessage({ maViec: m.maViec, ruiRo: ruiRoMotLuot(m.phanPhoi, m.doiMinh, m.luot, { may: MAY_V001 }, m.phanSo) });
    }
  } catch (e) {
    self.postMessage({ maViec: m.maViec, loi: String((e && e.stack) || e) });
  }
};
