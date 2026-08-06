import React from 'react';
import { AbsoluteFill, Easing, Sequence, useCurrentFrame } from 'remotion';
import {
  BigTitle,
  Captions,
  Kicker,
  PauseCard,
  ProgressBar,
  ShortsBackdrop,
  Stamp,
  StatChip,
  prog,
} from '../../lib/shorts';
import { Arrow, BoardMove, ChessBoard, Highlight, Sq, fenBoard, sqCenter } from '../../lib/chess';
import { FONT_MONO } from '../../fonts';
import { VO } from './vo.gen';

// =============================================================================
// COMPOSITION CONFIG
// =============================================================================
export const compositionConfig = {
  id: 'Short17Boden',
  durationInSeconds: 58,
  fps: 30,
  width: 1080,
  height: 1920,
};

// =============================================================================
// STYLE CONSTANTS
// =============================================================================
const GOLD = '#f5d76e';
const RED = '#e8879f';
const GREEN = '#4db8a8';
const EASE_INOUT = Easing.bezier(0.37, 0, 0.63, 1);

const B = { size: 940, x: 70, y: 470 } as const;
const PAD = Math.round((B.size / 8) * 0.16);
const SQ = B.size / 8;

// The viewer plays Black, so the board is flipped.
const FLIP = true;

// =============================================================================
// DATA — mirrors shorts/short-1-chess/short-17-boden/beats.json.
// Source: Lichess puzzle SUGCV (CC0) — bodenMate / deflection / mateIn2.
// The main scene mounts at global frame 408 (13.6s), so local = global*30 - 408.
// =============================================================================
const START_FEN = '2kr3r/p1p2ppp/1p1bp3/qB6/2PPb1P1/P3P2P/1P1NQ3/2KR1R2';
// The hook opens right after Qc3+: the queen already sacrificed, mate withheld.
const HOOK_FEN = '2kr3r/p1p2ppp/1p1bp3/1B6/2PPb1P1/P1q1P2P/1P1NQ3/2KR1R2';

// python-chess verified: White's ONLY legal reply to Qc3+ is bxc3 (forced). That
// recapture is what deflects the b2 pawn off a3 — the whole point of the sacrifice.
const MOVES: BoardMove[] = [
  { from: 'a5', to: 'c3', at: 558 }, // Qc3+!! — sacrificed with no defender
  { from: 'b2', to: 'c3', at: 702, dur: 12 }, // bxc3 — forced, and it abandons a3
  { from: 'd6', to: 'a3', at: 822 }, // Bxa3# — now safe, and it's mate
];

const HIGHLIGHTS: Highlight[] = [
  // the setup: b2 guards a3, and the d6 bishop is already aimed at it
  { sq: 'b2', color: GOLD, at: 138, until: 558 }, // "Con tốt b2 ... canh giữ đúng ô a3" (18.2s)
  { sq: 'a3', color: GOLD, at: 252, until: 558 }, // "Tượng đen ở d6 đang nhắm thẳng vào ô đó" (22.0s)
  // the sacrifice and the deflection
  { sq: 'c3', color: RED, at: 564, until: 700 },
  { sq: 'a3', color: GREEN, at: 828, until: 954 },
  // why it's mate: the two bishops, and White's own pieces blocking every escape
  { sq: 'a3', color: GREEN, at: 954, until: 1272 },
  { sq: 'e4', color: GREEN, at: 972, until: 1272 },
  { sq: 'd2', color: RED, at: 1068, until: 1272 },
  { sq: 'd1', color: RED, at: 1080, until: 1272 },
  { sq: 'f1', color: RED, at: 1092, until: 1272 },
];

const ARROWS: Arrow[] = [
  // the diagonal that makes Bxa3 lethal, drawn while a3 is still (visibly) guarded
  { from: 'd6', to: 'a3', color: GOLD, at: 252, until: 558, dashed: true },
  { from: 'a3', to: 'c1', color: GREEN, at: 960, until: 1272 },
  { from: 'e4', to: 'b1', color: GREEN, at: 978, until: 1272 },
];

// =============================================================================
// HELPER COMPONENTS
// =============================================================================
const MoveTag: React.FC<{ sq: Sq; text: string; color: string; at: number; until?: number }> = ({ sq, text, color, at, until }) => {
  const frame = useCurrentFrame();
  const p = prog(frame, at, at + 9);
  const out = until === undefined ? 1 : 1 - prog(frame, until - 8, until);
  const o = p * out;
  if (o <= 0.01) return null;
  const c = sqCenter(sq, B.size, FLIP);
  const left = Math.min(Math.max(B.x + PAD + c.x, B.x + 100), B.x + B.size - 100);
  return (
    <div
      style={{
        position: 'absolute',
        left,
        top: B.y + PAD + c.y - SQ * 0.95,
        transform: `translate(-50%, -50%) scale(${0.7 + 0.3 * p})`,
        opacity: o,
        fontFamily: FONT_MONO,
        fontWeight: 700,
        fontSize: 40,
        color: '#0f1216',
        background: color,
        borderRadius: 12,
        padding: '5px 16px',
        boxShadow: '0 8px 30px rgba(0,0,0,0.5)',
      }}
    >
      {text}
    </div>
  );
};

