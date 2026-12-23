# -*- coding: utf-8 -*-
"""
Nous no Linux - atualizador. O equivalente de atualizacao/nous-atualizar.ps1: le e grava o
mesmo NousData/atualizacao-estado.json que a tela do Nous mostra.

  procurar(forcar)   ha' versao nova do Nous? (no maximo 1 vez por dia, ou quando pedem)
  modelos(forcar)    ha' versao nova dos modelos instalados?
  aplicar()          baixa, confere o SHA256, guarda copia, troca e, se nao abrir, volta atras

aplicar() roda de uma copia fora do app (nous.py cuida disso): o app inteiro e' trocado.
"""
import datetime
import os
import re
import shutil
import subprocess
import time
import urllib.error
import urllib.request
import zipfile
from pathlib import Path

import comum as c
import instalar
import ligar
import pecas

API = "https://api.github.com/repos/Guilhermecmt/Nous-Webui/releases/latest"
REGISTRO = "https://registry.ollama.ai"
HOSTS = re.compile(r"^https://(github\.com|api\.github\.com|objects\.githubusercontent\.com|release-assets\.githubusercontent\.com)/")
OBRIGATORIOS = ("VERSION", "instalar.sh", "linux/nous.py", "linux/ligar.py", "linux/atualizar.py",
                "installer/install-nous.ps1", "monitor/nous_monitor.py")
ESTADO = c.DADOS / "atualizacao-estado.json"
CONFIG = c.DADOS / "atualizacao-config.json"
TRABALHO = c.DADOS / "atualizacao"
ESPERA_SUBIR = 300


def _api():
    """NOUS_TESTE_API so' aceita este computador: serve aos testes, nunca a outro site."""
    t = os.environ.get("NOUS_TESTE_API") or ""
    return t if re.match(r"^http://127\.0\.0\.1:\d+/", t) else API


def permitido(url):
    if _api() != API and re.match(r"^http://127\.0\.0\.1:\d+/", url):
        return True
    return bool(HOSTS.match(url))


def log(t):
    TRABALHO.mkdir(parents=True, exist_ok=True)
    linha = "%s  %s" % (time.strftime("%Y-%m-%d %H:%M:%S"), t)
    with open(TRABALHO / "atualizacao.log", "a", encoding="utf-8") as f:
        f.write(linha + "\n")
    print(linha, flush=True)


def marcar(**kv):
    e = c.ler_json(ESTADO) or {}
    e.update(kv)
    c.gravar_json(ESTADO, e)


def _agora():
    return time.strftime("%Y-%m-%dT%H:%M:%S")


def _recente(iso, horas=24):
    try:
        idade = datetime.datetime.now() - datetime.datetime.fromisoformat(iso)
        return datetime.timedelta(0) <= idade < datetime.timedelta(hours=horas)
    except (TypeError, ValueError):
        return False


def _ligado():
    return bool((c.ler_json(CONFIG) or {}).get("verificar", True))


def versao(s):
    m = re.match(r"^[vV]?(\d+(?:\.\d+){1,3})(?:[-+].*)?$", (s or "").strip())
    if not m:
        return None
    n = tuple(int(x) for x in m.group(1).split("."))
    return n + (0,) * (4 - len(n))


# ------------------------------------------------------------------ procurar
def ultima_release():
    try:
        rel = c.pedir_json(_api(), espera=20)
    except urllib.error.HTTPError as e:
        if e.code == 404:
            return None
        raise
    ver = str(rel.get("tag_name") or "").lstrip("vV")
    if not versao(ver):
        raise ValueError("a release não tem um número de versão válido")
    pac = {a.get("name"): a for a in rel.get("assets") or []}
    zip_, sha = pac.get("Nous-%s.zip" % ver), pac.get("Nous-%s.zip.sha256" % ver)
    if not zip_ or not sha:
        raise ValueError("a release %s não traz o pacote .zip com o .sha256" % ver)
    notas = rel.get("body") or ""
    return {"versao": ver, "zip": zip_["browser_download_url"], "sha": sha["browser_download_url"],
            "tamanho": int(zip_.get("size") or 0), "notas": notas[:800] + ("..." if len(notas) > 800 else "")}


def procurar(forcar=False):
    est = c.ler_json(ESTADO) or {}
    if not forcar and (not _ligado() or _recente(est.get("ultima_verificacao"))):
        return
    atual = c.versao(c.DESTINO)
    try:
        r = ultima_release()
    except (OSError, ValueError, KeyError) as e:
        log("não consegui consultar o GitHub: %s" % e)
        marcar(ultima_verificacao=_agora(), versao_atual=atual, erro="Sem conexão para procurar atualização.")
        return
    nova = bool(r) and versao(r["versao"]) > (versao(atual) or (0,))
    log("instalada %s, última publicada %s" % (atual, r["versao"] if r else "nenhuma"))
    marcar(ultima_verificacao=_agora(), versao_atual=atual, disponivel=nova, erro=None,
           versao_nova=r["versao"] if nova else None, notas=r["notas"] if nova else None,
           tamanho_mb=round(r["tamanho"] / 1048576, 1) if nova else None)


