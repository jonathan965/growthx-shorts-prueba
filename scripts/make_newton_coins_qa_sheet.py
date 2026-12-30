#!/usr/bin/env python3
"""Combine 8 rendered NewtonCoinsShort QA stills into a crisp labeled 4x2 contact sheet."""
import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IN_DIR = os.path.join(ROOT, "out", "newton_coins", "qa_stills")
OUT_PATH = os.path.join(ROOT, "out", "newton_coins", "qa_contact_sheet.png")

ITEMS = [
    ("01_f0_hook.png",            "01 | f0 (0.0s) Frame 0 Hook"),
    ("02_impact_sparks.png",      "02 | f15 (0.50s) Silver Impact"),
    ("03_dark_workshop_file.png", "03 | f360 (12.0s) Workshop File"),
    ("04_chalkboard_scam.png",    "04 | f505 (16.8s) Chalkboard"),
    ("05_macro_ridges_3d.png",    "05 | f862 (28.7s) Macro Ridged"),
    ("06_recoinage_1696.png",     "06 | f990 (33.0s) Recoinage 1696"),
    ("07_golden_payoff.png",      "07 | f1145 (38.2s) Golden Payoff"),
    ("08_loop_orgulloso.png",     "08 | f1350 (45.0s) Loop orgulloso"),
]

COLS, ROWS = 4, 2
TW, TH = 480, 853
PAD = 18
LABEL_H = 44
SHEET_W = TW * COLS + PAD * (COLS + 1)
SHEET_H = (TH + LABEL_H) * ROWS + PAD * (ROWS + 1)

def main():
    sheet = Image.new("RGB", (SHEET_W, SHEET_H), (20, 22, 30))
    draw = ImageDraw.Draw(sheet)
    try:
        font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 22)
    except Exception:
        font = ImageFont.load_default()

    for idx, (fname, label) in enumerate(ITEMS):
        col = idx % COLS
        row = idx // COLS
        x = PAD + col * (TW + PAD)
        y = PAD + row * (TH + LABEL_H + PAD)
        draw.rectangle([x, y, x + TW, y + LABEL_H], fill=(34, 38, 52))
        draw.text((x + 12, y + 10), label, fill=(242, 246, 255), font=font)
        img = Image.open(os.path.join(IN_DIR, fname)).convert("RGB").resize((TW, TH), Image.Resampling.LANCZOS)
        sheet.paste(img, (x, y + LABEL_H))

    sheet.save(OUT_PATH, "PNG")
    print(f"Saved contact sheet: {OUT_PATH} ({SHEET_W}x{SHEET_H})")

if __name__ == "__main__":
    main()
