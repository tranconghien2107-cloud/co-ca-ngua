# YÊU CẦU DỰ ÁN: PHẦN MỀM CỜ CÁ NGỰA (LUẬT RIÊNG) VÀ PHÂN TÍCH NƯỚC ĐI TỐI ƯU

> Người đặt luật và chủ dự án: **Trần Công Hiền**.
> Tài liệu tổng hợp từ trao đổi ngày 27–28/11/2026, bổ sung ngày 30/11/2026 (tâm, ngựa trong chuồng, mốc 3, số lượt, gieo tiếp khi không có nước, đá hết khi gieo số thường, hướng buộc ra quân, Thầu 1 quân). Luật chi tiết kèm ví dụ nằm trong file `Luat_choi_Co_ca_ngua.docx` (đặt cùng thư mục). Nếu file này và file Word mâu thuẫn, hỏi lại chủ dự án.

---

## 0. NGUYÊN TẮC LÀM VIỆC (BẮT BUỘC ĐỌC TRƯỚC)

1. **Chỉ viết code khi chủ dự án yêu cầu rõ ràng** (ví dụ "hãy viết phần mềm", "làm giai đoạn 2"). Khi đang thảo luận luật hoặc kế hoạch thì chỉ thảo luận, không tự ý làm.
2. Làm **từng giai đoạn** (mục 6). Xong mỗi giai đoạn thì báo kết quả, chờ chủ dự án dùng thử và góp ý rồi mới sang giai đoạn sau.
3. Luật trong tài liệu này là luật riêng, **không áp dụng luật Ludo/cá ngựa phổ thông**. Gặp tình huống luật chưa quy định thì hỏi lại, đừng tự đoán.
4. Giao tiếp với chủ dự án bằng **tiếng Việt**. Mọi chữ trong giao diện và mọi lời phân tích trong game cũng bằng tiếng Việt.
5. **Xúc xắc hoàn toàn ngẫu nhiên**, tuyệt đối không can thiệp. Trong game dùng `crypto.getRandomValues`, có loại bỏ sai lệch modulo. Mô phỏng được dùng bộ sinh số nhanh có seed để tái lập kết quả. Chế độ chọn sẵn xúc xắc chỉ có trong "Sắp thế cờ" và phải tách bạch rõ ràng khỏi chế độ chơi.
6. Dùng git, commit sau mỗi bước có ý nghĩa, để có thể quay lại phiên bản cũ.

---

## 1. LUẬT CHƠI

### 1.1. Thông tin chung
- Bắt buộc 4 người chơi (4 đội, 4 màu), mỗi đội 4 ngựa, gieo 2 xúc xắc.
- Đường vòng có 56 ô, mỗi đội 14 ô. Mỗi đội có ô ra quân riêng và chuồng đích 6 nấc.
- **Tâm** là ô cửa chuồng đích, ở cuối vòng chạy của đội. Từ ô ra quân (bước 0) đến tâm (bước 55) là 55 bước.
- Chiều đi và thứ tự lượt chơi đều **ngược chiều kim đồng hồ**.

### 1.2. Bắt đầu ván
- Mỗi người bắt đầu ván với **300 cỏ**. Sang ván mới thì bắt đầu lại 300 cỏ, được phép âm cỏ.
- Cả 4 người gieo để so tổng điểm, ai cao nhất đi trước. Những người hoà tổng cao nhất thì gieo lại. Người đi tiếp theo là người kế bên theo chiều ngược kim đồng hồ.

