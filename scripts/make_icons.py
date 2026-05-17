#!/usr/bin/env python3
"""Generate placeholder icons for the Tauri bundler.

Produces:
  src-tauri/icons/32x32.png
  src-tauri/icons/128x128.png
  src-tauri/icons/128x128@2x.png
  src-tauri/icons/icon.png
  src-tauri/icons/icon.ico
  src-tauri/icons/Square*Logo.png (Windows store sizes)
  src-tauri/icons/StoreLogo.png

The design is a cream square with a coral 'M' — matches the palette.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

OUT = Path(__file__).resolve().parent.parent / "src-tauri" / "icons"
OUT.mkdir(parents=True, exist_ok=True)

CANVAS = (250, 249, 245, 255)   # --canvas
INK    = (20, 20, 19, 255)
ACCENT = (198, 97, 63, 255)

def draw_icon(size: int) -> Image.Image:
    img = Image.new("RGBA", (size, size), CANVAS)
    d = ImageDraw.Draw(img)

    # Rounded corner background using a mask
    radius = max(2, size // 8)
    mask = Image.new("L", (size, size), 0)
    mdraw = ImageDraw.Draw(mask)
    mdraw.rounded_rectangle((0, 0, size, size), radius=radius, fill=255)

    canvas_img = Image.new("RGBA", (size, size), CANVAS)
    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    out.paste(canvas_img, (0, 0), mask)

    d = ImageDraw.Draw(out)

    # Coral 'M' glyph — two converging strokes
    pad = size * 0.22
    top = size * 0.30
    bot = size - size * 0.28
    mid_y = size * 0.55
    left = pad
    right = size - pad
    mid_x_l = (left + size / 2) / 2 + size * 0.03
    mid_x_r = (right + size / 2) / 2 - size * 0.03
    stroke = max(2, int(size * 0.09))

    d.line([(left, bot), (left, top)], fill=ACCENT, width=stroke)
    d.line([(left, top), (size / 2, mid_y)], fill=ACCENT, width=stroke)
    d.line([(size / 2, mid_y), (right, top)], fill=ACCENT, width=stroke)
    d.line([(right, top), (right, bot)], fill=ACCENT, width=stroke)

    return out


sizes = {
    "32x32.png": 32,
    "128x128.png": 128,
    "128x128@2x.png": 256,
    "icon.png": 512,
    "Square30x30Logo.png": 30,
    "Square44x44Logo.png": 44,
    "Square71x71Logo.png": 71,
    "Square89x89Logo.png": 89,
    "Square107x107Logo.png": 107,
    "Square142x142Logo.png": 142,
    "Square150x150Logo.png": 150,
    "Square284x284Logo.png": 284,
    "Square310x310Logo.png": 310,
    "StoreLogo.png": 50,
}

for name, sz in sizes.items():
    img = draw_icon(sz)
    img.save(OUT / name, "PNG")

# Build a multi-resolution .ico
ico_sizes = [(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)]
base = draw_icon(256)
base.save(OUT / "icon.ico", format="ICO", sizes=ico_sizes)

print(f"Wrote icons to {OUT}")
