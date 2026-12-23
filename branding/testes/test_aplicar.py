# -*- coding: utf-8 -*-
"""apply_branding: as paisagens chegam ao Open WebUI e uma imagem nova reaplica tudo."""
import importlib
import json
import os
import sys
import tempfile
import types
import unittest

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(AQUI))


class TestAplicar(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        pacote = os.path.join(self.tmp.name, "open_webui")
        for d in ("static", os.path.join("frontend", "static")):
            os.makedirs(os.path.join(pacote, d))
        # um open_webui de mentira: o teste nunca toca no instalado
        falso = types.ModuleType("open_webui")
        falso.__file__ = os.path.join(pacote, "__init__.py")
        self.antes = sys.modules.get("open_webui")
        sys.modules["open_webui"] = falso
        sys.modules.pop("apply_branding", None)
        self.ab = importlib.import_module("apply_branding")
        self.ab.BACKUP = os.path.join(self.tmp.name, "bkp")
        os.makedirs(self.ab.BACKUP)
        self.pacote = pacote

    def tearDown(self):
        sys.modules.pop("apply_branding", None)
        if self.antes is None:
            sys.modules.pop("open_webui", None)
        else:
            sys.modules["open_webui"] = self.antes
        self.tmp.cleanup()

    def aplicar(self):
        from PIL import Image
        self.ab.apply_favicons_and_css(Image, Image.open(self.ab.SELO).convert("RGBA"))

    def test_copia_as_paisagens_e_a_letra(self):
        self.aplicar()
        for d in ("static", os.path.join("frontend", "static")):
            tem = set(os.listdir(os.path.join(self.pacote, d, "nous")))
            self.assertTrue({"serra.webp", "mini-vulcao.webp", "planeta.webp", "instrument.woff2", "molde.png"} <= tem, tem)
            self.assertNotIn("gerar", tem)

    def test_versao_da_tela_igual_no_carregador_e_no_arquivo(self):
        def versoes():
            self.aplicar()
            for d in ("static", os.path.join("frontend", "static")):
                base = os.path.join(self.pacote, d)
                with open(os.path.join(base, "nous", "versao.json"), encoding="utf-8") as f:
                    servida = json.load(f)["versao"]
                with open(os.path.join(base, "loader.js"), encoding="utf-8") as f:
                    self.assertTrue(f.read().startswith("window.NOUS_VERSAO = '%s';" % servida))
            return servida
        antes = versoes()
        self.assertEqual(antes, versoes())     # reaplicar o mesmo nao muda: ninguem recarrega a toa
        nova = os.path.join(self.tmp.name, "nova.js")
        with open(nova, "w", encoding="utf-8") as f:
            f.write("/* mudou */")
        modulos = self.ab._module_files
        self.ab._module_files = lambda: modulos() + [nova]
        self.assertNotEqual(antes, versoes())

    def test_textos_do_linux_ainda_existem_na_tela(self):
        fontes = ""
        for p in [self.ab.JS_SRC] + self.ab._module_files():
            with open(p, encoding="utf-8") as f:
                fontes += f.read()
        for de, _para in self.ab.TEXTOS_LINUX:
            self.assertIn(de, fontes)

    def test_marcador_muda_com_imagem_nova_e_cai_se_ela_sumir(self):
        dados = os.path.join(self.tmp.name, "dados")
        self.aplicar()
        self.ab.write_marker(dados)
        self.assertTrue(self.ab.marker_valid(dados))
        os.remove(os.path.join(self.pacote, "static", "nous", "serra.webp"))
        self.assertFalse(self.ab.marker_valid(dados))
        self.aplicar()
        self.assertTrue(self.ab.marker_valid(dados))
        nova = os.path.join(self.tmp.name, "nova.webp")
        with open(nova, "wb") as f:
            f.write(b"outra imagem")
        antes = self.ab._fundo_files
        self.ab._fundo_files = lambda: antes() + [nova]
        self.assertFalse(self.ab.marker_valid(dados))


if __name__ == "__main__":
    unittest.main()
