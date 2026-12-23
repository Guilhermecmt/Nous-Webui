# -*- coding: utf-8 -*-
"""
Nous no Linux - ligar, parar e ver o estado. O equivalente de launchers/start-nous.ps1
e stop-nous.ps1: motor de IA, servidor em 127.0.0.1:8080 e os servicos do Nous.
"""
import fcntl
import os
import re
import shutil
import subprocess
import sys
import time

import comum as c
import janela

NODE_MINIMO = (22, 18)

# (nome, porta, script, argumentos): sobem se a porta ainda nao responde
SERVICOS = [
    ("memoria", 8993, "memory/nous_memory_api.py", ()),
    ("email", 8995, "email/nous_email_api.py", ()),
    ("agenda", 8996, "agenda/nous_agenda_api.py", ()),
    ("habilidades", 8997, "skills/nous_skills_api.py", ()),
]
# gravam no banco as funcoes do Nous; na mesma ordem do Register-All do Windows
REGISTROS = [
    "ajustes/register_ajustes.py", "ajustes/acesso_local.py --nome", "memory/register_memory.py",
    "images/register_pipe_auto.py", "search/register_research_pipe.py", "evaluation/register_arena.py",
    "cloud/register_nvidia.py", "voice/register_voice.py", "files/register_files.py", "history/register_history.py",
    "monitor/register_hidden_models.py", "monitor/register_model_ctx.py", "utilidades/register_utilidades.py",
    "agenda/register_agenda.py", "skills/register_skills.py", "email/register_email_chat.py",
]


def rodar_py(script, *args, env):
    r = subprocess.run([str(c.python()), str(c.APP / script), *args], env=env, stdin=subprocess.DEVNULL,
                       capture_output=True, text=True, errors="replace")
    if r.returncode != 0:
        with open(c.LOGS / "registros.log", "a", encoding="utf-8") as f:
            f.write("%s saiu com %d\n%s\n" % (script, r.returncode, (r.stderr or "")[-2000:]))
    return r


# ------------------------------------------------------------------ Node (Nous Code)
def node_serve(exe):
    try:
        v = subprocess.run([str(exe), "--version"], capture_output=True, text=True, timeout=10).stdout
        m = re.match(r"v(\d+)\.(\d+)", v)
        return bool(m) and (int(m.group(1)), int(m.group(2))) >= NODE_MINIMO
    except (OSError, subprocess.SubprocessError):
        return False


def achar_node(app=None):
    for x in (shutil.which("node"), (app or c.APP) / "runtime" / "node" / "bin" / "node"):
        if x and os.path.exists(x) and node_serve(x):
            return str(x)
    return None


# ------------------------------------------------------------------ pecas
def ligar_motor(env):
    """'llama', 'ollama' ou None se nao subiu (ai' o Nous fala direto com um Ollama)."""
    def modo():
        try:
            return c.pedir_json(c.MOTOR + "/health", espera=2).get("motor")
        except (OSError, ValueError):
            return None
    m = modo()
    if m:
        return m
    c.soltar([c.python(), c.APP / "motor" / "nous_motor.py"], "motor", env)
    for _ in range(40):
        time.sleep(0.25)
        m = modo()
        if m:
            return m
    return None


def ligar_servico(nome, porta, script, args, env):
    if not c.responde("http://127.0.0.1:%d/health" % porta):
        c.soltar([c.python(), c.APP / script, *args], nome, env)


def pasta_documentos():
    """A pasta Documentos de verdade (pode ser 'Documentos', 'Documents'...)."""
    if shutil.which("xdg-user-dir"):
        try:
            p = subprocess.run(["xdg-user-dir", "DOCUMENTS"], capture_output=True, text=True, timeout=5).stdout.strip()
            # sem configuracao o xdg-user-dir devolve a propria pasta da pessoa
            if p and os.path.isdir(p) and os.path.realpath(p) != os.path.realpath(c.CASA):
                return p
        except (OSError, subprocess.SubprocessError):
            pass
    for n in ("Documentos", "Documents"):
        if (c.CASA / n).is_dir():
            return str(c.CASA / n)
    return str(c.CASA / "Documentos")


