# short-13 · Chess — "Đừng ăn con Hậu đó" (VI)

Format: 1080×1920 @ 30fps, 55s (1650 frames). 100% TSX.
Voice: **VieNeu-TTS, giọng "Phạm Tuyên"** (local, không tốn API) — `--engine vieneu`.
Ngôn ngữ: tiếng Việt. VO timing dưới đây là ƯỚC LƯỢNG; `gen_voice.py` ghi đè bằng số thật.

## Nguồn (không bịa thế cờ)

Lichess puzzle `xet7i` — CC0, [training/xet7i](https://lichess.org/training/xet7i),
ván gốc [ZfAtVvTw#57](https://lichess.org/ZfAtVvTw#57). Rating 1422 · popularity 90 ·
**212.118 lượt chơi**. Themes: `mate mateIn2 middlegame sacrifice short smotheredMate`.

Máy chọn bằng `tools/pick_puzzle.py`; dữ liệu đã giải sẵn ở `puzzle.json` (mọi nước
được python-chess kiểm tra hợp lệ).

## Thế cờ

```
FEN  1r4k1/4b1pp/p2p1p2/2rP2P1/3Q3P/n1B2P1B/PPq5/K2R2R1  w  (trắng đi)
```

Trắng đi `gxf6` (ăn tốt) → **Đen đi và chiếu hết trong 2 nước**:

1. … **Qb1+!!** thí Hậu. `Kxb1` **phạm luật** vì Mã a3 khống chế ô b1 —
   `Rxb1` là nước đi hợp lệ **duy nhất** của Trắng (python-chess xác nhận).
2. **Rxb1** (ép buộc) **Nc2#** — chiếu hết nghẹt thở.

Vua a1 nghẹt thở giữa chính quân mình: tốt a2, tốt b2, xe b1 vừa ăn Hậu. Mã c2 chiếu,
không quân Trắng nào với tới c2.

Người xem đóng vai **Đen** ⇒ bàn cờ lật (`flip: true`).

## Beat sheet

| Beat | Time | Trên màn hình | VO |
|------|------|---------------|-----|
| HOOK | 0–11.9s | Mở **giữa đòn**: Qb1 đã nằm sát Ka1, tag `??`, tiêu đề "HẬU ĐỨNG CẠNH VUA / ĐỪNG ĂN NÓ". **Không** có con dấu — nước chiếu hết còn giấu. Zoom chậm liên tục. | "Đen vừa đẩy con Hậu xuống ngay cạnh Vua Trắng, không ai bảo vệ." / "Nhưng Trắng không được phép ăn con Hậu đó." / "Trắng chỉ còn đúng một nước đi hợp lệ. Và nước đó thua." |
| SETUP | 11.9–27.6s | Cắt ngược thời gian (reverse whoosh) về thế ban đầu. Chip nguồn "212K lượt chơi". gxf6 chạy. Rồi a1 nháy đỏ, a2/b2 nháy vàng — cái lồng. | "Quay lại hai nước, để xem Trắng đã sai ở đâu." / "Trắng vừa ăn tốt f6, tưởng như đang tấn công." / "Nhưng Vua Trắng đang kẹt ở góc a1." / "Tốt a2, tốt b2 — quân nhà bịt hết đường thoát." |
| QUIZ | 27.6–32.2s | PauseCard + vòng đếm ngược 4.6s. Bàn cờ giữ nguyên phía sau. | "Đen đi. Chiếu hết trong hai nước. Bạn thấy chưa?" |
| SOLVE | 32.2–49.3s | Qb1+ trượt vào (tag "Qb1+!!"), mũi tên đứt a3→b1 xanh cho biết Mã giữ ô b1. Rxb1 ăn Hậu. Nc2# → con dấu CHIẾU HẾT. | "Hậu xuống b1. Một nước chiếu, và không ai bảo vệ con Hậu." / "Vua không ăn được, vì ô b1 do Mã a3 khống chế." / "Xe buộc phải ăn Hậu. Và đó chính là cái bẫy." / "Mã nhảy xuống c2. Chiếu hết — hết đường thoát." |
| WHY | 49.3–52.0s | a1/a2/b2/b1 tô đỏ (quân nhà bịt đường), c2 xanh. Chip "VUA A1 — 0 ô thoát". | "Vua Trắng nghẹt thở giữa quân của chính mình." |
| LOOP | 52.0–55s | Crossfade về composition HOOK — frame cuối ≈ frame 0. | "Đó là đòn chiếu hết nghẹt thở." |

## Layout (safe area dọc)

- Tiêu đề hook: y=150 (phải cao hơn mặc định — tag `??` nổi phía trên ô b1 ở hàng 1).
- Bàn cờ: 940px, x=70, y=470–1410. Captions: giữa y≈1520, `maxWords={5}`.
- Chừa ~160px bên phải cho thanh like/share.

## Production notes

- **Câu VO phải ≥10 âm tiết.** VieNeu kéo dài âm khi input ngắn: dưới ngưỡng đó tốc độ
  tụt xuống ~3.3 âm tiết/giây và nghe rõ tiếng giật. Hạ `temperature` làm TỆ hơn
  (đã đo: 3.57 → 3.41 → 3.26 khi t 0.8 → 0.5 → 0.3). `gen_voice.py` in cột `syl/s`
  và gắn cờ `SLOW?` cho câu dưới 3.6.
- Từ vựng cờ vua VN: **"chiếu hết"** (không phải "chiếu bí" — từ cờ tướng),
  **"chiếu hết nghẹt thở"** = smothered mate, "chiếu hết **trong** N nước",
  "thí Hậu", "khống chế ô", "Mã nhảy", "Hậu xuống".
- VieNeu tự đọc đúng toạ độ: `f6` → "ép sáu", `a1` → "a một". Không cần trường `tts`.
- VieNeu không trả alignment ⇒ word timing ƯỚC LƯỢNG theo âm tiết (`estimate_words`).
- Quân cờ: bộ cburnett ở `media/library/chess/` (xem catalog.json cho license).
- Bàn cờ SETUP→WHY là MỘT component, một timeline nước đi.
- SFX: 19 cue, 100% lấy từ library, không sinh mới. 3 điểm nhấn — `whoosh-reverse`
  lúc cắt ngược thời gian, `thock`+`pop` lúc thí Hậu, `thock`+**`trap-snap`** lúc
  chiếu hết (bẫy sập — đúng nghĩa đen của đòn nghẹt thở).
