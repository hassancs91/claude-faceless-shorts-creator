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
  id: 'Short13Smother',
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

// Board geometry (shared by hook / main / loop so the loop lands on the hook frame)
const B = { size: 940, x: 70, y: 470 } as const;
const PAD = Math.round((B.size / 8) * 0.16);
const SQ = B.size / 8;

// The viewer plays Black, so the board is flipped — every square lookup must agree.
const FLIP = true;

// =============================================================================
// DATA — mirrors shorts/short-13-smother/beats.json.
// Source: Lichess puzzle xet7i (CC0) — mateIn2 / sacrifice / smotheredMate.
// The main scene mounts at global frame 357 (11.9s), so local = global*30 - 357.
// =============================================================================
// VO (text + estimated word times) lives in ./vo.gen.ts — written by tools/gen_voice.py.

const START_FEN = '1r4k1/4b1pp/p2p1p2/2rP2P1/3Q3P/n1B2P1B/PPq5/K2R2R1';
// The hook opens mid-line, on the sacrifice: Qb1+ already played, mate still hidden.
const HOOK_FEN = '1r4k1/4b1pp/p2p1P2/2rP4/3Q3P/n1B2P1B/PP6/Kq1R2R1';

// One timeline, no cuts: White's gxf6, then Black's two-move mate.
const MOVES: BoardMove[] = [
  { from: 'g5', to: 'f6', at: 138 }, // gxf6 — the setup capture
  { from: 'c2', to: 'b1', at: 636 }, // Qb1+!! the sacrifice
  { from: 'd1', to: 'b1', at: 912 }, // Rxb1 — White's only legal move
  { from: 'a3', to: 'c2', at: 1029 }, // Nc2# — smothered mate
];

const HIGHLIGHTS: Highlight[] = [
  // the cage: the white king and the two pawns that seal its own escape squares
  // the cage clue — held through the quiz, cleared the moment the answer lands
  { sq: 'a1', color: RED, at: 267, until: 640 },
  { sq: 'a2', color: GOLD, at: 354, until: 640 },
  { sq: 'b2', color: GOLD, at: 372, until: 640 },
  // the solution
  { sq: 'b1', color: GOLD, at: 642, until: 908 },
  { sq: 'c2', color: GREEN, at: 1035, until: 1290 },
  // why it is mate: every escape square is blocked by White's own men
  { sq: 'a1', color: RED, at: 1128, until: 1290 },
  { sq: 'a2', color: RED, at: 1137, until: 1290 },
  { sq: 'b2', color: RED, at: 1146, until: 1290 },
  { sq: 'b1', color: RED, at: 1155, until: 1290 },
];

const ARROWS: Arrow[] = [
  // the whole point of the sacrifice: b1 is covered by the knight, so Kxb1 is illegal
  { from: 'a3', to: 'b1', color: GREEN, at: 800, until: 906, dashed: true },
  { from: 'a3', to: 'c2', color: GREEN, at: 1017, until: 1043 },
];

// =============================================================================
// HELPER COMPONENTS
// =============================================================================
// Notation chip floating above a square ("??", "Qb1+!!", "Nc2#")
const MoveTag: React.FC<{ sq: Sq; text: string; color: string; at: number; until?: number }> = ({ sq, text, color, at, until }) => {
  const frame = useCurrentFrame();
  const p = prog(frame, at, at + 9);
  const out = until === undefined ? 1 : 1 - prog(frame, until - 8, until);
  const o = p * out;
  if (o <= 0.01) return null;
  const c = sqCenter(sq, B.size, FLIP);
  return (
    <div
      style={{
        position: 'absolute',
        left: B.x + PAD + c.x,
        top: B.y + PAD + c.y - SQ * 0.95,
        transform: `translate(-50%, -50%) scale(${0.7 + 0.3 * p})`,
        opacity: o,
        fontFamily: FONT_MONO,
        fontWeight: 700,
        fontSize: 44,
        color: '#0f1216',
        background: color,
        borderRadius: 12,
        padding: '6px 18px',
        boxShadow: '0 8px 30px rgba(0,0,0,0.5)',
      }}
    >
      {text}
    </div>
  );
};

