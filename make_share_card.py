"""Render the 1200×630 social preview; optional font path via --font."""
import argparse
import math
import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--font', default='C:/Windows/Fonts/msyh.ttc')
args = parser.parse_args()
w, h = 1200, 630
im = Image.new('RGB', (w, h))
px = im.load()
for y in range(h):
    for x in range(w):
        glow = max(0, 1 - math.hypot((x - 910) / 545, (y - 300) / 460)) ** 1.5
        px[x, y] = tuple(round(a + glow * b) for a, b in zip((7, 19, 34), (23, 42, 63)))
d = ImageDraw.Draw(im)
rng = random.Random(20261220)
for _ in range(145):
    x, y = rng.randrange(w), rng.randrange(h)
    r = rng.choice((1, 1, 1, 2))
    d.ellipse((x-r, y-r, x+r, y+r), fill=rng.choice(('#345069', '#54718b', '#7d99af')))
for y in range(172, 505, 23):
    reach = (y - 125) * 0.43
    for sign in (-1, 1):
        d.line([(905, y-28), (905 + sign*reach*.58, y+5), (905 + sign*reach, y+26)], fill='#5c7a90', width=2)
        for _ in range(20):
            x = int(905 + sign * rng.random() * reach)
            yy = y + rng.randint(-14, 34)
            d.ellipse((x, yy, x+2, yy+2), fill=rng.choice(('#c4dceb', '#e4c48c', '#7796a9')))
d.line((905, 151, 905, 535), fill='#93aabc', width=3)
d.polygon([(905, 94), (913, 129), (940, 138), (913, 147), (905, 183), (897, 147), (870, 138), (897, 129)], fill='#f2d499')
label = ImageFont.truetype(args.font, 23)
heading = ImageFont.truetype(args.font, 82)
copy = ImageFont.truetype(args.font, 29)
d.line((85, 153, 132, 153), fill='#d6b784', width=2)
d.text((148, 137), 'S N O W L E T T E R', font=label, fill='#b8c8d5')
d.text((79, 220), '寄你一场雪', font=heading, fill='#f0e6cc')
d.text((85, 360), '一封冬夜来信', font=copy, fill='#b8c8d5')
d.line((86, 505, 537, 505), fill='#526b7e', width=1)
im.save(Path(__file__).resolve().parent / 'assets' / 'share-v3.jpg', quality=89, optimize=True)
