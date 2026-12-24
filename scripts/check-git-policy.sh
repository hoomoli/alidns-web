#!/usr/bin/env bash
set -euo pipefail

repo_root="$(git rev-parse --show-toplevel)"
cd "$repo_root"

failed=0

check_history_path() {
  local path="$1"

  if ! printf '%s' "$path" | LC_ALL=C grep -q '^[ -~]*$'; then
    printf 'Refusing non-ASCII or control characters in Git history path: %q\n' "$path" >&2
    failed=1
  fi

  case "$path" in
    AGENT.md|AGENTS.md|AI_PROJECT_GUIDE.md|CLAUDE.md|CODEX.md|GEMINI.md|HANDOFF.md|\
    .agents/*|.baoyu-skills/*|.claude/*|.codex/*|.gemini/*|.superpowers/*|docs/superpowers/*)
      printf 'Refusing local-only maintenance or agent material in Git history: %s\n' "$path" >&2
      failed=1
      ;;
    .DS_Store|*/.DS_Store|bin/*|*/bin/*|obj/*|*/obj/*|dist/*|*/dist/*|node_modules/*|*/node_modules/*|\
    coverage/*|*/coverage/*|TestResults/*|*/TestResults/*|playwright-report/*|*/playwright-report/*|\
    test-results/*|*/test-results/*|screenshots/*|*/screenshots/*)
      printf 'Refusing generated artifact in Git history: %s\n' "$path" >&2
      failed=1
      ;;
  esac
}

check_history() {
  local revision="$1"

  while IFS= read -r -d '' path; do
    [[ -n "$path" ]] && check_history_path "$path"
  done < <(git log "$revision" --name-only --pretty=format: -z)
}

if git rev-parse --verify HEAD >/dev/null 2>&1; then
  check_history HEAD
fi

while IFS= read -r ref; do
  check_history "$ref"
done < <(git for-each-ref --format='%(refname)' refs/heads refs/remotes refs/tags)

if (( failed )); then
  printf 'Rewrite unpublished history or remove the offending reachable ref before pushing.\n' >&2
  exit 1
fi
