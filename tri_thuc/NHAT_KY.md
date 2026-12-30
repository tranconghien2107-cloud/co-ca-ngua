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

## 30/11/2026 (phiên 2, tiếp): Giai đoạn 2, bộ phân tích nước đi

**Đã làm** (luật 1.1.0, máy v001, phân tích 0.1.0)
- Máy chơi v001 (`src/may.js`, `tri_thuc/may_choi/v001.json`): trọng số đặt tay, ưu tiên cỏ thu ngay, tránh đứng trong tầm đá, đi xa, ra quân, vào chuồng. Đo nhanh với 3 máy ngẫu nhiên: thắng 30% (gốc 25%). Chưa rèn luyện, giai đoạn 4 sẽ làm.
- Cỏ kỳ vọng cả ván cho từng nước (`src/phan_tich.js`): mỗi nước mô phỏng chơi tiếp đến hết ván, mọi nước dùng chung dãy xúc xắc nên chênh lệch giữa hai nước ít nhiễu. Có sai số 95% của từng nước và của chênh lệch (tính bên trong, không hiện cho người xem). Chênh nhỏ hơn sai số thì nói "gần như ngang nhau". Chia cỏ thành 6 khoản (đá được, bị đá, Thầu, mốc, sập 1, thắng thua cuối ván) để giải thích dài hạn.
- Khả năng bị đá ở lượt sau (`src/rui_ro.js`): duyệt chính xác 36 khả năng gieo của từng đội địch, tính cả gieo tiếp (tới 4 lần liền), đá nối, ra quân đá. Đã so với mô phỏng 100.000 lần: lệch dưới 0,1 điểm phần trăm. Ba đội địch được gộp theo 1 − (1 − p1)(1 − p2)(1 − p3), tức bỏ qua việc đội địch trước làm đổi thế cờ của đội sau; đội đi ngay sau mình thì chính xác hoàn toàn.
- Lời giải thích tiếng Việt (`src/giai_thich.js`) theo YEU_CAU.md mục 3.C.1.
- Lưu tri thức (`src/tri_thuc.js`, `tri_thuc/the_co/`): mỗi thế cờ + cú gieo một file, cộng dồn theo (máy, luật), lần chạy sau tiếp tục chỉ số mô phỏng nên không lặp ván. Đổi luật thì số liệu cũ bị đánh dấu lỗi thời.
- Script `npm run phan-tich` chạy nhiều luồng. Có chế độ chưa gieo (trung bình 36 khả năng gieo).
- `npm test` 89/89 đạt (thêm 12 test).

**Thế cờ mẫu đã phân tích** (`tri_thuc/the_co/mau/`, máy v001)
- Đỏ ở ô 52 gieo 4-5: lên Thầu hơn đi con khác 29,4 cỏ (sai số 1,5; 4.000 ván mỗi nước).
- Đỏ ở tâm gieo 1-1 (còn quân trong chuồng): ra quân tốt nhất. Lên nấc 2 kém 33,6 cỏ, nhích nấc 1 (sập 1) kém 52 cỏ, vì vào chuồng sớm làm mất cơ hội Thầu và chặn nấc cho các ngựa sau (4.000 ván mỗi nước).
- Đỏ có ngựa ở ô 24 bị Xanh đứng sau 6 ô, gieo 2-3: chạy ngựa bị đe doạ hay đi ngựa khác gần như ngang nhau (0,3 cỏ, sai số 1,4; 5.000 ván mỗi nước). Ghi làm bằng chứng đầu tiên của giả thuyết C1, trạng thái "đang kiểm".

**Kết luận chiến thuật**: chưa chốt kết luận nào. Mọi con số trên phụ thuộc máy v001 dùng để mô phỏng; có máy mạnh hơn thì phải phân tích lại.

## 30/11/2026 (phiên 2, tiếp): Sửa giai đoạn 2 theo kiểm định (KĐ2-01 đến KĐ2-04)

