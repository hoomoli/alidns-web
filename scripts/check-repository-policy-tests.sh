#!/usr/bin/env bash
set -euo pipefail

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
policy_script="$script_dir/check-repository-policy.sh"
test_root="$(mktemp -d "${TMPDIR:-/tmp}/alidns-policy-tests.XXXXXX")"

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

add_required_readmes() {
  local repository="$1"

  printf 'Public documentation\n' > "$repository/README.md"
  printf '\344\270\255\346\226\207\350\257\264\346\230\216\n' > "$repository/README.zh-CN.md"
  git -C "$repository" add README.md README.zh-CN.md
}

clean_repository="$(create_repository clean)"
add_required_readmes "$clean_repository"
mkdir "$clean_repository/public"
printf "const label = '\344\270\255\346\226\207\347\225\214\351\235\242';\n" > "$clean_repository/public/app.js"
git -C "$clean_repository" add public/app.js
(
  cd "$clean_repository"
  "$policy_script"
)

for missing_readme in README.md README.zh-CN.md; do
  incomplete_repository="$(create_repository "missing-$(printf '%s' "$missing_readme" | tr '.' '-')")"
  present_readme=README.md
  [[ "$missing_readme" == README.md ]] && present_readme=README.zh-CN.md
  printf 'Documentation\n' > "$incomplete_repository/$present_readme"
  git -C "$incomplete_repository" add "$present_readme"
  if (
    cd "$incomplete_repository"
    "$policy_script"
  ) >/dev/null 2>&1; then
    printf 'Expected the bilingual README pair to be required; missing %s.\n' "$missing_readme" >&2
    exit 1
  fi
done

chinese_documentation_repository="$(create_repository chinese-documentation)"
add_required_readmes "$chinese_documentation_repository"
printf '\344\270\255\346\226\207\346\226\207\346\241\243\n' > "$chinese_documentation_repository/CONTRIBUTING.md"
git -C "$chinese_documentation_repository" add CONTRIBUTING.md
if (
  cd "$chinese_documentation_repository"
  "$policy_script"
) >/dev/null 2>&1; then
  printf 'Expected Chinese public documentation to be rejected.\n' >&2
  exit 1
fi

staged_only_repository="$(create_repository staged-only-content)"
add_required_readmes "$staged_only_repository"
printf '\344\270\255\346\226\207\346\226\207\346\241\243\n' > "$staged_only_repository/CONTRIBUTING.md"
git -C "$staged_only_repository" add CONTRIBUTING.md
rm "$staged_only_repository/CONTRIBUTING.md"
if (
  cd "$staged_only_repository"
  "$policy_script"
) >/dev/null 2>&1; then
  printf 'Expected staged Chinese content to be rejected when the worktree file is absent.\n' >&2
  exit 1
fi

maintenance_repository="$(create_repository maintenance-path)"
add_required_readmes "$maintenance_repository"
printf 'Local agent instructions\n' > "$maintenance_repository/AGENTS.md"
git -C "$maintenance_repository" add AGENTS.md
if (
  cd "$maintenance_repository"
  "$policy_script"
) >/dev/null 2>&1; then
  printf 'Expected local maintenance material to be rejected.\n' >&2
  exit 1
fi

generated_repository="$(create_repository generated-path)"
add_required_readmes "$generated_repository"
mkdir "$generated_repository/node_modules"
printf 'generated\n' > "$generated_repository/node_modules/cache.txt"
git -C "$generated_repository" add -f node_modules/cache.txt
if (
  cd "$generated_repository"
  "$policy_script"
) >/dev/null 2>&1; then
  printf 'Expected generated output to be rejected.\n' >&2
  exit 1
fi

filename_repository="$(create_repository non-ascii-filename)"
add_required_readmes "$filename_repository"
non_ascii_name="$(printf 'caf\303\251.txt')"
printf 'ASCII content\n' > "$filename_repository/$non_ascii_name"
git -C "$filename_repository" add "$non_ascii_name"
if (
  cd "$filename_repository"
  "$policy_script"
) >/dev/null 2>&1; then
  printf 'Expected a non-ASCII filename to be rejected.\n' >&2
  exit 1
fi

printf 'Repository policy self-tests passed.\n'
