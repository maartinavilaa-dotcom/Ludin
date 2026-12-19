#!/usr/bin/env bash
# Ejecuta todas las pruebas (F0 + F1·D1–D5, D8, D9, D11 + F2 Crystal) y guarda el resultado en tests/results/phase0-results.txt
# Requisitos: node ≥18 con playwright (+ chromium), `npm ci` (esbuild fijado en package-lock.json), python3 (jsonschema opcional), git.
cd "$(dirname "$0")/.." || exit 1
OUT=tests/results/phase0-results.txt; mkdir -p tests/results; status=0
{
echo "# Mon Français · resultados (F0 + F1·D1–D5, D8, D9, D11 + F2 Crystal) (app $(grep -oE "APP_VERSION=[\"'][0-9.]+" index.html | grep -oE '[0-9.]+$'))"
echo "commit: $(git rev-parse --short HEAD)$(git diff --quiet HEAD -- index.html || echo ' (index.html con cambios sin confirmar)')"
echo "index.html sha256: $(sha256sum index.html | cut -c1-16)…"
echo "node $(node -v) · playwright $(node -p "require('playwright/package.json').version" 2>/dev/null) · chromium $(node -e "require('playwright').chromium.launch().then(async b=>{console.log(b.version());await b.close()})") · $(python3 --version) · jsonschema $(python3 -c 'import importlib.metadata as m;print(m.version("jsonschema"))' 2>/dev/null || echo 'no instalado')"
echo
echo "== build --check (linaje exacto de la 1.1.2, determinismo, presupuesto de tamaño, index.html = dist, sin recursos externos nuevos, cambios declarados)"; node build/build.mjs --check || status=1; echo
for t in d1-golden d2-persistence d3-quarantine d45-catalog-migration d8911-pedagogy f2-crystal perf-budget ai01-persistence ai01b-reopen b11-restore r-reset r08-storage b12-continuity b12-draft phase0-backup-export phase0-compat diagnosis-ui engine-exhaustive; do
  echo "== $t"; node tests/$t.test.js 2>&1 | grep -E "^(PASS|FAIL|KNOWN|GONE|INFO)|PASS$|^errors|^bad|^undef|scrollWidth|sw " ; [ "${PIPESTATUS[0]}" = 0 ] || status=1; echo
done
for f in samples/backup-sample-anon-v1.2.0.json samples/backup-sample-anon-v1.1.2.json samples/backup-sample-anon-v1.1.1.json samples/backup-sample-anon-v1.1.0.json; do
  echo "== verify_backup.py · $f"; python3 -I tests/verify_backup.py "$f" || status=1; echo
done
echo "== regeneración de los ejemplos (deben ser idénticos byte a byte)"
V112=$(mktemp --suffix=.html); git show 5de0ba8:mon-francais/index.html > "$V112"
for pair in "1.1.2:$V112" "1.2.0:index.html"; do v=${pair%%:*}; f=${pair#*:}; cp samples/backup-sample-anon-v$v.json /tmp/mf-sample-prev.json
  MF_FILE="$(realpath "$f")" node tests/make-sample.js >/dev/null && cmp -s samples/backup-sample-anon-v$v.json /tmp/mf-sample-prev.json && echo "PASS regeneración idéntica v$v ($([ $v = 1.1.2 ] && echo 'app 1.1.2 congelada, formato 1' || echo 'app actual, formato 2'))" || { echo "FAIL regeneración distinta v$v"; cp /tmp/mf-sample-prev.json samples/backup-sample-anon-v$v.json; status=1; }
done; rm -f "$V112"
echo; echo "RESULTADO GLOBAL: $([ $status = 0 ] && echo OK || echo FALLOS)"
} 2>&1 | tee "$OUT"
exit $status
