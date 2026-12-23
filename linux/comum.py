# -*- coding: utf-8 -*-
"""
Nous no Linux - o que as outras partes usam: pastas, ambiente do servidor, processos,
downloads conferidos. So' biblioteca padrao: precisa rodar antes de o ambiente existir.

Pastas (nada fora da pasta da pessoa, nada pede senha de administrador):
  ~/.local/share/nous/app    o Nous (NOUS_BASE muda a base)
  ~/.local/share/nous/venv   Open WebUI e dependencias
  ~/.local/share/nous/app/runtime   Python, uv e Node portateis
  ~/NousData                 os dados da pessoa (o mesmo nome do Windows)
"""
import hashlib
import json
import os
import re
import secrets
import signal
import socket
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request
from pathlib import Path

CASA = Path(os.path.expanduser("~"))
APP = Path(os.environ.get("NOUS_APP_DIR") or Path(__file__).resolve().parent.parent)
_xdg = os.environ.get("XDG_DATA_HOME") or ""
COMPARTILHADO = Path(_xdg) if os.path.isabs(_xdg) else CASA / ".local" / "share"
BASE = Path(os.environ.get("NOUS_BASE") or COMPARTILHADO / "nous")
DESTINO = BASE / "app"
VENV = Path(os.environ.get("NOUS_VENV") or BASE / "venv")
DADOS = Path(os.environ.get("NOUS_DATA_DIR") or CASA / "NousData")
RUNTIME = DESTINO / "runtime"
URL = "http://localhost:8080"
LOGS = DADOS / "logs"

SERVIDOR = 8080
MOTOR = "http://127.0.0.1:8989"
OLLAMA = "http://127.0.0.1:11434"


# ------------------------------------------------------------------ tela
_COR = sys.stdout.isatty() and not os.environ.get("NO_COLOR")


def _tinta(cor, t):
    return "\033[%sm%s\033[0m" % (cor, t) if _COR else t


def passo(n, t):
    print("\n" + _tinta("36", "[%s] %s" % (n, t)), flush=True)


def ok(t):
    print("    " + _tinta("32", "[ok] ") + t, flush=True)


def info(t):
    print("    " + t, flush=True)


def aviso(t):
    print("    " + _tinta("33", "[aviso] ") + t, flush=True)


class Falha(Exception):
    """Erro com mensagem pronta para a pessoa."""


# ------------------------------------------------------------------ arquivos
def ler_json(p):
    try:
        return json.loads(Path(p).read_text(encoding="utf-8-sig"))
    except (OSError, ValueError):
        return None


def gravar(p, texto, modo=0o644):
    """Troca o arquivo de uma vez: quem le nunca ve pela metade."""
    p = Path(p)
    p.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=str(p.parent), prefix="." + p.name)
    try:
        with os.fdopen(fd, "w", encoding="utf-8", newline="\n") as f:
            f.write(texto)
        os.chmod(tmp, modo)
        os.replace(tmp, p)
    except BaseException:
        try:
            os.unlink(tmp)
        except OSError:
            pass
        raise


def gravar_json(p, obj):
    gravar(p, json.dumps(obj, indent=2, ensure_ascii=False) + "\n")


def versao(app=None):
    try:
        return (Path(app or APP) / "VERSION").read_text(encoding="utf-8").strip()
    except OSError:
        return "0.0.0"


def pin_openwebui(app=None):
    """A versao do Open WebUI testada com o Nous mora num lugar so': o instalador do Windows."""
    try:
        t = (Path(app or APP) / "installer" / "install-nous.ps1").read_text(encoding="utf-8-sig")
        return re.search(r'\$OPENWEBUI_PIN\s*=\s*"([\d.]+)"', t).group(1)
    except (OSError, AttributeError):
        raise Falha("o pacote do Nous está incompleto (não achei a versão do Open WebUI).")


