#!/usr/bin/env python3
"""Lleva el proyecto entero en varios .txt (un zip en base64, partido) y lo recompone.

  python3 pack_project.py pack              crea la carpeta <proyecto>-txt, con las partes, junto a la del proyecto
  python3 pack_project.py pack source       igual, pero solo la fuente: pocas partes de medio millón de caracteres, que
                                            caben en un documento de Google. Lo demás se copia del proyecto anterior o
                                            se genera al recomponer, con Node 22 y Chrome
  python3 pack_project.py unpack <carpeta con las partes> [proyecto anterior]
                                            recompone la carpeta <proyecto> donde se ejecuta

En un equipo sin Git LFS hay ficheros que solo son un puntero (fuentes, pasos). Viajan tal cual: al recomponer,
indica la carpeta donde ya tenías el proyecto y se rellenan desde ahí, comprobando que son exactamente los mismos.
Las partes que pasan por Documentos de Google sirven descargadas como .txt o como .docx.
"""
import base64
import binascii
import hashlib
import json
import lzma
import os
import re
import shutil
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
# Historial de git, caché de Godot y salidas que se regeneran.
SKIP_ROOT_DIRS = {".git", ".godot", "build", "dist"}
SKIP_FILES = {".DS_Store", "Thumbs.db"}
SKIP_SUFFIXES = {".mp4"}
# Cada parte ronda los 25 MB. En base64, 57 bytes ocupan una línea de 77.
LINE_BYTES = 57
PART_BYTES = 25_000_000 // 77 * LINE_BYTES
SOURCE_PART_BYTES = 500_000 // 77 * LINE_BYTES
PART_NAME = re.compile(r"(.+)\.parte(\d+)de(\d+)(?:\.txt|\.docx)*")
# El envío de solo fuente lleva esta lista: imágenes que faltan, con su huella.
OMITTED = "omitted.json"
GENERATORS = [
    ["textures.mjs"],
    ["build.mjs"],
    ["audio.mjs"],
    ["music.mjs"],
    ["preview/shot.mjs", "assets/world/diary", "--art", "--w=1000", "--h=800"],
    ["preview/shot.mjs", "assets/world/stamps", "--stamps"],
]


def pointer_hash(path):
    """Huella del fichero real si este es un puntero de Git LFS; None si ya es el real."""
    if path.stat().st_size > 200:
        return None
    text = path.read_bytes()
    if not text.startswith(b"version https://git-lfs"):
        return None
    return text.split(b"sha256:")[1].split()[0].decode()


def find_pointers(root):
    found = {}
    for path in (root / "assets").rglob("*"):
        if path.is_file() and pointer_hash(path):
            found[path] = pointer_hash(path)
    return found


def fill_pointers(target, previous):
    missing = []
    for path, wanted in find_pointers(target).items():
        stored = previous / ".git/lfs/objects" / wanted[:2] / wanted[2:4] / wanted
        for source in (previous / path.relative_to(target), stored):
            if source.is_file() and hashlib.sha256(source.read_bytes()).hexdigest() == wanted:
                shutil.copyfile(source, path)
                break
        else:
            missing.append(path.relative_to(target))
    return missing


def is_generated(relative):
    return relative.parts[:2] == ("assets", "world") and relative.suffix != ".import"


def is_image(path):
    return path.suffix.lower() in {".jpg", ".png"} and not pointer_hash(path)


def generate(target):
    """Genera mundo, sonido, música, láminas y sellos. Devuelve los pasos que fallan."""
    failed = []
    for step in GENERATORS:
        print("Generando:", step[0], *step[1:2], flush=True)
        try:
            done = subprocess.run(["node", f"tools/world/{step[0]}", *step[1:]], cwd=target, stdout=subprocess.DEVNULL)
        except FileNotFoundError:
            sys.exit(f"Falta Node 22. Instálalo, borra {target} y repite.")
        if done.returncode:
            failed.append("node tools/world/" + " ".join(step))
    return failed


def read_part(path, number, total):
    try:
        text = path.read_bytes()
        if path.suffix == ".docx":
            with zipfile.ZipFile(path) as document:
                text = re.sub(rb"<[^>]+>", b"", document.read("word/document.xml"))
        data = base64.decodebytes(text)
    except (binascii.Error, zipfile.BadZipFile):
        data = b""
    if not data or (number < total and len(data) not in (PART_BYTES, SOURCE_PART_BYTES)):
        sys.exit(f"La parte {number} no llegó entera: vuelve a descargarla.")
    return data


def find_parts(folder):
    """Partes que hay en la carpeta, por orden: [(ruta, proyecto, número, total)]."""
    found = [(path, PART_NAME.fullmatch(path.name)) for path in folder.iterdir()]
    return sorted(((path, m[1], int(m[2]), int(m[3])) for path, m in found if m), key=lambda part: part[2])


