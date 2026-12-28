#!/usr/bin/env bash
# Regenera los PNG de images/ a partir de docs/src/*.html (requiere Google Chrome).
set -euo pipefail
cd "$(dirname "$0")/src"

shot() { # nombre ancho alto [extra...]
  google-chrome --headless --no-sandbox --disable-gpu --hide-scrollbars \
    --window-size="$2,$3" "${@:4}" --screenshot="../../images/$1.png" "file://$PWD/$1.html"
}

shot icon 256 256 --default-background-color=00000000
shot usage-menu 1000 560
shot usage-results 1000 470
shot install 1000 330