### 1.3. Di chuyển
- **Ra quân** khi gieo được một đôi (1-1 đến 6-6) hoặc 1-6. Ra quân là đặt ngựa lên ô ra quân, và dùng hết cú gieo đó (trừ trường hợp ra quân đá ở mục 1.4). Ô ra quân đang có ngựa của mình thì không ra quân được.
- **Gieo không phải đôi**: bắt buộc một ngựa đi đủ tổng, không được tách cho hai ngựa.
- **Không được vượt qua bất kỳ ngựa nào.** Gặp ngựa địch thì phải đá đúng con đó. Không được đá hay vượt ngựa mình. Hai ngựa của mình không được đứng chung ô.
- **Hết một vòng thì phải lên chuồng**, không được đi vòng thứ hai.
- **Tâm là ô bình thường trên đường vòng**: ngựa đứng ở tâm vẫn bị đá như mọi ô khác, và không ngựa nào (ta hay địch) được vượt qua ngựa đang đứng ở tâm.
- **Chỉ ngựa đã vào chuồng đích (nấc 1–6) mới không bị đá.**
- **Dùng một nửa của đôi** (ví dụ 3-3 dùng 3) chỉ được phép trong 3 trường hợp:
  - (a) để đá;
  - (b) để lên chuồng;
  - (c) khi không ngựa nào ngoài đường đi được đủ tổng, không ra quân được, và **không có ngựa nào trong chuồng nhích được**. Nếu trong chuồng có ngựa nhích được thì bắt buộc phải nhích, không được đi một nửa.

  Đã dùng một nửa thì nửa còn lại bỏ, không dùng cho ngựa khác.
- **Lên chuồng**: ngựa cách tâm d ô, gieo tổng S thì lên thẳng nấc S − d. Không cần dừng ở tâm. Đang đứng ở tâm thì lên thẳng nấc S.
  - Vượt quá nấc 6 thì không được đi nước đó.
  - Không được vượt ngựa mình trong chuồng: có ngựa mình ở nấc 2 thì ngựa sau vào tối đa nấc 1.
  - Được vào nấc thấp trước rồi nhích dần lên.
  - Gieo đôi được dùng một nửa để lên chuồng, không bắt buộc đi đủ tổng hay ra quân (trừ khi đang bị buộc đá hoặc buộc ra quân). **Luật 1.2.0 (chốt 03/12/2026):** nếu ngựa đó vào chuồng được bằng cả đôi thì phải vào bằng cả đôi, không được vào bằng một nửa; chỉ khi cả đôi không vào được (quá nấc 6 hoặc vướng ngựa mình trong chuồng) mới được vào bằng một nửa. Ví dụ cách tâm 2 ô gieo 4-4 thì lên thẳng nấc 6, gieo 3-3 thì lên thẳng nấc 4.
  - Ở tâm mà gieo 1-1 thì lên nấc 2 (luật 1.2.0 bỏ lựa chọn nhích lên nấc 1).
- **Trong chuồng** thì lên từng nấc một, không vượt nấc.
  - Lên nấc k+1 khi tổng xúc xắc đúng bằng k+1.
  - Gieo đôi bất kỳ thì được nhích lên 1 nấc. Gieo 1-6 thì không dùng để nhích.
- **Gieo thêm lượt** khi ra đôi hoặc 1-6, không giới hạn số lần liên tiếp. Quyền gieo thêm chỉ phụ thuộc cú gieo: đá được ngựa không cho thêm lượt (đá bằng số thường thì hết lượt; đá bằng đôi hoặc 1-6 thì vẫn gieo tiếp như thường). Gieo số thường mà không có nước đi hợp lệ thì mất lượt.
- Gieo đôi hoặc 1-6 mà **không có nước hợp lệ thì vẫn được gieo tiếp**. Gieo số thường mà không có nước thì mất lượt.
- **Không giới hạn số lượt** trong một ván. Ngựa bị kẹt lâu thì các đội cứ tiếp tục gieo theo luật cho đến khi có đội thắng. (Riêng bài test tự động được đặt mức chặn rất cao để phát hiện lỗi treo, không phải luật chơi.)

### 1.4. Thứ tự ưu tiên bắt buộc
1. **Buộc đá.** Đúng số để đá thì bắt buộc phải đá.
   - Bắt buộc đá **hết**: nhiều ngựa mình cùng có tầm đá thì đi cả các ngựa đó trong cùng một lượt.
   - **Đá dây chuyền**: đá xong, nếu phía trước còn ngựa địch cách đúng tầm thì đá tiếp, đến hết. Gieo không phải đôi thì mỗi bước nối bằng đúng tổng. Gieo đôi thì mỗi bước nối dùng một nửa hoặc cả tổng, xen kẽ tuỳ ý (5-5 nối được 5 hoặc 10; 4-4 nối được 4 hoặc 8).
   - Gieo số thường cũng **đá hết, đá dây chuyền, đá nhiều ngựa** như gieo đôi, chỉ khác là mỗi bước phải đúng bằng tổng (2-5 thì đúng 7). Ví dụ 2 ngựa mình cùng cách địch đúng 7 ô thì cả 2 cùng đá. Đá bằng số thường xong thì hết lượt; đá bằng đôi hoặc 1-6 thì gieo tiếp.
   - Ra quân mà ô ra quân có ngựa địch đứng thì đá luôn con đó, rồi đá dây chuyền tiếp. Ô ra quân trống thì gieo đôi chỉ được ra quân.
   - Có nhiều cách đá thì chọn cách đá được **nhiều con nhất**. Còn hoà số con thì người chơi chọn.
