// Tham số luật. Mọi con số của luật nằm ở đây để engine không chứa "số ma".
// Đổi bất kỳ tham số nào ở đây là đổi phiên bản luật: tăng LUAT.phienBan.

export const LUAT = Object.freeze({
  phienBan: '1.0.0',

  soDoi: 4,
  soNguaMoiDoi: 4,
  soODuongVong: 56, // mỗi đội 14 ô
  soOMoiDoi: 14,
  buocToiTam: 55, // từ ô ra quân (bước 0) đến tâm (bước 55)
  soNacChuong: 6,

  coBanDau: 300,

  // Tầm xét buộc ra quân: số ô phía trước ô ra quân (phía ngựa đi tới)
  tamBuocRaQuan: 12,

  // Cỏ mỗi con bị đá, theo cú gieo dùng để đá
  coDa: { doi16: 4, doiKhac: 2, thuong: 1 }, // đôi 1-1, 6-6 | đôi 2-2..5-5 | 1-6 và số thường

  coThau: 6, // mỗi đội kia trả
  coMocLenThang: 3, // mốc 6 (sau khi đã có Thầu), mốc 5, mốc 4
  coMocNhich: 2,
  coSap1: 2, // trả cho mỗi đội còn lại

  // Trả cho đội thắng theo hạng của các đội không cháy (tốt nhất -> kém nhất)
  coThuaTheoHang: [6, 8, 10],
  coChay: 20,
  coChayCaBa: 40,

  // ---- Các điểm luật CHƯA được chủ dự án xác nhận (đã hỏi ngày 30/11/2026) ----
  // Gieo đôi hoặc 1-6 mà không có nước hợp lệ: vẫn được gieo tiếp?
  gieoTiepKhiKhongCoNuoc: true,
  // Gieo không phải đôi mà nhiều ngựa mình cùng có tầm đá: tất cả cùng phải đá?
  daHetKhiKhongPhaiDoi: true,
});

export const TEN_DOI = Object.freeze(['Đỏ', 'Xanh', 'Vàng', 'Lục']);
