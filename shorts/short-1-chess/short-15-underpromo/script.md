# short-15 · Chess — "Họ phong Hậu, bạn phong Mã" (VI)

Format: 1080×1920 @ 30fps, 55s (1650 frames). 100% TSX. Voice: VieNeu "Phạm Tuyên".
**Video đầu tiên dựng từ hàng đợi** (`shorts/short-1-chess/queue.json`, tier A, pick #1).

## Nguồn

Lichess puzzle `ZrgCo` — CC0, [training/ZrgCo](https://lichess.org/training/ZrgCo),
ván gốc [wOOnQcXR#104](https://lichess.org/wOOnQcXR/black#104). Rating 1353 · popularity 93 ·
**231.543 lượt chơi** (cao nhất trong queue). Themes: `advancedPawn endgame master mate
mateIn2 promotion short underPromotion`. Theme chính: **underPromotion**.

## Thế cờ

```
FEN  8/p3P2R/1p1k4/2p2K1p/2P4r/1P6/P6p/8  b  (đen đi)
```

Đen đẩy `h1=Q` — phong Hậu. Trắng chỉ có tốt e7 và xe h7.

1. **e8=N+!!** phong **Mã**, không phải Hậu.
2. **Kc6** (nước duy nhất) **Rc7#**.

### Ba fact python-chess đã kiểm chứng — cả ba đều là hook

- `e8=Q`, `e8=R`, `e8=B` **không nước nào chiếu**. Chỉ `e8=N` chiếu, vì Mã ở e8 khống chế d6.
- Sau `e8=N+`, Đen có **đúng một nước hợp lệ**: `Kc6`.
- Đen bị chiếu hết **trong khi vẫn đang có Hậu** ở h1 — nó không kịp đi nước nào.

Người xem đóng vai **Trắng** ⇒ bàn cờ KHÔNG lật.

## Beat sheet

| Beat | Time | Trên màn hình | VO |
|------|------|---------------|-----|
| HOOK | 0–13.4s | Mở sau khi Đen đã phong Hậu: h1 đỏ, tốt e7 xanh, tag `??` nổi đúng trên ô **e8** — chính là ô sắp phong. Giấu lời giải. | "Đen vừa phong Hậu, còn Trắng chỉ có đúng một con tốt ở e7." / "Phong Hậu, phong Xe, phong Tượng, cả ba đều không chiếu được." / "Chỉ một nước duy nhất thắng. Và nó phong ra quân yếu nhất." |
| SETUP | 13.4–24.8s | Cắt ngược một nước (reverse whoosh) về h2. h1=Q chạy. Rồi d6 nháy đỏ — vua đen đứng đúng ô thua. | "Quay lại một nước. Tốt đen ở h2 sắp phong cấp." / "Nó lên h1, thành Hậu. Đen tưởng đã thắng." / "Nhưng vua đen ở d6 đang đứng sai chỗ." |
| QUIZ | 24.8–29.4s | PauseCard + vòng đếm ngược 4.6s. | "Trắng đi. Chiếu hết trong hai nước. Bạn thấy chưa?" |
| SOLVE | 29.4–46.0s | e8=N+ vào, **quân đổi thành Mã**. Mũi tên e8→d6. Chip "Phong Hậu, Xe hay Tượng — không nước nào chiếu được". Kc6 ép buộc. Rc7# → con dấu. | "Con tốt lên e8, nhưng không phong Hậu mà phong ra con Mã." / "Mã e8 chiếu vua d6. Phong Hậu thì không chiếu được ô nào cả." / "Vua đen chỉ có đúng một nước: sang c6." / "Và Xe lên c7. Chiếu hết, ván cờ kết thúc." |
| WHY | 46.0–52.0s | h1 chuyển đỏ — con Hậu đen chưa từng đi. Chip "Hậu đen ở h1 — không kịp đi nước nào". | "Con Hậu đen vẫn đứng ở h1. Không kịp làm gì." |
| LOOP | 52.0–55s | Crossfade 12 frame về HOOK. | "Quân yếu nhất, nhưng đúng lúc thì mạnh nhất." |

## Production notes

- **`BoardMove.promote` là bắt buộc với nước phong cấp.** `lib/chess.tsx` chỉ trượt quân;
  không có trường này thì quân phong cấp vẫn render là **Tốt** đứng ở hàng cuối — video
  này mất sạch ý nghĩa. Lỗi phát hiện ở QA frame, đã vá trong kit.
- Tag `??` neo ở e7 nên nổi đúng lên ô **e8** — vô tình lại thành đắt: nó hỏi thẳng
  "phong ra quân gì?".
- Câu VO ≥10 âm tiết. Câu 7 phải viết lại hai lần: kết câu bằng cụm 2 âm tiết
  ("…mà phong Mã.") khiến VieNeu drag xuống 3.36 syl/s; cho chảy liền một mạch
  ("…mà phong ra con Mã.") lên 4.07.
- Con dấu đặt y=1150 — thế tàn cuộc, nửa dưới bàn trống, còn chiếu hết ở góc trên trái.
- SFX: `ui-toggle-on` dưới cả hai nước phong cấp — nhẹ ở h1=Q, mạnh ở e8=N. Tiếng công
  tắc bật chính là tiếng con Tốt **biến thành** quân khác, và cả video nói về lựa chọn đó.
