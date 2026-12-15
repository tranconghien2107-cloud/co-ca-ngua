// Điều khiển một ván trong giao diện: gieo, liệt kê nước hợp lệ, đi, hoàn tác, ghi nhật ký và bản ghi ván.
// Không phụ thuộc DOM để kiểm thử được bằng Node.

import { LUAT, TEN_DOI, luatTheoPhienBan } from '../src/luat.config.js';
import { taoVanMoi, nuocHopLe, apDung, saoChep, chonNguoiDiTruoc, CHUONG } from '../src/engine.js';
import { moTaNuoc } from '../src/giai_thich.js';
import { maTheCo, docMaTheCo } from '../src/the_co.js';

/**
 * Đánh số lại ngựa mỗi đội theo độ xa: ngựa 1 là con đi xa nhất (kể cả trong chuồng đích), quân chưa ra ở cuối
 * (anh Hiền chốt 01/12/2026). Ngựa không vượt được đồng đội nên thứ tự chỉ đổi khi có con bị đá về chuồng.
 * Ván mới đều đánh số lại sau mỗi nước (bản ghi có sapXep: true); ván lưu trước đó vẫn phát lại theo cách cũ.
 */
export function sapXepNgua(tt) {
  return { ...tt, ngua: tt.ngua.map((a) => a.slice().sort((x, y) => y - x)) };
}

/** Danh sách các ngựa (đội, chỉ số) mà một nước làm di chuyển, để tô sáng và chạm chọn. */
export function nguaCuaNuoc(nuoc, doi) {
  if (nuoc.loai === 'da') return [...new Set(nuoc.buoc.map((b) => b.ngua))].map((h) => [doi, h]);
  if (nuoc.loai === 'boLuot') return [];
  return [[doi, nuoc.ngua]];
}

/** Ô đích (vị trí theo bước của đội) cuối cùng của một ngựa trong nước đi, để tô ô đích. */
export function dichCuaNgua(nuoc, h) {
  if (nuoc.loai === 'raQuan') return 0;
  if (nuoc.loai === 'da') {
    const cuoi = nuoc.buoc.filter((b) => b.ngua === h).at(-1);
    return cuoi ? cuoi.den : null;
  }
  return nuoc.den ?? null;
}

/** Mô tả các khoản cỏ trong danh sách sự kiện, để ghi nhật ký. */
export function moTaCo(suKien) {
  const ten = { da: 'đá', thau: 'Thầu', thauMotQuan: 'Thầu 1 quân', moc6: 'mốc 6', moc5: 'mốc 5', moc4: 'mốc 4', sap1: 'sập 1', chay: 'cháy' };
  return suKien
    .filter((s) => s.loai === 'co')
    .map((s) => `${TEN_DOI[s.tu]} trả ${TEN_DOI[s.den]} ${s.co} cỏ (${ten[s.lyDo] || (s.lyDo.startsWith('thuaHang') ? 'thua hạng ' + s.lyDo.slice(8) : s.lyDo)})`);
}

export class VanChoi {
  /**
   * @param {object} o
   * @param {('nguoi'|'may')[]} o.vaiTro    vai trò 4 vị trí
   * @param {{gieo: () => number[]}} o.xucXac  xúc xắc thật khi chơi (XucXacThat)
   * @param {boolean} [o.tap]   chế độ tự chơi tập: được hoàn tác
   * @param {object} [o.theCo] bắt đầu từ thế cờ đã sắp (không gieo chọn người đi trước)
   */
  constructor({ vaiTro, xucXac, tap = false, theCo = null, L = LUAT }) {
    this.L = L;
    this.vaiTro = vaiTro.slice();
    this.xucXac = xucXac;
    this.tap = tap;
    this.nhatKy = []; // dòng chữ diễn biến
    this.lichSu = []; // để hoàn tác: {tt, g, ds, nhatKyDai, buocDai}
    this.g = null; // cú gieo đang chờ đi
    this.ds = null; // nước hợp lệ của cú gieo đó
    if (theCo) {
      // Đánh số lại ngựa theo mã thế cờ (con đi xa nhất là ngựa 1) để bản ghi phát lại đúng từng ngựa.
      this.tt = docMaTheCo(maTheCo(theCo), L);
      this.ghi = { phienBanLuat: L.phienBan, theCoDau: maTheCo(theCo), gieoDiTruoc: [], diTruoc: theCo.luot, buoc: [], sapXep: true };
      this.nhatKy.push(`Bắt đầu từ thế cờ đã sắp. Đến lượt ${TEN_DOI[theCo.luot]}.`);
    } else {
      const { doi, lich } = chonNguoiDiTruoc(xucXac, L);
      this.tt = taoVanMoi(doi, L);
      this.ghi = { phienBanLuat: L.phienBan, theCoDau: null, gieoDiTruoc: lich.map((v) => v.map((x) => [x.doi, x.g])), diTruoc: doi, buoc: [], sapXep: true };
      for (const vong of lich) this.nhatKy.push('Gieo chọn người đi trước: ' + vong.map((x) => `${TEN_DOI[x.doi]} ${x.g[0]}-${x.g[1]}`).join(', '));
      this.nhatKy.push(`${TEN_DOI[doi]} có tổng cao nhất, đi trước.`);
    }
  }