- KĐ2-01: khả năng bị đá giờ duyệt 3 đội địch nối tiếp đúng thứ tự (thế cờ sau lượt đội trước là đầu vào của đội sau), không còn gộp như độc lập. `theoDoi[e]` là khả năng bị đội e đá theo đúng thứ tự, cộng lại bằng `tong`. Số thế cờ phải duyệt lên tới hàng trăm nghìn, nên bỏ các nhánh xác suất nhỏ nhất (tổng tối đa 1%) và chia việc cho nhiều luồng. Con số tính ra chỉ có thể thấp hơn con số thật, tối đa `saiSoToiDa` (khoảng 1 điểm %); đo thực tế việc bỏ nhánh làm con số đổi dưới 0,05 điểm %. Tầm cắt nhánh tính cả đá dây chuyền (KĐ2-05).
- KĐ2-02: nước còn được gieo tiếp thì rủi ro tính sau khi mình gieo tiếp xong (máy chọn nước), rồi mới tới 3 đội địch; lời giải thích ghi rõ điều này. Thế cờ loại này tốn thời gian nhất (khoảng 50 giây cho 3 nước).
- KĐ2-03: mỗi kết quả trong kho tri thức lưu vân tay sha256 của engine, luật, máy chơi, cách tính, xúc xắc. Khác vân tay thì kết quả cũ lỗi thời, làm lại từ 0. Script dừng nếu trọng số trong `tri_thuc/may_choi/v001.json` khác `src/may.js`. Các kết quả mẫu cũ (chưa có vân tay) đã bị đánh dấu lỗi thời và chạy lại.
- KĐ2-04: mục "Yếu tố khác" luôn hiện: từng ngựa có mấy ngựa địch phía sau trong 12 ô (đội nào, cách mấy ô; không tính ngựa địch đã sát tâm của nó), ngựa đứng trong tầm buộc ra quân của địch, đội nào đủ gần để lên Thầu.
- Anh Hiền chốt: chênh dưới 0,5 cỏ thì luôn ghi "ngang nhau" (YEU_CAU.md mục 3.C.1).
- KĐ2-06 (chế độ chưa gieo hơi cao hơn thật vì lấy số lớn nhất trong các ước lượng có nhiễu): ghi nhận, chưa sửa.
- `npm test` 92/92 đạt. Kết quả 3 thế cờ mẫu cập nhật ở `tri_thuc/the_co/mau/ket_qua_mau.txt` (8.000 ván mỗi nước). Kết luận không đổi: lên Thầu hơn khoảng 29 cỏ; ở tâm gieo 1-1 thì ra quân tốt nhất; chạy hay đứng ở thế cờ C1 vẫn ngang nhau.

## 30/11/2026 (phiên 2, tiếp): Giai đoạn 3, giao diện

**Đã làm**
- Giao diện web trong `web/` (HTML + JS thuần, dùng chung `src/`), chạy bằng `npm run web` rồi mở `http://localhost:8080/web/`.
- Bàn cờ 15 × 15 hình chữ thập: 56 ô đường vòng đi ngược chiều kim đồng hồ, ô ra quân có viền và mũi tên màu đội, tâm có chữ T, chuồng đích 6 nấc đi vào ô giữa có cúp, chuồng xuất phát ở 4 góc. Tham khảo ý từ ảnh anh Hiền gửi, không chép bố cục.
- Chơi: 4 vị trí Người hoặc Máy (máy v001), gieo bằng xúc xắc thật (crypto), tự gieo, tự đi khi chỉ có một nước, tốc độ máy, tô sáng ngựa đi được, chạm ngựa hoặc chọn trong danh sách, gợi ý nước tối ưu, hoàn tác (chỉ chế độ tập), nhật ký, cỏ hiện +/− đỏ xanh nhấp nháy và đổi chậm. Mỗi nước tự lưu ván vào máy.
- Sắp thế cờ: kéo thả ngựa vào ô, nấc, chuồng; nhập cỏ (tổng phải 1.200), Thầu, lượt, xúc xắc chọn sẵn hoặc ngẫu nhiên; hiện mốc đã chốt; lưu, mở, xoá, xuất và nhập mã ngắn hoặc JSON; Chơi tiếp hoặc Phân tích.
- Phân tích trong game (KĐ2-09): bảng lợi thế bằng cỏ hiện sau khoảng 0,5 giây và cập nhật dần; khả năng bị đá tính nền sau, có nút dừng; kết quả rủi ro được nhớ lại để không tính lại. Đo trên Chrome giả lập điện thoại, CPU chậm 4 lần, 4 worker: thế cờ còn gieo tiếp mất khoảng 37 giây cho phần rủi ro, bảng lợi thế vẫn hiện sau 0,5 giây. Không hiện sai số, tỉ lệ thắng.
- Ván đã lưu: xem lại từng nước, "Xem lại sau ván" tìm các nước người chơi đi kém nước tối ưu nhiều cỏ nhất; xuất toàn bộ dữ liệu (tri thức, ván, thế cờ) ra file JSON để đưa vào `tri_thuc/`.
- Mẹo ưu tiên: hiện `tri_thuc/MEO_UU_TIEN.md`.
- Chạy không cần mạng (service worker), thêm vào màn hình chính iPhone (manifest, biểu tượng). Cần https, tức là phải đưa lên mạng (GitHub Pages) mới dùng được trên iPhone.
- Sửa KĐ2-10 (ngựa địch phía sau bị chắn thì ghi rõ), KĐ2-11 (câu "cách nấc 6 là … bước").
- `npm test` 99/99 đạt (thêm test hình học bàn cờ, điều khiển ván, hoàn tác, chơi tiếp từ thế cờ sắp, ngựa bị chắn).
- Chạy thử thật trên Chrome (không giao diện) bằng kịch bản tự động: chơi, gợi ý, chạm ngựa, hoàn tác, kéo thả, phân tích, xem lại và đánh giá ván. Không có lỗi trên trang.

**Chưa làm**: đưa lên GitHub Pages (cần tài khoản của anh Hiền).

## 30/11/2026 (phiên 2, tiếp): Sửa giai đoạn 3 theo kiểm định (KĐ3-01 đến KĐ3-04)

