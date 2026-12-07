#!/usr/bin/env bash
# Ejecuta todas las pruebas de la fase 0 y guarda el resultado en tests/results/phase0-results.txt
# Requisitos: node ≥18 con playwright (+ chromium), python3 (jsonschema opcional), git.
cd "$(dirname "$0")/.." || exit 1
OUT=tests/results/phase0-results.txt; mkdir -p tests/results; status=0
{
echo "# Mon Français · resultados fase 0"
echo "commit: $(git rev-parse --short HEAD)$(git diff --quiet HEAD -- index.html || echo ' (index.html con cambios sin confirmar)')"
echo "index.html sha256: $(sha256sum index.html | cut -c1-16)…"
echo "node $(node -v) · playwright $(node -p "require('playwright/package.json').version" 2>/dev/null) · chromium $(node -e "require('playwright').chromium.launch().then(async b=>{console.log(b.version());await b.close()})") · $(python3 --version) · jsonschema $(python3 -c 'import importlib.metadata as m;print(m.version("jsonschema"))' 2>/dev/null || echo 'no instalado')"
echo
for t in phase0-backup-export phase0-compat diagnosis-ui engine-exhaustive; do
  echo "== $t"; node tests/$t.test.js 2>&1 | grep -E "^(PASS|FAIL|KNOWN|GONE)|PASS$|^errors|^bad|^undef|scrollWidth|sw " ; [ "${PIPESTATUS[0]}" = 0 ] || status=1; echo
done
echo "== verify_backup.py · samples/backup-sample-anon-v1.1.0.json"
python3 -I tests/verify_backup.py samples/backup-sample-anon-v1.1.0.json || status=1
echo; echo "RESULTADO GLOBAL: $([ $status = 0 ] && echo OK || echo FALLOS)"
} 2>&1 | tee "$OUT"
exit $status
