# Kiểm định

Luồng kiểm định độc lập. Chỉ đọc và chạy, không sửa code engine. Test riêng của kiểm định nằm ở `test_kiem_dinh/`, chạy bằng:

```
node --test "test_kiem_dinh/*.test.js"
```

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
