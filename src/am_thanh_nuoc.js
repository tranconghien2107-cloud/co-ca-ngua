// Tiếng hí của một nước đi (anh Hiền yêu cầu 10/12/2026). Không phụ thuộc trình duyệt để kiểm thử được.
// Mỗi nước có đổi cỏ hoặc ra quân đều có tiếng; nước khớp nhiều trường hợp thì chỉ phát tiếng mạnh nhất.
//
//   'manh2'  hí vang mạnh 2 hồi: lên Thầu, chốt mốc 3 thắng ván
//   'manh1'  hí vang mạnh 1 hồi: lên thẳng mốc 6, 5, 4
//   'hai'    hí 2 tiếng: đá bằng đôi, đá nhiều con (từ 2 cỏ), nhích lên mốc 6, 5, 4
//   'mot'    hí 1 tiếng: ra quân, đá 1 con bằng số thường (1 cỏ), đổi cỏ khác chưa nêu
//   'buon'   đoạn nhạc hơi buồn 2 giây, không hí: sập chuồng (mất 6 cỏ)
//   null     không hí (ngựa vẫn có tiếng vó cộc cộc mỗi bước)

import { laDoi } from './engine.js';

const MUC = { manh2: 5, manh1: 4, hai: 3, mot: 2, buon: 1 };

/**
 * @param {number[]} g       cú gieo
 * @param {object} nuoc      nước đi (từ nuocHopLe)
 * @param {object[]} suKien  sự kiện engine trả về khi áp dụng nước
 */
export function tiengHiCuaNuoc(g, nuoc, suKien) {
  const ds = [];
  if (suKien.some((s) => s.loai === 'thau' || s.loai === 'ketThuc')) ds.push('manh2');
  for (const s of suKien.filter((x) => x.loai === 'chotMoc' && x.moc >= 4)) ds.push(s.lenThang ? 'manh1' : 'hai');
  const soBiDa = suKien.filter((s) => s.loai === 'da').length;
  if (soBiDa >= 2 || (soBiDa === 1 && laDoi(g))) ds.push('hai');
  else if (soBiDa === 1) ds.push('mot');
  if (nuoc.loai === 'raQuan') ds.push('mot');
  if (suKien.some((s) => s.loai === 'sap1')) ds.push('buon');
  if (!ds.length && suKien.some((s) => s.loai === 'co')) ds.push('mot');
  if (!ds.length) return null;
  return ds.reduce((a, b) => (MUC[b] > MUC[a] ? b : a));
}
