import assert from 'node:assert/strict';
import test from 'node:test';

import {
  AliyunDnsClient,
  createSignedUrl,
  normalizeDomain,
  normalizeRecordInput,
} from '../aliyun-dns.mjs';

test('签名URL包含必要参数且不包含AccessKey Secret', () => {
  const url = createSignedUrl(
    'DescribeDomainRecords',
    { DomainName: 'example.com' },
    {
      accessKeyId: 'test-key-id',
      accessKeySecret: 'top-secret-value',
      now: new Date('2026-07-29T00:00:00Z'),
      nonce: 'fixed-nonce',
    },
  );
  assert.match(url, /Action=DescribeDomainRecords/);
  assert.match(url, /AccessKeyId=test-key-id/);
  assert.match(url, /Signature=/);
  assert.doesNotMatch(url, /top-secret-value/);
});

test('域名和记录输入会被规范化并校验', () => {
  assert.equal(normalizeDomain('Example.com.'), 'example.com');
  assert.deepEqual(
    normalizeRecordInput({ rr: 'www', type: 'a', value: '192.0.2.10', ttl: '600' }),
    {
      rr: 'www',
      type: 'A',
      value: '192.0.2.10',
      ttl: 600,
      line: 'default',
    },
  );
  assert.throws(() => normalizeDomain('not a domain'), /域名格式不正确/);
  assert.throws(
    () => normalizeRecordInput({ rr: 'x', type: 'A', value: '192.0.2.10', ttl: 0 }),
    /TTL必须/,
  );
});

test('列表查询会处理阿里云API分页', async () => {
  const requestedPages = [];
  const client = new AliyunDnsClient({
    accessKeyId: 'test-key-id',
    accessKeySecret: 'test-key-secret',
    fetchImpl: async (url) => {
      const page = Number(new URL(url).searchParams.get('PageNumber'));
      requestedPages.push(page);
      return new Response(
        JSON.stringify({
          TotalCount: 2,
          DomainRecords: { Record: [{ RecordId: String(page), RR: `record-${page}` }] },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    },
  });

  const records = await client.listRecords('example.com');
  assert.deepEqual(requestedPages, [1, 2]);
  assert.deepEqual(records.map((record) => record.RR), ['record-1', 'record-2']);
});

test('分页数据提前结束时停止继续请求', async () => {
  const requestedPages = [];
  const client = new AliyunDnsClient({
    accessKeyId: 'test-key-id',
    accessKeySecret: 'test-key-secret',
    fetchImpl: async (url) => {
      const page = Number(new URL(url).searchParams.get('PageNumber'));
      requestedPages.push(page);
      if (page > 2) throw new Error('不应继续请求空页之后的数据');
      return new Response(
        JSON.stringify({
          TotalCount: 2,
          DomainRecords: {
            Record: page === 1 ? [{ RecordId: '1', RR: 'www' }] : [],
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    },
  });

  const records = await client.listRecords('example.com');
  assert.deepEqual(requestedPages, [1, 2]);
  assert.deepEqual(records.map((record) => record.RR), ['www']);
});
