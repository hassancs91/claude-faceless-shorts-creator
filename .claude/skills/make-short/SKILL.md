---
name: make-short
description: Build a fully-synthetic vertical short (1080×1920, ~40-55s) end-to-end from a topic — script + beats.json, linked TSX beats over a persistent canvas, phone-scale QA, render, voice with word-synced captions (ElevenLabs in English, or local VieNeu-TTS in Vietnamese), SFX audition, optional music bed. Use when the user wants to "make a short", "create a shorts video", build a TSX short for a niche (chess, math, algorithms, dev tips, Excel…), make a Vietnamese short, add voice/captions to a short, or continue the short-N series in this repo. This is the 100%-TSX track — for video-model pixels use make-ai-short, for the paper-collage documentary look use make-vox. Defers raw TSX crash rules to vidtsx-2d-generator and SFX taste to suggest-sfx + brand §7.
---

# make-short — fully-TSX vertical shorts, end to end

Everything is code: no footage, no stock. One short = one Remotion composition fed by a
beats contract, with voice and SFX layered on after render. Proven across the 12 example
shorts in `shorts/`. The idea bank + niche ranking lives in **`IDEAS.md`** — read it when
picking a topic, and grow it when brainstorming.

Run everything from the **repo root**. Tools are stdlib-only Python 3.10+; `ffmpeg`/`node`
must be on PATH; API keys live in `.env` (see `.env.example`).

## Artifact contract

```
shorts/short-N-<niche>/          — ONE video, while the niche has only one
shorts/short-N-<niche>/<short>/  — a niche with a series: one subfolder per video,
                                   plus whatever the series shares (e.g. queue.json).
                                   Chess is already there: shorts/short-1-chess/ holds
                                   short-1-trap, short-13-smother, short-14-doublecheck,
                                   short-15-underpromo and queue.json.
Either way, a video's own folder holds:
  script.md        — hook, beat sheet table (time | on screen | VO), production notes
  beats.json       — machine contract: format, vo[] (text+start/end+words), beats[], niche timeline,
                     source{} (where the facts came from), lang (omit = en)
  puzzle.json      — mined source data, every move machine-verified   (pick_puzzle.py) [chess]
  voice/           — per-line TTS clips + voice.wav        (gen_voice.py)   [gitignored]
  sfx-plan.json    — cue sheet on the global timeline       (mix_sfx.py)
  output/          — short-N-sfx.mp4 (+ music auditions)                    [gitignored]
remotion/src/shots/short-N/
  ShortN<Name>.tsx — THE composition (registered by npm run gen)
  vo.gen.ts        — AUTO-GENERATED VO with exact word times (never hand-edit)
```

Shared kit: `remotion/src/lib/shorts.tsx` (Captions, Kicker, BigTitle, Stamp, PauseCard,
StatChip, ProgressBar, ShortsBackdrop, SAFE areas, prog helper). Niche libs so far: `lib/chess.tsx`,
`lib/math.tsx`, `lib/algo.tsx`, `lib/sheet.tsx`, `lib/piano.tsx`, `lib/prob.tsx`, `lib/map.tsx`,
`lib/orbit.tsx`, `lib/chart.tsx`, `lib/story.tsx`… **Add at most ONE new niche lib per short**,
generic enough for a series.

## Stage 1 — script + beats

Beat grammar (~38–55s; anything under 60s is fine, and a puzzle short usually needs ~55 to
breathe): **HOOK** → **SETUP** → optional **QUIZ** (PauseCard — drives comments) →
**REVEAL** in 2–4 steps, each synced to a VO word → **TWIST** → **LOOP** (last frame == frame 0,
dissolving back into the intro so it replays seamlessly).

**Compose frame 0 fully — but compose the QUESTION, not the answer.** The frame-0 rule (no
fade from black, everything already on screen, thumbnail-grade) is about *composition*, not
about showing the ending. A hook that opens on the finished checkmate under the title
"QUEEN SACRIFICE FOR MATE" has spent its whole mystery at second 0 and the next 50 seconds
are just confirmation. Open **mid-move instead**: the sacrifice already played, a `??` tag on
it, the mate withheld — and make the VO an escalating three-beat question ("a free queen" →
"but White may not take it" → "and White has exactly one legal move"). The stamp and the
payoff belong to the SOLVE beat. The loop then returns to the same frame with the answer
known, which is what makes the replay land.

