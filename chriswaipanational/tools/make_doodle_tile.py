#!/usr/bin/env python3
"""Authors public/brand/doodle-tile.svg.

A seamless 600x600 tile of hand-drawn grey line-art punk objects. Every object
is a reusable <g> in <defs>; placements are <use> nodes. Any placement whose
bounding radius reaches a tile edge is duplicated on the opposite edge (and in
the diagonal corner when it reaches two edges) so the pattern repeats without a
visible seam.

Deterministic: no randomness at runtime, the jitter table is written out.
"""

import math
from pathlib import Path

TILE = 600
OUT = Path(__file__).resolve().parents[1] / "public" / "brand" / "doodle-tile.svg"

# --------------------------------------------------------------------------
# The objects. Each entry is (id, [svg child element strings]). Local coords
# are centred on 0,0 and stay inside roughly a 44 unit radius.
# --------------------------------------------------------------------------
OBJECTS = [
    ("d-guitar", [
        '<path d="M -20,26 c -9,-2 -13,-11 -8,-18 c 4,-6 12,-5 15,-10 l 8,-11 l 10,7 l -8,11 c -3,5 -1,13 -7,17 c -4,3 -7,5 -10,4 z"/>',
        '<path d="M 3,-13 L 19,-35"/>',
        '<path d="M 19,-35 l 6,-8 l 8,5 l -6,9 z"/>',
        '<path d="M -3,-9 L 15,-34"/>',
        '<path d="M 2,-5 L 19,-30"/>',
        '<path d="M -10,7 l 9,-12 l 6,4 l -9,12 z"/>',
    ]),
    ("d-skull", [
        '<path d="M 0,-25 c 14,0 22,10 21,22 c -1,7 -5,11 -5,17 c 0,4 -7,7 -16,7 c -9,0 -16,-3 -16,-7 c 0,-6 -4,-10 -5,-17 c -1,-12 7,-22 21,-22 z"/>',
        '<ellipse cx="-9" cy="-4" rx="5.5" ry="6.5"/>',
        '<ellipse cx="9" cy="-4" rx="5.5" ry="6.5"/>',
        '<path d="M 0,4 l -4,7 l 8,0 z"/>',
        '<path d="M -10,16 h 20"/>',
        '<path d="M -4,16 v 6"/>',
        '<path d="M 3,16 v 6"/>',
    ]),
    ("d-boombox", [
        '<path d="M -31,-13 h 62 v 31 h -62 z"/>',
        '<path d="M -14,-13 c 0,-9 28,-9 28,0"/>',
        '<circle cx="-15" cy="5" r="9"/>',
        '<circle cx="-15" cy="5" r="3"/>',
        '<circle cx="16" cy="5" r="9"/>',
        '<circle cx="16" cy="5" r="3"/>',
        '<path d="M -5,-8 h 10"/>',
        '<path d="M -5,-3 h 10"/>',
    ]),
    ("d-pizza", [
        '<path d="M 0,-27 l 17,35 c -11,5 -23,5 -34,0 z"/>',
        '<path d="M -17,8 c 11,5 23,5 34,0"/>',
        '<circle cx="0" cy="-9" r="3.2"/>',
        '<circle cx="-6" cy="2" r="3.2"/>',
        '<circle cx="7" cy="1" r="3.2"/>',
    ]),
    ("d-sneaker", [
        '<path d="M -29,15 c 0,-5 3,-7 7,-8 l 4,-17 c 1,-4 5,-5 9,-4 l 6,2 l -3,11 l 19,6 c 6,2 10,5 10,10 v 4 h -52 z"/>',
        '<path d="M -29,11 h 52"/>',
        '<path d="M -17,-8 l 9,3"/>',
        '<path d="M -19,-1 l 9,3"/>',
        '<path d="M -21,6 l 9,3"/>',
    ]),
    ("d-horns", [
        '<path d="M -15,23 c -6,-5 -8,-13 -6,-19 l 2,-5 h 22 l 5,4 v 20 z"/>',
        '<path d="M -19,-1 v -24 c 0,-5 7,-5 7,0 v 22"/>',
        '<path d="M 6,-1 v -18 c 0,-5 7,-5 7,0 v 20"/>',
        '<path d="M -11,-5 c 5,-4 11,-4 15,0"/>',
    ]),
    ("d-bolt", [
        '<path d="M 7,-31 l -19,23 l 11,2 l -9,23 l 21,-27 l -12,-2 z"/>',
    ]),
    ("d-diamond", [
        '<path d="M 0,-19 l 19,11 l -19,23 l -19,-23 z"/>',
        '<path d="M -19,-8 h 38"/>',
        '<path d="M 0,-19 l -8,11"/>',
        '<path d="M 0,-19 l 8,11"/>',
    ]),
    ("d-note", [
        '<ellipse cx="-6" cy="17" rx="9" ry="6.5" transform="rotate(-20 -6 17)"/>',
        '<path d="M 3,16 V -19"/>',
        '<path d="M 3,-19 c 9,3 13,9 10,17"/>',
    ]),
    ("d-notes2", [
        '<ellipse cx="-14" cy="16" rx="8" ry="6" transform="rotate(-20 -14 16)"/>',
        '<ellipse cx="13" cy="12" rx="8" ry="6" transform="rotate(-20 13 12)"/>',
        '<path d="M -6,15 V -17"/>',
        '<path d="M 21,11 V -21"/>',
        '<path d="M -6,-17 l 27,-4 v 7 l -27,4 z"/>',
    ]),
    ("d-cassette", [
        '<path d="M -29,-16 h 58 v 32 h -58 z"/>',
        '<path d="M -17,-9 h 34 v 13 h -34 z"/>',
        '<circle cx="-8" cy="-2" r="4"/>',
        '<circle cx="8" cy="-2" r="4"/>',
        '<path d="M -21,10 h 42"/>',
        '<circle cx="-24" cy="-11" r="1.6"/>',
        '<circle cx="24" cy="-11" r="1.6"/>',
    ]),
    ("d-star", [
        '<path d="M 0,-25 l 6.8,15.5 L 24,-8 L 11,3.5 L 15,20 L 0,11 L -15,20 L -11,3.5 L -24,-8 L -6.8,-9.5 z"/>',
    ]),
    ("d-wristband", [
        '<path d="M -30,1 c 20,-9 40,-9 60,0"/>',
        '<path d="M -30,14 c 20,-9 40,-9 60,0"/>',
        '<path d="M -30,1 v 13"/>',
        '<path d="M 30,1 v 13"/>',
        '<path d="M -18,-4 l 4,-8 l 5,7 z"/>',
        '<path d="M -3,-8 l 4,-8 l 5,7 z"/>',
        '<path d="M 12,-5 l 4,-8 l 5,7 z"/>',
    ]),
    ("d-pick", [
        '<path d="M 0,-17 c 11,0 17,7 15,15 c -2,9 -9,15 -15,17 c -6,-2 -13,-8 -15,-17 c -2,-8 4,-15 15,-15 z"/>',
        '<path d="M -7,11 c 5,2 9,2 14,0"/>',
    ]),
    ("d-amp", [
        '<path d="M -27,-17 h 54 v 33 h -54 z"/>',
        '<path d="M -21,-6 h 42 v 17 h -42 z"/>',
        '<path d="M -13,-6 v 17"/>',
        '<path d="M -4,-6 v 17"/>',
        '<path d="M 5,-6 v 17"/>',
        '<path d="M 13,-6 v 17"/>',
        '<circle cx="-17" cy="-12" r="2.4"/>',
        '<circle cx="-8" cy="-12" r="2.4"/>',
        '<circle cx="1" cy="-12" r="2.4"/>',
    ]),
    ("d-pin", [
        '<path d="M -14,-3 l 34,-9 c 7,-1 9,7 2,9 l -34,9"/>',
        '<path d="M -14,6 a 7,7 0 1,1 0,-9"/>',
        '<path d="M 17,-8 l 7,-2 l 2,7 l -7,2 z"/>',
    ]),
    ("d-sticks", [
        '<path d="M -25,21 L 15,-14 c 3,-3 8,2 5,5 L -20,26 c -3,3 -8,-2 -5,-5 z"/>',
        '<path d="M 25,21 L -15,-14 c -3,-3 -8,2 -5,5 L 20,26 c 3,3 8,-2 5,-5 z"/>',
        '<circle cx="17" cy="-17" r="4"/>',
        '<circle cx="-17" cy="-17" r="4"/>',
    ]),
    ("d-vinyl", [
        '<circle cx="0" cy="0" r="26"/>',
        '<circle cx="0" cy="0" r="11"/>',
        '<circle cx="0" cy="0" r="2.5"/>',
        '<path d="M -20,-14 a 24,24 0 0,1 12,-9"/>',
    ]),
]

