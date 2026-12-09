# Kiểm định

Luồng kiểm định độc lập. Chỉ đọc và chạy, không sửa code engine. Test riêng của kiểm định nằm ở `test_kiem_dinh/`, chạy bằng:

```
node --test "test_kiem_dinh/*.test.js"
```

---

## Giai đoạn 5, kiểm lại lần 2 (commit 2f8a190, ngày 09/12/2026)

### Kết luận: **ĐẠT**. Giai đoạn 5 hoàn thành tiêu chí.

| Mục | Trạng thái | Đã kiểm |
|---|---|---|
| KĐ6-01 Vân tay thiếu `src/nao.js` | **Đã sửa, đạt** | Danh sách tệp tính vân tay (`FILE_VAN_TAY`) giờ chỉ khai báo một chỗ, trong `src/tri_thuc.js`, và đã có `src/nao.js`. Cả `scripts/phan_tich.js` lẫn `web/phan_tich_nen.js` đều lấy danh sách từ đó. Hai bên băm cùng một chuỗi byte: tên tệp, ký tự `\0`, rồi nội dung tệp đã đổi CRLF thành LF, nối theo đúng thứ tự. Vì vậy vân tay trên máy tính và trên điện thoại giống nhau, tri thức gộp được. Service worker lên v16 và đã tải sẵn `src/nao.js` |
| Test | Đạt | `npm test` 114/114 (có test mới cho KĐ6-01). Test kiểm định 40/40 |

Các mục KĐ6-02 đến KĐ6-04 là góp ý, vẫn giữ nguyên để làm ở các vòng rèn sau.

---

## Giai đoạn 5: Máy mạnh nhất vào game (kiểm trên commit 7868e50, ngày 09/12/2026)

### Kết luận: **CẦN SỬA** (1 việc nhỏ, 1 dòng mã)

Tiêu chí giai đoạn 5 đã đạt: máy mới thắng máy cũ có ý nghĩa thống kê. Kiểm định cho đấu lại bằng xúc xắc mới, cả hai chiều, đều cho cùng một kết luận. Máy mạnh trong game, Gợi ý và Phân tích đều dùng v007. Chỉ còn script phân tích trên máy tính tính vân tay mã khác với bản trên web (KĐ6-01).

### Đã chạy

| Hạng mục | Kết quả |
|---|---|
| `npm test` | 113/113 đạt. Test kiểm định 40/40 đạt (luật, phân tích, rủi ro không đổi) |
| v007 hơn v006, xúc xắc mới (seed 961000001, 100.000 ván, 1 v007 với 3 v006) | **+0,88 ± 0,21** cỏ mỗi ván |
| Chiều ngược (seed 962000001, 100.000 ván, 1 v006 với 3 v007) | **−0,59 ± 0,20**, tức v006 thua khi ngồi với v007 |
| So với số đã ghi trong `v007.json` | +0,78 (seed 20261231) và +0,71 (seed 941000001). Cả hai lần đấu của kiểm định đều nằm trong sai số và đều trên 4 lần độ lệch chuẩn. Đây là kết luận vững, không phải may mắn |
| Máy đọc đúng bộ não | `docMay` (`scripts/giai_dau.js`) và `app.js` đều đọc `nao` và `heSoNao`, nên trong giải đấu và trong game, v007 chơi đúng là máy ghép |
| Gợi ý và Phân tích dùng máy mạnh nhất cho mọi đội | `phien_ban.json` ghi `mayManhNhat: v007`. Trên web, cả Phân tích, Gợi ý và Xem lại sau ván đều truyền `may: mayNen`. `moPhongNuoc` dùng một máy chung cho cả 4 đội. `npm run phan-tich` (thế cờ Thầu, gieo 4-5) in ra "máy v007, luật 1.2.0" |
| Máy mạnh trong game (Chrome headless, 4 đội Máy mạnh, 90 giây) | Chỉ nghĩ khi có từ 2 nước (`tu_dong.js`: chỉ có một nước thì đi ngay). Đếm ngược 5 › 4 › 3 › 2 › 1 trong chuồng. Mỗi lần nghĩ chơi thử khoảng 3.400 ván bằng v007. Có 5 bài học được lưu với `may: v007`. Không có lỗi JavaScript. Nghĩ lỗi thì đi theo Máy nhanh |
| Không hiện sai số hay tỉ lệ thắng (KĐ2-08) | Phân tích trên web vẫn lọc qua `bangChoNguoiXem`. Lời giải thích không có sai số hay tỉ lệ thắng |
| KĐ5-01 Phát lại theo luật lúc chơi | Vẫn đúng (test 113/113 có bài cho trường hợp này) |
| Sắp thế cờ đánh số ngựa theo độ xa | Đã sửa (commit 2c80fca). Kết quả phân tích cũ đánh số lệch tự bị xếp vào "lỗi thời", vì danh sách nước khác đi |

### Lỗi phải sửa

**KĐ6-01. Vân tay mã của script phân tích trên máy tính thiếu `src/nao.js`.**
- `web/phan_tich_nen.js:85` có `src/nao.js` trong `FILE_VAN_TAY`, còn `scripts/phan_tich.js:53` thì không. Script lại phân tích bằng v007, tức là có dùng bộ não. Hệ quả:
  - Kết quả phân tích lưu từ máy tính và từ điện thoại có vân tay khác nhau. Mỗi lần trộn tri thức, kết quả của bên kia sẽ bị coi là lỗi thời, dù ý định là trộn được (chú thích trong `phan_tich_nen.js` ghi rõ điều này).
  - Nếu sửa `src/nao.js`, script không nhận ra, và số liệu cũ với số liệu mới sẽ bị cộng dồn chung. Lỗi này cùng loại với KĐ2-03.
- Cách sửa: thêm `'src/nao.js'` vào `FILE_VAN_TAY` của `scripts/phan_tich.js`. Tốt hơn nữa là để hai nơi dùng chung một danh sách. Thêm test so hai danh sách.

### Nên làm (không chặn)

- **KĐ6-02. Lưu ý về độ mạnh của v007.** Nhật ký ghi v007 thắng v006 khi đấu cả ván, nhưng ở đúng các thế cờ anh Hiền gặp thì chọn không tốt hơn v006: anh thiệt 0,26 cỏ mỗi lần chọn, v006 thiệt 0,38, v007 thiệt 0,41. Vậy v007 đạt tiêu chí, nhưng mức hơn (+0,7 đến +0,9 cỏ mỗi ván) còn nhỏ. Nên tiếp tục rèn qua nhiều phiên như YEU_CAU mục 6 (giai đoạn 5: lặp lại vòng rèn luyện).
- **KĐ6-03. Máy mạnh v007 chơi thử ít hơn v006** (khoảng 3.400 so với 4.800 ván trong 6 giây), vì máy ghép chậm hơn. Trên iPhone, số ván chơi thử sẽ ít hơn nữa. Khi có điều kiện, nên đo trên máy thật (KĐ3-05 vẫn còn mở).
- **KĐ6-04.** `v007.json` ghi lần xác nhận độc lập dùng seed 941000001. Đây là seed mà kiểm định đã dùng cho v006 với v005, nên không trùng dữ liệu rèn. Lần sau nên dùng seed riêng cho rõ ràng.

---

## Luật 1.2.0, kiểm lại lần 2 (commit 4161f03, ngày 03/12/2026)

### Kết luận: **ĐẠT**

| Mục | Trạng thái | Đã kiểm |
|---|---|---|
| KĐ5-01 Xem lại ván theo luật lúc chơi | **Đã sửa, đạt** | Hàm `luatTheoPhienBan` dựng lại luật 1.1.0. `phatLaiBanGhi` mặc định dùng luật ghi trong ván. Làm lại đúng tình huống tái hiện cũ (ở tâm và ô 30, gieo 2-2, ván chọn "lên nấc 2 bằng một nửa"): giờ phát lại đúng nước đó. Bản ghi không có số phiên bản thì vẫn báo lỗi rõ ràng, không phát lại sai. 20 ván anh Hiền chơi vẫn phát lại giống hệt. `danh_gia_quyet_dinh.js` bỏ qua những lần chọn mà luật mới không còn cùng danh sách nước, nên không trộn hai luật |
| KĐ5-02 Ghi đúng phiên bản luật | **Đã sửa, đạt** | `hoc_tu_tinh_huong.js` dùng `LUAT.phienBan` và ghi thêm seed xác nhận. `v006.json` có thêm dòng thành tích dưới luật 1.2.0 (seed 941000001, +3,49 ± 0,21), dòng cũ được ghi rõ là luật 1.1.0 |
| KĐ5-03 Câu luật cũ | Đã sửa | `YEU_CAU.md` và file Word mục Sập 1 nay ghi: từ luật 1.2.0, ở tâm gieo 1-1 chỉ vào nấc 1 bằng một nửa khi nấc 2 đã có ngựa mình. Câu này khớp với engine. Ghi chú trong `phien_ban.json` đã cập nhật |
| KĐ5-04 Máy mạnh suy nghĩ | Đã sửa | Chỉ so các nước trên những đợt mà nước nào cũng đã chơi xong, nên mọi nước dùng chung xúc xắc. Máy mạnh nghĩ bị lỗi thì đi theo Máy nhanh. Chạy lại thử bằng Chrome headless trong 90 giây, 4 đội Máy mạnh: đếm ngược 5 đến 1, mỗi lần nghĩ khoảng 4.900 ván, lưu 5 bài học, không có lỗi JavaScript |
| KĐ5-05 Máy suy nghĩ trong phòng thí nghiệm | Đã sửa | Dùng `taoChonNuocMay`, có yếu tố mở rộng |
| KĐ5-06 Tải sẵn máy mạnh nhất cho lúc không có mạng | Đã sửa | Khi cài service worker, tải sẵn luôn tệp máy ghi trong `phien_ban.json` |
| Test | Đạt | `npm test` 113/113, test kiểm định 40/40 |

