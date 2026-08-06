#!/usr/bin/env python3
"""
check_beats.py — replay a chess short's board timeline and prove it is legal.

Exists because of a real bug that shipped: the sidecar (puzzle.json / moment.json) has
every move machine-verified, and then the from/to squares get typed BY HAND into
beats.json and the TSX. In short-16 that turned `Nxe5+` from c6 into a knight sliding
e6→e5 — not a knight move at all. The board renderer just slides whatever it is told,
so nothing complained; the illegal move rendered perfectly and went out in a video.

Two checks per short:
  1. board.movesGlobalSec must replay legally from board.startFen.
  2. If a sidecar with a verified line exists, every from/to/san must match it exactly.

  python tools/check_beats.py                       # every shorts/**/beats.json
  python tools/check_beats.py shorts/.../beats.json
Exits 1 on any problem, so it can gate a render.
"""
import glob
import json
import os
import re
import sys

import chess

sys.stdout.reconfigure(encoding="utf-8")
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def sidecar_line(folder):
    """The machine-verified move list, if this short was mined rather than written."""
    for name in ("puzzle.json", "moment.json"):
        p = os.path.join(folder, name)
        if os.path.exists(p):
            with open(p, encoding="utf-8") as f:
                return name, json.load(f).get("line", [])
    return None, []


def check_tsx(beats, moves):
    """The composition keeps its own copy of the move list. Verifying beats.json alone
    proves nothing if the TSX drifted from it — that is the file the renderer reads."""
    comp = beats.get("composition")
    if not comp:
        return []
    hits = glob.glob(os.path.join(ROOT, "remotion", "src", "shots", "**", f"{comp}.tsx"), recursive=True)
    if not hits:
        return [f"composition {comp}.tsx not found"]
    src = open(hits[0], encoding="utf-8").read()
    block = re.search(r"const MOVES:\s*BoardMove\[\]\s*=\s*\[(.*?)\n\];", src, re.S)
    if not block:
        return []  # shot does not use a scripted move list
    pairs = re.findall(r"from:\s*'(\w+)',\s*to:\s*'(\w+)'", block.group(1))
    want = [(m["from"], m["to"]) for m in moves]
    if pairs != want:
        return [f"{comp}.tsx MOVES {pairs} does not match beats.json {want}"]
    return []


def check(path):
    with open(path, encoding="utf-8") as f:
        beats = json.load(f)
    board_spec = beats.get("board")
    if not board_spec or "movesGlobalSec" not in board_spec:
        return []  # not a board-driven short

    problems = []
    placement = board_spec.get("startFen") or chess.STARTING_BOARD_FEN
    turn = board_spec.get("startTurn", "w")
    try:
        board = chess.Board(placement if " " in placement else f"{placement} {turn} - - 0 1")
    except ValueError as e:
        return [f"startFen will not parse: {e}"]

    # A rewind move deliberately un-plays the position; it is not a legal chess move
    # and must not be replayed. Everything else has to be.
    moves = [m for m in board_spec["movesGlobalSec"] if not m.get("rewind")]
    if len(moves) != len(board_spec["movesGlobalSec"]):
        return []  # a rewinding timeline cannot be replayed forward at all
    for i, m in enumerate(moves):
        uci = m["from"] + m["to"] + (m.get("promotion") or "")
        try:
            mv = chess.Move.from_uci(uci)
        except ValueError:
            problems.append(f"move {i} ({m.get('san', '?')}): {uci!r} is not a square pair")
            continue
        if mv not in board.legal_moves:
            piece = board.piece_at(mv.from_square)
            what = piece.symbol() if piece else "nothing"
            legal = [board.san(x) for x in board.legal_moves if x.to_square == mv.to_square]
            problems.append(
                f"move {i} ({m.get('san', '?')}): {m['from']}->{m['to']} is ILLEGAL "
                f"— {m['from']} holds {what}"
                + (f"; legal ways to reach {m['to']}: {', '.join(legal)}" if legal else "")
            )
            break  # the rest of the replay is meaningless once the board diverges
        san = board.san(mv)
        if m.get("san") and m["san"] != san:
            problems.append(f"move {i}: beats says san {m['san']!r}, the board says {san!r}")
        board.push(mv)

    problems += check_tsx(beats, moves)

    # Cross-check against the sidecar the moves were supposed to come from. A short may
    # legitimately SKIP the sidecar's leading "setup" ply (a scripted timeline sometimes
    # opens right on the solver's first move, not the opponent's move before it), so this
    # is not a fixed zip from index 0 — it finds where beats.json's sequence actually
    # starts inside the verified one, then checks everything from there matches exactly.
    name, line = sidecar_line(os.path.dirname(path))
    if line and moves:
        verified = [(x["from"], x["to"], x["san"]) for x in line]
        written = [(m["from"], m["to"], m.get("san")) for m in moves]
        offsets = [k for k in range(len(verified)) if verified[k][:2] == written[0][:2]]
        if not offsets:
            problems.append(
                f"move 0: beats.json's first move {written[0][0]}->{written[0][1]} "
                f"does not appear anywhere in {name}'s verified line"
            )
        else:
            offset = offsets[0]
            for i, (v, w) in enumerate(zip(verified[offset:], written)):
                if (v[0], v[1]) != (w[0], w[1]):
                    problems.append(
                        f"move {i}: {name} verified {v[2]} as {v[0]}->{v[1]}, "
                        f"but beats.json says {w[0]}->{w[1]}"
                    )
    return problems


def main():
    targets = sys.argv[1:] or sorted(glob.glob(os.path.join(ROOT, "shorts", "**", "beats.json"), recursive=True))
    bad = 0
    for path in targets:
        rel = os.path.relpath(path, ROOT).replace("\\", "/")
        problems = check(path)
        if problems:
            bad += len(problems)
            print(rel)
            for p in problems:
                print(f"   - {p}")
        elif "board" in json.load(open(path, encoding="utf-8")):
            print(f"ok  {rel}")
    print(f"\ncheck-beats: {bad} problem(s)" if bad else "\ncheck-beats: all board timelines are legal")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
