# Nhận xét của chủ dự án về cách máy chơi

Ghi lại nguyên ý anh Hiền để các phiên sau dùng khi rèn máy và phân tích. Mới nhất ở trên.

## 02/12/2026 (sau 20 ván tự chơi, cầm quân Vàng với 3 máy)

**Quy ước:** nước bị buộc (buộc đá, buộc ra quân) hoặc chỉ có một nước thì không phân tích, không đánh giá, vì vô ích.

**Máy yếu nhất ở các tình huống (theo cảm nhận của anh Hiền):**
1. Gieo đôi hoặc 1-6 mà có nhiều cách đi (không buộc đá, không buộc ra quân): máy phải chọn ra quân hay đi con nào, và chọn yếu.
2. Có ngựa đang trong chuồng đích chưa lên tối đa (ví dụ ngựa 1 ở nấc 3) mà gieo 1-3 hoặc gieo đôi: chọn nhích lên hay đi con khác, máy chọn yếu.
   - Hai trường hợp trên là then chốt quyết định kết quả ván.
3. Có lựa chọn đi vào "chuồng đối phương": vài trường hợp nên vào, nhưng đa số không vào thì tốt hơn. Cần phân tích nhiều tình huống.
4. Cẩn thận các nước dẫn tới việc nước sau ngựa gần chuồng của mình bị buộc phải đi, không còn lựa chọn, nên không chủ động né được ô sập 1.
5. Sau khi đi, nếu xuất hiện khả năng địch đá đôi, đá ba ở nước sau, thì phải chọn đi quân nào cho hợp tình huống.
6. (Bổ sung cùng ngày) Trên bàn có ngựa (bất kỳ màu nào) đang đứng ở ô ra quân của một đội khác màu: khi mình có nhiều nước để chọn, phải cân nhắc đi quân nào, vì nước đi của mình ảnh hưởng tới khả năng con ngựa đó bị đá. Phân tích theo từng tình huống cụ thể để chọn nước có lợi cho mình.

**Đo kiểm (scripts/danh_gia_quyet_dinh.js, mỗi nước chơi thử 1.500 ván bằng máy v004):** 424 lần anh phải chọn trong 19 ván đã xong. Thiệt trung bình so với nước tốt nhất:

| Tình huống | Số lần | Anh Hiền | v003 | v004 | v005 |
|---|---|---|---|---|---|
| Tất cả | 424 | 0,22 cỏ | 0,82 | 0,77 | 0,62 |
| Gieo đôi hoặc 1-6 | 129 | 0,18 | 1,04 | 0,96 | 0,52 |
| Có thể nhích trong chuồng | 55 | 0,08 | 1,15 | 0,74 | 0,14 |
| Có nước vào sát ô ra quân địch | 117 | 0,19 | 0,90 | 0,81 | 0,69 |

Kết quả xác nhận cảm nhận của anh: người chọn tốt hơn máy rõ ở đúng các tình huống anh nêu. v005 (đã thêm ưu tiên nhích) sửa được phần lớn trường hợp 2, nhưng trường hợp 1 và 3 vẫn yếu.

Kết quả 19 ván: anh Hiền trung bình +9,4 cỏ mỗi ván (khoảng ±14), thắng 6 ván. Máy đối thủ lúc đó là v003 rồi v004.
