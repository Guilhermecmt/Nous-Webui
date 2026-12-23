# -*- coding: utf-8 -*-
"""Escolha do fundo: arquivo em NousData e rotas do monitor."""
import json
import os
import sys
import tempfile
import unittest
from pathlib import Path

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(AQUI))

from aiohttp import web  # noqa: E402
from aiohttp.test_utils import AioHTTPTestCase  # noqa: E402

import aparencia  # noqa: E402

ONZE = ["serra", "galaxia", "floresta", "cidade", "cyberpunk", "faroeste", "mar", "aurora", "japao", "praia", "vulcao"]
ANTIGAS = ["ouro", "pitaya", "maracuja", "melancia", "ametista", "ceu", "mata"]


class TestArquivo(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.dir = Path(self.tmp.name)

    def tearDown(self):
        self.tmp.cleanup()

    def test_ids(self):
        self.assertEqual(aparencia.ids(), ONZE)

    def test_padrao_sem_arquivo(self):
        self.assertEqual(aparencia.ler(self.dir), "serra")

    def test_grava_e_le(self):
        self.assertEqual(aparencia.gravar(self.dir, "japao"), "japao")
        self.assertEqual(aparencia.ler(self.dir), "japao")
        self.assertEqual(json.loads((self.dir / "aparencia.json").read_text(encoding="utf-8")), {"paleta": "japao"})

    def test_grava_cria_a_pasta(self):
        sub = self.dir / "ainda-nao-existe"
        aparencia.gravar(sub, "galaxia")
        self.assertEqual(aparencia.ler(sub), "galaxia")

    def test_id_desconhecido_vira_serra(self):
        (self.dir / "aparencia.json").write_text('{"paleta": "abacaxi"}', encoding="utf-8")
        self.assertEqual(aparencia.ler(self.dir), "serra")

    def test_paleta_antiga_vira_serra(self):
        for p in ANTIGAS:
            (self.dir / "aparencia.json").write_text(json.dumps({"paleta": p}), encoding="utf-8")
            self.assertEqual(aparencia.ler(self.dir), "serra", p)

    def test_arquivo_corrompido_vira_serra(self):
        (self.dir / "aparencia.json").write_text("{nao e json", encoding="utf-8")
        self.assertEqual(aparencia.ler(self.dir), "serra")
        (self.dir / "aparencia.json").write_text('["japao"]', encoding="utf-8")
        self.assertEqual(aparencia.ler(self.dir), "serra")

    def test_marcar_html(self):
        html = '<!doctype html><html lang="pt-BR"><head></head><body><p>&lt;html&gt;</p></body></html>'
        self.assertEqual(aparencia.marcar_html(html, "galaxia"),
                         '<!doctype html><html data-nous-paleta="galaxia" lang="pt-BR"><head></head><body><p>&lt;html&gt;</p></body></html>')
        self.assertEqual(aparencia.marcar_html(html, "serra"), html)        # a Serra e' o padrao: sem atributo
        self.assertEqual(aparencia.marcar_html(html, 'x" onload="y'), html)  # so' paleta conhecida

    def test_gravar_recusa_desconhecida(self):
        with self.assertRaises(ValueError):
            aparencia.gravar(self.dir, "abacaxi")
        self.assertFalse((self.dir / "aparencia.json").exists())


class TestRotas(AioHTTPTestCase):
    async def get_application(self):
        self.tmp = tempfile.TemporaryDirectory()
        d = Path(self.tmp.name)
        app = web.Application()
        aparencia.add_routes(app, lambda: d)
        return app

    async def asyncTearDown(self):
        await super().asyncTearDown()
        self.tmp.cleanup()

    async def test_get_lista_onze(self):
        r = await self.client.get("/aparencia")
        self.assertEqual(r.status, 200)
        j = await r.json()
        self.assertEqual(j["paleta"], "serra")
        self.assertEqual([p["id"] for p in j["paletas"]], ONZE)
        self.assertEqual(j["paletas"][8]["nome"], "Japão")
        self.assertEqual([p["modo"] for p in j["paletas"][:2]], ["claro", "escuro"])
        self.assertIn("tag", j["paletas"][0])

    async def test_post_grava(self):
        r = await self.client.post("/aparencia", json={"paleta": "vulcao"})
        self.assertEqual(r.status, 200)
        self.assertEqual((await r.json())["paleta"], "vulcao")
        r = await self.client.get("/aparencia")
        self.assertEqual((await r.json())["paleta"], "vulcao")

    async def test_post_recusa_desconhecida(self):
        r = await self.client.post("/aparencia", json={"paleta": "abacaxi"})
        self.assertEqual(r.status, 400)
        r = await self.client.post("/aparencia", data="nao e json")
        self.assertEqual(r.status, 400)

    async def test_js(self):
        await self.client.post("/aparencia", json={"paleta": "praia"})
        r = await self.client.get("/aparencia.js")
        self.assertEqual(r.status, 200)
        self.assertIn("javascript", r.headers["Content-Type"])
        self.assertEqual(await r.text(), 'window.NOUS_PALETA="praia";')
        self.assertEqual(r.headers.get("Cache-Control"), "no-store")


if __name__ == "__main__":
    unittest.main()