def preparar_arquivos(env):
    cfg = c.DADOS / "nous_files.json"
    if not (c.ler_json(cfg) or {}).get("folder"):
        pasta = os.path.join(pasta_documentos(), "Nous")
        os.makedirs(pasta, exist_ok=True)
        c.gravar_json(cfg, {"folder": pasta})
    try:
        nomes = [m.get("name") for m in c.pedir_json(env["OLLAMA_BASE_URL"] + "/api/tags").get("models", [])]
        if "granite-embedding:278m" not in nomes:
            c.soltar([c.python(), c.APP / "motor" / "puxar.py", "granite-embedding:278m", "--silencioso"], "embeddings", env)
    except (OSError, ValueError):
        pass


def ligar_code(env):
    srv = c.APP / "code" / "servidor.ts"
    if not srv.exists() or not (srv.parent / "node_modules").is_dir() or c.responde("http://127.0.0.1:8998/health"):
        return
    node = achar_node()
    if node:
        c.soltar([node, "--disable-warning=ExperimentalWarning", srv], "code", env, cwd=srv.parent)


def ligar_comfyui(env):
    if c.porta_aberta(8188):
        return
    for n in ("ComfyUI", "ComfyUI-Zluda"):
        d = c.CASA / n
        if (d / "venv" / "bin" / "python").exists():
            c.soltar([d / "venv" / "bin" / "python", d / "main.py", "--port", "8188"], "comfyui", env, cwd=d)
            return


def registrar_tudo(env):
    rodar_py("ajustes/register_motor.py", "--data-dir", str(c.DADOS), "--url", env["OLLAMA_BASE_URL"], env=env)
    for r in REGISTROS:
        script, *args = r.split()
        if (c.APP / script).exists():
            rodar_py(script, *args, "--data-dir", str(c.DADOS), env=env)
    if (c.DADOS / "voice" / "piper").is_file():
        ligar_servico("voz", 8994, "voice/nous_tts_server.py", ("--data-dir", str(c.DADOS)), env)
    ligar_comfyui(env)
    preparar_arquivos(env)
    for nome, porta, script in (("arquivos", 8991, "files/index_files.py"), ("historico", 8992, "history/index_history.py")):
        if not c.porta_aberta(porta):
            c.soltar([c.python(), c.APP / script, "--data-dir", str(c.DADOS)], nome, env)
    for s in SERVICOS:
        ligar_servico(*s, env)
    ligar_code(env)


# ------------------------------------------------------------------ comandos
def travar(nome):
    """Trava que o sistema solta sozinho se o processo cair. None se outro ja' a tem."""
    c.BASE.mkdir(parents=True, exist_ok=True)
    f = open(c.BASE / nome, "a+")
    try:
        fcntl.flock(f, fcntl.LOCK_EX | fcntl.LOCK_NB)
        return f
    except OSError:
        f.close()
        return None


def no_ar():
    return c.responde(c.URL + "/health", 3)


