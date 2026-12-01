#!/usr/bin/env python3
"""Génère l'atlas de police bitmap du planétarium (assets/images/textures/font-atlas.png +
assets/data/font-metrics.json), consommés par src/helpers/planetarium/utils/BitmapText.ts.

Pourquoi un script plutôt qu'un atlas livré tel quel : la police utilisée peut changer (ex. passer
de la police héritée de `main` à ZTNature, la police de marque de l'app) sans avoir à retoucher le
code de rendu (BitmapText.ts) — seul CAP_HEIGHT y dépend du choix de police, et uniquement pour le
centrage vertical du bloc de texte.

Dépendances : Pillow (déjà utilisée par l'agent qui a écrit ce script, pas une nouvelle dépendance
du projet React Native — ce script ne tourne jamais dans l'app, seulement en local/CI pour
régénérer l'atlas). Lancer depuis la racine du dépôt : `python3 scripts/generate-planetarium-font-atlas.py`.
"""

import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

REPO_ROOT = Path(__file__).resolve().parent.parent
FONT_PATH = REPO_ROOT / "assets/fonts/ZTNature-Regular.ttf"
OUT_PNG = REPO_ROOT / "assets/images/textures/font-atlas.png"
OUT_JSON = REPO_ROOT / "assets/data/font-metrics.json"

FONT_SIZE = 64
PADDING = 4
ATLAS_WIDTH = 512

# Jeu de caractères couvert : ASCII imprimable minimal utilisé par le planétarium (coordonnées de
# grille, abréviations de constellation, boussole, noms repliés en ASCII — voir
# foldToAsciiForBitmapFont dans BitmapText.ts) + l'apostrophe (noms de DSO avec élision, ex.
# "Trompe d'éléphant"). Toujours PAS d'accents ni de °: un texte qui en a besoin passe par
# foldToAsciiForBitmapFont plutôt que d'alourdir cet atlas pour des glyphes rares dans l'app.
CHARS = list(" +,-./0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ\\abcdefghijklmnopqrstuvwxyz'")


def main() -> None:
    font = ImageFont.truetype(str(FONT_PATH), FONT_SIZE)

    glyphs = {}
    for ch in CHARS:
        # anchor="ls" (left-baseline) : bbox exprimée RELATIVEMENT à la ligne de base (top <= 0 =
        # au-dessus, bottom > 0 = jambage sous la ligne de base) — exactement ce dont BitmapText.ts
        # a besoin pour positionner chaque glyphe sans cas particulier par lettre.
        left, top, right, bottom = font.getbbox(ch, anchor="ls")
        glyphs[ch] = {
            "left": left,
            "top": top,
            "width": max(1, right - left),
            "height": max(1, bottom - top),
            "advance": font.getlength(ch),
        }

    # Empaquetage "étagère" (shelf packing) : avance en X tant que ça rentre dans ATLAS_WIDTH, sinon
    # passe à la rangée suivante. Largement suffisant pour ~70 glyphes, pas besoin d'un algorithme
    # de bin-packing plus sophistiqué.
    x = y = PADDING
    row_height = 0
    positions = {}
    for ch, g in glyphs.items():
        if x + g["width"] + PADDING > ATLAS_WIDTH:
            x = PADDING
            y += row_height + PADDING
            row_height = 0
        positions[ch] = (x, y)
        row_height = max(row_height, g["height"])
        x += g["width"] + PADDING

    atlas_height = ((y + row_height + PADDING + 3) // 4) * 4

    atlas = Image.new("RGBA", (ATLAS_WIDTH, atlas_height), (0, 0, 0, 0))
    draw = ImageDraw.Draw(atlas)

    chars_metrics = {}
    for ch, g in glyphs.items():
        px, py = positions[ch]
        # anchor="ls" (left-baseline) au dessin, LE MÊME anchor qu'à la mesure (getbbox ci-dessus) —
        # c'est ce qui garantit que (px - left, py - top) place l'ink EXACTEMENT dans le rectangle
        # (px, py, px+width, py+height) qu'on enregistre dans les métriques. Un bug précédent dessinait
        # avec anchor="la" (ascendeur, une référence DIFFÉRENTE de la ligne de base) tout en mesurant
        # avec "ls" : les deux repères ne coïncidant pas, chaque glyphe se retrouvait décalé par
        # rapport à la case que les métriques lui attribuaient (texte illisible une fois rendu).
        draw.text((px - g["left"], py - g["top"]), ch, font=font, fill=(255, 255, 255, 255), anchor="ls")

        chars_metrics[ch] = {
            "u0": px / ATLAS_WIDTH,
            "v0": py / atlas_height,
            "u1": (px + g["width"]) / ATLAS_WIDTH,
            "v1": (py + g["height"]) / atlas_height,
            "width": g["width"],
            "height": g["height"],
            "advance": g["advance"],
            "top": -g["top"],
        }

    OUT_PNG.parent.mkdir(parents=True, exist_ok=True)
    OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    atlas.save(OUT_PNG)
    OUT_JSON.write_text(json.dumps({"atlas": {"width": ATLAS_WIDTH, "height": atlas_height, "fontSize": FONT_SIZE}, "chars": chars_metrics}))

    cap = chars_metrics["H"]["top"]
    print(f"Atlas : {OUT_PNG} ({ATLAS_WIDTH}x{atlas_height}, {len(chars_metrics)} glyphes)")
    print(f"Métriques : {OUT_JSON}")
    print(f"CAP_HEIGHT mesuré (glyphe 'H') = {cap} — à reporter dans BitmapText.ts si ce script change de police/taille.")


if __name__ == "__main__":
    main()
