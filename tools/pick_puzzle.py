#!/usr/bin/env python3
"""
pick_puzzle.py — mine the Lichess puzzle database for shorts-worthy positions.

The Lichess puzzle CSV (CC0, ~5M rows) already carries what a short needs: a tactical
theme, a difficulty rating, and — crucially — Popularity + NbPlays, i.e. a hook that
hundreds of thousands of players already voted on. This scans it, filters to positions
that fit the 42s quiz format, and emits a puzzle.json a short can be built from.

Row shape (Lichess): PuzzleId,FEN,Moves,Rating,RatingDeviation,Popularity,NbPlays,
Themes,GameUrl,OpeningTags,DailyDate

Move convention: FEN is the position BEFORE the opponent's move. Moves[0] is that
move (the setup/blunder); the solver plays Moves[1], Moves[3], ... This maps straight
onto the short-1 arc: setup -> "pause, find it" -> punish.

Usage:
  python tools/pick_puzzle.py --list                        # top candidates
  python tools/pick_puzzle.py --list --themes smotheredMate
  python tools/pick_puzzle.py --id 00008 --emit shorts/short-13-chess/puzzle.json

At channel scale you do not pick one at a time — you plan a queue:
  python tools/pick_puzzle.py --batch 60 --tier A           # fill the queue, best first
  python tools/pick_puzzle.py --queue-status                # what is planned vs built
  python tools/pick_puzzle.py --next --emit shorts/short-15-fork/puzzle.json

The queue (shorts/queue.json) carries each pick's full row, so --next never re-reads the
300MB database. Nothing is ever picked twice: every shorts/*/puzzle.json already on disk
counts as used, and so does everything already queued.

Needs: pip install zstandard chess
"""
import argparse
import csv
import glob
import io
import json
import math
import os
import sys
from collections import Counter

import chess
import zstandard

sys.stdout.reconfigure(encoding="utf-8")  # Vietnamese piece names vs the Windows cp1252 console

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB = os.path.join(ROOT, "data", "lichess_db_puzzle.csv.zst")

# Themes that read well in 40 seconds: a visible, nameable pattern with a punchline.
# Quiet positional squeezes ("advantage", "endgame") do not survive a vertical short.
SPECTACLE = {
    # named mating patterns — the rarest and most watchable
    "smotheredMate", "backRankMate", "arabianMate", "bodenMate", "anastasiaMate",
    "hookMate", "dovetailMate", "doubleBishopMate", "vukovicMate", "killBoxMate",
    "pillsburysMate",
    # spectacular mechanics
    "doubleCheck", "sacrifice", "queenSacrifice", "underPromotion", "zugzwang",
    "quietMove", "intermezzo", "trappedPiece",
    # classic tactics
    "fork", "skewer", "discoveredAttack", "deflection", "attraction", "clearance",
    "interference", "xRayAttack",
    # generic fallbacks — always present, so they must rank LAST as a primary theme
    "mateIn2", "mateIn3",
}

# Vietnamese piece names for narration.
VI_PIECE = {chess.PAWN: "Tốt", chess.KNIGHT: "Mã", chess.BISHOP: "Tượng",
            chess.ROOK: "Xe", chess.QUEEN: "Hậu", chess.KING: "Vua"}

# The chess niche folder holds one subfolder per video plus the shared plan. Other
# niches (math, algo…) will grow the same way once they have more than one video.
NICHE = os.path.join(ROOT, "shorts", "short-1-chess")
QUEUE = os.path.join(NICHE, "queue.json")

# Quality tiers, measured against the 2026-08 dump (candidates = spectacle theme, <=5 plies):
#   A     261   B  29,535   C  139,112   D  475,175
# Supply is never the constraint at channel scale; repetition is. Open on A.
TIERS = {
    "A": dict(min_pop=90, min_plays=50000),
    "B": dict(min_pop=90, min_plays=20000),
    "C": dict(min_pop=85, min_plays=5000),
    "D": dict(min_pop=80, min_plays=1000),
}


def rows(path=DB):
    """Stream-decode the zstd CSV; the file is ~300MB compressed, never load it whole."""
    with open(path, "rb") as f:
        reader = zstandard.ZstdDecompressor().stream_reader(f)
        yield from csv.DictReader(io.TextIOWrapper(reader, encoding="utf-8"))


def score(r):
    """Rank by crowd validation: popularity weighted by how many people actually played it."""
    return int(r["Popularity"]) * math.log10(max(10, int(r["NbPlays"])))


