#!/usr/bin/env bash
# Installs the keepers as systemd services: harvest, jackpot, and shifts and reactor once their addresses are set.
set -euo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
VENV="$DIR/.cache/venv"
PYTHON="$VENV/bin/python"
USER_NAME="$(whoami)"

[[ -f "$DIR/config.json" ]] || { echo "Missing $DIR/config.json (copy config.example.json)."; exit 1; }
[[ -f "$DIR/.env" ]] || { echo "Missing $DIR/.env (copy .env.example)."; exit 1; }

# Own Python environment, so the system's packages are never touched.
mkdir -p "$DIR/.cache"
[[ -x "$PYTHON" ]] || python3 -m venv "$VENV"
"$PYTHON" -m pip install --quiet --upgrade pip
"$PYTHON" -m pip install --quiet -r "$DIR/requirements.txt"

echo "Status check (read only):"
"$PYTHON" "$DIR/harvest.py" status
"$PYTHON" "$DIR/jackpot.py" status
SHIFTS=""
if grep -q '"scheduler": "0x' "$DIR/config.json"; then
    "$PYTHON" "$DIR/shifts.py" status
    SHIFTS=glowing-shifts
fi
REACTOR=""
if grep -q '"reactor_bonds": "0x' "$DIR/config.json"; then
    "$PYTHON" "$DIR/reactor.py" status
    REACTOR=glowing-reactor
fi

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
[[ -n "$SHIFTS" ]] && install_service glowing-shifts shifts.py "Glowing Futures scheduled shifts keeper"
[[ -n "$REACTOR" ]] && install_service glowing-reactor reactor.py "Glowing Futures reactor bonds price keeper"

sudo systemctl daemon-reload
sudo systemctl enable --now glowing-harvest glowing-jackpot $SHIFTS $REACTOR
echo "Running. Logs: journalctl -u glowing-harvest -f / journalctl -u glowing-jackpot -f${SHIFTS:+ / journalctl -u glowing-shifts -f}${REACTOR:+ / journalctl -u glowing-reactor -f} (also in $DIR/.cache/)"