2. **Buộc ra quân.** Không đá được, cú gieo cho phép ra quân, và quân gần nhất trong 1–12 ô **phía trước** ô ra quân (theo chiều mình đi, tức ngựa địch nằm trong tầm đá của con mới ra) là ngựa địch thì bắt buộc ra quân. Nếu ngựa mình đứng giữa ô ra quân và ngựa địch thì không bắt buộc. Ngựa địch ở sau lưng ô ra quân không tính.
3. **Buộc đi hết khi gieo đôi.** Không đá được thì phải đi đủ tổng hoặc ra quân. Chỉ đi một nửa theo mục 1.3 (c). Ngoại lệ là được dùng một nửa để lên chuồng.
4. Không bị buộc gì thì người chơi chọn tự do, kể cả khi có ngựa trong chuồng nhích được bằng đôi.

### 1.5. Tính cỏ (cỏ thay đổi ngay theo diễn biến)

**Đá ngựa.** Mỗi con bị đá thì chủ con đó trả cỏ cho người đá. Mức trả theo cú gieo dùng để đá:

| Cú gieo dùng để đá | Cỏ mỗi con |
|---|---|
| Đôi 1-1, 6-6 | 4 |
| Đôi 2-2, 3-3, 4-4, 5-5 | 2 |
| 1-6 và các số không phải đôi | 1 |

**Thầu.**
- Là ngựa **đầu tiên trong ván lên thẳng nấc 6** (từ ngoài đường hoặc từ tâm, không qua nấc 5). Mỗi ván có tối đa 1 ngựa Thầu.
- Khi có Thầu, cả 3 đội kia mỗi đội trả 6 cỏ (kể cả đội đã có ngựa ở nấc 6), tổng cộng 18. Thầu không tính thêm khoản đối kháng mốc 6.
- **Thầu 1 quân**: lúc lên Thầu mà đội đó không còn ngựa nào khác trên sân (trên đường vòng, từ ô ra quân đến tâm; ngựa chưa ra quân hoặc đã bị đá về chuồng xuất phát không tính) thì nhận gấp đôi: 3 đội kia mỗi đội trả 12 cỏ, đội Thầu thu 36. Các điểm khác giữ như Thầu thường. Ván chỉ có một Thầu: đã có Thầu (thường hay 1 quân) thì ngựa lên thẳng 6 sau đó, kể cả của đội chỉ có 1 ngựa, tính như bình thường (đối kháng mốc 6 lên thẳng, 3 cỏ). Đội đã có ngựa trong chuồng đích thì không lên Thầu được (không vượt ngựa mình trong chuồng).
- Thầu được tính là đội đó đã có mốc 6.

**Đối kháng mốc 6.** Đội lên nấc 6 thì thu cỏ của mỗi đội **chưa có** mốc 6:
- Lên thẳng (chỉ xảy ra khi ván đã có Thầu): thu 3 cỏ mỗi đội.
- Nhích từ nấc 5 lên: thu 2 cỏ mỗi đội.
- Đội lên mốc 6 sau cùng không thu được gì.

**Đối kháng mốc 5 và mốc 4.** Tính giống mốc 6 nhưng không có Thầu: lên thẳng thu 3, nhích thu 2.
- Các mốc **chốt từ trên xuống**: mốc 5 chỉ được tính khi đội đã có ngựa ở nấc 6, mốc 4 chỉ được tính khi đội đã có ngựa ở nấc 6 và nấc 5.
- Ngựa đứng ở nấc 5 mà đội chưa có nấc 6 thì chưa tính là mốc 5. Ngựa đó nhích lên 6 thì tính là đội nhích lên mốc 6.
- Đội đã có ngựa ở nấc 5 mà chưa có ngựa ở nấc 6 thì chỉ còn cách nhích, không thể có Thầu hay lên thẳng 6.

