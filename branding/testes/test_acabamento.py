# -*- coding: utf-8 -*-
"""Acabamento das telas: nada vem da internet, icones no lugar de emojis e textos com acento."""
import glob
import os
import re
import unittest

REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CHAT = [os.path.join(REPO, "branding", "nous-loader.js")] + sorted(glob.glob(os.path.join(REPO, "branding", "modules", "*.js")))
TELAS = CHAT + [os.path.join(REPO, *p) for p in (
    ("branding", "nous-gold.css"), ("code", "ide", "index.html"), ("code", "ide", "app.css"), ("code", "ide", "app.js"),
    ("celular", "nous_celular.py"), ("launchers", "loading.html"), ("search", "nous_search", "report.py"))]

DE_FORA = re.compile(r"fonts\.(googleapis|gstatic)|Cinzel", re.I)
# simbolos de texto (✓ ✕ ★ ☰ ☑ ↩ ⟦) podem; figuras coloridas, nao
EMOJI = re.compile("[\U0001F000-\U0001FAFF\u2600-\u2604\u2607-\u260F\u2614-\u262F\u2638-\u26FF"
                   "\u2702-\u2712\u2728\u274C\u2753-\u2757\u2795-\u2797\u23CF\u23F0-\u23FA\u2328]")
SEM_ACENTO = re.compile(r"\b(nao|voce|maquina|memorias?|relatorios?|versao|versoes|titulo|servico|endereco|calendario|"
                        r"mudanca|sugestoes|formularios?|diagnostico|codigo|conteudo|tambem|reuniao|curriculo|portugues|"
                        r"topicos|video|pagina|proxim[oa]s?|ultim[oa]s?|possivel|padrao|conexao|rapid[oa]s?|catalogos?|usuarios?|inicio|"
                        r"marco|sabado|numeros?|alteracao|alteracoes|media)\b", re.I)
TEXTO = re.compile(r"'((?:[^'\\\n]|\\.)*)'")


def linhas(caminho):
    """(numero, linha) sem os comentarios de linha inteira."""
    comentario = False
    with open(caminho, encoding="utf-8") as f:
        for i, linha in enumerate(f, 1):
            s = linha.strip()
            if comentario or s.startswith("/*"):
                comentario = "*/" not in s
                continue
            if not s.startswith(("//", "#")):
                yield i, linha


class TestAcabamento(unittest.TestCase):
    def achados(self, caminhos, busca):
        return ["%s:%d %s" % (os.path.relpath(p, REPO), i, m) for p in caminhos for i, l in linhas(p) for m in busca(l)]

    def test_letra_nao_vem_da_internet(self):
        self.assertEqual([], self.achados(TELAS, lambda l: [m.group(0) for m in DE_FORA.finditer(l)]))

    def test_sem_emoji_nas_telas(self):
        # a coruja do WhatsApp e' o prefixo real das mensagens que chegam no celular
        self.assertEqual([], self.achados(TELAS, lambda l: [] if "prefixo 🦉 Nous" in l else EMOJI.findall(l)))

    def test_textos_com_acento(self):
        def busca(linha):
            for t in TEXTO.findall(linha):
                limpo = re.sub(r'<[^>]*>|https?://\S+|&\w+;', " ", t)
                if " " in limpo.strip() or re.match(r"(marco|sabado|[A-Z][a-z]+)$", limpo.strip()):
                    for m in SEM_ACENTO.finditer(limpo):
                        antes, depois = limpo[:m.start()][-1:], limpo[m.end():][:1]
                        if antes not in ("-", "/", ".", "#", "_", "@") and depois not in ("-", "=", "_", "/"):
                            yield m.group(0) + " em: " + limpo.strip()[:70]
        self.assertEqual([], self.achados(CHAT, busca))

    def test_todo_icone_usado_existe(self):
        with open(CHAT[0], encoding="utf-8") as f:
            carregador = f.read()
        bloco = carregador[carregador.index("var DESENHOS = {"):carregador.index("window.NousIcone = ")]
        existem = set(re.findall(r"(\w+): ?'<", bloco))
        usados = set()
        for p in CHAT:
            with open(p, encoding="utf-8") as f:
                usados |= set(re.findall(r"NousIcone\('(\w+)'", f.read()))
        self.assertTrue(usados)
        self.assertEqual(set(), usados - existem)


if __name__ == "__main__":
    unittest.main()
