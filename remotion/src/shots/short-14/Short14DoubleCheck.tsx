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
  id: 'Short14DoubleCheck',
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

// The viewer plays Black, so the board is flipped — every square lookup must agree.
const FLIP = true;

// =============================================================================
// DATA — mirrors shorts/short-14-doublecheck/beats.json.
// Source: Lichess puzzle lXcKM (CC0) — discoveredCheck / doubleCheck / mateIn2.
// The main scene mounts at global frame 369 (12.3s), so local = global*30 - 369.
// =============================================================================
const START_FEN = '6k1/1q1r1pp1/7p/8/Q3n3/P5P1/1P3P1P/2RR3K';
// The hook opens on the double check itself: Nxg3+ already played, mate still hidden.
const HOOK_FEN = '6k1/1q1Q1pp1/7p/8/8/P5n1/1P3P1P/2RR3K';

const MOVES: BoardMove[] = [
  { from: 'a4', to: 'd7', at: 57 }, // Qxd7 — White grabs the free rook
  { from: 'e4', to: 'g3', at: 567 }, // Nxg3+ — knight check AND discovered check
  { from: 'h1', to: 'g1', at: 963 }, // Kg1 — White's only legal move
  { from: 'b7', to: 'h1', at: 999 }, // Qh1# — down the diagonal the knight just opened
];

const HIGHLIGHTS: Highlight[] = [
  { sq: 'd7', color: GOLD, at: 87, until: 500 }, // the rook White just ate for free
  { sq: 'b7', color: GOLD, at: 189, until: 560 }, // the queen nobody is looking at
  { sq: 'e4', color: RED, at: 291, until: 560 }, // …blocked by Black's OWN knight
  // the mate
  { sq: 'h1', color: GREEN, at: 1005, until: 1290 },
  { sq: 'g3', color: GREEN, at: 1068, until: 1290 },
];

const ARROWS: Arrow[] = [
  // the long diagonal, drawn while it is still blocked — that is the whole idea
  { from: 'b7', to: 'h1', color: GOLD, at: 216, until: 560, dashed: true },
  // both checks at once: this pair IS the double check
  { from: 'g3', to: 'h1', color: GREEN, at: 711, until: 950 },
  { from: 'b7', to: 'h1', color: GREEN, at: 720, until: 950 },
  // …and afterwards the same knight is what defends the mating queen
  { from: 'g3', to: 'h1', color: GREEN, at: 1072, until: 1290, dashed: true },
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
  // A tag on a corner square (h1 here) would hang off the board edge — keep its
  // centre far enough in that a ~180px chip stays inside the frame.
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

// Hook + loop share one composition so the last frame lands back on frame 0.
// The mate is withheld: the hook is the illegal-capture puzzle, not the answer.
const HookScene: React.FC<{ mode: 'settle' | 'grow'; subtitle: string }> = ({ mode, subtitle }) => {
  const frame = useCurrentFrame();
  // settle: land the punch-in fast, then keep drifting so a 12s hook never sits still.
  // grow (loop): ends on 1.06 — exactly where settle starts, so the loop is seamless.
  const scale =
    mode === 'settle'
      ? 1.06 - 0.06 * EASE_INOUT(prog(frame, 0, 28)) + 0.04 * EASE_INOUT(prog(frame, 40, 369))
      : 1.0 + 0.06 * EASE_INOUT(prog(frame, 0, 90));
  return (
    <AbsoluteFill style={{ transform: `scale(${scale})` }}>
      <BigTitle
        lines={[
          { text: 'HAI CON TỐT', color: '#ffffff' },
          { text: 'KHÔNG AI ĐƯỢC ĂN', color: GOLD },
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
        highlights={[
          { sq: 'g3', color: GOLD, at: -8 },
          { sq: 'f2', color: RED, at: -8 },
          { sq: 'h2', color: RED, at: -8 },
        ]}
      />
      <MoveTag sq="g3" text="??" color={GOLD} at={-8} />
    </AbsoluteFill>
  );
};

// The persistent board era: setup → quiz → solve → why, one move timeline.
const MainScene: React.FC = () => {
  const frame = useCurrentFrame();
  // Must fade over EXACTLY the window LoopScene fades in (global 1560 → +12, and this
  // scene starts at 369). A longer fade leaves this scene's kicker and chip readable
  // underneath the loop's title — two layers of text at once.
  const fadeOut = 1 - prog(frame, 1191, 1203);
  return (
    <AbsoluteFill style={{ opacity: fadeOut }}>
      <Kicker text="Một nước trước" at={6} until={375} />
      <Kicker text="Đen đi — tìm nước" color={RED} at={385} until={560} />
      <Kicker text="Lời giải" color={GREEN} at={570} until={1050} />
      {/* top-zone overlays must clear BEFORE the crossfade opens (local 1191), or they
          stay readable through the loop scene's title for the whole dissolve */}
      <Kicker text="Vì sao chiếu hết" at={1060} until={1183} />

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

      <MoveTag sq="d7" text="Qxd7" color={GOLD} at={80} until={200} />
      <MoveTag sq="g3" text="Nxg3+!!" color={GOLD} at={573} until={950} />
      <MoveTag sq="h1" text="Qh1#" color={GREEN} at={1003} until={1160} />

      <Stamp text="CHIẾU HẾT" at={1029} until={1290} x={540} y={1150} />

      <StatChip label="Lichess · lXcKM" value="169.020 lượt chơi · 1988 elo" x={70} y={268} w={620} at={20} until={700} />
      <StatChip label="Chiếu đôi" value="Vua buộc phải chạy — không đỡ, không ăn" color={RED} x={70} y={268} w={620} at={720} until={1050} />
      <StatChip label="Mã g3" value="vừa chiếu, vừa giữ ô h1" color={GREEN} x={70} y={268} w={620} at={1075} until={1183} />

      {/* local frames: global 25.4–30.0s */}
      <Sequence from={393} durationInFrames={138}>
        <PauseCard durSec={4.6} title="DỪNG HÌNH" subtitle="Đen đi — chiếu hết trong 2 nước" />
      </Sequence>
    </AbsoluteFill>
  );
};

const LoopScene: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ opacity: prog(frame, 0, 12) }}>
      <HookScene mode="grow" subtitle="một nước đi, hai đường chiếu" />
    </AbsoluteFill>
  );
};

// =============================================================================
// MAIN COMPONENT
// =============================================================================
const Short14DoubleCheck: React.FC = () => {
  return (
    <AbsoluteFill style={{ background: '#0f1216' }}>
      <ShortsBackdrop />
      <Sequence from={0} durationInFrames={369}>
        <HookScene mode="settle" subtitle="169.000 người đã thử thế cờ này" />
      </Sequence>
      <Sequence from={369} durationInFrames={1281}>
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

export default Short14DoubleCheck;