# ------------------------------------------------------------------ rede
def baixar(url, destino, sha256=None, progresso=None, tentativas=3):
    """Baixa para <destino>, conferindo o SHA256. Nunca deixa arquivo pela metade no lugar."""
    destino = Path(destino)
    destino.parent.mkdir(parents=True, exist_ok=True)
    parcial = destino.with_name(destino.name + ".parcial")
    erro = None
    for n in range(tentativas):
        try:
            h = hashlib.sha256()
            req = urllib.request.Request(url, headers={"User-Agent": "Nous-Linux"})
            with urllib.request.urlopen(req, timeout=60) as r, open(parcial, "wb") as f:
                total, lido = int(r.headers.get("Content-Length") or 0), 0
                while True:
                    b = r.read(262144)
                    if not b:
                        break
                    f.write(b)
                    h.update(b)
                    lido += len(b)
                    if progresso:
                        progresso(lido, total)
            if total and lido != total:
                raise OSError("o download parou no meio (%d de %d bytes)" % (lido, total))
            if sha256 and h.hexdigest() != sha256.lower():
                parcial.unlink()
                raise Falha("o arquivo baixado não confere com o SHA256 esperado; descartado.")
            os.replace(parcial, destino)
            return destino
        except (OSError, urllib.error.URLError) as e:
            erro = e
            if isinstance(e, urllib.error.HTTPError) and e.code in (401, 403, 404):
                break
            time.sleep(1 + 2 * n)
    try:
        parcial.unlink()
    except OSError:
        pass
    raise Falha("não consegui baixar %s (%s)." % (url.rsplit("/", 1)[-1], erro))


