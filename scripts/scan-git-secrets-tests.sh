#!/usr/bin/env bash
set -euo pipefail

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
scanner_script="$script_dir/scan-git-secrets.sh"
test_root="$(mktemp -d "${TMPDIR:-/tmp}/alidns-history-secret-tests.XXXXXX")"

cleanup() {
  rm -rf -- "$test_root"
}
trap cleanup EXIT

repository="$test_root/repository"
mkdir -p "$repository" "$test_root/bin" "$test_root/tmp"
git -C "$repository" init -q -b main
git -C "$repository" config user.name 'Secret Scanner Test'
git -C "$repository" config user.email 'scanner@example.invalid'
printf '.env\n' > "$repository/.gitignore"
printf 'Public content\n' > "$repository/README.md"
git -C "$repository" add .gitignore README.md
git -C "$repository" commit -q -m 'add public content'
main_commit="$(git -C "$repository" rev-parse HEAD)"
git -C "$repository" commit --allow-empty -q -m 'add automation ref'
automation_commit="$(git -C "$repository" rev-parse HEAD)"
git -C "$repository" update-ref refs/heads/automation "$automation_commit"
git -C "$repository" update-ref refs/heads/main "$main_commit" "$automation_commit"
printf 'local-only configuration\n' > "$repository/.env"

docker_result="$test_root/docker-result"
cat > "$test_root/bin/docker" <<'EOF'
#!/usr/bin/env bash
set -euo pipefail

arguments=("$@")
volume=''
for ((index = 0; index < ${#arguments[@]}; index++)); do
  if [[ "${arguments[$index]}" == '--volume' ]]; then
    volume="${arguments[$((index + 1))]:-}"
  fi
done

if [[ -z "$volume" || "$volume" == "$SOURCE_REPOSITORY:"* ]]; then
  printf 'History scanner exposed the working tree to the container.\n' >&2
  exit 1
fi

mirror_path="${volume%:/repo:ro}"
if [[ "$mirror_path" == "$volume" || ! -f "$mirror_path/HEAD" || ! -d "$mirror_path/objects" ]]; then
  printf 'History scanner did not mount a read-only bare Git repository.\n' >&2
  exit 1
fi
if [[ -e "$mirror_path/.env" ]]; then
  printf 'History scanner exposed an ignored worktree file.\n' >&2
  exit 1
fi
if [[ "$(git --git-dir="$mirror_path" rev-list --all --count)" != '2' ]]; then
  printf 'History scanner mirror did not contain the expected reachable history.\n' >&2
  exit 1
fi

printf '%s\n' "$mirror_path" > "$DOCKER_RESULT_FILE"
EOF
chmod +x "$test_root/bin/docker"

(
  cd "$repository"
  PATH="$test_root/bin:$PATH" \
    TMPDIR="$test_root/tmp" \
    SOURCE_REPOSITORY="$repository" \
    DOCKER_RESULT_FILE="$docker_result" \
    "$scanner_script"
)

mirror_path="$(cat "$docker_result")"
if [[ -e "$mirror_path" ]]; then
  printf 'History scanner did not remove its temporary mirror.\n' >&2
  exit 1
fi

printf 'Git history secret scanner self-tests passed.\n'
