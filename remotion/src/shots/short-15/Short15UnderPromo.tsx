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
  id: 'Short15UnderPromo',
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

// The viewer plays White here, so the board is NOT flipped.
const FLIP = false;

// =============================================================================
// DATA — mirrors shorts/short-1-chess/short-15-underpromo/beats.json.
// Source: Lichess puzzle ZrgCo (CC0) — underPromotion / mateIn2, from a master game.
// The main scene mounts at global frame 402 (13.4s), so local = global*30 - 402.
// =============================================================================
const START_FEN = '8/p3P2R/1p1k4/2p2K1p/2P4r/1P6/P6p/8';
// The hook opens after Black has ALREADY made a queen — the answer is still hidden.
const HOOK_FEN = '8/p3P2R/1p1k4/2p2K1p/2P4r/1P6/P7/7q';

const MOVES: BoardMove[] = [
  { from: 'h2', to: 'h1', at: 156, promote: 'bQ' }, // h1=Q — Black makes a queen
  { from: 'e7', to: 'e8', at: 528, promote: 'wN' }, // e8=N+ — a KNIGHT, and that is the point
  { from: 'd6', to: 'c6', at: 810 }, // Kc6 — Black's only legal move
  { from: 'h7', to: 'c7', at: 888 }, // Rc7#
];

const HIGHLIGHTS: Highlight[] = [
  { sq: 'h2', color: GOLD, at: 33, until: 160 }, // the pawn one step from queening
  { sq: 'h1', color: GOLD, at: 174, until: 640 }, // …now a queen
  { sq: 'd6', color: RED, at: 258, until: 640 }, // the king standing on the losing square
  { sq: 'e8', color: GREEN, at: 534, until: 900 },
  { sq: 'c7', color: GREEN, at: 894, until: 1150 },
  { sq: 'h1', color: RED, at: 1008, until: 1150 }, // the queen that never got to move
];

const ARROWS: Arrow[] = [
  // why a knight and not a queen: only the knight on e8 touches d6
  { from: 'e8', to: 'd6', color: GREEN, at: 624, until: 800 },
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
  // corner squares (h1 here) would hang the tag off the board edge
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
// What is withheld here is not the position but the CHOICE: a pawn on e7 and a "??".
const HookScene: React.FC<{ mode: 'settle' | 'grow'; subtitle: string }> = ({ mode, subtitle }) => {
  const frame = useCurrentFrame();
  const scale =
    mode === 'settle'
      ? 1.06 - 0.06 * EASE_INOUT(prog(frame, 0, 28)) + 0.04 * EASE_INOUT(prog(frame, 40, 402))
      : 1.0 + 0.06 * EASE_INOUT(prog(frame, 0, 90));
  return (
    <AbsoluteFill style={{ transform: `scale(${scale})` }}>
      <BigTitle
        lines={[
          { text: 'HỌ VỪA PHONG HẬU', color: '#ffffff' },
          { text: 'BẠN CHỈ CÓ MỘT TỐT', color: GOLD },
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
        highlights={[
          { sq: 'h1', color: RED, at: -8 },
          { sq: 'e7', color: GREEN, at: -8 },
        ]}
      />
      <MoveTag sq="e7" text="??" color={GOLD} at={-8} />
    </AbsoluteFill>
  );
};

// The persistent board era: setup → quiz → solve → why, one move timeline.
const MainScene: React.FC = () => {
  const frame = useCurrentFrame();
  // matches the window LoopScene fades in over (global 1560 → +12, this scene starts at 402)
  const fadeOut = 1 - prog(frame, 1158, 1170);
  return (
    <AbsoluteFill style={{ opacity: fadeOut }}>
      <Kicker text="Một nước trước" at={6} until={400} />
      <Kicker text="Trắng đi — tìm nước" color={RED} at={410} until={560} />
      <Kicker text="Lời giải" color={GREEN} at={570} until={960} />
      <Kicker text="Vì sao thắng" at={970} until={1150} />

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

      <MoveTag sq="h1" text="h1=Q" color={GOLD} at={162} until={320} />
      <MoveTag sq="e8" text="e8=N+!!" color={GOLD} at={532} until={900} />
      <MoveTag sq="c7" text="Rc7#" color={GREEN} at={892} until={1060} />

      <Stamp text="CHIẾU HẾT" at={915} until={1150} x={540} y={1150} />

      <StatChip label="Lichess · ZrgCo" value="231.543 lượt chơi · ván của kiện tướng" x={70} y={268} w={620} at={20} until={700} />
      <StatChip label="Phong Hậu, Xe hay Tượng" value="không nước nào chiếu được" color={RED} x={70} y={268} w={620} at={640} until={960} />
      <StatChip label="Hậu đen ở h1" value="không kịp đi nước nào" color={RED} x={70} y={268} w={620} at={990} until={1155} />

      {/* local frames: global 24.8–29.4s */}
      <Sequence from={342} durationInFrames={138}>
        <PauseCard durSec={4.6} title="DỪNG HÌNH" subtitle="Trắng đi — chiếu hết trong 2 nước" />
      </Sequence>
    </AbsoluteFill>
  );
};

const LoopScene: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ opacity: prog(frame, 0, 12) }}>
      <HookScene mode="grow" subtitle="quân yếu nhất, đúng lúc thì mạnh nhất" />
    </AbsoluteFill>
  );
};

// =============================================================================
// MAIN COMPONENT
// =============================================================================
const Short15UnderPromo: React.FC = () => {
  return (
    <AbsoluteFill style={{ background: '#0f1216' }}>
      <ShortsBackdrop />
      <Sequence from={0} durationInFrames={402}>
        <HookScene mode="settle" subtitle="231.000 người đã thử thế cờ này" />
      </Sequence>
      <Sequence from={402} durationInFrames={1248}>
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

export default Short15UnderPromo;