**Outros — no fluff.** NEVER end on an old-school engagement-CTA — no "what should I do next?",
no "comment below", no "which one should I break down". They read as dated. End on the PAYOFF
line, and let the visual LOOP blend back into the intro — the loop-into-intro *is* the ending.
Prefer a clean visual dissolve/reset that lands the last frame exactly on frame 0. If a seamless
loop genuinely isn't possible for a topic, just end on the payoff with no filler. Don't pad the
tail: trim the composition so it ends shortly after the payoff, not seconds of dead air.

VO rules: ~100 words total, estimate line windows at **~2.7 words/sec with slack to the next
line's start** (tighter forces audible atempo squeeze — 3.3wps needed a 1.3× squeeze; 2.7wps
peaked at 1.11×). Write `script.md` + `beats.json` (vo lines with estimated start/end; niche
timeline in global SECONDS).

**Facts must be verified before scripting — mine them, don't write them.** For chess that
means `tools/pick_puzzle.py` against the Lichess puzzle database (CC0, `data/`, curl command
printed if missing): it filters ~6.5M rows to positions that survive a vertical short, and
emits a `puzzle.json` sidecar with every move replayed through python-chess. Record the
puzzle id + plays + rating in beats.json `source`.

Two payoffs beyond correctness. First, **`Popularity`/`NbPlays` are a pre-validated hook** —
"212.000 người đã thử thế cờ này" is a fact, and picking the position hundreds of thousands
of people already engaged with beats guessing. Second, **python-chess finds hooks you would
not think to claim**: short-13's "White has exactly one legal move" and short-14's "both
pawns attack the knight and neither may capture it" are `board.legal_moves` /
`is_pseudo_legal` queries. A verified surprise is a better hook than an invented one — check
the position for these before writing the hook line.

Non-chess niches: same discipline. Find a source that can be checked, cite it in `source`,
and put the check in the script's production notes.

### The second chess track — TODAY's games (`tools/pick_moment.py`)

```
python tools/pick_moment.py --live                    # tournaments broadcasting now
python tools/pick_moment.py --tour <id>               # its rounds
python tools/pick_moment.py --round <id> --list       # ranked moments
python tools/pick_moment.py --round <id> --emit shorts/short-1-chess/short-N-<slug>/moment.json
```
A Lichess broadcast PGN already carries a **Stockfish eval and the clock on every move
actually played** (`54. Kf4?? { [%eval -4.95] } { [%clk 0:00:04] }`), so FINDING the
moment needs no engine — the swings are in the file. The tool ranks by eval swing × how
SHARP the punish is (a capture/check reply, mate in the window) × clock pressure, and
only accepts a blunder the opponent actually punished — the eval has to STAY bad, or the
short has no payoff.

**But the PGN only covers moves that were played.** The moment it gets found, `--emit`
runs a LOCAL Stockfish (`tools/bin/stockfish.exe`, gitignored ~110MB — the tool prints
the download command if it is missing) over **every legal alternative** at that position
and writes a real cp + verdict for each into `moment.json.alternatives`. This is not
optional polish: short-16's first script said "the other four moves draw" without ever
checking, and real analysis showed the opposite — only 2 of 5 held, and the move actually
played was not even the worst of the 3 that lost. **No script may claim anything about a
move that was not played unless the number is in `alternatives`.** `--no-engine` skips
verification and prints a warning to that effect; use it only when you will make no claim
about the untried moves at all.

**The two tracks must not feel the same, and the source forces that:**

| | puzzle track | fresh track |
|---|---|---|
| source | `pick_puzzle.py`, offline db | `pick_moment.py`, live relay |
| cast | anonymous position | real names, Elo, event, date, clock |
| question | "find the mate" | "which move loses?" |
| payoff | CHECKMATE stamp | the **eval bar** collapsing |
| sound | `trap-snap` + `stamp-hit` | `impact` + `glitch-zap`, clock ticks |

That payoff split is not a style choice. Across five broadcast rounds **not one elite game
ended in mate** — they resign. So a fresh-track short has no stamp to land on, which is
why `lib/chess.tsx` grew `EvalBar`: the number moving IS the punchline. Two rules for it:
put the label in whichever half is actually filled (white left, black right — inverted, it
straddles the boundary and half the number vanishes into matching fill), and settle the bar
back to the hook's value before the loop so the two bars agree through the dissolve.