def pack(source_only=False):
    output = ROOT.parent / f"{ROOT.name}-txt"
    part_bytes = SOURCE_PART_BYTES if source_only else PART_BYTES
    count, omitted = 0, {}
    with tempfile.TemporaryFile() as raw:
        with zipfile.ZipFile(raw, "w", zipfile.ZIP_LZMA) as archive:
            for folder, dirs, files in os.walk(ROOT):
                folder = Path(folder)
                if folder == ROOT:
                    dirs[:] = [d for d in dirs if d not in SKIP_ROOT_DIRS]
                else:
                    # La entrada de la carpeta la conserva aunque se quede vacía.
                    archive.write(folder, folder.relative_to(ROOT))
                for name in files:
                    path = folder / name
                    if name in SKIP_FILES or path.suffix.lower() in SKIP_SUFFIXES:
                        continue
                    relative = path.relative_to(ROOT)
                    if source_only and is_generated(relative):
                        continue
                    if source_only and is_image(path):
                        omitted[relative.as_posix()] = hashlib.sha256(path.read_bytes()).hexdigest()
                        continue
                    archive.write(path, relative)
                    count += 1
            if source_only:
                archive.writestr(OMITTED, json.dumps(omitted))
        total = -(-raw.tell() // part_bytes)
        raw.seek(0)
        output.mkdir(exist_ok=True)
        for path, *_ in find_parts(output):
            path.unlink()
        for number in range(1, total + 1):
            (output / f"{ROOT.name}.parte{number:02}de{total:02}.txt").write_bytes(base64.encodebytes(raw.read(part_bytes)))
    size = sum(path.stat().st_size for path, *_ in find_parts(output))
    print(f"{count} ficheros en {total} partes, {size / 1e6:.1f} MB en total: {output}")
    pointers = len(find_pointers(ROOT))
    if pointers:
        print(f"{pointers} son punteros de Git LFS. En el otro equipo: unpack <carpeta con las partes> <carpeta del proyecto anterior>")


def unpack(folder, previous=None):
    parts = find_parts(folder)
    if not parts:
        sys.exit(f"No hay partes (.parte01deNN.txt) en {folder}.")
    if len({(name, total) for _, name, _, total in parts}) > 1:
        sys.exit(f"En {folder} hay partes de dos envíos distintos: deja solo las del último.")
    _, name, _, total = parts[0]
    lost = sorted(set(range(1, total + 1)) - {number for _, _, number, _ in parts})
    if lost:
        sys.exit(f"Faltan {len(lost)} de {total} partes: {', '.join(map(str, lost))}.")
    target = Path.cwd() / name
    if target.exists():
        sys.exit(f"Ya existe {target}: muévela o ejecuta el script en otra carpeta.")
    with tempfile.TemporaryFile() as raw:
        for path, _, number, _ in parts:
            raw.write(read_part(path, number, total))
        try:
            with zipfile.ZipFile(raw) as archive:
                archive.extractall(target)
        except (zipfile.BadZipFile, lzma.LZMAError, EOFError) as error:
            shutil.rmtree(target, ignore_errors=True)
            sys.exit(f"Alguna parte está dañada o es de otro envío: vuelve a descargarlas. ({error})")
    print(f"Proyecto recompuesto en {target}")
    missing = fill_pointers(target, previous) if previous else list(find_pointers(target))
    if (target / OMITTED).is_file():
        finish_source(target, previous)
    if missing:
        print(f"Faltan {len(missing)} ficheros de Git LFS, por ejemplo {missing[0]}.")
        print("Vuelve a recomponer indicando la carpeta del proyecto anterior, o cópialos de allí.")


def finish_source(target, previous):
    omitted = json.loads((target / OMITTED).read_text())
    (target / OMITTED).unlink()
    lost = []
    for name, wanted in omitted.items():
        source = previous / name if previous else None
        if source and source.is_file() and hashlib.sha256(source.read_bytes()).hexdigest() == wanted:
            (target / name).parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(source, target / name)
        else:
            lost.append(name)
    textures = [name for name in lost if name.startswith("assets/")]
    if textures:
        print(f"FALTAN {len(textures)} texturas del proyecto anterior, por ejemplo {textures[0]}. Sin ellas no se ve bien.")
    if len(lost) > len(textures):
        print(f"No vienen {len(lost) - len(textures)} imágenes de documentación y tienda. No hacen falta para jugar.")
    for command in generate(target):
        print(f"FALLÓ, repítelo desde {target}: {command}")


if __name__ == "__main__":
    args = sys.argv[1:]
    if args == ["pack"]:
        pack()
    elif args == ["pack", "source"]:
        pack(source_only=True)
    elif len(args) in (2, 3) and args[0] == "unpack":
        unpack(*(Path(arg) for arg in args[1:]))
    else:
        sys.exit(__doc__)
