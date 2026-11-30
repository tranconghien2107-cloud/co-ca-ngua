# Hướng dẫn cho các phiên Claude Code

- Đầu mỗi phiên, đọc theo thứ tự: `YEU_CAU.md`, `tri_thuc/NHAT_KY.md`, `tri_thuc/gia_thuyet.json`, và `KIEM_DINH.md` nếu có.
- Luật chi tiết có ví dụ: `Luat_choi_Co_ca_ngua.docx`. Mâu thuẫn hoặc luật chưa quy định thì hỏi chủ dự án, không tự đoán.
- Giao tiếp và mọi chữ trong phần mềm bằng tiếng Việt.
- Làm từng giai đoạn (YEU_CAU.md mục 6). Xong một giai đoạn thì dừng, báo "chờ kiểm định". Một luồng kiểm định độc lập ghi kết luận "Đạt" hoặc "Cần sửa" vào `KIEM_DINH.md`; lỗi ghi ở đó phải sửa trước khi sang giai đoạn sau.

## Cấu trúc

- `src/luat.config.js`: mọi tham số luật. Đổi tham số là đổi phiên bản luật.
- `src/engine.js`: engine luật duy nhất (sinh nước hợp lệ theo thứ tự ưu tiên bắt buộc, áp dụng nước, tính cỏ, kết thúc ván). Không phụ thuộc Node, dùng được trong trình duyệt.
- `src/rng.js`: xúc xắc thật (crypto, bỏ sai lệch modulo) và xúc xắc có seed (chỉ cho mô phỏng).
- `src/van.js`: chạy một ván, ghi nhật ký, phát lại.
- `test/`: kiểm thử (`npm test`). Tên test ghi rõ mục luật trong file Word.
- `scripts/mo_phong_ngau_nhien.js`: chạy nhiều ván ngẫu nhiên, đa luồng, có seed và checkpoint.
- `tri_thuc/`: tri thức tích luỹ qua nhiều phiên (YEU_CAU.md mục 4).

## Mã hoá vị trí ngựa

Theo bước của chính đội đó: -1 chuồng xuất phát, 0..55 trên đường (0 ô ra quân, 55 tâm), 56..61 là nấc 1..6. Ô tuyệt đối = (14 × đội + bước) mod 56. Đội kế tiếp là (đội + 1) mod 4.

## Lệnh

```
npm test
npm run mo-phong-ngau-nhien -- --van 100000 --seed 20261130
node --test "test_kiem_dinh/*.test.js"
```

Script mô phỏng chỉ dùng checkpoint để chạy tiếp một đợt bị ngắt giữa chừng. Đợt đã chạy xong, hoặc mã trong `src/` hay script đã đổi (so bằng vân tay sha256), thì luôn chạy lại từ đầu. Thêm `--chay-lai` để luôn bỏ checkpoint.
