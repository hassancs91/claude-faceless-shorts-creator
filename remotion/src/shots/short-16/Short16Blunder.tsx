import React from 'react';
import { AbsoluteFill, Easing, Sequence, useCurrentFrame } from 'remotion';
import {
  BigTitle,
  Captions,
  Kicker,
  PauseCard,
  ProgressBar,
  ShortsBackdrop,
  StatChip,
  prog,
} from '../../lib/shorts';
import { Arrow, BoardMove, ChessBoard, EvalBar, Highlight, Sq, fenBoard, formatEval, sqCenter } from '../../lib/chess';
import { FONT_MONO } from '../../fonts';
import { VO } from './vo.gen';

// =============================================================================
// COMPOSITION CONFIG
// =============================================================================
export const compositionConfig = {
  id: 'Short16Blunder',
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
// vertical budget above the board is tight: kicker 180-246, chip 248-372, bar 400-446, board 470
const BAR = { x: 70, y: 400, w: 940, h: 46 } as const;

const FLIP = false; // the blunderer is White, and the viewer watches from White's side

// =============================================================================
// DATA — mirrors shorts/short-1-chess/short-16-blunder/beats.json.
// Source: Lichess broadcast relay, Saint Louis Rapid & Blitz 2026, Keymer–Caruana.
// The dynamic eval bar during SOLVE uses the relay's historical number (-4.95) for the
// real game continuation. The WHY section's five verdicts are from a LOCAL Stockfish
// (3.0s/move) checking every legal alternative on equal footing — see moment.json.
// The main scene mounts at global frame 408 (13.6s), so local = global*30 - 408.
// =============================================================================
const FEN = '8/8/pRn3kp/2P1B3/3nN1p1/r3K1P1/8/8';

// White's five legal moves, engine-verified (moment.json -> alternativesVerified).
// Only Kf2 and Nc3 hold; Kd2 and Rb3 ALSO lose, and lose WORSE than the move played.
// `revealAt` is a WhyScene-local frame chosen to match when the VO actually NAMES that
// move (line9 opens on Kf4, line10 names Kd2/Rb3, line11 names Kf2/Nc3) — revealing all
// five in the first four seconds, before the narration gets to most of them, was the
// first cut's pacing bug: everything popped at once and then sat there unexplained.
const CANDIDATES: { sq: Sq; label: string; cp: number; verdict: 'holds' | 'loses'; played?: boolean; revealAt: number }[] = [
  { sq: 'f4', label: 'Kf4', cp: -354, verdict: 'loses', played: true, revealAt: 12 }, // "…f4 không phải nước tệ nhất" (41.6s)
  { sq: 'd2', label: 'Kd2', cp: -508, verdict: 'loses', revealAt: 150 }, // "…d2, còn thua nặng hơn" (46.2s)
  { sq: 'b3', label: 'Rb3', cp: -821, verdict: 'loses', revealAt: 168 }, // same line, a beat later
  { sq: 'f2', label: 'Kf2', cp: -5, verdict: 'holds', revealAt: 282 }, // "Chỉ Vua sang f2…" (50.4s)
  { sq: 'c3', label: 'Nc3', cp: -33, verdict: 'holds', revealAt: 300 }, // "…hoặc Mã sang c3…"
];

// Squares come from moment.json, which python-chess verified — do NOT retype them.
// Black has TWO knights here (c6 and d4) and they are not the same piece moving twice:
// d4 jumps to e6 for the fork, then c6 takes the bishop on e5.
const MOVES: BoardMove[] = [
  { from: 'e3', to: 'f4', at: 330 }, // Kf4?? — with four seconds on the clock
  { from: 'd4', to: 'e6', at: 594 }, // Ne6+ — forks the king on f4 and the pawn on c5
  { from: 'f4', to: 'g4', at: 750 }, // Kxg4
  { from: 'c6', to: 'e5', at: 798 }, // Nxe5+ — the OTHER knight, taking the bishop
];

const HIGHLIGHTS: Highlight[] = [
  ...CANDIDATES.map((c, i): Highlight => ({ sq: c.sq, color: GOLD, at: 6 + i * 9, until: 330 })),
  { sq: 'f4', color: RED, at: 336, until: 850 },
  { sq: 'e6', color: GREEN, at: 600, until: 800 },
];

const ARROWS: Arrow[] = [
  { from: 'e6', to: 'f4', color: GREEN, at: 620, until: 780 }, // …the king
  { from: 'e6', to: 'c5', color: GREEN, at: 632, until: 780 }, // …and the pawn
];

// The engine number IS the payoff of this track: elite players resign rather than get
// mated, so there is no CHECKMATE stamp to land on. It stays at the relay's real number
// through the rest of MainScene — the WHY section is a different board entirely.
const EVAL_STEPS = [
  { at: 0, cp: -5 },
  { at: 396, cp: -5 },
  { at: 456, cp: -495 },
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

// A small verdict readout under a candidate square: real cp, real colour, nothing implied.
const VerdictTag: React.FC<{ sq: Sq; cp: number; verdict: 'holds' | 'loses'; played?: boolean; at: number }> = ({
  sq,
  cp,
  verdict,
  played,
  at,
}) => {
  const frame = useCurrentFrame();
  const p = prog(frame, at, at + 10);
  if (p <= 0.01) return null;
  const c = sqCenter(sq, B.size, FLIP);
  const color = verdict === 'holds' ? GREEN : RED;
  const left = Math.min(Math.max(B.x + PAD + c.x, B.x + 90), B.x + B.size - 90);
  return (
    <div
      style={{
        position: 'absolute',
        left,
        top: B.y + PAD + c.y + SQ * 0.62,
        transform: `translate(-50%, 0) scale(${0.85 + 0.15 * p})`,
        opacity: p,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 2,
      }}
    >
      <div
        style={{
          fontFamily: FONT_MONO,
          fontWeight: 700,
          fontSize: 30,
          color: '#0f1216',
          background: color,
          borderRadius: 8,
          padding: '2px 10px',
          whiteSpace: 'nowrap',
        }}
      >
        {formatEval(cp)}
        {played ? ' ★' : ''}
      </div>
    </div>
  );
};

// Hook + loop share one composition so the last frame lands back on frame 0.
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
          { text: 'BỐN GIÂY', color: '#ffffff' },
          { text: 'NĂM NƯỚC ĐI', color: GOLD },
        ]}
        subtitle={subtitle}
        size={78}
        y={140}
        warm={mode === 'settle'}
      />
      <EvalBar x={BAR.x} y={BAR.y} w={BAR.w} h={BAR.h} steps={[{ at: 0, cp: -5 }]} />
      <ChessBoard
        size={B.size}
        x={B.x}
        y={B.y}
        flip={FLIP}
        board={fenBoard(FEN)}
        highlights={CANDIDATES.map((c): Highlight => ({ sq: c.sq, color: GOLD, at: -8 }))}
      />
    </AbsoluteFill>
  );
};

