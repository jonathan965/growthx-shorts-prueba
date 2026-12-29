#!/usr/bin/env python3
"""Combine 9 rendered PinkCellShort QA stills into a crisp labeled 3x3 contact sheet."""
import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IN_DIR = os.path.join(ROOT, "out", "pink_cell", "qa_stills")
OUT_PATH = os.path.join(ROOT, "out", "pink_cell", "qa_contact_sheet.png")

ITEMS = [
    ("01_f0_0.0s.png",       "01 | f0 (0.0s) Frame 0 Hook"),
    ("02_f6_0.2s.png",       "02 | f6 (0.2s) Kick + Hook"),
    ("03_cell_1979.png",     "03 | f295 (9.8s) Seattle 1979"),
    ("04_office_idea.png",   "04 | f440 (14.7s) Office Idea"),
    ("05_central_doubt.png", "05 | f560 (18.7s) Central Doubt"),
    ("06_paint_pink.png",    "06 | f720 (24.0s) Painting P-618"),
    ("07_pink_calm_156.png", "07 | f960 (32.0s) Day 156 Calm"),
    ("08_golden_30min.png",  "08 | f1228 (40.9s) Golden 30:00"),
    ("09_loop_end.png",      "09 | f1320 (44.0s) Loop Ending"),
]

TW, TH = 540, 960
PAD = 18
LABEL_H = 44
SHEET_W = TW * 3 + PAD * 4
SHEET_H = (TH + LABEL_H) * 3 + PAD * 4

def main():
    sheet = Image.new("RGB", (SHEET_W, SHEET_H), (22, 18, 28))
    draw = ImageDraw.Draw(sheet)
    try:
        font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 26)
    except Exception:
        font = ImageFont.load_default()

    for idx, (fname, label) in enumerate(ITEMS):
        col = idx % 3
        row = idx // 3
        x = PAD + col * (TW + PAD)
        y = PAD + row * (TH + LABEL_H + PAD)
        draw.rectangle([x, y, x + TW, y + LABEL_H], fill=(38, 30, 48))
        draw.text((x + 14, y + 8), label, fill=(255, 255, 255), font=font)
        img = Image.open(os.path.join(IN_DIR, fname)).convert("RGB").resize((TW, TH), Image.Resampling.LANCZOS)
        sheet.paste(img, (x, y + LABEL_H))

    sheet.save(OUT_PATH, "PNG")
    print(f"Saved contact sheet: {OUT_PATH} ({SHEET_W}x{SHEET_H})")

if __name__ == "__main__":
    main()
