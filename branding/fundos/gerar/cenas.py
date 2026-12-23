"""Pinta os fundos do Nous por codigo (sem foto, sem IA de imagem, sem internet).
Precisa de numpy, opencv-python e Pillow. A Serra veio pronta e nao sai daqui.
python cenas.py            -> todos      python cenas.py mar japao  -> so' esses
O astro da coruja fica por cima, em CSS, perto de (2060, 672) com raio ~320: deixar essa area livre."""
import sys
from multiprocessing import Pool
from pathlib import Path
import cv2
import numpy as np
from PIL import Image

W, H, S = 2560, 1600, 2
AX, AY = 2060, 672
A = Path(__file__).parent.parent
X = np.arange(W, dtype=np.float32)[None, :]
Y = np.arange(H, dtype=np.float32)[:, None]


# ---------------------------------------------------------------- ferramentas
def c(h):
    return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255


def ceu(*p):
    y = np.linspace(0, 1, H)
    g = np.stack([np.interp(y, [a for a, _ in p], [c(b)[k] for _, b in p]) for k in range(3)], 1).astype(np.float32)
    return np.repeat(g[:, None], W, 1)


def r1(rng, n, f, o=5, g=.5):
    x, y, a = np.linspace(0, 1, n), np.zeros(n), 1.
    for _ in range(o):
        p = rng.random(int(f) + 3)
        t = x * f
        i = t.astype(int)
        u = t - i
        u = u * u * (3 - 2 * u)
        y += a * (p[i] * (1 - u) + p[i + 1] * u)
        a *= g
        f *= 2.05
    return ((y - y.min()) / (y.max() - y.min())).astype(np.float32)


def r2(rng, fx, fy, o=6, g=.5):
    t, a = np.zeros((H, W), np.float32), 1.
    for _ in range(o):
        n = rng.random((max(2, int(fy)) + 2, max(2, int(fx)) + 2)).astype(np.float32)
        t += a * cv2.resize(n, (W, H), interpolation=cv2.INTER_CUBIC)
        a *= g
        fx, fy = min(fx * 2, W), min(fy * 2, H)
    return (t - t.min()) / (t.max() - t.min())


def torce(m, dx, dy):
    u, v = [np.array(np.broadcast_to(k, (H, W)), np.float32) for k in (X + dx, Y + dy)]
    return cv2.remap(m, u, v, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)


def lim(v, a, b):
    u = np.clip((v - a) / (b - a), 0, 1)
    return u * u * (3 - 2 * u)


def borra(m, s):
    return cv2.GaussianBlur(m, (0, 0), s)


def poe(img, m, cor):
    m = m[..., None] if m.ndim == 2 else m
    return img * (1 - m) + cor * m


def soma(img, luz):
    return 1 - (1 - np.clip(img, 0, 1)) * (1 - np.clip(luz, 0, 1))


def halo(img, x, y, raio, cor, f=1.):
    d2 = (X - x) ** 2 + (Y - y) ** 2
    return soma(img, np.exp(-d2 / raio ** 2)[..., None] * f * c(cor))


def vert(a, b, y0, y1):
    t = np.clip((Y - y0) / (y1 - y0), 0, 1)[..., None]
    return c(a) * (1 - t) + c(b) * t


class Tela:
    """mascara desenhada em dobro e reduzida, para a borda sair lisa"""
    def __init__(s, n=1):
        s.m = np.zeros((H * S, W * S) if n == 1 else (H * S, W * S, n), np.uint8)

    def poli(s, p, v=255):
        cv2.fillPoly(s.m, [np.round(np.array(p, float) * S * 16).astype(np.int32)], v, cv2.LINE_AA, 4)

    def ret(s, x0, y0, x1, y1, v=255):
        cv2.rectangle(s.m, (round(x0 * S), round(y0 * S)), (round(x1 * S), round(y1 * S)), v, -1)

    def bola(s, x, y, a, b=None, v=255, ang=0):
        cv2.ellipse(s.m, (round(x * S), round(y * S)), (max(1, round(a * S)), max(1, round((b or a) * S))), ang, 0, 360, v, -1, cv2.LINE_AA)

    def risco(s, p, e, v=255):
        cv2.polylines(s.m, [np.round(np.array(p, float) * S).astype(np.int32)], False, v, max(1, round(e * S)), cv2.LINE_AA)

    def perfil(s, y, v=255):
        s.poli([(0, H + 9)] + [(x, y[x]) for x in range(0, W, 2)] + [(W, y[-1]), (W, H + 9)], v)

    def fim(s):
        return cv2.resize(s.m, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32) / 255


def salva(nome, img, rng, grao=.008, q=84):
    img = img + rng.normal(0, grao, (H, W, 1)).astype(np.float32)
    Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8)).save(A / f"{nome}.webp", quality=q, method=5)


def pinheiro(t, x, base, alt, larg, rng):
    t.ret(x - larg * .035, base - alt * .3, x + larg * .035, base + 30)
    n = int(np.clip(alt / 15, 9, 24) + np.clip(alt - 400, 0, 1000) / 38)
    for i in range(n):
        u = (i + .4) / n
        y = base - alt * (1 - u) * .97
        dh = alt / n
        a, b = [larg * .5 * u ** .85 * rng.uniform(.72, 1.12) for _ in range(2)]
        t.poli([(x, y - dh * 1.5), (x + a * .5, y + dh * .15), (x + a, y + dh * 1.05), (x + a * .6, y + dh * .75), (x + a * .3, y + dh * 1.1),
                (x, y + dh * .8), (x - b * .35, y + dh * 1.15), (x - b * .6, y + dh * .7), (x - b, y + dh), (x - b * .5, y + dh * .1)])


def escurece(img, f):
    d = np.clip(((X - 960) / 760) ** 4 + ((Y - 520) / 420) ** 4, 0, 9)
    return img * (1 - f * np.exp(-d))[..., None]


def ave(t, x, y, a, v=255):
    t.risco([(x + a * u, y - a * .52 * np.sin(np.pi * min(1, abs(u) ** .8 * .86)) + a * .10 * abs(u)) for u in np.linspace(-1, 1, 25)], max(1.2, a * .11), v)


def estrelas(img, rng, n, peso=None, forca=1.):
    luz = np.zeros((H, W, 3), np.float32)
    x, y = rng.integers(2, W - 2, n), rng.integers(2, H - 2, n)
    b = rng.pareto(1.7, n) * .16 + .05
    if peso is not None:
        ok = rng.random(n) < peso[y, x]
        x, y, b = x[ok], y[ok], b[ok]
    tons = np.stack([c(h) for h in ("#ffffff", "#ffe2c4", "#ffd0dc", "#dfe6ff")])
    k = tons[rng.integers(0, 4, len(x))]
    np.add.at(luz, (y, x), k * np.clip(b, 0, 3)[:, None])
    out = luz * .9 + borra(luz, .9) * 3.2 + borra(luz * (luz > .7), 5) * 22
    return soma(img, out * forca)


