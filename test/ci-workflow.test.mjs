import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const workflow = await readFile(
  new URL('../.github/workflows/ci.yml', import.meta.url),
  'utf8',
);

function getBlock(marker, nextMarkerPattern) {
  const start = workflow.indexOf(marker);
  assert.notEqual(start, -1, `Missing workflow block: ${marker.trim()}`);
  const remaining = workflow.slice(start + marker.length);
  const next = remaining.search(nextMarkerPattern);
  return next === -1 ? remaining : remaining.slice(0, next);
}

test('main pushes and pull requests trigger validation', () => {
  const triggers = getBlock('\non:\n', /\n[a-z-]+:\n/);

  assert.match(triggers, /  push:\n    branches: \[main\]/);
  assert.match(triggers, /  pull_request:/);
});

test('successful main pushes publish the latest multi-architecture image', () => {
  const publish = getBlock('\n  publish:\n', /\n  [a-z-]+:\n/);

  assert.match(
    publish,
    /if: github\.event_name == 'push' && github\.ref == 'refs\/heads\/main'/,
  );
  assert.match(publish, /needs: \[test, repository-policy, container\]/);
  assert.match(publish, /platforms: linux\/amd64,linux\/arm64/);
  assert.match(publish, /push: true/);
  assert.match(publish, /tags: ghcr\.io\/hoomoli\/alidns-web:latest/);
});

test('publishing does not depend on version tags or create GitHub releases', () => {
  assert.doesNotMatch(workflow, /refs\/tags\/v|type=semver|gh release create/);
  assert.equal(workflow.includes('\n  release:\n'), false);
});
