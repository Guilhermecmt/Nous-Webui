# -*- coding: utf-8 -*-
"""Nous no Linux - voz em portugues (Piper), em NousData/voice. O mesmo que voice/install-voice.ps1."""
import os
import shutil
import tempfile
from pathlib import Path

import comum as c
import ligar
import pecas

VOZ = "pt_BR-faber-medium"
PIPER = "https://github.com/rhasspy/piper/releases/download/2023.11.14-2/piper_linux_%s.tar.gz"
# v1.0.0 e nao main: a voz publicada depois usa fonemas que este Piper nao entende, e ele aborta
VOZES = "https://huggingface.co/rhasspy/piper-voices/resolve/v1.0.0/pt/pt_BR/faber/medium/"
# o Piper nao publica SHA256: estes foram calculados dos arquivos da propria release
SHA_PIPER = {
    "x86_64": "a50cb45f355b7af1f6d758c1b360717877ba0a398cc8cbe6d2a7a3a26e225992",
    "aarch64": "fea0fd2d87c54dbc7078d0f878289f404bd4d6eea6e7444a77835d1537ab88eb",
}
SHA_VOZ = {
    VOZ + ".onnx": "858555e3a064209c57088fe6bd70c4c3dc54d03eaa00c45d5ecaf43a33f95aa7",
    VOZ + ".onnx.json": "7e694de195ae3fc36dd732c445eb04fb49b649854893cb5506b978f0d50a1d6f",
}


def pronta():
    d = c.DADOS / "voice"
    return all((d / n).is_file() for n in ("piper", VOZ + ".onnx", VOZ + ".onnx.json"))


def instalar():
    a = pecas.arq()
    if a not in SHA_PIPER:
        raise c.Falha("não há voz pronta para este processador (%s)." % a)
    env = c.ambiente()
    if not pronta():
        dest = c.DADOS / "voice"
        dest.mkdir(parents=True, exist_ok=True)
        tmp = Path(tempfile.mkdtemp(dir=str(c.DADOS), prefix="voz.tmp"))
        try:
            print("Baixando o Piper...", flush=True)
            pecas.extrair(c.baixar(PIPER % a, tmp / "piper.tar.gz", SHA_PIPER[a], pecas.progresso("Piper")), tmp / "x")
            for n in (VOZ + ".onnx", VOZ + ".onnx.json"):
                print("Baixando a voz (%s)..." % n, flush=True)
                c.baixar(VOZES + n, tmp / "x" / "piper" / n, SHA_VOZ[n], pecas.progresso("voz"))
            for f in (tmp / "x" / "piper").iterdir():
                alvo = dest / f.name
                if alvo.is_dir() and not alvo.is_symlink():
                    shutil.rmtree(alvo)
                os.replace(f, alvo)
        finally:
            shutil.rmtree(tmp, ignore_errors=True)
    ligar.rodar_py("voice/register_voice.py", "--data-dir", str(c.DADOS), env=env)
    ligar.ligar_servico("voz", 8994, "voice/nous_tts_server.py", ("--data-dir", str(c.DADOS)), env)
    print("Voz ativada. Recarregue a página do Nous para usar.", flush=True)