**Sập 1.**
- Ngựa nào rơi vào nấc 1 thì đội đó mất 6 cỏ, trả cho mỗi đội còn lại 2 cỏ. Áp dụng cho mọi ngựa, kể cả ngựa từ tâm vào nấc 1 (từ luật 1.2.0, ở tâm gieo 1-1 chỉ vào nấc 1 bằng một nửa khi nấc 2 đã có ngựa mình).
- Khoản này độc lập với các khoản khác.
- Người chơi đôi khi vẫn chủ động chấp nhận sập 1 để ngựa vào chuồng an toàn. **Phân tích phải xét cả lựa chọn này.**

**Kết thúc ván.** Đội nào chốt đủ mốc 6, 5, 4, 3 thì thắng, ván dừng ngay. Mốc 3 không có khoản cỏ đối kháng nào, chỉ dùng để xác định đội thắng, đội thua và kết thúc ván.

Ba đội còn lại xếp hạng theo thành tích:
- Mỗi đội xếp 4 ngựa từ đi xa nhất đến gần nhất. So ngựa đầu đàn trước, hoà thì so ngựa thứ 2, rồi thứ 3, rồi thứ 4.
- Độ xa tính bằng số bước kể từ ô ra quân: tâm là 55, nấc k là 55 + k, ngựa còn ở chuồng xuất phát là thấp nhất. Bằng nhau thì hoà.
- So theo vị trí thực tế, không theo mốc đã chốt.

Mức trả cho đội thắng:
- **Thường**: hạng tốt nhất trả 6, hạng thứ hai trả 8, hạng kém nhất trả 10. Đội thắng thu 24.
- **Hoà**: các đội hoà cùng trả theo mức của hạng thấp hơn. Ba đội hoà thì mỗi đội trả 10, đội thắng thu 30.
- **Cháy**: đội thua chưa có ngựa nào ở nấc 6 (có ngựa nấc 5 vẫn tính là cháy) thì trả 20. Các đội không cháy xếp hạng với nhau theo mức 6, rồi 8.
  - 1 đội cháy: thu 20 + 6 + 8 = 34. Nếu 2 đội còn lại hoà thì thu 20 + 8 + 8 = 36.
  - 2 đội cháy: thu 20 + 20 + 6 = 46.
  - Cả 3 đội cháy: mỗi đội trả 40, thu 120.

**Cỏ cuối ván** bằng 300 cộng trừ toàn bộ các khoản: đá ngựa, Thầu (thường hoặc 1 quân), đối kháng mốc 6, 5, 4, sập 1, thắng thua cuối ván.

---

## 2. MỤC TIÊU CHÍNH

Tìm **cách chơi tối ưu nhất về cỏ** và đưa ra **nước đi tối ưu** cho từng tình huống cụ thể hoặc giả định, kèm **phân tích bằng tiếng Việt**.

- **Thước đo duy nhất để xếp hạng nước đi là cỏ kỳ vọng của cả ván** (tối ưu toàn cục): trung bình cỏ cuối ván của đội đang đi, tính bằng mô phỏng chơi tiếp đến hết ván. Xác suất thắng chỉ để tham khảo.
- Các yếu tố cục bộ (xác suất bị đá lượt sau, cơ hội đá, cơ hội Thầu, nguy cơ cháy, sập 1…) **chỉ dùng để giải thích**, không dùng để quyết định. Nước có rủi ro bị đá cao hơn mà tính cả ván lợi hơn thì vẫn chọn, và giải thích vì sao.
- Bên trong, mọi con số đều tính kèm sai số (khoảng tin cậy) và số ván mô phỏng đã dùng, và được lưu vào `tri_thuc/`. Cách trình bày cho người xem theo mục 3.C.1 (không hiện xác suất thắng hay sai số).

---

## 3. CHỨC NĂNG