// QUIZ + SOLVE: the persistent board that actually plays out the real game
// (Kf4 → Ne6+ → Kxg4 → Nxe5+). Ends once the material is lost — nothing about the
// untried moves is shown here, that is WhyScene's job on a fresh board.
// No fadeOut here: MainScene's <Sequence> ends EXACTLY where WhyScene's begins (both at
// global 1236), so the handoff is a true hard cut on the Sequence boundary — a fade would
// either leave a gap (nothing at full alpha) or, if it overlapped WhyScene's mount, double
// up the two scenes' kickers, which is the bug this shape avoids.
const MainScene: React.FC = () => {
  return (
    <AbsoluteFill>
      <Kicker text="Năm lựa chọn" at={6} until={330} />
      <Kicker text="Ông ấy chọn nước nào?" color={RED} at={340} until={600} />
      <Kicker text="Caruana trả lời" color={GREEN} at={610} until={828} />

      <EvalBar x={BAR.x} y={BAR.y} w={BAR.w} h={BAR.h} steps={EVAL_STEPS} />

      <ChessBoard
        size={B.size}
        x={B.x}
        y={B.y}
        flip={FLIP}
        board={fenBoard(FEN)}
        moves={MOVES}
        highlights={HIGHLIGHTS}
        arrows={ARROWS}
      />

      <MoveTag sq="f4" text="Kf4??" color={RED} at={336} until={600} />
      <MoveTag sq="e6" text="Ne6+" color={GREEN} at={600} until={790} />

      <StatChip label="Saint Louis · cờ chớp 5+2" value="Keymer 2650 vs Caruana 2741" x={70} y={248} w={620} at={20} until={828} />

      {/* local frames: global 18.0–22.6s */}
      <Sequence from={132} durationInFrames={138}>
        <PauseCard durSec={4.6} title="DỪNG HÌNH" subtitle="Trắng đi — nước nào thua?" />
      </Sequence>
    </AbsoluteFill>
  );
};

