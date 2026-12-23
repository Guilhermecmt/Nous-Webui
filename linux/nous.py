#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
O comando 'nous' no Linux.

  nous                 Nous Code no terminal, na pasta atual (nous --ajuda mostra as opcoes dele)
  nous iniciar         liga o Nous e abre a janela
  nous parar           encerra tudo e libera a memoria
  nous status          o que esta' no ar
  nous atualizar       procura e instala a versao nova
  nous voz             ativa a voz em portugues
  nous code            abre o Nous Code numa janela
  nous desinstalar     remove o Nous (seus dados ficam)
  nous comandos        esta lista
"""
import os
import shutil
import sys

import comum as c


def _code_no_terminal(argv):
    import ligar
    node = ligar.achar_node()
    cli = c.APP / "code" / "cli.ts"
    if not node or not (c.APP / "code" / "node_modules").is_dir():
        print("O Nous Code não está instalado. Rode o instalar.sh de novo, com internet.", file=sys.stderr)
        return 1
    os.execve(node, [node, "--disable-warning=ExperimentalWarning", str(cli), *argv], c.ambiente())


def _code_janela():
    import janela
    import ligar
    ligar.iniciar(abrir=False)
    for _ in range(60):
        if c.responde("http://127.0.0.1:8998/health"):
            janela.abrir("http://127.0.0.1:8998/")
            return 0
        import time
        time.sleep(0.5)
    janela.avisar("Nous Code", "O Nous Code não abriu. O motivo está em %s" % (c.LOGS / "code.log"), True)
    return 1


def _atualizar(argv):
    import atualizar
    if "--aplicar-ja" in argv:
        return atualizar.aplicar()
    if "--procurar" in argv:
        atualizar.procurar("--forcar" in argv)
        atualizar.modelos("--forcar" in argv)
        return 0
    if "--aplicar" not in argv:
        atualizar.procurar(True)
        e = c.ler_json(atualizar.ESTADO) or {}
        if e.get("erro"):
            print(e["erro"])
            return 1
        if not e.get("disponivel"):
            print("O Nous já está na versão mais nova (%s)." % c.versao(c.DESTINO))
            return 0
    # o app inteiro vai ser trocado: quem troca roda de uma copia, fora dele
    copia = c.BASE / "atualizador"
    shutil.rmtree(copia, ignore_errors=True)
    shutil.copytree(c.APP / "linux", copia / "linux", ignore=shutil.ignore_patterns("__pycache__", "testes"))
    env = dict(os.environ, NOUS_APP_DIR=str(c.DESTINO))
    py = str(c.RUNTIME / "python3")
    os.execve(py, [py, str(copia / "linux" / "nous.py"), "atualizar", "--aplicar-ja"], env)


def main(argv):
    acao, resto = (argv[0] if argv else ""), argv[1:]
    try:
        if acao == "iniciar":
            import ligar
            return ligar.iniciar()
        if acao == "parar":
            import ligar
            r = ligar.parar(quieto="--avisar" in resto)
            if "--avisar" in resto:
                import janela
                janela.avisar("Nous", "Não consegui encerrar tudo." if r else "Nous encerrado.", bool(r))
            return r
        if acao == "status":
            import ligar
            return ligar.estado()
        if acao == "atualizar":
            return _atualizar(resto)
        if acao == "voz":
            import voz
            voz.instalar()
            return 0
        if acao == "code":
            return _code_janela()
        if acao == "desinstalar":
            import desinstalar
            return desinstalar.principal(resto)
        if acao == "instalar":
            import instalar
            return instalar.principal(resto)
        if acao == "comandos":
            print(__doc__.strip())
            return 0
        return _code_no_terminal(argv)
    except c.Falha as e:
        print("\nerro: %s" % e, file=sys.stderr)
        if acao == "instalar":
            print("Nada do que já estava no computador foi apagado. Corrija o item acima e rode de novo.", file=sys.stderr)
        return 1
    except KeyboardInterrupt:
        print("\nInterrompido.", file=sys.stderr)
        return 130


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
