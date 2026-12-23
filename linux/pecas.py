# -*- coding: utf-8 -*-
"""
Nous no Linux - as pecas que o instalador baixa e o atualizador troca: ambiente do
Open WebUI, motor de IA (llama.cpp), Node e pecas do Nous Code, voz. Cada download tem
o SHA256 fixado aqui ou em motor/LLAMA_VERSAO.json, e a peca nova so' toma o lugar da
antiga depois de provar que roda.
"""
import json
import os
import platform
import shutil
import sqlite3
import subprocess
import tarfile
import tempfile
import time
from pathlib import Path

import comum as c
import ligar

NODE = {
    "versao": "22.23.4",
    "x86_64": ("x64", "1805bcd35e6815559bd2eb97db438d3fdb0eb3a5e6a977b7c1badca76337e9ce"),
    "aarch64": ("arm64", "6287aa46b6c375d816e63ae66d024fbbfd70404825aabdfdf898a970871d2f4b"),
}
EXTRAS = ["pillow", "fpdf2"]      # imagens da identidade e documentos em PDF


def arq():
    m = platform.machine().lower()
    return {"amd64": "x86_64", "arm64": "aarch64"}.get(m, m)


def extrair(tar, destino):
    """Descompacta sem deixar o arquivo escrever fora de <destino>."""
    with tarfile.open(tar) as t:
        t.extractall(destino, filter="data")


