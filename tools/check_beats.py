#!/usr/bin/env python3
"""
check_beats.py — replay a chess short's board timeline and prove it is legal.

Exists because of a real bug that shipped: the sidecar (puzzle.json / moment.json) has
every move machine-verified, and then the from/to squares get typed BY HAND into
beats.json and the TSX. In short-16 that turned `Nxe5+` from c6 into a knight sliding
e6→e5 — not a knight move at all. The board renderer just slides whatever it is told,
so nothing complained; the illegal move rendered perfectly and went out in a video.

Checks per short:
  1. board.movesGlobalSec must replay legally from board.startFen.
  2. If a sidecar with a verified line exists, every from/to/san must match it exactly.
  3. Every OTHER movesGlobalSec-bearing block anywhere in beats.json (a "what if" branch
     the TSX shows on a second board, e.g. short-18's altBranchVerified) is ALSO replayed
     for legality — just not cross-checked against the TSX or a sidecar, since those two
     only know the one fixed convention (MOVES / puzzle.json's line). This exists because
     short-18 shipped exactly this gap: its alt-branch queen move used the piece's square
     from BEFORE an earlier move instead of after, and nothing checked it because it lived
     only in the TSX with no beats.json counterpart to validate against.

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


def replay_legal(board_spec, label):
    """Replay one movesGlobalSec list from its own startFen and report every illegal
    or misdescribed move. Shared by the primary board and any secondary 'what if'
    branch — a wrong square is a wrong square regardless of which board it is on."""
    problems = []
    placement = board_spec.get("startFen") or chess.STARTING_BOARD_FEN
    turn = board_spec.get("startTurn", "w")
    try:
        board = chess.Board(placement if " " in placement else f"{placement} {turn} - - 0 1")
    except ValueError as e:
        return [f"{label}: startFen will not parse: {e}"], []

    # A rewind move deliberately un-plays the position; it is not a legal chess move
    # and must not be replayed, and the whole "linear move list" concept breaks down
    # once one exists — moves=None tells the caller to skip check_tsx too, not just
    # this replay (an earlier refactor lost that and made check_tsx compare the TSX's
    # real array against an artificially emptied list, which is not a real mismatch).
    moves = [m for m in board_spec["movesGlobalSec"] if not m.get("rewind")]
    if len(moves) != len(board_spec["movesGlobalSec"]):
        return [], None
    for i, m in enumerate(moves):
        uci = m["from"] + m["to"] + (m.get("promotion") or "")
        try:
            mv = chess.Move.from_uci(uci)
        except ValueError:
            problems.append(f"{label} move {i} ({m.get('san', '?')}): {uci!r} is not a square pair")
            continue
        if mv not in board.legal_moves:
            piece = board.piece_at(mv.from_square)
            what = piece.symbol() if piece else "nothing"
            legal = [board.san(x) for x in board.legal_moves if x.to_square == mv.to_square]
            problems.append(
                f"{label} move {i} ({m.get('san', '?')}): {m['from']}->{m['to']} is ILLEGAL "
                f"— {m['from']} holds {what}"
                + (f"; legal ways to reach {m['to']}: {', '.join(legal)}" if legal else "")
            )
            break  # the rest of the replay is meaningless once the board diverges
        san = board.san(mv)
        if m.get("san") and m["san"] != san:
            problems.append(f"{label} move {i}: beats says san {m['san']!r}, the board says {san!r}")
        board.push(mv)
    return problems, moves


def find_move_boards(obj, path="board"):
    """Every dict anywhere in beats.json that carries its own movesGlobalSec — the
    primary board plus any secondary 'what if' branch (e.g. altBranchVerified)."""
    out = []
    if isinstance(obj, dict):
        if "movesGlobalSec" in obj:
            out.append((path, obj))
        for k, v in obj.items():
            out.extend(find_move_boards(v, f"{path}.{k}" if path else k))
    elif isinstance(obj, list):
        for i, v in enumerate(obj):
            out.extend(find_move_boards(v, f"{path}[{i}]"))
    return out


def check(path):
    with open(path, encoding="utf-8") as f:
        beats = json.load(f)
    board_spec = beats.get("board")
    if not board_spec or "movesGlobalSec" not in board_spec:
        return []  # not a board-driven short

    problems, moves = replay_legal(board_spec, "primary")
    if moves is None:
        return problems  # a rewinding timeline: nothing downstream can compare against it

    problems += check_tsx(beats, moves)

    # Any OTHER move timeline in the file (a hypothetical branch on a second board) is
    # only checked for legality — it has no sidecar line or a fixed TSX array name to
    # cross-reference, but "is this even a legal move" already catches the real bug.
    for label, spec in find_move_boards(beats):
        if spec is board_spec:
            continue
        alt_problems, _ = replay_legal(spec, label)
        problems += alt_problems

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
