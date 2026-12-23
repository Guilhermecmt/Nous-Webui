# -*- coding: utf-8 -*-
"""
Nous no Linux - placa de video e memoria, com os mesmos campos que o monitor le no Windows:
ded_* e' a memoria da placa, shr_* a memoria do PC que a placa pode usar.
AMD e Intel pelo /sys do kernel; NVIDIA pelo nvidia-smi, que vem com o driver.
"""
import glob
import os
import re
import shutil
import subprocess

FABRICANTES = {"0x1002": "AMD", "0x10de": "NVIDIA", "0x8086": "Intel"}


def _ler(p):
    try:
        with open(p, encoding="utf-8", errors="replace") as f:
            return f.read().strip()
    except OSError:
        return ""


def _int(p):
    t = _ler(p)
    return int(t) if t.isdigit() else 0


def _nome_pci(dev):
    """Nome comercial pelo lspci; o kernel so' sabe os numeros. Sem lspci, so' o fabricante."""
    marca = FABRICANTES.get(_ler(dev + "/vendor"), "")
    if shutil.which("lspci"):
        try:
            t = subprocess.run(["lspci", "-s", os.path.basename(os.path.realpath(dev))], capture_output=True, text=True,
                               errors="replace", timeout=5).stdout
            m = re.findall(r"\[([^\]]+)\]", t.split(": ", 1)[-1])
            uteis = [x for x in m if x not in ("AMD/ATI", "VGA controller")]
            if uteis:
                return ("%s %s" % (marca, uteis[-1])).strip()
        except (OSError, subprocess.SubprocessError):
            pass
    return ("Placa " + marca).strip() if marca else ""


def _nvidia():
    if not shutil.which("nvidia-smi"):
        return None
    try:
        t = subprocess.run(["nvidia-smi", "--query-gpu=name,memory.total,memory.used", "--format=csv,noheader,nounits"],
                           capture_output=True, text=True, timeout=8).stdout
    except (OSError, subprocess.SubprocessError):
        return None
    placas = []
    for linha in t.splitlines():
        p = [x.strip() for x in linha.rsplit(",", 2)]
        if len(p) == 3 and p[1].isdigit():
            placas.append({"gpu_name": p[0], "ded_total": int(p[1]) << 20,
                           "ded_used": (int(p[2]) << 20) if p[2].isdigit() else 0, "shr_used": 0})
    return max(placas, key=lambda x: x["ded_total"]) if placas else None


def _kernel(raiz):
    melhor = None
    for dev in sorted(glob.glob(raiz + "/class/drm/card[0-9]*/device")):
        if "-" in os.path.basename(os.path.dirname(dev)):      # card0-HDMI-A-1 e' uma saida, nao uma placa
            continue
        g = {"dev": dev, "ded_total": _int(dev + "/mem_info_vram_total"), "ded_used": _int(dev + "/mem_info_vram_used"),
             "shr_used": _int(dev + "/mem_info_gtt_used")}
        if melhor is None or g["ded_total"] > melhor["ded_total"]:
            melhor = g
    if melhor:
        melhor["gpu_name"] = _nome_pci(melhor.pop("dev"))
    return melhor


def ler(raiz="/sys", meminfo="/proc/meminfo"):
    g = _nvidia() or _kernel(raiz) or {"gpu_name": "", "ded_total": 0, "ded_used": 0, "shr_used": 0}
    m = re.search(r"MemTotal:\s+(\d+)", _ler(meminfo))
    ram = int(m.group(1)) * 1024 if m else 0
    # velocidade e pentes da memoria so' com administrador (dmidecode): o monitor usa um valor tipico
    g.update(ram_total=ram, shr_total=ram // 2, ram_mts=0, ram_dimms=0)
    return g
