"""Añade o cambia textos en config/i18n/strings.csv sin abrirlo entero.

python3 tools/add_strings.py textos.txt          una línea por clave: clave|es|en|fr|de|it|pt_BR|ja|zh_CN|ko
python3 tools/add_strings.py --from otro.csv --base comun.csv   trae lo que otro cambió respecto a una base
Escribe \\n para un salto de línea. Después pasa tools/check_strings.py.
"""
import csv
import io
import sys
from pathlib import Path

PATH = Path(__file__).resolve().parent.parent / "config/i18n/strings.csv"


def load(path):
    rows = list(csv.reader(io.StringIO(Path(path).read_text(encoding="utf-8-sig"))))
    return rows[0], {r[0]: r for r in rows[1:] if r}


def main():
    args = sys.argv[1:]
    head, rows = load(PATH)
    if args and args[0] == "--from":
        theirs, base = load(args[1])[1], load(args[args.index("--base") + 1])[1]
        new = {k: r for k, r in theirs.items() if base.get(k) != r}
        for key in base.keys() - theirs.keys():
            rows.pop(key, None)
    else:
        new = {}
        for line in Path(args[0]).read_text(encoding="utf-8").splitlines():
            if not line.strip() or line.startswith("#"):
                continue
            cells = [c.strip() for c in line.split("|")]
            if len(cells) != len(head):
                sys.exit(f"{cells[0]}: {len(cells)} columnas y hacen falta {len(head)}")
            new[cells[0]] = cells
    rows.update(new)
    out = io.StringIO()
    writer = csv.writer(out, lineterminator="\n")
    writer.writerow(head)
    writer.writerows(rows.values())
    PATH.write_text(out.getvalue(), encoding="utf-8")
    print(f"{len(new)} textos añadidos o cambiados, {len(rows)} en total")


main()