Commit này cũng mở đầu giai đoạn 5: bộ não mạng nơ-ron (`src/nao.js`) và script rèn (`scripts/ren_nao.js`). Phần này chưa thuộc lần kiểm định này, sẽ kiểm khi giai đoạn 5 báo "chờ kiểm định".

---

## Luật 1.2.0 và các thay đổi sau giai đoạn 4 (kiểm trên commit c253d79, ngày 03/12/2026)

### Kết luận: **CẦN SỬA** (2 việc nhỏ, không đụng engine)

Luật 1.2.0 trong engine đúng. Máy v006 mạnh thật cả dưới luật mới. Máy mạnh 6 giây, bài học và phân tích bằng máy mạnh nhất đều chạy đúng. Còn 2 chỗ phải sửa:
- Ván đã lưu theo luật cũ không phát lại được, hoặc có thể bị phát lại sai.
- Script rèn máy ghi cứng "luật 1.1.0" vào máy mới.

### Đã chạy

| Hạng mục | Kết quả |
|---|---|
| Luật 1.2.0 trong engine | Đúng ý anh Hiền. Engine chỉ bỏ cách vào chuồng bằng một nửa khi chính con ngựa đó vào chuồng được bằng cả đôi. Nếu cả đôi quá nấc 6 hoặc vướng ngựa mình trong chuồng thì vẫn được vào bằng một nửa. Một nửa đi trên đường (mục 1.3 c) và một nửa để đá không bị ảnh hưởng |
| Bộ luật tham chiếu của kiểm định | Đã cập nhật lên 1.2.0, viết độc lập với engine. So chéo 420.000 thế cờ ngẫu nhiên và 2.000 ván: **0 lệch** |
| Test mới cho luật 1.2.0 | Cách tâm 2 ô gieo 4-4 chỉ lên thẳng nấc 6. Ở tâm gieo 1-1 chỉ lên nấc 2. Cả đôi quá nấc 6 thì vẫn vào bằng một nửa (cách tâm 1 ô gieo 5-5 vào nấc 4). Cả đôi vướng ngựa mình ở nấc 3 thì vẫn vào nấc 2 bằng một nửa. Một bài cũ (ở tâm gieo 2-2) đã sửa theo luật mới |
| `npm test` | 112/112 đạt. Test kiểm định 40/40 đạt |
| Mô phỏng 100.000 ván, seed 20261130, chạy lại từ đầu (`--chay-lai`) | 0 lỗi, 0 treo, khớp từng con số với `ngau_nhien_100k_seed20261130_luat1.2.0.json` (vân tay 0179c967d413f5c6) |
| File Word và YEU_CAU | Đã có luật 1.2.0 và ví dụ. Bản 1.1.0 giữ ở `luat_cu/`. Còn sót một câu cũ, xem KĐ5-03 |
| Máy v006 dưới luật 1.2.0, xúc xắc mới | 1 v006 với 3 v005, 100.000 ván: **+3,49 ± 0,21** cỏ mỗi ván. 1 v006 với 3 v003, 60.000 ván: **+7,90 ± 0,28**. Khớp với con số đã ghi theo luật 1.1.0 (+3,37), nên đổi luật không làm v006 yếu đi |
| Máy mạnh suy nghĩ 6 giây (Chrome headless, 4 đội Máy mạnh, 90 giây) | Đếm ngược hiện từ 5 đến 1. Mỗi lần nghĩ chơi thử khoảng 4.800 ván bằng v006. Đi được 44 nước, không có lỗi JavaScript. Hẹn giờ của máy mạnh bỏ kết quả nếu trong lúc nghĩ có gì thay đổi, nên lỗi KĐ3-01 không quay lại |
| Bài học (IndexedDB) | CSDL lên phiên bản 2: thêm bảng `bai_hoc`, các bảng cũ còn nguyên. Mỗi lần máy mạnh nghĩ lưu một bản ghi gồm thế cờ, cú gieo, cỏ kỳ vọng từng nước, số ván và tên máy (v006) |
| Phân tích, Gợi ý, rủi ro dùng máy mạnh nhất | Kho tri thức lưu theo tên máy, nên số liệu v001 cũ không trộn với v006. Vân tay mã có thêm `may_mo_rong.js` |
| 20 ván anh Hiền chơi (luật 1.1.0) | Phát lại bằng luật 1.2.0 cho kết quả giống hệt luật 1.1.0, vì trong 20 ván này anh không đi nước nào mà luật mới bỏ. Tuy vậy vẫn có rủi ro với các ván sau này, xem KĐ5-01 |

### Lỗi phải sửa

**KĐ5-01. Phát lại ván đã lưu luôn dùng luật hiện tại, không dùng luật lúc chơi.**
- `phatLaiBanGhi` (`web/dieu_khien.js`) không đọc `ghi.phienBanLuat`. Ván chơi theo luật 1.1.0 mà có nước vào chuồng bằng một nửa (nay bị bỏ) sẽ gặp một trong hai chuyện:
  - không xem lại được, báo "Bản ghi có nước không còn hợp lệ";
  - tệ hơn, nếu cùng cú gieo đó có hai con cùng vào chuồng bằng một nửa, chỉ số nước bị lệch và phát lại thành một nước khác mà không báo gì.
- Ván người chơi rất quý vì dùng để dựng máy mô phỏng người. Riêng `may_nguoi.js` thì đã bỏ qua ván khác luật.
- Tái hiện: thế cờ Đỏ ở tâm và ô 30, gieo 2-2.
  - Theo luật 1.1.0, nước thứ 4 trong danh sách là "Đi ngựa 1 từ tâm lên nấc 2 (dùng một nửa)".
  - Bản ghi có `phienBanLuat: '1.1.0'` chọn nước 4. Đem phát lại bằng `phatLaiBanGhi` thì bị lỗi "Bản ghi có nước không còn hợp lệ".
- Cách sửa: dựng bộ tham số luật theo `ghi.phienBanLuat` (luật 1.1.0 thì `nuaVaoChuongChiKhiKhongVaoHet: false`). `Ván đã lưu`, `scripts/danh_gia_quyet_dinh.js` và `scripts/hoc_tu_tinh_huong.js` đều phát lại bằng bộ đó. Thêm test bằng chính tình huống trên.

**KĐ5-02. Máy mới được rèn bị ghi cứng là luật 1.1.0.**
- `scripts/hoc_tu_tinh_huong.js:188` ghi `phienBanLuat: '1.1.0'` vào file máy mới. Từ nay máy nào rèn theo luật 1.2.0 cũng sẽ bị ghi sai.
- Cách sửa: dùng `LUAT.phienBan`.
- Nên làm thêm:
  - Ghi `seed` vào thành tích xác nhận của máy để tái lập được (`v006.json` hiện không có seed).
  - Thêm cho v006 một dòng thành tích dưới luật 1.2.0 (kiểm định đã đo được: +3,49 ± 0,21 với v005, seed 941000001).

### Nên làm (không chặn)

- **KĐ5-03. Còn sót câu cũ, mâu thuẫn với luật 1.2.0.**
  - `YEU_CAU.md` dòng 95 và file Word mục V.5 (Sập 1) vẫn ghi "kể cả khi chọn nhích từ tâm lên nấc 1".
  - `tri_thuc/phien_ban.json` ghi chú "bộ phân tích vẫn mô phỏng bằng v001", nhưng phân tích đã chuyển sang v006.
- **KĐ5-04. Máy mạnh suy nghĩ có hai chỗ nên chặt hơn.**
  - Chú thích trong `suyNghiNuoc` (`web/phan_tich_nen.js`) ghi "chỉ so trên số ván chung", nhưng mã vẫn chia theo số ván riêng của từng nước. Các nước có thể lệch nhau một đợt 10 ván, phần lệch đó không còn dùng chung xúc xắc.
  - Lời hứa (promise) suy nghĩ trong `tu_dong.js` không bắt lỗi. Nếu worker lỗi thì máy đứng yên mãi. Nên có đường dự phòng: lỗi thì đi theo Máy nhanh.
- **KĐ5-05. Ở phòng thí nghiệm, máy suy nghĩ chơi thử bằng máy nền nhưng bỏ yếu tố mở rộng.** `src/may_suy_nghi.js` gọi `taoChonNuoc` chứ không phải `taoChonNuocMay`, nên máy nền có `moRong` (v005, v006) sẽ chơi thử thiếu yếu tố. Chỉ ảnh hưởng thí nghiệm. Trong game, worker dùng đúng máy.
- **KĐ5-06. Tệp `tri_thuc/may_choi/<máy>.json` chưa nằm trong danh sách tải sẵn của service worker.** Lần đầu mở mà mất mạng thì game dùng v001. Từ lần thứ hai thì tệp đã được lưu khi tải.
- `scripts/danh_gia_quyet_dinh.js` và `hoc_tu_tinh_huong.js`: kiểm định mới đọc mã, chưa chạy, để tránh ghi đè số liệu trong `tri_thuc/`. Phần học dùng chung hàm chơi tiếp và giải đấu, mà các hàm này đã được kiểm.