def iniciar(abrir=True):
    if not c.python().exists() or not (c.VENV / "bin" / "open-webui").exists():
        janela.avisar("Nous", "A instalação está incompleta. Rode o instalar.sh de novo; suas conversas são preservadas.", True)
        return 1
    # no meio de uma atualizacao so' o atualizador liga o Nous; e se ela caiu no meio, desfaz antes de abrir
    if os.environ.get("NOUS_ATUALIZANDO") != "1":
        troca = travar("atualizando.trava")
        if not troca:
            janela.avisar("Nous", "O Nous está sendo atualizado e abre sozinho quando terminar.")
            return 0
        if (c.BASE / "trocando.json").exists():
            import pecas
            pecas.desfazer_troca()
        troca.close()
    # um so' processo de partida: dois servidores no mesmo webui.db estragam o banco
    trava = travar("ligando.trava")
    if not trava:
        # outro clique ja' esta' ligando: mostra a mesma tela de espera
        t = c.ler_json(c.BASE / "ligando.json") or {}
        if abrir:
            janela.abrir(c.URL if no_ar() or not t.get("espera") else t["espera"])
        return 0
    env = c.ambiente()
    modo = ligar_motor(env)
    if not modo:
        env["OLLAMA_BASE_URL"] = env["NOUS_OLLAMA_REAL"]
    ligar_servico("monitor", 8990, "monitor/nous_monitor.py", (), env)

    if no_ar():
        if abrir:
            janela.abrir()
        registrar_tudo(env)
        procurar_atualizacao(env)
        return 0

    if c.porta_aberta(c.SERVIDOR):
        janela.avisar("Nous", "Outro programa está usando a porta 8080. Feche-o e abra o Nous de novo.", True)
        return 1
    if abrir:
        espera = janela.servir_espera()
        c.gravar_json(c.BASE / "ligando.json", {"espera": espera})
        janela.abrir(espera)

    if modo != "llama" and not c.responde(c.OLLAMA + "/api/version") and shutil.which("ollama"):
        c.soltar(["ollama", "serve"], "ollama", env)
    modelo = (c.ler_json(c.DADOS / "install-manifest.json") or {}).get("model")
    if modelo:
        try:
            nomes = [m.get("name") for m in c.pedir_json(env["OLLAMA_BASE_URL"] + "/api/tags").get("models", [])]
            if modelo in nomes or modelo + ":latest" in nomes:
                env["DEFAULT_MODELS"] = modelo
        except (OSError, ValueError):
            pass
    rodar_py("branding/apply_branding.py", "--if-needed", "--data-dir", str(c.DADOS), env=env)
    # sem login so' quando o acesso_local.py diz que pode; na duvida, login ligado
    r = rodar_py("ajustes/acesso_local.py", "--data-dir", str(c.DADOS), env=env)
    env["WEBUI_AUTH"] = "False" if r.stdout.strip() == "sem-login" else "True"

    srv = c.soltar([c.VENV / "bin" / "open-webui", "serve", "--host", "127.0.0.1", "--port", str(c.SERVIDOR)],
                   "servidor", env, cwd=c.DADOS)
    limite = time.monotonic() + 300
    while time.monotonic() < limite and srv.poll() is None:
        if no_ar():
            registrar_tudo(env)
            procurar_atualizacao(env)
            print("Nous no ar em " + c.URL, flush=True)
            return 0
        time.sleep(1)
    janela.avisar("Nous", "O Nous não abriu. O motivo está em %s" % (c.LOGS / "servidor.log"), True)
    return 1


def procurar_atualizacao(env):
    """No maximo uma vez por dia, em segundo plano (no Windows quem faz isso e' a bandeja)."""
    if (c.APP / "linux" / "atualizar.py").exists():
        c.soltar([sys.executable, c.APP / "linux" / "nous.py", "atualizar", "--procurar"], "atualizacao", env)


def parar(quieto=False):
    pids = c.processos_do_nous()
    sobrou = c.encerrar(pids) if pids else []
    if not quieto:
        if sobrou:
            print("Não consegui encerrar: %s" % ", ".join(map(str, sobrou)))
        else:
            print("Nous encerrado (%d processos)." % len(pids) if pids else "O Nous não estava aberto.")
    return 1 if sobrou else 0


def estado():
    pecas = [("Servidor", c.URL + "/health"), ("Motor de IA", c.MOTOR + "/health"),
             ("Monitor", "http://127.0.0.1:8990/health")]
    pecas += [(n.capitalize(), "http://127.0.0.1:%d/health" % p) for n, p, _s, _a in SERVICOS]
    pecas += [("Nous Code", "http://127.0.0.1:8998/health"), ("Voz (opcional)", "http://127.0.0.1:8994/health")]
    print("Nous %s" % c.versao())
    for nome, url in pecas:
        print("  %-16s %s" % (nome, "no ar" if c.responde(url) else "parado"))
    print("Dados: %s\nRegistros: %s" % (c.DADOS, c.LOGS))
    return 0 if no_ar() else 1