- KĐ3-01 (lỗi nặng): máy tự gieo và tự chọn nước thay người. Lịch tự động tách ra `web/tu_dong.js`: mọi hẹn giờ mang số lượt lúc đặt, có thay đổi thì hẹn giờ cũ tự bỏ; hẹn giờ máy kiểm lại lượt có phải của máy; người chỉ được tự gieo khi bật Tự gieo, chỉ tự đi khi đúng một nước. Thêm 3 test với đồng hồ giả (30 seed thế cờ của kiểm định, đổi tab, bỏ ván, tự gieo). Chạy lại tái hiện của kiểm định trên Chrome: chờ 20 giây, không có nước nào của Đỏ.
- KĐ3-02: xúc xắc đặt ở hàng giữa chuồng, tên đội xuống đáy chuồng, không che ngựa.
- KĐ3-03: trên điện thoại, nút Gieo, Gợi ý, Hoàn tác và danh sách nước ghim ở đáy màn hình.
- KĐ3-04: "Chơi tiếp từ thế cờ này" vẽ đúng thế cờ đã sắp, ghi rõ sẽ chơi tiếp từ đó.
- `npm test` 102/102 đạt.

## 01/12/2026: Giai đoạn 4, phòng thí nghiệm chiến thuật

**Máy chơi**
- Thêm 10 yếu tố chiến thuật có trọng số vào máy (`src/may.js`, `YEU_TO`): mở chuồng (theo địch đã có quân chưa, theo số nhỏ/vừa/lớn), đi bầy, chạy đầu đàn, vào nấc thấp, chờ Thầu, tránh sập 1. Máy v001 vẫn chơi y như cũ (đã so 200 ván: giống hệt).
- Giải đấu nhiều luồng: khoảng 2.200 ván mỗi giây trên 11 luồng.
- Máy tự điều chỉnh (`scripts/toi_uu_may.js`, tiến hoá, ứng viên hơn rõ thì đấu lại bằng xúc xắc mới):
  - v002 (12 vòng từ v001): đấu 1 v002 với 3 v001, 100.000 ván: **+7,18 ± 0,23 cỏ mỗi ván**.
  - v003 (14 vòng từ v002): đấu 1 v003 với 3 v002, 100.000 ván: **+1,65 ± 0,21 cỏ mỗi ván**.
  - Thay đổi lớn nhất: coi trọng cỏ thu ngay hơn, đứng chặn trước ô ra quân địch, giữ ngựa gần tâm chờ Thầu, tránh vào nấc 2, 3 sớm, hạn chế mở chuồng khi địch đã có quân.
- Bộ phân tích và giao diện vẫn dùng v001; cài máy mạnh nhất là việc của giai đoạn 5.

**Kiểm chứng giả thuyết** (máy v003, mỗi cách chơi 30.000 ván, seed 20261210, tổng 780.000 ván; chi tiết `tri_thuc/thi_nghiem/gia_thuyet_v003.json`, báo cáo `tri_thuc/MEO_UU_TIEN.md`)
- Xác nhận: F3 giữ ngựa gần tâm chờ Thầu (+0,7; không chờ −1,7).
- Bác bỏ: A1 ưu tiên mở chuồng (−1,6); A2 mở chuồng khi địch đã có quân (−1,6); A3 mở chuồng bằng số nhỏ (−0,9), vừa (−0,6), lớn (−0,5); F1 vào luôn nấc 2, 3 (−0,9).
- Tuỳ tình huống: C2 ra nhiều quân (−1,0) hay ít quân (−0,7) đều thiệt, giữ mức như máy.
- Chưa thấy khác biệt (dưới 0,5 cỏ): A2 khi địch chưa có quân, B1 đi bầy hay đầu đàn, C1 chạy khỏi tầm đá, F4 sập 1, G1 chặn chuồng địch.
- Chưa kiểm bằng giải đấu (cần thế cờ cụ thể): C3, D1, E1, F2, G2.
- Kết luận thay đổi so với trước: C1 trước đó có 1 thế cờ (ngang nhau 0,3 cỏ, máy v001), nay giải đấu v003 vẫn ngang nhau. Không có kết luận nào bị đảo.

**Máy mô phỏng người**: khung học trọng số từ ván người chơi (`scripts/may_nguoi.js`), thử với "người giả" là máy v003 thì học lại trùng trên 75% lựa chọn. Chờ anh Hiền chơi khoảng 20 ván và xuất dữ liệu vào `tri_thuc/van_nguoi_choi/`.

**Test**: `npm test` 108/108 đạt.

## 03/12/2026: Luật 1.2.0 (vào chuồng bằng đôi)

- Anh Hiền chốt: gieo đôi mà ngựa vào chuồng được bằng cả đôi thì không được vào bằng một nửa (ví dụ cách tâm 2 ô gieo 4-4 lên thẳng nấc 6, gieo 3-3 lên thẳng nấc 4). Chỉ khi cả đôi không vào được (quá nấc 6 hoặc vướng ngựa mình trong chuồng) mới vào bằng một nửa. Ở tâm gieo 1-1 chỉ còn lên nấc 2 (bỏ lựa chọn nhích nấc 1 đã chốt ngày 30/11).
- Tham số `nuaVaoChuongChiKhiKhongVaoHet`, luật 1.1.0 → 1.2.0. File Word cập nhật, bản 1.1.0 giữ ở `luat_cu/`. `npm test` 112/112.
- Chạy lại 100.000 ván (seed 20261130): 0 lỗi, 0 treo, trung bình 416,4 lần gieo mỗi ván, tỉ lệ ván có Thầu 49,1%. Kết quả luật 1.1.0 đổi tên thành `_loi_thoi`.
- Các kết quả phân tích và giải đấu cũ thuộc luật 1.1.0: vân tay đổi nên kết quả phân tích lưu sẽ tự tính lại. Máy v006 vẫn dùng được (luật chỉ bớt một số nước kém).

