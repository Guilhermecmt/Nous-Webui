# -*- coding: utf-8 -*-
"""Testes da versao Linux. O que depende do sistema (/proc, sinais) so' roda no Linux;
o resto tambem roda no Windows. Uso: python -m unittest discover -s linux/testes"""
import hashlib
import json
import os
import re
import subprocess
import sys
import tempfile
import time
import unittest
import zipfile
from pathlib import Path

AQUI = Path(__file__).resolve()
RAIZ = AQUI.parent.parent.parent
LINUX = sys.platform == "linux"
_tmp = tempfile.TemporaryDirectory()
os.environ["NOUS_BASE"] = os.path.join(_tmp.name, "base")
os.environ["NOUS_DATA_DIR"] = os.path.join(_tmp.name, "NousData")
os.environ.pop("NOUS_VENV", None)
sys.path.insert(0, str(AQUI.parent.parent))

import comum as c  # noqa: E402
import firewall  # noqa: E402
import lixeira  # noqa: E402
import video  # noqa: E402

so_linux = unittest.skipUnless(LINUX, "depende do Linux")


class Ambiente(unittest.TestCase):
    def test_mesmo_ambiente_do_windows(self):
        """Uma variavel nova em nous-env.ps1 tem de chegar ao Linux tambem."""
        ps = (RAIZ / "launchers" / "nous-env.ps1").read_text(encoding="utf-8-sig")
        nomes = set(re.findall(r"^\s*\$env:([A-Z_0-9]+)\s*=", ps, re.M))
        daqui = set(c.FIXAS) | {"DATA_DIR", "NOUS_DATA_DIR", "PYTHONUTF8", "WEBUI_SECRET_KEY", "DEFAULT_PROMPT_SUGGESTIONS",
                                "RAG_EMBEDDING_ENGINE", "RAG_EMBEDDING_MODEL", "DEFAULT_MODELS", "WEBUI_AUTH"}
        self.assertTrue(nomes)
        self.assertEqual(set(), nomes - daqui)
        for nome, valor in re.findall(r'^\s*\$env:([A-Z_0-9]+)\s*=\s*["\']([^"\'$]*)["\']\s*(?:#.*)?$', ps, re.M):
            if nome in c.FIXAS:
                self.assertEqual(c.FIXAS[nome], valor, nome)

    def test_registros_e_servicos_existem(self):
        fonte = (RAIZ / "linux" / "ligar.py").read_text(encoding="utf-8")
        for p in re.findall(r'"([a-z]+/[a-z_]+\.py)', fonte):
            self.assertTrue((RAIZ / p).is_file(), p)
        ps = (RAIZ / "launchers" / "start-nous.ps1").read_text(encoding="utf-8-sig")
        for p in set(re.findall(r"([a-z]+)\\(register_[a-z_]+\.py)", ps)):
            self.assertIn("/".join(p), fonte, "start-nous.ps1 registra algo que o Linux nao registra")

    def test_pin_do_openwebui(self):
        self.assertRegex(c.pin_openwebui(RAIZ), r"^\d+\.\d+\.\d+$")

    def test_motor_com_sha_para_as_duas_arquiteturas(self):
        d = json.loads((RAIZ / "motor" / "LLAMA_VERSAO.json").read_text(encoding="utf-8"))
        for a in ("x86_64", "aarch64"):
            self.assertIn("/%s/" % d["tag"], d["linux"][a]["url"])
            self.assertRegex(d["linux"][a]["sha256"], r"^[0-9a-f]{64}$")

    def test_scripts_sem_crlf(self):
        for p in [RAIZ / "instalar.sh", *(RAIZ / "linux").glob("*.py")]:
            self.assertNotIn(b"\r\n", p.read_bytes(), p.name)

    @so_linux
    def test_dados_so_da_pessoa_e_chave_estavel(self):
        a, b = c.ambiente(), c.ambiente()
        self.assertEqual(a["WEBUI_SECRET_KEY"], b["WEBUI_SECRET_KEY"])
        self.assertEqual(0o700, c.DADOS.stat().st_mode & 0o777)
        self.assertEqual(0o600, (c.DADOS / ".webui_secret_key").stat().st_mode & 0o777)


