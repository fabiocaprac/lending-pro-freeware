#!/bin/sh
# Start one isolated Prazo Certo instance.
# Set PH_LENDING_DATA_DIR, PH_LENDING_BIND and PH_LENDING_PORT as needed.
set -eu
cd "$(dirname "$0")/.."
exec python3 instance_server.py "$@"