### A. Chơi
- 4 vị trí, mỗi vị trí chọn Người hoặc Máy (1 người với 3 máy, 2 với 2, hoặc 4 người).
- Nút: Gieo, Tự gieo, Tự đi khi chỉ có một nước hợp lệ (kể cả nước bị buộc), Gợi ý nước tối ưu. Chỉnh được tốc độ máy.
- Tô sáng các nước hợp lệ, chạm để đi. Có nhật ký diễn biến. Có hoàn tác khi tự chơi tập.
- **Hiển thị cỏ**: mỗi lần cỏ thay đổi, bên mất hiện số màu đỏ (ví dụ −2), bên được hiện số màu xanh (ví dụ +2). Số cỏ nhấp nháy và đổi chậm vừa phải để người chơi kịp nhìn và hiểu.
- Lưu toàn bộ ván đã chơi (mọi lần gieo và nước đi) để xem lại và để phân tích.

### B. Sắp thế cờ
- Kéo thả ngựa vào ô, nấc, hoặc về chuồng xuất phát.
- Nhập trạng thái tính cỏ:
  - Cỏ hiện tại của từng đội
  - Ván đã có Thầu chưa
  - Mỗi đội đã chốt mốc 6, 5, 4 chưa
- Chọn đến lượt đội nào. Xúc xắc chọn ngẫu nhiên hoặc chọn sẵn (ví dụ 2-6).
- Sau đó chọn **Chơi tiếp** hoặc **Phân tích**. Lưu, mở lại và xuất thế cờ (dạng mã ngắn hoặc JSON).

### C. Phân tích
- Bảng xếp hạng mọi nước hợp lệ, mỗi nước có chênh lệch cỏ đến cuối ván so với nước tốt nhất. Nước tốt nhất được tô sáng trên bàn cờ.

#### C.1. Cách trình bày kết quả phân tích (chủ dự án yêu cầu ngày 30/11/2026)
- **Kết quả chính là lợi thế bằng cỏ tính đến cuối ván**, so với từng nước còn lại. Ví dụ: *"Đi ngựa 2 lợi hơn đi ngựa 3 khoảng +5 cỏ, lợi hơn ra quân khoảng +3 cỏ (tính đến cuối ván)."*
- Kèm **phân tích bằng lời dễ hiểu**:
  - **Ngắn hạn**: nước đó có lợi gì ngay (đá được mấy con, chốt mốc, thu bao nhiêu cỏ, tránh bị đá ở lượt sau, tránh sập 1…).
  - **Dài hạn**: nước đó có lợi gì về sau (giữ cơ hội Thầu, tránh cháy, chặn chuồng địch, ngựa về chuồng an toàn hơn…).
  - **Các yếu tố khác** đáng chú ý, ví dụ ngựa nào đang nằm trong tầm đá của địch, địch có mấy con phía sau.
- **Không hiển thị** cho người xem các con số trừu tượng như "xác suất thắng", "sai số", "khoảng tin cậy". Các số này vẫn tính bên trong để quyết định và lưu tri thức.
- Khi hai nước chênh nhau ít hơn sai số thì nói bằng lời thường, ví dụ *"hai nước này gần như ngang nhau"*, thay vì ghi con số sai số.
- Chênh nhau **dưới 0,5 cỏ** thì luôn coi là ngang nhau, dù đã chạy đủ nhiều ván để thấy bên nào nhỉnh hơn (chủ dự án chốt ngày 30/11/2026).
- Khả năng bị đá ở lượt sau: nếu nước đó còn được gieo tiếp thì tính sau khi mình gieo tiếp xong (máy chọn nước cho mình), rồi 3 đội địch lần lượt đi theo đúng thứ tự.
- Lời giải thích tiếng Việt do phần mềm tự sinh từ số liệu, chạy được khi không có mạng. Ví dụ: *"Nên nhích ngựa 2 lên nấc 5: chốt mốc 5, thu 4 cỏ. Nếu đi ngựa 3 tới ô 28 thì ngựa này nằm trong tầm ra quân của Xanh, khả năng bị đá ở lượt sau là 34%…"*
- Xác suất bị đá ở lượt sau tính **chính xác** bằng cách duyệt cả 36 khả năng gieo của từng đội địch, có tính lượt gieo thêm và đá nối.
- Chưa gieo xúc xắc thì đánh giá thế cờ, lấy trung bình qua 36 khả năng gieo.
- **Xem lại sau ván**: đánh dấu những nước người chơi đi kém nước tối ưu nhiều cỏ nhất, kèm giải thích.

