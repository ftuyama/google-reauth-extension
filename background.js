function getProfileEmail() {
  return new Promise((resolve) => {
    if (!chrome.identity?.getProfileUserInfo) {
      resolve(null);
      return;
    }
    chrome.identity.getProfileUserInfo((info) => resolve(info?.email || null));
  });
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.action !== 'getProfileEmail') return false;

  getProfileEmail()
    .then((email) => sendResponse({ ok: Boolean(email), email }))
    .catch(() => sendResponse({ ok: false, email: null }));

  return true;
});
