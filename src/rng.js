// Bộ sinh xúc xắc.
// - XucXacThat: dùng crypto.getRandomValues, loại bỏ sai lệch modulo. Dùng cho chế độ chơi.
// - XucXacSeed: xoshiro128** có seed, tái lập được. Chỉ dùng cho mô phỏng và kiểm thử.
// Không có hàm nào cho phép chọn trước kết quả: chế độ "Sắp thế cờ" truyền cú gieo trực tiếp vào engine.

export class XucXacThat {
  constructor() {
    if (!globalThis.crypto?.getRandomValues) throw new Error('Môi trường không có crypto.getRandomValues');
    this._buf = new Uint8Array(64);
    this._i = this._buf.length;
  }
  _byte() {
    if (this._i >= this._buf.length) {
      globalThis.crypto.getRandomValues(this._buf);
      this._i = 0;
    }
    return this._buf[this._i++];
  }
  /** Một mặt xúc xắc 1..6, không sai lệch: bỏ các giá trị >= 252 (252 = 6*42). */
  mat() {
    for (;;) {
      const v = this._byte();
      if (v < 252) return (v % 6) + 1;
    }
  }
  gieo() {
    return [this.mat(), this.mat()];
  }
}

function splitmix32(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x9e3779b9) >>> 0;
    let z = s;
    z = Math.imul(z ^ (z >>> 16), 0x85ebca6b) >>> 0;
    z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35) >>> 0;
    return (z ^ (z >>> 16)) >>> 0;
  };
}

export class XucXacSeed {
  constructor(seed) {
    this.seed = seed >>> 0;
    const sm = splitmix32(this.seed);
    this.s = new Uint32Array([sm(), sm(), sm(), sm()]);
    if (!(this.s[0] | this.s[1] | this.s[2] | this.s[3])) this.s[0] = 1;
  }
  /** xoshiro128** -> số nguyên 32 bit không dấu */
  u32() {
    const s = this.s;
    const r = Math.imul(rotl(Math.imul(s[1], 5), 7), 9) >>> 0;
    const t = s[1] << 9;
    s[2] ^= s[0];
    s[3] ^= s[1];
    s[1] ^= s[2];
    s[0] ^= s[3];
    s[2] ^= t;
    s[3] = rotl(s[3], 11);
    return r;
  }
  /** Số nguyên đều trong [0, n), loại bỏ sai lệch modulo. */
  nguyen(n) {
    const gioiHan = Math.floor(0x100000000 / n) * n;
    for (;;) {
      const v = this.u32();
      if (v < gioiHan) return v % n;
    }
  }
  mat() {
    return this.nguyen(6) + 1;
  }
  gieo() {
    return [this.mat(), this.mat()];
  }
  /** Lưu/khôi phục trạng thái để làm checkpoint mô phỏng. */
  luuTrangThai() {
    return Array.from(this.s);
  }
  static tuTrangThai(arr) {
    const r = new XucXacSeed(1);
    r.s = new Uint32Array(arr);
    return r;
  }
}

function rotl(x, k) {
  return ((x << k) | (x >>> (32 - k))) >>> 0;
}
