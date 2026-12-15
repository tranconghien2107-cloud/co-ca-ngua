// Lịch tự động trong ván: máy gieo và đi, tự gieo cho người (nếu bật), tự đi khi chỉ có một nước (nếu bật).
// Tách khỏi giao diện để kiểm thử được bằng đồng hồ giả.
//
// Quy tắc an toàn (kiểm định KĐ3-01):
//   - Mọi hẹn giờ mang "số lượt" lúc đặt. Hễ có gì thay đổi (gieo, đi, hoàn tác, đổi tab, ván mới) thì số lượt
//     tăng, nên mọi hẹn giờ cũ tự bỏ qua khi chạy.
//   - Hẹn giờ của máy chỉ gieo và đi khi lượt đó thật sự là của máy.
//   - Với người chơi: chỉ tự gieo khi bật "Tự gieo"; chỉ tự đi khi đúng một nước hợp lệ và bật "Tự đi khi chỉ có
//     một nước". Không bao giờ chọn hộ khi người có từ 2 nước trở lên.

export class LichTuDong {
  /**
   * @param {object} o
   * @param {(tt, g, ds, vaiTro) => number|Promise<number>} o.chonMay  máy chọn nước (máy mạnh trả Promise)
   * @param {() => object} o.caiDat               { tocDo (ms), tuGieo, tuDiMotNuoc, dangChoi }
   * @param {(ketQua) => void} o.sauKhiDoi        gọi sau mỗi lần gieo hoặc đi (để vẽ lại, lưu ván)
   * @param {Function} [o.hen] setTimeout          (thay được bằng đồng hồ giả khi kiểm thử)
   * @param {Function} [o.huy] clearTimeout
   */
  constructor({ chonMay, chonMayDuPhong = null, caiDat, sauKhiDoi = () => {}, hen = (f, ms) => setTimeout(f, ms), huy = (id) => clearTimeout(id), hoatHinh = null, choSauGieo = null, sauKhiDi = null }) {
    // (van, kq) => Promise|undefined: hiệu ứng cỏ (chữ, pháo hoa) sau mỗi nước; chạy xong mới tới bước tự động kế tiếp.
    this.sauKhiDi = sauKhiDi;
    this.chonMayDuPhong = chonMayDuPhong; // (tt, g, ds) => i, dùng khi máy mạnh nghĩ bị lỗi
    this.chonMay = chonMay;
    this.hoatHinh = hoatHinh; // (van, i) => Promise: hiệu ứng ngựa đi trước khi áp dụng nước (giao diện)
    this.choSauGieo = choSauGieo; // (van) => ms máy chờ sau khi gieo, cho người xem kịp thấy mũi tên
    this.dangDi = false;
    this.caiDat = caiDat;
    this.sauKhiDoi = sauKhiDoi;
    this.hen = hen;
    this.huy = huy;
    this.van = null;
    this.soLuot = 0;
    this.hens = new Set();
    this.gieoChoTruoc = null;
  }

  /** Huỷ mọi hẹn giờ đang chờ. */
  dung() {
    this.soLuot++;
    for (const id of this.hens) this.huy(id);
    this.hens.clear();
  }

  datVan(van, gieoChoTruoc = null) {
    this.dung();
    this.van = van;
    this.gieoChoTruoc = gieoChoTruoc;
  }

  _dat(f, ms) {
    const so = this.soLuot;
    const van = this.van;
    const id = this.hen(() => {
      this.hens.delete(id);
      if (so !== this.soLuot || van !== this.van || !van || van.ketThuc || !this.caiDat().dangChoi) return;
      f(van);
    }, ms);
    this.hens.add(id);
  }

  /** Gieo cho đội đang đi (dùng cho nút Gieo của người, và cho máy). */
  gieo() {
    const v = this.van;
    if (!v || v.g || v.ketThuc) return null;
    const ds = v.gieo(this.gieoChoTruoc);
    this.gieoChoTruoc = null;
    this.sauKhiDoi({ loai: 'gieo' });
    this.tiep();
    return ds;
  }

