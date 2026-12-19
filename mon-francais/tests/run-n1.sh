#!/usr/bin/env bash
# N1 · Núcleo (F1_PLAN §13, S-1): persistencia, cuarentena y reparación, respaldo e importación (compatibilidad 1.1.2),
# reinicio y deshacer, migración y motor de corrección. En toda entrega; dos ejecuciones cuando cambia el núcleo.
# La regresión completa (N2) es tests/run-all.sh: antes de publicar en el principal y al cerrar fase.
cd "$(dirname "$0")/.." || exit 1
OUT=${1:-tests/results/n1-results.txt}; mkdir -p "$(dirname "$OUT")"; status=0
{
echo "# Mon Français · N1 núcleo (app $(grep -oE "APP_VERSION=[\"'][0-9.]+" index.html | grep -oE '[0-9.]+$'))"
echo "commit: $(git rev-parse --short HEAD)$(git diff --quiet HEAD -- index.html src || echo ' (con cambios sin confirmar)')"
echo "index.html sha256: $(sha256sum index.html | cut -c1-16)…"
echo
echo "== build --check"; node build/build.mjs --check || status=1; echo
for t in d45-catalog-migration d8911-pedagogy f2-crystal d1-golden d2-persistence d3-quarantine ai01-persistence ai01b-reopen b11-restore r-reset r08-storage b12-continuity b12-draft phase0-backup-export phase0-compat engine-exhaustive; do
  echo "== $t"; node tests/$t.test.js 2>&1 | grep -E "^(FAIL|INFO)|PASS$|^errors|^bad|^undef"; [ "${PIPESTATUS[0]}" = 0 ] || status=1; echo
done
for f in samples/backup-sample-anon-v1.2.0.json samples/backup-sample-anon-v1.1.2.json; do
  echo "== verify_backup.py · $f"; python3 -I tests/verify_backup.py "$f" | grep -E "FAIL|válido contra" || status=1; echo
done
echo "RESULTADO N1: $([ $status = 0 ] && echo OK || echo FALLOS)"
} 2>&1 | tee "$OUT"
exit $status