def modelos(forcar=False):
    est = c.ler_json(ESTADO) or {}
    if not forcar and (not _ligado() or _recente(est.get("modelos_verificados_em"))):
        return
    try:
        lista = c.pedir_json(c.MOTOR + "/api/tags").get("models") or []
    except (OSError, ValueError):
        return
    novos, falhas = [], 0
    for m in lista:
        nome = m.get("name") or ""
        if not nome or nome.startswith("hf.co/") or "-cloud" in nome or m.get("remote_host"):
            continue
        base, _, tag = nome.partition(":")
        url = "%s/v2/%s/manifests/%s" % (REGISTRO, base if "/" in base else "library/" + base, tag or "latest")
        try:
            req = urllib.request.Request(url, method="HEAD", headers={
                "Accept": "application/vnd.docker.distribution.manifest.v2+json", "User-Agent": "Nous-Atualizador"})
            with urllib.request.urlopen(req, timeout=15) as r:
                remoto = (r.headers.get("Ollama-Content-Digest") or r.headers.get("Docker-Content-Digest") or "")
            remoto, local = remoto.replace("sha256:", "").lower(), (m.get("digest") or "").replace("sha256:", "").lower()
            if remoto and local and remoto != local:
                novos.append({"nome": nome, "digest_local": local[:12], "digest_novo": remoto[:12]})
            falhas = 0
        except urllib.error.HTTPError as e:
            falhas += e.code not in (401, 404)       # 404: modelo que nao veio do registro
        except OSError:
            falhas += 1
        if falhas >= 3:
            log("modelos: sem conexão com o registro")
            return
    log("modelos: %d instalado(s), %d com versão nova" % (len(lista), len(novos)))
    marcar(modelos_verificados_em=_agora(), modelos_novos=novos)


# ------------------------------------------------------------------ aplicar
def _abrir_pacote(zip_, destino, esperada):
    """Descompacta conferindo cada caminho; devolve a mensagem do problema, ou None."""
    try:
        with zipfile.ZipFile(zip_) as z:
            for i in z.infolist():
                n = i.filename.replace("\\", "/")
                if n.startswith("/") or ".." in n.split("/") or ":" in n:
                    return "O pacote da atualização tem um caminho inválido."
                i.filename = n
            z.extractall(destino)
    except (zipfile.BadZipFile, OSError):
        return "O pacote da atualização está corrompido."
    for o in OBRIGATORIOS:
        if not (destino / o).is_file():
            return "O pacote da atualização está incompleto (falta %s)." % o
    if c.versao(destino) != esperada:
        return "O pacote diz ser a versão %s, mas a publicada é a %s." % (c.versao(destino), esperada)
    return None


def _iniciar():
    env = dict(os.environ, NOUS_SEM_NAVEGADOR="1", NOUS_ATUALIZANDO="1")
    return c.soltar([c.RUNTIME / "python3", c.DESTINO / "linux" / "nous.py", "iniciar"], "iniciar", env)


def _espera_abrir(partida):
    fim = time.monotonic() + ESPERA_SUBIR
    while time.monotonic() < fim:
        if ligar.no_ar():
            return True
        if partida.poll():       # saiu com erro: nao adianta esperar
            return False
        time.sleep(2)
    return False