Vertical budget above the board is tighter with a bar: kicker 180–246, chip 248–372,
bar 400–446, board 470. The usual chip y=268 collides.

### At channel scale — plan a queue, don't pick one at a time

```
python tools/pick_puzzle.py --batch 60 --tier A     # fill the niche queue, best first
python tools/pick_puzzle.py --queue-status          # built / mined / pending
python tools/pick_puzzle.py --next --emit shorts/short-1-chess/short-N-<slug>/puzzle.json
```
- **Supply is never the constraint; repetition is.** Measured on the 2026-08 dump: tier A
  (pop≥90, ≥50k plays) holds 261 candidates, B 29,535, C 139,112, D 475,175. A thousand
  videos does not dent tier B. What kills a channel is a thousand videos that all feel
  the same, so `--batch` enforces `--theme-gap` (default 7): no two picks within seven
  slots share a **primary theme**, and the primary theme is the RAREST distinctive one on
  the puzzle — a position tagged `mate mateIn2 sacrifice smotheredMate` is a *smothered
  mate* video, not another mate-in-2. Open the channel on tier A, then drop to B.
- **Nothing is picked twice.** Used = every `shorts/**/puzzle.json` on disk plus everything
  already queued. There is no separate ledger to drift out of sync.
- **`--next` never re-reads the database** (0.2s vs ~2min): the queue stores each pick's
  full CSV row. Only `--batch` and `--id` scan.
- Themes live in `SPECTACLE`. If a puzzle's real hook keeps getting labelled `mateIn2`,
  the theme is missing from that set — `underPromotion` was, and a beautiful
  promote-to-knight-with-check position was being filed as a generic mate-in-2.
- `python tools/test_pick_puzzle.py` covers the selection logic and the SAN→Vietnamese
  phrasing (promotion, castling, captures) without needing the database.

## Stage 2 — the composition

- One `.tsx` under `remotion/src/shots/short-N/`, `compositionConfig` 1080×1920 @30, ~42s.
  Follow vidtsx-2d-generator's hard rules (frame-based only, monotonic ranges, Easing.bezier).
- Beats = `<Sequence>` scenes over ONE persistent canvas (the board/equation/array is the
  continuity — rewinds and evolutions happen in a single component's timeline, not cuts).
- `Captions lines={VO}` + `ProgressBar` mounted at the ROOT (global time), scenes beneath.
- **THE recurring bug: frames inside a `<Sequence>` are LOCAL.** Converting a global beat
  second to a scene cue is `local_f = global_s*fps − sequence_from`. Check every cue twice.
- Frame-0 rule: hook scene uses `warm` props (BigTitle/EqRow) and negative `at`s so highlights/
  stamps are already on at f0. Loop scene reverses the hook's punch-in (settle 1.06→1 vs grow
  1→1.06) so the video loops seamlessly.
- **A dissolve has THREE things to get right, and each fails differently.** (1) The fade windows
  must cover the same frames — fade the main scene out too slowly and both are readable at once;
  too quickly and neither is opaque, so the picture dips toward black. (2) The outgoing
  `<Sequence>` must not unmount before the incoming one is opaque, or you get the same dip even
  with correct curves. (3) Anything the outgoing scene has in the **top zone** (kicker, stat
  chip) must be `until`-ed off BEFORE the dissolve opens — the loop scene puts its title there,
  and a chip that is merely fading still reads straight through it. A ~12f dissolve of the
  *canvas* is good (the board morphs between two positions); a dissolve of two different text
  blocks is always mush. `lint-shots.mjs` checks all three.
- **A component with `at` but no `until` can never leave.** A second one at the same x/y then
  draws silently on top of the first. Kicker/Stamp/StatChip/MoveTag all take `until` — pass it
  whenever something else will later occupy that slot.
- **A HARD cut between two persistent-canvas scenes (not the final loop dissolve) needs the
  OPPOSITE discipline: zero overlap, not a matched fade.** short-16 needed to cut from the
  played-out game back to the original position for a "what if" comparison; the first attempt
  gave the outgoing scene a `fadeOut` ending a few frames after the incoming scene's `<Sequence>`
  already mounted, so for 24 frames both were rendering — later JSX paints on top, so the board
  looked fine (the fresh one occluded the stale one) but their top-zone Kickers, positioned at
  the same coordinates, visually stacked. Fix: give the outgoing scene NO fade at all and end its
  `<Sequence>` at the exact frame the next one starts — `mainEnd === nextStart`, nothing between.
  `lint-shots.mjs`'s crossfade rule generalizes to whichever scene sits immediately before
  `LoopScene`, so it does not assume a fixed name — a shot can have HookScene → MainScene →
  WhyScene → LoopScene, and only the Main→Why boundary is a hard cut; Why→Loop is the soft one.
