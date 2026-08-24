#!/usr/bin/env python3
"""Self-check for the parts of pick_puzzle.py that decide what a channel publishes.

Runs without the 300MB database — the selection logic is pure. Just:
    python tools/test_pick_puzzle.py
"""
import sys
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.stdout.reconfigure(encoding="utf-8")

from pick_puzzle import SPECTACLE, describe, fill, primary_theme  # noqa: E402


def test_primary_theme_prefers_the_rarest():
    # 'mateIn2' is on almost every puzzle; 'smotheredMate' is what the video is ABOUT.
    rarity = Counter({"mateIn2": 215459, "sacrifice": 51661, "smotheredMate": 4218})
    themes = "mate mateIn2 middlegame sacrifice short smotheredMate".split()
    assert primary_theme(themes, rarity) == "smotheredMate"
    # a puzzle with nothing distinctive falls back to the generic theme, not to "other"
    assert primary_theme("mate mateIn2 short".split(), rarity) == "mateIn2"
    # no spectacle theme at all
    assert primary_theme("endgame short advantage".split(), rarity) == "other"


def test_fill_honours_the_theme_gap():
    # 30 candidates, only 4 distinct themes, descending score
    ranked = [(100 - i, {"PuzzleId": f"p{i}"}, f"t{i % 4}") for i in range(30)]
    picks = fill(ranked, batch=12, theme_gap=3)
    assert len(picks) == 12, len(picks)
    seen = [p[2] for p in picks]
    for i, theme in enumerate(seen):
        assert theme not in seen[max(0, i - 3):i], f"{theme} repeats inside the gap at {i}: {seen}"
    # every pick is a distinct puzzle
    assert len({p[1]["PuzzleId"] for p in picks}) == 12


def test_fill_stops_instead_of_looping_forever():
    # one theme only: the gap can never be honoured past the first pick
    ranked = [(10 - i, {"PuzzleId": f"p{i}"}, "same") for i in range(10)]
    picks = fill(ranked, batch=5, theme_gap=7)
    assert len(picks) == 1, len(picks)


def test_fill_prefers_score_order_within_the_constraint():
    ranked = [(50, {"PuzzleId": "a"}, "x"), (40, {"PuzzleId": "b"}, "y"), (30, {"PuzzleId": "c"}, "z")]
    assert [p[1]["PuzzleId"] for p in fill(ranked, batch=3, theme_gap=2)] == ["a", "b", "c"]


def test_describe_keeps_the_special_moves():
    # Underpromotion IS the hook in some puzzles — it must not read as "pawn to e8".
    line, _ = describe("5k2/4P3/8/8/8/8/8/4K3 w - - 0 1", ["e7e8n"])
    assert line[0]["promotion"] == "Mã" and line[0]["vi"] == "Tốt phong Mã ở e8", line[0]
    assert line[0]["san"] == "e8=N"

    line, _ = describe("5k2/4P3/8/8/8/8/8/4K3 w - - 0 1", ["e7e8q"])
    assert line[0]["promotion"] == "Hậu" and "phong Hậu" in line[0]["vi"], line[0]

    # castling reads as castling, not as a quiet two-square king move
    line, _ = describe("4k2r/8/8/8/8/8/8/4K3 b k - 0 1", ["e8g8"])
    assert line[0]["castle"] == "kingside" and line[0]["vi"] == "Nhập thành gần", line[0]

    # an ordinary move still phrases normally
    line, _ = describe("4k3/8/8/8/8/8/8/4K2R w K - 0 1", ["h1h8"])
    assert line[0]["promotion"] is None and line[0]["castle"] is None
    assert line[0]["vi"] == "Xe tới h8" and line[0]["check"], line[0]

    # a capture says "ăn", not "tới"
    line, _ = describe("4k2r/8/8/8/8/8/8/4K2R w K - 0 1", ["h1h8"])
    assert line[0]["capture"] and line[0]["vi"] == "Xe ăn h8", line[0]


def test_describe_rejects_an_illegal_line():
    # A malformed row must never reach the board renderer as a silently wrong position.
    try:
        describe("5k2/4P3/8/8/8/8/8/4K3 w - - 0 1", ["e7e5"])
    except SystemExit as e:
        assert "illegal move" in str(e)
    else:
        raise AssertionError("describe accepted an illegal move")


def test_generic_themes_are_in_the_vocabulary():
    # primary_theme falls back to these, so they must be members or it returns "other"
    assert {"mateIn2", "mateIn3"} <= SPECTACLE


if __name__ == "__main__":
    tests = [v for k, v in sorted(globals().items()) if k.startswith("test_")]
    for t in tests:
        t()
        print(f"  ok  {t.__name__}")
    print(f"\n{len(tests)} checks passed")
