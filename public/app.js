import {
  applyTranslations,
  formatDate,
  localizeApiError,
  resolveLocale,
  resolveToastMessage,
  translate,
} from './i18n.js';

const LOCALE_STORAGE_KEY = 'dnsAdminLocale';

const elements = {
  adminToken: document.querySelector('#adminToken'),
  cancelDialogButton: document.querySelector('#cancelDialogButton'),
  closeDialogButton: document.querySelector('#closeDialogButton'),
  connectionState: document.querySelector('#connectionState'),
  createButton: document.querySelector('#createButton'),
  dialogTitle: document.querySelector('#dialogTitle'),
  disabledCount: document.querySelector('#disabledCount'),
  domainSelect: document.querySelector('#domainSelect'),
  emptyState: document.querySelector('#emptyState'),
  enabledCount: document.querySelector('#enabledCount'),
  lastUpdated: document.querySelector('#lastUpdated'),
  languageToggle: document.querySelector('#languageToggle'),
  priorityField: document.querySelector('#priorityField'),
  recordDialog: document.querySelector('#recordDialog'),
  recordFilter: document.querySelector('#recordFilter'),
  recordForm: document.querySelector('#recordForm'),
  recordId: document.querySelector('#recordId'),
  recordLine: document.querySelector('#recordLine'),
  recordPriority: document.querySelector('#recordPriority'),
  recordRows: document.querySelector('#recordRows'),
  recordRR: document.querySelector('#recordRR'),
  recordsTitle: document.querySelector('#recordsTitle'),
  recordTTL: document.querySelector('#recordTTL'),
  recordType: document.querySelector('#recordType'),
  recordValue: document.querySelector('#recordValue'),
  refreshButton: document.querySelector('#refreshButton'),
  saveButton: document.querySelector('#saveButton'),
  toast: document.querySelector('#toast'),
  tokenField: document.querySelector('#tokenField'),
  totalCount: document.querySelector('#totalCount'),
};

const state = {
  authRequired: false,
  connection: { key: 'connection.waiting', status: '' },
  lastUpdatedAt: null,
  locale: resolveLocale(localStorage.getItem(LOCALE_STORAGE_KEY), navigator.languages),
  records: [],
  saving: false,
  toast: null,
  toastTimer: null,
};

function t(key, variables) {
  return translate(state.locale, key, variables);
}

function renderToast() {
  if (!state.toast) return;
  elements.toast.textContent = resolveToastMessage(state.locale, state.toast);
  elements.toast.className = `toast visible ${state.toast.type === 'error' ? 'error' : ''}`;
}

function showToast(toast, type = 'success') {
  clearTimeout(state.toastTimer);
  state.toast = { ...toast, type };
  renderToast();
  state.toastTimer = setTimeout(() => {
    state.toast = null;
    elements.toast.className = 'toast';
  }, 3200);
}

function setConnection(key, status = '') {
  state.connection = { key, status };
  elements.connectionState.className = `connection-state ${status}`;
  elements.connectionState.querySelector('span:last-child').textContent = t(key);
}

async function api(path, options = {}) {
  const headers = { Accept: 'application/json', ...(options.headers || {}) };
  const token = elements.adminToken.value.trim();
  if (token) headers['X-Admin-Token'] = token;
  if (options.body) headers['Content-Type'] = 'application/json';

  const response = await fetch(path, { ...options, headers });
  const data = await response.json().catch(() => ({ message: `HTTP ${response.status}` }));
  if (!response.ok) {
    throw new Error(localizeApiError(state.locale, data.message || `HTTP ${response.status}`));
  }
  return data;
}

function createCell(value, className = '') {
  const cell = document.createElement('td');
  cell.textContent = value ?? '—';
  if (className) cell.className = className;
  return cell;
}

function createAction(label, handler, danger = false) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `text-button${danger ? ' danger' : ''}`;
  button.textContent = label;
  button.addEventListener('click', handler);
  return button;
}

function recordMatchesFilter(record, filter) {
  if (!filter) return true;
  return [record.RR, record.Type, record.Value, record.Line]
    .filter(Boolean)
    .some((value) => String(value).toLowerCase().includes(filter));
}

