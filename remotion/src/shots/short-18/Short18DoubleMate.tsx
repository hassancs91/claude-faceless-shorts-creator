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
  id: 'Short18DoubleMate',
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
const EASE_OUT = Easing.bezier(0.33, 1, 0.68, 1);

const B = { size: 940, x: 70, y: 470 } as const;
const PAD = Math.round((B.size / 8) * 0.16);
const SQ = B.size / 8;

const FLIP = false; // the solver plays White here

// =============================================================================
// DATA — mirrors shorts/short-1-chess/short-18-doublemate/beats.json.
// Source: Lichess puzzle X2V7x (CC0) — sacrifice / kingsideAttack / mateIn2.
// UNLIKE short-13/14/15/17: Black has TWO legal replies to the check, not one.
// Both were checked with a local Stockfish (2.0s/move) and both allow mate in 1 —
// that is the honest, verified hook, not a false "only legal move" claim.
// The main scene mounts at global frame 408 (13.6s), so local = global*30 - 408.
// =============================================================================
const START_FEN = '5r1k/p1r4p/b3pp1Q/2q5/3p2R1/1PP2P2/P4P1P/2K3R1';
// Hook opens right after Qxf6+ — the queen already sacrificed, mate withheld.
const HOOK_FEN = '5r1k/p1r4p/b3pQ2/2q5/3p2R1/1PP2P2/P4P1P/2K3R1';

const MOVES: BoardMove[] = [
  { from: 'h6', to: 'f6', at: 522 }, // Qxf6+!! — no defender
  { from: 'f8', to: 'f6', at: 666, dur: 12 }, // Rxf6 — the line actually played
  { from: 'g4', to: 'g8', at: 786 }, // Rg8#
];

const HIGHLIGHTS: Highlight[] = [
  { sq: 'g4', color: GOLD, at: 132, until: 522 },
  { sq: 'f6', color: RED, at: 528, until: 660 },
];

const ARROWS: Arrow[] = [
  { from: 'g4', to: 'g8', color: GOLD, at: 150, until: 522, dashed: true },
];

// =============================================================================
// HELPER COMPONENTS
// =============================================================================
const MoveTag: React.FC<{ sq: Sq; text: string; color: string; at: number; until?: number; flip?: boolean; boardX?: number; boardY?: number; boardSize?: number }> = ({
  sq,
  text,
  color,
  at,
  until,
  flip = FLIP,
  boardX = B.x,
  boardY = B.y,
  boardSize = B.size,
}) => {
  const frame = useCurrentFrame();
  const p = prog(frame, at, at + 9);
  const out = until === undefined ? 1 : 1 - prog(frame, until - 8, until);
  const o = p * out;
  if (o <= 0.01) return null;
  const pad = Math.round((boardSize / 8) * 0.16);
  const sq8 = boardSize / 8;
  const c = sqCenter(sq, boardSize, flip);
  const left = Math.min(Math.max(boardX + pad + c.x, boardX + 60), boardX + boardSize - 60);
  return (
    <div
      style={{
        position: 'absolute',
        left,
        top: boardY + pad + c.y - sq8 * 0.95,
        transform: `translate(-50%, -50%) scale(${0.7 + 0.3 * p})`,
        opacity: o,
        fontFamily: FONT_MONO,
        fontWeight: 700,
        fontSize: boardSize < 500 ? 26 : 40,
        color: '#0f1216',
        background: color,
        borderRadius: 10,
        padding: boardSize < 500 ? '3px 10px' : '5px 16px',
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
          { text: 'RÚT HAY BẮT', color: '#ffffff' },
          { text: 'TRẮNG VẪN THẮNG', color: GOLD },
        ]}
        subtitle={subtitle}
        size={74}
        y={150}
        warm={mode === 'settle'}
      />
      <ChessBoard
        size={B.size}
        x={B.x}
        y={B.y}
        flip={FLIP}
        board={fenBoard(HOOK_FEN)}
        highlights={[{ sq: 'f6', color: RED, at: -8 }]}
      />
      <MoveTag sq="f6" text="??" color={RED} at={-8} />
    </AbsoluteFill>
  );
};

