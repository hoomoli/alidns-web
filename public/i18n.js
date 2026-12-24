const translations = {
  en: {
    'page.title': 'Alibaba Cloud DNS Admin',
    'app.consoleLabel': 'ALIYUN DNS CONSOLE',
    'app.heading': 'DNS Record Management',
    'language.switch': 'Switch to Chinese',
    'connection.waiting': 'Waiting for connection',
    'connection.tokenRequired': 'Admin token required',
    'connection.loading': 'Loading records',
    'connection.healthy': 'API connected',
    'connection.failed': 'Query failed',
    'connection.unavailable': 'Service unavailable',
    'filters.label': 'Query controls',
    'filters.domain': 'Domain',
    'filters.token': 'Admin token',
    'filters.tokenPlaceholder': 'Enter the server admin token',
    'filters.search': 'Filter records',
    'filters.searchPlaceholder': 'Host, type, or target',
    'actions.refresh': 'Refresh',
    'actions.create': 'Add record',
    'summary.label': 'Record summary',
    'summary.total': 'All records',
    'summary.enabled': 'Enabled',
    'summary.disabled': 'Disabled',
    'records.heading': 'DNS records',
    'records.eyebrow': 'ZONE RECORDS',
    'records.title': '{domain} DNS records',
    'records.notQueried': 'Not queried yet',
    'records.updatedAt': 'Updated {date}',
    'records.host': 'Host',
    'records.type': 'Type',
    'records.value': 'Value',
    'records.line': 'Line',
    'records.ttl': 'TTL',
    'records.status': 'Status',
    'records.actions': 'Actions',
    'empty.initialTitle': 'No records loaded',
    'empty.initialBody': 'Select a domain and refresh the records.',
    'empty.filteredTitle': 'No matching records',
    'empty.filteredBody': 'Try changing the filter.',
    'empty.domainTitle': 'This domain has no DNS records',
    'empty.domainBody': 'Add the first record to get started.',
    'dialog.createTitle': 'Add DNS record',
    'dialog.eyebrow': 'DNS RECORD',
    'dialog.editTitle': 'Edit DNS record',
    'dialog.close': 'Close',
    'dialog.host': 'Host',
    'dialog.hostPlaceholder': 'For example, www; use @ for the zone apex',
    'dialog.type': 'Record type',
    'dialog.value': 'Record value',
    'dialog.valuePlaceholder': 'For example, 192.0.2.10',
    'dialog.ttl': 'TTL (seconds)',
    'dialog.priority': 'MX priority',
    'dialog.note': 'After saving, the server calls the Alibaba Cloud DNS API and reads the record back to confirm the result.',
    'dialog.cancel': 'Cancel',
    'dialog.save': 'Save record',
    'dialog.saving': 'Saving…',
    'record.priority': '{value} (priority {priority})',
    'record.enabled': 'Enabled',
    'record.disabled': 'Disabled',
    'record.edit': 'Edit',
    'record.enable': 'Enable',
    'record.disable': 'Disable',
    'record.delete': 'Delete',
    'toast.tokenRequired': 'Enter the admin token first',
    'toast.loaded': 'Loaded {count} records',
    'toast.updated': 'Record updated',
    'toast.created': 'Record created',
    'toast.enabled': 'Record enabled',
    'toast.disabled': 'Record disabled',
    'toast.deleted': 'Record deleted',
    'confirm.delete': 'Delete the {type} record for {name}? This action cannot be undone.',
  },
  'zh-CN': {
    'page.title': '阿里云 DNS 管理',
    'app.consoleLabel': '阿里云 DNS 控制台',
    'app.heading': '域名解析管理',
    'language.switch': '切换至英文',
    'connection.waiting': '等待连接',
    'connection.tokenRequired': '需要管理令牌',
    'connection.loading': '正在查询',
    'connection.healthy': '接口正常',
    'connection.failed': '查询失败',
    'connection.unavailable': '服务不可用',
    'filters.label': '查询条件',
    'filters.domain': '域名',
    'filters.token': '管理令牌',
    'filters.tokenPlaceholder': '输入服务端管理令牌',
    'filters.search': '筛选记录',
    'filters.searchPlaceholder': '主机记录、类型或指向',
    'actions.refresh': '刷新',
    'actions.create': '新增记录',
    'summary.label': '记录概览',
    'summary.total': '全部记录',
    'summary.enabled': '启用',
    'summary.disabled': '停用',
    'records.heading': '解析记录',
    'records.eyebrow': '解析记录',
    'records.title': '{domain} 解析记录',
    'records.notQueried': '尚未查询',
    'records.updatedAt': '更新于 {date}',
    'records.host': '主机记录',
    'records.type': '类型',
    'records.value': '记录值',
    'records.line': '线路',
    'records.ttl': 'TTL',
    'records.status': '状态',
    'records.actions': '操作',
    'empty.initialTitle': '还没有加载记录',
    'empty.initialBody': '选择域名后点击刷新。',
    'empty.filteredTitle': '没有匹配的记录',
    'empty.filteredBody': '尝试修改筛选条件。',
    'empty.domainTitle': '该域名暂无解析记录',
    'empty.domainBody': '可以点击“新增记录”创建第一条记录。',
    'dialog.createTitle': '新增解析记录',
    'dialog.eyebrow': 'DNS 记录',
    'dialog.editTitle': '编辑解析记录',
    'dialog.close': '关闭',
    'dialog.host': '主机记录',
    'dialog.hostPlaceholder': '例如 www；根域名填 @',
    'dialog.type': '记录类型',
    'dialog.value': '记录值',
    'dialog.valuePlaceholder': '例如 192.0.2.10',
    'dialog.ttl': 'TTL（秒）',
    'dialog.priority': 'MX 优先级',
    'dialog.note': '保存后会由服务端调用阿里云 DNS API，并读回记录确认结果。',
    'dialog.cancel': '取消',
    'dialog.save': '保存记录',
    'dialog.saving': '保存中…',
    'record.priority': '{value}（优先级 {priority}）',
    'record.enabled': '启用',
    'record.disabled': '停用',
    'record.edit': '编辑',
    'record.enable': '启用',
    'record.disable': '停用',
    'record.delete': '删除',
    'toast.tokenRequired': '请先输入管理令牌',
    'toast.loaded': '已加载 {count} 条记录',
    'toast.updated': '记录已更新',
    'toast.created': '记录已创建',
    'toast.enabled': '记录已启用',
    'toast.disabled': '记录已停用',
    'toast.deleted': '记录已删除',
    'confirm.delete': '确定删除 {name} 的 {type} 记录吗？此操作不可撤销。',
  },
};

