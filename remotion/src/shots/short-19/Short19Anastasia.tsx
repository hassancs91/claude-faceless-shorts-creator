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
  id: 'Short19Anastasia',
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

const FLIP = false; // the solver plays White here

// =============================================================================
// DATA — mirrors shorts/short-1-chess/short-19-anastasia/beats.json.
// Source: Lichess puzzle FvFUn (CC0) — anastasiaMate / attraction / mateIn2.
// The main scene mounts at global frame 408 (13.6s), so local = global*30 - 408.
// =============================================================================
const START_FEN = '4r2k/2n1N1rp/3p1Qp1/qp1P4/4P3/p4PP1/p1P5/2K4R';
// Hook opens right after Rxh7+ — the rook already sacrificed, mate withheld.
const HOOK_FEN = '4r2k/2n1N1rR/3p1Qp1/qp1P4/4P3/p4PP1/p1P5/2K5';

// python-chess verified: Black's ONLY legal reply to Rxh7+ is Kxh7 (forced).
const MOVES: BoardMove[] = [
  { from: 'h1', to: 'h7', at: 456 }, // Rxh7+!! — sacrificed, forces the king
  { from: 'h8', to: 'h7', at: 588, dur: 12 }, // Kxh7 — the only legal reply
  { from: 'f6', to: 'h4', at: 726 }, // Qh4# — straight down the open h-file
];

const HIGHLIGHTS: Highlight[] = [
  // the knight already controls both dark squares beside the king
  { sq: 'g6', color: GOLD, at: 126, until: 456 },
  { sq: 'g8', color: GOLD, at: 138, until: 456 },
  { sq: 'h7', color: RED, at: 462, until: 588 },
  // WHY: the same two squares, held through the final explanation
  { sq: 'g6', color: GREEN, at: 870, until: 1150 },
  { sq: 'g8', color: GREEN, at: 882, until: 1150 },
  { sq: 'g7', color: RED, at: 996, until: 1150 },
];

const ARROWS: Arrow[] = [
  { from: 'e7', to: 'g6', color: GOLD, at: 126, until: 456, dashed: true },
  { from: 'e7', to: 'g8', color: GOLD, at: 138, until: 456, dashed: true },
  { from: 'e7', to: 'g6', color: GREEN, at: 870, until: 1150 },
  { from: 'e7', to: 'g8', color: GREEN, at: 882, until: 1150 },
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
          { text: 'ĂN XE', color: '#ffffff' },
          { text: 'CHIẾU HẾT NGAY', color: GOLD },
        ]}
        subtitle={subtitle}
        size={78}
        y={150}
        warm={mode === 'settle'}
      />
      <ChessBoard
        size={B.size}
        x={B.x}
        y={B.y}
        flip={FLIP}
        board={fenBoard(HOOK_FEN)}
        highlights={[{ sq: 'h7', color: RED, at: -8 }]}
      />
      <MoveTag sq="h7" text="??" color={RED} at={-8} />
    </AbsoluteFill>
  );
};

// The persistent board: setup → quiz → solve → why, one move timeline. WHY explains
// the FINAL position already on this board (like short-17), so no fresh-mount scene.
const MainScene: React.FC = () => {
  const frame = useCurrentFrame();
  // must match the window LoopScene fades in over (global 1560 → +12, this scene starts at 408)
  const fadeOut = 1 - prog(frame, 1152, 1164);
  return (
    <AbsoluteFill style={{ opacity: fadeOut }}>
      <Kicker text="Một nước trước" at={6} until={270} />
      <Kicker text="Trắng đi — tìm nước" color={RED} at={270} until={456} />
      <Kicker text="Lời giải" color={GREEN} at={456} until={870} />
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

      <MoveTag sq="h7" text="Rxh7+!!" color={GOLD} at={462} until={588} />
      <MoveTag sq="h4" text="Qh4#" color={GREEN} at={732} until={870} />

      <Stamp text="CHIẾU HẾT" at={740} until={870} x={540} y={945} />

      <StatChip label="Lichess · FvFUn" value="217.068 lượt chơi · 1662 elo" x={70} y={268} w={620} at={20} until={870} />
      <StatChip label="Mã e7" value="khống chế cả g6 và g8" color={GREEN} x={70} y={268} w={620} at={870} until={1150} />

      {/* local frames: global 25.5–28.5s */}
      <Sequence from={357} durationInFrames={90}>
        <PauseCard durSec={3.0} title="DỪNG HÌNH" subtitle="Trắng đi — chiếu hết trong 2 nước" />
      </Sequence>
    </AbsoluteFill>
  );
};

const LoopScene: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ opacity: prog(frame, 0, 12) }}>
      <HookScene mode="grow" subtitle="một con Mã khoá chặt cả bàn cờ" />
    </AbsoluteFill>
  );
};

// =============================================================================
// MAIN COMPONENT
// =============================================================================
const Short19Anastasia: React.FC = () => {
  return (
    <AbsoluteFill style={{ background: '#0f1216' }}>
      <ShortsBackdrop />
      <Sequence from={0} durationInFrames={408}>
        <HookScene mode="settle" subtitle="217.000 người đã thử thế cờ này" />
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

export default Short19Anastasia;
