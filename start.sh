#!/bin/sh

# Un volume peut masquer les dossiers et droits préparés dans l'image
mkdir -p /app/data/photo /app/data/traineddata
touch /app/data/token.txt
chown -R node:node /app/data

# Lance NestJS et nginx ; si l'un s'arrête, le conteneur s'arrête
su-exec node node dist/main.js &
API_PID=$!

nginx -g 'daemon off;' &
NGINX_PID=$!

echo "Open-cook-book is starting..."

stop() {
    kill "$API_PID" "$NGINX_PID" 2>/dev/null
    wait
}
trap 'stop; exit 0' TERM INT

wait -n
stop
exit 1