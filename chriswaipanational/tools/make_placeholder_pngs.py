#!/usr/bin/env python3
"""Authors the placeholder raster assets in public/brand.

logo-red.png and logo-white.png are stand-in wordmarks. They exist so the
header and footer look finished today; swap in the real Mortgage Punk logo files
at the same paths and nothing else needs to change.

og-image.png is the share card. It is only ever emitted after
site_settings.revealed flips true, so it may safely name him.
"""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

BRAND = Path(__file__).resolve().parents[1] / "public" / "brand"
RED = (224, 31, 38, 255)
BLACK = (10, 10, 10, 255)
PAPER = (247, 245, 242, 255)

BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf"
REG = "/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed.ttf"


def font(path, size):
    return ImageFont.truetype(path, size)


def skew(img, degrees=-7):
    """Lean the wordmark right the way his real brand does."""
    import math

    w, h = img.size
    k = math.tan(math.radians(-degrees))
    pad = int(abs(k) * h) + 2
    out = Image.new("RGBA", (w + pad, h), (0, 0, 0, 0))
    out.paste(img, (0, 0))
    return out.transform(
        (w + pad, h), Image.AFFINE, (1, k, -k * h, 0, 1, 0), resample=Image.BICUBIC
    )


def horns(draw, x, y, s, color):
    """Small filled rock-horns glyph, s is the height in px."""
    u = s / 30.0

    def p(px, py):
        return (x + px * u, y + py * u)

    # Fist first, then the two raised fingers on top of it.
    draw.ellipse([p(6.2, 11.0), p(25.4, 28.4)], fill=color)
    draw.polygon([p(6.2, 15.0), p(25.4, 15.0), p(25.4, 22.0), p(6.2, 22.0)], fill=color)
    draw.polygon([p(6.6, 17.0), p(6.6, 5.4), p(12.0, 5.4), p(12.0, 17.0)], fill=color)
    draw.ellipse([p(6.6, 2.7), p(12.0, 8.1)], fill=color)
    draw.polygon([p(19.6, 17.0), p(19.6, 8.1), p(25.0, 8.1), p(25.0, 17.0)], fill=color)
    draw.ellipse([p(19.6, 5.4), p(25.0, 10.8)], fill=color)


def wordmark(fg, out_name):
    w, h = 1000, 260
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    horns(d, 16, 22, 96, fg)

    top = font(BOLD, 104)
    small = font(BOLD, 40)
    d.text((132, 14), "CHRIS WAIPA", font=top, fill=fg)
    d.text((136, 132), "F I F T Y", font=small, fill=fg)

    # Rough brush-ish underline: a slab with a chewed right end.
    d.polygon(
        [(136, 190), (600, 184), (612, 200), (596, 210), (140, 206)],
        fill=RED if fg != RED else fg,
    )

    img = skew(img)
    img.save(BRAND / out_name)
    print("wrote", BRAND / out_name, img.size)


def og_image():
    w, h = 1200, 630
    img = Image.new("RGBA", (w, h), BLACK)
    d = ImageDraw.Draw(img)

    # Sparse red star field, hand-placed so it is deterministic.
    for cx, cy, r in [
        (92, 96, 16),
        (1108, 118, 12),
        (150, 540, 11),
        (1042, 512, 18),
        (620, 66, 9),
    ]:
        pts = []
        import math

        for i in range(10):
            ang = math.radians(-90 + i * 36)
            rr = r if i % 2 == 0 else r * 0.42
            pts.append((cx + rr * math.cos(ang), cy + rr * math.sin(ang)))
        d.polygon(pts, fill=RED)

    head = font(BOLD, 96)
    sub = font(REG, 34)
    tiny = font(BOLD, 26)

    band = Image.new("RGBA", (900, 300), (0, 0, 0, 0))
    bd = ImageDraw.Draw(band)
    bd.text((0, 0), "50 YEARS.", font=head, fill=PAPER)
    bd.text((0, 110), "THIS ONE'S", font=head, fill=PAPER)
    bd.text((0, 220), "A MEMORY.", font=head, fill=RED)
    img.alpha_composite(skew(band), (110, 118))

    d.rectangle([110, 492, 470, 538], fill=RED)
    d.text((126, 502), "A WALL FOR CHRIS WAIPA", font=tiny, fill=PAPER)
    d.text((112, 556), "Fifty years of stories, in one place.", font=sub, fill=(201, 201, 201, 255))

    horns(d, 990, 448, 130, RED)

    img.convert("RGB").save(BRAND / "og-image.png")
    print("wrote", BRAND / "og-image.png", (w, h))


if __name__ == "__main__":
    BRAND.mkdir(parents=True, exist_ok=True)
    wordmark(RED, "logo-red.png")
    wordmark(PAPER, "logo-white.png")
    og_image()