---

## Giai đoạn 4, kiểm lại lần 2, kèm bản sửa giao diện (commit b26f0e9, ngày 02/12/2026)

### Kết luận: **ĐẠT**. Được sang giai đoạn 5.

| Mục | Trạng thái | Đã kiểm |
|---|---|---|
| KĐ4-01 Báo cáo Mẹo ưu tiên | **Đã sửa, đạt** | Mỗi mẹo có dòng **"Trả lời:"** nói thẳng vào câu hỏi. Ví dụ F3 ghi "Nên giữ ngựa gần tâm chờ Thầu, chưa vào nấc 4, 5", và `gia_thuyet.json` ghi F3 là `bac_bo`, tức là bác bỏ việc bỏ Thầu, đúng nghĩa. A3 trả lời đúng dạng câu hỏi chọn một: "không nên chủ động mở chuồng với cú gieo nào…, nếu phải chọn thì số lớn ít thiệt nhất". Độ tin cậy tính từ chính biến thể làm nên kết luận, F3 giờ là "khá chắc" |
| Số sai số ± trong Mẹo ưu tiên | **Đạt** | Anh Hiền chốt giữ số ±. Commit b26f0e9 đã thêm lại "sai số khoảng ±0,4 cỏ" ở cả 10 mẹo. Mục 3.C.1 (không hiện sai số) vẫn chỉ áp dụng cho phần phân tích nước đi: đã xem lại, phần đó không hiện sai số hay tỉ lệ thắng |
| KĐ4-02 Đo lại bằng xúc xắc mới | Đã sửa | Báo cáo có thêm cột "đo lại bằng xúc xắc mới" cho biến thể làm nên kết luận. F3 đo lại được +0,5, khớp với lần đo độc lập của kiểm định (+0,56 ± 0,20) |
| KĐ4-04 Tab Mẹo hiện thô Markdown | Đã sửa | Tab giờ hiện chữ có định dạng: tiêu đề, chữ đậm |
| Test | Đạt | `npm test` 109/109, test kiểm định 36/36. `src/engine.js` không đổi |

**Bản sửa giao diện theo ý anh Hiền (commit 9f34501, 36bfa4c, ae9e724):**
- **Bàn cờ.** Đường đi rẽ vuông góc qua ô góc trong (6, 6), chuồng xuất phát 6 × 6. Test bàn cờ (56 ô khác nhau, ô liền nhau sát cạnh, đúng chiều) vẫn đạt. Đã đối chiếu tay trên trình duyệt: ngựa Đỏ ô 22 nằm đúng cột trái nhánh dưới, Xanh ô 4 nằm đúng hàng dưới nhánh trái.
- **Ngựa đánh số lại theo độ xa sau mỗi nước.** Bản ghi có `sapXep: true` nên phát lại đúng, có test riêng cho trường hợp bị đá. Engine không theo dõi danh tính từng con ngựa, nên đổi thứ tự không làm sai luật.
- **Hiệu ứng ngựa đi từng ô.** Lịch tự động chờ hiệu ứng chạy xong rồi mới áp dụng nước. Hiệu ứng đang chạy mà người chơi đổi tab, hoàn tác hay bắt đầu ván mới thì nước đó bị bỏ, không áp dụng chồng.
- **Lỗi cũ KĐ3-01 không quay lại.** Chơi 40 giây trên trình duyệt (Đỏ là người, 3 máy): 2 lần Đỏ có nhiều nước đều phải chờ người chọn, không lần nào bị chọn hộ, không có lỗi JavaScript.
- **Phân tích 100.000 ván mỗi nước (anh Hiền chọn).** Trên máy tính 12 luồng chạy khoảng 1.900 ván mỗi giây cho mỗi nước. Thế cờ 2 nước mất chừng 1 phút 45 giây, bảng lợi thế cập nhật dần trong lúc chạy và có nút Dừng. Xem KĐ4-06.

### Nên làm (không chặn)

- **KĐ4-06. Phân tích 100.000 ván trên iPhone sẽ khá lâu.** Thế cờ có 4–5 nước có thể mất 10–30 phút, vì máy ít luồng và chạy chậm hơn máy tính. Bảng đã hiện dần nên vẫn dùng được. Nên ghi rõ thời gian còn lại, hoặc dừng sớm khi các nước đã chênh nhau rõ (như cách làm ở commit eb27897).
- **KĐ4-07. Một vài câu trả lời trong Mẹo ưu tiên còn hơi khó đọc.** Ví dụ A2: "không nên mở chuồng khi địch đã có quân hơn mức máy mạnh nhất đang chơi". Nên viết lại thành "khi địch đã có quân, không nên mở chuồng nhiều hơn mức máy đang chơi".
- **KĐ4-03** (giữ nguyên): biến thể "giữ ngựa chờ Thầu nhiều hơn" mạnh hơn v003. Nên đưa vào vòng rèn luyện máy tiếp theo ở giai đoạn 5.

---

## Giai đoạn 4: Phòng thí nghiệm chiến thuật (kiểm trên commit 2acffba, ngày 01/12/2026)

### Kết luận: **CẦN SỬA** (1 việc nhỏ, ở báo cáo "Mẹo ưu tiên")

Phần lõi chắc chắn. Giải đấu chạy lại được đúng từng con số, máy v003 hơn v002 thật (đã thử lại bằng xúc xắc mới và cả chiều ngược lại), và v001 vẫn chơi y như cũ. Riêng báo cáo mẹo, thứ người chơi đọc trong game, có chỗ ghi kết luận dễ hiểu ngược ý. Mức tin cậy ở đó cũng ghi cao hơn thực tế.

### Đã chạy

| Hạng mục | Kết quả |
|---|---|
| `npm test` | 108/108 đạt |
| Test kiểm định | 36/36 đạt. Thay đổi trong `src/may.js` không làm hỏng gì ở giai đoạn 1–3 |
| v001 không đổi cách chơi | Lấy `src/` của commit 2799326 (trước giai đoạn 4), cho máy v001 chơi 400 ván cùng seed, rồi so với mã mới: 400/400 ván giống hệt từng nước và từng con số cỏ |
| Tái lập kết quả xác nhận v003 | `node scripts/giai_dau.js --may v003,v002,v002,v002 --van 100000 --seed 798038979` cho đúng +1,65 ± 0,21 như đã lưu |
| v003 hơn v002, đo bằng xúc xắc mới | Seed 917000001, 1 v003 với 3 v002: **+1,72 ± 0,21**. Chiều ngược lại, seed 917500001, 1 v002 với 3 v003: **−1,85 ± 0,22**. Đo với máy gốc, seed 918000001, 1 v003 với 3 v001: **+9,18 ± 0,22**. Cả ba đều rõ ràng, không phải may mắn |
| Cách đấu | Mỗi ván xoay chỗ ngồi, nên mỗi máy ngồi đều 4 vị trí. Ván k dùng xúc xắc seed + k, nên kết quả không phụ thuộc số luồng. Xúc xắc dùng để xác nhận (seed 798 triệu) không trùng với xúc xắc dùng để rèn luyện (khoảng 20–50 triệu). Máy mới phải thắng 2 lần (một lần đấu chọn, một lần đấu lại bằng xúc xắc mới) rồi mới được giữ |
| Kiểm lại giả thuyết bằng xúc xắc mới (seed 931000001, 100.000 ván) | F3 giữ ngựa gần tâm chờ Thầu: **+0,56 ± 0,20**, vẫn có lợi nhưng thấp hơn con số +0,7 trong báo cáo. Lý do là giả thuyết có lợi nhất trong 26 biến thể dễ bị đo cao hơn thật, khi đo lại thì kéo về gần mức thật. B1 chạy đầu đàn: +0,25 ± 0,20, đúng là "chưa rõ". A2 chạy ngựa khác khi địch đã có quân: −0,05 ± 0,20, đúng là "không khác" |
| Báo cáo `tri_thuc/MEO_UU_TIEN.md` | Có kết luận bằng số cỏ cho 10 giả thuyết, kèm số ván và độ tin cậy. Đạt tiêu chí giai đoạn 4 về nội dung, nhưng phải sửa cách ghi (KĐ4-01) |
| Máy mô phỏng người | Mới có khung, học từ ván người chơi. Thử với "người giả" là máy v003 thì máy học được chọn trùng phần lớn. Chờ anh Hiền chơi khoảng 20 ván, không chặn giai đoạn này |

Một điều đáng biết: v003 thắng ván **ít hơn** v002 (23,5% so với 26%) mà vẫn được nhiều cỏ hơn. Lý do là luật tính cỏ: thắng ván không phải là tất cả, nhiều cỏ đến từ Thầu, mốc và đá ngựa. Điều này khớp với yêu cầu chỉ xếp hạng nước đi theo cỏ.

### Lỗi phải sửa

**KĐ4-01. Báo cáo "Mẹo ưu tiên" có kết luận dễ đọc ngược ý, và độ tin cậy ghi cao hơn thực tế.**

