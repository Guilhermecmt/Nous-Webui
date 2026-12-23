#!/usr/bin/env bash
# Nous no Linux - instalador. Nao pede senha de administrador; tudo fica na sua pasta.
#   ./instalar.sh                 na pasta do Nous baixada
#   ./instalar.sh --help          opcoes
# Tambem funciona por  curl -fsSL .../instalar.sh | bash  (ai' baixa a ultima versao publicada; sem nenhuma, o RAMO).
# Aqui so' se prepara o Python portatil; o resto e' do linux/instalar.py.
set -euo pipefail

UV_VERSAO=0.14.0
UV_SHA_x86_64=5ef099434875a9c9178db4c6d058b829f9b0619aaf9258ee38dec848acc216b9
UV_SHA_aarch64=8c02faed8eca1fba99194a9ee56c4795ff78d894bb28559cc2898257d7a88fef
RELEASES=https://github.com/Guilhermecmt/Nous-Webui/releases
RAMO=main           # de onde vem o Nous enquanto nao ha' versao publicada

erro() { printf '\nerro: %s\n' "$*" >&2; exit 1; }

baixar() { # url destino
  if command -v curl >/dev/null; then curl -fsSL --proto '=https' --retry 3 -o "$2" "$1"
  else wget -q --https-only --tries=3 -O "$2" "$1"; fi
}

# tudo dentro de uma funcao: por "curl | bash", um download cortado nao executa metade do script
principal() {
  [ "$(uname -s)" = Linux ] || erro "este instalador é para Linux. No Windows use o instalar.bat."
  [ "$(id -u)" != 0 ] || erro "não use sudo: o Nous se instala na sua pasta, como você."
  local arq sha
  arq=$(uname -m)
  case "$arq" in
    x86_64|amd64) arq=x86_64; sha=$UV_SHA_x86_64 ;;
    aarch64|arm64) arq=aarch64; sha=$UV_SHA_aarch64 ;;
    *) erro "este processador ($arq) não é compatível; é preciso um PC de 64 bits (x86_64 ou ARM64)." ;;
  esac
  if ldd --version 2>&1 | grep -qi musl; then
    erro "esta distribuição usa a musl (ex.: Alpine); o Nous precisa de uma com glibc, como Ubuntu, Debian, Mint ou Fedora."
  fi
  command -v curl >/dev/null || command -v wget >/dev/null || erro "falta o curl. Instale com: sudo apt install curl  (no Fedora: sudo dnf install curl)"
  for p in tar gzip sha256sum; do command -v "$p" >/dev/null || erro "falta o programa '$p' neste sistema."; done

  local base rt
  case "${XDG_DATA_HOME:-}" in /*) base=$XDG_DATA_HOME/nous ;; *) base=$HOME/.local/share/nous ;; esac
  base=${NOUS_BASE:-$base}
  rt=$base/app/runtime
  mkdir -p "$rt/uv"
  tmp=$(mktemp -d "$base/preparo.XXXXXX")
  trap 'rm -rf "$tmp"' EXIT

  echo "Preparando o instalador do Nous..."
  if [ "$("$rt/uv/uv" --version 2>/dev/null | cut -d' ' -f2)" != "$UV_VERSAO" ]; then
    baixar "https://github.com/astral-sh/uv/releases/download/$UV_VERSAO/uv-$arq-unknown-linux-gnu.tar.gz" "$tmp/uv.tar.gz" \
      || erro "não consegui baixar o uv. Veja a internet e tente de novo."
    echo "$sha  $tmp/uv.tar.gz" | sha256sum -c --status || erro "o uv baixado não confere com o SHA256 esperado; descartado."
    tar -xzf "$tmp/uv.tar.gz" -C "$tmp"
    mv -f "$tmp/uv-$arq-unknown-linux-gnu/uv" "$rt/uv/uv"
  fi
  export UV_PYTHON_INSTALL_DIR=$rt/python UV_NO_CONFIG=1
  "$rt/uv/uv" python install --quiet --no-bin 3.11 || erro "não consegui baixar o Python 3.11. Veja a internet e tente de novo."
  ln -sfn "$("$rt/uv/uv" python find --managed-python --no-project 3.11)" "$rt/python3"

  local aqui="" versao
  if [ -n "${BASH_SOURCE[0]:-}" ] && [ -f "${BASH_SOURCE[0]}" ]; then aqui=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd); fi
  if [ -z "$aqui" ] || [ ! -f "$aqui/linux/nous.py" ]; then
    echo "Baixando a última versão do Nous..."
    # /releases/latest leva para /releases/tag/vX.Y.Z: dali sai o nome do pacote
    versao=$("$rt/python3" -I -c 'import sys,urllib.request as u; print(u.urlopen(sys.argv[1], timeout=30).url.rsplit("/v", 1)[-1])' "$RELEASES/latest" 2>/dev/null || true)
    if [[ "$versao" =~ ^[0-9]+(\.[0-9]+)+$ ]]; then
      baixar "$RELEASES/download/v$versao/Nous-$versao.zip" "$tmp/Nous.zip" \
        && baixar "$RELEASES/download/v$versao/Nous-$versao.zip.sha256" "$tmp/Nous.zip.sha256" \
        || erro "não consegui baixar o Nous. Veja a internet e tente de novo."
      echo "$(grep -oiE '[0-9a-f]{64}' "$tmp/Nous.zip.sha256" | head -1)  $tmp/Nous.zip" | sha256sum -c --status \
        || erro "o pacote baixado não confere com o SHA256 publicado; descartado."
    else
      baixar "${RELEASES%/releases}/archive/refs/heads/$RAMO.zip" "$tmp/Nous.zip" \
        || erro "não consegui baixar o Nous. Veja a internet e tente de novo."
    fi
    "$rt/python3" -I -m zipfile -e "$tmp/Nous.zip" "$tmp/nous"
    aqui=$tmp/nous
    # o zip do ramo vem dentro de uma pasta
    [ -f "$aqui/linux/nous.py" ] || { aqui=$(echo "$tmp"/nous/*/); aqui=${aqui%/}; }
    [ -f "$aqui/linux/nous.py" ] || erro "o pacote baixado está incompleto."
  fi
  "$rt/python3" "$aqui/linux/nous.py" instalar "$@"
}

principal "$@"
