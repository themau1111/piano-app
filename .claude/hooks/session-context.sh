#!/bin/sh
# Sólo lectura: muestra a Claude el estado real de Git al reanudar o tras compactar.
cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0
export GIT_OPTIONAL_LOCKS=0
git rev-parse --git-dir >/dev/null 2>&1 || exit 0

echo "Estado de Git al retomar la sesión:"
git status --short --branch | head -n 40
echo
echo "Commits recientes:"
git log -n 5 --format='%h %ad %s' --date=short
echo
echo "Contrasta docs/current-status.md con este estado antes de continuar y actualízalo si quedó atrás."