# --------------------------------------------------------------------------
# 24 placements over a jittered 5x5 grid, one cell intentionally left empty so
# the field breathes. (col, row, jitter x, jitter y, rotation, scale, object).
# --------------------------------------------------------------------------
PLACEMENTS = [
    (0, 0, 14, -8, -14, 0.86, "d-guitar"),
    (1, 0, -10, 12, 9, 0.72, "d-star"),
    (2, 0, 8, -14, -22, 0.92, "d-skull"),
    (3, 0, -14, 10, 16, 0.68, "d-bolt"),
    (4, 0, 10, -6, -8, 0.84, "d-cassette"),
    (0, 1, -12, 8, 24, 0.78, "d-note"),
    (1, 1, 12, -12, -6, 0.9, "d-boombox"),
    (2, 1, -8, 14, 11, 0.7, "d-diamond"),
    (3, 1, 14, -10, -19, 0.88, "d-sneaker"),
    (4, 1, -10, 6, 7, 0.66, "d-pick"),
    (0, 2, 10, 14, -11, 0.82, "d-horns"),
    (1, 2, -14, -8, 18, 0.74, "d-notes2"),
    (2, 2, 6, 10, -26, 0.8, "d-vinyl"),
    (4, 2, -12, -14, 13, 0.86, "d-amp"),
    (0, 3, -8, -12, 21, 0.7, "d-star"),
    (1, 3, 14, 8, -9, 0.84, "d-sticks"),
    (2, 3, -10, -6, 15, 0.76, "d-wristband"),
    (3, 3, 8, 12, -17, 0.9, "d-skull"),
    (4, 3, -14, -10, 6, 0.72, "d-pin"),
    (0, 4, 12, -14, -20, 0.88, "d-cassette"),
    (1, 4, -6, 10, 12, 0.66, "d-bolt"),
    (2, 4, 10, -8, -13, 0.84, "d-pizza"),
    (3, 4, -12, 12, 23, 0.74, "d-note"),
    (4, 4, 8, -12, -7, 0.9, "d-guitar"),
]