1. **Nhãn kết luận không khớp với câu hỏi.**
   - Mục F3, câu hỏi là "Đang chờ Thầu mà địch sát sau: có nên vào nấc 4, 5, bỏ Thầu không?", nhãn ghi **"Nên làm."**. Người đọc sẽ hiểu là nên bỏ Thầu. Nhưng kết quả đo lại là nên **giữ** ngựa chờ Thầu, tức là ngược lại. `gia_thuyet.json` cũng ghi F3 là `xac_nhan`, nên cũng hiểu theo nghĩa ngược.
   - Mục A3, câu hỏi là "mở chuồng khi gieo số nhỏ, vừa hay lớn?", nhãn ghi "Không nên.". Câu hỏi chọn một trong ba mà trả lời có hoặc không thì không trả lời được câu hỏi.
   - Cách sửa: thay nhãn chung (Nên làm, Không nên, Tuỳ tình huống) bằng một câu trả lời thẳng vào câu hỏi, sinh từ biến thể có lợi. Ví dụ F3: "Nên giữ ngựa gần tâm chờ Thầu, chưa nên vào nấc 4, 5". Trạng thái trong `gia_thuyet.json` phải nói rõ là xác nhận hay bác bỏ chính câu hỏi đó.
2. **Độ tin cậy lấy theo biến thể mạnh hơn, chứ không theo biến thể làm nên kết luận.**
   - Ví dụ F3 ghi "chắc chắn". Nhưng kết luận "nên chờ Thầu" dựa trên con số +0,7 với sai số ±0,4, tức là chỉ "khá chắc". Chữ "chắc chắn" có được là nhờ biến thể kia (−1,7).
   - Cách sửa: độ tin cậy phải lấy từ chính biến thể làm nên kết luận.
3. **Mục "Mẹo ưu tiên" trong game đang hiện "sai số khoảng ±0,4 cỏ".**
   - YEU_CAU 3.C.1 không cho hiện sai số cho người xem, còn mục 3.D thì yêu cầu mỗi mẹo có mức độ tin cậy.
   - Đề xuất: chỉ ghi bằng lời ("chắc chắn", "khá chắc", "chưa đủ để kết luận"), bỏ con số ±. Việc này cần anh Hiền chọn (xem dưới).
- Tái hiện: mở `tri_thuc/MEO_UU_TIEN.md`, hoặc mở tab "Mẹo ưu tiên" trong game, xem mục F3 và A3.

### Nên làm (không chặn)

- **KĐ4-02. Kết luận "nên làm" phải được đo lại bằng xúc xắc mới trước khi ghi là xác nhận.** Như F3 ở trên, đo lại thì từ +0,7 còn +0,56, sát ngưỡng 0,5 cỏ. Nên để `kiem_gia_thuyet.js` tự đấu lại biến thể có lợi bằng seed mới, giống cách `toi_uu_may.js` đang làm.
- **KĐ4-03. Biến thể F3 "giữ ngựa chờ Thầu nhiều hơn" mạnh hơn v003.** Nên đưa vào vòng rèn luyện kế tiếp, có thể ra v004.
- **KĐ4-04. Tab "Mẹo ưu tiên" đang hiện thô dạng Markdown.** Người đọc sẽ thấy cả dấu `###` và `**`. Nên hiện thành chữ có định dạng.
- **KĐ4-05. Nhiều giả thuyết được đo gộp mọi tình huống** (C1, F3, A2 đã ghi rõ điều này trong báo cáo). Các câu hỏi gắn với tình huống cụ thể, như "cách đúng 6 ô" hay "địch sát sau", vẫn cần phân tích từng thế cờ.

---

## Giai đoạn 3, kiểm lại lần 2 (commit a11a4e5, ngày 30/11/2026)

### Kết luận: **ĐẠT**. Được sang giai đoạn 4.

Việc còn lại là đưa lên GitHub Pages (đang chờ anh Hiền). Khi app đã lên mạng, kiểm định sẽ đo thêm trên iPhone thật: chạy không cần mạng, "Thêm vào Màn hình chính", và thời gian tính rủi ro (KĐ3-05). Phần này dùng để xác nhận tiêu chí "link chơi được trên iPhone", không chặn giai đoạn 4.

| Mục | Trạng thái | Đã kiểm |
|---|---|---|
| KĐ3-01 Máy gieo và đi thay người | **Đã sửa, đạt** | Lịch tự động mới (`web/tu_dong.js`): mỗi hẹn giờ mang số lượt lúc đặt, nên hẹn giờ cũ tự bỏ. Máy chỉ gieo và đi khi lượt đó đúng là của máy. Không bao giờ chọn hộ khi người có từ 2 nước trở lên. Đã tái hiện lại đúng các bước cũ trên trình duyệt: 1) để yên 12 giây ở lượt Đỏ, không có nước nào của Đỏ; 2) Đỏ gieo 3-3 có 2 nước, để yên thêm 8 giây, hai nước vẫn chờ người chọn. Có 3 test mới dùng đồng hồ giả |
| KĐ3-02 Xúc xắc che ngựa | Đã sửa | Xúc xắc nằm giữa hai hàng ngựa trong chuồng |
| KĐ3-03 Nút ở đáy màn hình điện thoại | Đã sửa | Ở cỡ 375 × 812, nút Gieo và Gợi ý được ghim ở đáy, trang có chừa chỗ để nút không che nội dung |
| KĐ3-04 Chơi tiếp từ thế cờ đã sắp | Đã sửa | Màn hình Ván mới vẽ đúng thế cờ đã sắp, ghi "Sẽ chơi tiếp từ thế cờ đã sắp, đến lượt Xanh", nút đổi thành "Chơi tiếp từ thế cờ đã sắp" |
| Test | Đạt | `npm test` 102/102, test kiểm định 36/36 |

Phần engine, phân tích, lưu ván, chạy không cần mạng không đổi so với lần kiểm trước (`src/` không đổi).

---

## Giai đoạn 3: Giao diện web (kiểm trên commit 7dfd6ca, ngày 30/11/2026)

### Kết luận: **CẦN SỬA** (1 lỗi nặng ở phần Chơi)

Phần lớn chạy tốt: bàn cờ, sắp thế cờ, phân tích, lưu và xem lại ván, chạy không cần mạng. Riêng phần Chơi có một lỗi nặng: khi chơi với máy, máy tự gieo và **tự chọn nước đi thay cho người chơi**. Anh Hiền sắp tự chơi khoảng 20 ván để so nước đi của người với máy, nên lỗi này phải sửa trước. Nếu không, những ván đó sẽ có nước do máy chọn mà bị ghi là nước của người.

### Đã chạy

| Hạng mục | Kết quả |
|---|---|
| `npm test` | 99/99 đạt (thêm 7 test giao diện cho bàn cờ, điều khiển ván, hoàn tác, chơi tiếp từ thế cờ đã sắp) |
| Test kiểm định `node --test "test_kiem_dinh/*.test.js"` | 36/36 đạt |
| Bàn cờ | Hình chữ thập 15 × 15. Đường vòng 56 ô, ngược chiều kim đồng hồ. Ô ra quân có ►, tâm có T ngay trước ô ra quân, chuồng đích 6 nấc đi vào cúp ở giữa. Đã đối chiếu tay vị trí từng ngựa của thế cờ mẫu ở tâm (gieo 1-1) với mã hoá của engine: khớp |
| Dùng đúng engine | Giao diện chỉ nhận nước từ `nuocHopLe` và áp dụng bằng `apDung` của `src/engine.js`. Ván chơi dùng `XucXacThat` (crypto). Cú gieo chọn sẵn chỉ có trong Sắp thế cờ, và chỉ dùng cho lần gieo đầu khi Chơi tiếp |
| Hiển thị cỏ | Có số +/− đỏ xanh bay lên, số cỏ nhấp nháy và đổi dần trong 1,2 giây. Đã thấy khi Xanh đá Đỏ bằng 1-1 (Đỏ 296, Xanh 304) |
| Sắp thế cờ | Kéo thả, nhập cỏ, Thầu, đến lượt, xúc xắc ngẫu nhiên hoặc chọn sẵn. Mốc được tính từ vị trí ngựa trong chuồng đích, đúng như cách engine tính, nên không cần nhập riêng. Nhập mã ngắn và JSON đều được. Có xuất, lưu, Phân tích, Chơi tiếp |
| Phân tích trong game (điều kiện KĐ2-09) | **Đạt.** Thế cờ ở tâm gieo 1-1 (còn gieo tiếp): bảng lợi thế bằng cỏ hiện ngay và cập nhật dần ("Đang mô phỏng… 1000 ván mỗi nước"). Phần khả năng bị đá hiện sau, khoảng 5 giây trên máy 12 luồng. Có nút Dừng. Không có chỗ nào hiện sai số, tỉ lệ thắng hay `saiSoToiDa` (KĐ2-08). Hai nước chênh 0,4 cỏ được ghi là "ngang nhau" |
| KĐ2-10, KĐ2-11 | **Đã sửa.** Ví dụ câu mới: "Xanh cách 7 ô (bị ngựa 4 của mình chắn, không đá thẳng tới được)", "cách nấc 6 là 6 bước" |
| Lưu và xem lại ván | Mỗi nước đều được lưu vào IndexedDB. Xem lại được từng bước bằng Lùi/Tới; tới bước 55/55 thì thế cờ khớp với nhật ký. Có nút "Xem lại sau ván" và "Xuất toàn bộ dữ liệu ra file" |
| Chạy không cần mạng | **Đạt** trên Chrome. Script `test_kiem_dinh/ngoai_tuyen_chrome.mjs` chạy Chrome headless: service worker cài xong và lưu 23 tệp. Sau đó tắt máy chủ rồi tải lại trang: trang vẫn hiện, engine vẫn chạy, worker phân tích vẫn mô phỏng được. Khung trình duyệt nhúng của Claude không cho đăng ký service worker, đó là giới hạn của công cụ chứ không phải lỗi của ứng dụng. iPhone cần https, nên phải đưa lên GitHub Pages rồi mới thử được |
| Điện thoại (375 × 812) | Bàn cờ vừa màn hình, ô đủ to để chạm. Xem KĐ3-03 |

