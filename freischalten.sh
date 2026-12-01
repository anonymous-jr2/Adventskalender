#!/usr/bin/env bash
# Schaltet ein Türchen frei: kopiert entwuerfe/NN nach tage/NN und lädt es hoch.
#   ./freischalten.sh        → heutiges Türchen
#   ./freischalten.sh 7      → Türchen 7
set -euo pipefail
cd "$(dirname "$0")"

tag=$(printf '%02d' "$((10#${1:-$(date +%d)}))")
quelle="entwuerfe/$tag"
ziel="tage/$tag"

[ -f "$quelle/inhalt.json" ] || { echo "❌ $quelle/inhalt.json gibt es nicht."; exit 1; }
python3 -m json.tool "$quelle/inhalt.json" > /dev/null || { echo "❌ inhalt.json hat einen Fehler (siehe oben)."; exit 1; }
if grep -q "HIER KOMMT" "$quelle/inhalt.json"; then
  echo "⚠️  In $quelle steht noch Platzhalter-Text:"
  grep -n "HIER KOMMT" "$quelle/inhalt.json"
  exit 1
fi
# Fehlen Fotos, Videos oder Audios, auf die inhalt.json verweist?
python3 - "$quelle" <<'PY' || exit 1
import json, os, sys
ordner = sys.argv[1]
fehlt = []
def pruefe(x):
    if isinstance(x, dict):
        for k in ("src", "poster"):
            v = x.get(k)
            if isinstance(v, str) and not v.startswith(("http:", "https:", "//", "data:")) \
                    and not os.path.exists(os.path.join(ordner, v)):
                fehlt.append(v)
        for v in x.values(): pruefe(v)
    elif isinstance(x, list):
        for v in x: pruefe(v)
pruefe(json.load(open(os.path.join(ordner, "inhalt.json"), encoding="utf-8")))
if fehlt:
    print(f"❌ In {ordner} fehlen Dateien: " + ", ".join(fehlt))
    sys.exit(1)
PY

mkdir -p tage
rm -rf "$ziel"
cp -r "$quelle" "$ziel"
git add "$ziel"
git commit -m "Türchen $tag" > /dev/null
git push
echo "✅ Türchen $tag ist online (GitHub Pages braucht 1–2 Minuten)."
