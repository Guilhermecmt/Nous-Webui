# -*- coding: utf-8 -*-
"""
Nous no Linux - libera a porta do celular no firewall. O equivalente de
launchers/celular-firewall.ps1 e a mesma resposta: {"perfil": None, "regra": bool}.

  firewalld (Fedora, openSUSE): porta aberta so' ate' reiniciar; o proprio sistema pede a senha.
  ufw (Ubuntu, Mint, quando ligado): pkexec pede a senha; NousData/celular/firewall-ufw lembra
  que a regra e' nossa, porque so' o administrador pode listar as regras.
  sem firewall ligado: nada a fazer, a porta ja' esta' livre.
"""
import re
import shutil
import subprocess
from pathlib import Path

NOME = "Nous - Usar no celular"


def _rodar(*cmd, tempo=120):
    try:
        r = subprocess.run(cmd, stdin=subprocess.DEVNULL, capture_output=True, text=True, errors="replace", timeout=tempo)
        return r.returncode, r.stdout.strip()
    except (OSError, subprocess.SubprocessError):
        return -1, ""


def ufw_ligado(conf="/etc/ufw/ufw.conf"):
    try:
        return bool(re.search(r"^\s*ENABLED\s*=\s*yes", Path(conf).read_text(encoding="utf-8"), re.I | re.M))
    except OSError:
        return False


def qual():
    if shutil.which("firewall-cmd") and _rodar("firewall-cmd", "--state", tempo=10)[0] == 0:
        return "firewalld"
    return "ufw" if ufw_ligado() else None


def _zona(ip):
    _c, saida = _rodar("ip", "-o", "-4", "addr", "show", tempo=5)
    m = re.search(r"^\d+:\s+(\S+)\s+inet %s/" % re.escape(ip or "-"), saida, re.M)
    if m:
        c, z = _rodar("firewall-cmd", "--get-zone-of-interface=" + m.group(1), tempo=10)
        if c == 0 and z:
            return z
    return _rodar("firewall-cmd", "--get-default-zone", tempo=10)[1]


def porta_na_lista(portas, porta):
    """'1025-65535/tcp 53/udp' cobre a 8999? (o Fedora Workstation ja' vem assim)"""
    for p in portas.split():
        m = re.fullmatch(r"(\d+)(?:-(\d+))?/tcp", p)
        if m and int(m.group(1)) <= porta <= int(m.group(2) or m.group(1)):
            return True
    return False


def acao(qual_acao, porta, pasta, ip=None):
    fw, marca, p = qual(), Path(pasta) / "firewall-ufw", "%d/tcp" % porta
    if fw == "firewalld":
        zona = ["--zone=" + _zona(ip)]
        def aberta():
            return porta_na_lista(_rodar("firewall-cmd", *zona, "--list-ports", tempo=10)[1], porta)
        nossa = Path(pasta) / "firewall-firewalld"
        if qual_acao == "Criar" and not aberta() and _rodar("firewall-cmd", *zona, "--add-port=" + p)[0] == 0:
            nossa.parent.mkdir(parents=True, exist_ok=True)
            nossa.write_text(zona[0], encoding="utf-8")
        elif qual_acao == "Remover":
            # so' fecha o que o Nous abriu; porta aberta pela pessoa ou pela distribuicao fica
            if not nossa.exists():
                return {"perfil": None, "regra": False}
            if _rodar("firewall-cmd", nossa.read_text(encoding="utf-8").strip(), "--remove-port=" + p)[0] == 0:
                nossa.unlink()
            return {"perfil": None, "regra": nossa.exists()}
        return {"perfil": None, "regra": aberta()}
    if fw == "ufw":
        if qual_acao == "Criar" and not marca.exists() and _rodar("pkexec", "ufw", "allow", p, "comment", NOME)[0] == 0:
            marca.parent.mkdir(parents=True, exist_ok=True)
            marca.write_text(p, encoding="utf-8")
        elif qual_acao == "Remover" and marca.exists() and _rodar("pkexec", "ufw", "delete", "allow", p)[0] == 0:
            marca.unlink()
        return {"perfil": None, "regra": marca.exists()}
    return {"perfil": None, "regra": qual_acao != "Remover"}