### D. Phòng thí nghiệm chiến thuật
- Có nhiều kiểu máy (tham số hoá bằng trọng số ưu tiên). Cho chúng đấu nhau hàng vạn đến hàng trăm nghìn ván, so cỏ trung bình mỗi ván.
- Máy tự điều chỉnh trọng số (tiến hoá hoặc tối ưu tham số), giữ lại kiểu chơi tốt nhất.
- Vòng lặp: máy mạnh hơn dùng để mô phỏng thì phân tích chính xác hơn, từ đó tìm ra mẹo mới để máy mạnh hơn nữa.
- Xuất **báo cáo mẹo bằng tiếng Việt**, xem được trong game ở mục "Mẹo ưu tiên". Mỗi mẹo có con số cỏ chênh lệch và mức độ tin cậy.
- Có kiểu máy mô phỏng người thật, dựng từ các ván chủ dự án tự chơi.

---

## 4. TRI THỨC PHẢI TÍCH LUỸ VÀ CẬP NHẬT QUA NHIỀU PHIÊN (YÊU CẦU QUAN TRỌNG)

Nhận định về nước tối ưu **không cố định**. Ví dụ hôm nay phân tích nước A có xác suất thắng 30%, sau nhiều phiên rèn luyện có thể chỉ còn 28%, và thứ hạng các nước có thể đổi. Phần mềm và mọi phiên Claude Code sau này phải **lưu, đọc lại, cộng dồn và hoàn thiện** tri thức này.

### 4.1. Thư mục `tri_thuc/` (nằm trong git)

| File | Nội dung |
|---|---|
| `phien_ban.json` | Phiên bản luật, phiên bản engine, phiên bản máy mạnh nhất hiện tại |
| `may_choi/` | Mỗi phiên bản máy một file trọng số (`v001.json`, `v002.json`…), kèm thành tích (cỏ trung bình mỗi ván, số ván đã đấu, đối thủ) |
| `the_co/` | Kho các thế cờ đã phân tích. Mỗi thế cờ có mã định danh duy nhất và **lịch sử các lần phân tích**: ngày, phiên bản máy dùng để mô phỏng, số ván, cỏ kỳ vọng và sai số của từng nước, nước tốt nhất |
| `gia_thuyet.json` | Danh sách giả thuyết mẹo (mục 5) với trạng thái: *chưa kiểm*, *đang kiểm*, *xác nhận*, *bác bỏ*, *phụ thuộc tình huống*. Mỗi giả thuyết có bằng chứng (số liệu, số ván) và lịch sử thay đổi kết luận |
| `van_nguoi_choi/` | Các ván chủ dự án tự chơi (ghi đủ từng nước), dùng để so sánh với máy và dựng máy mô phỏng người |
| `NHAT_KY.md` | Nhật ký dễ đọc. Mỗi phiên ghi: đã chạy gì, bao nhiêu ván, kết luận nào mới, kết luận nào **đã thay đổi so với trước** (ghi rõ con số cũ, con số mới và lý do) |
| `MEO_UU_TIEN.md` | Báo cáo mẹo hiện hành bằng tiếng Việt. Phần mềm đọc file này để hiển thị |

### 4.2. Quy tắc cập nhật
- **Đầu mỗi phiên làm việc**: đọc `YEU_CAU.md`, `tri_thuc/NHAT_KY.md` và `tri_thuc/gia_thuyet.json` trước khi làm gì khác.
- **Cộng dồn**: số liệu mô phỏng của cùng một thế cờ, cùng phiên bản máy được cộng dồn (gộp trung bình theo số ván), nên càng chạy càng chính xác.
- **Đổi máy**: khi có máy mạnh hơn thì phân tích lại các thế cờ quan trọng bằng máy mới. Giữ lại kết quả cũ để so sánh, không xoá.
- **Đổi luật hoặc sửa lỗi engine**: đánh dấu các kết quả cũ là *lỗi thời* và chạy lại. Không trộn số liệu khác phiên bản luật.
- **Kết luận thay đổi**: phải ghi vào `NHAT_KY.md` và báo cho chủ dự án.
- **Phần mềm trên điện thoại**: dùng bộ tri thức đã đóng gói (máy mạnh nhất, mẹo hiện hành). Phân tích chạy trên điện thoại được lưu trong máy (IndexedDB) và xuất ra file được, để đưa vào `tri_thuc/` ở phiên sau.

