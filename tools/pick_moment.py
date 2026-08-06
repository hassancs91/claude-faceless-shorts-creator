#!/usr/bin/env python3
"""
pick_moment.py — mine TODAY's elite games for the one moment worth a short.

The daily-fresh companion to pick_puzzle.py. Where that track is an anonymous puzzle
("you solve it"), this one is news: named players, their Elo, the tournament, the date,
and the clock they had left. That authority is the hook a puzzle can never have.

The whole "which move matters" problem is already solved by the source. A Lichess
broadcast PGN carries a Stockfish eval AND the clock on every single move:

    8. Bxf6?! { [%eval -0.45] } { Inaccuracy. Bd2 was best. } { [%clk 0:04:16] }

So no engine is needed here at all — the swings are in the file. This finds the biggest
one that the opponent actually punished, and emits a moment.json a short is built from.

Usage:
  python tools/pick_moment.py --live                       # tournaments running now
  python tools/pick_moment.py --tour d63PvEma              # its rounds
  python tools/pick_moment.py --round RjHfOaLK --list      # ranked moments
  python tools/pick_moment.py --round RjHfOaLK --emit shorts/short-16-blunder/moment.json
  python tools/pick_moment.py --pgn local.pgn --list       # any PGN with [%eval]

Needs: pip install chess
"""
import argparse
import glob
import io
import json
import os
import ssl
import sys
import urllib.request

import chess
import chess.pgn

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pick_puzzle import describe  # noqa: E402  (one source of truth for chess -> Vietnamese)

sys.stdout.reconfigure(encoding="utf-8")

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
API = "https://lichess.org/api/broadcast"
UA = {"User-Agent": "claude-faceless-shorts-creator (chess shorts)"}

# Evals are clamped before differencing: a forced mate is "winning", not "winning by 10000",
# and without this every mate in the game would outrank every real blunder.
CLAMP = 1000
PUNISH_PLIES = 4  # how much of the game continuation a short can show


def _ssl_context():
    """Python ships its own CA bundle and it can be older than the machine's. Prefer
    certifi when present rather than turning verification off."""
    try:
        import certifi
        return ssl.create_default_context(cafile=certifi.where())
    except ImportError:
        return ssl.create_default_context()


def get(url, raw=False):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=60, context=_ssl_context()) as r:
        data = r.read()
    return data.decode("utf-8") if raw else json.loads(data)


def cp(node):
    """White-POV centipawns for the position AFTER this node's move, or None."""
    ev = node.eval()
    if ev is None:
        return None
    return max(-CLAMP, min(CLAMP, ev.white().score(mate_score=CLAMP)))


def material(board, color):
    v = {chess.PAWN: 1, chess.KNIGHT: 3, chess.BISHOP: 3, chess.ROOK: 5, chess.QUEEN: 9}
    return sum(v[p] * len(board.pieces(p, color)) for p in v)


