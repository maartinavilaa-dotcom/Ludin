#!/usr/bin/env bash
# Ejecuta todas las pruebas de la fase 0 y guarda el resultado en tests/results/phase0-results.txt
# Requisitos: node ≥18 con playwright (+ chromium), `npm ci` (esbuild fijado en package-lock.json), python3 (jsonschema opcional), git.
cd "$(dirname "$0")/.." || exit 1
OUT=tests/results/phase0-results.txt; mkdir -p tests/results; status=0
{
echo "# Mon Français · resultados (F0 + F1·D1–D3) (app $(grep -oE "APP_VERSION=[\"'][0-9.]+" index.html | grep -oE '[0-9.]+$'))"
echo "commit: $(git rev-parse --short HEAD)$(git diff --quiet HEAD -- index.html || echo ' (index.html con cambios sin confirmar)')"
echo "index.html sha256: $(sha256sum index.html | cut -c1-16)…"
echo "node $(node -v) · playwright $(node -p "require('playwright/package.json').version" 2>/dev/null) · chromium $(node -e "require('playwright').chromium.launch().then(async b=>{console.log(b.version());await b.close()})") · $(python3 --version) · jsonschema $(python3 -c 'import importlib.metadata as m;print(m.version("jsonschema"))' 2>/dev/null || echo 'no instalado')"
echo
echo "== build --check (D1–D3: linaje exacto de la 1.1.2, determinismo, tamaño, index.html = dist, cambios declarados)"; node build/build.mjs --check || status=1; echo
for t in d1-golden d2-persistence d3-quarantine ai01-persistence ai01b-reopen b11-restore r-reset phase0-backup-export phase0-compat diagnosis-ui engine-exhaustive; do
  echo "== $t"; node tests/$t.test.js 2>&1 | grep -E "^(PASS|FAIL|KNOWN|GONE)|PASS$|^errors|^bad|^undef|scrollWidth|sw " ; [ "${PIPESTATUS[0]}" = 0 ] || status=1; echo
done
for f in samples/backup-sample-anon-v1.1.2.json samples/backup-sample-anon-v1.1.1.json samples/backup-sample-anon-v1.1.0.json; do
  echo "== verify_backup.py · $f"; python3 -I tests/verify_backup.py "$f" || status=1; echo
done
echo "== regeneración del ejemplo (debe ser idéntica byte a byte)"
cp samples/backup-sample-anon-v1.1.2.json /tmp/mf-sample-prev.json && node tests/make-sample.js >/dev/null && cmp -s samples/backup-sample-anon-v1.1.2.json /tmp/mf-sample-prev.json && echo "PASS regeneración idéntica" || { echo "FAIL regeneración distinta"; status=1; }
echo; echo "RESULTADO GLOBAL: $([ $status = 0 ] && echo OK || echo FALLOS)"
} 2>&1 | tee "$OUT"
exit $status