## 03/12/2026: Sửa theo kiểm định luật 1.2.0 (KĐ5-01 đến KĐ5-06)

- KĐ5-01: `luatTheoPhienBan()` trong `src/luat.config.js` dựng lại bộ luật 1.1.0 (luật 1.0.0 khác hướng buộc ra quân trong engine nên báo không còn giữ). `phatLaiBanGhi` mặc định dùng luật ghi trong bản ghi. `scripts/danh_gia_quyet_dinh.js` phát lại ván luật cũ bằng luật lúc chơi và bỏ những lần chọn mà luật hiện tại cho danh sách nước khác. `hoc_tu_tinh_huong.js --bai-hoc` vốn đã bỏ bài học không khớp luật. Test mới trong `test/giao_dien.test.js`.
- KĐ5-02: máy rèn bằng `hoc_tu_tinh_huong.js` ghi `LUAT.phienBan` và seed xác nhận. `v006.json`: thêm seed cho thành tích cũ (luật 1.1.0) và dòng thành tích luật 1.2.0 do kiểm định đo (+3,49 ± 0,21 với v005, seed 941000001).
- KĐ5-03: sửa câu "nhích từ tâm lên nấc 1" trong YEU_CAU.md và file Word mục V.5; sửa ghi chú `phien_ban.json`.
- KĐ5-04: máy mạnh suy nghĩ chỉ so trên các đợt mà mọi nước đều chơi xong (cùng xúc xắc). Nghĩ lỗi hoặc chưa xong đợt nào thì đi theo Máy nhanh (`chonMayDuPhong`).
- KĐ5-05: `src/may_suy_nghi.js` chơi thử bằng `taoChonNuocMay` (có yếu tố mở rộng).
- KĐ5-06: service worker tải sẵn tệp máy mạnh nhất (bộ nhớ đệm v12).
- `npm test` 113/113, test kiểm định 40/40.

## 03/12/2026: Giai đoạn 5 bắt đầu, bộ não (mạng nơ-ron)

- `src/nao.js`: mã hoá thế cờ nhìn từ đội vừa đi (xoay màu và bàn cờ), mạng 1 lớp ẩn đoán cỏ cuối ván. Máy bộ não thử từng nước và chọn nước bộ não đoán tốt nhất (chưa nghĩ trước nhiều nước).
- `scripts/ren_nao.js`: mỗi vòng sinh 30.000 ván tự chơi (vòng đầu bằng v006), học, rồi đấu 1 bộ não với 3 v006 (20.000 ván).
- Đợt 1 (`nao_001`, 96 nơ-ron ẩn): -2,98 → -1,88 → -1,02 cỏ mỗi ván so với v006 sau 3 vòng (± 0,45). Tiến dần, chưa vượt v006.

## 07/12/2026: Dữ liệu anh Hiền xuất 07/12, rà cháy và đánh số ngựa

- Dữ liệu: `tri_thuc/van_nguoi_choi/xuat_2026-12-07.json` (22 ván, 2 ván chưa xong, 2 ván anh tự chơi cả 4 đội, 930 bài học của Máy mạnh).
- Cháy: ván 04/12 lúc 7h37 (van-1796343795924) tính đúng. `scripts/kiem_chay.js` tính lại khoản trả cuối ván bằng cách viết độc lập từ YEU_CAU.md và so với engine: 39 ván người chơi (10 ván 1 đội cháy, 1 ván 2 đội cháy) và 30.000 ván v006 tự chơi (6.135 ván cháy 1 đội, 1.117 ván cháy 2, 128 ván cháy cả 3): 0 lệch, tổng cỏ luôn 1.200.
- Lỗi đánh số ngựa: màn Sắp thế cờ giữ thứ tự ngựa theo lúc đặt, nên Phân tích gọi sai "ngựa 1, 2...". 30/83 thế cờ đã phân tích bị lệch. Sửa: `capNhatSap` sắp lại ngựa theo độ xa. Kết quả cũ lệch tự bị gạt sang "lỗi thời" (danh sách nước khác). Ván chơi: 22 ván, mọi nước đều đúng thứ tự.
- Đánh giá 616 lần anh phải chọn (v006 chơi thử 1.000 ván mỗi nước): anh thiệt trung bình 0,25 cỏ/lần, v006 0,44, v005 0,63. Anh vẫn chọn tốt hơn máy ở mọi loại tình huống, trừ nhích trong chuồng (ngang nhau).

## 07/12/2026: Giai đoạn 5, máy v007 (máy ghép) vào game

