# -*- coding: utf-8 -*-
"""
Nous - gera branding/nous-paletas.css a partir de branding/fundos.json.

A folha e' versionada (um teste confere que esta' em dia com o JSON) e serve a todas
as telas: chat, Nous Code, celular, carregamento e relatorios.

Cada fundo vira um bloco [data-nous-paleta="id"], no claro ou escuro que e' dele. As
telas sempre escuras (classe .dark: Nous Code) pegam o jogo escuro dos fundos claros.
O seletor vale em qualquer elemento, nao so' no <html>. O fundo padrao tambem fica em
:root, para a tela ja' nascer certa antes de qualquer JavaScript.

Uso:  python branding/gerar_paletas.py
"""
import json
import math
import os

AQUI = os.path.dirname(os.path.abspath(__file__))
JSON = os.path.join(AQUI, "fundos.json")
SAIDA = os.path.join(AQUI, "nous-paletas.css")

# luminosidade (oklch) dos cinzas do Open WebUI em cada modo. Os do meio (400 a 600)
# sao os que ele usa em letra miuda: ficam mais fortes que os de fabrica porque aqui
# a letra vai em cima de vidro.
PASSOS = (50, 100, 200, 300, 400, 500, 600, 700, 800, 850, 900, 950)
CINZAS = {"claro": (98, 95, 91, 84, 50, 45, 40, 34, 27, 24, 20, 16),
          "escuro": (98, 95, 91, 86, 80, 76, 72, 42, 32, 27, 21, 16)}
CROMA = {"claro": 0.016, "escuro": 0.035}
VIDRO = {"claro": ".78", "escuro": ".7"}
CHAVES = [("bg", "bg"), ("lado", "lado"), ("alto", "alto"), ("linha", "linha"),
          ("txt", "txt"), ("mut", "mut"), ("acc", "acc"), ("on_acc", "on-acc"),
          ("acc_txt", "acc-txt"), ("sec", "sec"), ("det", "det"), ("ok", "ok"),
          ("perigo", "perigo")]
LETRA_CLARA, LETRA_ESCURA = "#ffffff", "#141414"


def carregar():
    with open(JSON, encoding="utf-8") as f:
        return json.load(f)


def _rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def _lum(h):
    def canal(v):
        v /= 255
        return v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4
    r, g, b = (canal(v) for v in _rgb(h))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def contraste(a, b):
    x, y = _lum(a), _lum(b)
    return (max(x, y) + 0.05) / (min(x, y) + 0.05)


def letra_sobre(fundo):
    return LETRA_CLARA if contraste(fundo, LETRA_CLARA) >= contraste(fundo, LETRA_ESCURA) else LETRA_ESCURA


def tokens(fundo, modo):
    """Valores de um modo, com os calculados (acc-rgb, on-sec, on-det)."""
    c = fundo[modo]
    t = {nome: c[chave] for chave, nome in CHAVES}
    t["acc-rgb"] = ",".join(str(v) for v in _rgb(c["acc"]))
    t["txt-rgb"] = ",".join(str(v) for v in _rgb(c["txt"]))  # tons translucidos da cor do texto
    t["bg-rgb"] = ",".join(str(v) for v in _rgb(c["bg"]))    # o vidro
    t["vidro-a"] = fundo.get("vidro_a", VIDRO[modo])   # cena com luz forte pede vidro mais fechado
    t["on-sec"] = letra_sobre(c["sec"])
    t["on-det"] = letra_sobre(c["det"])
    return t


def _num(x):
    s = f"{x:.3f}".rstrip("0").rstrip(".")
    return s or "0"


def matiz(h):
    """Matiz oklch de uma cor, em graus: os cinzas do Open WebUI puxam para ela."""
    def canal(v):
        v /= 255
        return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4
    r, g, b = (canal(v) for v in _rgb(h))
    l = (0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b) ** (1 / 3)
    m = (0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b) ** (1 / 3)
    s = (0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b) ** (1 / 3)
    return math.degrees(math.atan2(0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
                                   1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s)) % 360


def cinzas(fundo, modo):
    """Cinzas do Open WebUI tingidos pelo fundo. Vao com !important porque o Open
    WebUI escreve --color-gray-800..950 direto no style do <html> no tema escuro."""
    c = fundo[modo]
    h = matiz(c["bg"] if modo == "escuro" else c["txt"])
    return [(f"color-gray-{p}", f"oklch({luz}% {_num(CROMA[modo] * (0.4 if p <= 300 else 1))} {round(h)}) !important")
            for p, luz in zip(PASSOS, CINZAS[modo])]


def _decl(pares):
    return ";".join(f"--{k}:{v}" for k, v in pares)


def _nous(t):
    ordem = ["bg", "bg-rgb", "vidro-a", "lado", "alto", "linha", "txt", "txt-rgb", "mut", "acc", "acc-rgb", "on-acc",
             "acc-txt", "sec", "on-sec", "det", "on-det", "ok", "perigo"]
    return [(f"nous-{k}", t[k]) for k in ordem]


def _cores(fundo, modo):
    esquema = "light" if modo == "claro" else "dark"
    return _decl(_nous(tokens(fundo, modo)) + cinzas(fundo, modo)) + f";color-scheme:{esquema}"


def _paisagem(fundo):
    i = fundo["id"]
    return _decl([("nous-fundo", f"url(/static/nous/{i}.webp)"), ("nous-mini", f"url(/static/nous/mini-{i}.webp)"),
                  ("nous-fundo-vidro", f"url(/static/nous/vidro-{i}.webp)"),
                  ("nous-ceu", fundo["ceu"]), ("nous-astro", fundo["astro"]), ("nous-halo", fundo["halo"]),
                  ("nous-coruja", fundo["coruja"])])


def css(dados):
    padrao = next(f for f in dados["fundos"] if f["id"] == dados["padrao"])
    linhas = ["/* Gerado por branding/gerar_paletas.py a partir de fundos.json: nao edite a mao. */",
              ":root{" + _cores(padrao, padrao["modo"]) + ";" + _paisagem(padrao) + "}",
              ".dark{" + _cores(padrao, "escuro") + "}"]
    for f in dados["fundos"]:
        sel = f'[data-nous-paleta="{f["id"]}"]'
        linhas.append(sel + "{" + _cores(f, f["modo"]) + ";" + _paisagem(f) + "}")
        if f["modo"] == "claro":
            linhas.append(f".dark{sel}" + "{" + _cores(f, "escuro") + "}")
    return "\n".join(linhas) + "\n"


def main():
    texto = css(carregar())   # antes de abrir: se der erro, o arquivo de hoje fica inteiro
    with open(SAIDA, "w", encoding="utf-8", newline="\n") as f:
        f.write(texto)
    print("gerado:", os.path.relpath(SAIDA, os.path.dirname(AQUI)))


if __name__ == "__main__":
    main()
