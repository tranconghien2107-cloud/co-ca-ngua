// Mã ngắn của thế cờ (để lưu, mở lại, xuất, và làm mã định danh trong tri_thuc/the_co/).
//
// Dạng: <lượt><Thầu>-<16 ký tự vị trí ngựa>-<cỏ 4 đội cách nhau bằng dấu phẩy>
//   lượt: 0..3; Thầu: 0..3 hoặc x
//   mỗi ngựa một ký tự trong BANG theo chỉ số (vị trí + 1): -1 chuồng xuất phát .. 61 nấc 6
//   ví dụ: 0x-0000000000000000-300,300,300,300 là đầu ván, Đỏ đi trước.
// Thứ tự ngựa trong mỗi đội được sắp lại (cao trước) vì các ngựa cùng đội như nhau: cùng thế cờ thì cùng mã.

import { LUAT } from './luat.config.js';

const BANG = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_~';

export function maTheCo(tt) {
  const v = tt.ngua.map((a) => a.slice().sort((x, y) => y - x).map((p) => BANG[p + 1]).join('')).join('');
  return `${tt.luot}${tt.thau === null ? 'x' : tt.thau}-${v}-${tt.co.join(',')}`;
}

export function docMaTheCo(ma, L = LUAT) {
  const m = /^([0-3])([0-3x])-([0-9A-Za-z_~]{16})-(-?\d+),(-?\d+),(-?\d+),(-?\d+)$/.exec(ma.trim());
  if (!m) throw new Error('Mã thế cờ không đúng dạng: ' + ma);
  const ngua = [];
  for (let d = 0; d < L.soDoi; d++) {
    ngua.push([...m[3].slice(d * 4, d * 4 + 4)].map((c) => BANG.indexOf(c) - 1));
  }
  return {
    ngua,
    co: [+m[4], +m[5], +m[6], +m[7]],
    thau: m[2] === 'x' ? null : +m[2],
    luot: +m[1],
    thang: null,
  };
}
