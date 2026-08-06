# short-16 · Chess — "Bốn giây, năm nước, một sai lầm" (VI)

Format: 1080×1920 @ 30fps, 55s. 100% TSX. Voice: VieNeu "Phạm Tuyên".
**Video đầu tiên của track FRESH** — ván thật, tên thật, ngày thật.

## Nguồn — khác hẳn track puzzle

Lichess **broadcast relay** (tiếp sóng giải đang đá), không phải puzzle db.
Ván: **GM Vincent Keymer (2650) – GM Fabiano Caruana (2741)**, Saint Louis Rapid & Blitz
2026 (Grand Chess Tour), cờ chớp 5+2, 2026.07.31, kết quả **0-1**.
[Bàn cờ trên Lichess](https://lichess.org/broadcast/gct-saint-louis-rapid-blitz-2026-blitz/round-8/hjq0VFtP)

**Không cần Stockfish.** PGN của broadcast đã có sẵn eval từng nước và đồng hồ:

```
54. Kf4?? { [%eval -4.95] } { [%clk 0:00:04] }
```

`tools/pick_moment.py` đọc chỗ đó, chấm điểm mọi nước theo độ lệch eval + độ sắc của đòn
trừng phạt + áp lực đồng hồ, rồi xuất `moment.json`.

## Thế cờ

```
FEN  8/8/pRn3kp/2P1B3/3nN1p1/r3K1P1/8/8  w  (trắng đi, nước 54)
```

### Ba fact python-chess đã kiểm chứng

- Trắng có **đúng 5 nước hợp lệ**: `Kf4 Kf2 Kd2 Rb3 Nc3`.
- Eval trước `Kf4` là **−0.05** (cân bằng), sau đó là **−4.95**.
- `Ne6+` bắt đôi Vua f4 **và** tốt c5.

Đồng hồ 4 giây là số của relay, không phải t đoán.

## Vì sao track này KHÔNG có con dấu CHIẾU HẾT

Quét 5 vòng đấu, **không ván nào bị chiếu hết** — kỳ thủ đỉnh cao đầu hàng chứ không để
bị chiếu bí. Nên payoff của track fresh phải là thứ khác: **thanh eval**. Con số nhảy
từ 0.00 xuống −4.95 chính là cú đấm, và đó là lý do `lib/chess.tsx` có thêm `EvalBar`.

Đây cũng là chỗ hai track tách nhau:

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
| HOOK | 0–13.6s | Thế cờ tàn cuộc, thanh eval ở −0.05, **cả 5 ô đích sáng vàng cùng lúc**. Tiêu đề "BỐN GIÂY / NĂM NƯỚC ĐI", phụ đề tên + elo. | "Keymer gặp Caruana, cờ chớp năm phút, giải Saint Louis." / "Thế cờ tàn cuộc này hoàn toàn cân bằng. Máy chấm không phẩy không." / "Trắng còn đúng năm nước hợp lệ, và bốn giây trên đồng hồ." |
| QUIZ | 13.6–23.4s | 5 ô vàng + PauseCard. Không gian tìm kiếm nhỏ và **nhìn thấy được** — người xem thử được cả 5. | "Bốn trong năm nước đó hoà. Một nước thua ngay lập tức." / "Dừng hình đi. Bạn sẽ chọn nước nào trong năm nước này?" |
| SOLVE | 23.4–41.8s | Kf4 chạy, tag "Kf4??" đỏ. Thanh eval trượt 0.00 → −4.95 (**đây là payoff**). Rồi Ne6+ với hai mũi tên bắt đôi e6→f4 và e6→c5. | "Keymer đưa Vua lên f4..." / "Máy nhảy từ cân bằng xuống âm bốn phẩy chín chỉ sau một nước." / "Caruana đáp lại bằng Mã e6, vừa chiếu Vua vừa nhắm con tốt c5." / "Một đòn bắt đôi. Vua phải chạy, và Trắng mất quân." |
| WHY | 41.8–51.0s | 4 ô hoà sáng xanh lần lượt, f4 giữ đỏ. | "Vua f2, Vua d2, Xe b3 hay Mã c3 đều hoà cả." / "Chỉ mỗi Vua f4 là thua. Và ông ấy có bốn giây để chọn." |
| LOOP | 51.0–55s | Thanh eval **trượt về −0.05** rồi crossfade về HOOK — nên hai thanh khớp nhau lúc hoà hình. | "Bốn giây, năm nước, một sai lầm duy nhất." |

## Production notes

- **Ngân sách chiều dọc trên bàn cờ rất chật**: kicker 180–246, chip 248–372,
  thanh eval 400–446, bàn cờ 470. Đặt chip ở y=268 như các short khác là đè lên thanh eval.
- **Nhãn eval phải nằm ở nửa ĐANG được tô.** Trắng dẫn thì chữ bên trái (nền trắng, chữ
  đen); Đen dẫn thì chữ bên phải (nền tối, chữ vàng). Đặt ngược thì chữ vắt qua ranh giới
  và một nửa con số biến mất vào đúng cái nền cùng màu với nó.
- Bỏ tag `??` — 5 ô vàng đã là câu hỏi, còn tag neo ở e3 thì che mất con Mã e4.
- Khung hình đứng yên là chấp nhận được ở đây: thanh eval + caption từng chữ đủ chuyển động.
- **Đen có HAI con Mã (c6 và d4), không phải một con đi hai lần.** `Ne6+` là từ **d4**,
  `Nxe5+` là từ **c6**. Bản đầu t gõ tay toạ độ từ ký hiệu SAN và ra `e6→e5` — không phải
  nước Mã. `ChessBoard` chỉ trượt quân theo lệnh nên không ai kêu, và nó đã lên video.
  Từ giờ chép thẳng `from`/`to` từ `line` trong sidecar, và chạy `tools/check_beats.py`.
