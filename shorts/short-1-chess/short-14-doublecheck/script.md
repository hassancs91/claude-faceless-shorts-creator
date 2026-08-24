# short-14 · Chess — "Hai con tốt, không con nào được ăn" (VI)

Format: 1080×1920 @ 30fps, 55s (1650 frames). 100% TSX.
Voice: **VieNeu-TTS, giọng "Phạm Tuyên"** — `--engine vieneu`. Tiếng Việt.

## Nguồn (không bịa thế cờ)

Lichess puzzle `lXcKM` — CC0, [training/lXcKM](https://lichess.org/training/lXcKM),
ván gốc [C3a3LQ5g#65](https://lichess.org/C3a3LQ5g#65). Rating 1988 · popularity 93 ·
**169.020 lượt chơi**. Themes: `discoveredCheck doubleCheck endgame mate mateIn2 short`.

## Thế cờ

```
FEN  6k1/1q1r1pp1/7p/8/Q3n3/P5P1/1P3P1P/2RR3K  w  (trắng đi)
```

Trắng tham, đi `Qxd7` ăn không con Xe → **Đen đi và chiếu hết trong 2 nước**:

1. … **Nxg3+!!** Mã ăn tốt g3. Mã chiếu Vua h1, ĐỒNG THỜI mở đường chéo dài
   b7–h1 cho Hậu đen ⇒ **chiếu đôi**.
2. **Kg1** (nước hợp lệ duy nhất) **Qh1#** — Hậu xuống h1, được Mã g3 bảo vệ.

### Ba fact máy đã kiểm chứng (python-chess), không phải nói phóng

- Sau `Nxg3+`, quân chiếu Vua là **cả g3 lẫn b7** → chiếu đôi thật.
- `hxg3` và `fxg3` **đều pseudo-legal** (luật cờ bình thường cho ăn) nhưng
  **đều phạm luật** ở đây — chiếu đôi không đỡ được, không ăn được.
- `Kg1` là nước đi hợp lệ **duy nhất** của Trắng trên cả bàn cờ.

Fact số 2 chính là hook: một con Mã đứng giữa hai con tốt, không con nào được ăn.

Người xem đóng vai **Đen** ⇒ bàn cờ lật (`flip: true`). Góc chiếu hết ở h1/g1 —
với bàn lật thì nằm ở **góc trên bên trái**.

## Beat sheet

| Beat | Time | Trên màn hình | VO |
|------|------|---------------|-----|
| HOOK | 0–12.3s | Mở ngay lúc chiếu đôi: Nxg3 đã đi, tag `??` trên g3, hai tốt f2/h2 tô đỏ. Tiêu đề "HAI CON TỐT / KHÔNG AI ĐƯỢC ĂN". Không con dấu. | "Đen vừa đẩy con Mã vào ngay giữa hai con tốt Trắng." / "Cả hai đều ăn được nó. Nhưng cả hai đều phạm luật." / "Trắng chỉ còn đúng một nước đi hợp lệ trên cả bàn cờ." |
| SETUP | 12.3–25.4s | Cắt ngược thời gian. Qxd7 ăn Xe. Rồi b7 sáng, **vẽ đường chéo b7→h1 lúc nó CÒN đang bị chặn**, e4 tô đỏ — Mã đen tự chặn Hậu nhà. | "Quay lại một nước. Trắng vừa dùng Hậu ăn không con Xe d7." / "Nhưng nhìn con Hậu đen ở b7, và đường chéo dài của nó." / "Con Mã e4 của Đen đang tự chặn đường chéo đó." |
| QUIZ | 25.4–30.0s | PauseCard + vòng đếm ngược 4.6s. | "Đen đi. Chiếu hết trong hai nước. Bạn thấy chưa?" |
| SOLVE | 30.0–51.0s | Nxg3+ vào. **Hai mũi tên xanh bắn cùng lúc** (g3→h1 và b7→h1) = chiếu đôi. Chip giải thích luật. Kg1 buộc phải chạy. Qh1# → con dấu CHIẾU HẾT (đặt y=1150, vùng trống dưới bàn). | "Mã ăn tốt g3. Vừa chiếu Vua, vừa mở đường chéo cho Hậu." / "Hai quân chiếu cùng lúc — đây là chiếu đôi." / "Chiếu đôi thì Vua bắt buộc phải chạy. Không đỡ, không ăn được." / "Vua sang g1. Hậu xuống h1. Chiếu hết." |
| WHY | 51.0–52.5s | g3 xanh + mũi tên đứt g3→h1: chính con Mã vừa chiếu vừa giữ ô cho Hậu. | "Mã g3 vừa chiếu, vừa bảo vệ con Hậu ở h1." |
| LOOP | 52.5–55s | Crossfade 12 frame về composition HOOK. | "Một nước đi, hai đường chiếu. Đó là chiếu đôi." |

## Production notes

- **Crossfade LOOP phải khớp chính xác cửa sổ fade của MainScene** (cả hai 12 frame
  quanh f1560). Fade dài hơn thì kicker + chip của MainScene còn đọc được xuyên qua
  tiêu đề của LoopScene — hai lớp chữ đè nhau.
- **MoveTag phải clamp theo mép bàn cờ.** h1 là ô góc; không clamp thì tag tràn ra
  ngoài khung.
- **Con dấu đặt y=1150** (không phải 945 như short-13): thế cờ tàn cuộc trống nửa
  dưới, còn góc chiếu hết ở trên — đặt giữa bàn sẽ che quân.
- Câu VO ≥10 âm tiết (VieNeu drag dưới ngưỡng đó — xem short-13).
- Từ vựng: **"chiếu đôi"** = double check, "đường chéo dài", "ăn không" (= ăn miễn phí),
  "chiếu hết", "phạm luật", "Mã nhảy / Hậu xuống / Vua sang".
- SFX: 21 cue, 100% library. Điểm nhấn — chiếu đôi dùng **hai** `whoosh-soft` lệch
  0.3s rồi `impact-soft`, để tai nghe ra HAI đường chiếu chứ không phải một.