### Lỗi phải sửa

**KĐ3-01. Khi chơi với máy, máy tự gieo và tự chọn nước đi thay cho người chơi.**

- Tái hiện:
  1. Vào Sắp thế cờ, Nhập mã, dán `{"luot":1,"thau":null,"co":[300,300,300,300],"ngua":[[10,20,-1,-1],[5,-1,-1,-1],[-1,-1,-1,-1],[-1,-1,-1,-1]]}`.
  2. Bấm Chơi tiếp từ thế cờ này. Để Đỏ là Người, ba đội kia là Máy, không bật Tự gieo. Bấm Bắt đầu.
  3. Không bấm gì thêm. Chừng 8 giây sau, nhật ký có dòng "Đỏ gieo 1-4: Đi ngựa 2 từ ô 10 tới ô 15", rồi "Đỏ gieo 6-6: Ra quân (ngựa 1)".
- Đỏ là người chơi mà vẫn bị gieo hộ. Cú gieo 1-4 có 2 nước để chọn (ngựa ở ô 10 hoặc ngựa ở ô 20), vậy mà máy đã chọn luôn. Ván 4 đội ở tab Chơi bị y như vậy: mọi lượt của Đỏ đều tự gieo. Ván còn tiếp tục chạy cả khi đang ở tab khác.
- Nguyên nhân (`web/app.js:361-372`):
  - Lượt của máy đặt một hẹn giờ. Trong hẹn giờ đó, `gieo_()` gọi `buocTiep()`, hàm này đặt thêm một hẹn giờ thứ hai rồi lưu vào `ung.hen`.
  - Ngay sau đó, dòng `ung.hen = setTimeout(() => di_(i), …)` ghi đè lên `ung.hen`, nên hẹn giờ thứ hai không còn cách nào huỷ được.
  - Hẹn giờ thứ hai chạy khi đã đến lượt người. Lúc đó `if (!v.g) gieo_()` gieo hộ người, rồi `chonMay(...)` chọn nước cho người. Hẹn giờ này không kiểm tra lại xem lượt đó có phải của máy không.
- Cách sửa (gợi ý):
  - Trong hẹn giờ, kiểm tra lại `v.laMay()` và `ung.van === v` trước khi gieo hay đi.
  - Không để `gieo_()` gọi `buocTiep()` khi đang ở giữa lượt máy. Hoặc dùng một bộ đếm lượt: hẹn giờ nào thuộc lượt cũ thì bỏ qua.
  - Thêm test: chơi người với 3 máy, người không bấm gì trong vài giây thì không được có nước nào của người trong nhật ký.

### Nên làm (không chặn)

- **KĐ3-02. Xúc xắc che ngựa trong chuồng.** Hai con xúc xắc vẽ ở góc của đội đang đến lượt, đè lên ngựa số 3, 4 trong chuồng xuất phát (thấy ở góc Xanh). Nên đặt xúc xắc ở chỗ trống.
- **KĐ3-03. Trên điện thoại, nút Gieo và danh sách nước nằm dưới bàn cờ, phải cuộn xuống mới thấy.** Ảnh tham khảo (YEU_CAU 6.3) có hàng nút lớn ở dưới cùng cho ngón cái bấm. Nên ghim nút Gieo, Gợi ý, Hoàn tác ở đáy màn hình khi dùng điện thoại.
- **KĐ3-04. Bấm "Chơi tiếp từ thế cờ này" thì sang màn hình Ván mới, nhưng bàn cờ ở đó lại vẽ thế cờ đầu ván chứ không phải thế cờ vừa sắp.** Nên vẽ đúng thế cờ đã sắp và ghi "Sẽ chơi tiếp từ thế cờ đã sắp".
- **KĐ3-05. Thời gian tính rủi ro trên iPhone chưa đo được** vì chưa có https. Khi đã lên GitHub Pages, cần đo lại trên máy thật. Bảng lợi thế đã hiện trước nên người chơi không phải chờ.

---

## Giai đoạn 2, kiểm lại lần 2 (commit baee177, ngày 30/11/2026)

### Kết luận: **ĐẠT**. Được sang giai đoạn 3, kèm một điều kiện cho giai đoạn 3 về thời gian tính (KĐ2-09).

| Mục | Trạng thái | Đã kiểm |
|---|---|---|
| KĐ2-01 Rủi ro gộp 3 đội | **Đã sửa, đạt** | Đã so lại 30 thế cờ (63 ngựa) với mô phỏng độc lập 3 đội đi nối tiếp, 20.000 lần mỗi thế cờ. Lệch nhiều nhất 0,54 điểm %, nằm trong mức nhiễu (trước khi sửa là 3,8). Phần `theoDoi` theo từng đội, tính theo đúng thứ tự đi, lệch nhiều nhất 0,55 điểm %. Thế cờ của test KĐ2-01 giờ cũng đạt |
| KĐ2-02 Rủi ro khi còn gieo tiếp | **Đã sửa, đạt** | Rủi ro giờ tính sau khi mình gieo tiếp xong, rồi mới tới 3 đội địch. Lời giải thích ghi rõ "mình còn được gieo tiếp…". Đã so 15 thế cờ còn gieo tiếp (43 ngựa) với mô phỏng độc lập: lệch nhiều nhất 0,4 điểm % |
| KĐ2-03 Vân tay kho tri thức | **Đã sửa, đạt** | Khác vân tay thì kết quả cũ bị đánh dấu lỗi thời nhưng vẫn giữ lại, kết quả mới làm lại từ 0. Trọng số trong `v001.json` mà khác mã thì script dừng. Vân tay không gồm `rui_ro.js` và `giai_thich.js`, như vậy là đúng vì kết quả của hai file này không được lưu vào kho |
| KĐ2-04 Yếu tố khác | **Đã sửa, đạt** | Luôn có mục "Yếu tố khác": ngựa địch phía sau từng ngựa (đội nào, cách mấy ô), ngựa đứng trước ô ra quân của địch, đội sắp có Thầu. Xem thêm KĐ2-10 |
| Ngưỡng ngang nhau 0,5 cỏ (anh Hiền chốt) | Đạt | Test: chênh 0,4 cỏ mà sai số bằng 0 vẫn là ngang nhau; chênh 0,6 thì không. Câu chữ ghi "dưới 0,5 cỏ" |
| KĐ2-05 Chú thích cắt nhánh | Đã sửa | Giờ tính tầm tới có cả đá dây chuyền. Chỉ cắt nhánh cho đội đi cuối |
| KĐ2-06 Chế độ chưa gieo hơi cao hơn thật | Chưa sửa, không chặn | |

Đã chạy: `npm test` 92/92 đạt. Test kiểm định 36/36 đạt, các bài `todo` đã thành test bắt buộc. Có thêm test cho vân tay và cho ngưỡng 0,5 cỏ. Bộ test kiểm định giờ mất khoảng 2,5 phút vì có một bài tính rủi ro cho thế cờ còn gieo tiếp.

**Bỏ nhánh nhỏ (tối đa 1%) có chấp nhận được với yêu cầu "chính xác" không: có.**
- Đây vẫn là duyệt hết các khả năng gieo, không phải mô phỏng ngẫu nhiên. Chỉ bỏ những nhánh xác suất rất nhỏ, và mỗi kết quả kèm mức chặn trên `saiSoToiDa` (con số thật chỉ có thể lớn hơn, không bao giờ nhỏ hơn).
- Đo được: `saiSoToiDa` lớn nhất 0,69 điểm % (thế cờ thường) và 0,99 điểm % (còn gieo tiếp). Lệch thật so với mô phỏng còn nhỏ hơn mức nhiễu của mô phỏng.
- Lời giải thích làm tròn tới 1%, nên phần lệch này không thấy được. Điều kiện kèm theo: giữ `saiSoToiDa` ở dưới 1 điểm %. Nếu sau này tăng ngân sách bỏ nhánh để chạy nhanh hơn thì phải kiểm lại.

**Thời gian khoảng 50 giây cho thế cờ còn gieo tiếp: chấp nhận được ở giai đoạn 2, nhưng chưa dùng được trên điện thoại.**
- Đo được: `npm run phan-tich` cho thế cờ ở tâm gieo 1-1 mất 48,5 giây trên 11 luồng. Phần lớn thời gian là tính rủi ro cho 3 nước đứng đầu. Chạy một luồng, mỗi nước còn gieo tiếp mất trung bình 64 giây (15 thế cờ). Thế cờ không gieo tiếp chỉ khoảng 2 giây.
- Với script trên máy tính, dùng để phân tích và lưu tri thức, như vậy là chấp nhận được.
- Trên iPhone chỉ có ít luồng và máy chậm hơn, nên có thể mất vài phút. Không dùng được khi đang chơi. Xem KĐ2-09.

