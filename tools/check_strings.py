#!/usr/bin/env python3
"""Comprueba config/i18n/strings.csv: columnas completas, huecos {así}, saltos de línea y botones demasiado largos.

Uso: python3 tools/check_strings.py
"""
import csv
import re
import sys
from pathlib import Path

rows = list(csv.reader((Path(__file__).resolve().parent.parent / "config/i18n/strings.csv").open(encoding="utf-8")))
head, bad = rows[0], []
DENSE = {"ja", "zh_CN", "ko"}
for row in rows[1:]:
    if len(row) != len(head):
        bad.append(f"{row[0]}: {len(row)} columnas en vez de {len(head)}")
        continue
    for lang, text in zip(head[2:], row[2:]):
        if not text.strip():
            bad.append(f"{row[0]} [{lang}]: vacío")
        if sorted(re.findall(r"\{\w+\}", text)) != sorted(re.findall(r"\{\w+\}", row[1])):
            bad.append(f"{row[0]} [{lang}]: huecos distintos")
        if text.count("\\n") != row[1].count("\\n"):
            bad.append(f"{row[0]} [{lang}]: distinto número de saltos de línea")
        if row[0].startswith("ui.") and lang not in DENSE and len(row[1]) > 14 and len(text) > len(row[1]) * 1.7:
            bad.append(f"{row[0]} [{lang}]: {len(text)} letras frente a {len(row[1])}")
repeated = {r[0] for r in rows if sum(q[0] == r[0] for q in rows) > 1}
bad += [f"{key}: clave repetida" for key in sorted(repeated)]
print("\n".join(bad) if bad else f"{len(rows) - 1} textos correctos en {len(head) - 1} idiomas")
sys.exit(1 if bad else 0)