### 4.3. Mô phỏng dài
Các đợt mô phỏng lớn chạy bằng script Node, có thể chạy hàng giờ. Yêu cầu:
- Có điểm lưu tạm (checkpoint) để dừng giữa chừng rồi chạy tiếp được.
- Có seed ghi lại để tái lập kết quả.
- Tận dụng nhiều nhân CPU.

---

## 5. GIẢ THUYẾT MẸO CẦN KIỂM CHỨNG

Chủ dự án đưa ra từ kinh nghiệm chơi, sẽ còn bổ sung thêm. Mỗi giả thuyết phải trả lời **bằng con số cỏ kỳ vọng**, và chỉ rõ trong điều kiện nào thì đúng.

**A. Mở chuồng** (đi con đang đứng ở ô ra quân đi lên để ra thêm quân)
- Có nên ưu tiên mở chuồng không?
- Đã có 2 quân mà đội bạn chưa ai có quân thì nên chạy ngựa đầu về nhanh hay mở chuồng thêm quân? Khi địch đã có quân thì sao?
- Nên mở chuồng khi gieo số nhỏ (2–5), số vừa (6–8) hay số lớn (9–12)?

**B. Chạy đầu đàn hay đi bầy**
- Nhiều quân thì nên đi theo bầy bảo vệ nhau, hay chạy từng con đầu đàn cho xa rồi về được con nào hay con đó?

**C. Chạy hay chặn**
- Địch cách 6 ô (xác suất bị đá cao, dễ mất 4 cỏ do 6-6) thì chạy ngay hay có lúc nên đứng chặn?
- Ra nhiều quân để chặn trước ô ra quân, rồi lùa đá địch, hay để địch tự đá nhau?
- Có nên mở đường cho địch qua để mình dễ về chuồng?

**D. Số quân địch phía sau**
- Địch có 1 quân (ví dụ cách 7 ô; nếu họ gieo 6 thì sát vào, khó đá) khác gì địch có 2 quân (họ điều chỉnh được khoảng cách)?

**E. Đá nối nhiều màu**
- Sát sau mình là Xanh, sau nữa là Đỏ, cách 2 ô là Vàng: rủi ro đá nối cao nhưng 1-1 khó ra. Nên tránh hay đứng chặn?

**F. Ngựa già** (gần chuồng)
- Gieo ra số chỉ vào được nấc thấp (2, 3) thì vào luôn hay chờ, đi con khác?
- Có địch phía sau cách 1, 2, 3 ô thì sao?
- Đang chờ Thầu mà địch sát sau thì có nên vào nấc 4, 5, bỏ Thầu không?
- Khi nào nên chủ động chấp nhận sập 1 để vào chuồng an toàn?

**G. Chặn chuồng địch**
- Đứng ở ô ngay sau ô ra quân của địch để họ ra quân khó đi, khó ra thêm quân, và ngựa khác dễ bị buộc đá tự hại nhau. Bù lại ngựa mình đứng yên chờ bị đá. Có lợi không?
- Nên dùng con đầu hay con thứ hai để chặn?

**Số liệu tham khảo ban đầu**: xác suất **một** ngựa địch đá trúng trong **một** lần gieo theo khoảng cách. Chưa tính lượt gieo thêm, nhiều ngựa địch, đá nối và ngựa chắn đường.

| Cách | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Khả năng bị đá | 2,8% | 5,6% | 8,3% | 11,1% | 13,9% | 16,7% | 16,7% | 13,9% | 11,1% | 8,3% | 5,6% | 2,8% |

---

## 6. KIẾN TRÚC VÀ GIAI ĐOẠN