// The persistent board: setup → quiz → solve (the ACTUAL game line). This scene ends
// with a HARD CUT into WhyBranch — zero frame overlap, matching short-16's lesson: a
// second board must never render on top of a still-mounted first one.
const MainScene: React.FC = () => {
  return (
    <AbsoluteFill>
      <Kicker text="Một nước trước" at={6} until={356} />
      <Kicker text="Trắng đi — tìm nước" color={RED} at={356} until={522} />
      <Kicker text="Lời giải" color={GREEN} at={522} until={870} />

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

      <MoveTag sq="f6" text="Qxf6+!!" color={GOLD} at={528} until={660} />
      <MoveTag sq="f6" text="Rxf6" color={RED} at={672} until={780} />
      <MoveTag sq="g8" text="Rg8#" color={GREEN} at={792} until={870} />

      <Stamp text="CHIẾU HẾT" at={800} until={870} x={540} y={945} />

      <StatChip label="Lichess · X2V7x" value="221.496 lượt chơi · 2025 elo" x={70} y={268} w={620} at={20} until={786} />

      {/* local frames: global 21.2–25.4s */}
      <Sequence from={356} durationInFrames={126}>
        <PauseCard durSec={4.2} title="DỪNG HÌNH" subtitle="Trắng đi — chiếu hết trong 2 nước" />
      </Sequence>
    </AbsoluteFill>
  );
};

// WHY: a FRESH full-size board on its own scene — not an inset overlaid on the still-
// mounted main board, which is exactly the overlap bug this shape avoids. Shows the
// branch Black did NOT choose (Rg7) and its own verified mate (Qxg7#); both moves come
// from a local Stockfish check (moment.json-style alternatives), never asserted blind.
const ALT_FEN = '5r1k/p1r4p/b3pQ2/2q5/3p2R1/1PP2P2/P4P1P/2K3R1';
// Verified with python-chess: Rg7 is Black's other legal reply, and Qxg7# is from f6
// (where the queen already sits after Qxf6+) — NOT h6, its square before that move.
// Retyping this from memory instead of checking is exactly the short-16 bug class.
const ALT_MOVES: BoardMove[] = [
  { from: 'c7', to: 'g7', at: 24, dur: 12 }, // the OTHER rook — c7, not f8
  { from: 'f6', to: 'g7', at: 168, capture: true },
];

const WhyBranch: React.FC = () => {
  const frame = useCurrentFrame();
  // must match the window LoopScene fades in over (global 1560 → +12, this scene starts at 1278)
  const fadeOut = 1 - prog(frame, 282, 294);
  return (
    <AbsoluteFill style={{ opacity: fadeOut }}>
      <Kicker text="Còn cách kia thì sao?" at={6} until={282} />
      <StatChip
        label="Nếu Đen chọn Rg7"
        value="thay vì Rxf6 — máy đã kiểm cả hai"
        x={70}
        y={268}
        w={620}
        at={20}
        until={282}
      />

      <ChessBoard size={B.size} x={B.x} y={B.y} flip={FLIP} board={fenBoard(ALT_FEN)} moves={ALT_MOVES} />

      <MoveTag sq="g7" text="Rg7" color={RED} at={30} until={162} />
      <MoveTag sq="g7" text="Qxg7#" color={GREEN} at={174} until={282} />

      <Stamp text="CHIẾU HẾT" at={186} until={282} x={540} y={945} />
    </AbsoluteFill>
  );
};

const LoopScene: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ opacity: prog(frame, 0, 12) }}>
      <HookScene mode="grow" subtitle="cả hai nước đều thua" />
    </AbsoluteFill>
  );
};

// =============================================================================
// MAIN COMPONENT
// =============================================================================
const Short18DoubleMate: React.FC = () => {
  return (
    <AbsoluteFill style={{ background: '#0f1216' }}>
      <ShortsBackdrop />
      <Sequence from={0} durationInFrames={408}>
        <HookScene mode="settle" subtitle="221.000 người đã thử thế cờ này" />
      </Sequence>
      <Sequence from={408} durationInFrames={870}>
        <MainScene />
      </Sequence>
      <Sequence from={1278} durationInFrames={294}>
        <WhyBranch />
      </Sequence>
      <Sequence from={1560} durationInFrames={90}>
        <LoopScene />
      </Sequence>
      <Captions lines={VO} y={1500} accent={GOLD} maxWords={5} />
      <ProgressBar color={GOLD} />
    </AbsoluteFill>
  );
};

export default Short18DoubleMate;
