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

Needs: pip install zstandard chess
"""
import argparse
import csv
import io
import json
import math
import os
import sys

import chess
import zstandard

sys.stdout.reconfigure(encoding="utf-8")  # Vietnamese piece names vs the Windows cp1252 console

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB = os.path.join(ROOT, "data", "lichess_db_puzzle.csv.zst")

# Themes that read well in 40 seconds: a visible, nameable pattern with a punchline.
# Quiet positional squeezes ("advantage", "endgame") do not survive a vertical short.
SPECTACLE = {
    "smotheredMate", "backRankMate", "doubleCheck", "sacrifice", "queenSacrifice",
    "arabianMate", "bodenMate", "anastasiaMate", "hookMate", "dovetailMate",
    "fork", "skewer", "discoveredAttack", "deflection", "attraction", "clearance",
    "interference", "xRayAttack", "mateIn2", "mateIn3",
}

# Vietnamese piece names for narration.
VI_PIECE = {chess.PAWN: "Tốt", chess.KNIGHT: "Mã", chess.BISHOP: "Tượng",
            chess.ROOK: "Xe", chess.QUEEN: "Hậu", chess.KING: "Vua"}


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
        san = board.san(mv)
        board.push(mv)
        vi = f"{VI_PIECE[piece.piece_type]} {'ăn' if capture else 'tới'} {chess.square_name(mv.to_square)}"
        out.append({
            "ply": i,
            "uci": uci,
            "san": san,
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
    args = ap.parse_args()

    if not os.path.exists(args.db):
        sys.exit(f"puzzle db not found: {args.db}\n"
                 "  curl -L -o data/lichess_db_puzzle.csv.zst https://database.lichess.org/lichess_db_puzzle.csv.zst")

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
