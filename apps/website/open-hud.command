#!/bin/sh
# Shows the HUD with the dust lessons on this computer only. Close the window to stop.
cd "$(dirname "$0")/public" || exit 1
(sleep 1; open "http://localhost:8787/ru/#v-neural-networks") &
exec python3 -m http.server 8787 --bind 127.0.0.1
