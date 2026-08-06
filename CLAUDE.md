# CLAUDE.md — claude-faceless-shorts-creator

A **faceless-shorts factory** driven by Claude Code. Three production tracks, one repo — the
right skill is picked automatically from the request:

| The user asks for… | Skill | Pixels come from | Projects live in |
|---|---|---|---|
| "make a short about X" (default) | `/make-short` | 100% TSX (Remotion animation) | `shorts/short-N-<niche>/[<short>/]` |
| "make an AI video short", "blue-man video" | `/make-ai-short` | a fal video model (locked recurring character) | `ai-shorts/<series>/` |
| "vox style / documentary / explainer short" | `/make-vox` | layered paper-collage (AI images + cutouts) | `vox-shorts/vox-N-<topic>/` |

All three share the same backbone: a `beats.json` contract, ElevenLabs voice with word-exact
captions (`gen_voice.py`), frame-by-frame QA at phone scale, library-first SFX (`/suggest-sfx`),
optional music bed, seamless frame-0==last-frame loops, no CTA outros. TSX crash rules live in
`/vidtsx-2d-generator`.

## Layout

```
tools/            Python tools: gen_voice, gen_sfx, gen_music, mix_sfx, mix_music, gen_chords,
                  gen_image, gen_clip, bakeoff_clip, cutout, capture_web, pick_puzzle
data/             downloaded source datasets (gitignored) — e.g. the Lichess puzzle db
remotion/         the Remotion project — src/lib/ (shared + niche kits incl. collage.tsx),
                  src/shots/{short-N, ai-N, vox-N}/
media/            Remotion's public root: library/ (reusable: sfx, music, logos)
                  + projects/<proj>/ (media for ONE video — incl. committed AI clips & layers)
shorts/           TSX shorts: script.md, beats.json, sfx-plan.json each
ai-shorts/        generative shorts: + character.json (LOCKED reference), shot sidecars, IDEAS.md
vox-shorts/       collage shorts: + DESIGN.md (the visual language — read before any vox work)
brand.md          the style contract every skill reads (palette, motion, safe areas, SFX taste)
IDEAS.md          the TSX-shorts idea bank + niche ranking
.claude/skills/   make-short, make-ai-short, make-vox, vidtsx-2d-generator, suggest-sfx
```

## Conventions (hard rules)

- **Run everything from the repo root.** Tools resolve engine paths (media/library, catalogs)
  against their own location, but project paths (`shorts/...`) against the CWD.
- **Python:** any Python 3.10+ — the core pipeline is stdlib-only. Only vox layer production
  needs extras: `pip install pillow rembg` (cutout.py) and `pip install playwright &&
  playwright install chromium` (capture_web.py). `ffmpeg`/`ffprobe` and `node`/`npx` on PATH.
- **API keys** live in `.env` at the repo root (copy `.env.example`). Never commit `.env`.
  ELEVENLABS_API_KEY = voice/SFX/music · FAL_KEY = AI clips + images · GEMINI_API_KEY = images.
- **Registry is generated:** after adding/renaming a shot, `cd remotion && npm run gen`
  (frames.mjs/render-all.mjs do NOT run it themselves).
- **Media rules:** `media/library/` is for CROSS-VIDEO reusable assets only (each with a
  catalog). Anything generated FOR ONE video (story frames, AI clips, collage layers) goes in
  `media/projects/<proj>/`, referenced as `staticFile('projects/<proj>/x')`. Reuse before you
  generate — check the catalogs first.
- **Committed vs gitignored media:** AI-generated clips and collage layers in
  `media/projects/` ARE committed (paid, non-reproducible pixels). `*/voice/` and `*/output/`
  are gitignored everywhere (regenerable); `ai-shorts/*/shots/*.mp4` working copies too — the
  canonical clip lives in `media/projects/<name>/`.
- **Costs (ai-shorts only):** state the derived generation cost BEFORE spending it, and never
  regenerate a locked character from text (see /make-ai-short's iron rules).
- **QA is not optional:** render frames at phone scale and READ them before any full render.
  For chess shorts also run `python tools/check_beats.py` — it replays EVERY board timeline
  in the file (the primary board plus any secondary "what if" branch) through python-chess
  and cross-checks sidecar → beats.json → the TSX's MOVES array. An illegal move once shipped
  in a finished video because the squares were retyped by hand — twice, once on the main
  board and once on a hand-drawn alternate branch check_beats didn't originally look inside.
- **Vietnamese shorts:** voice with `gen_voice.py --engine vieneu` (local VieNeu-TTS, default
  voice "Phạm Tuyên" — no API key, no cost, but word times are ESTIMATED, not aligned).
  Set `"lang": "vi"` in beats.json. Vietnamese text needs the `vietnamese` font subset
  (already on in `remotion/src/fonts.ts`) or every diacritic falls back to a system font.
- **Never invent a chess position.** Mine one with `tools/pick_puzzle.py` (Lichess puzzle db,
  CC0) — it emits a `puzzle.json` sidecar with every move validated by python-chess, plus
  the plays/rating that justify the hook. Cite the puzzle id in the short's `source` block.
  At scale use `--batch N --tier A` to plan `shorts/short-1-chess/queue.json` (theme rotation, no repeats
  ever) and `--next` to pull the following one; `--queue-status` shows built/mined/pending.
- **Two chess tracks.** `pick_puzzle.py` = evergreen anonymous puzzles (payoff: a CHECKMATE
  stamp). `tools/pick_moment.py` = today's broadcast games, real names/Elo/clock (payoff: the
  `EvalBar` collapsing — elite players resign, they are never mated). Lichess broadcast PGNs
  carry per-move Stockfish evals and clocks, so neither track needs a local engine.
