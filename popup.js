(() => {
  'use strict';

  const saveButton = document.getElementById('save');
  const passwordInput = document.getElementById('password');
  const accountEl = document.getElementById('account');
  const status = document.getElementById('status');

  function setStatus(text, kind) {
    status.textContent = text || '';
    status.classList.remove('error', 'ok');
    if (kind) status.classList.add(kind);
  }

  function isAccountsUrl(url) {
    try {
      return new URL(url).hostname === 'accounts.google.com';
    } catch {
      return false;
    }
  }

  async function ensureContentScript(tabId) {
    try {
      await chrome.scripting.executeScript({ target: { tabId }, files: ['content.js'] });
    } catch {
      // already injected
    }
  }

  async function sendToTab(tabId, message) {
    await ensureContentScript(tabId);
    return chrome.tabs.sendMessage(tabId, message);
  }

  async function getActiveAccountsTab() {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id || !isAccountsUrl(tab.url || '')) return null;
    return tab;
  }

  async function detectLoginEmail(tabId) {
    try {
      const result = await sendToTab(tabId, { action: 'getLoginEmail' });
      return result?.ok ? result.email : null;
    } catch {
      return null;
    }
  }

  async function loadPageContext() {
    const tab = await getActiveAccountsTab();
    if (!tab) {
      accountEl.textContent = 'the account on this page';
      setStatus('Save your password once — then re-auth is fully automatic.');
      return;
    }

    const email = await detectLoginEmail(tab.id);
    accountEl.textContent = email || 'the account on this page';

    try {
      const has = await sendToTab(tab.id, { action: 'hasPassword' });
      if (has?.ok) {
        setStatus('Ready — re-auth runs automatically.', 'ok');
      } else {
        setStatus('Save your password once below.', 'error');
      }
    } catch {
      setStatus('Save your password once below.', 'error');
    }
  }

  saveButton.addEventListener('click', async () => {
    const value = passwordInput.value;
    if (!value) {
      setStatus('Enter your Google password.', 'error');
      return;
    }

    saveButton.disabled = true;
    setStatus('Saving…');

    try {
      const tab = await getActiveAccountsTab();
      if (!tab?.id) {
        setStatus('Open a Google sign-in tab first.', 'error');
        return;
      }

      const email = (await detectLoginEmail(tab.id)) || accountEl.textContent;
      if (!email || email === 'the account on this page') {
        setStatus('Could not detect the account email on this page.', 'error');
        return;
      }

      const result = await sendToTab(tab.id, {
        action: 'savePassword',
        email,
        password: value,
      });

      if (result?.ok) {
        passwordInput.value = '';
        accountEl.textContent = email;
        setStatus('Saved — re-auth is now fully automatic.', 'ok');
      } else {
        setStatus('Could not save password.', 'error');
      }
    } catch {
      setStatus('Could not save password.', 'error');
    } finally {
      saveButton.disabled = false;
    }
  });

  loadPageContext();
})();
