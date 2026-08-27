/**
 * Google Re-auth Helper — content script
 * Fully automatic re-auth using a password saved once in extension storage.
 */
(() => {
  'use strict';

  if (window.__googleReauthHelperLoaded) return;
  window.__googleReauthHelperLoaded = true;

  const MAX_ACTIONS = 10;
  const COOLDOWN_MS = 2000;
  const ACTION_DEBOUNCE_MS = 300;
  const STORAGE_KEY = 'savedPasswords';
  const EMAIL_RE = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  const BUTTON_LABELS = ['next', 'continue', 'sign in', 'try again'];
  const REAUTH_URL_HINTS = [
    '/signin/confirmidentifier',
    '/signin/challenge/pwd',
    '/v3/signin/challenge/pwd',
    '/signin/info/sessionexpired',
    '/signin/challenge',
    'challenge/pwd',
    'challenge/pk',
  ];
  const REAUTH_TEXT_HINTS = [
    "verify it's you",
    'to help keep your account secure',
    'enter your password',
    'enter password',
    'welcome',
    'not signed in',
    'session ended because there was no activity',
  ];
  const SESSION_EMAIL_KEY = 'googleReauthHelperEmail';
  const PASSWORD_SELECTORS = [
    'input[type="password"]',
    'input[name="Passwd"]',
    'input[name="password"]',
    'input[autocomplete="current-password"]',
  ];
  const EMAIL_SELECTORS = [
    'input[name="identifier"]',
    'input[type="email"]',
    'input[name="Email"]',
    'input[type="hidden"][name="Email"]',
    '#hiddenEmail',
    '#identifierId',
  ];

  let actionCount = 0;
  let lastFlowAt = 0;
  let running = false;
  let scheduled = null;
  let sessionLoginEmail = null;
  const clickedButtons = new WeakSet();

  function isAccountsHost() {
    return location.hostname === 'accounts.google.com';
  }

  function bodyText() {
    return (document.body && document.body.innerText) || '';
  }

  function visible(el) {
    if (!el || !(el instanceof Element)) return false;
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
      return false;
    }
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function normalizeLabel(s) {
    return (s || '').replace(/\s+/g, ' ').trim().toLowerCase();
  }

  function normalizeEmail(s) {
    return (s || '').trim().toLowerCase();
  }

  function isEmail(s) {
    return EMAIL_RE.test(normalizeEmail(s));
  }

  function buttonLabel(el) {
    return normalizeLabel(el.getAttribute('aria-label') || el.textContent || el.value || '');
  }

  function isEnabledButton(el) {
    return visible(el) && !el.disabled && el.getAttribute('aria-disabled') !== 'true';
  }

  function findPasswordField() {
    for (const sel of PASSWORD_SELECTORS) {
      for (const el of document.querySelectorAll(sel)) {
        if (visible(el)) return el;
      }
    }
    return null;
  }

  function detectReauthPage() {
    if (!isAccountsHost()) return false;
    if (findPasswordField()) return true;
    const path = location.pathname.toLowerCase();
    if (REAUTH_URL_HINTS.some((h) => path.includes(h))) return true;
    const text = bodyText().toLowerCase();
    return REAUTH_TEXT_HINTS.some((h) => text.includes(h));
  }

  function findNextButton(preferPasswordStep) {
    const preferred = preferPasswordStep
      ? document.querySelector('#passwordNext')
      : document.querySelector('#identifierNext');
    if (preferred && isEnabledButton(preferred)) return preferred;

    const candidates = [
      document.querySelector('#passwordNext'),
      document.querySelector('#identifierNext'),
      ...document.querySelectorAll('button'),
      ...document.querySelectorAll('[role="button"]'),
    ];

    return (
      candidates.find((el) => {
        if (!isEnabledButton(el)) return false;
        const label = buttonLabel(el);
        return BUTTON_LABELS.some((wanted) => label === wanted || label.startsWith(`${wanted} `));
      }) || null
    );
  }

  function clickElement(el) {
    if (!el || actionCount >= MAX_ACTIONS || clickedButtons.has(el)) return false;
    clickedButtons.add(el);
    actionCount += 1;
    el.focus();
    el.click();
    return true;
  }

  function cacheSessionEmail(email) {
    sessionLoginEmail = normalizeEmail(email);
    try {
      sessionStorage.setItem(SESSION_EMAIL_KEY, sessionLoginEmail);
    } catch {
      // ignore
    }
  }

  function detectLoginEmail() {
    try {
      const cached = sessionStorage.getItem(SESSION_EMAIL_KEY);
      if (cached && isEmail(cached)) sessionLoginEmail = normalizeEmail(cached);
    } catch {
      // ignore
    }

    for (const sel of EMAIL_SELECTORS) {
      const input = document.querySelector(sel);
      if (input?.value && isEmail(input.value)) {
        cacheSessionEmail(input.value);
        return sessionLoginEmail;
      }
    }

    for (const el of document.querySelectorAll('[data-email], [data-identifier]')) {
      const raw = el.getAttribute('data-email') || el.getAttribute('data-identifier');
      if (raw && isEmail(raw)) {
        cacheSessionEmail(raw);
        return sessionLoginEmail;
      }
    }

    for (const el of document.querySelectorAll('div[dir="ltr"], span[dir="ltr"]')) {
      if (!visible(el)) continue;
      const text = (el.textContent || '').trim();
      if (isEmail(text)) {
        cacheSessionEmail(text);
        return sessionLoginEmail;
      }
    }

    const matches = [...bodyText().matchAll(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g)]
      .map((m) => normalizeEmail(m[0]))
      .filter((e) => !e.endsWith('@google.com') && !e.endsWith('@chromium.org'));
    if (matches.length >= 1) {
      cacheSessionEmail(matches[0]);
      return sessionLoginEmail;
    }

    return sessionLoginEmail;
  }

  async function detectLoginEmailAsync() {
    const fromPage = detectLoginEmail();
    if (fromPage) return fromPage;

    try {
      const response = await chrome.runtime.sendMessage({ action: 'getProfileEmail' });
      if (response?.ok && response.email && isEmail(response.email)) {
        cacheSessionEmail(response.email);
      }
    } catch {
      // ignore
    }

    return sessionLoginEmail;
  }

  async function readSavedPasswords() {
    try {
      const data = await chrome.storage.local.get(STORAGE_KEY);
      return data[STORAGE_KEY] || {};
    } catch {
      return {};
    }
  }

  async function getStoredPassword(email) {
    const saved = await readSavedPasswords();
    const key = normalizeEmail(email);
    if (key && saved[key]) return saved[key];
    const entries = Object.entries(saved);
    return entries.length === 1 ? entries[0][1] : null;
  }

  function setFieldValue(field, value) {
    field.focus();
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    setter.call(field, value);
    field.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: value }));
    field.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async function fillPasswordAndSubmit(field) {
    const email = await detectLoginEmailAsync();
    const password = await getStoredPassword(email);
    if (!password) {
      console.info('[Google Re-auth Helper] No saved password — open the extension popup and save it once.');
      return { ok: false, reason: 'no_password_saved' };
    }

    if (!field.value) {
      setFieldValue(field, password);
    }

    await sleep(ACTION_DEBOUNCE_MS);
    const next = findNextButton(true);
    return {
      ok: true,
      step: 'password',
      filled: true,
      submitted: next ? clickElement(next) : false,
    };
  }

  async function runFlow() {
    if (!isAccountsHost()) return { ok: false, reason: 'wrong_host' };

    const passwordField = findPasswordField();
    if (!detectReauthPage()) return { ok: false, reason: 'not_reauth' };
    if (running) return { ok: false, reason: 'busy' };

    const now = Date.now();
    const onPasswordStep = Boolean(passwordField);
    if (!onPasswordStep && now - lastFlowAt < COOLDOWN_MS) {
      return { ok: false, reason: 'cooldown' };
    }

    running = true;
    lastFlowAt = now;

    try {
      if (onPasswordStep) {
        actionCount = 0;
        return fillPasswordAndSubmit(passwordField);
      }

      detectLoginEmail();
      const confirmButton = findNextButton(false);
      if (confirmButton && clickElement(confirmButton)) {
        return { ok: true, step: 'confirm' };
      }

      return { ok: false, reason: 'no_controls' };
    } finally {
      running = false;
    }
  }

  function scheduleRun() {
    if (scheduled) clearTimeout(scheduled);
    scheduled = setTimeout(() => {
      scheduled = null;
      runFlow();
    }, ACTION_DEBOUNCE_MS);
  }

  function startObserver() {
    if (!document.body) return;
    const observer = new MutationObserver(() => {
      if (detectReauthPage()) scheduleRun();
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  function hookHistory(method) {
    const original = history[method];
    history[method] = function (...args) {
      const result = original.apply(this, args);
      scheduleRun();
      return result;
    };
  }

  const messageHandlers = {
    getLoginEmail: async () => {
      const email = await detectLoginEmailAsync();
      return { ok: Boolean(email), email };
    },
    savePassword: async (msg) => {
      const email = normalizeEmail(msg.email);
      const value = typeof msg.password === 'string' ? msg.password : '';
      if (!email || !value) return { ok: false, reason: 'invalid' };
      const saved = await readSavedPasswords();
      saved[email] = value;
      await chrome.storage.local.set({ [STORAGE_KEY]: saved });
      return { ok: true, email };
    },
    hasPassword: async () => {
      const email = await detectLoginEmailAsync();
      const password = await getStoredPassword(email);
      return { ok: Boolean(password) };
    },
  };

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    const handler = msg && messageHandlers[msg.action];
    if (!handler) {
      sendResponse({ ok: false, reason: 'unknown' });
      return false;
    }

    handler(msg)
      .then(sendResponse)
      .catch(() => sendResponse({ ok: false, reason: 'error' }));
    return true;
  });

  setInterval(() => {
    if (isAccountsHost() && findPasswordField()) scheduleRun();
  }, 500);

  window.addEventListener('popstate', () => scheduleRun());
  hookHistory('pushState');
  hookHistory('replaceState');

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      startObserver();
      scheduleRun();
    });
  } else {
    startObserver();
    scheduleRun();
  }
})();
