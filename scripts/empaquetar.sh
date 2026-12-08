#!/usr/bin/env bash
# Crea el ZIP de entrega a partir del último commit (sin node_modules,
# resultados temporales ni secretos: solo archivos versionados).
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p entregables
git archive --format=zip --prefix=friocontrol-pro-wcag22/ -o entregables/friocontrol-pro-wcag22.zip HEAD
ls -lh entregables/friocontrol-pro-wcag22.zip