def pedir_json(url, dados=None, espera=5, metodo=None):
    corpo = None if dados is None else json.dumps(dados).encode("utf-8")
    req = urllib.request.Request(url, data=corpo, method=metodo, headers={
        "Content-Type": "application/json", "User-Agent": "Nous-Linux", "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=espera) as r:
        return json.loads(r.read().decode("utf-8"))


def responde(url, espera=2):
    try:
        with urllib.request.urlopen(url, timeout=espera) as r:
            return r.status < 500
    except urllib.error.HTTPError as e:
        return e.code < 500
    except (OSError, ValueError):
        return False


def porta_aberta(porta):
    try:
        socket.create_connection(("127.0.0.1", porta), timeout=0.5).close()
        return True
    except OSError:
        return False


# ------------------------------------------------------------------ ambiente do servidor
SUGESTOES = [
    {"title": ["Resumir um texto", "cole o conteúdo e peça um resumo claro"],
     "content": "Resuma o texto a seguir de forma clara e objetiva:\n\n"},
    {"title": ["Escrever um e-mail", "profissional e direto"], "content": "Escreva um e-mail profissional sobre: "},
    {"title": ["Explicar um conceito", "de forma simples"], "content": "Explique de forma simples o conceito de: "},
    {"title": ["Ideias criativas", "para um projeto"], "content": "Me dê 5 ideias criativas para: "},
]

# O mesmo ambiente de launchers/nous-env.ps1 (la' esta' o porque de cada um);
# linux/testes/test_comum.py quebra se os dois se separarem.
FIXAS = {
    "WEBUI_NAME": "Nous",
    "OLLAMA_BASE_URL": MOTOR,
    "NOUS_OLLAMA_REAL": OLLAMA,
    "OLLAMA_KEEP_ALIVE": "5m",
    "OLLAMA_CONTEXT_LENGTH": "16384",
    "ENABLE_WEB_SEARCH": "True",
    "WEB_SEARCH_ENGINE": "duckduckgo",
    "WEB_SEARCH_RESULT_COUNT": "5",
    "BYPASS_WEB_SEARCH_EMBEDDING_AND_RETRIEVAL": "True",
    "PORT": "8080",
    "CORS_ALLOW_ORIGIN": "http://localhost:8080;http://127.0.0.1:8080",
    "ENABLE_VERSION_UPDATE_CHECK": "False",
    "ENABLE_OPENAI_API": "True",
    "WHISPER_LANGUAGE": "pt",
    "DEFAULT_LOCALE": "pt-BR",
    "YOUTUBE_LOADER_LANGUAGE": "pt,pt-BR,en",
    "ENABLE_CALENDAR": "False",
    "ENABLE_AUTOMATIONS": "False",
    "DEFAULT_MODEL_PARAMS": '{"function_calling":"legacy"}',
    "ENABLE_AUTOCOMPLETE_GENERATION": "False",
    "ENABLE_FOLLOW_UP_GENERATION": "False",
}


def preparar_dados():
    """Conversas, senhas e memorias ficam aqui: so' a propria pessoa entra na pasta."""
    DADOS.mkdir(parents=True, exist_ok=True)
    try:
        if DADOS.stat().st_mode & 0o077:
            os.chmod(DADOS, 0o700)
    except OSError:
        pass
    LOGS.mkdir(exist_ok=True)


def _chave_secreta():
    arq = DADOS / ".webui_secret_key"
    try:
        t = arq.read_text(encoding="utf-8").strip()
        if t:
            return t
    except OSError:
        pass
    t = secrets.token_hex(32)
    gravar(arq, t, 0o600)
    return t


def ambiente():
    preparar_dados()
    e = dict(os.environ)
    e.update(FIXAS)
    e["DATA_DIR"] = e["NOUS_DATA_DIR"] = str(DADOS)
    e["PYTHONUTF8"] = "1"
    e["WEBUI_SECRET_KEY"] = _chave_secreta()
    e["DEFAULT_PROMPT_SUGGESTIONS"] = json.dumps(SUGESTOES, ensure_ascii=False)
    if not (DADOS / "webui.db").exists():
        e["RAG_EMBEDDING_ENGINE"] = "ollama"
        e["RAG_EMBEDDING_MODEL"] = "granite-embedding:278m"
    # rodando de dentro de outro ambiente Python, os servicos importariam os pacotes dele
    for k in ("PYTHONHOME", "PYTHONPATH", "VIRTUAL_ENV"):
        e.pop(k, None)
    return e


def python():
    return VENV / "bin" / "python"


# ------------------------------------------------------------------ processos
def _argv(pid):
    try:
        with open("/proc/%d/cmdline" % pid, "rb") as f:
            return [x.decode("utf-8", "replace") for x in f.read().split(b"\0")[:-1]]
    except OSError:
        return []


def _pai(pid):
    try:
        with open("/proc/%d/stat" % pid, "rb") as f:
            return int(f.read().rsplit(b")", 1)[1].split()[1])
    except (OSError, ValueError, IndexError):
        return 0


def _dentro(caminho, pasta):
    c, p = os.path.normpath(caminho), os.path.normpath(str(pasta))
    return c.startswith(p + os.sep)


def do_nous(argv, cwd, app, venv):
    """Este processo e' do Nous? Pelo programa que roda, nunca so' por um caminho nos
    argumentos: um editor aberto num arquivo do Nous nao pode ser derrubado junto."""
    if not argv:
        return False
    exe = argv[0]
    if exe.startswith("/") and (_dentro(exe, Path(venv) / "bin") or _dentro(exe, Path(app) / "motor" / "bin")):
        return True
    alvo = next((a for a in argv[1:] if not a.startswith("-")), "")
    if os.path.basename(exe).startswith("python"):
        return _dentro(alvo, app)
    if os.path.basename(exe) == "node":
        # nous.ts/cli.ts e' o terminal da pessoa: esse fica
        if not alvo.startswith("/"):
            alvo = os.path.join(cwd or "/", alvo)
        return _dentro(alvo, app) and os.path.basename(alvo) != "cli.ts"
    return False


def processos_do_nous(app=None, venv=None):
    app, venv = Path(app or DESTINO), Path(venv or VENV)
    poupar, p = set(), os.getpid()
    while p > 1:          # eu e quem me chamou
        poupar.add(p)
        p = _pai(p)
    achados, eu = [], os.getuid()
    for nome in os.listdir("/proc"):
        if not nome.isdigit() or int(nome) in poupar:
            continue
        pid = int(nome)
        try:
            if os.stat("/proc/%d" % pid).st_uid != eu:
                continue
            cwd = os.readlink("/proc/%d/cwd" % pid)
        except OSError:
            cwd = ""
        if do_nous(_argv(pid), cwd, app, venv):
            achados.append(pid)
    return achados


def _vivo(pid):
    try:
        with open("/proc/%d/stat" % pid, "rb") as f:
            return f.read().rsplit(b")", 1)[1].split()[0] != b"Z"
    except (OSError, IndexError):
        return False


def encerrar(pids, espera=10):
    """Pede para sair (o banco fecha direito) e so' depois forca. Devolve quem sobrou."""
    for sinal, limite in ((signal.SIGTERM, espera), (signal.SIGKILL, 3)):
        for p in pids:
            try:
                os.kill(p, sinal)
            except OSError:
                pass
        fim = time.monotonic() + limite
        while time.monotonic() < fim:
            pids = [p for p in pids if _vivo(p)]
            if not pids:
                return []
            time.sleep(0.1)
    return pids


def soltar(cmd, nome, env, cwd=None):
    """Sobe um servico em segundo plano, com o registro em NousData/logs/<nome>.log."""
    LOGS.mkdir(parents=True, exist_ok=True)
    arq = LOGS / (nome + ".log")
    try:
        if arq.stat().st_size > 5 * 1024 * 1024:
            os.replace(arq, arq.with_suffix(".log.1"))
    except OSError:
        pass
    with open(arq, "ab") as f:
        return subprocess.Popen([str(c) for c in cmd], stdin=subprocess.DEVNULL, stdout=f, stderr=f,
                                env=env, cwd=str(cwd) if cwd else None, start_new_session=True, close_fds=True)