class Processos(unittest.TestCase):
    A, V = "/casa/nous/app", "/casa/nous/venv"

    def nosso(self, *argv, cwd="/"):
        return c.do_nous(list(argv), cwd, self.A, self.V)

    @so_linux
    def test_reconhece_so_o_que_e_do_nous(self):
        self.assertTrue(self.nosso(self.V + "/bin/python", self.A + "/motor/nous_motor.py"))
        self.assertTrue(self.nosso(self.V + "/bin/python", self.V + "/bin/open-webui", "serve"))
        self.assertTrue(self.nosso(self.A + "/motor/bin/llama-server", "-m", "x"))
        self.assertTrue(self.nosso("/usr/bin/node", "--disable-warning=X", self.A + "/code/servidor.ts"))
        self.assertTrue(self.nosso("node", "bridge.js", cwd=self.A + "/mensageiros/whatsapp-ponte"))
        self.assertTrue(self.nosso(self.A + "/runtime/python3", self.A + "/linux/nous.py", "iniciar"))
        self.assertFalse(self.nosso("/usr/bin/node", self.A + "/code/cli.ts"), "o terminal da pessoa fica")
        self.assertFalse(self.nosso("/usr/bin/vim", self.A + "/linux/nous.py"))
        self.assertFalse(self.nosso("/usr/bin/python3", "/casa/outro/app.py"))
        self.assertFalse(self.nosso("/casa/nous/app-antigo/motor/bin/llama-server"))
        self.assertFalse(self.nosso(self.A + "/runtime/python3", "/casa/nous/atualizador/linux/nous.py", "atualizar"),
                         "parar o Nous nao pode derrubar a atualizacao no meio")

    @so_linux
    def test_encerrar_forca_quem_ignora_o_pedido(self):
        p = subprocess.Popen(["bash", "-c", "trap '' TERM; echo ok; while :; do sleep 0.1; done"], stdout=subprocess.PIPE)
        p.stdout.readline()
        t = time.monotonic()
        self.assertEqual([], c.encerrar([p.pid], espera=0.5))
        self.assertLess(time.monotonic() - t, 3)
        p.wait()
        p.stdout.close()


class Video(unittest.TestCase):
    @so_linux
    def test_amd_pelo_kernel(self):
        with tempfile.TemporaryDirectory() as d:
            for placa, total, usado in (("card0", 512 << 20, 1), ("card1", 16 << 30, 2 << 30)):
                dev = Path(d, "class", "drm", placa, "device")
                dev.mkdir(parents=True)
                (dev / "vendor").write_text("0x1002\n")
                (dev / "mem_info_vram_total").write_text(str(total))
                (dev / "mem_info_vram_used").write_text(str(usado))
                (dev / "mem_info_gtt_used").write_text("7")
            Path(d, "class", "drm", "card1-HDMI-A-1").mkdir()
            Path(d, "meminfo").write_text("MemTotal:       32000000 kB\n")
            nv, video._nvidia = video._nvidia, lambda: None
            try:
                g = video.ler(d, os.path.join(d, "meminfo"))
            finally:
                video._nvidia = nv
        self.assertEqual((16 << 30, 2 << 30, 7), (g["ded_total"], g["ded_used"], g["shr_used"]))
        self.assertIn("AMD", g["gpu_name"])
        self.assertEqual(32000000 * 1024, g["ram_total"])

    def test_sem_placa_nem_memoria_nao_quebra(self):
        nv, video._nvidia = video._nvidia, lambda: None
        try:
            g = video.ler("/nao-existe", "/nao-existe")
        finally:
            video._nvidia = nv
        self.assertEqual((0, 0), (g["ded_total"], g["ram_total"]))