  get doiDangDi() {
    return this.tt.luot;
  }
  get ketThuc() {
    return this.tt.thang !== null;
  }
  laMay(d = this.tt.luot) {
    return this.vaiTro[d] !== 'nguoi'; // 'may' (máy nhanh) hoặc 'may_manh' (máy suy nghĩ kỹ)
  }

  /** Gieo xúc xắc (hoặc dùng cú gieo cho trước khi bắt đầu từ thế cờ sắp sẵn). Trả về danh sách nước hợp lệ. */
  gieo(gChoTruoc = null) {
    if (this.ketThuc) throw new Error('Ván đã kết thúc');
    if (this.g) throw new Error('Đã gieo, cần đi trước khi gieo tiếp');
    this.g = gChoTruoc ? gChoTruoc.slice() : this.xucXac.gieo();
    this.ds = nuocHopLe(this.tt, this.g, this.L);
    return this.ds;
  }

  /** Đi nước thứ i trong danh sách. Trả về { suKien, dong } để giao diện hiện cỏ +/− và nhật ký. */
  di(i) {
    if (!this.g) throw new Error('Chưa gieo');
    const nuoc = this.ds[i];
    if (!nuoc) throw new Error('Nước không có trong danh sách');
    this.lichSu.push({ tt: saoChep(this.tt), g: this.g, ds: this.ds, nhatKyDai: this.nhatKy.length, buocDai: this.ghi.buoc.length });
    const doi = this.tt.luot;
    const { tt, suKien } = apDung(this.tt, this.g, nuoc, this.L);
    this.ghi.buoc.push([doi, this.g[0], this.g[1], i]);
    let dong = `${TEN_DOI[doi]} gieo ${this.g[0]}-${this.g[1]}: ${moTaNuoc(nuoc)}.`;
    const co = moTaCo(suKien);
    if (co.length) dong += ' ' + co.join('; ') + '.';
    if (suKien.some((s) => s.loai === 'thau')) dong += ` ${TEN_DOI[doi]} lên Thầu${suKien.find((s) => s.loai === 'thau').motQuan ? ' 1 quân' : ''}.`;
    if (tt.thang !== null) dong += ` ${TEN_DOI[tt.thang]} chốt đủ mốc 6, 5, 4, 3 và thắng ván.`;
    else if (tt.luot === doi) dong += ' Được gieo tiếp.';
    this.nhatKy.push(dong);
    this.tt = sapXepNgua(tt);
    const g = this.g;
    this.g = null;
    this.ds = null;
    return { suKien, dong, g, nuoc, doi };
  }

  /** Hoàn tác nước vừa đi (chỉ trong chế độ tập). Trở về lúc vừa gieo xong, chưa đi. */
  hoanTac() {
    if (!this.tap) throw new Error('Chỉ hoàn tác được trong chế độ tự chơi tập');
    const s = this.lichSu.pop();
    if (!s) return false;
    this.tt = s.tt;
    this.g = s.g;
    this.ds = s.ds;
    this.nhatKy.length = s.nhatKyDai;
    this.ghi.buoc.length = s.buocDai;
    this.ghi.daHoanTac = true;
    return true;
  }

  /** Bản ghi ván để lưu: đủ để phát lại từng lần gieo và nước đi. */
  banGhi() {
    return {
      ...this.ghi,
      vaiTro: this.vaiTro.slice(),
      tap: this.tap,
      ketQua: this.ketThuc ? { thang: this.tt.thang, co: this.tt.co.slice() } : null,
      coHienTai: this.tt.co.slice(),
    };
  }
}

/** Phát lại bản ghi ván: trả về danh sách thế cờ trước mỗi nước (để xem lại từng bước) và thế cờ cuối.
 *  Mặc định dùng đúng luật lúc chơi (ghi.phienBanLuat), không dùng luật hiện tại (KĐ5-01). */
export function phatLaiBanGhi(ghi, L = luatTheoPhienBan(ghi.phienBanLuat)) {
  let tt = ghi.theCoDau ? docMaTheCo(ghi.theCoDau, L) : taoVanMoi(ghi.diTruoc, L);
  const cacBuoc = [];
  for (const [doi, a, b, i] of ghi.buoc) {
    if (tt.luot !== doi) throw new Error('Bản ghi sai lượt');
    const g = [a, b];
    const ds = nuocHopLe(tt, g, L);
    if (!(i < ds.length)) throw new Error('Bản ghi có nước không còn hợp lệ (có thể khác phiên bản luật)');
    cacBuoc.push({ tt, g, ds, i });
    tt = apDung(tt, g, ds[i], L).tt;
    if (ghi.sapXep) tt = sapXepNgua(tt);
  }
  return { cacBuoc, cuoi: tt };
}

export { CHUONG };
