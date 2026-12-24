import { createServer as createHttpServer } from 'node:http';
import { readFileSync, statSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { timingSafeEqual } from 'node:crypto';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import {
  AliyunApiError,
  AliyunDnsClient,
  normalizeDomain,
} from './aliyun-dns.mjs';

const WEB_ROOT = join(dirname(fileURLToPath(import.meta.url)), 'public');
const STATIC_FILES = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/app.js', ['app.js', 'text/javascript; charset=utf-8']],
  ['/i18n.js', ['i18n.js', 'text/javascript; charset=utf-8']],
  ['/styles.css', ['styles.css', 'text/css; charset=utf-8']],
]);

class ForbiddenError extends Error {}

function isLoopback(host) {
  return host === '127.0.0.1' || host === '::1' || host === 'localhost';
}

function isLoopbackRequestHost(host) {
  try {
    const hostname = new URL(`http://${host}`).hostname.replace(/^\[(.*)\]$/, '$1');
    return isLoopback(hostname);
  } catch {
    return false;
  }
}

function loadCredentials(environment) {
  const environmentAccessKeyId = environment.ALIYUN_ACCESS_KEY_ID?.trim();
  const environmentAccessKeySecret = environment.ALIYUN_ACCESS_KEY_SECRET?.trim();
  if (environmentAccessKeyId && environmentAccessKeySecret) {
    return {
      accessKeyId: environmentAccessKeyId,
      accessKeySecret: environmentAccessKeySecret,
    };
  }
  if (environmentAccessKeyId || environmentAccessKeySecret) {
    throw new Error('环境变量中的AccessKey ID和Secret必须同时设置');
  }

  const credentialsFile =
    environment.ALIYUN_DNS_CREDENTIALS_FILE?.trim() ||
    join(homedir(), '.config', 'aliyun-dns-admin', 'credentials.json');
  let credentials;
  try {
    const fileMode = statSync(credentialsFile).mode & 0o777;
    if ((fileMode & 0o077) !== 0) {
      throw new Error(`凭据文件权限必须是0600：${credentialsFile}`);
    }
    credentials = JSON.parse(readFileSync(credentialsFile, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') {
      throw new Error(
        `未找到阿里云凭据；请设置环境变量或创建${credentialsFile}`,
      );
    }
    if (error instanceof SyntaxError) {
      throw new Error(`凭据文件不是有效JSON：${credentialsFile}`);
    }
    throw error;
  }

  const accessKeyId = String(credentials.accessKeyId || '').trim();
  const accessKeySecret = String(credentials.accessKeySecret || '').trim();
  if (!accessKeyId || !accessKeySecret) {
    throw new Error(`凭据文件缺少accessKeyId或accessKeySecret：${credentialsFile}`);
  }
  return { accessKeyId, accessKeySecret };
}

export function loadConfig(environment = process.env) {
  const { accessKeyId, accessKeySecret } = loadCredentials(environment);

  const host = environment.DNS_ADMIN_HOST?.trim() || '127.0.0.1';
  const port = Number(environment.DNS_ADMIN_PORT || 32145);
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    throw new Error('DNS_ADMIN_PORT必须是有效端口');
  }

  const adminToken = environment.DNS_ADMIN_TOKEN?.trim() || '';
  if (!isLoopback(host) && adminToken.length < 24) {
    throw new Error('监听非本机地址时，DNS_ADMIN_TOKEN至少需要24个字符');
  }

  const allowedDomainsValue = environment.ALIYUN_DNS_ALLOWED_DOMAINS?.trim();
  if (!allowedDomainsValue) {
    throw new Error('必须设置ALIYUN_DNS_ALLOWED_DOMAINS');
  }
  const allowedDomains = allowedDomainsValue
    .split(',')
    .map((domain) => normalizeDomain(domain))
    .filter((domain, index, domains) => domains.indexOf(domain) === index);
  if (!allowedDomains.length) throw new Error('至少需要配置一个允许管理的域名');

  return { accessKeyId, accessKeySecret, host, port, adminToken, allowedDomains };
}

function safeEqual(actual, expected) {
  const actualBuffer = Buffer.from(String(actual || ''));
  const expectedBuffer = Buffer.from(expected);
  return (
    actualBuffer.length === expectedBuffer.length && timingSafeEqual(actualBuffer, expectedBuffer)
  );
}

function sendJson(response, status, data) {
  response.writeHead(status, {
    'Cache-Control': 'no-store',
    'Content-Type': 'application/json; charset=utf-8',
  });
  response.end(JSON.stringify(data));
}

async function readJson(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > 32 * 1024) throw new TypeError('请求内容过大');
    chunks.push(chunk);
  }
  if (!chunks.length) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new TypeError('请求JSON格式不正确');
  }
}

function requireRecordId(value) {
  if (!/^\d{6,32}$/.test(String(value || ''))) throw new TypeError('记录ID格式不正确');
  return String(value);
}

async function requireAllowedRecord(config, dnsClient, recordId) {
  const record = await dnsClient.getRecord(recordId);
  const domain = String(record.DomainName || '').toLowerCase().replace(/\.$/, '');
  if (!config.allowedDomains.includes(domain)) {
    throw new ForbiddenError('该记录不属于允许管理的域名');
  }
}

