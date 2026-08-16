#!/usr/bin/env bash
set -euo pipefail

script_dir="$(cd "$(dirname "$0")" && pwd)"
history_script="$script_dir/check-git-policy.sh"
test_root="$(mktemp -d "/tmp/alidns-git-policy-tests.XXXXXX")"

cleanup() {
  rm -rf -- "$test_root"
}
trap cleanup EXIT

create_repository() {
  local name="$1"
  local repository="$test_root/$name"

  mkdir "$repository"
  git -C "$repository" init -q -b main
  git -C "$repository" config user.name 'Compliance Test'
  git -C "$repository" config user.email 'compliance@example.invalid'
  printf 'Public documentation\n' > "$repository/README.md"
  printf 'Chinese documentation\n' > "$repository/README.zh-CN.md"
  git -C "$repository" add README.md README.zh-CN.md
  git -C "$repository" commit -q -m 'add public baseline'
  printf '%s\n' "$repository"
}

clean_repository="$(create_repository clean)"
(
  cd "$clean_repository"
  "$history_script"
)

for forbidden_path in AGENTS.md docs/superpowers/plan.md node_modules/cache.txt; do
  repository="$(create_repository "$(printf '%s' "$forbidden_path" | tr '/.' '--')")"
  mkdir -p "$(dirname "$repository/$forbidden_path")"
  printf 'local content\n' > "$repository/$forbidden_path"
  git -C "$repository" add -f "$forbidden_path"
  git -C "$repository" commit -q -m 'add forbidden historical path'
  git -C "$repository" rm -q "$forbidden_path"
  git -C "$repository" commit -q -m 'remove forbidden historical path'
  if (
    cd "$repository"
    "$history_script"
  ) >/dev/null 2>&1; then
    printf 'Expected forbidden historical path to be rejected: %s\n' "$forbidden_path" >&2
    exit 1
  fi
done

printf 'Git history policy self-tests passed.\n'
