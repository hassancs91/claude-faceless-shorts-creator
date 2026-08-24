# short-22 · Chess — "Mã nhảy đi, Hậu lộ ra chiếu tướng" (VI)

Puzzle `J2bRF` (CC0, 149.782 lượt chơi, 2159 elo). Theme chính: **discoveredAttack**.

## Cơ chế (verify: quân chiếu KHÔNG phải quân vừa đi)

`Nf5+`: `board.attacks(F5)` không chứa ô Vua — chính con Mã không hề chiếu. Nhưng Mã
rời khỏi h6 mở cột h cho Hậu h5 chiếu thẳng — `board.checkers()` sau nước đi trả về
ô **h5** (Hậu), không phải f5 (Mã). Đây là discovered check thật, kiểm chứng bằng máy
chứ không suy diễn từ tên gọi.

## Lỗi nhỏ tự bắt lúc QA — mũi tên chỉ sai chỗ (không phải sai luật, sai *rõ ràng*)

Bản đầu vẽ mũi tên WHY từ h5 tới **h8** (đúng hình học lúc `Nf5+` vừa xảy ra) nhưng
lúc đó Vua đã đi `Kg8` từ lâu — mũi tên chỉ vào ô trống, nhìn như lỗi dù không sai luật
cờ. Sửa: mũi tên chỉ tới **h6** (ô vừa được thông), không tới ô Vua đã rời đi. Bài học:
annotation giải thích một sự kiện lịch sử phải neo vào ô **còn ý nghĩa ở hiện tại**,
không neo vào vị trí đã đổi.
