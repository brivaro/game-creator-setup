"""
Exports the ES/EN Voiceover Recording & Local TTS Sheet from:
  - config/narrative/chapter_beats.gd
  - config/i18n/strings.csv

Output: game/GUION_VO_ES_EN.md (ready for Phase 5 studio/local TTS & Steam Section 3 tracking).

Usage:
    python3 tools/export_vo_script.py
"""

import csv
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BEATS_PATH = os.path.join(ROOT, "config", "narrative", "chapter_beats.gd")
CSV_PATH = os.path.join(ROOT, "config", "i18n", "strings.csv")
OUT_PATH = os.path.join(ROOT, "game", "GUION_VO_ES_EN.md")


def load_strings():
    strings = {}
    with open(CSV_PATH, "r", encoding="utf-8", newline="") as f:
        reader = csv.reader(f)
        header = next(reader, None)
        if not header:
            return strings
        for row in reader:
            if len(row) >= 3 and row[0].strip():
                strings[row[0].strip()] = {"es": row[1].strip(), "en": row[2].strip()}
    return strings


def load_beats():
    beats = []
    pat = re.compile(
        r'\{"id":\s*"([^"]+)",\s*"chapter":\s*(\d+),\s*"speaker":\s*"([^"]+)",\s*"text_key":\s*"([^"]+)",\s*"mood":\s*"([^"]+)",\s*"duration_sec":\s*([\d.]+)\}'
    )
    with open(BEATS_PATH, "r", encoding="utf-8") as f:
        for line in f:
            m = pat.search(line)
            if m:
                beats.append(
                    {
                        "id": m.group(1),
                        "chapter": int(m.group(2)),
                        "speaker": m.group(3),
                        "text_key": m.group(4),
                        "mood": m.group(5),
                        "duration_sec": float(m.group(6)),
                    }
                )
    return beats


def main():
    strings = load_strings()
    beats = load_beats()
    total_sec = sum(b["duration_sec"] for b in beats)

    lines = [
        "# Guion de Voces ES / EN — Proyecto Marea de Verano (`SummerTide`)",
        "",
        "> Generado automáticamente desde `config/narrative/chapter_beats.gd` y `config/i18n/strings.csv` con `python3 tools/export_vo_script.py`.",
        f"> **Total de líneas:** {len(beats)} · **Duración estimada:** ~{total_sec:.1f} s por idioma.",
        "> **Steamworks Sección 3:** si se generan con IA local (p. ej. Piper / Kokoro / XTTS con licencia comercial verificada), registrar modelo, versión y licencia exacta en `CREDITS.md`.",
        "",
        "| ID | Cap. | Tono (`mood`) | Dur. | Línea ES (`es`) | Línea EN (`en`) | Archivo sugerido |",
        "|---|---|---|---|---|---|---|",
    ]
    for b in beats:
        txt = strings.get(b["text_key"], {"es": f"[MISSING: {b['text_key']}]", "en": f"[MISSING: {b['text_key']}]"})
        es = txt["es"].replace("|", "\\|")
        en = txt["en"].replace("|", "\\|")
        lines.append(
            f"| `{b['id']}` | Cap. {b['chapter']} | `{b['mood']}` | {b['duration_sec']:.1f}s | {es} | {en} | `assets/audio/vo/{{lang}}/{b['id']}.ogg` |"
        )

    lines += [
        "",
        "## Notas de Dirección e Ingesta",
        "- Formato recomendado: **OGG Vorbis**, mono, **48 kHz**, normalizado a **-16 LUFS** (pico máx. -1.5 dBTP).",
        "- Recortar silencios iniciales/finales (*transients*) a <40 ms para que el *sidechain ducking* en `Ambience`/`Music` entre con precisión.",
        "- Cero nombres reales ni marcas registradas.",
        "",
    ]

    with open(OUT_PATH, "w", encoding="utf-8") as f:
        f.write("\n".join(lines))
    print(f"[SummerTide] Wrote {OUT_PATH} ({len(beats)} beats, ~{total_sec:.1f}s)")


if __name__ == "__main__":
    main()
