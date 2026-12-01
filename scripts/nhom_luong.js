// Chạy giải đấu máy trên nhiều luồng CPU. Dùng chung cho giai_dau.js, toi_uu_may.js, kiem_gia_thuyet.js.
// Kết quả không phụ thuộc số luồng: ván thứ k luôn dùng seed (seed + k).

import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { dauBan, soLieuGiaiDauRong, gopGiaiDau } from '../src/giai_dau.js';

const KHOI = 250;

if (!isMainThread && process.env.CO_CA_NGUA_LUONG === '1') {
  parentPort.on('message', (m) => {
    if (m === null) return process.exit(0);
    parentPort.postMessage({ id: m.id, sl: dauBan(m.ban, { seed: m.seed, tu: m.tu, den: m.den }) });
  });
}

export class NhomLuong {
  constructor(soLuong = Math.max(1, os.cpus().length - 1)) {
    this.soLuong = soLuong;
    const file = fileURLToPath(import.meta.url);
    this.workers = Array.from({ length: soLuong }, () => new Worker(file, { env: { ...process.env, CO_CA_NGUA_LUONG: '1' } }));
    this._id = 0;
    this._loi = null;
    for (const w of this.workers) w.on('error', (e) => this._loi && this._loi(e));
  }

  /** Đấu soVan ván (k từ tu) giữa 4 máy của bàn. Trả về số liệu gộp. */
  dau(ban, { seed, soVan, tu = 0 }) {
    const viec = [];
    for (let a = tu; a < tu + soVan; a += KHOI) viec.push({ ban, seed, tu: a, den: Math.min(tu + soVan, a + KHOI) });
    return this.chay(viec).then((ds) => ds.reduce((x, y) => gopGiaiDau(x, y), soLieuGiaiDauRong(4)));
  }

  /** Chạy nhiều bàn cùng lúc: dsBan = [{ ban, seed, soVan }]. Trả về mảng số liệu theo thứ tự. */
  async dauNhieu(dsBan) {
    const viec = [];
    dsBan.forEach((b, j) => {
      for (let a = 0; a < b.soVan; a += KHOI) viec.push({ ban: b.ban, seed: b.seed, tu: a, den: Math.min(b.soVan, a + KHOI), nhom: j });
    });
    const kq = dsBan.map(() => soLieuGiaiDauRong(4));
    const ra = await this.chay(viec);
    ra.forEach((sl, i) => gopGiaiDau(kq[viec[i].nhom], sl));
    return kq;
  }

  chay(viec) {
    return new Promise((resolve, reject) => {
      this._loi = reject;
      const ketQua = new Array(viec.length);
      let tiep = 0, xong = 0;
      if (!viec.length) return resolve([]);
      for (const w of this.workers) {
        const giao = () => {
          if (tiep >= viec.length) return;
          const i = tiep++;
          const id = ++this._id;
          const nghe = (m) => {
            if (m.id !== id) return;
            w.off('message', nghe);
            ketQua[i] = m.sl;
            if (++xong === viec.length) resolve(ketQua);
            else giao();
          };
          w.on('message', nghe);
          w.postMessage({ ...viec[i], id });
        };
        giao();
      }
    });
  }

  dong() {
    for (const w of this.workers) w.postMessage(null);
  }
}
