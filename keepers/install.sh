#!/usr/bin/env bash
# Installs the harvest and jackpot keepers as systemd services.
set -euo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PYTHON="$(command -v python3)"
USER_NAME="$(whoami)"

[[ -f "$DIR/config.json" ]] || { echo "Missing $DIR/config.json (copy config.example.json)."; exit 1; }
[[ -f "$DIR/.env" ]] || { echo "Missing $DIR/.env (copy .env.example)."; exit 1; }

"$PYTHON" -m pip install --user --quiet -r "$DIR/requirements.txt"

install_service() {
    local name="$1" script="$2" description="$3"
    sudo tee "/etc/systemd/system/$name.service" >/dev/null <<UNIT
[Unit]
Description=$description
After=network-online.target
Wants=network-online.target

[Service]
User=$USER_NAME
WorkingDirectory=$DIR
ExecStart=$PYTHON $DIR/$script run
Restart=always
RestartSec=15

[Install]
WantedBy=multi-user.target
UNIT
}

install_service glowing-harvest harvest.py "Glowing Futures pension harvest keeper"
install_service glowing-jackpot jackpot.py "Glowing Futures jackpot keeper"

sudo systemctl daemon-reload
sudo systemctl enable --now glowing-harvest glowing-jackpot
echo "Running. Logs: journalctl -u glowing-harvest -f / journalctl -u glowing-jackpot -f"