// Hook + loop share one composition, so the last frame lands back on frame 0.
// The mate is deliberately NOT shown here — the hook is the sacrifice and the
// question, not the answer. Everything timed past ~90 frames is hook-only: the
// loop scene is shorter than that, so it renders the frame-0 look exactly.
const HookScene: React.FC<{ mode: 'settle' | 'grow'; subtitle: string }> = ({ mode, subtitle }) => {
  const frame = useCurrentFrame();
  // settle: land the punch-in fast, then keep drifting so an 12s hook never sits still.
  // grow (loop): ends on 1.06 — exactly where settle starts, so the loop is seamless.
  const scale =
    mode === 'settle'
      ? 1.06 - 0.06 * EASE_INOUT(prog(frame, 0, 28)) + 0.04 * EASE_INOUT(prog(frame, 40, 357))
      : 1.0 + 0.06 * EASE_INOUT(prog(frame, 0, 90));
  return (
    <AbsoluteFill style={{ transform: `scale(${scale})` }}>
      <BigTitle
        lines={[
          { text: 'HẬU ĐỨNG CẠNH VUA', color: '#ffffff', },
          { text: 'ĐỪNG ĂN NÓ', color: GOLD },
        ]}
        subtitle={subtitle}
        size={78}
        y={150} // the "??" tag floats above b1 (top rank) — keep the title clear of it
        warm={mode === 'settle'}
      />
      <ChessBoard
        size={B.size}
        x={B.x}
        y={B.y}
        flip={FLIP}
        board={fenBoard(HOOK_FEN)}
        highlights={[
          { sq: 'b1', color: GOLD, at: -8 },
          { sq: 'a1', color: RED, at: -8 },
        ]}
      />
      <MoveTag sq="b1" text="??" color={GOLD} at={-8} />
    </AbsoluteFill>
  );
};

// The persistent board era: setup → quiz → solve → why, one move timeline.
const MainScene: React.FC = () => {
  const frame = useCurrentFrame();
  // Must fade over EXACTLY the window LoopScene fades in (global 1560 → +12, and this
  // scene starts at 357). A longer fade leaves this scene's kicker and chip readable
  // underneath the loop's title — two layers of text at once.
  const fadeOut = 1 - prog(frame, 1203, 1215);
  return (
    <AbsoluteFill style={{ opacity: fadeOut }}>
      <Kicker text="Hai nước trước" at={6} until={450} />
      <Kicker text="Đen đi — tìm nước" color={RED} at={460} until={660} />
      <Kicker text="Lời giải" color={GREEN} at={670} until={1110} />
      {/* top-zone overlays must clear BEFORE the crossfade opens (local 1203), or they
          stay readable through the loop scene's title for the whole dissolve */}
      <Kicker text="Vì sao chiếu hết" at={1120} until={1195} />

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

      <MoveTag sq="f6" text="gxf6" color={GOLD} at={144} until={230} />
      <MoveTag sq="b1" text="Qb1+!!" color={GOLD} at={640} until={900} />
      <MoveTag sq="c2" text="Nc2#" color={GREEN} at={1033} until={1180} />

      <Stamp text="CHIẾU HẾT" at={1062} until={1290} x={540} y={945} />

      <StatChip label="Lichess · xet7i" value="212.118 lượt chơi · 1422 elo" x={70} y={268} w={620} at={25} until={1155} />
      <StatChip label="Vua a1" value="0 ô thoát — quân nhà bịt hết" color={RED} x={70} y={268} w={620} at={1155} until={1195} />

      {/* local frames: global 27.6–32.2s */}
      <Sequence from={471} durationInFrames={138}>
        <PauseCard durSec={4.6} title="DỪNG HÌNH" subtitle="Đen đi — chiếu hết trong 2 nước" />
      </Sequence>
    </AbsoluteFill>
  );
};

const LoopScene: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ opacity: prog(frame, 0, 12) }}>
      <HookScene mode="grow" subtitle="đòn chiếu hết nghẹt thở" />
    </AbsoluteFill>
  );
};

// =============================================================================
// MAIN COMPONENT
// =============================================================================
const Short13Smother: React.FC = () => {
  return (
    <AbsoluteFill style={{ background: '#0f1216' }}>
      <ShortsBackdrop />
      <Sequence from={0} durationInFrames={357}>
        <HookScene mode="settle" subtitle="212.000 người đã thử thế cờ này" />
      </Sequence>
      <Sequence from={357} durationInFrames={1293}>
        <MainScene />
      </Sequence>
      <Sequence from={1560} durationInFrames={90}>
        <LoopScene />
      </Sequence>
      {/* 5 per chunk, not the default 4: Vietnamese words are monosyllabic and narrow,
          and 4 leaves orphans like "hết." alone on a line. */}
      <Captions lines={VO} y={1500} accent={GOLD} maxWords={5} />
      <ProgressBar color={GOLD} />
    </AbsoluteFill>
  );
};

export default Short13Smother;
