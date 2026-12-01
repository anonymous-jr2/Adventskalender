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
  echo "⚠️  In $quelle steht noch Platzhalter-Text. Abbruch."; exit 1
fi

mkdir -p tage
rm -rf "$ziel"
cp -r "$quelle" "$ziel"
git add "$ziel"
git commit -m "Türchen $tag" > /dev/null
git push
echo "✅ Türchen $tag ist online (GitHub Pages braucht 1–2 Minuten)."
