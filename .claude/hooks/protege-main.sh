#!/bin/sh
# Impede que o Claude Code faça commit ou push com a main ativa.
# shortcut: olha a branch da pasta atual, não a de "git -C" ou "cd"; a garantia real é proteger a main no GitHub.
grep -Eq 'git (commit|push)' || exit 0
[ "$(git branch --show-current)" = "main" ] || exit 0
echo "Commit e push direto na main são proibidos (docs/IA.md). Crie a branch em um comando separado e tente de novo." >&2
exit 2
