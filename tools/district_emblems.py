"""Draw the five district badges on a 16×16 pixel grid."""
from pathlib import Path
from PIL import Image, ImageDraw

OUTPUT = Path(__file__).resolve().parents[1] / "assets/final/icon/district"

BADGES = {
    "ironworks": ("#bf805c", [
        (2,8,13,13), (3,3,5,8), (9,5,11,8), (6,7,8,9), (12,7,13,9),
        (4,10,5,11,"#fff0c8"), (8,10,9,11,"#fff0c8"), (11,10,12,11,"#734733"),
    ]),
    "golden_spire": ("#d0af64", [
        (2,11,13,12), (4,8,11,11), (5,5,10,8), (7,2,8,6),
        (6,7,6,9,"#fff2c2"), (8,5,8,6,"#fff2c2"), (8,9,9,11,"#534321"),
    ]),
    "neon_row": ("#cc81bc", [
        (4,3,11,12), (5,4,10,11,"#66346d"), (7,4,9,5,"#fbd1ec"),
        (6,6,8,7,"#fbd1ec"), (7,8,9,9,"#fbd1ec"), (6,10,7,11,"#fbd1ec"),
        (2,6,3,6), (12,9,13,9),
    ]),
    "underbelly": ("#8eac8a", [
        (3,5,12,12), (5,3,10,5), (5,7,10,12,"#26352e"),
        (6,6,9,7,"#26352e"), (6,10,9,10,"#6b8d73"), (7,12,8,13,"#c0d0a6"),
    ]),
    "nexus": ("#72bdcf", [
        (4,4,11,11), (6,6,9,9,"#244c62"), (7,7,8,8,"#c1f3eb"),
        (5,2,5,3), (10,2,10,3), (5,12,5,13), (10,12,10,13),
        (2,5,3,5), (2,10,3,10), (12,5,13,5), (12,10,13,10),
    ]),
}

def main():
    OUTPUT.mkdir(parents=True, exist_ok=True)
    for name, (color, shapes) in BADGES.items():
        tile = Image.new("RGBA", (16,16))
        draw = ImageDraw.Draw(tile)
        draw.polygon([(3,0),(12,0),(15,3),(15,12),(12,15),(3,15),(0,12),(0,3)],
                     fill="#171c20", outline=color)
        for x0,y0,x1,y1,*accent in shapes:
            draw.rectangle((x0,y0,x1,y1), fill=accent[0] if accent else color)
        tile.resize((64,64), Image.Resampling.NEAREST).save(OUTPUT / f"district_{name}.png")

if __name__ == "__main__":
    main()