def progresso(rotulo):
    """Uma linha que se atualiza no terminal; calado fora dele."""
    marca = [0.0]

    def f(lido, total):
        agora = time.monotonic()
        if not c._COR or (agora - marca[0] < 0.3 and lido != total):
            return
        marca[0] = agora
        pct = " (%d%%)" % (100 * lido // total) if total else ""
        print("\r    %s: %d MB%s   " % (rotulo, lido // 1048576, pct), end="\n" if lido == total else "", flush=True)
    return f


# ------------------------------------------------------------------ motor de IA
def pin_llama(app):
    d = c.ler_json(Path(app) / "motor" / "LLAMA_VERSAO.json") or {}
    p = (d.get("linux") or {}).get(arq())
    return (d.get("tag"), p) if p else (None, None)


def _roda(exe, env=None):
    try:
        r = subprocess.run([str(exe), "--version"], capture_output=True, text=True, errors="replace", timeout=30, env=env)
        return r.returncode == 0, (r.stderr or "") + (r.stdout or "")
    except (OSError, subprocess.SubprocessError) as e:
        return False, str(e)


def llama_atual(app):
    tag, _p = pin_llama(app)
    d = Path(app) / "motor" / "bin"
    try:
        marca = (d / "versao.txt").read_text(encoding="utf-8").strip()
    except OSError:
        return False
    return bool(tag) and marca == tag and _roda(d / "llama-server")[0]


def instalar_llama(app):
    """Baixa o llama-server desta arquitetura. Precisa do ambiente Python ja' pronto."""
    if llama_atual(app):
        return
    tag, pin = pin_llama(app)
    if not pin:
        raise c.Falha("não há motor de IA pronto para este processador (%s)." % arq())
    motor = Path(app) / "motor"
    tmp = Path(tempfile.mkdtemp(dir=str(motor), prefix="bin.tmp"))
    try:
        tar = c.baixar(pin["url"], tmp / "llama.tar.gz", pin["sha256"], progresso("motor de IA"))
        extrair(tar, tmp / "x")
        exe = next((tmp / "x").rglob("llama-server"), None)
        if not exe:
            raise c.Falha("o pacote do motor de IA veio sem o llama-server.")
        certo, saida = _roda(exe)
        if not certo and "libgomp" in saida:
            # sistema enxuto sem a libgomp: usa a que veio com o PyTorch, em vez de pedir administrador
            for lib in c.VENV.glob("lib/python*/site-packages/torch/lib/libgomp.so.1"):
                shutil.copy2(lib, exe.parent / "libgomp.so.1")
            certo, saida = _roda(exe)
        if not certo:
            raise c.Falha("o motor de IA não roda neste sistema: " + (saida.strip().splitlines() or ["sem detalhes"])[-1][:300])
        (exe.parent / "versao.txt").write_text(tag, encoding="utf-8")
        dest = motor / "bin"
        shutil.rmtree(dest, ignore_errors=True)
        os.rename(exe.parent, dest)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


# ------------------------------------------------------------------ Node e Nous Code
def instalar_node(app):
    achado = ligar.achar_node(Path(app))
    if achado:
        return achado
    if arq() not in NODE:
        raise c.Falha("não há Node.js pronto para este processador (%s)." % arq())
    nome_arq, sha = NODE[arq()]
    nome = "node-v%s-linux-%s" % (NODE["versao"], nome_arq)
    rt = Path(app) / "runtime"
    rt.mkdir(parents=True, exist_ok=True)
    tmp = Path(tempfile.mkdtemp(dir=str(rt), prefix="node.tmp"))
    try:
        tar = c.baixar("https://nodejs.org/dist/v%s/%s.tar.xz" % (NODE["versao"], nome), tmp / "node.tar.xz", sha, progresso("Node.js"))
        extrair(tar, tmp / "x")
        if not ligar.node_serve(tmp / "x" / nome / "bin" / "node"):
            raise c.Falha("o Node.js baixado não roda neste sistema.")
        shutil.rmtree(rt / "node", ignore_errors=True)
        os.rename(tmp / "x" / nome, rt / "node")
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    return ligar.achar_node(Path(app))


def pecas_do_code(app, node):
    """npm ci do Nous Code, so' quando falta algo ou quando a lista de pecas mudou."""
    code = Path(app) / "code"
    lock = code / "package-lock.json"
    if not lock.exists():
        return
    marca = code / "node_modules" / ".nous-lock"
    atual = lock.read_text(encoding="utf-8")
    try:
        if marca.read_text(encoding="utf-8") == atual:
            return
    except OSError:
        pass
    env = dict(os.environ)
    env["PATH"] = os.path.dirname(node) + os.pathsep + env.get("PATH", "")
    npm = shutil.which("npm", path=env["PATH"])
    if not npm:
        raise c.Falha("este Node.js veio sem o npm; instale o pacote npm da sua distribuição.")
    r = subprocess.run([npm, "ci", "--omit=dev", "--no-audit", "--no-fund"], cwd=str(code), env=env,
                       stdin=subprocess.DEVNULL, capture_output=True, text=True, errors="replace")
    if r.returncode != 0:
        raise c.Falha("as peças do Nous Code não baixaram: " + (r.stderr.strip().splitlines() or ["sem detalhes"])[-1][:300])
    marca.write_text(atual, encoding="utf-8")


# ------------------------------------------------------------------ Open WebUI
def _uv(*args):
    env = dict(os.environ)
    env.update(UV_PYTHON_INSTALL_DIR=str(c.RUNTIME / "python"), UV_CACHE_DIR=str(c.BASE / "cache-uv"), UV_NO_CONFIG="1")
    for k in ("PYTHONHOME", "PYTHONPATH", "VIRTUAL_ENV"):
        env.pop(k, None)
    r = subprocess.run([str(c.RUNTIME / "uv" / "uv"), *map(str, args)], env=env, stdin=subprocess.DEVNULL)
    if r.returncode != 0:
        raise c.Falha("a instalação do Open WebUI não terminou (veja a mensagem acima).")


def versao_openwebui():
    if not (c.VENV / "bin" / "open-webui").exists():
        return None
    r = subprocess.run([str(c.python()), "-c", "from importlib.metadata import version; print(version('open-webui'))"],
                       capture_output=True, text=True)
    return r.stdout.strip() or None if r.returncode == 0 else None


def ambiente_completo(pin):
    """A marca so' e' gravada no fim: instalacao interrompida no meio nao passa por pronta."""
    try:
        return (c.VENV / "nous-pronto.txt").read_text(encoding="utf-8").strip() == pin and versao_openwebui() == pin
    except OSError:
        return False


def criar_ambiente(pin):
    if not c.python().exists():
        shutil.rmtree(c.VENV, ignore_errors=True)
        _uv("venv", "--seed", "--managed-python", "--python", "3.11", c.VENV)
    # torch sem CUDA: quem usa a placa de video e' o motor de IA; assim sao GBs a menos
    _uv("pip", "install", "--python", c.python(), "--torch-backend", "cpu", "open-webui==" + pin, *EXTRAS)
    if versao_openwebui() != pin:
        raise c.Falha("o Open WebUI instalado não é a versão esperada (%s)." % pin)
    (c.VENV / "nous-pronto.txt").write_text(pin, encoding="utf-8")
    shutil.rmtree(c.BASE / "cache-uv", ignore_errors=True)


def garantir_extras():
    """As que o Open WebUI ja' trouxe um dia e pode deixar de trazer."""
    r = subprocess.run([str(c.python()), "-c", "import sys; from importlib.metadata import version; [version(x) for x in sys.argv[1:]]",
                        *EXTRAS], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    if r.returncode != 0:
        _uv("pip", "install", "--python", c.python(), *EXTRAS)


def aplicar_identidade(app, env=None):
    return subprocess.run([str(c.python()), str(Path(app) / "branding" / "apply_branding.py"), "--data-dir", str(c.DADOS)],
                          env=env or c.ambiente(), stdin=subprocess.DEVNULL, capture_output=True, text=True, errors="replace")


# --- troca de versao do Open WebUI: o ambiente antigo fica guardado inteiro ate' a nova provar que abre
ANTES = c.BASE / "venv.antes"
MARCA_TROCA = c.BASE / "trocando.json"
CONTADAS = ("user", "chat", "memory", "file", "knowledge", "function")


def _numeros(v):
    return tuple(int(x) for x in (v or "0").split(".") if x.isdigit())


def _guardar_dados(destino):
    """Copia do que a migracao do Open WebUI altera: o banco e o indice de documentos."""
    destino.mkdir(parents=True)
    os.chmod(destino, 0o700)
    de = sqlite3.connect(str(c.DADOS / "webui.db"))
    para = sqlite3.connect(str(destino / "webui.db"))
    try:
        de.backup(para)
        if para.execute("PRAGMA quick_check").fetchone()[0] != "ok":
            raise c.Falha("a cópia de segurança do banco não ficou íntegra.")
    finally:
        para.close()
        de.close()
    if (c.DADOS / "vector_db").is_dir():
        shutil.copytree(c.DADOS / "vector_db", destino / "vector_db")


def _devolver_dados(copia):
    copia = Path(copia)
    novo = c.DADOS / "webui.db.volta"
    shutil.copy2(copia / "webui.db", novo)
    for n in ("webui.db-wal", "webui.db-shm"):
        try:
            (c.DADOS / n).unlink()
        except OSError:
            pass
    os.replace(novo, c.DADOS / "webui.db")
    shutil.rmtree(c.DADOS / "vector_db", ignore_errors=True)
    if (copia / "vector_db").is_dir():
        shutil.copytree(copia / "vector_db", c.DADOS / "vector_db")


def desfazer_troca():
    """Volta ao ambiente e aos dados de antes (tambem depois de uma queda de luz no meio)."""
    m = c.ler_json(MARCA_TROCA)
    if m is None:
        return False
    if ANTES.exists():
        shutil.rmtree(c.VENV, ignore_errors=True)
        os.rename(ANTES, c.VENV)
        if m.get("dados"):
            _devolver_dados(m["dados"])
    MARCA_TROCA.unlink()
    return True


def _contagem():
    r = subprocess.run([str(c.python()), str(c.APP / "tools" / "contar-dados.py"), str(c.DADOS / "webui.db")],
                       capture_output=True, text=True)
    try:
        return json.loads(r.stdout.strip().splitlines()[-1])
    except (ValueError, IndexError):
        return None


def _abre_com_os_dados(pin):
    import socket
    s = socket.socket()
    s.bind(("127.0.0.1", 0))
    porta = s.getsockname()[1]
    s.close()
    env = c.ambiente()
    env["WEBUI_AUTH"], env["PORT"] = "True", str(porta)
    p = c.soltar([c.VENV / "bin" / "open-webui", "serve", "--host", "127.0.0.1", "--port", porta], "teste-openwebui", env, cwd=c.DADOS)
    try:
        fim = time.monotonic() + 12 * 60
        while time.monotonic() < fim and p.poll() is None:
            if c.responde("http://127.0.0.1:%d/health" % porta):
                try:
                    return c.pedir_json("http://127.0.0.1:%d/api/version" % porta).get("version") == pin
                except (OSError, ValueError):
                    return False
            time.sleep(2)
        return False
    finally:
        c.encerrar(c.processos_do_nous() + ([p.pid] if p.poll() is None else []))
        p.poll()


def trocar_openwebui(pin, dizer=c.info):
    """Leva o Open WebUI para <pin>. True se ficou na versao; False se voltou a' de antes.
    O Nous tem de estar parado."""
    atual = versao_openwebui()
    if atual and _numeros(atual) > _numeros(pin):
        dizer("o Open WebUI daqui (%s) é mais novo que o testado com o Nous (%s): não mexo." % (atual, pin))
        return True
    if ambiente_completo(pin):
        garantir_extras()
        return True
    if atual is None or not ambiente_completo(atual):
        criar_ambiente(pin)              # instalacao nova, ou uma que parou no meio
        return True
    if shutil.disk_usage(str(c.BASE)).free < 6 * 1024 ** 3:
        dizer("pouco espaço em disco para trocar o Open WebUI com segurança (preciso de 6 GB livres); segue na versão %s." % atual)
        return False
    dizer("atualizando o Open WebUI de %s para %s; se algo der errado, volta ao que era." % (atual, pin))
    copia, antes = None, None
    if (c.DADOS / "webui.db").exists():
        antes = _contagem()
        copia = c.BASE / "copias" / ("openwebui-%s_%s" % (atual, time.strftime("%Y-%m-%d_%H-%M-%S")))
        _guardar_dados(copia)
    c.gravar_json(MARCA_TROCA, {"de": atual, "para": pin, "dados": str(copia) if copia else None})
    try:
        os.rename(c.VENV, ANTES)
        criar_ambiente(pin)
        aplicar_identidade(c.APP)
        if copia:
            if not _abre_com_os_dados(pin):
                raise c.Falha("o servidor novo não abriu com os seus dados.")
            depois = _contagem()
            if not antes or not depois or any(depois[t] < antes[t] for t in CONTADAS):
                raise c.Falha("depois da troca, a contagem dos seus dados não bate.")
    except (c.Falha, OSError, sqlite3.Error) as e:
        dizer("%s Voltando ao Open WebUI %s." % (e, atual))
        desfazer_troca()
        return False
    MARCA_TROCA.unlink()
    shutil.rmtree(ANTES, ignore_errors=True)
    if copia:
        for velha in sorted(copia.parent.glob("openwebui-*"), key=lambda p: p.stat().st_mtime)[:-3]:
            shutil.rmtree(velha, ignore_errors=True)
    return True
