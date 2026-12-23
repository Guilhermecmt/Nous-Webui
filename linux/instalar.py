# -*- coding: utf-8 -*-
"""
Nous no Linux - instalador (chamado pelo instalar.sh, que ja' deixou o Python e o uv em
app/runtime). Tudo na pasta da pessoa, sem senha de administrador. Rodar de novo conserta
ou completa a instalacao; conversas e configuracoes ficam como estao.
"""
import argparse
import os
import shutil
import subprocess
import sys
import time
from pathlib import Path

import comum as c
import ligar
import pecas

NAO_COPIAR = ("bkp", "node_modules", "__pycache__", ".git", "runtime", "bin", "dist")
NAO_COPIAR_ARQ = (".sqlite", ".log", ".local", ".pyc", ".webui_secret_key")
APLICATIVOS = c.COMPARTILHADO / "applications"
ICONES = c.COMPARTILHADO / "icons" / "hicolor" / "512x512" / "apps"
COMANDO = c.CASA / ".local" / "bin" / "nous"
MARCA_COMANDO = "# comando do Nous (criado pelo instalar.sh)"


def _pular(nome):
    return nome in NAO_COPIAR or nome.endswith(NAO_COPIAR_ARQ)


def _copiar(de, para):
    """Troca o arquivo de uma vez, sem escrever por cima de um que esteja em uso."""
    tmp = para.with_name(".novo-" + para.name)
    shutil.copy2(de, tmp)
    os.replace(tmp, para)


def espelhar(de, para, apagar=False):
    """Copia o app; com <apagar>, tira de <para> o que nao existe em <de>. O que a maquina
    baixou (runtime, node_modules, bin) e os backups nunca entram na conta."""
    de, para = Path(de), Path(para)
    para.mkdir(parents=True, exist_ok=True)
    nomes = {f.name for f in de.iterdir() if not _pular(f.name)}
    for n in sorted(nomes):
        a, b = de / n, para / n
        if a.is_symlink():
            continue
        if a.is_dir():
            if b.is_symlink() or (b.exists() and not b.is_dir()):
                b.unlink()
            espelhar(a, b, apagar)
        else:
            if b.is_dir() and not b.is_symlink():
                shutil.rmtree(b)
            _copiar(a, b)
    if apagar:
        for f in list(para.iterdir()):
            if f.name not in nomes and not _pular(f.name):
                shutil.rmtree(f) if f.is_dir() and not f.is_symlink() else f.unlink()


# ------------------------------------------------------------------ maquina
def memoria_gb():
    try:
        with open("/proc/meminfo", encoding="ascii") as f:
            return round(int(f.readline().split()[1]) / 1048576, 1)
    except (OSError, ValueError, IndexError):
        return 0


def conferir_maquina():
    if os.getuid() == 0:
        raise c.Falha("não use sudo: o Nous se instala na sua pasta, como você. Rode de novo sem o sudo.")
    if pecas.arq() not in ("x86_64", "aarch64"):
        raise c.Falha("este processador (%s) não é compatível; preciso de um PC de 64 bits (x86_64 ou ARM64)." % pecas.arq())
    libc = os.confstr("CS_GNU_LIBC_VERSION") if "CS_GNU_LIBC_VERSION" in os.confstr_names else None
    v = pecas._numeros((libc or "glibc 0").split()[-1])
    if v < (2, 34):
        raise c.Falha("este sistema é antigo demais para o motor de IA. Use Ubuntu 22.04, Debian 12, Mint 21, Fedora 36 ou mais novo.")
    ram, livre = memoria_gb(), round(shutil.disk_usage(str(c.BASE)).free / 1024 ** 3, 1)
    # um PC "de 8 GB" informa menos: parte e' reservada pelo sistema e pelo video
    if ram + 0.6 < 8:
        raise c.Falha("a memória é pouca: %s GB. O mínimo é 8 GB." % ram)
    precisa = 6 if pecas.versao_openwebui() else 12
    if livre < precisa:
        raise c.Falha("falta espaço em disco: há %s GB livres em %s e preciso de %d GB, fora os modelos de IA." % (livre, c.BASE, precisa))
    c.ok("%s GB de memória, %s GB livres no disco" % (ram, livre))


# ------------------------------------------------------------------ atalhos
def _aspas(p):
    """Valor de Exec= num .desktop: entre aspas, com os caracteres especiais escapados."""
    for x in ("\\", '"', "`", "$"):
        p = p.replace(x, "\\" + x)
    return '"%s"' % p.replace("%", "%%")


