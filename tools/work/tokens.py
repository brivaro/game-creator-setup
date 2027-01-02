"""Une tres versiones de un fichero palabra a palabra, para las líneas larguísimas del generador.

python3 tools/work/tokens.py base nuestro suyo salida [--nuestro|--suyo]
Sin la última opción avisa y sale con 1 si los dos lados cambian las mismas palabras; con ella, manda ese lado en lo que choca.
"""
import re
import subprocess
import sys
import tempfile
from pathlib import Path

SPLIT = re.compile(r"(\n|\s+|[A-Za-z_]\w*|\d+(?:\.\d+)?|.)")


def explode(path, folder, name):
    out = folder / name
    out.write_text("\n".join(t.replace("\n", "\x01") for t in SPLIT.findall(Path(path).read_text(encoding="utf-8"))) + "\n", encoding="utf-8")
    return str(out)


def main(base, ours, theirs, target, wins=None):
    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        names = [explode(ours, tmp, "nuestro"), explode(base, tmp, "base"), explode(theirs, tmp, "suyo")]
        done = subprocess.run(["git", "merge-file", "-p", {"--nuestro": "--ours", "--suyo": "--theirs"}.get(wins, "--diff3"), *names], capture_output=True, text=True, encoding="utf-8")
    text = done.stdout
    if done.returncode:
        for hunk in re.findall(r"<<<<<<< .*?>>>>>>> [^\n]*", text, re.S)[:12]:
            print("CHOQUE", "".join(hunk.split("\n")).replace("\x01", "⏎")[:700], "\n")
        print(f"{target}: {done.returncode} choques")
        return 1
    Path(target).write_text("".join(text.split("\n")).replace("\x01", "\n"), encoding="utf-8")
    print(f"{target}: unido")
    return 0


if __name__ == "__main__":
    if len(sys.argv) not in (5, 6):
        sys.exit(__doc__)
    sys.exit(main(*sys.argv[1:]))