function renderRecords() {
  const filter = elements.recordFilter.value.trim().toLowerCase();
  const records = state.records.filter((record) => recordMatchesFilter(record, filter));
  elements.recordRows.replaceChildren();
  elements.emptyState.hidden = records.length > 0;
  elements.recordRows.closest('table').hidden = records.length === 0;

  if (!records.length) {
    const emptyKey = state.records.length
      ? 'filtered'
      : elements.domainSelect.value
        ? 'domain'
        : 'initial';
    elements.emptyState.querySelector('strong').textContent = t(`empty.${emptyKey}Title`);
    elements.emptyState.querySelector('span').textContent = t(`empty.${emptyKey}Body`);
    return;
  }

  for (const record of records) {
    const row = document.createElement('tr');
    row.append(createCell(record.RR, 'code'));

    const typeCell = document.createElement('td');
    const typeBadge = document.createElement('span');
    typeBadge.className = 'record-type';
    typeBadge.textContent = record.Type;
    typeCell.append(typeBadge);
    row.append(typeCell);

    const value = record.Type === 'MX'
      ? t('record.priority', { value: record.Value, priority: record.Priority })
      : record.Value;
    row.append(createCell(value, 'record-value code'));
    row.append(createCell(record.Line || 'default'));
    row.append(createCell(record.TTL, 'code'));

    const statusCell = document.createElement('td');
    const statusBadge = document.createElement('span');
    const enabled = record.Status === 'ENABLE';
    statusBadge.className = `status-badge${enabled ? '' : ' disabled'}`;
    statusBadge.textContent = t(enabled ? 'record.enabled' : 'record.disabled');
    statusCell.append(statusBadge);
    row.append(statusCell);

    const actionsCell = document.createElement('td');
    actionsCell.className = 'actions-column';
    const actions = document.createElement('div');
    actions.className = 'row-actions';
    actions.append(
      createAction(t('record.edit'), () => openRecordDialog(record)),
      createAction(t(enabled ? 'record.disable' : 'record.enable'), () => toggleRecord(record)),
      createAction(t('record.delete'), () => deleteRecord(record), true),
    );
    actionsCell.append(actions);
    row.append(actionsCell);
    elements.recordRows.append(row);
  }
}

function updateSummary() {
  const enabled = state.records.filter((record) => record.Status === 'ENABLE').length;
  elements.totalCount.textContent = state.records.length;
  elements.enabledCount.textContent = enabled;
  elements.disabledCount.textContent = state.records.length - enabled;
}

async function loadRecords({ quiet = false } = {}) {
  const domain = elements.domainSelect.value;
  if (!domain) return;
  if (state.authRequired && !elements.adminToken.value.trim()) {
    setConnection('connection.tokenRequired', 'error');
    if (!quiet) showToast({ key: 'toast.tokenRequired' }, 'error');
    return;
  }

  elements.refreshButton.disabled = true;
  setConnection('connection.loading');
  try {
    const result = await api(`/api/records?domain=${encodeURIComponent(domain)}`);
    state.records = result.records || [];
    updateSummary();
    renderRecords();
    state.lastUpdatedAt = new Date();
    elements.recordsTitle.textContent = t('records.title', { domain });
    elements.lastUpdated.textContent = t('records.updatedAt', {
      date: formatDate(state.locale, state.lastUpdatedAt),
    });
    setConnection('connection.healthy', 'connected');
    if (!quiet) showToast({ key: 'toast.loaded', variables: { count: state.records.length } });
  } catch (error) {
    setConnection('connection.failed', 'error');
    showToast({ message: error.message }, 'error');
  } finally {
    elements.refreshButton.disabled = false;
  }
}

function updatePriorityVisibility() {
  elements.priorityField.hidden = elements.recordType.value !== 'MX';
  elements.recordPriority.required = elements.recordType.value === 'MX';
}

function openRecordDialog(record = null) {
  elements.recordForm.reset();
  elements.recordTTL.value = '600';
  elements.recordPriority.value = '10';
  elements.recordLine.value = record?.Line || 'default';
  elements.recordId.value = record?.RecordId || '';
  elements.recordRR.value = record?.RR || '';
  elements.recordType.value = record?.Type || 'A';
  elements.recordValue.value = record?.Value || '';
  elements.recordTTL.value = String(record?.TTL || 600);
  elements.recordPriority.value = String(record?.Priority || 10);
  elements.dialogTitle.textContent = t(record ? 'dialog.editTitle' : 'dialog.createTitle');
  updatePriorityVisibility();
  elements.recordDialog.showModal();
  elements.recordRR.focus();
}

function getFormPayload() {
  return {
    domain: elements.domainSelect.value,
    rr: elements.recordRR.value.trim(),
    type: elements.recordType.value,
    value: elements.recordValue.value.trim(),
    ttl: Number(elements.recordTTL.value),
    line: elements.recordLine.value || 'default',
    ...(elements.recordType.value === 'MX'
      ? { priority: Number(elements.recordPriority.value) }
      : {}),
  };
}

