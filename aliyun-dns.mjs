import { createHmac, randomUUID } from 'node:crypto';

const API_ENDPOINT = 'https://alidns.aliyuncs.com/';
const API_VERSION = '2015-01-09';
const RECORD_TYPES = new Set(['A', 'AAAA', 'CNAME', 'TXT', 'MX', 'NS', 'SRV', 'CAA']);

export class AliyunApiError extends Error {
  constructor(message, code = 'AliyunApiError') {
    super(message);
    this.name = 'AliyunApiError';
    this.code = code;
  }
}

function percentEncode(value) {
  return encodeURIComponent(String(value)).replace(/[!'()*]/g, (character) =>
    `%${character.charCodeAt(0).toString(16).toUpperCase()}`,
  );
}

export function createSignedUrl(
  action,
  parameters,
  { accessKeyId, accessKeySecret, now = new Date(), nonce = randomUUID() },
) {
  const commonParameters = {
    AccessKeyId: accessKeyId,
    Action: action,
    Format: 'JSON',
    SignatureMethod: 'HMAC-SHA1',
    SignatureNonce: nonce,
    SignatureVersion: '1.0',
    Timestamp: now.toISOString().replace(/\.\d{3}Z$/, 'Z'),
    Version: API_VERSION,
    ...parameters,
  };
  const canonicalQuery = Object.keys(commonParameters)
    .sort()
    .map((key) => `${percentEncode(key)}=${percentEncode(commonParameters[key])}`)
    .join('&');
  const stringToSign = `GET&%2F&${percentEncode(canonicalQuery)}`;
  const signature = createHmac('sha1', `${accessKeySecret}&`)
    .update(stringToSign)
    .digest('base64');
  const query = `${canonicalQuery}&Signature=${percentEncode(signature)}`;

  return `${API_ENDPOINT}?${query}`;
}

function requireText(value, field, maxLength) {
  const normalized = String(value ?? '').trim();
  if (!normalized) throw new TypeError(`${field}不能为空`);
  if (normalized.length > maxLength) throw new TypeError(`${field}长度不能超过${maxLength}`);
  if (/[\r\n\0]/.test(normalized)) throw new TypeError(`${field}包含非法字符`);
  return normalized;
}

export function normalizeDomain(value) {
  const domain = requireText(value, '域名', 253).toLowerCase().replace(/\.$/, '');
  const labels = domain.split('.');
  if (
    labels.length < 2 ||
    labels.some(
      (label) =>
        !label ||
        label.length > 63 ||
        !/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(label),
    )
  ) {
    throw new TypeError('域名格式不正确');
  }
  return domain;
}

export function normalizeRecordInput(input) {
  const rr = requireText(input.rr, '主机记录', 253);
  if (rr !== '@' && !/^[A-Za-z0-9_*.-]+$/.test(rr)) {
    throw new TypeError('主机记录格式不正确');
  }

  const type = requireText(input.type, '记录类型', 16).toUpperCase();
  if (!RECORD_TYPES.has(type)) throw new TypeError('不支持该记录类型');

  const value = requireText(input.value, '记录值', 2048);
  const ttl = Number(input.ttl ?? 600);
  if (!Number.isInteger(ttl) || ttl < 1 || ttl > 86400) {
    throw new TypeError('TTL必须是1到86400之间的整数');
  }

  const line = input.line ? requireText(input.line, '解析线路', 64) : 'default';
  const normalized = { rr, type, value, ttl, line };
  if (type === 'MX') {
    const priority = Number(input.priority ?? 10);
    if (!Number.isInteger(priority) || priority < 1 || priority > 50) {
      throw new TypeError('MX优先级必须是1到50之间的整数');
    }
    normalized.priority = priority;
  }
  return normalized;
}

export class AliyunDnsClient {
  constructor({ accessKeyId, accessKeySecret, fetchImpl = globalThis.fetch }) {
    this.credentials = { accessKeyId, accessKeySecret };
    this.fetchImpl = fetchImpl;
  }

  async request(action, parameters) {
    const url = createSignedUrl(action, parameters, this.credentials);
    let response;
    try {
      response = await this.fetchImpl(url, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(20_000),
      });
    } catch (error) {
      throw new AliyunApiError(`连接阿里云DNS失败：${error.message}`, 'NetworkError');
    }

    let result;
    try {
      result = await response.json();
    } catch {
      throw new AliyunApiError(`阿里云DNS返回了无法解析的响应（HTTP ${response.status}）`);
    }

    if (!response.ok || result.Code) {
      const message = String(result.Message || `HTTP ${response.status}`)
        .replaceAll(this.credentials.accessKeyId, '[REDACTED]')
        .replaceAll(this.credentials.accessKeySecret, '[REDACTED]');
      throw new AliyunApiError(message, result.Code || 'AliyunApiError');
    }
    return result;
  }

  async listRecords(domain) {
    const records = [];
    let pageNumber = 1;
    let totalCount = 0;
    do {
      const result = await this.request('DescribeDomainRecords', {
        DomainName: domain,
        PageNumber: pageNumber,
        PageSize: 500,
      });
      const batch = result.DomainRecords?.Record || [];
      totalCount = Number(result.TotalCount || 0);
      records.push(...batch);
      if (!batch.length) break;
      pageNumber += 1;
    } while (records.length < totalCount);
    return records;
  }

  async getRecord(recordId) {
    return this.request('DescribeDomainRecordInfo', { RecordId: recordId });
  }

  async createRecord(domain, input) {
    const record = normalizeRecordInput(input);
    const result = await this.request('AddDomainRecord', {
      DomainName: domain,
      RR: record.rr,
      Type: record.type,
      Value: record.value,
      TTL: record.ttl,
      Line: record.line,
      ...(record.priority ? { Priority: record.priority } : {}),
    });
    return this.getRecord(result.RecordId);
  }

  async updateRecord(recordId, input) {
    const record = normalizeRecordInput(input);
    await this.request('UpdateDomainRecord', {
      RecordId: recordId,
      RR: record.rr,
      Type: record.type,
      Value: record.value,
      TTL: record.ttl,
      Line: record.line,
      ...(record.priority ? { Priority: record.priority } : {}),
    });
    return this.getRecord(recordId);
  }

  async setRecordStatus(recordId, enabled) {
    await this.request('SetDomainRecordStatus', {
      RecordId: recordId,
      Status: enabled ? 'ENABLE' : 'DISABLE',
    });
    return this.getRecord(recordId);
  }

  async deleteRecord(recordId) {
    await this.request('DeleteDomainRecord', { RecordId: recordId });
    return { recordId };
  }
}
