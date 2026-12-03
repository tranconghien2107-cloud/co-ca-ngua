// Tham số luật. Mọi con số của luật nằm ở đây để engine không chứa "số ma".
// Đổi bất kỳ tham số nào ở đây là đổi phiên bản luật: tăng LUAT.phienBan.

export const LUAT = Object.freeze({
  phienBan: '1.2.0',

  soDoi: 4,
  soNguaMoiDoi: 4,
  soODuongVong: 56, // mỗi đội 14 ô
  soOMoiDoi: 14,
  buocToiTam: 55, // từ ô ra quân (bước 0) đến tâm (bước 55)
  soNacChuong: 6,

  coBanDau: 300,

  // Tầm xét buộc ra quân: 12 ô liền PHÍA TRƯỚC ô ra quân theo chiều mình đi (bước 1..12 của đội mình),
  // tức ngựa địch nằm trong tầm đá của con mới ra. Chủ dự án xác nhận 30/11/2026 (đóng KĐ1-01, luật 1.1.0).
  tamBuocRaQuan: 12,

  // Cỏ mỗi con bị đá, theo cú gieo dùng để đá
  coDa: { doi16: 4, doiKhac: 2, thuong: 1 }, // đôi 1-1, 6-6 | đôi 2-2..5-5 | 1-6 và số thường

  coThau: 6, // mỗi đội kia trả
  // Thầu 1 quân (luật 1.1.0): lúc lên Thầu, đội đó không còn ngựa nào khác trên đường vòng
  // (từ ô ra quân đến tâm). Ngựa ở chuồng xuất phát và trong chuồng đích không tính. Gấp đôi: mỗi đội kia trả 12.
  coThauMotQuan: 12,
  coMocLenThang: 3, // mốc 6 (sau khi đã có Thầu), mốc 5, mốc 4
  coMocNhich: 2,
  coSap1: 2, // trả cho mỗi đội còn lại

  // Trả cho đội thắng theo hạng của các đội không cháy (tốt nhất -> kém nhất)
  coThuaTheoHang: [6, 8, 10],
  coChay: 20,
  coChayCaBa: 40,

  // ---- Chủ dự án xác nhận ngày 30/11/2026 ----
  // Gieo đôi hoặc 1-6 mà không có nước hợp lệ thì vẫn được gieo tiếp.
  gieoTiepKhiKhongCoNuoc: true,
  // Gieo số thường cũng đá hết, đá dây chuyền, đá nhiều ngựa; mỗi bước đúng bằng tổng.
  daHetKhiKhongPhaiDoi: true,

  // ---- Chủ dự án chốt ngày 03/12/2026 (luật 1.2.0) ----
  // Gieo đôi mà ngựa vào chuồng được bằng cả đôi thì không được vào bằng một nửa (chỉ dùng một nửa để vào chuồng khi
  // cả đôi không vào được: quá nấc 6 hoặc vướng ngựa mình trong chuồng). Ví dụ cách tâm 2 ô gieo 4-4 thì lên thẳng nấc 6;
  // ở tâm gieo 1-1 thì lên nấc 2, không còn chọn nấc 1.
  nuaVaoChuongChiKhiKhongVaoHet: true,
});

export const TEN_DOI = Object.freeze(['Đỏ', 'Xanh', 'Vàng', 'Lục']);

/**
 * Bộ tham số luật theo phiên bản, để xem lại ván đã lưu đúng luật lúc chơi (KĐ5-01).
 * Không ghi phiên bản thì coi là luật hiện tại. Luật 1.0.0 khác hướng buộc ra quân ngay trong engine nên không dựng lại được.
 */
export function luatTheoPhienBan(phienBan) {
  if (!phienBan || phienBan === LUAT.phienBan) return LUAT;
  if (phienBan === '1.1.0') return Object.freeze({ ...LUAT, phienBan: '1.1.0', nuaVaoChuongChiKhiKhongVaoHet: false });
  throw new Error(`Ván chơi theo luật ${phienBan}, phần mềm không còn giữ luật này`);
}
