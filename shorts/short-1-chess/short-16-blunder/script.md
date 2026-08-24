# short-16 · Chess — "Bốn giây, năm nước, chỉ hai nước an toàn" (VI)

Format: 1080×1920 @ 30fps, 55s. 100% TSX. Voice: VieNeu "Phạm Tuyên".
**Video đầu tiên của track FRESH** — ván thật, tên thật, ngày thật.

## Nguồn — khác hẳn track puzzle

Lichess **broadcast relay** (tiếp sóng giải đang đá), không phải puzzle db.
Ván: **GM Vincent Keymer (2650) – GM Fabiano Caruana (2741)**, Saint Louis Rapid & Blitz
2026 (Grand Chess Tour), cờ chớp 5+2, 2026.07.31, kết quả **0-1**.
[Bàn cờ trên Lichess](https://lichess.org/broadcast/gct-saint-louis-rapid-blitz-2026-blitz/round-8/hjq0VFtP)

**Tìm khoảnh khắc không cần Stockfish.** PGN của broadcast đã có sẵn eval từng nước
đã ĐI và đồng hồ:

```
54. Kf4?? { [%eval -4.95] } { [%clk 0:00:04] }
```

`tools/pick_moment.py` đọc chỗ đó để CHỌN khoảnh khắc, chấm điểm theo độ lệch eval +
độ sắc của đòn trừng phạt + áp lực đồng hồ.

## Bản đầu bịa dữ kiện — và bài học Stockfish

Bản đầu tiên viết: *"Bốn trong năm nước đó hoà. Chỉ mỗi Vua f4 là thua."* — **không ai
kiểm chứng câu này**. PGN chỉ có eval cho nước ĐÃ ĐI (`Kf4`); 4 nước còn lại chưa từng
được phân tích. Người dùng hỏi vặn ("sao lại hoà được nhỉ") mới lộ ra đây là bịa.

Sửa bằng cách thêm **Stockfish 18 thật, chạy local** (`tools/bin/stockfish.exe`,
gitignored ~110MB) vào `pick_moment.py`. `--emit` giờ chạy engine 3 giây/nước cho
**mọi nước hợp lệ** ở vị trí đó, ghi vào `moment.json.alternatives`. Sự thật hoàn toàn
khác kịch bản bịa:

| Nước | Eval (Trắng) | Verdict |
|---|---|---|
| Kf2 | −0.05 | **giữ được** |
| Nc3 | −0.33 | **giữ được** |
| Kf4 (đã đi) | −3.54 | thua |
| Kd2 | −5.08 | thua **nặng hơn** |
| Rb3 | −8.21 | thua **nặng nhất** |

Sự thật đảo ngược hoàn toàn: **chỉ 2/5 nước an toàn**, không phải 4/5. Và `Kf4` — nước
Keymer chọn — **còn chưa phải nước tệ nhất**. Đây là câu chuyện hay hơn hẳn bản bịa.

Luật mới trong skill: **không được nói gì về một nước chưa đi trừ khi con số đó nằm
trong `moment.json.alternatives`.**

## Thế cờ

```
FEN  8/8/pRn3kp/2P1B3/3nN1p1/r3K1P1/8/8  w  (trắng đi, nước 54)
```

## Vì sao track này KHÔNG có con dấu CHIẾU HẾT

Quét nhiều vòng đấu, **không ván nào bị chiếu hết** — kỳ thủ đỉnh cao đầu hàng chứ
không để bị chiếu bí. Payoff của track fresh là **thanh eval**: số nhảy từ 0.00 xuống
−4.95 chính là cú đấm (`lib/chess.tsx` → `EvalBar`).

| | Track puzzle (13/14/15) | Track fresh (16) |
|---|---|---|
| Nguồn | puzzle db tải sẵn | giải đang đá |
| Nhân vật | vô danh | tên thật, elo, giải, ngày |
| Câu hỏi | "tìm nước chiếu hết" | "nước nào thua?" |
| Payoff | con dấu CHIẾU HẾT | thanh eval sụp |
| Âm thanh đỉnh | `trap-snap` + `stamp-hit` | `impact` + `glitch-zap` |

## Beat sheet

| Beat | Time | Trên màn hình | VO |
|------|------|---------------|-----|
| HOOK | 0–13.6s | Thế cờ tàn cuộc, thanh eval ở −0.05, **cả 5 ô đích sáng vàng cùng lúc**. Tiêu đề "BỐN GIÂY / NĂM NƯỚC ĐI". | "Keymer gặp Caruana..." / "...cân bằng. Máy chấm không phẩy không." / "...năm nước hợp lệ, và bốn giây trên đồng hồ." |
| QUIZ | 13.6–23.4s | 5 ô vàng + PauseCard. **Không tiết lộ verdict** — để dành cho WHY. | "Không phải nước nào cũng an toàn như nhau." / "Dừng hình đi. Bạn sẽ chọn nước nào?" |
| SOLVE | 23.4–41.2s | Kf4 chạy (MainScene, một bàn cờ diễn tiến thật). Thanh eval trượt 0.00→−4.95 (số thật của relay). Ne6+ bắt đôi. | "Keymer đưa Vua lên f4..." / "Máy nhảy... âm bốn phẩy chín." / "Caruana đáp lại bằng Mã e6..." / "Một đòn bắt đôi..." |
| WHY | 41.2–52.4s | **CẮT CỨNG** (không dissolve — `WhyScene` mount đúng lúc `MainScene` kết thúc, 0 frame chồng) về bàn cờ TƯƠI ở vị trí gốc. 5 ô lần lượt đổi màu **đúng lúc VO gọi tên**: Kf4 (đỏ, 41.6s) → Kd2/Rb3 (đỏ, 46.2–46.8s) → Kf2/Nc3 (xanh, 50.6–51.2s). Mỗi ô có nhãn eval thật. | "Nhưng máy chấm điểm cho thấy Vua lên f4 không phải nước tệ nhất." / "Xe sang b3, hay Vua sang d2, còn thua nặng hơn." / "Chỉ Vua sang f2, hoặc Mã sang c3, là còn giữ được thế." |
| LOOP | 52.0–55s | Thanh eval của `WhyScene` đã ở sẵn −0.05 → dissolve mượt về HOOK. | (đuôi VO WHY) |

## Production notes — 3 lỗi dàn dựng học được từ chính video này

1. **Bàn cờ "giả định" phải RESET về vị trí gốc, không tiếp tục từ bàn cờ đã đấu xong.**
   Bản đầu tô 4 ô "hoà" ngay trên bàn cờ **sau khi** `Nxe5+` đã xảy ra (Vua đã ở g4, mất
   Tượng) — người xem thấy Vua "nhảy" tới f2/d2 vô lý. Sửa: `WhyScene` là component
   **tách riêng**, tự mount lại `ChessBoard` ở FEN gốc — y hệt cách `HookScene` làm.

2. **Cắt cứng giữa 2 scene canvas cần kỷ luật NGƯỢC với dissolve cuối video.** Dissolve
   cuối (`WhyScene`→`LoopScene`) cần khớp cửa sổ fade. Nhưng cắt cứng
   (`MainScene`→`WhyScene`) cần **0 frame chồng lấn** — `MainScene` không được có
   `fadeOut` nào cả, `<Sequence>` của nó phải kết thúc **đúng** frame `WhyScene` bắt đầu.
   Bản đầu để `MainScene` dài dư 24 frame, hai bàn cờ chồng nhau, hai Kicker cùng vị trí
   đọc chồng chữ.

3. **Thời điểm hiện verdict phải khớp lúc VO gọi tên nước, không rải đều theo index.**
   Bản đầu tô cả 5 ô trong 4 giây đầu bằng công thức `12 + i*24`, trong khi lời thoại
   mãi giây thứ 9-13 mới nhắc tới Kd2/Rb3/Kf2/Nc3 — hình xong trước, lời nói sau, không
   khớp gì cả. Sửa: mỗi ô có `revealAt` set tay theo đúng giây VO nhắc tên nó.

- Ngân sách chiều dọc trên bàn cờ chật: kicker 180–246, chip 248–372, thanh eval
  400–446, bàn cờ 470.
- Nhãn eval nằm ở nửa ĐANG được tô (Trắng dẫn = trái, Đen dẫn = phải) — đặt ngược thì
  chữ vắt qua ranh giới, biến mất vào nền cùng màu.
- Đen có HAI con Mã (c6, d4) — không phải một con đi hai lần. Toạ độ chép từ
  `moment.json.line`, không gõ tay từ SAN. `tools/check_beats.py` chặn lỗi này.