def keep(r, themes, min_pop, min_plays, rating_lo, rating_hi, max_plies):
    t = set(r["Themes"].split())
    if themes and not (t & themes):
        return False
    if not themes and not (t & SPECTACLE):
        return False
    if int(r["Popularity"]) < min_pop or int(r["NbPlays"]) < min_plays:
        return False
    if not rating_lo <= int(r["Rating"]) <= rating_hi:
        return False
    # Moves[0] is the opponent's setup move, so a 3-4 ply puzzle = 1-2 solver moves.
    return len(r["Moves"].split()) <= max_plies


def describe(fen, uci_moves):
    """Replay the line with python-chess -> SAN + Vietnamese phrasing + per-move flags.

    Also validates every move against the rules, so a malformed row can never reach
    the board renderer as a silently wrong position."""
    board = chess.Board(fen)
    out = []
    for i, uci in enumerate(uci_moves):
        mv = chess.Move.from_uci(uci)
        if mv not in board.legal_moves:
            sys.exit(f"illegal move {uci} at ply {i} in {fen}")
        piece = board.piece_at(mv.from_square)
        capture = board.is_capture(mv)
        castle = board.is_kingside_castling(mv) or board.is_queenside_castling(mv)
        kingside = board.is_kingside_castling(mv)
        ep = board.is_en_passant(mv)
        san = board.san(mv)
        board.push(mv)
        sq = chess.square_name(mv.to_square)
        # The special moves ARE the hook in some puzzles (underPromotion especially),
        # so they must survive into the narration instead of reading as a quiet move.
        if castle:
            vi = "Nhập thành gần" if kingside else "Nhập thành xa"
        elif mv.promotion:
            vi = f"Tốt phong {VI_PIECE[mv.promotion]} ở {sq}"
        elif ep:
            vi = f"Tốt bắt tốt qua đường ở {sq}"
        else:
            vi = f"{VI_PIECE[piece.piece_type]} {'ăn' if capture else 'tới'} {sq}"
        out.append({
            "ply": i,
            "uci": uci,
            "san": san,
            "promotion": VI_PIECE[mv.promotion] if mv.promotion else None,
            "castle": ("kingside" if kingside else "queenside") if castle else None,
            "from": chess.square_name(mv.from_square),
            "to": chess.square_name(mv.to_square),
            "piece": ("w" if piece.color else "b") + piece.symbol().upper(),
            "capture": capture,
            "check": board.is_check(),
            "mate": board.is_checkmate(),
            "vi": vi,
            # whose move: ply 0 is the opponent's setup, odd plies are the solver's
            "actor": "setup" if i == 0 else ("solver" if i % 2 else "reply"),
        })
    return out, board.fen()


def emit(r, path):
    moves = r["Moves"].split()
    line, final_fen = describe(r["FEN"], moves)
    solver = chess.Board(r["FEN"])
    solver.push(chess.Move.from_uci(moves[0]))
    data = {
        "puzzleId": r["PuzzleId"],
        "source": f"https://lichess.org/training/{r['PuzzleId']}",
        "gameUrl": r["GameUrl"],
        "license": "Lichess puzzle database (CC0)",
        "rating": int(r["Rating"]),
        "popularity": int(r["Popularity"]),
        "plays": int(r["NbPlays"]),
        "themes": r["Themes"].split(),
        "openingTags": r["OpeningTags"].split() if r["OpeningTags"] else [],
        # startFen = position the video opens on (before the opponent's setup move)
        "startFen": r["FEN"],
        # puzzleFen = the position the viewer is asked to solve
        "puzzleFen": solver.fen(),
        "finalFen": final_fen,
        # side the viewer plays, and therefore the board orientation
        "solverColor": "white" if solver.turn == chess.WHITE else "black",
        "flip": solver.turn == chess.BLACK,
        "line": line,
    }
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    print(f"puzzle -> {path}")
    print(f"  {r['PuzzleId']}  rating {r['Rating']}  pop {r['Popularity']}  plays {r['NbPlays']}")
    print(f"  themes: {r['Themes']}")
    print(f"  solver plays {data['solverColor']}, board flip={data['flip']}")
    for m in line:
        print(f"    {m['ply']} {m['actor']:6s} {m['san']:8s} {m['vi']}"
              + ("  MATE" if m["mate"] else "  +" if m["check"] else ""))


# =============================================================================
# BATCH PLANNING — the part that makes a channel, not a video
# =============================================================================
def load_queue():
    if not os.path.exists(QUEUE):
        return {"picks": []}
    with open(QUEUE, encoding="utf-8") as f:
        return json.load(f)