### 6.1. Kiến trúc
- **Một engine luật duy nhất** (JavaScript hoặc TypeScript), dùng chung cho game trên trình duyệt và script mô phỏng Node. Các tham số luật để trong file cấu hình.
- **Web app dạng PWA**: chạy được trên máy tính và iPhone (Safari, "Thêm vào Màn hình chính"), chạy khi không có mạng. Mô phỏng trên điện thoại chạy trong Web Worker để không đơ giao diện.
- **Đưa lên mạng** để mở trên iPhone, ví dụ GitHub Pages. Hướng dẫn chủ dự án từng bước.

### 6.2. Các giai đoạn

| Giai đoạn | Nội dung | Tiêu chí hoàn thành |
|---|---|---|
| 1 | Engine luật và bộ kiểm thử tự động | Mọi ví dụ trong file luật Word thành test và chạy đúng. Chạy 100.000 ván ngẫu nhiên không lỗi, không treo |
| 2 | Bộ phân tích: cỏ kỳ vọng toàn cục, sai số (tính bên trong), rủi ro chính xác, lời giải thích tiếng Việt theo cách trình bày ở mục 3.C.1, lưu tri thức (mục 4) | Phân tích được thế cờ bất kỳ, ra lợi thế bằng cỏ đến cuối ván của từng nước kèm phân tích ngắn hạn, dài hạn bằng lời |
| 3 | Giao diện: Chơi (A), Sắp thế cờ (B), bảng phân tích trong game (C) | Link chơi được trên iPhone và máy tính |
| 4 | Phòng thí nghiệm (D): giải đấu máy, tự điều chỉnh, kiểm chứng giả thuyết (mục 5), báo cáo mẹo | `MEO_UU_TIEN.md` có kết luận bằng số |
| 5 | Cài máy mạnh nhất vào chế độ chơi và nút gợi ý. Lặp lại vòng rèn luyện qua nhiều phiên | Máy mới thắng máy cũ có ý nghĩa thống kê |

### 6.3. Tham khảo giao diện cho giai đoạn 3 (chủ dự án gửi ngày 30/11/2026)

Ảnh: `tham_khao/giao_dien_tham_khao_1.png`, chụp một app cờ cá ngựa trên điện thoại. **Chỉ để tham khảo, không làm theo y hệt**: không sao chép hình ảnh, thương hiệu hay bố cục của app đó, mà chọn những ý hợp với luật và chức năng riêng của dự án này.

Những ý đáng tham khảo:
- Bàn cờ hình chữ thập, 4 góc 4 màu, mỗi góc là chuồng xuất phát của một đội. Ô ra quân của mỗi đội tô màu đội, có mũi tên chỉ chiều đi.
- Chuồng đích là dãy 6 ô màu đội, đánh số nấc 1–6, đi vào tâm bàn cờ (giữa bàn có biểu tượng cúp).
- Ngựa có vòng sáng phía trên để báo ngựa nào đi được. Có thể dùng cách tương tự để tô sáng nước hợp lệ (mục 3.A).
- Xúc xắc lớn, dễ thấy, đặt ở góc của đội đang đến lượt, có hình bàn tay gợi ý chạm để gieo.
- Biểu tượng nhỏ ở mỗi góc cho biết vị trí đó là Người hay Máy.
- Hàng nút lớn ở dưới cùng, dễ bấm bằng ngón cái: âm thanh, gieo, tự đi quân, xếp hạng, cài đặt, thoát.

Những điểm cần làm khác cho hợp dự án:
- App mẫu không hiển thị cỏ. Dự án này cần hiện cỏ của 4 đội ngay cạnh góc mỗi đội, có số +/− đỏ xanh nhấp nháy (mục 3.A).
- Phần trang trí phía trên bàn cờ trong ảnh nên dùng cho thông tin có ích: cỏ, mốc đã chốt, Thầu, nhật ký diễn biến, và khung phân tích nước đi (mục 3.C.1).
- Thêm nút Gợi ý nước tối ưu, Hoàn tác, Sắp thế cờ. Không có quảng cáo.
- Số ô và vị trí ô ra quân, tâm, chuồng đích phải đúng mã hoá của engine (56 ô, mỗi đội 14 ô, tâm ở bước 55).

Sau khi có giao diện, chủ dự án sẽ tự chơi khoảng 20 ván trở lên. Mục đích: kiểm tra luật, so sánh nước đi của người với máy, và dựng máy mô phỏng người thật.
