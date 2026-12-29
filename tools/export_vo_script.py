"""
Genera game/GUION_VO_ES_EN.md, la hoja de grabación de las voces, desde config/i18n/strings.csv.

Uso: python3 tools/export_vo_script.py
"""

import csv
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CSV_PATH = ROOT / "config/i18n/strings.csv"
OUT_PATH = ROOT / "game/GUION_VO_ES_EN.md"

# Las demás líneas son del protagonista.
SPEAKERS = [
    (r"vo\.ch1\.station_|vo\.ch6\.radio_|vo\.ch\d\.pa(_\d)?$", "Megafonía y radio"),
    (r"vo\.memory_\d|vo\.ch5\.phone_2", "Voz infantil"),
    (r"vo\.hand\.mio|vo\.ch7\.bell_[12]|vo\.end\.(give_3|ask_4)", "Mio"),
    (r"vo\.ch6\.knock|vo\.ch6\.visit_|vo\.ch8\.conductor_|vo\.end\.(give_2|ask_[23])|vo\.caught", "El Revisor"),
]
DIRECTION = {
    "Protagonista": "Edad y género abiertos. Habla para sí, bajo y seco. Nunca explica lo que ya se ve.",
    "Mio": "Cerca de los sesenta, cálida y cansada. Regaña con cariño.",
    "Voz infantil": "Siete años, muy tranquila, como si jugara. No busca dar miedo.",
    "El Revisor": "Cortés, sin prisa, sin respirar entre palabras. Mismo volumen siempre: el miedo está en que no lo sube.",
    "Megafonía y radio": "Voz oficial de estación, amable y plana, pasada por un altavoz viejo.",
}


def speaker_of(key: str) -> str:
    return next((name for pattern, name in SPEAKERS if re.match(pattern, key)), "Protagonista")


def main() -> None:
    with CSV_PATH.open(encoding="utf-8", newline="") as f:
        rows = [(r[0], r[1], r[2]) for r in csv.reader(f) if len(r) >= 3 and r[0].startswith("vo.")]
    groups: dict[str, list[tuple[str, str, str]]] = {name: [] for name in DIRECTION}
    for row in rows:
        groups[speaker_of(row[0])].append(row)
    seconds = sum(1.3 + len(es) / 17 for _, es, _ in rows)
    out = [
        "# Guion de voces ES / EN",
        "",
        "> Hoja generada con `python3 tools/export_vo_script.py` desde `config/i18n/strings.csv`: se edita el CSV, no este fichero.",
        "",
        f"{len(rows)} líneas y unos {seconds / 60:.0f} minutos por idioma, calculados por tiempo de lectura.",
        "",
        "Cada grabación va en `assets/audio/vo/<es|en>/<clave>.ogg`, por ejemplo `assets/audio/vo/es/vo.ch6.knock.ogg`. "
        "El juego la usa en cuanto existe, sin tocar código, y alarga el subtítulo si la voz dura más. Las líneas sin fichero salen solo como subtítulo.",
        "",
        "Formato: OGG Vorbis, mono, 48 kHz, −16 LUFS, pico máximo −1,5 dBTP, menos de 40 ms de silencio al principio y al final. "
        "Sin reverberación grabada: la pone el juego. Si una voz se hace con IA, el modelo, la versión y la licencia se apuntan en `CREDITS.md`.",
    ]
    for name, lines in groups.items():
        out += ["", f"## {name} ({len(lines)})", "", DIRECTION[name], "", "| Clave | Español | English |", "|---|---|---|"]
        out += [f"| `{k}` | {es} | {en} |".replace("\\n", " ") for k, es, en in lines]
    OUT_PATH.write_text("\n".join(out) + "\n", encoding="utf-8")
    print(f"{OUT_PATH.relative_to(ROOT)}: {len(rows)} líneas")


if __name__ == "__main__":
    main()