// WHY: a hard cut to a FRESH board at the ORIGINAL position (not a continuation of the
// post-Nxe5+ board — showing hypothetical squares over a board that has already moved
// on was exactly the confusing cut that shipped first). Every verdict here is a real
// Stockfish number for that single move, not a claim about how the rest of the game goes.
const WhyScene: React.FC = () => {
  const frame = useCurrentFrame();
  // must match the window LoopScene fades in over (global 1560 → +12, this scene starts at 1236)
  const fadeOut = 1 - prog(frame, 324, 336);
  return (
    <AbsoluteFill style={{ opacity: fadeOut }}>
      <Kicker text="Chỉ hai nước là an toàn" at={6} until={324} />

      <EvalBar x={BAR.x} y={BAR.y} w={BAR.w} h={BAR.h} steps={[{ at: 0, cp: -5 }]} />

      <ChessBoard
        size={B.size}
        x={B.x}
        y={B.y}
        flip={FLIP}
        board={fenBoard(FEN)}
        highlights={[
          // a brief neutral recap of all 5 candidates, then each hands off to its
          // verdict colour exactly when the VO names it
          ...CANDIDATES.map((c): Highlight => ({ sq: c.sq, color: GOLD, at: 0, until: c.revealAt })),
          ...CANDIDATES.map((c): Highlight => ({ sq: c.sq, color: c.verdict === 'holds' ? GREEN : RED, at: c.revealAt })),
        ]}
      />
      {CANDIDATES.map((c) => (
        <React.Fragment key={c.sq}>
          <MoveTag sq={c.sq} text={c.label} color={c.verdict === 'holds' ? GREEN : RED} at={c.revealAt} />
          <VerdictTag sq={c.sq} cp={c.cp} verdict={c.verdict} played={c.played} at={c.revealAt + 8} />
        </React.Fragment>
      ))}

      <StatChip
        label="Máy tính cục bộ, Stockfish"
        value="đã kiểm tra riêng cả 5 nước"
        x={70}
        y={248}
        w={620}
        at={12}
        until={324}
      />
    </AbsoluteFill>
  );
};

const LoopScene: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ opacity: prog(frame, 0, 12) }}>
      <HookScene mode="grow" subtitle="chỉ hai nước là an toàn" />
    </AbsoluteFill>
  );
};

// =============================================================================
// MAIN COMPONENT
// =============================================================================
const Short16Blunder: React.FC = () => {
  return (
    <AbsoluteFill style={{ background: '#0f1216' }}>
      <ShortsBackdrop />
      <Sequence from={0} durationInFrames={408}>
        <HookScene mode="settle" subtitle="Keymer 2650 vs Caruana 2741" />
      </Sequence>
      <Sequence from={408} durationInFrames={828}>
        <MainScene />
      </Sequence>
      <Sequence from={1236} durationInFrames={336}>
        <WhyScene />
      </Sequence>
      <Sequence from={1560} durationInFrames={90}>
        <LoopScene />
      </Sequence>
      <Captions lines={VO} y={1500} accent={GOLD} maxWords={5} />
      <ProgressBar color={GOLD} />
    </AbsoluteFill>
  );
};

export default Short16Blunder;
