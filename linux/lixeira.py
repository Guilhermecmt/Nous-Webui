# -*- coding: utf-8 -*-
"""Nous no Linux - manda um arquivo para a Lixeira (gio; senao, a regra do freedesktop.org).
Nunca apaga de vez: se nao der para guardar na Lixeira, devolve False e o arquivo fica."""
import os
import shutil
import subprocess
import time
import urllib.parse
from pathlib import Path


def _casa():
    x = os.environ.get("XDG_DATA_HOME") or ""
    return Path(x if os.path.isabs(x) else os.path.expanduser("~/.local/share")) / "Trash"


def mandar(caminho, usar_gio=True):
    p = Path(os.path.abspath(caminho))
    if not p.exists() and not p.is_symlink():
        return False
    if usar_gio and shutil.which("gio"):
        try:
            if subprocess.run(["gio", "trash", "--", str(p)], capture_output=True, timeout=20).returncode == 0:
                return True
        except (OSError, subprocess.SubprocessError):
            pass
    try:
        raiz = _casa()
        for d in ("files", "info"):
            (raiz / d).mkdir(parents=True, exist_ok=True, mode=0o700)
        n, nome = 1, p.name
        while True:      # o .trashinfo criado com "x" reserva o nome
            try:
                with open(raiz / "info" / (nome + ".trashinfo"), "x", encoding="utf-8") as f:
                    f.write("[Trash Info]\nPath=%s\nDeletionDate=%s\n" % (urllib.parse.quote(str(p)), time.strftime("%Y-%m-%dT%H:%M:%S")))
                break
            except FileExistsError:
                n += 1
                nome = "%s.%d%s" % (p.stem, n, p.suffix)
        try:
            shutil.move(str(p), str(raiz / "files" / nome))      # em outro disco, copia e so' entao apaga
        except OSError:
            (raiz / "info" / (nome + ".trashinfo")).unlink()
            return False
        return True
    except OSError:
        return False
