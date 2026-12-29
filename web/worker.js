// Web Worker chạy nền cho phân tích: mô phỏng chơi tiếp đến hết ván và tính khả năng bị đá.
// Giao diện không bị đơ vì mọi phép tính nặng nằm ở đây.

import { nuocHopLe } from '../src/engine.js';
import { moPhongNuoc } from '../src/phan_tich.js';
import { ruiRoMotLuot } from '../src/rui_ro.js';
import { MAY_V001, taoChonNuoc } from '../src/may.js';
import { taoChonNuocMay, docNao } from '../src/may_mo_rong.js';
import { choiThuMotLan } from '../src/may_suy_nghi.js';
import { apDung, saoChep } from '../src/engine.js';
import { XucXacSeed } from '../src/rng.js';

// Máy có bộ não chỉ gửi đầy đủ một lần; các lần sau gửi { ten, naoTheoTen } và lấy lại bản đã lưu (cùng đối tượng,
// để bộ não đã đọc được dùng lại).
const mayDaNhan = new Map();
const layMay = (may) => {
  if (!may) return may;
  if (may.naoTheoTen) return mayDaNhan.get(may.ten);
  if (may.nao) {
    if (!mayDaNhan.has(may.ten)) mayDaNhan.set(may.ten, may);
    return mayDaNhan.get(may.ten);
  }
  return may;
};

self.onmessage = (ev) => {
  const m = ev.data;
  m.may = layMay(m.may);
  try {
    if (m.loai === 'moPhong') {
      const ds = nuocHopLe(m.tt, m.g);
      const sl = moPhongNuoc(m.tt, m.g, ds, { seed: m.seed, tu: m.tu, den: m.den, may: m.may || MAY_V001 });
      self.postMessage({ maViec: m.maViec, sl });
    } else if (m.loai === 'suyNghi') {
      // Máy mạnh: chơi thử nước m.i từ lần j = tu..den-1, máy nền chơi tiếp; trả tổng cỏ cuối ván của đội đang đi.
      // Có doSau (máy có bộ não): chỉ chơi doSau lần gieo rồi lấy số cỏ cuối ván bộ não đoán.
      const chon = taoChonNuocMay(m.may);
      const nao = m.doSau && m.may && m.may.nao ? docNao(m.may) : null;
      const sau = apDung(m.tt, m.g, m.nuoc).tt;
      let tong = 0;
      for (let j = m.tu; j < m.den; j++) tong += choiThuMotLan(saoChep(sau), m.tt.luot, new XucXacSeed((m.seed + j * 7919) >>> 0), chon, nao, nao ? m.doSau : Infinity);
      self.postMessage({ maViec: m.maViec, tong });
    } else if (m.loai === 'ruiRo') {
      self.postMessage({ maViec: m.maViec, ruiRo: ruiRoMotLuot(m.phanPhoi, m.doiMinh, m.luot, { may: m.may || MAY_V001 }, m.phanSo) });
    }
  } catch (e) {
    self.postMessage({ maViec: m.maViec, loi: String((e && e.stack) || e) });
  }
};
