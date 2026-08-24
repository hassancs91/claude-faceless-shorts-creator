# short-18 · Chess — "Xe rút hay bắt, Trắng vẫn chiếu hết" (VI)

Puzzle `X2V7x` (CC0, 221.496 lượt chơi, 2025 elo). Theme chính: **sacrifice**.

## Điểm khác biệt — puzzle KHÔNG có nước bắt buộc duy nhất

Sau `Qxf6+`, Đen có **hai** nước hợp lệ (`Rxf6` và `Rg7`) — không phải một, khác
short-13/14/15/17/19/21. Verify bằng Stockfish local (2.0s/nước) cho **cả hai**:

| Nước Đen | Kết quả |
|---|---|
| `Rxf6` (Lichess ghi) | `Rg8#` — chiếu hết trong 1 nước |
| `Rg7` | `Qxg7#` — chiếu hết trong 1 nước |

Không nước nào cứu được. Đây là hook **thật**, không phải "chỉ 1 nước hợp lệ".

## Bài học dàn dựng — lỗi thật đã sửa 2 lần

1. **VO bịa "cách duy nhất để đỡ nước chiếu"** — sai, đã verify có 2 cách. Sửa lại
   thành "một trong hai cách".
2. **Bàn cờ inset đè lên bàn chính chưa unmount.** Bản đầu vẽ nhánh `Rg7` lên bàn cờ
   NHỎ chồng ngay trên bàn chính (còn đang hiển thị `Rg8#` + con dấu) → hình vỡ.
   Sửa: tách hẳn `WhyBranch` thành scene riêng, cắt cứng 0 frame chồng (giống bài học
   short-16), dùng full-size board thay vì inset.
3. **Sai ô xuất phát của Hậu trong nhánh phụ** — gõ `h6` (ô gốc trước `Qxf6+`) thay vì
   `f6` (ô Hậu đang đứng). Lỗi y hệt short-16 nhưng lần này **nằm ngoài
   `check_beats.py`** vì nhánh phụ không có trong `beats.json`. Đã tổng quát hoá
   `check_beats.py` để tự tìm MỌI khối `movesGlobalSec` trong file, không chỉ khối
   `board` chính — bắt ngay thêm 1 lỗi thứ hai (sai luôn cả ô xuất phát của Xe: `f8`
   thay vì `c7`, quân khác).

## Bài học lint — Kicker cũng cần soi, không chỉ StatChip/Stamp

`lint-shots.mjs` cũ chỉ kiểm StatChip/Stamp trùng slot. Short-18 có 2 Kicker chồng
thời gian thật (cả hai đều có `until`, chỉ là cửa sổ chồng nhau) — lỗi này lọt qua vì
rule cũ chỉ check "có until hay không", không check **số có khớp nhau không**. Tổng
quát hoá rule để so khớp số, chạy lại trên toàn bộ 15 shot cũ thì bắt thêm 2 lỗi thật
đã ẩn từ lâu ở short-9 và short-15 (StatChip/Kicker chồng nhau vài giây), cả hai đã vá.
