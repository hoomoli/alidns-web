#!/usr/bin/env bash
set -euo pipefail

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
sensitive_script="$script_dir/check-sensitive-files.sh"
test_root="$(mktemp -d "${TMPDIR:-/tmp}/alidns-sensitive-tests.XXXXXX")"

cleanup() {
  rm -rf -- "$test_root"
}
trap cleanup EXIT

create_repository() {
  local name="$1"
  local repository="$test_root/$name"

  mkdir "$repository"
  git -C "$repository" init -q -b main
  printf '%s\n' "$repository"
}

clean_repository="$(create_repository clean)"
printf 'KEY=replace-me\n' > "$clean_repository/.env.example"
printf '{}\n' > "$clean_repository/credentials.example.json"
git -C "$clean_repository" add .env.example credentials.example.json
(
  cd "$clean_repository"
  "$sensitive_script"
)

for sensitive_path in .env.local credentials.json private.pem .npmrc backups/export.txt; do
  repository="$(create_repository "$(printf '%s' "$sensitive_path" | tr '/.' '--')")"
  mkdir -p "$(dirname "$repository/$sensitive_path")"
  printf 'placeholder\n' > "$repository/$sensitive_path"
  git -C "$repository" add -f "$sensitive_path"
  if (
    cd "$repository"
    "$sensitive_script"
  ) >/dev/null 2>&1; then
    printf 'Expected sensitive path to be rejected: %s\n' "$sensitive_path" >&2
    exit 1
  fi
done

history_repository="$(create_repository detached-history)"
git -C "$history_repository" config user.name 'Compliance Test'
git -C "$history_repository" config user.email 'compliance@example.invalid'
printf 'placeholder\n' > "$history_repository/credentials.json"
git -C "$history_repository" add credentials.json
git -C "$history_repository" commit -q -m 'add sensitive fixture'
git -C "$history_repository" rm -q credentials.json
git -C "$history_repository" commit -q -m 'remove sensitive fixture'
git -C "$history_repository" switch -q --detach HEAD
git -C "$history_repository" branch -q -D main
if (
  cd "$history_repository"
  "$sensitive_script"
) >/dev/null 2>&1; then
  printf 'Expected a sensitive path in detached HEAD history to be rejected.\n' >&2
  exit 1
fi

printf 'Sensitive file self-tests passed.\n'
