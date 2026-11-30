# Nhật ký tri thức

Mỗi phiên ghi: đã chạy gì, bao nhiêu ván, kết luận mới, kết luận nào đã thay đổi so với trước (số cũ, số mới, lý do).

## 30/11/2026: Giai đoạn 1, engine luật và bộ kiểm thử

**Luật**
- Chủ dự án làm rõ 4 điểm, đã ghi vào `YEU_CAU.md` và `Luat_choi_Co_ca_ngua.docx`: tâm là ô bình thường (bị đá, không ai vượt qua được); chỉ ngựa trong chuồng đích (nấc 1–6) mới không bị đá; mốc 3 không có khoản cỏ; không giới hạn số lượt.
- Chủ dự án xác nhận thêm 2 điểm (đã ghi vào `YEU_CAU.md` và file Word, tham số trong `src/luat.config.js`, engine vốn đã chạy đúng nên phiên bản luật giữ nguyên 1.0.0):
  - `gieoTiepKhiKhongCoNuoc = true`: gieo đôi hoặc 1-6 mà không có nước hợp lệ vẫn được gieo tiếp.
  - `daHetKhiKhongPhaiDoi = true`: gieo số thường cũng đá hết, đá dây chuyền, đá nhiều ngựa, mỗi bước đúng bằng tổng, đá xong hết lượt. Gieo đôi thì mỗi bước nửa hoặc cả tổng (4-4: 4 hoặc 8) và được gieo tiếp.

**Đã làm**
- Engine luật `src/engine.js` (phiên bản luật 1.0.0), tham số luật `src/luat.config.js`, xúc xắc `src/rng.js`, chạy và phát lại ván `src/van.js`.
- 68 bài kiểm thử (`npm test`), gồm mọi ví dụ trong file luật Word và 6 điểm làm rõ. Kết quả: 68/68 đạt.
- Kết quả chạy 100.000 ván lưu ở `tri_thuc/kiem_thu/ngau_nhien_100k_seed20261130.json`.
- Chạy 100.000 ván, nước đi chọn ngẫu nhiên, kiểm tra bất biến sau từng nước (`npm run mo-phong-ngau-nhien`, seed 20261130, 11 luồng, 40 giây):
  - 0 lỗi, 0 ván treo. Trung bình 418,8 lần gieo mỗi ván, nhiều nhất 990 (ván số 99553).
  - Thắng theo đội: 25.161 / 24.887 / 25.117 / 24.835. Cỏ trung bình cuối ván: 300,07 / 299,93 / 300,08 / 299,92. Tổng cỏ luôn bằng 1.200.
  - Tỉ lệ ván có Thầu: 47,4% (máy ngẫu nhiên, chỉ để tham khảo, không phải tri thức chiến thuật).

**Kết luận chiến thuật**: chưa có (giai đoạn 1 chưa phân tích nước đi).
