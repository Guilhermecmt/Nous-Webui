# -*- coding: utf-8 -*-
"""Nous no Linux - desinstalador. As conversas e os arquivos (NousData) so' saem com --apagar-dados."""
import argparse
import os
import shutil

import comum as c
import instalar


def principal(argv):
    ap = argparse.ArgumentParser(prog="nous desinstalar")
    ap.add_argument("--apagar-dados", action="store_true", help="apaga também conversas, memórias, senhas e modelos (NousData)")
    ap.add_argument("--sim", action="store_true", help="não pede confirmação")
    a = ap.parse_args(argv)
    print("Vou remover o Nous de %s." % c.BASE)
    print("Seus dados em %s %s." % (c.DADOS, "TAMBÉM SERÃO APAGADOS, sem volta" if a.apagar_dados else "ficam onde estão"))
    if not a.sim:
        chave = "apagar" if a.apagar_dados else "sim"
        if instalar.perguntar("Para continuar, digite %s: " % chave).lower() != chave:
            print("Nada foi removido.")
            return 1
    if c.encerrar(c.processos_do_nous()):
        print("Não consegui fechar o Nous; feche a janela e tente de novo.")
        return 1
    if (c.DADOS / "celular" / "firewall-ufw").exists() and shutil.which("ufw"):
        print("O acesso pelo celular deixou uma regra no firewall. Para tirar: sudo ufw delete allow 8999/tcp")
    for n in ("nous.desktop", "nous-parar.desktop", "nous-code.desktop"):
        _tirar(instalar.APLICATIVOS / n)
    _tirar(instalar.ICONES / "nous-ia.png")
    if instalar.COMANDO.is_symlink() and os.readlink(instalar.COMANDO) == str(instalar.COMANDO_REAL):
        _tirar(instalar.COMANDO)
    # so' o que o Nous criou: se NOUS_BASE apontar para uma pasta com outras coisas, elas ficam
    for n in ("app", "venv", "venv.antes", "cache-uv", "baixado", "copias", "atualizador", "janela"):
        shutil.rmtree(c.BASE / n, ignore_errors=True)
    if (c.VENV / "nous-pronto.txt").exists():
        shutil.rmtree(c.VENV, ignore_errors=True)
    for n in ("nous", "trocando.json", "ligando.json", "ligando.trava", "atualizando.trava"):
        _tirar(c.BASE / n)
    try:
        c.BASE.rmdir()
    except OSError:
        pass
    if a.apagar_dados:
        shutil.rmtree(c.DADOS, ignore_errors=True)
    print("Nous removido." + ("" if a.apagar_dados else " Para apagar também os dados, exclua a pasta %s." % c.DADOS))
    print("Sua pasta Nous em Documentos não foi tocada.")
    return 0


def _tirar(p):
    try:
        p.unlink()
    except OSError:
        pass
