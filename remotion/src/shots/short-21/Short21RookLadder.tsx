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
  id: 'Short21RookLadder',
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
// DATA — mirrors shorts/short-1-chess/short-21-rookladder/beats.json.
// Source: Lichess puzzle 8YdqI (CC0) — attraction / sacrifice / rookEndgame / mateIn2.
// The main scene mounts at global frame 408 (13.6s), so local = global*30 - 408.
// =============================================================================
const START_FEN = '5r2/8/8/3RP3/1R2P2r/4k3/6P1/6K1';
// Hook opens right after Rf1+ — the check already given, mate withheld.
const HOOK_FEN = '8/8/8/3RP3/1R2P2r/4k3/6P1/5rK1';

// python-chess verified: Rf1+ is from f8 (Black has TWO rooks — f8 and h4, not the
// same piece moving twice). White's ONLY legal reply is Kxf1, forced into the corner.
const MOVES: BoardMove[] = [
  { from: 'f8', to: 'f1', at: 462 }, // Rf1+!! — the sacrifice that drags the king in
  { from: 'g1', to: 'f1', at: 606, dur: 12, capture: true }, // Kxf1 — only legal reply
  { from: 'h4', to: 'h1', at: 744 }, // Rh1# — the OTHER rook seals the corner
];

const HIGHLIGHTS: Highlight[] = [
  { sq: 'f8', color: GOLD, at: 132, until: 462 },
  { sq: 'h4', color: GOLD, at: 144, until: 462 },
  { sq: 'f1', color: RED, at: 468, until: 606 },
  // WHY: the king's own pawn sealed the corner
  { sq: 'g2', color: RED, at: 870, until: 1150 },
  { sq: 'f1', color: RED, at: 996, until: 1150 },
  { sq: 'g1', color: RED, at: 1008, until: 1150 },
  { sq: 'h1', color: GREEN, at: 1020, until: 1150 },
];

const ARROWS: Arrow[] = [
  { from: 'f8', to: 'f1', color: GOLD, at: 132, until: 462, dashed: true },
  { from: 'h4', to: 'h1', color: GOLD, at: 144, until: 462, dashed: true },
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
          { text: 'THÍ XE', color: '#ffffff' },
          { text: 'KÉO VUA VÀO GÓC', color: GOLD },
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
        highlights={[{ sq: 'f1', color: RED, at: -8 }]}
      />
      <MoveTag sq="f1" text="??" color={RED} at={-8} />
    </AbsoluteFill>
  );
};

// The persistent board: setup → quiz → solve → why, one move timeline. WHY explains the
// FINAL position already on this board — no fresh-mount scene needed.
const MainScene: React.FC = () => {
  const frame = useCurrentFrame();
  // must match the window LoopScene fades in over (global 1560 → +12, this scene starts at 408)
  const fadeOut = 1 - prog(frame, 1152, 1164);
  return (
    <AbsoluteFill style={{ opacity: fadeOut }}>
      <Kicker text="Một nước trước" at={6} until={276} />
      <Kicker text="Đen đi — tìm nước" color={RED} at={276} until={462} />
      <Kicker text="Lời giải" color={GREEN} at={462} until={870} />
      <Kicker text="Vì sao chiếu hết" at={870} until={1150} />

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

      <MoveTag sq="f1" text="Rf1+!!" color={GOLD} at={468} until={606} />
      <MoveTag sq="h1" text="Rh1#" color={GREEN} at={750} until={870} />

      <Stamp text="CHIẾU HẾT" at={758} until={870} x={540} y={945} />

      <StatChip label="Lichess · 8YdqI" value="229.478 lượt chơi · 1903 elo" x={70} y={268} w={620} at={20} until={870} />
      <StatChip label="Vua g1" value="bị chính Tốt g2 nhốt lại" color={RED} x={70} y={268} w={620} at={870} until={1150} />

      {/* local frames: global 26.0–29.0s */}
      <Sequence from={372} durationInFrames={90}>
        <PauseCard durSec={3.0} title="DỪNG HÌNH" subtitle="Đen đi — chiếu hết trong 2 nước" />
      </Sequence>
    </AbsoluteFill>
  );
};

const LoopScene: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ opacity: prog(frame, 0, 12) }}>
      <HookScene mode="grow" subtitle="nhốt Vua bằng con Xe còn lại" />
    </AbsoluteFill>
  );
};

// =============================================================================
// MAIN COMPONENT
// =============================================================================
const Short21RookLadder: React.FC = () => {
  return (
    <AbsoluteFill style={{ background: '#0f1216' }}>
      <ShortsBackdrop />
      <Sequence from={0} durationInFrames={408}>
        <HookScene mode="settle" subtitle="229.000 người đã thử thế cờ này" />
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

export default Short21RookLadder;