class Firewall(unittest.TestCase):
    def test_faixa_de_portas(self):
        self.assertTrue(firewall.porta_na_lista("1025-65535/udp 1025-65535/tcp", 8999))
        self.assertTrue(firewall.porta_na_lista("8999/tcp", 8999))
        self.assertFalse(firewall.porta_na_lista("8999/udp 80/tcp 9000-9001/tcp", 8999))

    def test_ufw_ligado(self):
        with tempfile.TemporaryDirectory() as d:
            p = Path(d, "ufw.conf")
            for texto, esperado in (("ENABLED=yes\n", True), ("# ENABLED=yes\nENABLED=no\n", False), ("", False)):
                p.write_text(texto)
                self.assertEqual(esperado, firewall.ufw_ligado(str(p)))


class Lixeira(unittest.TestCase):
    @so_linux
    def test_vai_para_a_lixeira_sem_perder_homonimo(self):
        with tempfile.TemporaryDirectory() as d:
            velho = os.environ.get("XDG_DATA_HOME")
            os.environ["XDG_DATA_HOME"] = os.path.join(d, "dados")
            try:
                for texto in ("um", "dois"):
                    p = Path(d, "foto ção.png")
                    p.write_text(texto)
                    self.assertTrue(lixeira.mandar(str(p), usar_gio=False))
                    self.assertFalse(p.exists())
            finally:
                os.environ.pop("XDG_DATA_HOME") if velho is None else os.environ.update(XDG_DATA_HOME=velho)
            t = Path(d, "dados", "Trash")
            self.assertEqual({"um", "dois"}, {f.read_text() for f in (t / "files").iterdir()})
            self.assertEqual({f.name + ".trashinfo" for f in (t / "files").iterdir()}, {f.name for f in (t / "info").iterdir()})
            self.assertIn("foto%20%C3%A7%C3%A3o.png", (t / "info" / "foto ção.png.trashinfo").read_text())
        self.assertFalse(lixeira.mandar("/nao/existe"))


@so_linux
class Janela(unittest.TestCase):
    def test_espera_serve_so_a_tela(self):
        import janela
        ok = janela.arquivo_da_espera
        self.assertTrue(ok("/launchers/loading.html", RAIZ))
        self.assertTrue(ok("/branding/fundos/serra.webp?x=1", RAIZ))
        for ruim in ("/README.md", "/branding/../VERSION", "/branding/%2e%2e/linux/nous.py", "/../../etc/passwd",
                     "/branding/apply_branding.py", "/"[:0] + "/linux/nous.py"):
            self.assertIsNone(ok(ruim, RAIZ), ruim)


@so_linux
class Instalador(unittest.TestCase):
    def test_espelhar_troca_apaga_e_poupa(self):
        import instalar
        with tempfile.TemporaryDirectory() as d:
            de, para = Path(d, "de"), Path(d, "para")
            for p, t in (("a.py", "novo"), ("sub/b.py", "b"), ("x.log", "nao")):
                (de / p).parent.mkdir(parents=True, exist_ok=True)
                (de / p).write_text(t)
            for p in ("a.py", "velho.py", "sub/velho.py", "runtime/python3", "motor/bin/llama-server", "bkp/meu.zip",
                      "code/node_modules/x.js", ".webui_secret_key"):
                (para / p).parent.mkdir(parents=True, exist_ok=True)
                (para / p).write_text("antigo")
            (de / "code").mkdir()
            (de / "motor").mkdir()
            instalar.espelhar(de, para, apagar=True)
            self.assertEqual("novo", (para / "a.py").read_text())
            self.assertFalse((para / "velho.py").exists() or (para / "sub/velho.py").exists() or (para / "x.log").exists())
            for p in ("runtime/python3", "motor/bin/llama-server", "bkp/meu.zip", "code/node_modules/x.js", ".webui_secret_key"):
                self.assertTrue((para / p).exists(), p)

    def test_exec_do_atalho_com_caracteres_especiais(self):
        import instalar
        self.assertEqual(r'"/casa/Jo\"ão \$x 100%%/nous"', instalar._aspas('/casa/Jo"ão $x 100%/nous'))