### Điều kiện cho giai đoạn 3

- **KĐ2-09. Giao diện không được bắt người chơi chờ phần tính rủi ro.** Hiện bảng lợi thế bằng cỏ trước, phần rủi ro ngắn hạn hiện sau khi tính xong (chạy nền trong Web Worker, có thể dừng giữa chừng). Có thể thêm cách tính nhanh hơn, ví dụ cắt nhánh cho cả 3 đội địch chứ không chỉ đội cuối, hoặc lưu lại kết quả đã tính. Kiểm định giai đoạn 3 sẽ đo thời gian trên iPhone hoặc trên trình duyệt có giới hạn CPU.
- **KĐ2-08** (giữ nguyên): giao diện không được hiện `saiSo`, `tiLeThang`, `saiSoToiDa`.

### Nên làm (không chặn)

- **KĐ2-10. Phần "phía sau trong 12 ô có ngựa địch" đang đếm cả ngựa địch bị ngựa mình chắn, nên dễ làm người đọc hiểu nhầm.**
  - Ví dụ: chạy `npm run phan-tich -- --the tri_thuc/the_co/mau/o_tam_gieo_1_1.json --gieo 1-1 --khong-luu`. Kết quả ghi "Ngựa 3 (ô 5): phía sau trong 12 ô có 1 ngựa địch: Xanh cách 7 ô".
  - Nhưng giữa con Xanh đó và ngựa 3 có ngựa Đỏ ở tâm và ở ô ra quân chắn đường, nên Xanh không đá được ngựa 3.
  - Nên ghi thêm "(bị ngựa X của mình chắn)", hoặc chỉ đếm những ngựa địch đá tới được.
- **KĐ2-11. Câu chữ "cách nấc 6 6 bước" đọc khó.** Nên sửa thành "cách nấc 6 là 6 bước".
- **KĐ2-06** (giữ nguyên).

---

## Giai đoạn 2: Bộ phân tích nước đi (kiểm trên commit 9b00785, ngày 30/11/2026)

### Kết luận: **CẦN SỬA** (4 việc, không việc nào đụng tới engine luật)

Phần lõi chạy đúng:
- Cỏ kỳ vọng tính đúng. Tôi ước lượng lại độc lập (xúc xắc khác hẳn, mỗi nước chạy riêng), kết quả khớp trong mức nhiễu.
- Khả năng bị đá bởi **từng đội địch riêng** đúng như được tính chính xác.
- Lời giải thích không lộ xác suất thắng hay sai số.
- Kho tri thức cộng dồn đúng và tách riêng theo luật.

Còn 4 chỗ phải sửa: con số rủi ro khi gộp 3 đội, rủi ro báo cho nước còn được gieo tiếp, vân tay mã trong kho tri thức, và phần "yếu tố khác" đang thiếu.

### Đã chạy

| Hạng mục | Kết quả |
|---|---|
| `npm test` | 89/89 đạt |
| Test kiểm định giai đoạn 1 | 29/29 đạt. Thư mục `test_kiem_dinh/` còn nguyên, luồng xây dựng không sửa gì |
| Test kiểm định giai đoạn 2 (`test_kiem_dinh/phan_tich_kd.test.js`) | 3 đạt. 2 bài để `todo` cho KĐ2-01 và KĐ2-02: vẫn báo lỗi nhưng không làm hỏng lần chạy |
| Rủi ro từng đội riêng: 30 thế cờ lấy từ ván thật, 63 ngựa × 3 đội, so với mô phỏng độc lập 20.000 lần (`test_kiem_dinh/rui_ro_mc.js`) | Lệch nhiều nhất 0,6 điểm %, nằm trong mức nhiễu của mô phỏng. **Đạt** |
| Rủi ro gộp 3 đội: cùng 63 ngựa, so với mô phỏng 3 đội đi nối tiếp đúng thứ tự | Trung bình gần như không lệch (0,04 điểm %), nhưng có ngựa lệch tới 3,8 điểm %. 3 trên 63 ngựa lệch quá 2 điểm %, có cả lệch lên lẫn lệch xuống. Xem KĐ2-01 |
| Cỏ kỳ vọng: thế cờ Thầu (gieo 4-5) và thế cờ chạy hay đứng (gieo 2-3), so với ước lượng độc lập 3.000 ván mỗi nước | Khớp: 309,15 so với 309,67, và 308,11 so với 308,01 (sai số khoảng ±1,4) |
| `npm run phan-tich` trên 2 thế cờ mẫu, có `--khong-luu` | Lời giải thích có lợi thế bằng cỏ so với từng nước, có ngắn hạn và dài hạn. Chênh 0,3 cỏ thì hiện đúng "gần như ngang nhau". Không ghi gì vào `tri_thuc/` |
| Kho tri thức | Khoá theo `máy@luật`. Đổi luật thì kết quả cũ bị đánh dấu lỗi thời và làm lại từ 0. Danh sách nước khác thì không trộn. Lần chạy sau đi tiếp chỉ số mô phỏng, nên 2 lần 30 ván cho đúng kết quả 1 lần 60 ván. Số liệu luật 1.0.0 đã đổi tên thành `_loi_thoi`. Giả thuyết C1 có ghi số ván, máy và luật. **Đạt** |

### Lỗi phải sửa

**KĐ2-01. Rủi ro gộp 3 đội lệch tới gần 4 điểm %, trong khi yêu cầu ghi là "chính xác".**

- Vì sao lệch: `src/rui_ro.js:98` gộp 3 đội theo công thức 1 − (1 − p1)(1 − p2)(1 − p3). Mỗi p được tính trên thế cờ hiện tại, nên bỏ qua việc đội đi trước có thể đá ngựa, chắn đường hay mở đường cho đội đi sau. Luồng xây dựng đã tự ghi chú điểm này.
- Mức lệch đo được: trung bình gần 0, nhưng có ngựa lệch tới 3,8 điểm %, tức sai khoảng 20–35% so với con số thật.
- Vì sao phải sửa: YEU_CAU mục 3.C.1 yêu cầu xác suất bị đá ở lượt sau phải tính chính xác. Người chơi nhìn thấy con số này, ví dụ "ngựa 2 có khả năng bị đá 17%".
- Tái hiện (test `KĐ2-01`, đang để `todo`):
  - Thế cờ `[[61,15,0,-1],[61,35,17,60],[61,45,35,-1],[61,59,57,6]]`, Đỏ vừa đi xong. Ngựa Đỏ ở ô 15: `khaNangBiDa` báo 17,1% (toàn bộ do Vàng). Mô phỏng 3 đội đi nối tiếp (Xanh, Vàng, rồi Lục) cho khoảng 13,3–13,7%.
  - Lệch theo chiều ngược lại: thế cờ `[[61,38,25,-1],[58,55,0,-1],[61,34,6,-1],[61,18,5,21]]`, ngựa ở ô 25. `khaNangBiDa` báo 7,8%, con số thật là 10,5%.
- Cách sửa (gợi ý):
  - Duyệt nối tiếp: lấy phân bố kết cục của đội đi trước (đã gộp các kết cục trùng). Với mỗi kết cục thì duyệt đội thứ hai, rồi đến đội thứ ba. Ngựa mình bị đá ở bước nào cũng tính.
  - Được cắt nhánh khi đội đi sau không còn ngựa nào chạm được ngựa mình.
  - Định nghĩa lại phần `theoDoi` là "khả năng bị đội e đá, theo đúng thứ tự đi", để cộng các phần lại khớp với `tong`.
  - Nếu không làm chính xác được thì phải ghi chữ "khoảng" và sửa câu chữ trong yêu cầu. Việc này cần anh Hiền đồng ý.

**KĐ2-02. Nước còn được gieo tiếp vẫn bị báo "ở lượt sau bị đá x%", như thể địch được đi ngay.**

- Vì sao sai: `scripts/phan_tich.js:383` gọi `khaNangBiDa` trên thế cờ ngay sau nước đi. Nếu nước đó dùng cú gieo đôi hoặc 1-6 thì mình còn được gieo tiếp (`tt.luot` vẫn là đội mình). Mình còn đi thêm trước khi địch đi, nên con số đó không phải là "lượt sau".
- Tái hiện (test `KĐ2-02`, đang để `todo`): chạy `npm run phan-tich -- --the tri_thuc/the_co/mau/o_tam_gieo_1_1.json --gieo 1-1 --khong-luu`. Nước tốt nhất là ra quân, sau đó được gieo tiếp. Lời giải thích vẫn ghi "Sau nước này, ở lượt sau: ngựa 1 (tâm) có khả năng bị đá 3%…".
- Cách sửa (gợi ý): với nước còn gieo tiếp, tính rủi ro sau khi mình đi hết lượt. Tức là duyệt 36 khả năng gieo của chính mình theo máy v001, rồi mới tới địch. Cách đơn giản hơn là ghi rõ: "mình còn được gieo tiếp; nếu ngựa vẫn đứng ở đây thì…".