- Bộ não đơn (nao_003, 96 nơ-ron ẩn, khoảng 1,3 triệu ván tự chơi) ngang v006 (+0,01 đến +0,08 ± 0,46), không vượt được: sai số đoán cỏ cuối ván dừng ở khoảng 22,9 cỏ.
- Máy ghép (`taoChonNuocGhep` trong `src/nao.js`): điểm v006 + h × cỏ bộ não đoán. Thử h = 0,3 đến 25 (20.000 ván mỗi mức), tốt nhất h từ 3 đến 6. Xác nhận 100.000 ván với 3 v006: h = 5 được +0,78 ± 0,21 (seed 20261231, chọn trong 3 ứng viên), lần xác nhận độc lập +0,71 ± 0,21 (seed 941000001). Lưu thành `tri_thuc/may_choi/v007.json`, `phien_ban.json` mayManhNhat = v007 (anh Hiền đồng ý thay máy mạnh hơn trong ngày 07/12).
- Rèn bộ não bằng máy ghép tự chơi (nao_004) không tốt hơn nao_003.
- v007 kiểu cũ (máy trọng số rèn từ 2.500 tình huống, 927 bài học Máy mạnh, 544 thế cờ trong ván anh, 46 thế cờ anh đã phân tích; đáp án luôn do chơi thử): +0,35 ± 0,21, chưa đủ rõ nên không dùng (báo cáo `hoc_tinh_huong_v007.json`).
- Giao diện: `taoChonNuocMay` nhận máy có bộ não; worker nhận bộ não một lần rồi gọi theo tên; vân tay gồm `src/nao.js`; bộ nhớ đệm v14. Máy mạnh v007 suy nghĩ 6 giây chơi thử khoảng 3.300 ván (v006 khoảng 4.800). Máy ghép chậm hơn v006 khoảng 28%.

## 08/12/2026: Thử nâng cấp sau v007, kiểm lại mẹo theo luật 1.2.0

- Bộ não lớn (nao_005, 192 nơ-ron ẩn, 10 vòng × 100.000 ván): tốt nhất ngang v006 (vòng 4). Ghép với v006 (hệ số 5): +0,19 ± 0,20 so với v006 (100.000 ván, seed 20261240), kém v007. Không dùng.
- Máy mạnh "loại dần nước kém" (`scripts/thu_suy_nghi.js`, 150 thế cờ từ 3 nước trở lên, 3.300 ván mỗi lần nghĩ, "thật" 8.000 ván riêng): chia đều thiệt 0,161 cỏ mỗi lần chọn; loại dần thiệt 0,187 đến 0,312. Giữ cách chia đều.
- Mẹo: thử kiểm bằng v007 thì mọi biến thể gần như không khác (bộ não hệ số 5 lấn át phần trọng số), nên kết quả bỏ (`thi_nghiem/gia_thuyet_v007_khong_dung.json`). Kiểm bằng v006, luật 1.2.0: 40.000 ván mỗi biến thể (seed 20261251), đo lại 60.000 ván (seed 20261252). `kiem_gia_thuyet.js` giờ giữ phần mở rộng và bộ não của máy gốc khi tạo biến thể. Bản Mẹo mới: `tri_thuc/MEO_UU_TIEN_luat1.2.0_cho_duyet.md`, chờ anh Hiền duyệt; bản đang chạy trên web giữ nguyên.
- Đánh giá lại 616 lần anh Hiền chọn, chơi thử bằng v007 (`danh_gia_xuat_2026-12-07_nen_v007.json`): anh thiệt 0,26 cỏ mỗi lần, v006 0,38, v007 0,41. v007 thắng v006 khi đấu cả ván, nhưng ở đúng các thế cờ anh gặp thì chọn không tốt hơn v006.

## 08/12/2026 (chiều): Phân tích sâu để dạy bộ não (`scripts/ren_nao_sau.js`)

- Thế cờ lấy từ ván v007 tự chơi, mỗi nước chơi thử 200 ván bằng v007 (cùng xúc xắc), dạy tiếp bộ não của v007.
- Lần 1 (15.000 thế cờ, học giá trị tuyệt đối): 1 máy mới với 3 v007: −1,22 ± 0,26 cỏ mỗi ván. Bộ não lệch khỏi phần đã học từ tự chơi.
- Lần 2 (12.000 thế cờ, seed 20261261, học chênh lệch giữa các nước cùng thế cờ): −0,30 ± 0,26. Trên 10% thế cờ giữ lại để kiểm tra, bộ não chọn đúng nước tốt nhất 65–66%, không tiến bộ.
- Bài học: 200 ván mỗi nước còn quá nhiễu (sai số khoảng 1,6 cỏ mỗi nước, trong khi chênh giữa các nước thường chỉ 1–2 cỏ), và 12.000 thế cờ là quá ít so với khoảng 28.000 trọng số của bộ não. Muốn cách này có tác dụng thì cần vài nghìn ván mỗi nước và hàng trăm nghìn thế cờ, tức nhiều ngày máy chạy. v007 giữ nguyên trong game. Dữ liệu đã phân tích lưu ở `checkpoints/` để dùng lại.

## 09/12/2026: v008, bộ não rèn bằng đích TD(λ) (anh Hiền yêu cầu rèn và nâng cấp máy mạnh)

