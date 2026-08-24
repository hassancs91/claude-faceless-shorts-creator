# short-19 · Chess — "Ăn Xe, chiếu hết bằng đường cột h" (VI)

Puzzle `FvFUn` (CC0, 217.068 lượt chơi, 1662 elo). Theme chính: **anastasiaMate**.

Cơ chế: `Rxh7+` thí Xe, `Kxh7` là nước hợp lệ **duy nhất** (verified), `Qh4#` chiếu
hết dọc cột h mở — Mã e7 đã khống chế sẵn g6 và g8 (`board.attacks` xác nhận) nên Vua
không có ô nào để chạy. Đây là dạng Anastasia's mate kinh điển: Mã khoá 2 ô tối màu,
Hậu/Xe chiếu hết theo cột/hàng biên.

Không có lỗi mới phát sinh — WHY dùng lại persistent board (như short-17), không cần
scene riêng vì chỉ giải thích thế cờ cuối cùng, không có nhánh giả định nào.