@so_linux
class Pacote(unittest.TestCase):
    def _zip(self, d, extra=()):
        import atualizar
        z = Path(d, "p.zip")
        with zipfile.ZipFile(z, "w") as f:
            for o in atualizar.OBRIGATORIOS:
                f.writestr(o, "9.9.9" if o == "VERSION" else "x")
            for n in extra:
                f.writestr(n, "x")
        return z

    def test_pacote_bom_e_ruins(self):
        import atualizar
        with tempfile.TemporaryDirectory() as d:
            self.assertIsNone(atualizar._abrir_pacote(self._zip(d), Path(d, "bom"), "9.9.9"))
            self.assertIn("versão", atualizar._abrir_pacote(self._zip(d), Path(d, "outra"), "1.0.0"))
            for ruim in ("../fora.txt", "/etc/x", "a/../../fora.txt"):
                self.assertIn("inválido", atualizar._abrir_pacote(self._zip(d, [ruim]), Path(d, "ruim"), "9.9.9"))
            self.assertFalse(Path(d, "fora.txt").exists())
            Path(d, "lixo.zip").write_bytes(b"nada")
            self.assertIn("corrompido", atualizar._abrir_pacote(Path(d, "lixo.zip"), Path(d, "l"), "9.9.9"))

    def test_enderecos_e_versoes(self):
        import atualizar
        self.assertTrue(atualizar.permitido("https://github.com/x/y.zip"))
        for ruim in ("http://github.com/x", "https://github.com.mal.com/x", "https://mal.com/github.com/", "http://127.0.0.1:9400/x"):
            self.assertFalse(atualizar.permitido(ruim), ruim)
        self.assertGreater(atualizar.versao("v2.10.0"), atualizar.versao("2.9.9"))
        self.assertEqual(atualizar.versao("2.9"), atualizar.versao("2.9.0"))
        self.assertIsNone(atualizar.versao("ontem"))

    def test_download_adulterado_e_descartado(self):
        with tempfile.TemporaryDirectory() as d:
            Path(d, "origem").write_bytes(b"conteudo")
            url = Path(d, "origem").as_uri()
            with self.assertRaises(c.Falha):
                c.baixar(url, Path(d, "x"), "0" * 64)
            self.assertEqual(["origem"], os.listdir(d))
            c.baixar(url, Path(d, "x"), hashlib.sha256(b"conteudo").hexdigest())
            self.assertEqual(b"conteudo", Path(d, "x").read_bytes())


@so_linux
class TrocaInterrompida(unittest.TestCase):
    def test_queda_no_meio_volta_ao_que_era(self):
        import pecas
        import sqlite3
        c.DADOS.mkdir(parents=True, exist_ok=True)
        pecas.ANTES.mkdir(parents=True)
        (pecas.ANTES / "eu").write_text("ambiente antigo")
        c.VENV.mkdir(parents=True)
        (c.VENV / "eu").write_text("ambiente novo pela metade")
        cx = sqlite3.connect(str(c.DADOS / "webui.db"))
        cx.execute("CREATE TABLE chat(x)")
        cx.execute("INSERT INTO chat VALUES (1)")
        cx.commit()
        copia = c.BASE / "copias" / "openwebui-t"
        pecas._guardar_dados(copia)
        cx.execute("DROP TABLE chat")
        cx.commit()
        cx.close()
        c.gravar_json(pecas.MARCA_TROCA, {"de": "1", "para": "2", "dados": str(copia)})
        self.assertTrue(pecas.desfazer_troca())
        self.assertEqual("ambiente antigo", (c.VENV / "eu").read_text())
        cx = sqlite3.connect(str(c.DADOS / "webui.db"))
        self.assertEqual(1, cx.execute("SELECT COUNT(*) FROM chat").fetchone()[0])
        cx.close()
        self.assertFalse(pecas.desfazer_troca())


if __name__ == "__main__":
    unittest.main()