def built_ids():
    """Puzzle ids already claimed by a short folder, mapped to (folder, stage). Derived
    from disk, never a second ledger to keep in sync — every short carries its own
    puzzle.json. A folder with only puzzle.json is mined, not built; either way its
    puzzle is spent and must never be picked again."""
    out = {}
    for p in glob.glob(os.path.join(ROOT, "shorts", "**", "puzzle.json"), recursive=True):
        folder = os.path.dirname(p)
        try:
            with open(p, encoding="utf-8") as f:
                pid = json.load(f)["puzzleId"]
        except (json.JSONDecodeError, KeyError):
            continue
        stage = "built" if os.path.exists(os.path.join(folder, "beats.json")) else "mined"
        out[pid] = (os.path.basename(folder), stage)
    return out


def primary_theme(themes, rarity):
    """The theme a viewer would name the video after — the RAREST spectacle theme present.
    'mate mateIn2 middlegame sacrifice short smotheredMate' is a smothered mate, not a
    mate-in-2, and quota'ing on the rare one is what keeps a 1000-video channel varied."""
    present = [t for t in themes if t in SPECTACLE]
    return min(present, key=lambda t: rarity.get(t, 0)) if present else "other"


def plan(args, used):
    """One pass over the db, then a greedy fill that never repeats a primary theme within
    --theme-gap picks. Keeps only a bounded number of candidates per theme, so peak memory
    does not depend on how loose the tier is."""
    tier = TIERS[args.tier]
    keep_per_theme = max(200, args.batch * 5)
    pool, rarity = {}, Counter()

    for n, r in enumerate(rows(args.db)):
        if r["PuzzleId"] in used:
            continue
        if not keep(r, set(args.themes), tier["min_pop"], tier["min_plays"],
                    args.rating_lo, args.rating_hi, args.max_plies):
            continue
        themes = r["Themes"].split()
        for t in themes:
            if t in SPECTACLE:
                rarity[t] += 1
        # bucket by every spectacle theme; the primary is resolved after rarity is known
        for t in themes:
            if t not in SPECTACLE:
                continue
            b = pool.setdefault(t, [])
            b.append((score(r), r))
            if len(b) > keep_per_theme * 2:
                b.sort(key=lambda x: -x[0])
                del b[keep_per_theme:]
        if n % 1000000 == 0 and n:
            print(f"  ...{n // 1000}k rows scanned", file=sys.stderr)

    # collapse buckets to one entry per puzzle, keyed by its primary (rarest) theme
    best = {}
    for bucket in pool.values():
        for s, r in bucket:
            best[r["PuzzleId"]] = (s, r, primary_theme(r["Themes"].split(), rarity))
    ranked = sorted(best.values(), key=lambda x: -x[0])

    return fill(ranked, args.batch, args.theme_gap), rarity


def fill(ranked, batch, theme_gap):
    """Greedy pick down a score-sorted list, skipping anything whose primary theme
    appeared in the last `theme_gap` picks and retrying it on the next sweep.
    Entries are (score, row, primary_theme)."""
    picks, recent, deferred = [], [], []
    while len(picks) < batch and (ranked or deferred):
        progressed = False
        for entry in ranked:
            if len(picks) >= batch:
                deferred.append(entry)
                continue
            if entry[2] in recent[-theme_gap:]:
                deferred.append(entry)
                continue
            picks.append(entry)
            recent.append(entry[2])
            progressed = True
        ranked, deferred = deferred, []
        if not progressed:  # not enough distinct themes left to honour the gap
            print(f"  (theme-gap {theme_gap} exhausted after {len(picks)} picks)", file=sys.stderr)
            break
    return picks


def do_batch(args):
    q = load_queue()
    used = set(built_ids()) | {p["puzzleId"] for p in q["picks"]}
    print(f"already used: {len(used)} ({len(built_ids())} built, {len(q['picks'])} queued)")
    picks, rarity = plan(args, used)

    for s, r, pt in picks:
        q["picks"].append({
            "puzzleId": r["PuzzleId"], "primaryTheme": pt, "tier": args.tier,
            "rating": int(r["Rating"]), "popularity": int(r["Popularity"]),
            "plays": int(r["NbPlays"]), "themes": r["Themes"].split(),
            "row": {k: r[k] for k in ("PuzzleId", "FEN", "Moves", "Rating", "RatingDeviation",
                                      "Popularity", "NbPlays", "Themes", "GameUrl", "OpeningTags")},
        })
    os.makedirs(os.path.dirname(QUEUE), exist_ok=True)
    with open(QUEUE, "w", encoding="utf-8") as f:
        json.dump(q, f, ensure_ascii=False, indent=1)

    print(f"\nqueued {len(picks)} new pick(s) -> {os.path.relpath(QUEUE, ROOT)}\n")
    print(f"{'#':>3s} {'id':8s} {'rate':>5s} {'plays':>8s}  primary theme")
    for i, (_s, r, pt) in enumerate(picks, 1):
        print(f"{i:3d} {r['PuzzleId']:8s} {r['Rating']:>5s} {r['NbPlays']:>8s}  {pt}")
    spread = Counter(pt for _s, _r, pt in picks)
    print("\ntheme spread in this batch: " + ", ".join(f"{t}×{n}" for t, n in spread.most_common()))