- **Reveals inside a scene must be timed to when the VO actually names them, not spread evenly
  by index.** short-16's first WHY cut lit all 5 candidate squares within the first 4 seconds via
  `at: 12 + i*24`, while the narration didn't get to naming most of them until 8+ seconds later —
  everything popped at once, then sat there unexplained. Give each reveal its own `revealAt`
  computed from where that item's line actually starts, not a formula.
- Hooks longer than ~6s need continuous motion, not one settle. Let the punch-in keep drifting
  (`1.06→1.00` fast, then `→1.04` slowly) — word-by-word captions alone don't carry 12s.
- Safe areas: captions block centered ~y1500; nothing critical in bottom 340px / right 160px.
- Floating tags anchored to a canvas cell must be **clamped to the canvas edges** (a corner
  square's tag hangs off the frame otherwise) and must clear whatever sits above the canvas —
  a tag on the top row collides with the title/subtitle block, so drop the title's `y`.
- The stamp goes where the payoff ISN'T. Centre (y≈945) is right when the action is central;
  when the mate/answer is in a corner, put it in the empty half instead.

## Stage 3 — QA (do not skip, it catches real bugs every time)

```
python tools/check_beats.py       # board timelines must be LEGAL chess (see below)
cd remotion && npm run gen        # frames.mjs does NOT run gen-registry itself
node scripts/lint-shots.mjs       # static pass FIRST — free, and catches what eyes miss
node scripts/frames.mjs ShortNName 0,<beat-boundaries+hero-frames>,<mid-dissolve>,<last> --scale=0.5
```

**`check_beats.py` exists because an illegal move shipped in a finished video.** The
sidecar has every move machine-verified — and then the from/to squares get retyped by
hand into beats.json and again into the TSX. In short-16 that turned `Nxe5+` (from c6)
into a knight sliding e6→e5, which is not a knight move at all; Black simply had TWO
knights and it was never the same piece moving twice. `ChessBoard` slides whatever it is
handed, so nothing complained and it rendered perfectly. The check replays the timeline
through python-chess, and compares sidecar → beats.json → the TSX's own `MOVES` array,
because verifying the JSON proves nothing if the composition drifted from it.

Never retype squares off a SAN. Copy `from`/`to` out of the sidecar's `line`, and set
`board.startTurn` from the sidecar's FEN — half these positions have Black to move.

A short may legitimately open ON the sidecar's `puzzleFen` and skip its leading "setup"
ply (the opponent's move right before the puzzle starts) if that move isn't thematically
load-bearing — short-17 opened right after the sacrifice with the enabling move never
shown. `check_beats.py`'s sidecar cross-check does NOT assume both sequences start at
index 0; it finds where `beats.json`'s first move actually appears inside the sidecar's
verified line, then checks everything from there. If you add a NEW gap-tolerant check
here later, keep that shape — a rigid index-0 zip flags a legitimate creative choice as
a data-entry bug, which is its own kind of false alarm to chase down.

**Not every puzzle needs a fresh-mount WHY scene (short-16's pattern).** That was needed
specifically because WHY was explaining moves NOT taken, on a board that had already
played past the real position — reusing the persistent board would have shown stale
state. When WHY instead explains the position the board is ALREADY sitting in (the final
mate, why it's mate), just keep highlighting on the same persistent `MainScene`; a second
mount is unneeded ceremony (short-17/19/21/22 all do this). Check which case you're in
before reaching for the pattern.

**A puzzle can have MORE than one legal reply to the key move — verify this explicitly,
don't assume "forced."** Every earlier chess short had a single forced reply; short-18's
`Qxf6+` did not (Black had `Rxf6` or `Rg7`, both real). The script's first draft claimed
"the only way to block the check" anyway — copying the phrasing from puzzles where it
happened to be true — and it was false here. `len(list(board.legal_moves))` after the
key move tells you which case you're in before you write a single word of narration.

**If a WHY beat needs to show a second branch (a reply that wasn't played, verified
with `--engine` like short-18's `moment.json.alternatives`), give it its OWN scene with
a fresh full-size board — never an inset overlaid on the still-mounted main board.**
short-18's first cut drew a small second board on top of the main one before it had
unmounted, producing a visual mess, and separately mistyped BOTH of that branch's
squares from memory (`f8` instead of `c7` for which rook moves; `h6` instead of `f6`
for where the queen already stood) — the exact short-16 bug class, just living in a
place `check_beats.py` didn't look. It now recursively finds every `movesGlobalSec`
block anywhere in `beats.json`, not only the primary `board`, and replays each one for
legality — so record a secondary branch there too, even though it has no sidecar line
or fixed TSX array name to cross-check against; legality alone catches wrong squares.

**A "what if" WHY beat that needs no piece to actually move (a pin, an illegal capture)
should be drawn as an `Arrow`/highlight annotation only — never as a `BoardMove`.**
short-20's WHY explains "if the bishop captured here" without ever really capturing;
rendering that as an arrow + a "phạm luật" tag sidesteps the wrong-square risk entirely,
because there is no square pair for anyone to mistype in the first place.

**An annotation that references an earlier moment must point at a square that still
means something in the CURRENT frame, not the square valid when that moment happened.**
short-22's first WHY arrow pointed from the queen to h8 (accurate for the instant
`Nf5+` was played) but by the time WHY renders, the king has already moved to g8 —
so the arrow read as pointing at nothing. Point it at whatever stays meaningful: here,
the square the knight vacated (h6), not the king's old destination.

`lint-shots.mjs` encodes the transition bugs that shipped in short-1 and short-13 unnoticed:
two overlays sharing an x/y slot where the earlier one has no `until` OR where both have
one but the windows still overlap numerically (short-18's two Kickers both had `until`,
just pointed at times that overlapped — a boolean "has until" check missed it, so the rule
now compares the actual numbers); a main-scene fade window that doesn't match the loop's
fade-in; a `<Sequence>` that unmounts mid-crossfade; and top-zone overlays still up when the
dissolve opens. It resolves `at`/`until`/`from`/`durationInFrames` values that are named
constants or a `F(seconds)` helper (`const F = (s) => Math.round(s*30)`), not just literal
numbers — a first pass at the overlap rule defaulted anything non-numeric to 0/never and
manufactured false collisions across five older shots that were actually fine; unresolvable
expressions are excluded from comparison rather than guessed at. It exits 1, so it can gate
a batch render. Add a rule to it whenever a new defect class turns up — cheaper than
remembering, and running it against shots you didn't just touch keeps finding real bugs
(it caught two live ones, short-9 and short-15, that had shipped silently for weeks).
READ every PNG (phone scale). Checklist: frame 0 composed & thumbnail-grade · every reveal
synced to its beat · nothing covering the payoff element · kickers swap with the narration ·
captions clear of UI zones · loop frame ≈ frame 0.

**Sample the transitions, not just the beats.** Every defect that survived a QA pass so far
lived in a frame nobody dumped: two stat chips overlapping in the last 4 seconds, the loop
crossfade double-exposing text. Always include a frame INSIDE each dissolve and a frame in
the last second, on top of the beat boundaries and hero moments.

Fix, re-render frames, only then:

```
node scripts/render-all.mjs ShortNName --scale=1     # -> remotion/out/ShortNName.mp4
```

## Stage 4 — voice (two engines, word-synced captions either way)

```
python tools/gen_voice.py --beats shorts/short-N-<niche>/beats.json \
    --voice TX3LPaxmHKxFdv7VOQHJ --emit-ts remotion/src/shots/short-N/vo.gen.ts
```
- Per-line TTS with `/with-timestamps` → REAL per-word times (tempo-scaled, global) written
  into beats.json AND `vo.gen.ts`. The shot imports `{ VO } from './vo.gen'` — captions then
  highlight on the exact spoken word. Never estimate when a voice track exists.
- Clips are cached by text-hash: rewriting one line only re-bills that line.
- Voice: the examples use ElevenLabs premade "Liam" (`TX3LPaxmHKxFdv7VOQHJ`); swap in any voice
  (including your own clone) with the `--voice` flag + regen.
- Then re-render the composition (captions retimed) and mux — `--mux remotion/out/<Id>.mp4`
  writes `<Id>-voiced.mp4` for you.

### Vietnamese — `--engine vieneu`

```
python tools/gen_voice.py --beats shorts/short-N-<niche>/beats.json --engine vieneu \
    --emit-ts remotion/src/shots/short-N/vo.gen.ts        # default voice "Phạm Tuyên"
```
Local VieNeu-TTS (`pip install vieneu`) — no API key, no cost, and it shares the whole
ElevenLabs path for window fitting, assembly and writing timings back. Set `"lang": "vi"` in
beats.json. Rules that only apply here:

- **Every VO line needs ≥10 spoken syllables.** VieNeu drags on short utterances: under that
  it falls below ~3.5 syl/s and audibly stutters. Lowering `--temperature` makes it *worse*
  (measured 3.57 → 3.41 → 3.26 at t 0.8 / 0.5 / 0.3 on the same line); length is the only fix.
  The printed table's `syl/s` column flags anything under 3.6 as `SLOW?` — treat it as a bug
  and rewrite the line longer. Healthy band is 3.9–4.6.
- Word times are **estimated** from Vietnamese syllable weights, not aligned — captions land
  on the phrase, not the phoneme. Good enough; don't claim otherwise in notes.
- VieNeu's normalizer already speaks chess coordinates correctly (`f6` → "ép sáu", `a1` →
  "a một"). No `tts` override needed — and an override would desync the captions anyway,
  since the word map is built from the TTS text.
- Fonts must load the `vietnamese` subset (already on in `remotion/src/fonts.ts`) or every
  diacritic silently falls back to a system font mid-word.
- Vietnamese words are monosyllabic and narrow — pass `maxWords={5}` to `Captions`.
- Chess vocabulary as Vietnamese players actually say it: **chiếu hết** (checkmate — "chiếu
  bí" is a cờ tướng word), **chiếu đôi** (double check), **chiếu hết nghẹt thở** (smothered
  mate), chiếu hết **trong** N nước, thí Hậu, khống chế ô, ăn không (= for free), and
  piece-with-verb phrasing: "Mã nhảy c2", "Hậu xuống b1", "Vua sang g1".

## Stage 5 — SFX (the suggest-sfx machinery, shorts flavor)

Read `brand.md` §7 + `media/library/sfx/catalog.json`. Library-first; add generic recipes to
`palette.json` + `python tools/gen_sfx.py` only for genuine misses. Author
`shorts/short-N-<niche>/sfx-plan.json` (preview = the -voiced.mp4, out = output/short-N-sfx.mp4).

Shorts taste adaptations: **diegetic action sounds are the content** (piece thocks, digit
pops) and may exceed long-form density; decorative cues stay `optional: true`; layer the 2–3
hero moments (capture+stamp, carry flight+landing+chime). Cue times from EXACT landing frames:
`at_s = (move.at + move.dur + sequence_from) / fps`.

Two cues that earn their place in this format: a `whoosh-reverse` on any cut backwards in
time — without it the cut reads as a glitch rather than a rewind — and a sound that *is* the
idea rather than decorating it (`trap-snap` on a smothered mate; two staggered `whoosh-soft`
0.3s apart resolving into one `impact-soft` for a double check, so the ear hears TWO checks).

```
PYTHONIOENCODING=utf-8 python tools/mix_sfx.py shorts/short-N-<niche>/sfx-plan.json --print
PYTHONIOENCODING=utf-8 python tools/mix_sfx.py shorts/short-N-<niche>/sfx-plan.json
```
The mix is an AUDITION — the user's ear is the audit gate before anything is called final.
Update catalog `used_in` afterwards.

## Stage 6 — music (optional, per video)

Library beds in `media/library/music/` (gen_music.py to grow). Audition over the SFX mix:
`python tools/mix_music.py --all --base shorts/short-N-<niche>/output/short-N-sfx.mp4`
(or `--bed <id>`). Hard-ducked under voice.

## Done =

script.md + beats.json authored (facts verified against a citable source, id recorded in
`source`) · composition QA'd frame-by-frame INCLUDING the dissolves and the last second ·
rendered at scale 1 · voice generated (no `SLOW?` lines) with word-synced captions and muxed ·
SFX plan authored + audition mixed (~−15.5 LUFS, awaiting the user's ear) · library used_in
updated · IDEAS.md queue updated.

**When a fix lands in `lib/shorts.tsx`, QA a shot you did NOT touch.** Shared-kit changes hit
all 15 compositions; short-1 and short-7 are the cheap regression pair (dense chess canvas vs.
image-backed story with caption plates).