**KĐ2-03. Kho tri thức thế cờ không lưu vân tay mã, nên có thể trộn số liệu cũ với mới.**

- Vì sao sai: `src/tri_thuc.js:188` dùng khoá dạng `v001@luat1.1.0`. Dòng 196 có so danh sách nước. Nhưng nếu sửa cách tính cỏ, sửa `src/may.js` (ví dụ chỉnh trọng số mà vẫn giữ tên v001) hay sửa `src/phan_tich.js`, thì danh sách nước vẫn như cũ. Lần chạy sau sẽ cộng dồn số liệu mới vào số liệu cũ mà không báo gì.
- Lỗi này cùng loại với KĐ1-02, và trái với YEU_CAU mục 4.2: sửa lỗi engine thì phải đánh dấu kết quả cũ là lỗi thời.
- Tái hiện:
  1. Chạy `npm run phan-tich -- --the tri_thuc/the_co/mau/chay_hay_dung.json --gieo 2-3 --van 100`.
  2. Đổi một trọng số trong `MAY_V001`.
  3. Chạy lại lệnh ở bước 1. `soVanCongDon` vẫn tăng tiếp từ số cũ.
- Cách sửa (gợi ý): lưu vân tay sha256 của `src/engine.js`, `src/luat.config.js`, `src/may.js`, `src/phan_tich.js`, `src/rng.js` vào từng phần kết quả. Vân tay lệch thì đánh dấu lỗi thời và làm lại. Nên kiểm thêm trọng số trong `tri_thuc/may_choi/v001.json` có khớp với `MAY_V001` không (hiện đang khớp).

**KĐ2-04. Mục "Yếu tố khác" (YEU_CAU 3.C.1) gần như không bao giờ hiện, và chưa nói địch có mấy con phía sau.**

- Yêu cầu: YEU_CAU 3.C.1 ghi "Các yếu tố khác đáng chú ý, ví dụ ngựa nào đang nằm trong tầm đá của địch, địch có mấy con phía sau."
- Hiện tại: `giai_thich.js:171-182` chỉ có 2 câu. Một là nước thu được nhiều cỏ ngay mà về sau kém hơn. Hai là nước để ngựa trong tầm đá mà vẫn lợi hơn. Cả 3 thế cờ mẫu đều không hiện mục này.
- Cách sửa (gợi ý): thêm các câu về:
  - số ngựa địch phía sau trong 12 ô của từng ngựa mình (đội nào, cách mấy ô);
  - ngựa mình nào đứng trong 12 ô trước ô ra quân của địch (dễ bị địch buộc ra quân đá);
  - đội nào sắp lên Thầu.

### Nên làm (không chặn)

- **KĐ2-05. Chú thích về cắt nhánh trong `rui_ro.js` chưa đúng hẳn.**
  - Bước cắt nhánh (`diemCat`) giả định mỗi lần gieo đi tối đa 12 ô. Nhưng đá dây chuyền qua ngựa của đội thứ ba có thể đi xa hơn 12 ô trong một lần gieo.
  - Ở lần gieo đầu, giới hạn là 60 ô nên không sao. Chỉ ở lần gieo tiếp thứ 4, thứ 5 mới có thể cắt nhầm, ảnh hưởng dưới 0,1 điểm %.
  - Nên sửa chú thích "Cắt tỉa không làm sai kết quả", hoặc tính giới hạn theo tầm của đá dây chuyền.
- **KĐ2-06. Chế độ chưa gieo cho kết quả hơi cao hơn thật.** Chế độ này lấy nước có cỏ kỳ vọng cao nhất cho từng cú gieo rồi tính trung bình. Lấy số lớn nhất trong các ước lượng có nhiễu thì luôn hơi cao, nhất là khi nhiều nước ngang nhau. Nên ghi chú điểm này, hoặc dùng một nửa số ván để chọn nước và nửa còn lại để tính giá trị.
- **KĐ2-07. Nên hỏi anh Hiền có muốn ngưỡng "ngang nhau" thực tế không.** Hiện "ngang nhau" chỉ dựa vào sai số thống kê. Chạy đủ nhiều ván thì chênh 0,2 cỏ cũng thành "hơn khoảng +0,2 cỏ". Có thể thêm ngưỡng, ví dụ chênh dưới 0,5 cỏ thì luôn ghi là ngang nhau.
- **KĐ2-08. Giai đoạn 3 không được hiện `saiSo` và `tiLeThang`.** Đầu ra `--json` (`bangKyThuat`) và các file trong `tri_thuc/the_co/` có hai trường này. Lưu bên trong như vậy là đúng yêu cầu, nhưng giao diện không được hiện chúng lên.

---

## Giai đoạn 1, kiểm lại lần 3, luật 1.1.0 (commit 7ee8851, ngày 30/11/2026)

### Kết luận: **ĐẠT**. Được sang giai đoạn 2.

Luật 1.1.0 có 2 thay đổi do anh Hiền quyết định: buộc ra quân xét 12 ô **phía trước** ô ra quân, và Thầu 1 quân (mỗi đội kia trả 12, đội Thầu thu 36). Kiểm định đã sửa bộ luật tham chiếu `test_kiem_dinh/tham_chieu.js` theo 2 điểm này, viết độc lập với engine.

| Hạng mục | Kết quả |
|---|---|
| `npm test` | 77/77 đạt |
| Test kiểm định (`node --test "test_kiem_dinh/*.test.js"`) | 29/29 đạt: so chéo 420.000 thế cờ ngẫu nhiên và 2.000 ván chơi, 0 lệch; 27 tình huống khó |
| Mô phỏng 100.000 ván, seed 20261130, chạy thật lại từ đầu (40,9 giây) | 0 lỗi, 0 treo. Khớp từng con số với kết quả luồng xây dựng ghi trong `tri_thuc/kiem_thu/ngau_nhien_100k_seed20261130_luat1.1.0.json` (vân tay mã 38c80149aa9a78cf) |

Test mới cho luật 1.1.0:
- Buộc ra quân: địch cách 2 ô phía trước thì buộc; địch sau lưng thì không; ngựa mình đứng chắn thì không; cách 12 ô vẫn buộc, cách 13 ô thì không.
- Thầu 1 quân: con Thầu là con duy nhất trên sân thì thu 36, kể cả khi đội khác đã có nấc 6. Đồng đội đứng ở ô ra quân hay ở tâm vẫn tính là trên sân, nên chỉ là Thầu thường. Đồng đội vừa bị đá về chuồng không tính là trên sân. Ván đã có Thầu thì đội khác lên thẳng 6 một mình chỉ thu 3 mỗi đội chưa có mốc 6, không có Thầu hay Thầu gấp đôi.

Cả 4 điểm anh Hiền xác nhận lúc 07:11 đều khớp với engine và bộ luật tham chiếu. Điểm 2 (đội đã có ngựa trong chuồng đích thì không lên Thầu được) đúng vì luật không cho vượt ngựa mình trong chuồng.

Trạng thái các mục cũ:
- KĐ1-01 hướng buộc ra quân: **đã đóng**, anh Hiền chọn phía trước, engine đã sửa.
- KĐ1-02, KĐ1-04, KĐ1-05: đã đóng từ lần kiểm 2.
- KĐ1-03 (đá bằng 1-6 có được gieo tiếp không): **vẫn chưa có câu trả lời, không chặn**. Engine làm theo file Word (vẫn gieo tiếp).

Ghi chú quy trình: commit 7ee8851 của luồng xây dựng đã gộp luôn các sửa đổi đang làm dở của kiểm định trong `test_kiem_dinh/`. Nội dung không bị đổi, nhưng từ nay luồng xây dựng không nên commit thư mục này, để giữ ranh giới hai bên.

---

## Giai đoạn 1, kiểm lại lần 2 (commit 16348b8, ngày 30/11/2026)

### Kết luận: **CẦN SỬA**, chỉ còn chờ anh Hiền trả lời KĐ1-01

| Mục | Trạng thái | Đã kiểm |
|---|---|---|
| KĐ1-01 Hướng buộc ra quân | **Còn mở, chờ chủ dự án** | Chú thích config đã ghi rõ engine đang xét các ô sau lưng ô ra quân và điểm này chưa được xác nhận |
| KĐ1-02 Checkpoint mô phỏng | **Đã sửa, đạt** | Đã thử 5 tình huống với 5.000 ván: chạy mới; chạy lại khi đợt đã xong (chạy lại từ đầu); checkpoint dở dang cùng vân tay (chạy tiếp, có in CẢNH BÁO); checkpoint dở dang khác vân tay mã (chạy lại từ đầu); cờ `--chay-lai` (chạy lại từ đầu). Lệnh trong `CLAUDE.md` giờ chạy thật 100.000 ván (39,6 giây), ra đúng từng con số cũ, vân tay `828c0e09c6c022b4` |
| KĐ1-03 Đá bằng 1-6 có gieo tiếp | Còn mở, chờ chủ dự án (không chặn) | |
| KĐ1-04 `YEU_CAU.md` dòng 53 | Đã sửa, đạt | Câu mới khớp với mục 1.4 và file Word |
| KĐ1-05 Chú thích `tamBuocRaQuan` | Đã sửa, đạt | |

Commit 16348b8 không đổi `src/engine.js`, `src/rng.js`, `src/van.js`. `npm test` 68/68 đạt, test kiểm định 25/25 đạt.

