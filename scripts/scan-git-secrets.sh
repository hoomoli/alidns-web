#!/usr/bin/env bash
set -euo pipefail

repo_root="$(git rev-parse --show-toplevel)"
scanner_image="ghcr.io/gitleaks/gitleaks:v8.30.1@sha256:c00b6bd0aeb3071cbcb79009cb16a60dd9e0a7c60e2be9ab65d25e6bc8abbb7f"

docker_command="$(command -v docker || true)"
if [[ -z "$docker_command" ]]; then
  for candidate in \
    /usr/local/bin/docker \
    /opt/homebrew/bin/docker \
    "${HOME:-}/.orbstack/bin/docker"; do
    if [[ -x "$candidate" ]]; then
      docker_command="$candidate"
      break
    fi
  done
fi

if [[ -z "$docker_command" ]]; then
  printf 'Docker is required to run the pinned Gitleaks scanner.\n' >&2
  exit 1
fi

scan_root="$(mktemp -d "${TMPDIR:-/tmp}/alidns-history-scan.XXXXXX")"
cleanup() {
  rm -rf -- "$scan_root"
}
trap cleanup EXIT

git clone --quiet --mirror --no-local "$repo_root" "$scan_root/repository.git"

"$docker_command" run --rm \
  --network none \
  --read-only \
  --cap-drop ALL \
  --security-opt no-new-privileges \
  --tmpfs /tmp:rw,noexec,nosuid,nodev,size=64m \
  --user "$(id -u):$(id -g)" \
  --volume "$scan_root/repository.git:/repo:ro" \
  --workdir /repo \
  "$scanner_image" \
  detect \
  --source=/repo \
  --redact=100 \
  --no-banner \
  --no-color \
  --exit-code=1
