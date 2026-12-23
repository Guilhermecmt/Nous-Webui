# -*- coding: utf-8 -*-
"""
Nous no Linux - abre a janela do Nous: navegador em modo aplicativo (sem abas nem barra
de endereco) quando ha' Chrome, Chromium, Edge, Brave ou Vivaldi; senao, uma aba no
navegador padrao. Tambem os avisos na tela (notify-send ou D-Bus).

A tela de carregamento e' servida por um servidor minimo em 127.0.0.1, nao aberta do
disco: navegador instalado por Snap ou Flatpak nao enxerga ~/.local.
"""
import http.server
import os
import shutil
import subprocess
import threading
import urllib.parse
from pathlib import Path

import comum as c

NATIVOS = ("google-chrome", "google-chrome-stable", "microsoft-edge", "microsoft-edge-stable",
           "chromium", "chromium-browser", "brave-browser", "vivaldi", "vivaldi-stable")
FLATPAKS = ("com.google.Chrome", "com.microsoft.Edge", "org.chromium.Chromium", "com.brave.Browser")


def _snap(exe):
    """O chromium do Ubuntu e' um Snap: nao grava em pastas escondidas (perfil proprio falha)."""
    real = os.path.realpath(exe)
    return "/snap/" in exe or real == "/usr/bin/snap" or (
        os.path.basename(exe).startswith("chromium") and os.path.exists("/snap/bin/chromium"))


def navegador():
    """(comando, aceita perfil proprio) do navegador em modo aplicativo, ou None."""
    escolhido = os.environ.get("NOUS_NAVEGADOR")
    if escolhido:
        return None if escolhido == "padrao" else ([escolhido], not _snap(escolhido))
    for n in NATIVOS:
        exe = shutil.which(n)
        if exe:
            return [exe], not _snap(exe)
    fl = shutil.which("flatpak")
    if fl:
        for a in FLATPAKS:
            if subprocess.run([fl, "info", a], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL).returncode == 0:
                return [fl, "run", a], False
    return None


def comando(url, tamanho="1280,860"):
    n = navegador()
    if n:
        cmd, perfil = n
        extra = ["--app=" + url, "--window-size=" + tamanho, "--class=Nous", "--no-first-run", "--no-default-browser-check"]
        if perfil:
            # perfil so' do Nous: a janela tem icone e lugar proprios e nao leva as extensoes da pessoa
            extra += ["--user-data-dir=" + str(c.BASE / "janela"), "--password-store=basic"]
        return cmd + extra
    for x in ("xdg-open", "sensible-browser", "gnome-open", "wslview"):
        if shutil.which(x):
            return [x, url]
    return None


def tem_tela():
    return bool(os.environ.get("DISPLAY") or os.environ.get("WAYLAND_DISPLAY"))


def abrir(url=c.URL):
    if os.environ.get("NOUS_SEM_NAVEGADOR") == "1":
        return False
    cmd = comando(url) if tem_tela() else None
    if not cmd:
        print("Abra no navegador: " + url, flush=True)
        return False
    try:
        c.soltar(cmd, "janela", dict(os.environ))
        return True
    except OSError as e:
        print("Não consegui abrir o navegador (%s). Abra: %s" % (e, url), flush=True)
        return False


def avisar(titulo, texto, erro=False):
    """Aviso na tela. Sem ambiente grafico, sai no terminal."""
    print("%s: %s" % (titulo, texto), flush=True)
    ico = str(c.DESTINO / "branding" / "assets" / "nous-selo.png")
    if shutil.which("notify-send"):
        cmd = ["notify-send", "-a", "Nous", "-i", ico, "-u", "critical" if erro else "normal", titulo, texto]
    elif shutil.which("gdbus"):
        cmd = ["gdbus", "call", "--session", "--dest", "org.freedesktop.Notifications", "--object-path",
               "/org/freedesktop/Notifications", "--method", "org.freedesktop.Notifications.Notify",
               "Nous", "0", ico, titulo, texto, "[]", "{}", "10000"]
    else:
        return False
    try:
        return subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=5).returncode == 0
    except (OSError, subprocess.SubprocessError):
        return False


# ------------------------------------------------------------------ tela de carregamento
TIPOS = {".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".webp": "image/webp",
         ".woff2": "font/woff2", ".png": "image/png", ".svg": "image/svg+xml"}


def arquivo_da_espera(caminho, app=None):
    """So' a tela de carregamento e o que ela usa (branding/); nada mais do disco."""
    app = Path(app or c.APP).resolve()
    p = urllib.parse.unquote(urllib.parse.urlsplit(caminho).path)
    if p == "/":
        p = "/launchers/loading.html"
    alvo = (app / p.lstrip("/")).resolve()
    permitido = alvo == app / "launchers" / "loading.html" or (app / "branding") in alvo.parents
    return alvo if permitido and alvo.suffix in TIPOS and alvo.is_file() else None


class _Espera(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        p = arquivo_da_espera(self.path)
        if not p:
            self.send_error(404)
            return
        corpo = p.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", TIPOS[p.suffix])
        self.send_header("Content-Length", str(len(corpo)))
        self.end_headers()
        self.wfile.write(corpo)

    def log_message(self, *a):
        pass


def servir_espera():
    """Endereco da tela de carregamento; vive enquanto este processo viver."""
    s = http.server.ThreadingHTTPServer(("127.0.0.1", 0), _Espera)
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return "http://127.0.0.1:%d/launchers/loading.html" % s.server_address[1]