Khi anh Hiền trả lời KĐ1-01: nếu chọn (a) thì chỉ cần ghi vào luật và thêm test, kiểm định sẽ đóng mục này và kết luận **Đạt**. Nếu chọn (b) thì phải sửa engine, chạy lại 100.000 ván, và kiểm định sẽ chạy lại so chéo đầy đủ.

---

## Giai đoạn 1: Engine luật và bộ kiểm thử (kiểm trên commit f51a279, ngày 30/11/2026)

### Kết luận: **CẦN SỬA** (2 việc phải xong trước giai đoạn 2, cả hai đều nhỏ)

Engine chạy đúng luật như tôi đọc được từ file Word và `YEU_CAU.md`. Tôi viết lại toàn bộ luật thành một bộ luật tham chiếu riêng, không dùng chung dòng code nào với engine, rồi so chéo: **không lệch một trường hợp nào**. Hai việc cần sửa bên dưới là một điểm luật engine đang tự đoán mà chưa hỏi anh Hiền, và một lỗi của script mô phỏng. Không có lỗi tính sai nước đi hay sai cỏ.

### Đã chạy

| Hạng mục | Kết quả |
|---|---|
| `npm test` | 68/68 đạt |
| Mô phỏng 100.000 ván, seed 20261130, chạy lại từ đầu với checkpoint mới (39 giây, 11 luồng) | 0 lỗi, 0 treo. Trung bình 418,8 lần gieo mỗi ván, nhiều nhất 990 (ván 99553). Thắng theo đội 25.161 / 24.887 / 25.117 / 24.835. Khớp từng con số với kết quả luồng xây dựng đã ghi, nghĩa là tái lập được |
| So chéo với bộ luật tham chiếu: 20.000 thế cờ ngẫu nhiên × 21 cú gieo (420.000 trường hợp) | 0 lệch. So cả vị trí ngựa, cỏ 4 đội, Thầu, lượt kế tiếp, đội thắng |
| So chéo mọi nước của 2.000 ván chơi ngẫu nhiên (khoảng 840.000 lần gieo, trong đó có 51.000 lần đá, đá dây chuyền tới 6 con, 45.000 lần buộc ra quân) | 0 lệch |
| 23 test tình huống khó (`test_kiem_dinh/tinh_huong_kho.test.js`) | 23/23 đạt |

Các tình huống khó đã kiểm: đá ngựa đứng ở tâm (tâm của chính nó và tâm đội khác); ngựa ở tâm chặn cả ta lẫn địch; đá dây chuyền dừng ở tâm; ngựa ở nấc 1 đến 6 không bao giờ bị đá với cả 36 cú gieo; không vượt ngựa địch; đôi phải đá con gần rồi mới nối; số thường đá hết bằng 2 ngựa, 3 con, hết lượt; 2-5 không đá được ngựa cách 2, 5 hay 14; 4-4 đá xen kẽ 4 và 8, được gieo tiếp; chọn cách đá nhiều con nhất; mức cỏ 1-1, 6-6; ra quân đá bằng 1-6 rồi nối 7; thắng ở mốc 3 (vào thẳng và nhích), không có cỏ mốc 3, dừng ván dù gieo đôi; có 6, 5, 3 mà chưa có 4 thì chưa thắng; Thầu khi đội khác đã có 6; có nấc 5 thì không lên thẳng 6; sập 1 từ ngoài đường.

Hai điểm anh Hiền vừa xác nhận đều khớp với engine: gieo đôi hoặc 1-6 mà không có nước đi thì vẫn gieo tiếp (`gieoTiepKhiKhongCoNuoc = true`), và gieo số thường cũng đá hết, đá liên tiếp, đá nhiều ngựa, mỗi bước đúng bằng tổng, đá xong hết lượt (`daHetKhiKhongPhaiDoi = true`).

### Lỗi phải sửa

**KĐ1-01. Hướng xét "buộc ra quân" là engine tự đoán, chưa hỏi chủ dự án.** *(chặn giai đoạn 2)*

- Luật viết: "có ngựa địch trong phạm vi 1–12 ô **trước ô ra quân** (tầm đá ở nước sau)". Câu này đọc được theo hai cách:
  - (a) Địch ở **sau lưng** ô ra quân, tức là đang đi tới cửa chuồng mình. Nếu mình ra quân thì địch có thể đá con mới ra ở nước sau.
  - (b) Địch ở **phía trước** ô ra quân, theo chiều mình sẽ đi. Nếu mình ra quân thì con mới ra có thể đá địch ở nước sau.
- Engine đang làm theo cách (a) (`src/engine.js:199-206`, hàm `buocRaQuan` xét ô `oRaQuan - d`). Ví dụ trong luật ("địch cách 11 ô, ngựa mình cách 6 ô") hợp với cả hai cách. `CLAUDE.md` yêu cầu gặp luật chưa rõ thì hỏi, không tự đoán. Điểm này ảnh hưởng nhiều: khoảng 5% số lần gieo trong mô phỏng là buộc ra quân.
- Tái hiện: Đỏ có 1 ngựa ở ô 30, còn 3 ngựa trong chuồng.
  - Xanh đứng ở ô 54 (2 ô sau lưng ô ra quân Đỏ), Đỏ gieo 3-3: engine chỉ cho `raQuan` (buộc).
  - Xanh đứng ở ô 2 (2 ô phía trước ô ra quân Đỏ), Đỏ gieo 3-3: engine cho chọn tự do.
  - Test: `test_kiem_dinh/tinh_huong_kho.test.js`, bài "KĐ Buộc ra quân (cách hiểu hiện tại của engine)".
- Cách sửa: hỏi anh Hiền chọn (a) hay (b). Nếu (a) thì ghi rõ vào file Word, `YEU_CAU.md` và chú thích `tamBuocRaQuan`, rồi thêm test. Nếu (b) thì sửa `buocRaQuan` (xét ô `oRaQuan + d`), sửa test IV.2, tăng phiên bản luật, chạy lại 100.000 ván. Bộ luật tham chiếu của kiểm định (`test_kiem_dinh/tham_chieu.js`, đoạn "Ưu tiên 2") cũng sẽ được đổi theo.

**KĐ1-02. Script mô phỏng trả lại kết quả cũ mà không chạy, nếu đã có checkpoint cùng seed và cùng số ván.**

- Tái hiện: chạy đúng lệnh trong `CLAUDE.md`, `npm run mo-phong-ngau-nhien -- --van 100000 --seed 20261130`, trên máy đã có `checkpoints/ngau_nhien_20261130_100000.json`. Script in "Chạy tiếp từ checkpoint: đã xong 100 khối." rồi in kết quả với `thoiGianGiay: 0`. Không ván nào được chạy lại.
- Vì sao là lỗi: checkpoint chỉ được kiểm bằng `phienBanLuat` (`scripts/mo_phong_ngau_nhien.js:71`). Nếu sửa lỗi engine mà không tăng phiên bản luật, lệnh chạy lại sẽ báo "0 lỗi" từ số liệu cũ. Điều này trái với YEU_CAU.md mục 4.2 (sửa lỗi engine thì không trộn số liệu cũ).
- Cách sửa (gợi ý): lưu thêm dấu vân tay của mã engine (ví dụ hash nội dung `src/engine.js` và `src/luat.config.js`) vào checkpoint, lệch thì bỏ checkpoint và chạy lại. Khi dùng checkpoint thì in cảnh báo rõ ràng. Có thể thêm cờ `--chay-lai` để bỏ qua checkpoint.

### Nên làm (không chặn)

- **KĐ1-03. Nên xác nhận với anh Hiền: đá bằng 1-6 có được gieo tiếp không.** File Word mục III.6 ghi "Đá được ngựa địch thì không được thêm lượt (trừ khi đã gieo đôi hoặc 1-6)", và engine làm đúng như vậy. Nhưng tin nhắn ngày 30/11 của anh viết "khi gieo không phải đôi thì sau khi đá xong không được gieo tiếp, còn gieo đôi thì được gieo tiếp", không nhắc 1-6. Mà 1-6 cũng là "không phải đôi". Test: "KĐ Đá (chờ xác nhận): đá bằng 1-6 thì vẫn gieo tiếp".
- **KĐ1-04. `YEU_CAU.md` dòng 53 tự mâu thuẫn.** Dòng này ghi "Đá được ngựa thì không được thêm lượt. Không có nước đi hợp lệ thì mất lượt." Nhưng ngay dòng 54 và mục 1.4 lại ghi đá bằng đôi hoặc 1-6 vẫn gieo tiếp, gieo đôi hoặc 1-6 không có nước vẫn gieo tiếp. Nên sửa dòng 53 cho khớp, để các phiên sau không đọc nhầm.
- **KĐ1-05. Chú thích `tamBuocRaQuan` trong `src/luat.config.js` ("phía trước ô ra quân (phía ngựa đi tới)") dễ hiểu nhầm.** Ghi lại sau khi chốt KĐ1-01.

### Ghi chú cho lần kiểm sau

- Bộ luật tham chiếu `test_kiem_dinh/tham_chieu.js` là cách đọc luật của kiểm định, viết độc lập. Luật đổi thì phải sửa cả hai bên, và hai bên phải khớp nhau.
- Kiểm định lại KĐ1-01 và KĐ1-02 khi luồng xây dựng báo đã sửa.