# ---------------------------------------------------------------- cenas
def galaxia(rng):
    img = ceu((0, "#0c0518"), (.5, "#150824"), (1, "#0a0412"))
    dx, dy = (r2(rng, 3, 2, 5) - .5) * 620, (r2(rng, 3, 2, 5) - .5) * 520
    n1, n2, n3 = torce(r2(rng, 4, 3, 8, .56), dx, dy), torce(r2(rng, 5, 4, 8, .56), dy, dx), torce(r2(rng, 7, 5, 8, .6), dx * .7, -dy * .7)
    v = (Y - (1.03 * H - .74 * H * X / W)) / H + (n1 - .5) * .24
    faixa = np.exp(-(v / .20) ** 2)
    nucleo = np.exp(-(v / .085) ** 2) * np.exp(-((X - .74 * W) / (.42 * W)) ** 2)
    po = lim(n3, .44, .66) * np.exp(-((v + .015) / .10) ** 2)
    luz = faixa[..., None] * (lim(n1, .28, .9)[..., None] * c("#7a2bd0") * .85 + lim(n2, .42, .85)[..., None] * c("#e0357f") * .95)
    luz += nucleo[..., None] * lim(n1 + n2, .7, 1.35)[..., None] * c("#ffb067") * 1.0
    luz += (np.exp(-((v - .23) / .13) ** 2) * lim(n3, .5, .9))[..., None] * c("#1f9aa0") * .55
    calmo = 1 - .62 * np.exp(-(((X - 960) / 640) ** 2 + ((Y - 560) / 330) ** 2))
    img = soma(img, luz * calmo[..., None] * (1 - .86 * po[..., None]))
    img = estrelas(img, rng, 26000, .16 + .84 * faixa * (1 - po), .8)
    for _ in range(16):  # estrelas grandes, com brilho em cruz
        x, y, r = rng.uniform(1480, W), rng.uniform(60, 1250), rng.uniform(16, 46)
        dxx, dyy = np.abs(X - x), np.abs(Y - y)
        g = np.exp(-dxx / r) * np.exp(-(dyy / 1.1) ** 2) + np.exp(-dyy / r) * np.exp(-(dxx / 1.1) ** 2) + np.exp(-(dxx ** 2 + dyy ** 2) / (r * .16) ** 2)
        img = soma(img, g[..., None] * c(rng.choice(["#ffffff", "#ffdcc0", "#ffc6de"])) * .85)
    # galaxia espiral ao longe
    gx, gy = X - 1590, (Y - 250) * 2.1 - (X - 1590) * .8
    r, th = np.sqrt(gx ** 2 + gy ** 2) + 1, np.arctan2(gy, gx)
    esp = (np.cos(2 * th - 3.4 * np.log(r)) * .5 + .5) ** 2 * np.exp(-r / 62) + np.exp(-(r / 20) ** 2) * 1.2
    img = soma(img, (esp * (.75 + .5 * n3))[..., None] * c("#ffd9c9"))
    # planeta com anel, pequeno
    px, py, pr = 2440, 1130, 58
    u, w = (X - px) * .94 + (Y - py) * .34, -(X - px) * .34 + (Y - py) * .94
    e = np.sqrt((u / 132) ** 2 + (w / 30) ** 2)
    anel = np.clip(lim(e, .70, .74) - lim(e, .97, 1.0), 0, 1) * (.55 + .45 * np.sin(e * 90))
    disco = 1 - lim(np.sqrt((X - px) ** 2 + (Y - py) ** 2), pr - 1, pr + 1)
    img = poe(img, anel * .8, c("#e9b48f"))
    somb = lim((X - px) * -.8 + (Y - py) * -.6, -46, 40)[..., None]
    img = poe(img, disco, c("#3b1130") * (1 - somb) + c("#f08a5d") * somb)
    img = poe(img, anel * .85 * (w > 0), c("#ffd2a8"))
    # horizonte de um mundo escuro embaixo
    R, cx, cy = 3300, 900, 1392 + 3300
    d = np.sqrt((X - cx) ** 2 + (Y - cy) ** 2) - R
    solo = 1 - lim(d, -1.2, 1.2)
    lado = np.exp(-((X - 1750) / 1050) ** 2)
    img = soma(img, (np.exp(-np.clip(d, 0, None) / 34) * lado)[..., None] * c("#ff7fa6") * .85)
    sup = c("#0c0413") + (np.exp(np.clip(d, None, 0) / 26) * lado)[..., None] * c("#ffb48c") * .95 + (np.exp(np.clip(d, None, 0) / 130) * lado * (.4 + n2))[..., None] * c("#8c2a63") * .7
    return poe(img, solo, sup)


def floresta(rng):
    img = ceu((0, "#8fb98f"), (.30, "#c3d9a8"), (.55, "#eef1c9"), (1, "#dfe8bd"))
    img = halo(img, AX, AY, 900, "#fff6c9", .75)
    nev = r2(rng, 3, 9, 6)
    tons = [("#c3d6ac", "#dfe8c4", 900, 70, 150, 34), ("#9dbd90", "#cfdfb4", 985, 60, 215, 27), ("#6d9b72", "#b3cd9e", 1085, 70, 290, 22),
            ("#3f7453", "#86ae80", 1200, 70, 370, 17), ("#1f4c38", "#4c7d5c", 1330, 60, 440, 13)]
    for k, (a, b, base, amp, alt, n) in enumerate(tons):
        y = base + (r1(rng, W, 3 + k, 5) - .5) * 2 * amp
        t = Tela()
        t.perfil(y)
        for x in np.linspace(-30, W + 30, n * 3) + rng.uniform(-36, 36, n * 3):
            q = rng.uniform(.5, 1.12) * alt
            pinheiro(t, x, y[int(np.clip(x, 0, W - 1))] + 12, q, q * rng.uniform(.34, .46), rng)
        m = t.fim()
        img = poe(img, m, vert(a, b, base - alt * .8, base + 170))
        ne = np.exp(-((Y - base - 95) / 75) ** 2) * lim(nev, .3, .8)
        img = poe(img, ne * .55, c("#f0f3d2"))
    # feixes de luz saindo do sol
    ang = np.arctan2(Y - AY, X - AX)
    dist = np.sqrt((X - AX) ** 2 + (Y - AY) ** 2)
    fx = r1(rng, 2048, 46, 3)
    raio = lim(fx[((ang + np.pi) / (2 * np.pi) * 2047).astype(int)], .52, .95) * np.exp(-dist / 1150) * (ang > .15) * (ang < 3.0)
    img = soma(img, borra(raio, 7)[..., None] * c("#fff3b8") * .62)
    # primeiro plano: arvores grandes nas bordas e samambaias
    t = Tela()
    y = 1505 + (r1(rng, W, 5, 6) - .5) * 70
    t.perfil(y)
    for x, q in ((60, 1250), (330, 820), (1500, 560), (1665, 720), (2420, 980), (2545, 1330), (1790, 420), (2290, 520), (560, 470)):
        pinheiro(t, x, 1560, q, q * .40, rng)
    for _ in range(170):
        x = rng.uniform(0, W)
        b = y[int(np.clip(x, 0, W - 1))] + 12
        for j in range(5):
            a = -np.pi / 2 + (j - 2) * .42 + rng.uniform(-.12, .12)
            L = rng.uniform(34, 84)
            p = [(x + np.cos(a) * L * u + (np.cos(a)) * u * u * 22, b + np.sin(a) * L * u + u * u * 26) for u in np.linspace(0, 1, 9)]
            t.risco(p, 2.2)
            for (px, py), u in zip(p[1:], np.linspace(.1, 1, 8)):
                q = 13 * (1 - u * .8)
                t.risco([(px - q, py + q * .5), (px, py), (px + q, py + q * .5)], 2)
    img = poe(img, t.fim(), vert("#12382a", "#071d16", 700, 1560))
    t = Tela()
    for i in range(9):
        ave(t, 1330 + i * 44 + rng.uniform(-14, 14), 250 + abs(i - 3) * 22 + rng.uniform(-8, 8), rng.uniform(11, 17))
    img = poe(img, t.fim() * .75, c("#33604a"))
    po = estrelas(np.zeros_like(img), rng, 900, np.exp(-dist / 700)) * c("#fff2b0")
    return soma(img, po * .8)


def topo(t, x, w, y, tipo, rng):
    """remate do predio"""
    if tipo == 0:
        t.ret(x + w * .15, y - w * .12, x + w * .5, y)
    elif tipo == 1:  # degraus art deco e agulha
        for i, k in enumerate((.76, .54, .34, .16)):
            t.ret(x + w * (1 - k) / 2, y - w * .28 * (i + 1), x + w * (1 + k) / 2, y - w * .28 * i + 1)
        t.poli([(x + w * .46, y - w * 1.1), (x + w * .5, y - w * 2.3), (x + w * .54, y - w * 1.1)])
    elif tipo == 2:
        t.poli([(x, y + 1), (x + w, y + 1), (x + w, y - w * .55)])
    elif tipo == 3:
        t.ret(x + w * .47, y - w * .9, x + w * .53, y)
        t.ret(x + w * .3, y - w * .1, x + w * .7, y)
    elif tipo == 4:
        t.bola(x + w / 2, y, w / 2, w * .34)


def predios(rng, base, alto, larg, livre, env=None):
    """lista (x, largura, topo, tipo), respeitando a area livre do astro e da frase"""
    out, x = [], -40.
    while x < W + 40:
        w = rng.uniform(*larg)
        h = alto * rng.uniform(.42, 1) ** 1.2 * (env(x + w / 2) if env else 1)
        y = base - h
        for a, b, lim_y in livre:
            if x + w > a and x < b:
                y = max(y, lim_y + rng.uniform(0, 90))
        out.append((x, w, y, int(rng.integers(0, 5)) if h > alto * .45 else 0))
        x += w * rng.uniform(.82, 1.12)
    return out


