const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const workflow = fs.readFileSync(path.join(root, '.github/workflows/production.yml'), 'utf8');
const offlineDockerfile = fs.readFileSync(path.join(root, 'deploy/ci/Dockerfile.offline'), 'utf8');
const uploadClient = fs.readFileSync(path.join(root, 'deploy/ci/upload-release.sh'), 'utf8');

test('production workflow creates the standalone bundle inside Alpine on the runner', () => {
  assert.match(workflow, /Prepare offline Alpine standalone bundle/);
  assert.match(workflow, /node:24\.18\.0-alpine/);
  assert.match(workflow, /pnpm install --frozen-lockfile/);
  assert.match(workflow, /cp -a \.next\/standalone\/\. \/runtime\//);
  assert.match(workflow, /frontend-runtime\.tar\.gz/);
  assert.match(workflow, /NEXT_PUBLIC_GA4_MEASUREMENT_ID: G-KBY6RHW6MQ/);
  assert.match(workflow, /NEXT_PUBLIC_CLARITY_PROJECT_ID: ytzg76hino/);
});

test('deployment package is derived from the reviewed SHA and size limited', () => {
  assert.match(workflow, /git archive --format=tar "\$GITHUB_SHA"/);
  assert.match(workflow, /deploy\/ci\/Dockerfile\.offline "\$package_root\/Dockerfile"/);
  assert.match(workflow, /test "\$archive_bytes" -le \$\(\(512 \* 1024 \* 1024\)\)/);
});

test('production build is tested once in Alpine and upload resumes in verified chunks', () => {
  assert.match(workflow, /pnpm run build\s+pnpm run test:production/);
  assert.equal((workflow.match(/pnpm run build/g) || []).length, 1);
  assert.match(workflow, /frontend-dependencies\.tar\.gz/);
  assert.match(workflow, /rm -rf \.next\/standalone\/node_modules/);
  assert.match(workflow, /frontend-deps "\$dependency_revision"/);
  assert.match(workflow, /deploy\/ci\/upload-release\.sh/);
  assert.match(uploadClient, /chunk_size=\$\(\(4 \* 1024 \* 1024\)\)/);
  assert.match(uploadClient, /upload-status \$component \$revision/);
  assert.match(uploadClient, /upload-finalize \$component \$revision/);
  assert.match(uploadClient, /attempt <= 10/);
});

test('production hosts assemble the image without Corepack or pnpm', () => {
  assert.match(offlineDockerfile, /ADD --chown=node:node \.deploy-frontend-dependencies\.tar\.gz/);
  assert.match(offlineDockerfile, /ADD --chown=node:node \.deploy-frontend-runtime\.tar\.gz/);
  assert.doesNotMatch(offlineDockerfile, /\b(?:corepack|pnpm|npm)\b/);
  assert.match(offlineDockerfile, /USER node/);
  assert.match(offlineDockerfile, /CMD \["node", "server\.js"\]/);
});

test('both production images create a cache owned by the runtime user', () => {
  for (const file of ['Dockerfile', 'deploy/ci/Dockerfile.offline']) {
    const source = fs.readFileSync(path.join(root, file), 'utf8');
    assert.match(source, /RUN mkdir -p \/app\/\.next\/cache && chown -R node:node \/app\/\.next\/cache\s+USER node/);
  }
});

test('Iran deployment only refreshes its known host key after the RSA fingerprint matches the pinned value', () => {
  assert.match(workflow, /Install pinned Iranian deploy host key/);
  assert.match(workflow, /ssh-keyscan -T 10 -t rsa -p/);
  assert.match(workflow, /ssh-keygen -lf .* -E sha256/);
  assert.match(workflow, /SHA256:WPJOZzUTGx\+XKhYFii4YzFn4LY\/9PydYGGPSVOGn\+Fs/);
  assert.match(workflow, /ssh-keygen -R .*known_hosts/);
  assert.match(uploadClient, /StrictHostKeyChecking=yes/);
});