def do_queue_status():
    q, done = load_queue(), built_ids()
    pending = [p for p in q["picks"] if p["puzzleId"] not in done]
    stages = Counter(stage for _f, stage in done.values())
    print(f"built: {stages['built']}   mined (no beats.json yet): {stages['mined']}   "
          f"queued: {len(q['picks'])}   pending: {len(pending)}")
    for pid, (folder, stage) in sorted(done.items(), key=lambda kv: kv[1][0]):
        print(f"  {stage:8s} {pid:8s}  {folder}")
    for p in pending[:20]:
        print(f"  pending  {p['puzzleId']:8s}  {p['primaryTheme']}  (tier {p['tier']}, {p['plays']:,} plays)")
    if len(pending) > 20:
        print(f"  … and {len(pending) - 20} more")
    if not pending:
        print("\nqueue empty — run --batch N to plan more")


def do_next(args):
    q, done = load_queue(), built_ids()
    pending = [p for p in q["picks"] if p["puzzleId"] not in done]
    if not pending:
        sys.exit("queue has nothing pending — run --batch N first")
    p = pending[0]
    print(f"next up: {p['puzzleId']}  ({p['primaryTheme']}, tier {p['tier']}, {p['plays']:,} plays)")
    emit(p["row"], args.emit or f"shorts/{p['puzzleId']}-puzzle.json")
    print(f"\n{len(pending) - 1} pick(s) still pending")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--db", default=DB)
    ap.add_argument("--id", help="emit this exact PuzzleId")
    ap.add_argument("--list", action="store_true")
    ap.add_argument("--emit", help="write puzzle.json here")
    ap.add_argument("--themes", nargs="*", default=[], help="require any of these themes")
    ap.add_argument("--top", type=int, default=25)
    ap.add_argument("--min-pop", type=int, default=90)
    ap.add_argument("--min-plays", type=int, default=20000)
    ap.add_argument("--rating-lo", type=int, default=1200)
    ap.add_argument("--rating-hi", type=int, default=2200)
    ap.add_argument("--max-plies", type=int, default=5)
    # batch planning
    ap.add_argument("--batch", type=int, help="plan N picks into the queue, best first")
    ap.add_argument("--tier", choices=sorted(TIERS), default="B", help="quality bar (see TIERS)")
    ap.add_argument("--theme-gap", type=int, default=7,
                    help="minimum picks between two videos with the same primary theme")
    ap.add_argument("--queue-status", action="store_true")
    ap.add_argument("--next", action="store_true", help="emit the first pending queue pick")
    args = ap.parse_args()

    if args.queue_status:
        return do_queue_status()
    if args.next:
        return do_next(args)  # reads the queue, never touches the db

    if not os.path.exists(args.db):
        sys.exit(f"puzzle db not found: {args.db}\n"
                 "  curl -L -o data/lichess_db_puzzle.csv.zst https://database.lichess.org/lichess_db_puzzle.csv.zst")

    if args.batch:
        return do_batch(args)

    if args.id:
        for r in rows(args.db):
            if r["PuzzleId"] == args.id:
                emit(r, args.emit or f"shorts/{args.id}-puzzle.json")
                return
        sys.exit(f"puzzle {args.id} not found")

    themes = set(args.themes)
    best = []
    for n, r in enumerate(rows(args.db)):
        if keep(r, themes, args.min_pop, args.min_plays, args.rating_lo, args.rating_hi, args.max_plies):
            best.append((score(r), r))
        if n % 500000 == 0 and n:
            print(f"  ...{n // 1000}k rows, {len(best)} candidates", file=sys.stderr)
    best.sort(key=lambda x: -x[0])
    best = best[: args.top]

    print(f"{'id':8s} {'rate':>5s} {'pop':>4s} {'plays':>8s}  themes")
    for _s, r in best:
        print(f"{r['PuzzleId']:8s} {r['Rating']:>5s} {r['Popularity']:>4s} {r['NbPlays']:>8s}  {r['Themes']}")

    if args.emit and best:
        emit(best[0][1], args.emit)


if __name__ == "__main__":
    main()
