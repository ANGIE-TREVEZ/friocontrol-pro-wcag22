#!/usr/bin/env bash
# Inicia el servidor local (puerto 8080) y el túnel de ngrok en segundo plano,
# de forma que sigan activos aunque se cierre esta terminal.
# Requisito previo (una sola vez): ngrok config add-authtoken SU_TOKEN
# Dominio fijo (opcional, recomendado): NGROK_DOMAIN=su-dominio.ngrok-free.app
# Uso:  bash scripts/desplegar.sh          → iniciar
#       NGROK_DOMAIN=su-dominio.ngrok-free.app bash scripts/desplegar.sh
#       bash scripts/desplegar.sh detener  → detener ambos procesos
set -euo pipefail
cd "$(dirname "$0")/.."
NGROK="${NGROK:-$(command -v ngrok || echo "$HOME/.local/bin/ngrok")}"
LOGS="${XDG_STATE_HOME:-$HOME/.local/state}/friocontrol-pro"
mkdir -p "$LOGS"

if [[ "${1:-}" == "detener" ]]; then
  pkill -f "node scripts/serve.js" && echo "Servidor detenido." || echo "El servidor no estaba activo."
  pkill -f "ngrok http 8080" && echo "Túnel detenido." || echo "El túnel no estaba activo."
  exit 0
fi

"$NGROK" config check >/dev/null 2>&1 || { echo "ngrok no tiene authtoken. Ejecute: $NGROK config add-authtoken SU_TOKEN"; exit 1; }

if ! curl -s -o /dev/null http://127.0.0.1:8080/; then
  setsid nohup node scripts/serve.js >"$LOGS/servidor.log" 2>&1 < /dev/null &
  sleep 1
fi
curl -s -o /dev/null -w "Servidor local: HTTP %{http_code} en http://127.0.0.1:8080/\n" http://127.0.0.1:8080/

if ! curl -s http://127.0.0.1:4040/api/tunnels >/dev/null 2>&1; then
  EXTRA=()
  [[ -n "${NGROK_DOMAIN:-}" ]] && EXTRA=(--url="https://${NGROK_DOMAIN}")
  setsid nohup "$NGROK" http 8080 "${EXTRA[@]}" --log=stdout >"$LOGS/ngrok.log" 2>&1 < /dev/null &
fi
for _ in $(seq 1 20); do
  URL=$( (curl -s http://127.0.0.1:4040/api/tunnels || true) | node -e 'let d="";process.stdin.on("data",c=>d+=c).on("end",()=>{try{const t=JSON.parse(d).tunnels.find(t=>t.public_url.startsWith("https"));console.log(t?t.public_url:"")}catch{console.log("")}})' || true)
  [[ -n "$URL" ]] && break
  sleep 1
done
[[ -n "${URL:-}" ]] || { echo "No se obtuvo la URL de ngrok. Revise $LOGS/ngrok.log"; exit 1; }
echo "URL pública: $URL"
echo "Registros en: $LOGS"
echo "Mantenga el equipo encendido y conectado mientras dure la evaluación."