def moments(game):
    """Every move in the game, scored as a candidate for a short.

    A blunder is only worth a video if the opponent actually punished it, so the eval
    has to STAY bad for the blunderer afterwards — otherwise the short has no payoff."""
    nodes = list(game.mainline())
    evals = [cp(n) for n in nodes]
    out = []

    for i, node in enumerate(nodes):
        before = evals[i - 1] if i else 0
        after = evals[i]
        if before is None or after is None:
            continue
        mover = node.parent.board().turn  # side that played this move
        sign = 1 if mover == chess.WHITE else -1
        swing = (after - before) * sign  # negative = the mover made things worse

        held = [e for e in evals[i + 1:i + 1 + PUNISH_PLIES] if e is not None]
        stayed_bad = bool(held) and all((e * sign) <= -150 for e in held)

        board_before = node.parent.board()
        board_after = node.board()
        gave_up = material(board_before, mover) - material(board_after, mover)

        kind, score = None, 0.0
        if swing <= -250 and (before * sign) >= -150 and stayed_bad:
            # they were fine, they threw it, and it stuck
            kind, score = "blunder", -swing
        elif gave_up >= 3 and (after * sign) >= 200 and swing >= -50:
            # gave material and stayed winning — a real sacrifice, not a losing one
            kind, score = "brilliancy", 200 + gave_up * 60

        if not kind:
            continue
        # a moment needs room for a punish to be shown
        if len(nodes) - i - 1 < 2:
            continue

        # A big eval swing is not the same as a good video. "Black slowly collapsed over
        # four quiet moves" scores the same centipawns as "Black hung mate in one", and
        # only the second is watchable. Reward the punish being SHARP.
        window = nodes[i + 1:i + 1 + PUNISH_PLIES]
        reply = window[0]
        sharp = 0
        if reply.parent.board().is_capture(reply.move):
            sharp += 150
        if reply.board().is_check():
            sharp += 150
        if any(n.board().is_checkmate() for n in window):
            sharp += 700
        score += sharp

        clock = node.clock()
        if clock is not None and clock <= 30:
            score *= 1.35  # seconds on the clock is a story in itself
        elif clock is not None and clock <= 120:
            score *= 1.15

        out.append({
            "ply": i,
            "kind": kind,
            "score": round(score, 1),
            "moveNumber": (i // 2) + 1,
            "moverColor": "white" if mover == chess.WHITE else "black",
            "san": node.san(),
            "evalBefore": before,
            "evalAfter": after,
            "swing": swing,
            "clockSec": clock,
            "gaveUpMaterial": gave_up if gave_up > 0 else 0,
            "punishSharpness": sharp,
            "lichessComment": node.comment.split("]")[-1].strip() or None,
            "fenBefore": board_before.fen(),
            "uci": [n.move.uci() for n in nodes[i:i + 1 + PUNISH_PLIES]],
        })
    out.sort(key=lambda m: -m["score"])
    return out


def headers(game):
    h = game.headers
    return {
        "event": h.get("Event"), "site": h.get("Site"), "date": h.get("Date"),
        "round": h.get("Round"), "result": h.get("Result"),
        "timeControl": h.get("TimeControl"), "opening": h.get("Opening"), "eco": h.get("ECO"),
        "white": {"name": h.get("White"), "elo": h.get("WhiteElo"), "title": h.get("WhiteTitle")},
        "black": {"name": h.get("Black"), "elo": h.get("BlackElo"), "title": h.get("BlackTitle")},
        "gameUrl": h.get("GameURL"), "broadcast": h.get("BroadcastName"),
        "broadcastUrl": h.get("BroadcastURL"),
    }


def used_games():
    """Game URLs already turned into shorts — derived from disk, like the puzzle track."""
    out = set()
    for p in glob.glob(os.path.join(ROOT, "shorts", "**", "moment.json"), recursive=True):
        try:
            with open(p, encoding="utf-8") as f:
                out.add(json.load(f)["game"]["gameUrl"])
        except (json.JSONDecodeError, KeyError):
            continue
    return out


def scan(pgn_text, skip_used=True):
    used = used_games() if skip_used else set()
    found = []
    stream = io.StringIO(pgn_text)
    while (game := chess.pgn.read_game(stream)) is not None:
        h = headers(game)
        if h["gameUrl"] in used:
            continue
        for m in moments(game)[:2]:  # at most two candidates per game
            found.append({"game": h, "moment": m})
    found.sort(key=lambda x: -x["moment"]["score"])
    return found


def emit(pick, path):
    g, m = pick["game"], pick["moment"]
    line, _final = describe(m["fenBefore"], m["uci"])
    # describe() labels plies with the PUZZLE convention (setup / solver / reply). Here
    # ply 0 is the moment itself and everything after is what the opponent did about it.
    for x in line:
        x["actor"] = m["kind"] if x["ply"] == 0 else ("punish" if x["ply"] % 2 else "followup")
    data = {
        "source": "lichess broadcast (live tournament relay)",
        "license": "game moves are facts, not copyrightable; evals+clocks from the Lichess relay",
        "game": g,
        "moment": {k: v for k, v in m.items() if k != "uci"},
        # ply 0 is the blunder/brilliancy itself; the rest is what actually happened next
        "line": line,
    }
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)

    w, b = g["white"], g["black"]
    print(f"moment -> {path}")
    print(f"  {w['title'] or ''} {w['name']} ({w['elo']}) vs {b['title'] or ''} {b['name']} ({b['elo']})")
    print(f"  {g['event']} · {g['date']} · {g['timeControl']} · {g['result']}")
    print(f"  {m['kind']}: move {m['moveNumber']} {m['san']}  "
          f"eval {m['evalBefore']/100:+.2f} -> {m['evalAfter']/100:+.2f} "
          f"(swing {m['swing']/100:+.2f})"
          + (f"  clock {int(m['clockSec'])}s" if m["clockSec"] is not None else ""))
    if m["lichessComment"]:
        print(f"  lichess says: {m['lichessComment']}")
    for x in line:
        print(f"    {x['ply']} {x['san']:8s} {x['vi']}" + ("  MATE" if x["mate"] else "  +" if x["check"] else ""))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--live", action="store_true", help="tournaments broadcasting right now")
    ap.add_argument("--tour", help="list a tournament's rounds")
    ap.add_argument("--round", help="broadcast round id to mine")
    ap.add_argument("--pgn", help="mine a local PGN instead (must carry [%%eval])")
    ap.add_argument("--list", action="store_true")
    ap.add_argument("--emit", help="write moment.json here (defaults to the top pick)")
    ap.add_argument("--top", type=int, default=12)
    ap.add_argument("--kind", choices=["blunder", "brilliancy"], help="only this kind")
    ap.add_argument("--include-used", action="store_true", help="do not skip games already made")
    args = ap.parse_args()

    if args.live:
        d = get(f"{API}/top")
        for t in d.get("active", []):
            tour = t["tour"]
            print(f"{tour['id']:10s} {tour['name']}")
            for r in t.get("rounds", [])[-3:]:
                print(f"    round {r['id']:10s} {r.get('name', '')}")
        return

    if args.tour:
        d = get(f"{API}/{args.tour}")
        print(f"{d['tour']['name']}")
        for r in d.get("rounds", []):
            state = "finished" if r.get("finished") else ("LIVE" if r.get("ongoing") else "upcoming")
            print(f"  {r['id']:10s} {state:9s} {r.get('name', '')}")
        return

    if args.pgn:
        pgn_text = open(args.pgn, encoding="utf-8").read()
    elif args.round:
        pgn_text = get(f"{API}/round/{args.round}.pgn", raw=True)
    else:
        sys.exit("need --live, --tour, --round or --pgn")

    picks = scan(pgn_text, skip_used=not args.include_used)
    if args.kind:
        picks = [p for p in picks if p["moment"]["kind"] == args.kind]
    if not picks:
        sys.exit("no moment found — the round may be drawn/quiet, or every game is already used")

    print(f"{'score':>6s} {'kind':11s} {'mv':>4s} {'move':8s} {'swing':>7s} {'clk':>5s}  players")
    for p in picks[: args.top]:
        m, g = p["moment"], p["game"]
        clk = f"{int(m['clockSec'])}s" if m["clockSec"] is not None else "—"
        print(f"{m['score']:6.0f} {m['kind']:11s} {m['moveNumber']:4d} {m['san']:8s} "
              f"{m['swing']/100:+7.2f} {clk:>5s}  {g['white']['name']} vs {g['black']['name']}")

    if args.emit:
        print()
        emit(picks[0], args.emit)


if __name__ == "__main__":
    main()