function isCrossOriginMutation(request) {
  if (request.method === 'GET' || request.method === 'HEAD') return false;
  const origin = request.headers.origin;
  if (!origin) return false;
  try {
    return new URL(origin).host !== request.headers.host;
  } catch {
    return true;
  }
}

function addSecurityHeaders(response) {
  response.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; connect-src 'self'; img-src 'self'; script-src 'self'; style-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
  );
  response.setHeader('Referrer-Policy', 'no-referrer');
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('X-Frame-Options', 'DENY');
}

export function createServer(config, dnsClient) {
  return createHttpServer(async (request, response) => {
    addSecurityHeaders(response);
    const url = new URL(request.url || '/', 'http://localhost');

    try {
      if (isLoopback(config.host) && !isLoopbackRequestHost(request.headers.host)) {
        sendJson(response, 403, { message: '本机模式只接受回环主机请求' });
        return;
      }

      if (request.method === 'GET' && url.pathname === '/api/config') {
        sendJson(response, 200, {
          allowedDomains: config.allowedDomains,
          authRequired: Boolean(config.adminToken),
        });
        return;
      }

      if (url.pathname.startsWith('/api/')) {
        if (isCrossOriginMutation(request)) {
          sendJson(response, 403, { message: '拒绝跨站写请求' });
          return;
        }
        if (config.adminToken && !safeEqual(request.headers['x-admin-token'], config.adminToken)) {
          sendJson(response, 401, { message: '管理令牌不正确' });
          return;
        }

        const domain = url.searchParams.get('domain');
        if (request.method === 'GET' && url.pathname === '/api/records') {
          const normalizedDomain = normalizeDomain(domain);
          if (!config.allowedDomains.includes(normalizedDomain)) {
            sendJson(response, 403, { message: '该域名不在允许管理的列表中' });
            return;
          }
          const records = await dnsClient.listRecords(normalizedDomain);
          sendJson(response, 200, { records });
          return;
        }

        if (request.method === 'POST' && url.pathname === '/api/records') {
          const body = await readJson(request);
          const normalizedDomain = normalizeDomain(body.domain);
          if (!config.allowedDomains.includes(normalizedDomain)) {
            sendJson(response, 403, { message: '该域名不在允许管理的列表中' });
            return;
          }
          const record = await dnsClient.createRecord(normalizedDomain, body);
          sendJson(response, 201, { record });
          return;
        }

        const recordMatch = url.pathname.match(/^\/api\/records\/(\d{6,32})$/);
        if (recordMatch && request.method === 'PUT') {
          const recordId = requireRecordId(recordMatch[1]);
          await requireAllowedRecord(config, dnsClient, recordId);
          const record = await dnsClient.updateRecord(
            recordId,
            await readJson(request),
          );
          sendJson(response, 200, { record });
          return;
        }
        if (recordMatch && request.method === 'DELETE') {
          const recordId = requireRecordId(recordMatch[1]);
          await requireAllowedRecord(config, dnsClient, recordId);
          const result = await dnsClient.deleteRecord(recordId);
          sendJson(response, 200, result);
          return;
        }

        const statusMatch = url.pathname.match(/^\/api\/records\/(\d{6,32})\/status$/);
        if (statusMatch && request.method === 'PATCH') {
          const body = await readJson(request);
          if (typeof body.enabled !== 'boolean') throw new TypeError('enabled必须是布尔值');
          const recordId = requireRecordId(statusMatch[1]);
          await requireAllowedRecord(config, dnsClient, recordId);
          const record = await dnsClient.setRecordStatus(
            recordId,
            body.enabled,
          );
          sendJson(response, 200, { record });
          return;
        }

        sendJson(response, 404, { message: '接口不存在' });
        return;
      }

      const staticFile = STATIC_FILES.get(url.pathname);
      if (request.method !== 'GET' || !staticFile) {
        response.writeHead(404);
        response.end('Not Found');
        return;
      }
      const [filename, contentType] = staticFile;
      const content = await readFile(join(WEB_ROOT, filename));
      response.writeHead(200, {
        'Cache-Control': 'no-cache',
        'Content-Type': contentType,
      });
      response.end(content);
    } catch (error) {
      if (error instanceof ForbiddenError) {
        sendJson(response, 403, { message: error.message });
        return;
      }
      if (error instanceof TypeError) {
        sendJson(response, 400, { message: error.message });
        return;
      }
      if (error instanceof AliyunApiError) {
        sendJson(response, 502, { message: error.message, code: error.code });
        return;
      }
      console.error('请求处理失败：', error instanceof Error ? error.message : error);
      sendJson(response, 500, { message: '服务器内部错误' });
    }
  });
}

async function main() {
  const config = loadConfig();
  const dnsClient = new AliyunDnsClient(config);
  const server = createServer(config, dnsClient);
  server.listen(config.port, config.host, () => {
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : config.port;
    console.log(`阿里云DNS管理页：http://${config.host}:${port}`);
    console.log(`允许管理：${config.allowedDomains.join(', ')}`);
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
