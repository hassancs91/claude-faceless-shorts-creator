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
  id: 'Short22Discovered',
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
// DATA — mirrors shorts/short-1-chess/short-22-discovered/beats.json.
// Source: Lichess puzzle J2bRF (CC0) — discoveredAttack / discoveredCheck / mateIn2.
// The main scene mounts at global frame 408 (13.6s), so local = global*30 - 408.
// =============================================================================
const START_FEN = '5r1k/1p1n2p1/p3p2N/3pP2Q/8/6P1/PP3qPP/2r2R1K';
// Hook opens right after Nf5+ — the check already given, mate withheld.
const HOOK_FEN = '5r1k/1p1n2p1/p3p3/3pPN1Q/8/6P1/PP3qPP/2r2R1K';

// python-chess verified: Nf5+ is a genuine DISCOVERED check — the knight itself does not
// attack h8, but leaving h6 opens the queen's h5-h8 file. board.checkers() confirms the
// checker is the queen on h5, not the knight. Kg8 is Black's ONLY legal reply.
const MOVES: BoardMove[] = [
  { from: 'h6', to: 'f5', at: 468 }, // Nf5+!! — steps ASIDE, does not deliver the check itself
  { from: 'h8', to: 'g8', at: 594, dur: 12 }, // Kg8 — the only legal reply
  { from: 'f5', to: 'e7', at: 720 }, // Ne7# — a second jump, not a capture
];

const HIGHLIGHTS: Highlight[] = [
  { sq: 'h6', color: GOLD, at: 138, until: 468 },
  { sq: 'h5', color: GOLD, at: 150, until: 468 },
  // WHY: the file is the real source, the knight's own square is not on it. The king
  // has since moved to g8 (Kg8 already played), so the arrow points at h6 — the square
  // that USED to block the file — rather than h8, which would look like it is pointing
  // at an empty square the king isn't even standing on any more.
  { sq: 'h5', color: GREEN, at: 852, until: 1150 },
  { sq: 'h6', color: GREEN, at: 864, until: 1150 },
  { sq: 'f5', color: RED, at: 978, until: 1150 },
];

const ARROWS: Arrow[] = [
  // the blocked line, shown during setup while the knight still sits on h6
  { from: 'h5', to: 'h8', color: GOLD, at: 150, until: 468, dashed: true },
  // WHY: the file the queen used, up to the square that used to block it — not to h8,
  // where the king no longer is by this point in the timeline
  { from: 'h5', to: 'h6', color: GREEN, at: 852, until: 1150 },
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
          { text: 'MÃ NHẢY ĐI', color: '#ffffff' },
          { text: 'HẬU LỘ RA CHIẾU', color: GOLD },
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
        highlights={[{ sq: 'f5', color: RED, at: -8 }]}
      />
      <MoveTag sq="f5" text="??" color={RED} at={-8} />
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
      <Kicker text="Một nước trước" at={6} until={282} />
      <Kicker text="Trắng đi — tìm nước" color={RED} at={282} until={468} />
      <Kicker text="Lời giải" color={GREEN} at={468} until={852} />
      <Kicker text="Vì sao chiếu hết" at={852} until={1150} />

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

      <MoveTag sq="f5" text="Nf5+!!" color={GOLD} at={474} until={594} />
      <MoveTag sq="e7" text="Ne7#" color={GREEN} at={726} until={852} />

      <Stamp text="CHIẾU HẾT" at={734} until={852} x={540} y={945} />

      <StatChip label="Lichess · J2bRF" value="149.782 lượt chơi · 2159 elo" x={70} y={268} w={620} at={20} until={852} />
      <StatChip label="Đường chiếu thật" value="là Hậu h5, không phải con Mã" color={GREEN} x={70} y={268} w={620} at={852} until={1150} />

      {/* local frames: global 26.2–29.2s */}
      <Sequence from={378} durationInFrames={90}>
        <PauseCard durSec={3.0} title="DỪNG HÌNH" subtitle="Trắng đi — chiếu hết trong 2 nước" />
      </Sequence>
    </AbsoluteFill>
  );
};

const LoopScene: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ opacity: prog(frame, 0, 12) }}>
      <HookScene mode="grow" subtitle="mở ra cả đường chiếu tướng" />
    </AbsoluteFill>
  );
};

// =============================================================================
// MAIN COMPONENT
// =============================================================================
const Short22Discovered: React.FC = () => {
  return (
    <AbsoluteFill style={{ background: '#0f1216' }}>
      <ShortsBackdrop />
      <Sequence from={0} durationInFrames={408}>
        <HookScene mode="settle" subtitle="149.000 người đã thử thế cờ này" />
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

export default Short22Discovered;
