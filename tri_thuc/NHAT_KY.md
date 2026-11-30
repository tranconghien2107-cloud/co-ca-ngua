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
- Kết quả chạy 100.000 ván lưu ở `tri_thuc/kiem_thu/ngau_nhien_100k_seed20261130_luat1.0.0_loi_thoi.json` (đã lỗi thời từ luật 1.1.0).
- Chạy 100.000 ván, nước đi chọn ngẫu nhiên, kiểm tra bất biến sau từng nước (`npm run mo-phong-ngau-nhien`, seed 20261130, 11 luồng, 40 giây):
  - 0 lỗi, 0 ván treo. Trung bình 418,8 lần gieo mỗi ván, nhiều nhất 990 (ván số 99553).
  - Thắng theo đội: 25.161 / 24.887 / 25.117 / 24.835. Cỏ trung bình cuối ván: 300,07 / 299,93 / 300,08 / 299,92. Tổng cỏ luôn bằng 1.200.
  - Tỉ lệ ván có Thầu: 47,4% (máy ngẫu nhiên, chỉ để tham khảo, không phải tri thức chiến thuật).

**Kết luận chiến thuật**: chưa có (giai đoạn 1 chưa phân tích nước đi).

**Sửa theo kiểm định (KIEM_DINH.md, Cần sửa)**
- KĐ1-02 đã sửa: script mô phỏng không còn trả lại kết quả cũ. Checkpoint lưu vân tay sha256 của mã engine, luật, xúc xắc và script. Đợt đã xong, khác vân tay, hoặc có `--chay-lai` thì chạy lại từ đầu; chạy tiếp từ checkpoint dở thì in cảnh báo. Đã thử: ngắt giữa chừng rồi chạy tiếp cho kết quả trùng với chạy lại từ đầu.
- Chạy lại 100.000 ván (seed 20261130, vân tay 828c0e09c6c022b4): kết quả trùng từng con số với lần đầu, 0 lỗi, 0 treo.
- KĐ1-04 đã sửa câu "đá được ngựa thì không được thêm lượt" trong `YEU_CAU.md` cho khớp luật.
- KĐ1-05: chú thích `tamBuocRaQuan` ghi rõ cách hiểu hiện tại (xét 12 ô sau lưng ô ra quân) và việc chưa được xác nhận.
- Còn chờ chủ dự án: KĐ1-01 (hướng xét buộc ra quân), KĐ1-03 (đá bằng 1-6 có gieo tiếp không; file Word ghi là có).

## 30/11/2026 (phiên 2): Luật 1.1.0, hướng buộc ra quân và Thầu 1 quân

**Luật** (chủ dự án quyết định, phiên bản luật 1.0.0 → 1.1.0)
- Buộc ra quân xét 12 ô **phía trước** ô ra quân theo chiều mình đi (ngựa địch trong tầm đá của con mới ra), không phải sau lưng. Đóng KĐ1-01. Engine trước đây làm theo cách sau lưng.
- Thầu 1 quân: lúc lên Thầu mà đội không còn ngựa nào khác trên đường vòng thì mỗi đội kia trả 12, đội Thầu thu 36 (gấp đôi Thầu thường 6 và 18). Tham số `coThauMotQuan`, sự kiện `thau` có thêm `motQuan`.
- Ghi chú: đội đã có ngựa trong chuồng đích không thể lên Thầu (không vượt ngựa mình trong chuồng), nên chỉ ngựa trên đường vòng quyết định Thầu 1 quân.
- Anh Hiền đã xác nhận (07:11): ngựa chưa ra quân hoặc đã bị đá về chuồng xuất phát không tính là trên sân; chính con lên Thầu là con duy nhất trên sân mới là Thầu 1 quân; ván chỉ có một Thầu, đã có Thầu thì đội chỉ có 1 ngựa lên thẳng 6 tính như bình thường (mốc 6 lên thẳng, 3 cỏ). Engine vốn đã chạy đúng cả 3 điểm, chỉ thêm 2 test (77/77 đạt), không cần chạy lại mô phỏng.

**Đã làm**
- Sửa `src/engine.js` (`buocRaQuan`, `xuLyVaoNac`), `src/luat.config.js`. Sửa 5 test cũ theo luật mới, thêm 6 test. `npm test` 75/75 đạt.
- File Word luật: bản cũ giữ ở `luat_cu/Luat_choi_Co_ca_ngua_luat_1.0.0.docx`, bản mới sửa mục IV ưu tiên 2 và thêm 3 đoạn Thầu 1 quân ở mục V.2.
- Chạy 100.000 ván (seed 20261130, luật 1.1.0, vân tay 38c80149aa9a78cf, 41 giây, 11 luồng): 0 lỗi, 0 treo. Trung bình 420,5 lần gieo mỗi ván (cũ 418,8), nhiều nhất 1.028 (ván 62702). Thắng theo đội 24.860 / 25.076 / 25.012 / 25.052. Tỉ lệ ván có Thầu 47,6% (cũ 47,4%). Tổng cỏ luôn 1.200.
- Kết quả 100.000 ván của luật 1.0.0 đổi tên thành `..._luat1.0.0_loi_thoi.json`, không trộn với số liệu mới.

**Kết luận đã thay đổi**: chưa có kết luận chiến thuật nào, nên không có gì phải cập nhật.

**Cho kiểm định**: bộ luật tham chiếu `test_kiem_dinh/tham_chieu.js` vẫn theo luật 1.0.0 nên 4 test kiểm định lệch (2 so chéo, KĐ Thầu khi đội khác lên 6 trước vì Đỏ chỉ có 1 ngựa nên giờ là Thầu 1 quân, KĐ buộc ra quân sau lưng). Luồng xây dựng không sửa thư mục kiểm định.