- Tiến hoá trọng số của v007 (`toi_uu_may.js`, nay giữ bộ não và chỉnh cả hệ số bộ não): 42 vòng × 6 ứng viên × 40.000 ván, không ứng viên nào thắng rõ. Trọng số của v007 coi như đã tối ưu theo cách này. Nhật ký: `tri_thuc/thi_nghiem/toi_uu_v007_42_vong.log`.
- Rèn bộ não bằng đích TD(λ = 0,7) thay cho cỏ cuối ván (`ren_nao.js --td 0.7`): đích của một thế cờ trộn số cỏ bộ não đoán ở các nước sau của chính đội đó với cỏ cuối ván, nên ít nhiễu hơn nhiều (sai số đoán khoảng 5 cỏ thay vì 23 cỏ). Từ nao_003, 40 vòng × 40.000 ván máy ghép tự chơi, tốc độ học 0,002. Đấu thử mỗi vòng 60.000 ván với 3 v007: tăng dần từ +0,2 lên khoảng +0,7 cỏ mỗi ván.
- v008 = trọng số v007 + 5 × bộ não nao_007. Xác nhận bằng xúc xắc mới, 100.000 ván mỗi lần: 1 v008 với 3 v007 được +0,44 và +0,66 ± 0,20 cỏ so với 300 (v007 âm); chiều ngược 1 v007 với 3 v008 thì v007 −0,65 ± 0,20. v008 thay v007 làm máy mạnh nhất trong game (anh Hiền yêu cầu nâng cấp, 09/12).
- Bài học: với trò chơi nhiều may rủi, đích TD hiệu quả hơn hẳn đích cỏ cuối ván và hơn phân tích sâu 200 ván mỗi nước. Kết quả còn đang tăng, nên rèn tiếp từ nao_007.

## 23/12/2026: v009, bộ não lớn gấp đôi học từ v008 (anh Hiền yêu cầu rèn tiếp cho máy mạnh lên)

- Rèn tiếp bộ não cỡ cũ (96 nơ-ron ẩn) từ nao_007 bằng TD, 40 vòng đấu với v008 (10/12, nao_008): không hơn v008. Bộ não cỡ này coi như đã học hết sức.
- Thêm `ren_nao.js --hoc-tro N --thay-sau K`: bộ não mới N nơ-ron ẩn; K vòng đầu dữ liệu do thầy (máy ghép với bộ não --tu) tự chơi và tính đích TD, sau đó học trò tự chơi. Rèn nao_009: 192 nơ-ron, thầy nao_007, 15 vòng thầy, 60 vòng × 40.000 ván, tốc độ học 0,004. Đấu thử mỗi vòng 60.000 ván với 3 v008: vòng đầu −0,47, bắt kịp sau khoảng 8 vòng, các vòng cuối trung bình khoảng +0,06.
- v009 = trọng số v007 + 5 × nao_009_tot (vòng 39). Xác nhận bằng xúc xắc mới, 400.000 ván mỗi lần: 1 v009 với 3 v008 được +0,15 và +0,09 ± 0,10; chiều ngược 1 v008 với 3 v009 thì v008 −0,12 ± 0,10. Bản cuối (vòng 60) chỉ −0,01 ± 0,10 nên không dùng. v009 thay v008 trong game.
- Bài học: bộ não lớn hơn chỉ thêm khoảng +0,1 cỏ mỗi ván, nhỏ hơn nhiều so với lần chuyển sang đích TD (+0,5). Kết quả giữa các vòng dao động mạnh, nên phải chọn bản tốt nhất rồi xác nhận lại bằng xúc xắc mới và nhiều ván.
- Rèn tiếp nao_009_tot bằng TD (tốc độ học 0,002, 60 vòng, đấu thử với 3 v009, nao_010): các vòng xoay quanh 0. Bản tốt nhất (vòng 27, +0,38 lúc đấu thử) xác nhận bằng 400.000 ván xúc xắc mới chỉ được +0,02 ± 0,10. Không thay v009. Bộ não 192 nơ-ron cũng đã chạm trần sau một đợt rèn.
- Bộ não 384 nơ-ron học từ nao_009_tot (12 vòng thầy, 60.000 ván mỗi vòng, tốc độ học 0,003, nao_011): 36 vòng đấu thử với 3 v009 gần như toàn âm, trung bình khoảng −0,15. Dừng ở vòng 37 vì phiên kết thúc; không chạy tiếp. Lớn hơn nữa không giúp, có lẽ vì cần nhiều dữ liệu hơn hẳn so với số trọng số.
- Bộ não 192 nơ-ron mới học từ nao_009_tot, đích TD λ = 0,8, 50 vòng (nao_012): đấu thử quanh 0. Xác nhận 400.000 ván với 3 v009: bản tốt nhất (vòng 21) −0,11, bản cuối −0,13 (± 0,10). Không hơn v009.
- Hệ số bộ não của v009: 3, 7, 10 thay cho 5, mỗi mức 400.000 ván với 3 v009: −0,12, +0,00, −0,08 (± 0,10). Giữ 5.
- Máy nhìn trước một lần gieo (`nhinTruoc: 3` trong file máy, `taoChonNuocGhepNhinTruoc` trong src/nao.js): với 3 nước tốt nhất, lấy trung bình bộ não qua 36 khả năng của lần gieo kế tiếp. 200.000 ván với 3 v009: +0,05 ± 0,14, không hơn. Bộ não đã tự tính phần may rủi của lần gieo sau khá tốt.
- Rèn với 150.000 ván mỗi vòng (nao_013, tốc độ học 0,001): hết bộ nhớ ở vòng 5; 4 vòng đầu +0,03, −0,05, −0,05, −0,08. Bỏ.
- Ghép bộ não (`scripts/ghep_nao.js`, nối lớp ẩn, lấy trung bình): 2 bộ não (nao_009_tot, nao_010_tot) +0,02 ± 0,10. 4 bộ não (thêm nao_013, nao_012_tot, 768 nơ-ron) với 3 v009: +0,10 và +0,18 ± 0,10; chiều ngược v009 −0,07. Mạnh hơn nhưng chậm gấp khoảng 4 lần, mà máy trong game suy nghĩ theo thời gian (6 giây) nên sẽ mô phỏng được ít ván hơn. Vì vậy thử dạy lại một bộ não 192 nơ-ron bắt chước bộ ghép 4 (nao_014).
- Dạy bộ não 192 nơ-ron bắt chước bộ ghép 4 (nao_014: 30 vòng học trò mới; nao_015: thêm 40 vòng, `--thay`): xác nhận với 3 v009 chỉ −0,11 (bản tốt nhất) và +0,01 (bản cuối). Bộ não nhỏ không bắt chước kịp.
- Tăng tốc bộ não lúc chơi (src/nao.js): bộ não nạp từ file giữ thêm bản trọng số chuyển vị và dùng tanh xấp xỉ Padé (sai lệch dưới 0,0001); lúc học vẫn như cũ. Một lần đoán: v009 5,3 → 4,0 µs, bộ ghép 4: 20 → 14,7 µs. Mô phỏng 20.000 ván 4 máy: v009 16 → 15 giây, bộ ghép 4: 37 → 23 giây.
- v010 = bộ ghép 4 bộ não. Lần xác nhận thứ ba (đã dùng cách tính nhanh), 400.000 ván với 3 v009: +0,16 ± 0,10. Tổng cộng +0,10, +0,18, +0,16; chiều ngược v009 −0,07. v010 thay v009 trong game (anh Hiền cho phép tự thay và đẩy GitHub khi kết quả đạt). Đổi lại, v010 chậm hơn v009 khoảng 1,5 lần, nên máy mạnh (nghĩ 6 giây) thử được ít ván hơn một chút.
- Bài học: ghép nhiều bộ não rèn riêng (lấy trung bình) cho thêm khoảng +0,15 cỏ, trong khi rèn tiếp một bộ não hay làm bộ não to hơn đều không thêm được gì. Mỗi đợt rèn mới, kể cả đợt không thắng, vẫn có thể góp một bộ não vào bộ ghép.