  /** Đi nước thứ i. Có hiệu ứng thì chạy hiệu ứng xong mới áp dụng nước. */
  di(i) {
    const v = this.van;
    if (!v || !v.ds || this.dangDi) return null;
    if (!this.hoatHinh) return this._apDung(v, i);
    this.dangDi = true;
    this.dung();
    const so = this.soLuot;
    return Promise.resolve(this.hoatHinh(v, i)).catch(() => {}).then(() => {
      this.dangDi = false;
      if (so !== this.soLuot || v !== this.van || !v.ds) return null; // đã đổi ván, hoàn tác hay đổi tab trong lúc chạy
      return this._apDung(v, i);
    });
  }

  _apDung(v, i) {
    const kq = v.di(i);
    this.sauKhiDoi({ loai: 'di', ...kq });
    let cho = null;
    try { cho = this.sauKhiDi ? this.sauKhiDi(v, kq) : null; } catch { cho = null; }
    if (!cho || typeof cho.then !== 'function') {
      this.tiep();
      return kq;
    }
    // Trong lúc hiện hiệu ứng: không ai gieo hay đi (người cũng chờ), xong mới tiếp.
    this.dangDi = true;
    this.dung();
    const so = this.soLuot;
    return Promise.resolve(cho).catch(() => {}).then(() => {
      this.dangDi = false;
      if (so === this.soLuot && v === this.van) this.tiep();
      return kq;
    });
  }

  /** Người chơi đi: chỉ khi đang là lượt người. */
  nguoiDi(i) {
    const v = this.van;
    if (!v || v.laMay() || !v.ds || this.dangDi) return null;
    return this.di(i);
  }

  /** Người bấm Gieo: chỉ khi đang là lượt người. */
  nguoiGieo() {
    const v = this.van;
    if (!v || v.laMay() || this.dangDi) return null;
    return this.gieo();
  }

  /** Xếp bước tự động kế tiếp (huỷ mọi hẹn giờ cũ trước). */
  tiep() {
    this.dung();
    const v = this.van;
    const cd = this.caiDat();
    if (!v || v.ketThuc || !cd.dangChoi) return;
    if (v.laMay()) {
      this._dat((van) => {
        if (!van.laMay()) return;
        if (!van.g) {
          van.gieo(this.gieoChoTruoc);
          this.gieoChoTruoc = null;
          this.sauKhiDoi({ loai: 'gieo' });
        }
        const cho = this.choSauGieo ? this.choSauGieo(van) : Math.max(150, cd.tocDo * 0.6);
        const datDi = (i) => this._dat((van2) => {
          if (!van2.laMay() || !van2.ds) return;
          this.di(i);
        }, cho);
        if (van.ds.length === 1) return datDi(0);
        const kq = this.chonMay(van.tt, van.g, van.ds, van.vaiTro[van.tt.luot]);
        if (typeof kq === 'number') return datDi(kq);
        // Máy mạnh suy nghĩ trong nền: chỉ đi nếu trong lúc nghĩ không có gì thay đổi.
        const so = this.soLuot, ds = van.ds;
        const bd = Date.now();
        // Lỗi khi nghĩ thì đi theo Máy nhanh (chonMayDuPhong), không để máy đứng yên.
        Promise.resolve(kq).catch(() => (this.chonMayDuPhong ? this.chonMayDuPhong(van.tt, van.g, ds) : 0)).then((i) => {
          if (so !== this.soLuot || van !== this.van || van.ds !== ds) return;
          this._dat((van2) => {
            if (!van2.laMay() || van2.ds !== ds) return;
            this.di(i);
          }, Math.max(0, cho - (Date.now() - bd)));
        });
      }, cd.tocDo);
      return;
    }
    if (!v.g && cd.tuGieo) {
      this._dat((van) => {
        if (!van.laMay() && !van.g) this.gieo();
      }, 500);
    } else if (v.ds && v.ds.length === 1 && cd.tuDiMotNuoc) {
      this._dat((van) => {
        if (!van.laMay() && van.ds && van.ds.length === 1) this.di(0);
      }, 900);
    }
  }
}
