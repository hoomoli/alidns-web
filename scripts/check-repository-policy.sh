#!/usr/bin/env bash
set -euo pipefail

repo_root="$(git rev-parse --show-toplevel)"
cd "$repo_root"

failed=0
has_english_readme=0
has_chinese_readme=0

contains_chinese() {
  local path="$1"
  local detector="const fs=require('node:fs');const text=fs.readFileSync(0,'utf8');process.exit(/[\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\u{20000}-\u{2FFFF}]/u.test(text)?0:1)"

  if git ls-files --cached --error-unmatch -- "$path" >/dev/null 2>&1; then
    git show ":$path" | node -e "$detector"
  else
    node -e "$detector" < "$path"
  fi
}

while IFS= read -r -d '' candidate_file; do
  [[ "$candidate_file" == README.md ]] && has_english_readme=1
  [[ "$candidate_file" == README.zh-CN.md ]] && has_chinese_readme=1

  if ! printf '%s' "$candidate_file" | LC_ALL=C grep -q '^[ -~]*$'; then
    printf 'Refusing non-ASCII or control characters in filename: %q\n' "$candidate_file" >&2
    failed=1
  fi

  case "$candidate_file" in
    README.zh-CN.md)
      ;;
    AGENT.md|AGENTS.md|AI_PROJECT_GUIDE.md|CLAUDE.md|CODEX.md|GEMINI.md|HANDOFF.md|*.zh-CN.md|\
    .agents/*|.baoyu-skills/*|.claude/*|.codex/*|.gemini/*|.superpowers/*|docs/superpowers/*)
      printf 'Refusing local-only maintenance or agent material: %s\n' "$candidate_file" >&2
      failed=1
      ;;
    .DS_Store|*/.DS_Store|bin/*|*/bin/*|obj/*|*/obj/*|dist/*|*/dist/*|node_modules/*|*/node_modules/*|\
    coverage/*|*/coverage/*|TestResults/*|*/TestResults/*|playwright-report/*|*/playwright-report/*|\
    test-results/*|*/test-results/*|screenshots/*|*/screenshots/*)
      printf 'Refusing generated artifact: %s\n' "$candidate_file" >&2
      failed=1
      ;;
  esac

  case "$candidate_file" in
    README.zh-CN.md)
      ;;
    *.md|*.json|*.sh|*.yaml|*.yml|.editorconfig|.env.example|.gitattributes|.nvmrc|NOTICE)
      if contains_chinese "$candidate_file"; then
        printf 'Refusing Chinese content outside README.zh-CN.md: %s\n' "$candidate_file" >&2
        failed=1
      fi
      ;;
  esac
done < <(git ls-files -z --cached --others --exclude-standard)

if (( !has_english_readme || !has_chinese_readme )); then
  printf 'Both README.md and README.zh-CN.md are required.\n' >&2
  failed=1
fi

if (( failed )); then
  printf 'Keep public governance text in English; Chinese product copy belongs in source files and README.zh-CN.md.\n' >&2
  exit 1
fi