def aplicar():
    def falha(t, detalhe=None):
        log("FALHOU: %s %s" % (t, detalhe or ""))
        marcar(fase="falhou", pct=0, mensagem=t, resultado="falhou")
        return 1

    trava = ligar.travar("atualizando.trava")
    if not trava:
        print("Já há uma atualização em andamento.", flush=True)
        return 1
    atual = c.versao(c.DESTINO)
    marcar(fase="preparando", pct=0, mensagem="Preparando a atualização...", erro=None, resultado=None)
    try:
        r = ultima_release()
    except (OSError, ValueError, KeyError) as e:
        return falha("Não consegui falar com o GitHub. Veja a internet e tente de novo.", e)
    if not r:
        return falha("Ainda não há versão nova publicada.")
    if versao(r["versao"]) <= (versao(atual) or (0,)):
        marcar(fase="concluida", disponivel=False, mensagem="O Nous já está na versão mais nova.", resultado="em-dia")
        return 0
    if not permitido(r["zip"]) or not permitido(r["sha"]):
        return falha("Endereço de download não confiável.", r["zip"])
    if shutil.disk_usage(str(c.BASE)).free < r["tamanho"] * 6 + 200 * 1048576:
        return falha("Falta espaço no disco para atualizar.")
    log("atualizando %s -> %s" % (atual, r["versao"]))

    dl = c.BASE / "baixado"
    shutil.rmtree(dl, ignore_errors=True)
    marca = [0.0]

    def pct(lido, total):
        if time.monotonic() - marca[0] > 0.8:
            marca[0] = time.monotonic()
            p = int(100 * lido / (total or r["tamanho"] or lido))
            marcar(fase="baixando", pct=p, mensagem="Baixando a atualização (%d%%)..." % p)
    try:
        sha = c.baixar(r["sha"], dl / "sha256").read_text(encoding="ascii", errors="replace")
        m = re.search(r"\b[0-9a-fA-F]{64}\b", sha)
        if not m:
            return falha("A versão publicada não traz o SHA256 do pacote. Nada foi alterado.")
        pacote = c.baixar(r["zip"], dl / "nous.zip", m.group(0), pct)
    except c.Falha as e:
        return falha("O download não deu certo: %s Nada foi alterado." % e)
    marcar(fase="conferindo", pct=100, mensagem="Conferindo se o pacote está íntegro...")
    novo = dl / "novo"
    problema = _abrir_pacote(pacote, novo, r["versao"])
    if problema:
        return falha(problema + " Nada foi alterado.")

    marcar(fase="instalando", pct=100, mensagem="Guardando uma cópia da versão atual...")
    copia = c.BASE / "copias" / "app-anterior"
    try:
        shutil.rmtree(copia, ignore_errors=True)
        instalar.espelhar(c.DESTINO, copia)
    except OSError as e:
        return falha("Não consegui guardar a cópia de segurança. Nada foi alterado.", e)

    estava = bool(c.processos_do_nous())     # tambem conta se ainda estava abrindo
    marcar(mensagem="Instalando a versão %s..." % r["versao"])

    def voltar(motivo):
        log("voltando para a versão %s: %s" % (atual, motivo))
        c.encerrar(c.processos_do_nous())
        try:
            pecas.desfazer_troca()
            instalar.espelhar(copia, c.DESTINO, apagar=True)
            pecas.trocar_openwebui(c.pin_openwebui(c.DESTINO), log)
            _pecas_extras(motor_so=True)
        except (c.Falha, OSError) as e:
            log("ERRO ao voltar: %s. A cópia completa está em %s" % (e, copia))
        if estava:
            _iniciar()
        marcar(fase="revertida", resultado="revertida", disponivel=True, versao_atual=atual, versao_nova=r["versao"],
               mensagem="A atualização não deu certo e o Nous voltou para a versão %s. %s" % (atual, motivo))
        return 1

    if c.encerrar(c.processos_do_nous()):
        return falha("Não consegui fechar o Nous. Nada foi alterado.")
    try:
        instalar.espelhar(novo, c.DESTINO, apagar=True)
        marcar(mensagem="Conferindo o Open WebUI (pode levar alguns minutos)...")
        if not pecas.trocar_openwebui(c.pin_openwebui(c.DESTINO), log):
            log("o Open WebUI continua na versão anterior; o resto da atualização segue")
        pecas.aplicar_identidade(c.DESTINO)
        _pecas_extras()
    except (c.Falha, OSError) as e:
        return voltar(str(e))
    if estava:
        marcar(fase="reiniciando", mensagem="Reiniciando o Nous...")
        if not _espera_abrir(_iniciar()):
            return voltar("O Nous não abriu com a versão nova.")
    shutil.rmtree(dl, ignore_errors=True)
    log("atualizado para %s" % r["versao"])
    marcar(fase="concluida", pct=100, resultado="ok", disponivel=False, versao_atual=r["versao"], versao_nova=None,
           notas=None, versao_anterior=atual, mensagem="Pronto! O Nous foi atualizado para a versão %s." % r["versao"])
    return 0


def _pecas_extras(motor_so=False):
    """Motor de IA, Nous Code e atalhos: se um falhar, o Nous abre do mesmo jeito sem ele."""
    try:
        pecas.instalar_llama(c.DESTINO)
    except (c.Falha, OSError) as e:
        log("motor de IA não atualizado: %s" % e)
    if motor_so:
        return
    try:
        if (c.DESTINO / "code" / "node_modules").is_dir():
            pecas.pecas_do_code(c.DESTINO, pecas.instalar_node(c.DESTINO))
        instalar.criar_atalhos()
    except (c.Falha, OSError, subprocess.SubprocessError) as e:
        log("Nous Code não atualizado: %s" % e)
