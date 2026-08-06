# short-20 · Chess — "Tượng ăn được Mã, nhưng không được phép" (VI)

Puzzle `ajIW3` (CC0, 236.472 lượt chơi, 1810 elo). Theme chính: **pin** (không nằm
trong `SPECTACLE` nên rơi về `mateIn2` generic — nhưng cơ chế thật sự đẹp).

## Cơ chế (verify bằng `board.is_pinned`)

Tượng e3 **hình học có thể ăn** Mã f4 (`board.attacks(E3)` chứa f4) nhưng
**`board.is_pinned(WHITE, E3)` trả về True** — Hậu đen e4 ghim Tượng vào Vua e2 dọc
cột e. Vì vậy `Bxf4` không bao giờ xuất hiện trong `legal_moves`, buộc `Kf1` là nước
duy nhất.

## Kỹ thuật mới — annotation, không phải BoardMove

WHY cần diễn giải "nếu Tượng ăn Mã thì sao" — đây LÀ một nước không có thật. Thay vì
lặp lại bẫy short-18 (dựng nhánh phụ bằng `BoardMove` rồi gõ sai ô), short-20 vẽ nước
đó **chỉ bằng `Arrow` + `MoveTag` "phạm luật"**, không hề chạm tới `board.movesGlobalSec`.
Không có toạ độ nước đi nào để gõ sai — cả lớp lỗi biến mất theo thiết kế, không phải
theo may mắn.
