#!/usr/bin/env bash
# Stop and remove the "ivx" container and the "ivx-train" image, rebuild, and run again.
# The data lives in /home/mauiroma/ivx-data and is NOT touched.
#
# Usage: ADMIN_PASSWORD=your-password scripts/rebuild.sh
set -euo pipefail
cd "$(dirname "$0")/.."

: "${ADMIN_PASSWORD:?Set ADMIN_PASSWORD, e.g. ADMIN_PASSWORD=... scripts/rebuild.sh}"

docker stop ivx 2>/dev/null || true
docker rm ivx 2>/dev/null || true
docker rmi ivx-train 2>/dev/null || true

docker build -t ivx-train .

docker run -d --name ivx --restart unless-stopped \
  -p 127.0.0.1:3000:3000 \
  -e ADMIN_PASSWORD="$ADMIN_PASSWORD" \
  -v /home/mauiroma/ivx-data:/app/data \
  ivx-train

docker ps --filter name=ivx