## 28–29/12/2026: Máy mạnh chơi thử ngắn rồi để bộ não đoán (anh Hiền yêu cầu rèn tiếp liên tục)

- Rèn nao_016 (192 nơ-ron, thầy nao_009_tot, 10 vòng thầy, đấu thử với v009): bị ngắt ở vòng 25 khi máy tạm dừng; bản tốt nhất vòng 21. Ghép thành bộ 5 bộ não với 3 v010: +0,03 ± 0,10. Thêm nao_015 thành bộ 6: +0,00 ± 0,10. Bộ ghép đã bão hoà.
- Rèn nao_017: nao_009_tot học tiếp từ ván và đích TD của chính v010 (`--thay v010 --thay-sau 30`), ngắt ở vòng 24. Đấu riêng với 3 v010: −0,46; ghép vào bộ v010: −0,04 (± 0,10). Không dùng.
- Tiến hoá trọng số tay và hệ số bộ não của v010 (10 vòng × 4 ứng viên × 40.000 ván, bước 0,5): không ứng viên nào qua được đấu lại.
- Máy suy nghĩ chơi thử từng nước (`scripts/dau_suy_nghi.js`, 1 máy suy nghĩ với 3 v010, máy nền v010):
  - Chơi thử tới hết ván, 100 lần mỗi nước (giống Máy mạnh trong game từ trước tới nay): −3,47 ± 1,40, tức KÉM Máy nhanh. Một ván chơi thử tới cuối có sai số khoảng 30 cỏ, 100–400 lần vẫn quá nhiễu so với chênh giữa các nước (thường 1–2 cỏ).
  - Chơi thử ngắn (`doSau`): chỉ đi tiếp vài lần gieo rồi lấy số cỏ cuối ván mà bộ não v010 đoán. Nhanh hơn khoảng 10–18 lần và ít nhiễu hơn nhiều. Kết quả: 10 lần thử × 4 / 8 / 16 lần gieo: −0,21 / −0,53 / −2,35 (quá ít lần thử); 100 × 2: +0,65 ± 0,46; 100 × 4: +1,32 ± 0,46; 300 × 4: +1,42 ± 0,65; 300 × 8: +1,86 ± 0,65; 1000 × 8: +1,38 ± 1,04; 500 × 16: +2,00 ± 1,05.
