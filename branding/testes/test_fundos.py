# -*- coding: utf-8 -*-
"""Fundos do Nous: valores, contraste, imagens e a folha de estilo gerada."""
import os
import re
import sys
import unittest

AQUI = os.path.dirname(os.path.abspath(__file__))
BRANDING = os.path.dirname(AQUI)
sys.path.insert(0, BRANDING)

import gerar_paletas as gp  # noqa: E402

CLAROS = ["serra", "floresta", "cidade", "faroeste", "japao", "praia"]
IDS = ["serra", "galaxia", "floresta", "cidade", "cyberpunk", "faroeste", "mar", "aurora", "japao", "praia", "vulcao"]
CHAVES = {"bg", "lado", "alto", "linha", "txt", "mut", "acc", "on_acc", "acc_txt", "sec", "det", "ok", "perigo"}


class TestFundos(unittest.TestCase):
    def setUp(self):
        self.dados = gp.carregar()
        self.fundos = self.dados["fundos"]

    def jogos(self):
        for f in self.fundos:
            for modo in ("claro", "escuro"):
                if modo in f:
                    yield f, modo

    def test_onze_fundos_e_padrao(self):
        self.assertEqual([f["id"] for f in self.fundos], IDS)
        self.assertEqual(self.dados["padrao"], "serra")
        for f in self.fundos:
            self.assertEqual(f["modo"], "claro" if f["id"] in CLAROS else "escuro")
            self.assertEqual("claro" in f, f["modo"] == "claro", f["id"])
            self.assertIn("escuro", f)
        for f, modo in self.jogos():
            self.assertEqual(set(f[modo]), CHAVES, f"{f['id']}/{modo}")

    def test_contraste(self):
        for f, modo in self.jogos():
            t = gp.tokens(f, modo)
            for a in ("txt", "mut", "acc-txt", "ok", "perigo"):
                for b in ("bg", "lado", "alto"):
                    r = gp.contraste(t[a], t[b])
                    self.assertGreaterEqual(r, 4.5, f"{f['id']}/{modo}: {a} sobre {b} = {r:.2f}")
            for a, b in (("on-acc", "acc"), ("on-sec", "sec"), ("on-det", "det")):
                r = gp.contraste(t[a], t[b])
                self.assertGreaterEqual(r, 4.5, f"{f['id']}/{modo}: {a} sobre {b} = {r:.2f}")

    def test_lista_do_carregador_e_a_mesma(self):
        """nous-loader.js repete id, nome e modo para pintar antes de qualquer resposta."""
        with open(os.path.join(BRANDING, "nous-loader.js"), encoding="utf-8") as arq:
            js = arq.read()
        bloco = js[js.index("var FUNDOS = ["):js.index(".map(function (f)")]
        no_js = re.findall(r"\['(\w+)', '([^']+)', '(\w+)'\]", bloco)
        self.assertEqual(no_js, [(f["id"], f["nome"], f["modo"]) for f in self.fundos])

    def test_vidro_e_a_cor_do_fundo(self):
        for f in self.fundos:
            self.assertEqual(gp.tokens(f, f["modo"])["bg-rgb"], f["vidro"], f["id"])

    def test_imagens_existem(self):
        css = gp.css(self.dados)
        citadas = set(re.findall(r"url\(/static/nous/([^)]+)\)", css))
        self.assertEqual(citadas, {i + ".webp" for i in IDS} | {f"mini-{i}.webp" for i in IDS} | {f"vidro-{i}.webp" for i in IDS} | {"planeta.webp", "lua.webp"})
        for nome in citadas | {"instrument.woff2", "molde.png"}:
            self.assertTrue(os.path.getsize(os.path.join(BRANDING, "fundos", nome)) > 500, nome)

    def test_css(self):
        css = gp.css(self.dados)
        for i in IDS:
            self.assertIn(f'\n[data-nous-paleta="{i}"]{{', css)
            self.assertEqual(f'\n.dark[data-nous-paleta="{i}"]{{' in css, i in CLAROS, i)
        raiz = css.split(":root{", 1)[1].split("}", 1)[0]
        self.assertIn("--nous-bg:#fff7f0", raiz)
        self.assertIn("color-scheme:light", raiz)
        gal = css.split('\n[data-nous-paleta="galaxia"]{', 1)[1].split("}", 1)[0]
        self.assertIn("color-scheme:dark", gal)
        self.assertRegex(gal, r"--color-gray-900:oklch\(21% 0\.035 \d+\) !important")
        # o fundo decide claro ou escuro, nao o sistema
        self.assertNotIn("prefers-color-scheme", css)

    def test_matiz(self):
        self.assertAlmostEqual(gp.matiz("#ff0000"), 29.23, delta=0.5)
        self.assertAlmostEqual(gp.matiz("#0000ff"), 264.05, delta=0.5)

    def test_css_versionado_igual_ao_gerado(self):
        with open(gp.SAIDA, encoding="utf-8") as f:
            self.assertEqual(f.read(), gp.css(self.dados), "nous-paletas.css desatualizado: rode python branding/gerar_paletas.py")


if __name__ == "__main__":
    unittest.main()