export function normalizeLocale(value) {
  const locale = String(value || '').trim().toLowerCase();
  if (locale === 'en' || locale.startsWith('en-')) return 'en';
  if (locale === 'zh' || locale.startsWith('zh-')) return 'zh-CN';
  return null;
}

export function resolveLocale(savedLocale, browserLocales = []) {
  for (const candidate of [savedLocale, ...browserLocales]) {
    const locale = normalizeLocale(candidate);
    if (locale) return locale;
  }
  return 'en';
}

export function translate(locale, key, variables = {}) {
  const resolvedLocale = normalizeLocale(locale) || 'en';
  const template = translations[resolvedLocale][key] ?? translations.en[key] ?? key;
  return template.replace(/\{([a-zA-Z][\w]*)\}/g, (match, name) =>
    Object.hasOwn(variables, name) ? String(variables[name]) : match);
}

export function resolveToastMessage(locale, toast) {
  return toast.key ? translate(locale, toast.key, toast.variables) : toast.message;
}

export function applyTranslations(root, locale) {
  for (const element of root.querySelectorAll('[data-i18n]')) {
    element.textContent = translate(locale, element.dataset.i18n);
  }
  for (const element of root.querySelectorAll('[data-i18n-placeholder]')) {
    element.placeholder = translate(locale, element.dataset.i18nPlaceholder);
  }
  for (const element of root.querySelectorAll('[data-i18n-aria-label]')) {
    element.setAttribute('aria-label', translate(locale, element.dataset.i18nAriaLabel));
  }
}

export function formatDate(locale, value) {
  const resolvedLocale = normalizeLocale(locale) || 'en';
  return new Intl.DateTimeFormat(resolvedLocale, {
    dateStyle: 'medium',
    timeStyle: 'medium',
  }).format(new Date(value));
}

const englishApiMessages = new Map([
  ['本机模式只接受回环主机请求', 'Local mode only accepts loopback Host headers'],
  ['拒绝跨站写请求', 'Cross-origin write requests are not allowed'],
  ['管理令牌不正确', 'The admin token is incorrect'],
  ['该域名不在允许管理的列表中', 'This domain is not allowlisted'],
  ['接口不存在', 'API endpoint not found'],
  ['该记录不属于允许管理的域名', 'This record does not belong to an allowlisted domain'],
  ['请求内容过大', 'Request body is too large'],
  ['请求JSON格式不正确', 'Request body is not valid JSON'],
  ['记录ID格式不正确', 'Record ID format is invalid'],
  ['enabled必须是布尔值', 'enabled must be a boolean'],
  ['服务器内部错误', 'Internal server error'],
  ['域名格式不正确', 'Domain format is invalid'],
  ['主机记录格式不正确', 'Host format is invalid'],
  ['不支持该记录类型', 'Record type is not supported'],
  ['TTL必须是1到86400之间的整数', 'TTL must be an integer from 1 to 86400'],
  ['MX优先级必须是1到50之间的整数', 'MX priority must be an integer from 1 to 50'],
]);

const englishFields = new Map([
  ['域名', 'Domain'],
  ['主机记录', 'Host'],
  ['记录类型', 'Record type'],
  ['记录值', 'Record value'],
  ['解析线路', 'DNS line'],
]);

export function localizeApiError(locale, message) {
  const text = String(message || '');
  if (normalizeLocale(locale) !== 'en') return text;
  if (englishApiMessages.has(text)) return englishApiMessages.get(text);

  for (const [source, target] of englishFields) {
    if (text === `${source}不能为空`) return `${target} is required`;
    if (text === `${source}包含非法字符`) return `${target} contains invalid characters`;
    const length = text.match(new RegExp(`^${source}长度不能超过(\\d+)$`));
    if (length) return `${target} must not exceed ${length[1]} characters`;
  }

  const networkPrefix = '连接阿里云DNS失败：';
  if (text.startsWith(networkPrefix)) {
    return `Failed to connect to Alibaba Cloud DNS: ${text.slice(networkPrefix.length)}`;
  }
  const invalidResponse = text.match(/^阿里云DNS返回了无法解析的响应（HTTP (\d+)）$/);
  if (invalidResponse) {
    return `Alibaba Cloud DNS returned an invalid response (HTTP ${invalidResponse[1]})`;
  }
  return text;
}