- Máy mạnh trong game đổi sang chơi thử 16 lần gieo (`DO_SAU_CHOI_THU` trong web/app.js, `choiThuMotLan` trong src/may_suy_nghi.js), vẫn nghĩ 6 giây. Trên máy tính 12 nhân, trình duyệt chơi thử được 40.000 lần (mức trần) cho một nước trong khoảng 1 giây. Bộ nhớ đệm v21, thêm src/may_suy_nghi.js vào danh sách chạy không cần mạng.
- Bài học: với trò chơi nhiều may rủi, chơi thử tới hết ván gần như vô dụng; chơi thử ngắn rồi để bộ não đoán thì Máy mạnh hơn Máy nhanh khoảng 1,5–2 cỏ mỗi ván, gấp hơn 10 lần mức các lần nâng cấp bộ não gần đây. Hướng tiếp: thử độ sâu lớn hơn với nhiều lần thử, và dùng cách này cho bảng phân tích.
- Qua đêm 29–30/12, cùng seed mới, 4.000 ván mỗi mức: 500 × 32 lần gieo +2,42; 500 × 16 +2,78; 2000 × 16 +2,39 (± 1,04). Sâu hơn hay nhiều lần thử hơn không thêm được gì rõ; giữ 16 lần gieo.
- Thêm `ren_nao.js --dich-choi-thu K,D`: đích của mỗi mẫu là trung bình K lần chơi thử ngắn (D lần gieo) của máy đang chơi, thay cho đích TD. Sai số đích chỉ khoảng 2 cỏ. Rèn nao_018 từ nao_009_tot bằng ván và đích chơi thử của v010 (32 × 16).
- nao_018 rèn xong 20 vòng (đấu thử với 3 v010 dao động từ −0,66 tới +0,23). Ghép vào bộ v010 thành 5 bộ não: bản cuối −0,04, bản tốt nhất (vòng 10) −0,09 (± 0,10, 400.000 ván). Đích chơi thử ngắn cũng không giúp bộ não vượt v010.
- Bài học: phần bộ não (Máy nhanh) đã chạm trần với kiểu mạng và đầu vào hiện tại; cải thiện lớn nay nằm ở cách Máy mạnh suy nghĩ.
- Xác nhận lại Máy mạnh mới (500 × 16) trên seed mới 1004000001, 8.000 ván với 3 v010: +2,41 ± 0,74 cỏ mỗi ván. Máy mạnh mới chắc chắn hơn Máy nhanh khoảng 2,4 cỏ mỗi ván.

## 30–31/12/2026: thử thêm cách suy nghĩ và đầu vào mới

- Chia vòng (`--chia-doi`: cùng tổng lần thử, mỗi vòng bỏ nửa nước kém): 100 × 16 trên seed 1005000001, 8.000 ván: thường +1,29, chia vòng +1,19 (± 0,72). Không hơn.
- Cặp xúc xắc đối xứng (`--doi-xung`: lần thử lẻ dùng mặt 7 − x của lần chẵn): +1,04 cùng seed. Không hơn.
- Đầu vào thêm cho bộ não (`SO_THEM` trong src/nao.js): 12 cặp (đội đá, đội bị đá) gồm số ngựa bị đe doạ và tổng khả năng bị đá ước lượng, cộng tiến độ mỗi đội. Bộ não cũ vẫn dùng được (soDauVao cũ); `ghep_nao.js` tự thêm cột 0 khi ghép. Thử rèn hai bộ não 128 nơ-ron trên 600.000 thế cờ: sai số đoán (so với trung bình 32 lần chơi thử) 2,39 cỏ không có, 2,26 cỏ có đầu vào thêm.
- `scripts/chung_cat_nao.js`: chưng cất bộ não từ cách đánh giá của Máy mạnh (đích là trung bình 32 lần chơi thử 16 lần gieo). nao_019 = v010 thêm đầu vào mới, học 2 triệu thế cờ: sai số đoán giảm từ 2,16 xuống 1,78 cỏ, nhưng làm Máy nhanh chỉ −0,04 ± 0,10 so với v010 (400.000 ván). Làm bộ não của Máy mạnh (100 × 16): +1,54 so với +1,29 của v010 cùng seed, chưa chắc (± 0,73), chậm hơn khoảng 40%.
- Bài học: đoán cỏ chuẩn hơn không tự thành chọn nước tốt hơn; chênh lệch giữa các nước thường chỉ dưới 1 cỏ, nhỏ hơn sai số còn lại của bộ não.
- nao_019 làm bộ não Máy mạnh, 500 × 16, seed 1004000001, 8.000 ván: +2,19 ± 0,74 (v010 cùng seed +2,41). Không hơn; giữ v010 cho Máy mạnh.
- `ren_nao.js` nhận bộ não có đầu vào thêm (`--them` cho bộ não mới). Rèn nao_020: từ nao_019, TD(0,7), máy ghép hệ số 5, 30 vòng × 40.000 ván, đấu thử 60.000 ván với 3 v010.
