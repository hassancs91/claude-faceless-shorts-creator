#!/usr/bin/env python3
"""Self-check for pick_moment.py's scoring logic — the part that decides which move in a
broadcast game gets called a blunder or brilliancy. Runs on a synthetic PGN with [%eval]
comments, no network and no Stockfish binary needed.

    python tools/test_pick_moment.py
"""
import io
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.stdout.reconfigure(encoding="utf-8")

import chess
import chess.pgn

from pick_moment import cp, moments, score_cp, MATE_CP  # noqa: E402


def game_from(moves_with_evals, clocks=None):
    """Build a minimal PGN string: a sequence of (san, eval_cp) pairs from a legal
    opening line, and parse it back with python-chess so `moments()` sees exactly what
    a real broadcast relay would hand it."""
    parts = []
    for i, (san, ev) in enumerate(moves_with_evals):
        if i % 2 == 0:
            parts.append(f"{i // 2 + 1}.")
        if clocks and clocks[i] is not None:
            h, rem = divmod(int(clocks[i]), 3600)
            mm, ss = divmod(rem, 60)
            clk = f" [%clk {h}:{mm:02d}:{ss:02d}]"
        else:
            clk = ""
        parts.append(f"{san} {{ [%eval {ev / 100:.2f}]{clk} }}")
    pgn = "[Event \"Test\"]\n[White \"A\"]\n[Black \"B\"]\n\n" + " ".join(parts) + " *"
    return chess.pgn.read_game(io.StringIO(pgn))


def test_score_cp_clamps_and_handles_mate():
    # score_cp only needs .pov(color).mate()/.score(); a lightweight fake avoids pulling
    # in chess.engine (and therefore a UCI binary) just to test arithmetic.
    class FakeScore:
        def __init__(self, mate=None, cp=None):
            self._mate, self._cp = mate, cp

        def pov(self, _color):
            return self

        def mate(self):
            return self._mate

        def score(self):
            return self._cp

    assert score_cp(FakeScore(cp=50000), chess.WHITE) == 1000  # clamped to CLAMP
    assert score_cp(FakeScore(cp=-50000), chess.WHITE) == -1000
    assert score_cp(FakeScore(mate=3), chess.WHITE) == MATE_CP
    assert score_cp(FakeScore(mate=-2), chess.WHITE) == -MATE_CP
    assert score_cp(FakeScore(cp=17), chess.WHITE) == 17


def test_moments_flags_a_real_blunder_the_opponent_punished():
    # White is fine (+0.10), blunders to -3.00, and it STAYS bad for the punish window —
    # this must score as a blunder. (Every move here is checked legal — see game_from.)
    game = game_from([
        ("e4", 10), ("e5", 5), ("Qh5", -300), ("g6", -320), ("Qf3", -310), ("Nf6", -305),
    ])
    found = moments(game)
    assert any(m["kind"] == "blunder" and m["san"] == "Qh5" for m in found), found


def test_moments_ignores_a_blunder_that_gets_let_off():
    # White blunders to -300 but Black immediately blunders it BACK to level — the eval
    # does not stay bad, so this must NOT be reported as a punished blunder.
    game = game_from([
        ("e4", 10), ("e5", 5), ("Qh5", -300), ("Nc6", 10),
        ("Bc4", 15), ("g6", 10),
    ])
    found = moments(game)
    assert not any(m["san"] == "Qh5" for m in found), found


def test_moments_rewards_a_sharp_punish_over_a_slow_collapse():
    # Two games with the identical eval swing (-300): one punished by an immediate
    # recapture, the other by a quiet non-capture. The sharp one must score higher —
    # a big number is not the same as a good video (this is the fix for short-16's
    # original mistake: an eval swing alone was being treated as the whole story).
    sharp = game_from([
        ("e4", 10), ("e5", 5), ("Nf3", 10), ("Nc6", 5),
        ("Nxe5", -300), ("Nxe5", -300), ("d4", -300), ("d6", -300),
    ])
    quiet = game_from([
        ("e4", 10), ("e5", 5), ("Nf3", 10), ("Nc6", 5),
        ("Nxe5", -300), ("a6", -300), ("d4", -300), ("d6", -300),
    ])
    sharp_score = next(m["score"] for m in moments(sharp) if m["san"] == "Nxe5")
    quiet_score = next(m["score"] for m in moments(quiet) if m["san"] == "Nxe5")
    assert sharp_score > quiet_score, (sharp_score, quiet_score)


def test_moments_rewards_low_clock():
    # Same swing, same punish shape, different clock. Seconds-on-the-clock is a story
    # in itself and must move the score.
    tense = game_from(
        [("e4", 10), ("e5", 5), ("Qh5", -300), ("g6", -320), ("Qf3", -310), ("Nf6", -305)],
        clocks=[None, None, 3, None, None, None],
    )
    relaxed = game_from(
        [("e4", 10), ("e5", 5), ("Qh5", -300), ("g6", -320), ("Qf3", -310), ("Nf6", -305)],
        clocks=[None, None, 500, None, None, None],
    )
    tense_score = next(m["score"] for m in moments(tense) if m["san"] == "Qh5")
    relaxed_score = next(m["score"] for m in moments(relaxed) if m["san"] == "Qh5")
    assert tense_score > relaxed_score, (tense_score, relaxed_score)


def test_cp_reads_the_pgn_eval_of_the_move_actually_played():
    game = game_from([("e4", 25), ("e5", -10)])
    nodes = list(game.mainline())
    assert cp(nodes[0]) == 25
    assert cp(nodes[1]) == -10


if __name__ == "__main__":
    tests = [v for k, v in sorted(globals().items()) if k.startswith("test_")]
    for t in tests:
        t()
        print(f"  ok  {t.__name__}")
    print(f"\n{len(tests)} checks passed")
