#!/usr/bin/env python3
"""Prints the four torn-paper clip-path polygons pasted into globals.css.

Percentage coordinates are used so one polygon works at any scrap size. The
edge walks the perimeter with a small perpendicular wobble plus occasional
deeper fibre pulls, which is what makes a real ripped edge read as fibrous
rather than merely zigzagged.

Deterministic: seeded, so re-running reproduces the shipped values exactly.
"""

import random

SEED_BASE = 7734
POINTS_PER_EDGE = 17


def edge(rng, ax, ay, bx, by, nx, ny):
    """Points from a to b, offset along the inward normal (nx, ny)."""
    out = []
    for i in range(POINTS_PER_EDGE):
        t = (i + 1) / (POINTS_PER_EDGE + 1)
        base = rng.uniform(0.3, 1.6)
        # Every fourth-ish point pulls deeper, like a torn fibre.
        if rng.random() < 0.26:
            base += rng.uniform(1.2, 2.6)
        x = ax + (bx - ax) * t + nx * base
        y = ay + (by - ay) * t + ny * base
        out.append((x, y))
    return out


def variant(n):
    rng = random.Random(SEED_BASE + n * 101)
    c0 = (rng.uniform(0.4, 2.0), rng.uniform(0.4, 2.0))
    c1 = (100 - rng.uniform(0.4, 2.0), rng.uniform(0.4, 2.0))
    c2 = (100 - rng.uniform(0.4, 2.0), 100 - rng.uniform(0.4, 2.0))
    c3 = (rng.uniform(0.4, 2.0), 100 - rng.uniform(0.4, 2.0))

    pts = [c0]
    pts += edge(rng, *c0, *c1, 0, 1)
    pts.append(c1)
    pts += edge(rng, *c1, *c2, -1, 0)
    pts.append(c2)
    pts += edge(rng, *c2, *c3, 0, -1)
    pts.append(c3)
    pts += edge(rng, *c3, *c0, 1, 0)

    return " ".join(f"{x:.2f}% {y:.2f}%" for x, y in pts)


if __name__ == "__main__":
    for i in range(4):
        print(f".torn-{i + 1} {{ clip-path: polygon({variant(i)}); }}\n")