def atalho(arquivo, nome, comentario, acao, extra=""):
    ico = "nous-ia"
    c.gravar(APLICATIVOS / arquivo, """[Desktop Entry]
Type=Application
Version=1.0
Name=%s
Comment=%s
Exec=%s %s
Icon=%s
Terminal=false
Categories=Utility;
%s""" % (nome, comentario, _aspas(str(COMANDO_REAL)), acao, ico, extra))


COMANDO_REAL = c.BASE / "nous"


def criar_atalhos():
    # o menu nao le o perfil do terminal: as pastas escolhidas na instalacao vao escritas no comando
    lugares = {"NOUS_BASE": c.BASE}
    lugares.update({k: os.environ[k] for k in ("NOUS_VENV", "NOUS_DATA_DIR") if os.environ.get(k)})
    c.gravar(COMANDO_REAL, """#!/bin/sh
%s
# sem argumento de gerencia, abre o Nous Code (o agente de programacao) nesta pasta
%s
exec %s %s "$@"
""" % (MARCA_COMANDO, "\n".join("export %s=%s" % (k, _sh(v)) for k, v in lugares.items()), _sh(c.RUNTIME / "python3"), _sh(c.DESTINO / "linux" / "nous.py")), 0o755)
    ICONES.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(c.DESTINO / "branding" / "assets" / "nous-selo.png", ICONES / "nous-ia.png")
    atalho("nous.desktop", "Nous", "Sua IA particular, neste computador", "iniciar",
           "StartupWMClass=Nous\nActions=parar;\n\n[Desktop Action parar]\nName=Parar o Nous\nExec=%s parar --avisar\n" % _aspas(str(COMANDO_REAL)))
    atalho("nous-parar.desktop", "Parar Nous", "Encerra o Nous e libera a memória", "parar --avisar")
    if shutil.which("update-desktop-database"):
        subprocess.run(["update-desktop-database", str(APLICATIVOS)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    dono = True
    if COMANDO.exists() or COMANDO.is_symlink():
        try:
            dono = MARCA_COMANDO in COMANDO.read_text(encoding="utf-8", errors="replace")
        except OSError:
            dono = False
    if dono:
        COMANDO.parent.mkdir(parents=True, exist_ok=True)
        if COMANDO.is_symlink() or COMANDO.exists():
            COMANDO.unlink()
        COMANDO.symlink_to(COMANDO_REAL)
        c.ok("comando 'nous' no terminal")
        if str(COMANDO.parent) not in os.environ.get("PATH", "").split(os.pathsep):
            c.info("abra um terminal novo para usar; se não achar o comando, acrescente ~/.local/bin ao PATH")
    else:
        c.aviso("já existe outro programa em %s; use %s" % (COMANDO, COMANDO_REAL))


def _sh(p):
    return "'" + str(p).replace("'", "'\\''") + "'"


def atalho_code():
    atalho("nous-code.desktop", "Nous Code", "Editor de código com IA local", "code", "")


# ------------------------------------------------------------------ modelo
def perguntar(texto):
    """Pergunta no terminal mesmo quando o script veio por 'curl | bash'."""
    try:
        with open("/dev/tty", encoding="utf-8", errors="replace") as t:
            print(texto, end="", flush=True)
            return t.readline().strip()
    except OSError:
        return ""


def escolher_modelo():
    modelos = (c.ler_json(c.DESTINO / "monitor" / "catalog.json") or {}).get("models") or []
    if not modelos or not sys.stdout.isatty():
        return None
    import video
    vram = round((video.ler().get("ded_total") or 0) / 1024 ** 3, 1)
    rec = None
    if vram >= 4:
        cabem = [i for i, m in enumerate(modelos) if m["min_vram_gb"] <= vram]
        rec = max(cabem, key=lambda i: (modelos[i]["min_vram_gb"], -i)) if cabem else None
    if rec is None:
        rec = next((i for i, m in enumerate(modelos) if m["category"] == "leve" and m["download_gb"] <= 4), None)
    c.info("Placa de vídeo com ~%s GB de memória." % vram if vram >= 1 else "Sem placa de vídeo dedicada: modelos leves rodam melhor.")
    c.info("Escolha um modelo pelo número, ou aperte Enter para escolher depois, dentro do Nous:")
    for i, m in enumerate(modelos):
        c.info(" [%2d] %s - %s GB%s%s" % (i + 1, m["name"], m["download_gb"], " [imagens]" if m.get("vision") else "",
                                           "  <- recomendado" if i == rec else ""))
    r = perguntar("    Número do modelo: ")
    return modelos[int(r) - 1]["tag"] if r.isdigit() and 1 <= int(r) <= len(modelos) else None


def baixar_modelo(nome, env):
    if not ligar.ligar_motor(env):
        raise c.Falha("o motor de IA não respondeu.")
    r = subprocess.run([str(c.python()), str(c.DESTINO / "motor" / "puxar.py"), nome, "--url", c.MOTOR], env=env)
    if r.returncode != 0:
        raise c.Falha("o download do modelo não terminou.")


# ------------------------------------------------------------------ principal
def principal(argv):
    ap = argparse.ArgumentParser(prog="instalar.sh", description="Instala o Nous na sua pasta, sem senha de administrador.")
    ap.add_argument("--modelo", help="já baixa este modelo de IA (ex.: llama3.2:3b)")
    ap.add_argument("--sem-perguntas", action="store_true", help="não pergunta nada; o modelo se escolhe depois, no Nous")
    ap.add_argument("--nao-abrir", action="store_true", help="não abre o Nous no fim")
    a = ap.parse_args(argv)
    c.BASE.mkdir(parents=True, exist_ok=True)

    c.passo(1, "Conferindo o computador")
    conferir_maquina()
    if pecas.desfazer_troca():
        c.info("uma atualização tinha parado no meio; voltei ao que estava antes")

    c.passo(2, "Copiando o Nous para %s" % c.DESTINO)
    estava = ligar.no_ar()
    if c.processos_do_nous():
        c.info("fechando o Nous que está aberto")
        ligar.parar(quieto=True)
    if c.APP.resolve() != c.DESTINO.resolve():
        espelhar(c.APP, c.DESTINO)
    c.ok("versão %s" % c.versao(c.DESTINO))
    c.APP = c.DESTINO        # daqui em diante tudo roda do lugar definitivo, nao da pasta baixada

    c.passo(3, "Open WebUI (baixa cerca de 1 GB; leva alguns minutos)")
    c.preparar_dados()
    pin = c.pin_openwebui(c.DESTINO)
    if pecas.trocar_openwebui(pin):
        c.ok("Open WebUI %s" % pecas.versao_openwebui())
    else:
        c.aviso("o Open WebUI ficou na versão %s" % pecas.versao_openwebui())
    r = pecas.aplicar_identidade(c.DESTINO)
    if r.returncode != 0:
        c.aviso("a identidade visual não foi aplicada agora; o Nous tenta de novo ao abrir")

    c.passo(4, "Motor de IA")
    motor = "llama"
    try:
        pecas.instalar_llama(c.DESTINO)
        c.ok("llama.cpp %s" % pecas.pin_llama(c.DESTINO)[0])
    except c.Falha as e:
        motor = "ollama"
        c.aviso(str(e))
        c.info("sem ele o Nous usa o Ollama, se você tiver (https://ollama.com/download/linux)")

    c.passo(5, "Nous Code (editor de código com IA)")
    code = False
    try:
        pecas.pecas_do_code(c.DESTINO, pecas.instalar_node(c.DESTINO))
        code = True
        c.ok("pronto")
    except c.Falha as e:
        c.aviso("%s O resto do Nous funciona; rode o instalador de novo para tentar outra vez." % e)

    c.passo(6, "Atalhos")
    criar_atalhos()
    if code:
        atalho_code()
    c.ok("'Nous' no menu de aplicativos")

    c.passo(7, "Modelo de IA")
    modelo = a.modelo or (None if a.sem_perguntas or motor != "llama" else escolher_modelo())
    if modelo:
        try:
            baixar_modelo(modelo, c.ambiente())
            c.ok("%s baixado" % modelo)
        except c.Falha as e:
            modelo = None
            c.aviso("%s Você pode baixar depois, na Loja de Modelos." % e)
    else:
        c.info("no primeiro uso o Nous recomenda o modelo ideal para este computador")

    velho = c.ler_json(c.DADOS / "install-manifest.json") or {}
    c.gravar_json(c.DADOS / "install-manifest.json", {
        "installed_at": time.strftime("%Y-%m-%dT%H:%M:%S"), "sistema": "linux", "app": str(c.DESTINO), "venv": str(c.VENV),
        "model": modelo or velho.get("model"), "model_by_nous": bool(modelo or velho.get("model_by_nous")), "motor": motor})

    print("\n" + c._tinta("32", "Nous pronto!"))
    print("  Abra pelo menu de aplicativos (procure por Nous) ou digite: nous iniciar")
    print("  Seus dados ficam em %s" % c.DADOS, flush=True)
    if estava or not a.nao_abrir:
        env = dict(os.environ)
        if a.nao_abrir:
            env["NOUS_SEM_NAVEGADOR"] = "1"
        c.soltar([c.RUNTIME / "python3", c.DESTINO / "linux" / "nous.py", "iniciar"], "iniciar", env)
        print("  Abrindo o Nous... na primeira vez pode levar 1 ou 2 minutos.", flush=True)
    return 0
