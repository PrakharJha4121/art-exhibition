"""One-off import: clustered/*.zip -> public/art/<slug>/{web,thumb} + data/catalogue.json.

Usage (from exhibition-site/):  python scripts/import_clustered.py [path-to-clustered]
Titles and prices are placeholders; edit them in /admin afterwards.
"""
import csv, io, json, re, sys, uuid, zipfile
from pathlib import Path
from PIL import Image, ImageOps

SRC = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("../clustered")
OUT_PUBLIC = Path("public/art")
OUT_DATA = Path("data/catalogue.json")
WEB, THUMB = 1600, 520
PLACEHOLDER_PRICE = 5000
FEATURED_PER_COLLECTION = 3


def slugify(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")


def pretty(name: str) -> str:
    return name.replace("_", " ")


def save(img: Image.Image, path: Path, size: int, quality: int):
    im = img.copy()
    im.thumbnail((size, size))
    path.parent.mkdir(parents=True, exist_ok=True)
    im.save(path, "WEBP", quality=quality, method=4)
    return im.size


def main():
    sims = {}
    with open(SRC / "clusters.csv", encoding="utf-8") as f:
        for r in csv.DictReader(f):
            sims[(r["category"], r["file"])] = float(r["similarity_to_centre"])

    zips = sorted(SRC.glob("*.zip"))
    # keep a stable, readable order: Painting_Artwork..6, Exhibition, Wedding_Festival
    zips.sort(key=lambda p: (p.stem in ("Exhibition", "Wedding_Festival"), p.stem))
    collections, works = [], []

    for order, zp in enumerate(zips, start=1):
        cat = zp.stem
        slug = slugify(cat)
        collections.append({"slug": slug, "name": pretty(cat), "visible": True, "order": order})
        names = sorted(n for n in zipfile.ZipFile(zp).namelist() if n.lower().endswith((".jpg", ".jpeg", ".png", ".webp")))
        items = []
        with zipfile.ZipFile(zp) as z:
            for i, n in enumerate(names, start=1):
                try:
                    img = ImageOps.exif_transpose(Image.open(io.BytesIO(z.read(n)))).convert("RGB")
                except Exception as e:
                    print("skip", n, e)
                    continue
                stem = f"{i:03d}"
                w, h = save(img, OUT_PUBLIC / slug / "web" / f"{stem}.webp", WEB, 80)
                save(img, OUT_PUBLIC / slug / "thumb" / f"{stem}.webp", THUMB, 72)
                items.append((sims.get((cat, Path(n).name), 0.0), i, stem, w, h))
        top = {i for _, i, *_ in sorted(items, reverse=True)[:FEATURED_PER_COLLECTION]}
        for _, i, stem, w, h in items:
            works.append({
                "id": str(uuid.uuid4()),
                "sku": f"{slug[:3].upper()}-{i:03d}",
                "collection": slug,
                "title": f"{pretty(cat)} No. {i:03d}",
                "image": f"/art/{slug}/web/{stem}.webp",
                "thumb": f"/art/{slug}/thumb/{stem}.webp",
                "priceInr": PLACEHOLDER_PRICE,
                "dimensions": f"{w} x {h} px",
                "medium": "Painting",
                "status": "available",
                "featured": i in top,
            })
        print(f"{cat}: {len(items)} works")

    state = {
        "collections": collections,
        "works": works,
        "orders": [],
        "artist": {
            "name": "The Artist",
            "tagline": "Painter & storyteller",
            "bio": "Replace this with the artist's biography from the admin dashboard.",
            "statement": "Replace this with the artist's statement.",
            "email": "artist@example.com",
        },
        "settings": {"onlinePaymentsEnabled": False},
    }
    OUT_DATA.parent.mkdir(parents=True, exist_ok=True)
    OUT_DATA.write_text(json.dumps(state, indent=2), encoding="utf-8")
    print(f"Wrote {len(works)} works in {len(collections)} collections")


if __name__ == "__main__":
    main()
