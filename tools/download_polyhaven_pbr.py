"""
Summer Tide — Downloads real CC0 1K PBR textures (Diffuse, nor_gl, Rough) from Poly Haven API.
All downloaded assets are CC0 (Public Domain) and recorded in CREDITS.md.
"""

import json
import os
import urllib.request

OUT_DIR = os.path.join("assets", "textures", "pbr_cc0")
UA = {"User-Agent": "SummerTideDev/1.0"}

ASSET_MAP = {
    "asphalt": "asphalt_02",
    "cobble": "cobblestone_01",
    "gravel": "gravel_concrete",
    "wood": "wood_planks",
    "dark_wood": "dark_wooden_planks",
    "stucco": "grey_plaster",
    "concrete": "brushed_concrete",
    "sand": "coast_sand_01",
    "grass": "grass_ground",
    "roof": "grey_roof_tiles",
    "bark": "bark_brown_01",
    "metal": "metal_plate",
    "corrugated": "corrugated_iron",
    "forest": "forest_ground_04",
}

CHANNEL_KEYS = {
    "albedo": ("Diffuse", "diff", "albedo"),
    "normal": ("nor_gl", "Normal"),
    "rough": ("Rough", "rough"),
}


def fetch_json(url):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=20) as r:
        return json.loads(r.read())


def download_file(url, dest):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=30) as r:
        with open(dest, "wb") as f:
            f.write(r.read())


def find_map_url(files_json, keys):
    for k in keys:
        node = files_json.get(k)
        if not node or not isinstance(node, dict):
            continue
        res = node.get("1k")
        if not res or not isinstance(res, dict):
            continue
        for fmt in ("jpg", "png"):
            if fmt in res and "url" in res[fmt]:
                return res[fmt]["url"], fmt
    return None, None


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    for slot, asset_id in ASSET_MAP.items():
        try:
            meta = fetch_json(f"https://api.polyhaven.com/files/{asset_id}")
        except Exception as e:
            print(f"[SKIP] {slot} ({asset_id}): {e}")
            continue
        for ch, keys in CHANNEL_KEYS.items():
            url, fmt = find_map_url(meta, keys)
            if not url:
                print(f"  [MISS] {slot}.{ch} in {asset_id}")
                continue
            dest = os.path.join(OUT_DIR, f"{slot}_{ch}.{fmt}")
            if os.path.exists(dest) and os.path.getsize(dest) > 1000:
                print(f"  [CACHED] {dest}")
                continue
            try:
                download_file(url, dest)
                print(f"  [OK] {dest} ({os.path.getsize(dest) // 1024} KB)")
            except Exception as e:
                print(f"  [ERR] {slot}.{ch}: {e}")


if __name__ == "__main__":
    main()