def cidade(rng):
    img = ceu((0, "#69b7b4"), (.28, "#a9d8c9"), (.52, "#f2ecc9"), (.66, "#ffdfae"), (1, "#ffd59b"))
    img = halo(img, AX, AY, 820, "#fff4cf", .8)
    n = torce(r2(rng, 3, 14, 7, .55), (r2(rng, 3, 3, 3) - .5) * 300, 0)
    img = poe(img, lim(n, .54, .86) * np.exp(-((Y - 330) / 330) ** 2) * .75, c("#fffaf0"))
    agua = 1380
    livre = [(520, 1480, 985), (1700, 2420, 1035)]
    cam = [("#bcd9c6", "#f3e3bb", "#d8e8d0", 620, (44, 100)), ("#8fbfb4", "#e2d9b4", "#b9d6c3", 700, (56, 120)), ("#5c9a97", "#b9c9a9", "#94c0b0", 760, (66, 140)),
           ("#2f7076", "#6ea39a", "#66a19b", 690, (76, 150)), ("#164a54", "#2f6f73", "#3b7f82", 470, (80, 170))]
    for k, (a, b, luz, alto, larg) in enumerate(cam):
        t, l, j = Tela(), Tela(), Tela()
        env = lambda x: .62 + .38 * max(np.exp(-((x - 1590) / 130) ** 2), np.exp(-((x - 2530) / 130) ** 2), np.exp(-((x - 220) / 330) ** 2))
        ps = predios(rng, agua, alto, larg, [(p, q, v + k * 52) for p, q, v in livre], env)
        if k == 2:
            ps += [(1530, 112, 560, 1)]
        if k == 3:
            ps += [(2452, 120, 640, 3), (1420, 104, 880, 2)]
        for x, w, y, tp in ps:
            t.ret(x, y, x + w, agua + 4)
            topo(t, x, w, y, tp, rng)
            f = rng.uniform(.28, .42)
            l.ret(x + w * (1 - f), y, x + w - 1, agua)  # face que pega sol
            if k >= 1:
                px, py = 7 + k * 1.6, 11 + k * 2.4
                for yy in np.arange(y + 14, agua - 6, py):
                    if tp in (2, 4):
                        j.ret(x + 5, yy, x + w - 5, yy + py * .36, 120)
                    else:
                        for xx in np.arange(x + 6, x + w - px * .6, px):
                            j.ret(xx, yy, xx + px * .46, yy + py * .5, int(rng.choice([70, 110, 150, 255], p=[.35, .34, .22, .09])))
        m = t.fim()
        cor = vert(a, b, agua - alto, agua)
        cor = poe(cor, l.fim() * .8, vert(luz, b, agua - alto, agua))
        cor = poe(np.broadcast_to(cor, img.shape), j.fim() * (.16 + .085 * k), c("#fff1c4"))
        img = poe(img, m, cor)
        img = poe(img, np.exp(-((Y - agua + 30) / 120) ** 2) * .20 * (4 - k) / 4, c("#ffeec4"))
    # rio com reflexo
    dst = (Y - agua)
    ond = (r2(rng, 26, 260, 3) - .5)
    ref = cv2.remap(img, (X + ond * 46 * np.clip(dst / 110, 0, 1.4)).astype(np.float32), np.broadcast_to(agua - dst * 2.1, (H, W)).astype(np.float32).copy(), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    ref = borra(ref, 2.4) * .72 + c("#2a6a70") * .28
    bri = lim(r2(rng, 34, 420, 2), .62, .9) * np.exp(-((X - AX) / 260) ** 2)
    ref = soma(ref, bri[..., None] * c("#fff0c0") * .85)
    img = poe(img, (dst > 0).astype(np.float32) * np.ones((1, W), np.float32), ref)
    # ponte pensil a' direita
    t = Tela()
    t.ret(1180, 1352, W, 1364)
    for x in (1500, 2240):
        t.ret(x - 9, 1130, x - 2, 1420), t.ret(x + 9, 1130, x + 16, 1420)
        for y in (1140, 1205, 1290):
            t.ret(x - 9, y, x + 16, y + 9)
    for x0, x1 in ((1500, 2240), (760, 1500), (2240, 2980)):
        f = lambda x: 1140 + 205 * (1 - ((x - (x0 + x1) / 2) / 370) ** 2)
        xs = np.arange(max(x0, 1180) if x0 < 1500 else x0, min(x1, W) + 1, 10)
        t.risco([(x + 3, f(x)) for x in xs], 3.4)
        for x in xs[::2]:
            t.risco([(x, f(x)), (x, 1354)], 1)
    img = poe(img, t.fim(), vert("#17505a", "#0f3a44", 1130, 1420))
    t = Tela()
    for i in range(7):
        ave(t, 1500 + i * 40 + rng.uniform(-12, 12), 210 + abs(i - 2) * 20, rng.uniform(9, 15))
    return poe(img, t.fim() * .7, c("#2f7076"))


def cyberpunk(rng):
    img = ceu((0, "#16042a"), (.30, "#3b0a55"), (.52, "#8a1470"), (.68, "#ff3f86"), (.80, "#ff8f6b"), (1, "#ff8f6b"))
    n = torce(r2(rng, 4, 8, 7, .56), (r2(rng, 3, 3, 4) - .5) * 400, 0)
    img = poe(img, lim(n, .45, .85) * .55 * np.exp(-((Y - 520) / 420) ** 2), c("#2a0640"))
    chao = 1330
    livre = [(560, 1450, 1020), (1690, 2430, 1040)]
    cam = [("#a02080", "#ff5a8d", 640, (46, 100), .30), ("#6a1470", "#d8337f", 760, (60, 130), .5), ("#3b0c55", "#8d1c72", 860, (74, 150), .8), ("#17062e", "#3a0b4d", 820, (90, 180), 1.)]
    neon = [(255, 62, 165), (40, 240, 255), (255, 214, 64), (164, 92, 255)]
    bri = np.zeros_like(img)
    for k, (a, b, alto, larg, fz) in enumerate(cam):
        t, lz = Tela(), Tela(3)
        env = lambda x: .55 + .5 * max(np.exp(-((x - 1580) / 110) ** 2), np.exp(-((x - 2540) / 120) ** 2), np.exp(-((x - 200) / 300) ** 2))
        ps = predios(rng, chao, alto, larg, [(p, q, v + k * 62) for p, q, v in livre], env)
        if k == 2:
            ps += [(1506, 128, 470, 3), (2470, 140, 420, 1)]
        for x, w, y, tp in ps:
            t.ret(x, y, x + w, chao + 4)
            topo(t, x, w, y, tp, rng)
            cor = neon[int(rng.integers(0, 4))]
            px, py = 8 + k * 2, 11 + k * 3
            q = rng.uniform(.06, .30)
            for yy in np.arange(y + 12, chao - 4, py):
                for xx in np.arange(x + 7, x + w - px, px):
                    if rng.random() < q:
                        f = rng.uniform(.35, 1) * fz
                        lz.ret(xx, yy, xx + px * .5, yy + py * .42, tuple(int(v * f) for v in ((255, 205, 140) if rng.random() < .55 else cor)))
            if k >= 1 and rng.random() < .55:  # letreiro vertical abstrato
                sx, sy, sw, sh = x + w * rng.uniform(.08, .7), max(y + 40, chao - alto * .8), 13 + k * 6, rng.uniform(100, 230)
                cor = neon[int(rng.integers(0, 3))]
                lz.ret(sx, sy, sx + sw, sy + sh, tuple(v // 7 for v in cor))
                lz.risco([(sx, sy), (sx + sw, sy), (sx + sw, sy + sh), (sx, sy + sh), (sx, sy)], 2, cor)
                for yy in np.arange(sy + 8, sy + sh - sw * .7, sw * .95):
                    g = int(rng.integers(0, 4))
                    m, r = sx + sw / 2, sw * .27
                    if g == 0:
                        lz.bola(m, yy + r, r, v=cor)
                    elif g == 1:
                        lz.ret(m - r, yy, m + r, yy + r * .6, cor), lz.ret(m - r, yy + r * 1.3, m + r, yy + r * 1.9, cor)
                    elif g == 2:
                        lz.poli([(m, yy), (m + r, yy + r * 2), (m - r, yy + r * 2)], cor)
                    else:
                        lz.risco([(m - r, yy), (m + r, yy), (m, yy + r), (m + r, yy + r * 2)], 2.2, cor)
            if rng.random() < .4:
                lz.ret(x, y, x + w, y + 2.5, neon[int(rng.integers(0, 2))])
        m = t.fim()
        img = poe(img, m, vert(a, b, chao - alto, chao))
        bri = bri * (1 - m[..., None]) + lz.fim()
        img = poe(img, np.exp(-((Y - chao) / 130) ** 2) * .30 * (3 - k) / 3, c("#ff6d94"))
    img = soma(img, bri + borra(bri, 9) * .75 + borra(bri, 34) * .7)
    # carros voando: riscos de luz
    r = Tela(3)
    for x0, y0, x1, y1, cor in ((600, 1090, 1500, 1040, neon[1]), (1660, 1120, 2560, 1075, neon[0]), (1480, 1175, 2300, 1150, neon[2]), (400, 1180, 1200, 1150, neon[0])):
        p = [(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + 26 * np.sin(u * 3)) for u in np.linspace(0, 1, 40)]
        for i in range(39):
            r.risco(p[i:i + 2], 2.4, tuple(int(v * (i / 39) ** 2) for v in cor))
    r = r.fim()
    img = soma(img, r + borra(r, 6) * 1.6)
    # rua molhada
    dst = Y - chao
    ond = r2(rng, 40, 300, 3) - .5
    ref = cv2.remap(img, (X + ond * 60 * np.clip(dst / 90, 0, 1.5)).astype(np.float32), np.broadcast_to(chao - dst * 2.3, (H, W)).astype(np.float32).copy(), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    ref = cv2.GaussianBlur(ref, (0, 0), sigmaX=2, sigmaY=16) * .85 * (1 - .45 * np.clip(dst / 270, 0, 1))[..., None] + c("#12041f") * .28
    img = poe(img, (dst > 0).astype(np.float32) * np.ones((1, W), np.float32), ref)
    ch = np.zeros((H, W), np.float32)  # chuva
    p = rng.integers(0, H * W, 5200)
    ch.flat[p] = rng.uniform(.4, 1, 5200)
    ker = np.zeros((41, 41), np.float32)
    cv2.line(ker, (25, 0), (15, 40), 1, 1, cv2.LINE_AA)
    return soma(img, cv2.filter2D(ch, -1, ker)[..., None] * c("#ffc4ea") * .17)


def mesa(t, x0, x1, y, base, rng, tal=.55):
    """chapada: topo reto, parede quase vertical, saia de pedra"""
    h = base - y
    n = 26
    p = []
    w = x1 - x0
    par = y + h * (1 - tal)
    for i in range(n + 1):
        p.append((x0 + w * i / n + rng.uniform(-3, 3), y + rng.uniform(0, 5) + (9 if i in (0, n) else 0)))
    dir_ = [(x1 + 6 + rng.uniform(-3, 5) + 14 * u, y + (par - y) * u) for u in np.linspace(.1, 1, 6)] + [(x1 + 20 + h * tal * 1.25 * u ** 1.25, par + (base - par) * u) for u in np.linspace(.1, 1, 9)]
    esq = [(x0 - 6 - rng.uniform(-3, 5) - 14 * u, y + (par - y) * u) for u in np.linspace(.1, 1, 6)] + [(x0 - 20 - h * tal * 1.25 * u ** 1.25, par + (base - par) * u) for u in np.linspace(.1, 1, 9)]
    t.poli(p + dir_ + esq[::-1])


def cacto(t, x, b, h):
    e = h * .13
    t.risco([(x, b + 10), (x, b - h)], e)
    for s, y, d, u in ((-1, .42, .24, .34), (1, .56, .22, .28)):
        xx = x + s * h * d
        q = [(x, b - h * y), (xx - s * h * .06, b - h * y - 2), (xx, b - h * y - h * .07), (xx, b - h * (y + u))]
        t.risco(q, e * .72)


def faroeste(rng):
    img = ceu((0, "#5fa59a"), (.20, "#a5c9a4"), (.40, "#f4dd9c"), (.58, "#f9bf62"), (.72, "#f08f3e"), (1, "#e8823a"))
    img = halo(img, AX, AY, 760, "#fff0bd", .75)
    n = torce(r2(rng, 2, 26, 6, .55), 0, (r2(rng, 3, 2, 3) - .5) * 130)
    img = poe(img, lim(n, .56, .82) * np.exp(-((Y - 420) / 300) ** 2) * .7, c("#fff3d4"))
    estr = r1(rng, H, 90, 3)[:, None]
    fend = r1(rng, W, 150, 4)[None, :]
    cam = [("#e9a35c", "#f3b465", 1130, [(1430, 1640, 905), (2380, 2700, 860), (620, 860, 1010), (980, 1040, 960), (1900, 2010, 1040)]),
           ("#c96a37", "#e39148", 1210, [(1490, 1600, 760), (2440, 2620, 700), (150, 470, 800), (1190, 1330, 1035)]),
           ("#99412a", "#c26234", 1290, [(-120, 180, 720), (1690, 1890, 1080), (2300, 2350, 1000)])]
    for k, (a, b, base, ms) in enumerate(cam):
        t = Tela()
        for x0, x1, y in ms:
            mesa(t, x0, x1, y, base, rng, .42)
        t.perfil(base - 8 + (r1(rng, W, 6, 5) - .5) * 26)
        m = t.fim()
        cor = vert(a, b, base - 430, base + 60) * (1 - (.07 + .02 * k) * lim(estr, .45, .75)[..., None])
        cor = cor * (1 - .20 * lim(fend, .5, .8) * lim(base - Y, 190, 260))[..., None]
        som = np.clip(borra(m, 26) - np.roll(borra(m, 26), 34, 1), -1, 1)
        cor = cor * (1 - .5 * np.clip(-som, 0, 1)[..., None]) + np.clip(som, 0, 1)[..., None] * c("#ffd08a") * .35
        img = poe(img, m, cor)
        img = poe(img, np.exp(-((Y - base) / 60) ** 2) * (.34 - .1 * k), c("#ffd693"))
    # chao de areia com ondas
    y = 1285 + (r1(rng, W, 3, 4) - .5) * 34
    t = Tela()
    t.perfil(y)
    rip = torce(r2(rng, 8, 170, 4), (r2(rng, 3, 4, 3) - .5) * 200, 0)
    cor = vert("#d97b3a", "#7a2c1c", 1270, 1600) * (1 - .16 * lim(rip, .5, .8)[..., None])
    img = poe(img, t.fim(), cor)
    t = Tela()  # estrada de terra que some no horizonte
    t.poli([(1395, 1288), (1412, 1288), (1700, 1600), (980, 1600)])
    img = poe(img, borra(t.fim(), 3) * .5, vert("#f7b566", "#c86a37", 1290, 1600))
    # vila: saloon, caixa d'agua, moinho
    t, j = Tela(), Tela()
    b = 1350
    for x, w, h, tp in ((1800, 92, 96, 0), (1898, 120, 138, 1), (2024, 84, 88, 0), (2114, 104, 120, 2)):
        t.ret(x, b - h, x + w, b + 6)
        if tp == 1:
            t.poli([(x - 6, b - h), (x + 14, b - h - 34), (x + w - 14, b - h - 34), (x + w + 6, b - h)])
        elif tp == 2:
            t.poli([(x - 5, b - h), (x + w / 2, b - h - 40), (x + w + 5, b - h)])
        else:
            t.ret(x - 4, b - h - 14, x + w + 4, b - h)
        t.poli([(x - 10, b - 44), (x + w + 10, b - 44), (x + w + 16, b - 34), (x - 16, b - 34)])
        for q in (.2, .62):
            j.ret(x + w * q, b - h + 18, x + w * q + 15, b - h + 40)
        j.ret(x + w * .42, b - 30, x + w * .42 + 16, b)
    for q in (1755, 1777):
        t.risco([(q, b + 5), (1766 + (q - 1766) * .7, b - 96)], 4)
    t.ret(1742, b - 150, 1790, b - 94)
    t.poli([(1738, b - 150), (1766, b - 172), (1794, b - 150)])
    t.risco([(2262, b + 5), (2274, b - 190), (2286, b + 5)], 3.5)
    for i in range(12):
        a = i * np.pi / 6
        t.poli([(2274 + 9 * np.cos(a), b - 190 + 9 * np.sin(a)), (2274 + 38 * np.cos(a - .13), b - 190 + 38 * np.sin(a - .13)), (2274 + 38 * np.cos(a + .1), b - 190 + 38 * np.sin(a + .1))])
    img = poe(img, t.fim(), vert("#5a2016", "#3d130f", 1150, 1360))
    img = poe(img, j.fim() * .95, c("#ffc95e"))
    # postes e cactos na frente
    t = Tela()
    xs = [(700, 1520, 330), (1000, 1420, 190), (1165, 1365, 118), (1262, 1335, 74)]
    for x, bb, h in xs:
        t.risco([(x, bb), (x, bb - h)], h * .028)
        t.risco([(x - h * .16, bb - h * .92), (x + h * .16, bb - h * .92)], h * .024)
    for (x, bb, h), (x2, b2, h2) in zip(xs, xs[1:]):
        for s in (-1, 1):
            p0, p1 = (x + s * h * .15, bb - h * .94), (x2 + s * h2 * .15, b2 - h2 * .94)
            t.risco([(p0[0] + (p1[0] - p0[0]) * u, p0[1] + (p1[1] - p0[1]) * u + 26 * h / 330 * np.sin(u * np.pi)) for u in np.linspace(0, 1, 14)], 1.5)
    t.perfil(1545 + (r1(rng, W, 5, 6) - .5) * 60)
    cacto(t, 2425, 1540, 330), cacto(t, 1560, 1545, 210), cacto(t, 2515, 1550, 190), cacto(t, 470, 1550, 250), cacto(t, 1690, 1550, 96)
    for _ in range(60):
        x, a = rng.uniform(0, W), 0
        for _ in range(9):
            a = rng.uniform(-2.6, -.5)
            t.risco([(x, 1548), (x + np.cos(a) * 34, 1548 + np.sin(a) * 40)], 1.8)
    img = poe(img, t.fim(), vert("#4a1713", "#260a0b", 1200, 1600))
    t = Tela()
    for x, yy, a in ((1540, 330, 30), (1640, 262, 20), (1470, 250, 15)):
        ave(t, x, yy, a)
    return poe(img, t.fim() * .85, c("#4a1713"))


def mar(rng):
    img = ceu((0, "#3fb7ac"), (.14, "#17898a"), (.42, "#0b6871"), (.72, "#07474f"), (1, "#042b33"))
    img = halo(img, AX, 40, 1150, "#c9fff0", .55)
    img = halo(img, AX, AY, 640, "#8ff0dc", .32)
    ang = np.arctan2(Y + 420, X - AX - 60)
    fx = r1(rng, 4096, 120, 4)
    raio = lim(fx[np.clip(ang / np.pi * 4095, 0, 4095).astype(int)], .45, .95) * np.exp(-Y / 820)
    calmo = 1 - .7 * np.exp(-(((X - 950) / 620) ** 2 + ((Y - 560) / 360) ** 2))
    img = soma(img, (borra(raio, 4) * calmo)[..., None] * c("#bffbe9") * .55)
    d = np.abs(torce(r2(rng, 12, 16, 3), (r2(rng, 6, 5, 2) - .5) * 260, 0) - .5)
    img = soma(img, (np.exp(-d * 34) * np.exp(-Y / 120))[..., None] * c("#eafff8") * .7)
    img = escurece(img, .34)
    # arraias e cardumes
    t = Tela()
    for bx, by, k, g in ((1570, 940, 1.0, -.28), (1760, 1080, .5, -.4), (1395, 1085, .4, -.2)):
        R = lambda *q: [(bx + k * (x * np.cos(g) - y * np.sin(g)), by + k * (x * np.sin(g) + y * np.cos(g))) for x, y in q]
        asa = [(150 * u, -34 * np.sin(u * 2.6) - 26 * u ** 3) for u in np.linspace(0, 1, 16)] + [(150 - 128 * u, -44 + 92 * u ** .7 - 14 * np.sin(u * 3.14)) for u in np.linspace(0, 1, 16)]
        t.poli(R(*asa, *[(-x, y) for x, y in asa[::-1]]))
        t.poli(R((-20, 0), (-26, -34), (-13, -26), (13, -26), (26, -34), (20, 0)))
        t.risco(R((0, 40), (4, 90), (14, 150), (32, 205)), 3.2 * k)
    img = poe(img, borra(t.fim(), 1) * .8, c("#07424b"))
    t = Tela()
    for cx, cy, n, e, vx in ((1560, 330, 90, 10, 1), (2330, 1130, 70, 12, -1), (700, 1130, 60, 9, 1)):
        for _ in range(n):
            a, r = rng.uniform(0, 6.28), rng.uniform(0, 1) ** .6
            x, y, q = cx + np.cos(a) * r * 190, cy + np.sin(a) * r * 62 + np.cos(a) * 24, e * rng.uniform(.7, 1.2)
            t.poli([(x + vx * q, y), (x + vx * q * .3, y - q * .36), (x - vx * q * .7, y), (x - vx * q * 1.3, y - q * .4), (x - vx * q * 1.3, y + q * .4), (x - vx * q * .7, y), (x + vx * q * .3, y + q * .36)])
    img = poe(img, t.fim() * .8, c("#0b4d56"))
    # fundo: morros e corais, do longe para o perto
    def ramo(t, x, y, a, L, e, n):
        if n == 0 or L < 5:
            t.bola(x, y, e * .75)
            return
        x2, y2 = x + np.cos(a) * L, y + np.sin(a) * L
        t.risco([(x, y), (x2, y2)], e)
        for s in (-1, 1):
            ramo(t, x2, y2, a + s * rng.uniform(.25, .55), L * rng.uniform(.72, .9), e * .8, n - 1)
    for a, b, base, amp in (("#0c5a62", "#0a4d55", 1200, 130), ("#083f49", "#06343d", 1330, 110)):
        t = Tela()
        y = base + (r1(rng, W, 5, 6) - .5) * 2 * amp
        t.perfil(y)
        for x in rng.uniform(0, W, 22):
            ramo(t, x, y[int(x)] + 6, -1.57 + rng.uniform(-.2, .2), rng.uniform(20, 36), 8, 5)
        img = poe(img, t.fim(), vert(a, b, base - 100, base + 260))
    y = 1475 + (r1(rng, W, 4, 6) - .5) * 100
    cores = ["#ff7a5c", "#ffb14a", "#f25c8a", "#c64a7f", "#ffd36b", "#e8604c"]
    for i, x in enumerate(np.concatenate([np.linspace(30, 540, 8), np.linspace(1420, 2530, 17), rng.uniform(560, 1400, 7)]) + rng.uniform(-24, 24, 32)):
        t = Tela()
        x = float(np.clip(x, 5, W - 6))
        b, tp, tam = y[int(x)] + 24, i % 4, rng.uniform(.8, 1.35) * (.55 if 560 < x < 1400 else 1)
        if tp == 0:
            for _ in range(3):
                ramo(t, x + rng.uniform(-20, 20), b, -1.57 + rng.uniform(-.45, .45), 34 * tam, 13 * tam, 5)
        elif tp == 1:
            for j in range(7):
                xx, h = x + (j - 3) * 20 * tam, rng.uniform(60, 150) * tam
                t.risco([(xx * .6 + x * .4, b), (xx, b - h)], 17 * tam)
        elif tp == 2:
            for j in range(26):
                aa = -np.pi * (j + .5) / 26
                t.risco([(x, b), (x + np.cos(aa) * 105 * tam, b + np.sin(aa) * 125 * tam)], 2.6)
            for q in (.35, .55, .75, .95):
                t.risco([(x + np.cos(-np.pi * u) * 105 * tam * q, b + np.sin(-np.pi * u) * 125 * tam * q) for u in np.linspace(.02, .98, 30)], 2.4)
        else:
            t.bola(x, b, 82 * tam, 62 * tam)
        m = t.fim()
        cor = c(cores[int(rng.integers(0, 6))]) * (.62 + .38 * lim(b + 20 - Y, 0, 170))[..., None]
        if tp == 3:
            cor = cor * (.78 + .3 * lim(np.abs(torce(r2(rng, 60, 40, 2), 0, 0) - .5), 0, .2))[..., None]
        img = poe(img, m * .94, cor * .86 + c("#0b6871") * .14)
    t = Tela()
    t.perfil(y + 34)
    for x in np.concatenate([rng.uniform(0, 420, 9), rng.uniform(2360, W, 9), rng.uniform(1450, 1640, 4)]):  # algas
        h, f = rng.uniform(260, 640), rng.uniform(0, 6)
        p = [(x + 26 * np.sin(u * 5 + f) * u, 1580 - h * u) for u in np.linspace(0, 1, 40)]
        t.risco(p, 5)
        for i, (px, py) in enumerate(p[3:]):
            s, L = (1 if i % 2 else -1), 34 * (1 - i / 60)
            t.poli([(px, py), (px + s * L * .5, py - 14), (px + s * L, py - 20), (px + s * L * .55, py + 1)])
    img = poe(img, t.fim(), vert("#06444a", "#021c22", 1000, 1600))
    for _ in range(90):  # bolhas
        x0 = rng.choice([1500, 1650, 2440, 480])
        x, yb, r = x0 + rng.normal(0, 36), rng.uniform(120, 1450), rng.uniform(2, 11)
        e = np.sqrt((X[:, max(0, int(x) - 20):int(x) + 20] - x) ** 2 + (Y[max(0, int(yb) - 20):int(yb) + 20] - yb) ** 2)
        g = np.exp(-((e - r) / 1.2) ** 2) * .65 + (e < r) * .12
        v = img[max(0, int(yb) - 20):int(yb) + 20, max(0, int(x) - 20):int(x) + 20]
        v[:] = soma(v, g[..., None] * c("#d8fff6"))
    return img


def aurora(rng):
    img = ceu((0, "#04100f"), (.35, "#07211f"), (.62, "#0f3b36"), (.75, "#1c5a4e"), (1, "#1c5a4e"))
    img = estrelas(img, rng, 7000, np.broadcast_to(np.clip(1.15 - Y / 1100, 0, 1), (H, W)), .75)
    luz = np.zeros_like(img)
    calmo = 1 - .55 * np.exp(-(((X - 950) / 600) ** 2 + ((Y - 560) / 330) ** 2))
    for y0, amp, comp, f, a, b in ((960, 130, 470, 1.0, "#2dff9a", "#8b3dff"), (800, 170, 400, .7, "#5cffb0", "#e04ad0"), (600, 160, 320, .45, "#19d8a0", "#5b46ff")):
        base = y0 + (r1(rng, W, 3, 3, .42) - .5) * 2 * amp
        ray = (.30 + .9 * r1(rng, W, 26, 4, .62) ** 1.6) * (.25 + .75 * r1(rng, W, 4, 2))
        L = comp * (.55 + .8 * r1(rng, W, 14, 3))
        e = base[None, :] - Y
        i = np.where(e > 0, np.exp(-np.clip(e, 0, None) / L[None, :]), np.exp(-(e / (34 + 120 * r1(rng, W, 9, 2)[None, :])) ** 2)) * ray[None, :]
        i = cv2.GaussianBlur(i.astype(np.float32), (0, 0), sigmaX=3.5, sigmaY=5)
        t = np.clip(e / (L[None, :] * 2.1), 0, 1)[..., None]
        luz += i[..., None] * (c(a) * (1 - t) + c(b) * t) * f
    img = soma(img, (luz + borra(luz, 60) * .5) * calmo[..., None])
    img = escurece(img, .46)
    # montanhas nevadas
    lago = 1240
    for k, (a, b, neve, base, alt) in enumerate((("#174a45", "#23665a", "#7fc9b2", 1150, 330), ("#0c2f2e", "#164a43", "#a9e3cf", 1215, 300))):
        r = r1(rng, W, 5 + 3 * k, 8, .44)
        y = base - alt * r ** 1.15 * (.55 + .45 * lim(np.abs(np.arange(W) - 1100.), 250, 900))
        t = Tela()
        t.perfil(y)
        m = t.fim()
        cor = vert(a, b, base - alt, base)
        fac = torce(r2(rng, 22, 5, 6, .55), (Y - y[None, :]) * .9, 0)
        alt_ = lim(base - 60 - Y, 0, alt * .7)
        img = poe(img, m, poe(np.broadcast_to(cor, img.shape), lim(fac, .44, .50) * (.12 + .88 * alt_) * .85, c(neve)))
    t = Tela()
    for x in np.concatenate([rng.uniform(0, W, 190)]):
        q = rng.uniform(26, 74)
        pinheiro(t, x, lago + 2, q, q * .42, rng)
    img = poe(img, t.fim(), c("#06201f"))
    # lago espelhado
    dst = Y - lago
    ond = r2(rng, 30, 240, 3) - .5
    ref = cv2.remap(img, (X + ond * 26 * np.clip(dst / 150, 0, 1.6)).astype(np.float32), np.broadcast_to(lago - dst * 2.6, (H, W)).astype(np.float32).copy(), cv2.INTER_LINEAR)
    ref = cv2.GaussianBlur(ref, (0, 0), sigmaX=1.4, sigmaY=5) * .74 + c("#052220") * .2
    img = poe(img, (dst > 0).astype(np.float32) * np.ones((1, W), np.float32), ref)
    # cabana acesa e pinheiros nevados na frente
    t, j, nv = Tela(), Tela(), Tela()
    y = 1520 + (r1(rng, W, 4, 5) - .5) * 70 - 90 * np.exp(-((np.arange(W) - 1760) / 330.) ** 2)
    nv.perfil(y)
    img = poe(img, nv.fim(), vert("#b9e6d6", "#4f8f82", 1400, 1600))
    b = 1452
    t.ret(1680, b - 78, 1850, b)
    t.ret(1805, b - 172, 1826, b - 100)
    j.ret(1706, b - 52, 1738, b - 22), j.ret(1790, b - 52, 1822, b - 22)
    img = poe(img, t.fim(), c("#1c1410"))
    nv = Tela()
    nv.poli([(1655, b - 70), (1765, b - 152), (1875, b - 70), (1868, b - 60), (1765, b - 134), (1662, b - 60)])
    img = poe(img, nv.fim(), c("#cdf2e4"))
    lz = j.fim()
    img = poe(img, lz, c("#ffc766"))
    img = soma(img, (borra(lz, 12) * .8 + borra(lz, 50) * 1.6)[..., None] * c("#ff9d3c"))
    fum = np.exp(-((X - (1816 + (b - 170 - Y) * .28 + 16 * np.sin(Y / 34))) / (8 + np.clip(b - 170 - Y, 0, None) * .10)) ** 2) * lim(b - 168 - Y, 0, 10) * np.exp(-np.clip(b - 170 - Y, 0, None) / 120)
    img = poe(img, fum * .4, c("#a8d8c8"))
    t = Tela()
    for x, q in ((60, 760), (220, 520), (400, 420), (1500, 330), (1580, 420), (2010, 300), (2350, 420), (2450, 640), (2540, 820), (1940, 210)):
        pinheiro(t, x, y[min(x, W - 1)] + 16, q, q * .42, rng)
    m = t.fim()
    nevado = np.clip(m - np.roll(m, 7, 0), 0, 1)
    img = poe(img, m, vert("#0a2b28", "#041615", 800, 1560))
    return poe(img, nevado * .7, c("#bfeedd"))


def japao(rng):
    img = ceu((0, "#f7b9bd"), (.28, "#fbd9d3"), (.55, "#fff1e2"), (1, "#fde7da"))
    n = torce(r2(rng, 2, 24, 5), 0, (r2(rng, 3, 2, 3) - .5) * 80)
    img = poe(img, lim(n, .58, .84) * .7 * np.exp(-((Y - 520) / 330) ** 2), c("#fffaf5"))
    # monte Fuji
    xc, yt, b = 1580, 830, 1290
    e = np.abs(np.arange(W) - xc)
    y = yt + np.clip(e - 74, 0, None) * .62 * (1 - .00033 * np.clip(e - 74, 0, 1000)) + (r1(rng, W, 40, 4) - .5) * 9
    y = np.where(e < 74, yt + 7 * np.sin(e / 11.), y)
    t = Tela()
    t.perfil(np.minimum(y, b + 60))
    m = t.fim()
    cor = vert("#8f86ad", "#dcbfcb", yt, b)
    img = poe(img, m, cor)
    ne = r1(rng, W, 62, 4, .6)
    linha = yt + 92 + ne * 118 - e * .06
    neve = lim(linha[None, :] - Y, -3, 5) * m
    img = poe(img, neve, vert("#ffffff", "#f3e6ee", yt, yt + 210) * (1 - .10 * lim((np.arange(W) - xc)[None, :, None] * 1., 0, 200)))
    # colinas em nevoa
    for k, (a, bb, base, amp) in enumerate((("#cfa9bb", "#f6dcd6", 1150, 70), ("#a87f9c", "#e6c0c4", 1215, 70), ("#6f5177", "#b98ba0", 1285, 60))):
        yy = base + (r1(rng, W, 4 + k * 2, 6) - .5) * 2 * amp
        t = Tela()
        t.perfil(yy)
        if k:
            for x in rng.uniform(0, W, 130):
                q = rng.uniform(26, 58) * (.7 + k * .3)
                pinheiro(t, x, yy[int(x)] + 6, q, q * .5, rng)
        img = poe(img, t.fim(), vert(a, bb, base - amp, base + 120))
        img = poe(img, np.exp(-((Y - base - 70) / 40) ** 2) * .5, c("#fff1ea"))
    # lago
    lago = 1340
    dst = Y - lago
    ond = r2(rng, 26, 260, 3) - .5
    ref = cv2.remap(img, (X + ond * 34 * np.clip(dst / 130, 0, 1.4)).astype(np.float32), np.broadcast_to(lago - dst * 1.9, (H, W)).astype(np.float32).copy(), cv2.INTER_LINEAR)
    img = poe(img, (dst > 0).astype(np.float32) * np.ones((1, W), np.float32), borra(ref, 2) * .82 + c("#f3c9c9") * .16)
    # torii na agua, com reflexo
    def torii(t, x, b, h, s=1):
        P = lambda a, q: (x + a * h, b - s * q * h)
        for d in (-.34, .34):
            t.poli([P(d - .035, 0), P(d + .035, 0), P(d * .94 + .028, .86), P(d * .94 - .028, .86)])
        t.poli([P(-.44, .66), P(.44, .66), P(.44, .60), P(-.44, .60)])
        t.poli([P(-.025, .66), P(.025, .66), P(.025, .84), P(-.025, .84)])
        t.poli([P(-.60, 1.02), P(-.3, .955), P(0, .94), P(.3, .955), P(.60, 1.02), P(.56, .90), P(.3, .855), P(0, .84), P(-.3, .855), P(-.56, .90)])
    t = Tela()
    torii(t, 1500, 1440, 250, -.8)
    r = cv2.remap(t.fim(), (X + ond * 44).astype(np.float32), np.broadcast_to(Y, (H, W)).astype(np.float32).copy(), cv2.INTER_LINEAR)
    img = poe(img, borra(r, 2.2) * .42, c("#b8242c"))
    t = Tela()
    torii(t, 1500, 1440, 250)
    img = poe(img, t.fim(), vert("#d8303a", "#8f1526", 1180, 1440))
    # pagode
    t = Tela()
    x, b2 = 2330, 1480
    t.perfil(1500 + 90 * lim(np.abs(np.arange(W) - 2420.), 200, 640) + (r1(rng, W, 7, 6) - .5) * 26)
    yy, w = b2 + 20, 118
    for i in range(5):
        t.ret(x - w * .5, yy - 62, x + w * .5, yy)
        q = w * .98
        t.poli([(x - q, yy - 66), (x - q * .72, yy - 76), (x - w * .42, yy - 94), (x + w * .42, yy - 94), (x + q * .72, yy - 76), (x + q, yy - 66), (x + q * .96, yy - 56), (x, yy - 60), (x - q * .96, yy - 56)])
        yy -= 90
        w *= .86
    t.ret(x - 3, yy - 88, x + 3, yy)
    for i in range(6):
        t.bola(x, yy - 14 - i * 10, 9 - i, 3)
    img = poe(img, t.fim(), vert("#5a2f52", "#2e1530", 980, 1560))
    # cerejeira: galhos e flores
    livre = lambda x, y: (x - AX) ** 2 + (y - AY) ** 2 > 372 ** 2 and not (520 < x < 1500 and 180 < y < 1180)
    g, pts = Tela(), []

    def galho(x, y, a, L, e, n):
        for _ in range(4):
            x2, y2 = x + np.cos(a) * L / 4, y + np.sin(a) * L / 4
            if livre(x2, y2):
                g.risco([(x, y), (x2, y2)], e)
            x, y, a, e = x2, y2, a + rng.uniform(-.22, .22), e * .95
            pts.append((x, y, n))
        if n:
            for _ in range(int(rng.integers(2, 4))):
                galho(x, y, a + rng.uniform(-.75, .75), L * rng.uniform(.58, .82), e * .62, n - 1)
    galho(2620, 70, np.pi * 1.0, 330, 24, 4)
    galho(2600, 200, np.pi * .93, 190, 14, 3)
    galho(-30, 900, -.55, 260, 22, 4)
    galho(-30, 1250, -.2, 250, 18, 4)
    img = poe(img, g.fim(), c("#4a2436"))
    for cam_, tons in enumerate((("#d9708f", "#e88aa3"), ("#f3a5b8", "#f8bccb"), ("#ffd5de", "#fff0f2"))):
        f = [Tela(), Tela()]
        for x, y, n in pts:
            for _ in range((6, 4, 2)[cam_] if n < 2 else 2):
                xx, yb = x + rng.normal(0, 26), y + rng.normal(0, 22) + (12, 0, -13)[cam_]
                if not livre(xx, yb):
                    continue
                r, rot, q = rng.uniform(6, 11), rng.uniform(0, 6.28), f[int(rng.integers(0, 2))]
                for j in range(5):
                    a = rot + j * 1.2566
                    q.bola(xx + np.cos(a) * r * .62, yb + np.sin(a) * r * .62, r * .56, r * .42, ang=np.degrees(a))
        for q, k in zip(f, tons):
            img = poe(img, q.fim(), c(k))
    t = Tela()
    for _ in range(170):
        x, y = rng.uniform(300, W), rng.uniform(150, 1560)
        t.bola(x, y, rng.uniform(4, 8), rng.uniform(2, 4), ang=rng.uniform(0, 180))
    return poe(img, t.fim() * .8, c("#f191ab"))


def cumulo(img, rng, cx, cy, w, h, sombra="#a9dcd9"):
    t = Tela()
    for _ in range(90):
        u = rng.uniform(-1, 1)
        alt = h * (1 - u * u) * rng.uniform(.1, 1)
        r = rng.uniform(.07, .17) * w * (1 - .55 * abs(u))
        t.bola(cx + u * w * .5, cy - alt, r, r * .8)
    m = t.fim() * lim(cy + 8 - Y, -14, 22)
    m = borra(torce(m, (r2(rng, 40, 26, 4, .6) - .5) * 60, (r2(rng, 40, 26, 4, .6) - .5) * 50), 1.6)
    g = borra(m, 24)
    luz = np.clip(.62 + (np.roll(g, -26, 0) - np.roll(g, 26, 0)) * 1.0 + (cy - h * .45 - Y) / (h * 2.6) + (r2(rng, 26, 18, 5) - .5) * .5, 0, 1)[..., None]
    return poe(img, m, c(sombra) * (1 - luz) + c("#ffffff") * luz)


def praia(rng):
    img = ceu((0, "#27b3b8"), (.30, "#74d6cb"), (.52, "#c8f1dc"), (.62, "#fff3cf"), (1, "#fff3cf"))
    img = halo(img, AX, AY, 700, "#fff8d6", .6)
    hz = 1010
    for a in ((1660, 985, 300, 70), (2440, 1000, 520, 230), (420, 1000, 620, 250), (980, 1000, 460, 80), (2010, 1005, 460, 66)):
        img = cumulo(img, rng, *a)
    # morros de granito
    for a, b, ps in (("#8fcfc2", "#c4e6d2", ((1290, 250, 100), (1010, 330, 74), (1700, 300, 86), (2190, 380, 92))), ("#3f9c8c", "#7cc3ab", ((1600, 118, 262), (1735, 190, 112), (1450, 210, 96), (2500, 220, 190), (2330, 240, 90)))):
        y = np.full(W, hz + 20.)
        x = np.arange(W)
        for cx, w, h in ps:
            u = np.clip(np.abs(x - cx) / w, 0, 1)
            y = np.minimum(y, hz + 4 - h * np.sqrt(np.clip(1 - u ** 2.1, 0, 1)) * (1 + .06 * (r1(rng, W, 60, 3) - .5)))
        t = Tela()
        t.perfil(y)
        img = poe(img, t.fim() * (Y < hz + 4), vert(a, b, hz - 220, hz + 6))
    # mar
    n = r2(rng, 14, 190, 5, .6)
    p = np.clip((Y - hz) / 330, 0, 1)
    agua = vert("#0f9aa2", "#5fe0cb", hz, 1390) * (1 - .10 * lim(n, .4, .7)[..., None])
    agua = soma(agua, (lim(r2(rng, 70, 520, 2), .66, .9) * np.exp(-((X - AX) / (170 + 260 * p)) ** 2))[..., None] * c("#fffbe0") * .95)
    img = poe(img, (Y > hz).astype(np.float32) * np.ones((1, W), np.float32), agua)
    # areia e espuma
    y = 1392 + 44 * np.sin(np.arange(W) / 410.) + (r1(rng, W, 9, 4) - .5) * 26
    for d, k, al in ((-46, "#d8fff2", .55), (-18, "#ffffff", .95)):
        t = Tela()
        t.perfil(y + d + (r1(rng, W, 70, 4) - .5) * 20)
        esp = t.fim()
        if d == -46:
            esp = esp * lim(r2(rng, 90, 120, 4), .40, .56)
        img = poe(img, esp * al, c(k))
    t = Tela()
    t.perfil(y + 6)
    img = poe(img, t.fim(), vert("#e0b878", "#f6d79b", 1380, 1480))
    t = Tela()
    t.perfil(y + 44)
    gr = r2(rng, 420, 300, 2)
    img = poe(img, borra(t.fim(), 7), vert("#fbe3ae", "#f3c987", 1420, 1600) * (.95 + .08 * gr[..., None]))
    # veleiro
    t = Tela()
    t.poli([(1730, 1108), (1822, 1108), (1804, 1127), (1748, 1127)])
    img = poe(img, t.fim(), c("#7a3b2a"))
    t = Tela()
    t.poli([(1775, 992), (1775, 1100), (1840, 1100)]), t.poli([(1767, 1012), (1767, 1100), (1722, 1100)])
    img = poe(img, t.fim(), c("#ffffff"))
    # coqueiros
    def coqueiro(t, x, b, h, incl):
        p = [(x + incl * u ** 1.7, b - h * u) for u in np.linspace(0, 1, 30)]
        for i in range(29):
            t.risco(p[i:i + 2], h * .034 * (1 - .5 * i / 29))
        cx, cy = p[-1]
        for a in np.linspace(-3.62, .48, 10) + rng.uniform(-.12, .12, 10):
            L = min(h, 640) * rng.uniform(.44, .60)
            f = [(cx + np.cos(a) * L * u, cy + np.sin(a) * L * u * .95 + L * .50 * u ** 2.4) for u in np.linspace(0, 1, 34)]
            t.risco(f, h * .010)
            for i, (px, py) in enumerate(f[2:], 2):
                u = i / 34
                q = L * .20 * np.sin(np.pi * min(1, u * .86 + .14)) ** .8 + 3
                dx, dy = f[i][0] - f[i - 1][0], f[i][1] - f[i - 1][1]
                m = np.hypot(dx, dy) + 1e-6
                dx, dy = dx / m, dy / m
                for s in (-1, 1):
                    nx, ny = -dy * s, dx * s
                    t.poli([(px - dx * 6, py - dy * 6), (px + dx * 6, py + dy * 6), (px + dx * q * .62 + nx * q * .75, py + dy * q * .62 + ny * q * .75 + q * .35)])
        for a in (-.5, .5, 1.5):
            t.bola(cx + np.cos(a * 2) * h * .022, cy + h * .028, h * .02)
    t = Tela()
    coqueiro(t, 2540, 1660, 860, -70), coqueiro(t, 60, 1660, 980, 130), coqueiro(t, 330, 1660, 740, 70), coqueiro(t, 2440, 1660, 550, 60)
    img = poe(img, t.fim(), vert("#14695a", "#0b3f3c", 700, 1560))
    t = Tela()
    for i in range(6):
        ave(t, 1370 + i * 52, 300 + abs(i - 2) * 24, rng.uniform(12, 19))
    return poe(img, t.fim() * .9, c("#ffffff"))


def vulcao(rng):
    img = ceu((0, "#12060a"), (.30, "#2c0a10"), (.55, "#701612"), (.72, "#c8361a"), (1, "#e8582a"))
    xc, yt = 2060, 1040
    dx, dy = (r2(rng, 4, 4, 5) - .5) * 520, (r2(rng, 4, 4, 5) - .5) * 420
    f1, f2 = torce(r2(rng, 6, 6, 8, .58), dx, dy), torce(r2(rng, 9, 8, 8, .6), dy, dx)
    # coluna de cinza acesa por baixo
    larg = 210 + np.clip(yt - Y, 0, None) * .62 + 420 * lim(-Y, -520, 0)
    col = np.exp(-np.abs((X - xc + (yt - Y) * .10) / larg) ** 2.6) * lim(yt + 60 - Y, 0, 160)
    m = np.clip(col * 1.5 * lim(f1, .12, .58), 0, 1)
    calor = np.exp(-((X - xc) ** 2 + (Y - yt) ** 2) / 520 ** 2)
    bord = lim(f1 - np.roll(f1, 16, 0) + .5, .46, .56)
    cinza = c("#1b0d10") * (1 - f2[..., None]) + c("#5b2a28") * f2[..., None]
    cinza = cinza + (calor * (.45 + bord * .8))[..., None] * c("#ff6a24") + (bord * .16 * col)[..., None] * c("#ff8a4a")
    img = poe(img, m * .94, cinza)
    img = halo(img, xc, yt, 420, "#ff7a2a", .75)
    # serras escuras ao longe
    t = Tela()
    t.perfil(1190 + (r1(rng, W, 7, 7) - .5) * 170)
    img = poe(img, t.fim(), vert("#6e1a14", "#a92e18", 1080, 1330))
    # o cone
    e = np.abs(np.arange(W) - xc).astype(np.float32)
    y = yt + 430 * (1 - np.exp(-np.clip(e - 92, 0, None) / 470)) + (r1(rng, W, 34, 6, .55) - .5) * 26 * lim(e, 60, 300)
    y = np.where(e < 92, yt + 16 * np.cos(e / 92 * np.pi / 2), y)
    t = Tela()
    t.perfil(y)
    m = t.fim()
    sul = torce(r2(rng, 26, 8, 6, .58), (X - xc) * -.32 * lim(Y - yt, 0, 400), 0)
    cone = vert("#3a1010", "#160609", yt, 1520) * (.62 + .72 * sul[..., None])
    cone = cone + (np.exp(-((Y - yt) / 90) ** 2) * np.exp(-(e[None, :] / 200) ** 2))[..., None] * c("#ff5a1c") * .5
    img = poe(img, m, cone)
    # lava descendo
    t, q = Tela(), Tela()

    def rio(x, y_, w, vx, n):
        p = []
        while y_ < 1570 and w > 1.6:
            p.append((x, y_, w))
            vx = vx * .93 + rng.normal(0, .30) + np.sign(x - xc) * .035
            x, y_, w = x + vx * 5, y_ + 6, w * rng.uniform(.987, 1.006)
            if n and rng.random() < .022:
                rio(x, y_, w * .7, vx + rng.choice([-1.2, 1.2]), n - 1)
        for a, b in zip(p, p[1:]):
            t.risco([a[:2], b[:2]], a[2])
            q.risco([a[:2], b[:2]], a[2] * .42)
    for x, w, vx in ((-58, 13, -1.0), (-20, 21, -.2), (24, 17, .35), (66, 12, 1.1)):
        rio(xc + x, yt + 14, w, vx, 2)
    lv, nu = t.fim() * m, q.fim() * m
    esf = (.62 + .5 * r2(rng, 90, 90, 3))[..., None]
    img = poe(img, lv, c("#ff4a12") * esf)
    img = poe(img, nu, c("#ffd36a"))
    img = soma(img, (borra(lv, 10) * .8 + borra(lv, 44) * 1.1)[..., None] * c("#ff4a14"))
    # chao de rocha com rachaduras acesas
    yy = 1452 + (r1(rng, W, 6, 7) - .5) * 110 + 60 * np.exp(-((np.arange(W) - xc) / 420.) ** 2)
    t = Tela()
    t.perfil(yy)
    m = t.fim()
    ra = np.abs(torce(r2(rng, 15, 17, 5, .55), dx * .5, dy * .4) - .5)
    fen = np.exp(-ra * 85) * lim(Y - yy[None, :], 14, 90) * (.35 + .65 * lim(f2, .4, .7))
    solo = vert("#1c0a0c", "#0b0406", 1400, 1600) * (.7 + .7 * f2[..., None]) + fen[..., None] * c("#ff5a18") * 1.1
    img = poe(img, m, solo)
    img = soma(img, (borra(fen * m, 14) * .7)[..., None] * c("#ff4412"))
    # fagulhas
    fg = np.zeros((H, W), np.float32)
    k = 1500
    x, y2 = xc + rng.normal(0, 1, k) * (120 + rng.random(k) * 620), yt - rng.exponential(330, k) + 60
    ok = (x > 480) & (x < W - 2) & (y2 > 2) & (y2 < H - 2)
    fg[y2[ok].astype(int), x[ok].astype(int)] = rng.uniform(.3, 1, ok.sum())
    return soma(img, (borra(fg, 1.1) * 7 + borra(fg, 5) * 16)[..., None] * c("#ffab52"))


CENAS = dict(galaxia=11, floresta=22, cidade=33, cyberpunk=44, faroeste=55, mar=66, aurora=77, japao=88, praia=99, vulcao=110)


def faz(n):
    cv2.setNumThreads(3)
    rng = np.random.default_rng(CENAS[n])
    try:
        salva(n, globals()[n](rng), rng)
    except Exception:
        import traceback
        return n, traceback.format_exc()[-700:]
    return n, (A / f"{n}.webp").stat().st_size // 1024


def astros():
    """planeta gasoso e lua: os dois astros que pedem textura"""
    n, rng = 760, np.random.default_rng(5)
    yy, xx = np.mgrid[0:n, 0:n].astype(np.float32)
    u, v = (xx - n / 2) / (n / 2 - 4), (yy - n / 2) / (n / 2 - 4)
    r = np.sqrt(u * u + v * v)
    z = np.sqrt(np.clip(1 - r * r, 0, 1))
    al = np.clip((1 - r) * (n / 2 - 4) + .5, 0, 1)

    def rd(fx, fy, o, g=.55):
        t, a = np.zeros((n, n), np.float32), 1.
        for _ in range(o):
            t += a * cv2.resize(rng.random((fy + 2, fx + 2)).astype(np.float32), (n, n), interpolation=cv2.INTER_CUBIC)
            a, fx, fy = a * g, fx * 2, fy * 2
        return (t - t.min()) / (t.max() - t.min())
    luz = np.clip(-u * .42 - v * .40 + z * .92, 0, 1)
    vv = (v * .97 + u * .20) + (rd(4, 9, 6) - .5) * .13
    fx = np.interp(vv.ravel(), np.linspace(-1.3, 1.3, 400), r1(rng, 400, 15, 4, .6)).reshape(n, n)
    a = np.stack([np.interp(fx.ravel(), [0, .3, .55, .8, 1], [c(h)[k] for h in ("#e99a6b", "#f7bf8c", "#ffdcb0", "#ffe9cb", "#f4b184")]).reshape(n, n) for k in range(3)], 2)
    img = a * (.52 + .55 * luz)[..., None] + (np.clip(r - .8, 0, 1) * 1.6)[..., None] * c("#ff7fa6") * .5
    Image.fromarray((np.clip(np.dstack([img, al]), 0, 1) * 255).astype(np.uint8), "RGBA").save(A / "planeta.webp", quality=88)
    mm = lim(rd(3, 3, 6), .46, .66)
    img = c("#f2fff8") * (1 - .16 * mm[..., None]) * (.80 + .24 * luz)[..., None]
    for _ in range(46):
        x, y, q = rng.uniform(-.9, .9), rng.uniform(-.9, .9), rng.uniform(.015, .07)
        d = np.sqrt((u - x) ** 2 + (v - y) ** 2) / q
        img = img * (1 - .06 * (d < 1))[..., None] + (np.exp(-((d - 1.05) / .13) ** 2) * .07)[..., None]
    Image.fromarray((np.clip(np.dstack([img, al]), 0, 1) * 255).astype(np.uint8), "RGBA").save(A / "lua.webp", quality=88)


if __name__ == "__main__":
    A.mkdir(exist_ok=True)
    alvo = sys.argv[1:] or list(CENAS) + ["astros"]
    if "astros" in alvo:
        astros()
    with Pool(4) as p:
        for r in p.imap_unordered(faz, [a for a in alvo if a != "astros"]):
            print(*r, "KB", flush=True)
