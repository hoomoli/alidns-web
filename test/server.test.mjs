import assert from 'node:assert/strict';
import test from 'node:test';
import { once } from 'node:events';
import { chmodSync, mkdtempSync, writeFileSync } from 'node:fs';
import { get as httpGet } from 'node:http';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

import { createServer, loadConfig } from '../server.mjs';

function testConfig(overrides = {}) {
  return loadConfig({
    ALIYUN_ACCESS_KEY_ID: 'test-id',
    ALIYUN_ACCESS_KEY_SECRET: 'test-secret',
    ALIYUN_DNS_ALLOWED_DOMAINS: 'example.com',
    DNS_ADMIN_HOST: '127.0.0.1',
    DNS_ADMIN_PORT: '0',
    ...overrides,
  });
}

test('非本机监听必须配置足够长的管理令牌', () => {
  assert.throws(
    () => testConfig({ DNS_ADMIN_HOST: '0.0.0.0', DNS_ADMIN_TOKEN: 'short' }),
    /至少需要24个字符/,
  );
});

test('必须显式配置允许管理的域名', () => {
  assert.throws(
    () => loadConfig({
      ALIYUN_ACCESS_KEY_ID: 'test-id',
      ALIYUN_ACCESS_KEY_SECRET: 'test-secret',
    }),
    /ALIYUN_DNS_ALLOWED_DOMAINS/,
  );
});

test('可以从权限为0600的JSON文件读取AccessKey', () => {
  const directory = mkdtempSync(join(tmpdir(), 'dns-admin-test-'));
  const credentialsFile = join(directory, 'credentials.json');
  writeFileSync(
    credentialsFile,
    JSON.stringify({ accessKeyId: 'file-id', accessKeySecret: 'file-secret' }),
    { mode: 0o600 },
  );
  chmodSync(credentialsFile, 0o600);

  const config = loadConfig({
    ALIYUN_DNS_CREDENTIALS_FILE: credentialsFile,
    ALIYUN_DNS_ALLOWED_DOMAINS: 'example.com',
  });
  assert.equal(config.accessKeyId, 'file-id');
  assert.equal(config.accessKeySecret, 'file-secret');
});

test('记录接口只允许配置的域名', async (t) => {
  const dnsClient = {
    async listRecords(domain) {
      return [{ RecordId: '123456', RR: '@', Type: 'A', Value: '192.0.2.10', domain }];
    },
    async getRecord() {
      return { RecordId: '654321', DomainName: 'example.net' };
    },
  };
  const server = createServer(testConfig(), dnsClient);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const { port } = server.address();

  const allowed = await fetch(`http://127.0.0.1:${port}/api/records?domain=example.com`);
  assert.equal(allowed.status, 200);
  assert.equal((await allowed.json()).records.length, 1);

  const denied = await fetch(`http://127.0.0.1:${port}/api/records?domain=example.net`);
  assert.equal(denied.status, 403);

  const deniedMutation = await fetch(`http://127.0.0.1:${port}/api/records/654321`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ rr: 'x', type: 'A', value: '192.0.2.10', ttl: 600 }),
  });
  assert.equal(deniedMutation.status, 403);

  const crossOriginMutation = await fetch(`http://127.0.0.1:${port}/api/records`, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain', Origin: 'https://example.net' },
    body: JSON.stringify({ domain: 'example.com', rr: 'x', type: 'A', value: '192.0.2.10' }),
  });
  assert.equal(crossOriginMutation.status, 403);
});

test('本机模式拒绝非回环 Host', async (t) => {
  for (const adminToken of ['', 'a'.repeat(24)]) {
    await t.test(adminToken ? '已配置令牌' : '未配置令牌', async (t) => {
      const server = createServer(testConfig({ DNS_ADMIN_TOKEN: adminToken }), {});
      server.listen(0, '127.0.0.1');
      await once(server, 'listening');
      t.after(() => server.close());
      const { port } = server.address();

      const response = await new Promise((resolve, reject) => {
        const request = httpGet({
          hostname: '127.0.0.1',
          port,
          path: '/api/config',
          headers: { Host: 'attacker.example', Origin: 'http://attacker.example' },
        }, resolve);
        request.on('error', reject);
      });
      response.resume();

      assert.equal(response.statusCode, 403);
    });
  }
});