// Hook + loop share one composition so the last frame lands back on frame 0. The mate
// is withheld here — the hook is the sacrifice and the "why", not the answer.
const HookScene: React.FC<{ mode: 'settle' | 'grow'; subtitle: string }> = ({ mode, subtitle }) => {
  const frame = useCurrentFrame();
  const scale =
    mode === 'settle'
      ? 1.06 - 0.06 * EASE_INOUT(prog(frame, 0, 28)) + 0.04 * EASE_INOUT(prog(frame, 40, 408))
      : 1.0 + 0.06 * EASE_INOUT(prog(frame, 0, 90));
  return (
    <AbsoluteFill style={{ transform: `scale(${scale})` }}>
      <BigTitle
        lines={[
          { text: 'THÍ HẬU', color: '#ffffff' },
          { text: 'KHÔNG PHẢI ĐỂ CHIẾU', color: GOLD },
        ]}
        subtitle={subtitle}
        size={72}
        y={150}
        warm={mode === 'settle'}
      />
      <ChessBoard
        size={B.size}
        x={B.x}
        y={B.y}
        flip={FLIP}
        board={fenBoard(HOOK_FEN)}
        highlights={[{ sq: 'c3', color: RED, at: -8 }]}
      />
      <MoveTag sq="c3" text="??" color={RED} at={-8} />
    </AbsoluteFill>
  );
};

// The persistent board era: setup → quiz → solve → why, one move timeline. The WHY
// beat explains the FINAL position (already on this same board) rather than a
// hypothetical, so — unlike short-16 — no separate fresh-mount scene is needed here.
const MainScene: React.FC = () => {
  const frame = useCurrentFrame();
  // must match the window LoopScene fades in over (global 1680 → +12, this scene starts at 408)
  const fadeOut = 1 - prog(frame, 1272, 1284);
  return (
    <AbsoluteFill style={{ opacity: fadeOut }}>
      <Kicker text="Một nước trước" at={6} until={370} />
      <Kicker text="Đen đi — tìm nước" color={RED} at={372} until={556} />
      <Kicker text="Lời giải" color={GREEN} at={558} until={942} />
      <Kicker text="Vì sao chiếu hết" at={942} until={1260} />

      <ChessBoard
        size={B.size}
        x={B.x}
        y={B.y}
        flip={FLIP}
        board={fenBoard(START_FEN)}
        moves={MOVES}
        highlights={HIGHLIGHTS}
        arrows={ARROWS}
      />

      <MoveTag sq="c3" text="Qc3+!!" color={GOLD} at={564} until={700} />
      <MoveTag sq="c3" text="bxc3" color={RED} at={708} until={820} />
      <MoveTag sq="a3" text="Bxa3#" color={GREEN} at={828} until={954} />

      <Stamp text="CHIẾU HẾT" at={840} until={1260} x={540} y={945} />

      <StatChip label="Lichess · SUGCV" value="220.637 lượt chơi · 1791 elo" x={70} y={268} w={620} at={20} until={942} />
      <StatChip label="Vua Trắng" value="0 ô thoát — quân nhà chặn hết" color={RED} x={70} y={268} w={620} at={942} until={1260} />

      {/* local frames: global 28.8–31.8s */}
      <Sequence from={456} durationInFrames={90}>
        <PauseCard durSec={3.0} title="DỪNG HÌNH" subtitle="Đen đi — chiếu hết trong 2 nước" />
      </Sequence>
    </AbsoluteFill>
  );
};

const LoopScene: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ opacity: prog(frame, 0, 12) }}>
      <HookScene mode="grow" subtitle="thí Hậu để dọn đường" />
    </AbsoluteFill>
  );
};

// =============================================================================
// MAIN COMPONENT
// =============================================================================
const Short17Boden: React.FC = () => {
  return (
    <AbsoluteFill style={{ background: '#0f1216' }}>
      <ShortsBackdrop />
      <Sequence from={0} durationInFrames={408}>
        <HookScene mode="settle" subtitle="220.000 người đã thử thế cờ này" />
      </Sequence>
      <Sequence from={408} durationInFrames={1284}>
        <MainScene />
      </Sequence>
      <Sequence from={1680} durationInFrames={60}>
        <LoopScene />
      </Sequence>
      <Captions lines={VO} y={1500} accent={GOLD} maxWords={5} />
      <ProgressBar color={GOLD} />
    </AbsoluteFill>
  );
};

export default Short17Boden;
