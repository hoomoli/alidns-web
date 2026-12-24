import assert from 'node:assert/strict';
import test from 'node:test';

import {
  applyTranslations,
  formatDate,
  localizeApiError,
  normalizeLocale,
  resolveToastMessage,
  resolveLocale,
  translate,
} from '../public/i18n.js';

test('applies text, placeholder, and accessible-label translations', () => {
  const heading = { dataset: { i18n: 'app.heading' }, textContent: '' };
  const consoleLabel = { dataset: { i18n: 'app.consoleLabel' }, textContent: '' };
  const recordsLabel = { dataset: { i18n: 'records.eyebrow' }, textContent: '' };
  const dialogLabel = { dataset: { i18n: 'dialog.eyebrow' }, textContent: '' };
  const input = {
    dataset: { i18nPlaceholder: 'filters.searchPlaceholder' },
    placeholder: '',
  };
  const close = {
    dataset: { i18nAriaLabel: 'dialog.close' },
    setAttribute(name, value) { this[name] = value; },
  };
  const groups = new Map([
    ['[data-i18n]', [heading, consoleLabel, recordsLabel, dialogLabel]],
    ['[data-i18n-placeholder]', [input]],
    ['[data-i18n-aria-label]', [close]],
  ]);
  const root = { querySelectorAll: (selector) => groups.get(selector) || [] };

  applyTranslations(root, 'zh-CN');

  assert.equal(heading.textContent, '\u57df\u540d\u89e3\u6790\u7ba1\u7406');
  assert.equal(consoleLabel.textContent, '\u963f\u91cc\u4e91 DNS \u63a7\u5236\u53f0');
  assert.equal(recordsLabel.textContent, '\u89e3\u6790\u8bb0\u5f55');
  assert.equal(dialogLabel.textContent, 'DNS \u8bb0\u5f55');
  assert.equal(input.placeholder, '\u4e3b\u673a\u8bb0\u5f55\u3001\u7c7b\u578b\u6216\u6307\u5411');
  assert.equal(close['aria-label'], '\u5173\u95ed');
});

test('rerenders keyed toast content but preserves raw error text', () => {
  assert.equal(
    resolveToastMessage('zh-CN', { key: 'toast.loaded', variables: { count: 3 } }),
    '\u5df2\u52a0\u8f7d 3 \u6761\u8bb0\u5f55',
  );
  assert.equal(
    resolveToastMessage('en', { key: 'toast.loaded', variables: { count: 3 } }),
    'Loaded 3 records',
  );
  assert.equal(
    resolveToastMessage('zh-CN', { message: 'InvalidRR.ARecord' }),
    'InvalidRR.ARecord',
  );
});

test('normalizes supported English and Chinese locale variants', () => {
  assert.equal(normalizeLocale('en-US'), 'en');
  assert.equal(normalizeLocale('zh-Hans-CN'), 'zh-CN');
  assert.equal(normalizeLocale('fr-FR'), null);
});

test('prefers a saved locale and falls back through browser locales to English', () => {
  assert.equal(resolveLocale('zh-CN', ['en-US']), 'zh-CN');
  assert.equal(resolveLocale('fr-FR', ['de-DE', 'zh-Hans']), 'zh-CN');
  assert.equal(resolveLocale(null, ['de-DE']), 'en');
});

test('translates and interpolates dynamic values', () => {
  assert.equal(translate('en', 'toast.loaded', { count: 3 }), 'Loaded 3 records');
  assert.equal(translate('zh-CN', 'toast.loaded', { count: 3 }), '已加载 3 条记录');
  assert.equal(translate('en', 'missing.key'), 'missing.key');
});

test('formats dates with the selected locale', () => {
  const value = new Date('2026-08-07T08:09:10Z');
  assert.notEqual(formatDate('en', value), formatDate('zh-CN', value));
});

test('translates application errors but preserves unknown upstream errors', () => {
  assert.equal(
    localizeApiError('en', '管理令牌不正确'),
    'The admin token is incorrect',
  );
  assert.equal(localizeApiError('en', 'InvalidRR.ARecord'), 'InvalidRR.ARecord');
  assert.equal(
    localizeApiError('zh-CN', '管理令牌不正确'),
    '管理令牌不正确',
  );
});
