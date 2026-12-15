// Chữ hiệu ứng khi cỏ thay đổi trong ván (anh Hiền yêu cầu 09/12/2026). Không phụ thuộc DOM để kiểm thử được.
//
// Mỗi hiệu ứng: { loai, chu, ms, phaoHoa, doi, nhanDoi }
//   loai: 'thau' | 'da' | 'sap1' | 'moc' | 'ketThuc'
//   chu: dòng chữ hiện gần giữa bàn cờ, hơi chếch lên trên
//   ms: thời gian hiện (Thầu 3 giây, kết thúc ván 5 giây, còn lại 2 giây)
//   phaoHoa: có bắn pháo hoa không (Thầu và kết thúc ván)
//   nhanDoi: (chỉ khi kết thúc ván) chữ hiện trong ô của từng đội thua, ví dụ { 1: 'Thua nhì – 8 cỏ' }

import { laDoi } from './engine.js';

export const MS_THAU = 3000;
export const MS_KET_THUC = 5000;
export const MS_THUONG = 2000;

/** Phần đầu của chữ đá theo cú gieo: số thường (kể cả 1-6), đôi 2-2..5-5, đôi 1-1 và 6-6. */
export function chuDa(g) {
  if (!laDoi(g)) return 'Đá x 1';
  if (g[0] === 1 || g[0] === 6) return 'Đá cặp mạnh x 4';
  return 'Đá cặp x 2';
}

/** Nhãn đội thua lúc kết thúc ván, theo số cỏ phải trả (hoà thì trả theo hạng thấp hơn nên nhãn theo mức trả). */
export function nhanThua(x) {
  if (x.chay) return x.co >= 40 ? 'Thua cháy 3 nhà – 40' : 'Thua cháy – 20';
  if (x.co === 6) return 'Thua nhất – 6 cỏ';
  if (x.co === 8) return 'Thua nhì – 8 cỏ';
  return 'Thua cuối – 10 cỏ';
}

/**
 * Các hiệu ứng của một nước đi.
 * @param {number[]} g   cú gieo
 * @param {object} nuoc  nước đã đi (từ nuocHopLe)
 * @param {object[]} suKien  sự kiện engine trả về (apDung)
 * @param {number} doi   đội vừa đi
 */
export function hieuUngCuaNuoc(g, nuoc, suKien, doi) {
  const ra = [];
  const co = suKien.filter((s) => s.loai === 'co');

  const soBiDa = suKien.filter((s) => s.loai === 'da').length;
  if (soBiDa > 0) {
    ra.push({ loai: 'da', doi, chu: chuDa(g) + (soBiDa >= 2 ? ` x ${soBiDa}` : ''), ms: MS_THUONG, phaoHoa: false });
  }

  const thau = suKien.find((s) => s.loai === 'thau');
  if (thau) {
    ra.push({ loai: 'thau', doi, chu: thau.motQuan ? 'Thầu 1 quân 12 x 3' : 'Thầu thường 6 x 3', ms: MS_THAU, phaoHoa: true });
  }

  if (suKien.some((s) => s.loai === 'sap1')) {
    ra.push({ loai: 'sap1', doi, chu: 'Sập chuồng – 6', ms: MS_THUONG, phaoHoa: false });
  }

  for (const s of suKien.filter((x) => x.loai === 'chotMoc' && x.moc >= 4)) {
    const k = co.filter((x) => x.lyDo === 'moc' + s.moc).length;
    ra.push({ loai: 'moc', doi, chu: s.lenThang ? `Lên thẳng x 3 x ${k}` : `Lên thường x 2 x ${k}`, ms: MS_THUONG, phaoHoa: false });
  }

  const kt = suKien.find((s) => s.loai === 'ketThuc');
  if (kt) {
    const thuong = kt.chiTiet.reduce((a, x) => a + x.co, 0);
    const nhanDoi = {};
    for (const x of kt.chiTiet) nhanDoi[x.doi] = nhanThua(x);
    ra.push({ loai: 'ketThuc', doi: kt.thang, chu: `Thưởng thắng + ${thuong}`, ms: MS_KET_THUC, phaoHoa: true, nhanDoi });
  }
  return ra;
}
