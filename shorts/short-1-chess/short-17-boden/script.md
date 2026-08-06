# short-17 · Chess — "Thí Hậu không phải để chiếu" (VI)

Format: 1080×1920 @ 30fps, 58s. 100% TSX. Voice: VieNeu "Phạm Tuyên".
**Video thứ 2 dựng thẳng từ hàng đợi** (`shorts/short-1-chess/queue.json`, tier A, pick #2).

## Nguồn

Lichess puzzle `SUGCV` — CC0, [training/SUGCV](https://lichess.org/training/SUGCV).
Rating 1791 · popularity 93 · **220.637 lượt chơi**. Theme chính: **bodenMate**
(kèm `deflection`).

## Thế cờ và cơ chế (verify bằng python-chess)

```
FEN  2kr3r/p1p2ppp/1p1bp3/qB6/2PPb1P1/P3P2P/1P1NQ3/2KR1R2  b
```

Đen đi **`Qc3+!!`** — thí Hậu vào giữa hai quân Trắng, không ai bảo vệ.

- **Trắng chỉ có đúng một nước đi hợp lệ**: `bxc3` (đã kiểm `b.legal_moves` sau `Qc3+`,
  chỉ ra đúng 1 phần tử).
- **`b2` đang canh giữ `a3`** trước khi bị buộc phải ăn — đã kiểm `b.attacks(B2)` chứa
  `a3`. Đây chính là lý do phải thí Hậu trước: **`bxc3` dụ con Tốt duy nhất đang canh
  `a3` rời khỏi vị trí** (deflection thật, không phải suy diễn).
- Sau đó **`Bxa3#`** an toàn tuyệt đối, và là chiếu hết — đã kiểm `is_checkmate()`.
- Thế chiếu hết: hai Tượng (`a3` và `e4`) bắt chéo qua nhau, phủ hai đường chéo
  `a3-b2-c1` và `e4-d3-c2-b1`; Vua Trắng bị chính quân nhà (Mã `d2`, Xe `d1`, Xe `f1`)
  chặn hết đường thoát.

Người xem đóng vai **Đen** ⇒ bàn cờ lật.

## Beat sheet

| Beat | Time | Trên màn hình | VO |
|------|------|---------------|-----|
| HOOK | 0–13.6s | Mở **sau khi** `Qc3+` đã đi: Hậu đen đứng giữa hai quân Trắng, tag `??`. Tiêu đề "THÍ HẬU / KHÔNG PHẢI ĐỂ CHIẾU". Giấu lý do. | "Đen vừa thí Hậu vào giữa hai quân Trắng, không ai bảo vệ nó." / "Trắng chỉ có một cách duy nhất: ăn Hậu bằng con tốt b2." / "Nhưng chính nước ăn quân đó lại là nước thua ngay lập tức." |
| SETUP | 13.6–25.9s | Cắt ngược về trước `Qc3+`. `b2` sáng vàng **đúng lúc** VO nhắc (18.2s), rồi `a3` + mũi tên đứt từ `d6` **đúng lúc** VO nhắc Tượng (22.0s). | "Quay lại một nước..." / "Con tốt b2 của Trắng đang canh giữ đúng ô a3." / "Và con Tượng đen ở d6 đang nhắm thẳng vào ô đó." |
| QUIZ | 25.9–31.6s | PauseCard 3s. | "Đen đi. Chiếu hết trong hai nước. Bạn thấy chưa?" |
| SOLVE | 31.6–45.4s | `Qc3+` vào. `bxc3` ăn (ô `a3` vừa sáng tắt — deflection). `Bxa3#` → CHIẾU HẾT. | "Hậu xuống c3, chiếu Vua..." / "Nhưng con tốt vừa rời khỏi ô a3..." / "Và bây giờ, Tượng ăn a3, an toàn tuyệt đối. Chiếu hết." |
| WHY | 45.4–53.0s | Hai đường chéo Tượng sáng xanh, rồi Mã `d2`/Xe `d1`/Xe `f1` sáng đỏ — **cùng bàn cờ đã chiếu hết**, không cần scene riêng (khác short-16). | "Hai con Tượng bắt chéo nhau, vây kín Vua Trắng." / "Vua không chạy được, vì chính quân nhà chặn hết đường." |
| LOOP | 53.0–58s | Crossfade về HOOK. | "Thí Hậu không phải để chiếu. Mà để dọn đường." |

## Production notes — áp đúng bài học từ short-16, và bắt thêm 1 lỗi mới

- **`check_beats.py` cứng nhắc quá — đã sửa.** Puzzle này có nước "setup" (`Nd2`, Trắng
  đi trước `Qc3+`) không đáng kể về mặt kịch bản, nên video mở thẳng từ `puzzleFen`
  (sau `Nd2`), bỏ qua nước đó. Nhưng `check_beats.py` cũ giả định `beats.json` và
  `puzzle.json.line` bắt đầu cùng ply 0 — báo lỗi sai. Đã sửa để tự tìm điểm căn chỉnh
  thay vì zip cứng từ đầu.
- **WHY không cần scene riêng ở đây** — khác short-16 (nơi WHY phải xem 4 nước *chưa
  đi*, cần bàn cờ tươi). Ở đây WHY chỉ giải thích **thế cờ cuối cùng đã có sẵn trên
  bàn**, nên dùng chung `MainScene`, đơn giản hơn.
- **Tự bắt lỗi của chính mình lúc QA**: bản nháp đầu đặt highlight "setup" (`b2`/`a3`)
  ở giây 23.8–24.5 — sau khi VO đã nhắc xong (18.2s và 22.0s). Đúng lỗi vừa ghi vào
  skill sau short-16 ("reveal phải khớp lúc VO gọi tên"). Sửa lại `at` khớp chính xác
  thời điểm VO thật (đọc từ `beats.json` sau khi generate voice, không đoán).
- Câu VO cuối ban đầu OVERFLOW (tempo 1.3x vẫn không đủ) vì cửa sổ trước khi hết video
  quá hẹp — tăng `durationSec` 55→58 để có chỗ thở, không nén giọng.
- SFX: `ui-toggle-on` ngay sau `bxc3` — tiếng công tắc bật đúng là ô `a3` chuyển từ
  "có người canh" sang "bỏ trống", đúng cơ chế deflection.
