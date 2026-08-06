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
  id: 'Short20Pin',
  durationInSeconds: 55,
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

const FLIP = true; // the solver plays Black here

// =============================================================================
// DATA — mirrors shorts/short-1-chess/short-20-pin/beats.json.
// Source: Lichess puzzle ajIW3 (CC0) — pin / mateIn2.
// The main scene mounts at global frame 408 (13.6s), so local = global*30 - 408.
// =============================================================================
const START_FEN = '3r4/p5pk/7p/1Q1n4/4q3/1R2B3/2P1KPPP/4R3';
// Hook opens right after Nf4+ — the check already given, mate withheld.
const HOOK_FEN = '3r4/p5pk/7p/1Q6/4qn2/1R2B3/2P1KPPP/4R3';

// python-chess verified: the e3 bishop CAN geometrically reach f4 (board.attacks), but
// board.is_pinned(WHITE, E3) is True — the e4 queen pins it to the king on e2. That is
// the entire reason Kf1 is White's only legal reply.
const MOVES: BoardMove[] = [
  { from: 'd5', to: 'f4', at: 456 }, // Nf4+!! — the bishop that "could" take is pinned
  { from: 'e2', to: 'f1', at: 588, dur: 12 }, // Kf1 — the only legal escape
  { from: 'e4', to: 'g2', at: 726, capture: true }, // Qxg2#
];

const HIGHLIGHTS: Highlight[] = [
  { sq: 'e3', color: RED, at: 132, until: 456 }, // pinned — cannot move
  { sq: 'f4', color: RED, at: 462, until: 588 },
  // WHY: the illegal capture attempt, then the pin line explained again
  { sq: 'e3', color: RED, at: 846, until: 1150 },
  { sq: 'f4', color: RED, at: 846, until: 984 },
];

const ARROWS: Arrow[] = [
  // the pin, drawn once during setup and again during WHY
  { from: 'e4', to: 'e2', color: GOLD, at: 132, until: 456, dashed: true },
  { from: 'e4', to: 'e2', color: GOLD, at: 984, until: 1150, dashed: true },
  // the capture that never happens — an annotation only, never a real BoardMove
  { from: 'e3', to: 'f4', color: RED, at: 846, until: 984, dashed: true },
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
        fontSize: 34,
        color: '#0f1216',
        background: color,
        borderRadius: 12,
        padding: '5px 14px',
        boxShadow: '0 8px 30px rgba(0,0,0,0.5)',
        whiteSpace: 'nowrap',
      }}
    >
      {text}
    </div>
  );
};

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
          { text: 'TƯỢNG ĂN ĐƯỢC', color: '#ffffff' },
          { text: 'NHƯNG KHÔNG ĐƯỢC PHÉP', color: GOLD },
        ]}
        subtitle={subtitle}
        size={62}
        y={150}
        warm={mode === 'settle'}
      />
      <ChessBoard
        size={B.size}
        x={B.x}
        y={B.y}
        flip={FLIP}
        board={fenBoard(HOOK_FEN)}
        highlights={[
          { sq: 'f4', color: RED, at: -8 },
          { sq: 'e3', color: RED, at: -8 },
        ]}
      />
      <MoveTag sq="f4" text="??" color={RED} at={-8} />
    </AbsoluteFill>
  );
};

// The persistent board: setup → quiz → solve → why, one move timeline. WHY explains the
// FINAL position (already on this board), and the "illegal capture" it discusses is
// shown ONLY as an arrow/tag annotation — never as a real BoardMove — so there is no
// square to get wrong (the exact bug class short-18's alt branch shipped with).
const MainScene: React.FC = () => {
  const frame = useCurrentFrame();
  // must match the window LoopScene fades in over (global 1560 → +12, this scene starts at 408)
  const fadeOut = 1 - prog(frame, 1152, 1164);
  return (
    <AbsoluteFill style={{ opacity: fadeOut }}>
      <Kicker text="Một nước trước" at={6} until={270} />
      <Kicker text="Đen đi — tìm nước" color={RED} at={270} until={456} />
      <Kicker text="Lời giải" color={GREEN} at={456} until={846} />
      <Kicker text="Vì sao chiếu hết" at={846} until={1150} />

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

      <MoveTag sq="f4" text="Nf4+!!" color={GOLD} at={462} until={588} />
      <MoveTag sq="g2" text="Qxg2#" color={GREEN} at={732} until={846} />
      <MoveTag sq="f4" text="phạm luật" color={RED} at={852} until={984} />

      <Stamp text="CHIẾU HẾT" at={740} until={846} x={540} y={945} />

      <StatChip label="Lichess · ajIW3" value="236.472 lượt chơi · 1810 elo" x={70} y={268} w={620} at={20} until={846} />
      <StatChip label="Tượng e3" value="bị ghim — không thể ăn Mã" color={RED} x={70} y={268} w={620} at={846} until={1150} />

      {/* local frames: global 25.5–28.5s */}
      <Sequence from={357} durationInFrames={90}>
        <PauseCard durSec={3.0} title="DỪNG HÌNH" subtitle="Đen đi — chiếu hết trong 2 nước" />
      </Sequence>
    </AbsoluteFill>
  );
};

const LoopScene: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ opacity: prog(frame, 0, 12) }}>
      <HookScene mode="grow" subtitle="nhìn thấy mồi, không được phép cắn" />
    </AbsoluteFill>
  );
};

// =============================================================================
// MAIN COMPONENT
// =============================================================================
const Short20Pin: React.FC = () => {
  return (
    <AbsoluteFill style={{ background: '#0f1216' }}>
      <ShortsBackdrop />
      <Sequence from={0} durationInFrames={408}>
        <HookScene mode="settle" subtitle="236.000 người đã thử thế cờ này" />
      </Sequence>
      <Sequence from={408} durationInFrames={1164}>
        <MainScene />
      </Sequence>
      <Sequence from={1560} durationInFrames={90}>
        <LoopScene />
      </Sequence>
      <Captions lines={VO} y={1500} accent={GOLD} maxWords={5} />
      <ProgressBar color={GOLD} />
    </AbsoluteFill>
  );
};

export default Short20Pin;