async function saveRecord(event) {
  event.preventDefault();
  if (!elements.recordForm.reportValidity()) return;
  const recordId = elements.recordId.value;
  elements.saveButton.disabled = true;
  state.saving = true;
  elements.saveButton.textContent = t('dialog.saving');
  try {
    await api(recordId ? `/api/records/${recordId}` : '/api/records', {
      method: recordId ? 'PUT' : 'POST',
      body: JSON.stringify(getFormPayload()),
    });
    elements.recordDialog.close();
    showToast({ key: recordId ? 'toast.updated' : 'toast.created' });
    await loadRecords({ quiet: true });
  } catch (error) {
    showToast({ message: error.message }, 'error');
  } finally {
    elements.saveButton.disabled = false;
    state.saving = false;
    elements.saveButton.textContent = t('dialog.save');
  }
}

async function toggleRecord(record) {
  const enabled = record.Status !== 'ENABLE';
  try {
    await api(`/api/records/${record.RecordId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ enabled }),
    });
    showToast({ key: enabled ? 'toast.enabled' : 'toast.disabled' });
    await loadRecords({ quiet: true });
  } catch (error) {
    showToast({ message: error.message }, 'error');
  }
}

async function deleteRecord(record) {
  const fullName = record.RR === '@'
    ? elements.domainSelect.value
    : `${record.RR}.${elements.domainSelect.value}`;
  if (!window.confirm(t('confirm.delete', { name: fullName, type: record.Type }))) return;
  try {
    await api(`/api/records/${record.RecordId}`, { method: 'DELETE' });
    showToast({ key: 'toast.deleted' });
    await loadRecords({ quiet: true });
  } catch (error) {
    showToast({ message: error.message }, 'error');
  }
}

async function initialize() {
  try {
    const config = await api('/api/config');
    state.authRequired = config.authRequired;
    elements.tokenField.hidden = !state.authRequired;
    elements.adminToken.value = sessionStorage.getItem('dnsAdminToken') || '';
    for (const domain of config.allowedDomains || []) {
      const option = document.createElement('option');
      option.value = domain;
      option.textContent = domain;
      elements.domainSelect.append(option);
    }
    if (!state.authRequired || elements.adminToken.value) await loadRecords({ quiet: true });
  } catch (error) {
    setConnection('connection.unavailable', 'error');
    showToast({ message: error.message }, 'error');
  }
}

elements.adminToken.addEventListener('change', () => {
  sessionStorage.setItem('dnsAdminToken', elements.adminToken.value.trim());
  loadRecords({ quiet: true });
});
elements.cancelDialogButton.addEventListener('click', () => elements.recordDialog.close());
elements.closeDialogButton.addEventListener('click', () => elements.recordDialog.close());
elements.createButton.addEventListener('click', () => openRecordDialog());
elements.domainSelect.addEventListener('change', () => loadRecords({ quiet: true }));
elements.languageToggle.addEventListener('click', toggleLocale);
elements.recordFilter.addEventListener('input', renderRecords);
elements.recordForm.addEventListener('submit', saveRecord);
elements.recordType.addEventListener('change', updatePriorityVisibility);
elements.refreshButton.addEventListener('click', () => loadRecords());

function renderLocale() {
  document.documentElement.lang = state.locale;
  applyTranslations(document, state.locale);
  elements.languageToggle.setAttribute('aria-label', t('language.switch'));
  setConnection(state.connection.key, state.connection.status);
  renderRecords();
  elements.recordsTitle.textContent = elements.domainSelect.value
    ? t('records.title', { domain: elements.domainSelect.value })
    : t('records.heading');
  elements.lastUpdated.textContent = state.lastUpdatedAt
    ? t('records.updatedAt', { date: formatDate(state.locale, state.lastUpdatedAt) })
    : t('records.notQueried');
  elements.dialogTitle.textContent = elements.recordId.value
    ? t('dialog.editTitle')
    : t('dialog.createTitle');
  elements.saveButton.textContent = state.saving ? t('dialog.saving') : t('dialog.save');
  renderToast();
}

function toggleLocale() {
  state.locale = state.locale === 'en' ? 'zh-CN' : 'en';
  localStorage.setItem(LOCALE_STORAGE_KEY, state.locale);
  renderLocale();
}

renderLocale();
initialize();
