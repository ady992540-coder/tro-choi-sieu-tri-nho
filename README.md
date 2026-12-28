# Trò chơi Siêu Trí Nhớ Học Đường

Trang web tĩnh (HTML/CSS/JS thuần) giúp luyện **tạo hình ảnh trong đầu** cho chữ cái, con số, ký hiệu và từ khóa — theo Chương 5–8 sách *Siêu Trí Nhớ Học Đường* của Nguyễn Phùng Phong.

## Cách chơi

Mở `index.html` bằng trình duyệt (không cần mạng, không cần cài đặt).

1. **Bước 1 — chọn bộ dữ liệu:**
   - 🔤 `Chữ cái (Việt)` — bảng mã A–Z tiếng Việt (Áo, Bò, Cờ…)
   - 🔡 `Chữ cái (Anh)` — bảng mã A–Z tiếng Anh (Apple, Bee, Cat…)
   - 🔢 `Con số` — bảng mã số (00 Trứng, 02 Con vịt, 15 Tiền…) kèm bảng âm đầu
   - ✨ `Ký hiệu` — ký hiệu Toán–Lý–Hóa (> ông bà, < em bé, √ con rắn…)
   - 💡 `Từ khóa` — danh từ, tính từ (cá, hoa, hạnh phúc, giàu có) + 16 từ luyện thêm
2. **Bước 2 — chọn chế độ chơi:**
   - 🎨 `Luyện tạo hình ảnh` (chế độ chính): hiện mã → bạn tưởng tượng và gõ hình ảnh của mình → xem gợi ý của sách → tự chấm 10đ / 7đ / 3đ.
   - 📖 `Học bảng mã`: grid bảng mã, bấm thẻ để đánh dấu đã thuộc.
   - ⚡ `Trắc nghiệm nhanh`: 10 câu, chọn đúng giữa 4 đáp án (chiều xuôi mã→hình hoặc ngược hình→mã).

## Cách tính điểm

- Mỗi thẻ tạo hình ảnh: Giống/sát sách = 10đ, Khác nhưng dễ nhớ = 7đ, Chưa tạo được = 3đ.
- Mỗi ván trắc nghiệm: điểm = số câu đúng / tổng câu × 10.
- Ô `Điểm ván` = điểm trung bình lần chơi hiện tại; `Điểm TB` = trung bình toàn bộ lịch sử.
- Hình ảnh bạn tự gõ được lưu vào **Bộ sưu tập hình ảnh của tôi** (trên máy, `localStorage`).

## Dữ liệu

- `data.js` chứa toàn bộ bảng mã, chép từ bản tóm tắt `_tom_tat/633583108.md`.
- Bảng số trong sách có đủ 00–99 nhưng bản tóm tắt mới ghi 37 số nên trò chơi chỉ dùng các số đó; phần `mo_rong` của từ khóa là bài tập thêm, không có trong sách.
- Không chứa mật khẩu, token hay dữ liệu cá nhân.

## Tệp

| Tệp | Vai trò |
|---|---|
| `index.html` | Khung giao diện |
| `style.css` | Giao diện 7 màu |
| `app.js` | Logic 3 chế độ chơi, âm thanh, lưu tiến độ |
| `data.js` | Bảng mã Chương 5–8 |
