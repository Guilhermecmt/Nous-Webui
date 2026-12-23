# -*- coding: utf-8 -*-
"""
Nous - gera vidro-<fundo>.webp: a paisagem ja' desfocada, que aparece por tras dos
paineis fixos (menu, "Seu Nous", conversa, campo de texto).

Atras deles so' existe a paisagem parada. Desfocar ao vivo (backdrop-filter) refaz a
conta a cada palavra que chega: na RX 9070 XT, a 2560x1440, eram 29% da placa contra
6% da tela antiga, e o modelo perdia uns 2% de velocidade. A copia pronta da' a mesma
aparencia sem esse custo. Janelas que abrem por cima de texto seguem com desfoque ao vivo.

Uso:  python branding/fundos/gerar/vidro.py   (depois de mudar uma paisagem)
"""
import json
import os

from PIL import Image, ImageEnhance, ImageFilter

PASTA = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LARGURA = 480
DESFOQUE = 28 * LARGURA / 1920   # o mesmo blur(28px) de uma tela de 1920
COR = 1.5                        # e o mesmo saturate(1.5)


def main():
    with open(os.path.join(os.path.dirname(PASTA), "fundos.json"), encoding="utf-8") as f:
        ids = [x["id"] for x in json.load(f)["fundos"]]
    for i in ids:
        with Image.open(os.path.join(PASTA, i + ".webp")) as im:
            p = im.convert("RGB").resize((LARGURA, round(LARGURA * im.height / im.width)), Image.LANCZOS)
        p = ImageEnhance.Color(p.filter(ImageFilter.GaussianBlur(DESFOQUE))).enhance(COR)
        p.save(os.path.join(PASTA, f"vidro-{i}.webp"), quality=90, method=6)


if __name__ == "__main__":
    main()