# Objects deliberately straddling the tile boundary. Without these the grid
# placements all sit clear of the edges and the repeat reads as faint empty
# lanes. Each of these emits its opposite-edge twin so the field interlocks.
# (absolute x, absolute y, rotation, scale, object)
EDGE_PLACEMENTS = [
    (0, 196, -16, 0.8, "d-diamond"),
    (600, 430, 12, 0.74, "d-pick"),
    (268, 0, 19, 0.82, "d-sneaker"),
    (472, 600, -11, 0.78, "d-notes2"),
    (0, 0, 27, 0.7, "d-star"),
    (600, 600, -24, 0.72, "d-bolt"),
    (118, 600, 8, 0.68, "d-vinyl"),
    (600, 84, -18, 0.76, "d-wristband"),
]

CELL = TILE / 5
LOCAL_RADIUS = 44  # every object fits inside this radius in local units


def placements_with_wraps():
    """Yield (x, y, rot, scale, obj) including opposite-edge duplicates."""
    # The jitter table is amplified so placements break out of their grid rows.
    # Anything that overflows the tile is wrapped below, so this stays seamless.
    gain = 2.6
    grid = [
        (
            col * CELL + CELL / 2 + jx * gain,
            row * CELL + CELL / 2 + jy * gain,
            rot,
            scale,
            obj,
        )
        for col, row, jx, jy, rot, scale, obj in PLACEMENTS
    ]
    for x, y, rot, scale, obj in grid + EDGE_PLACEMENTS:
        reach = LOCAL_RADIUS * scale
        dxs = [0]
        dys = [0]
        if x - reach < 0:
            dxs.append(TILE)
        if x + reach > TILE:
            dxs.append(-TILE)
        if y - reach < 0:
            dys.append(TILE)
        if y + reach > TILE:
            dys.append(-TILE)
        for dx in dxs:
            for dy in dys:
                yield x + dx, y + dy, rot, scale, obj


def main():
    defs = []
    for obj_id, children in OBJECTS:
        body = "".join(children)
        defs.append(f'<g id="{obj_id}">{body}</g>')

    uses = []
    for x, y, rot, scale, obj in placements_with_wraps():
        t = f"translate({x:.1f} {y:.1f}) rotate({rot}) scale({scale})"
        uses.append(f'<use href="#{obj}" transform="{t}"/>')

    svg = (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{TILE}" height="{TILE}" '
        f'viewBox="0 0 {TILE} {TILE}">'
        "<title>Mortgage Punk doodle field tile</title>"
        f"<defs>{''.join(defs)}</defs>"
        '<g fill="none" stroke="#C9C9C9" stroke-width="2.1" stroke-linecap="round" '
        'stroke-linejoin="round">'
        f"{''.join(uses)}"
        "</g></svg>"
    )
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(svg, encoding="utf-8")
    total = len(list(placements_with_wraps()))
    count = len(PLACEMENTS) + len(EDGE_PLACEMENTS)
    print(
        f"wrote {OUT} — {len(OBJECTS)} designs, {count} placements, "
        f"{total} nodes after edge wrapping, {len(svg)} bytes"
    )


if __name__ == "__main__":
    main()
