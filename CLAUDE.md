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
- `src/may.js`: máy chơi theo trọng số (v001 đặt tay), dùng để mô phỏng chơi tiếp và làm đối thủ giả định.
- `src/phan_tich.js`: cỏ kỳ vọng cả ván cho từng nước, bằng mô phỏng có số ngẫu nhiên chung giữa các nước; chia khoản cỏ để giải thích.
- `src/rui_ro.js`: khả năng bị đá ở lượt sau, duyệt chính xác 36 khả năng gieo của từng đội địch, có gieo tiếp và đá nối.
- `src/giai_thich.js`: lời giải thích tiếng Việt theo YEU_CAU.md mục 3.C.1 (lợi thế bằng cỏ, ngắn hạn, dài hạn; không hiện xác suất thắng, sai số).
- `src/the_co.js`: mã ngắn thế cờ. `src/tri_thuc.js`: bản ghi thế cờ, cộng dồn số liệu theo (máy, luật).
- `scripts/mo_phong_ngau_nhien.js`: chạy nhiều ván ngẫu nhiên, đa luồng, có seed và checkpoint.
- `scripts/phan_tich.js`: phân tích một thế cờ, đa luồng, lưu và cộng dồn vào `tri_thuc/the_co/`.
- `web/`: giao diện (giai đoạn 3), HTML + JS thuần, không cần build, dùng thẳng các file trong `src/`. `ban_co.js` hình học bàn cờ; `ve.js` vẽ ngựa 2D, xúc xắc, mũi tên và hiệu ứng ngựa đi từng ô; `tu_dong.js` lịch tự động (máy đi, tự gieo); `dieu_khien.js` điều khiển ván (gieo, đi, hoàn tác, bản ghi, phát lại; ngựa đánh số lại theo độ xa sau mỗi nước); `phan_tich_nen.js` + `worker.js` phân tích nền bằng Web Worker (bảng lợi thế hiện trước, rủi ro hiện sau); `kho.js` IndexedDB; `sw.js` chạy không cần mạng. `am_thanh.js` âm thanh tự tổng hợp (nhạc nền ngoài lúc chơi ván, tiếng vó mỗi bước, tiếng hí theo `src/am_thanh_nuoc.js`, nhạc buồn khi sập; nút bật/tắt; không bao giờ chờ âm thanh). Chữ và pháo hoa khi cỏ đổi theo `src/hieu_ung_co.js`; lịch tự động chờ hiệu ứng xong mới đi tiếp (`sauKhiDi`). Ba phần này chép từ game 2 (thư mục `Code Co ca ngua 2`), giữ giống nhau khi sửa. Giao diện không được hiện sai số, tỉ lệ thắng, saiSoToiDa (KĐ2-08).
- `scripts/may_chu_web.js`: máy chủ tĩnh để chạy giao diện trên máy tính. `scripts/tao_bieu_tuong.js`: tạo biểu tượng PNG.
- `src/giai_dau.js` + `scripts/nhom_luong.js`: giải đấu máy nhiều luồng (bàn 4 máy, xoay chỗ ngồi, ván k dùng seed + k). `scripts/giai_dau.js`: đấu các máy theo tên. `scripts/toi_uu_may.js`: máy tự điều chỉnh trọng số (tiến hoá, đấu lại để tránh may mắn, xác nhận 100.000 ván). `scripts/kiem_gia_thuyet.js`: kiểm giả thuyết mẹo bằng biến thể máy, cập nhật `gia_thuyet.json` và viết `MEO_UU_TIEN.md`. `src/may_nguoi.js` + `scripts/may_nguoi.js`: học máy mô phỏng người từ ván trong `tri_thuc/van_nguoi_choi/`.
- `tri_thuc/`: tri thức tích luỹ qua nhiều phiên (YEU_CAU.md mục 4).

## Mã hoá vị trí ngựa

Theo bước của chính đội đó: -1 chuồng xuất phát, 0..55 trên đường (0 ô ra quân, 55 tâm), 56..61 là nấc 1..6. Ô tuyệt đối = (14 × đội + bước) mod 56. Đội kế tiếp là (đội + 1) mod 4. Bộ phân tích đánh số lại ngựa mỗi đội theo thứ tự đi xa nhất trước (ngựa 1 là con đầu đàn) để cùng thế cờ luôn cùng mã.

## Lệnh

```
npm test
npm run mo-phong-ngau-nhien -- --van 100000 --seed 20261130
npm run phan-tich -- --the tri_thuc/the_co/mau/thau_hay_di_con_khac.json --gieo 4-5 --van 2000
npm run phan-tich -- --the "0x-rL00V00090000000-300,300,300,300"          # chưa gieo: trung bình 36 khả năng gieo
node --test "test_kiem_dinh/*.test.js"
npm run web                      # rồi mở http://localhost:8080/web/
node scripts/giai_dau.js --may v003,v002,v002,v002 --van 40000
node scripts/toi_uu_may.js --tu v003 --vong 12 --ten v004
node scripts/kiem_gia_thuyet.js --may v003 --van 30000 --seed <seed mới>   # cộng dồn, mỗi lần một seed khác
node scripts/may_nguoi.js
node scripts/dau_suy_nghi.js --nen v010 --k 500 --do-sau 16 --van 4000 --seed <seed>   # máy suy nghĩ (chơi thử ngắn) với 3 máy nền
node scripts/chung_cat_nao.js --nen v010 --mau 2000000 --k 32 --do-sau 16 --them --ten <tên>   # bộ não học theo đánh giá của Máy mạnh
```

Script mô phỏng chỉ dùng checkpoint để chạy tiếp một đợt bị ngắt giữa chừng. Đợt đã chạy xong, hoặc mã trong `src/` hay script đã đổi (so bằng vân tay sha256), thì luôn chạy lại từ đầu. Thêm `--chay-lai` để luôn bỏ checkpoint.
