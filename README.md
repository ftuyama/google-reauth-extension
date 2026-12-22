<div align="center">

<img src="icons/icon128.png" alt="" width="72" height="72" />

<h1>Google Re-auth Helper</h1>

<p>
  <strong>Skip Google's daily “Verify it's you” prompt.</strong><br />
  Save your password once. The extension fills it and signs you in every time Google asks again.
</p>

<p>
  <a href="https://chromewebstore.google.com/detail/google-re-auth-helper/pjnhabfidohheomiidminkleemmpdfoj"><b>▸ Add to Chrome / Brave</b></a> ·
  <a href="#-install-from-source">Install from source</a> ·
  <a href="#-one-time-setup">Setup</a> ·
  <a href="#-security">Security</a>
</p>

<p>
  <a href="https://chromewebstore.google.com/detail/google-re-auth-helper/pjnhabfidohheomiidminkleemmpdfoj"><img src="https://img.shields.io/badge/Chrome%20Web%20Store-install-4285F4?logo=googlechrome&logoColor=white" alt="Chrome Web Store" /></a>
  <a href="https://github.com/ftuyama/google-reauth-extension/actions/workflows/pages.yml"><img src="https://github.com/ftuyama/google-reauth-extension/actions/workflows/pages.yml/badge.svg" alt="Pages" /></a>
  <img src="https://img.shields.io/badge/Brave%20·%20Chromium-Manifest%20V3-555" alt="Brave and Chromium, Manifest V3" />
  <img src="https://img.shields.io/badge/stored-on%20your%20machine%20only-2ea44f" alt="Stored locally only" />
</p>

<p>
  <img src="docs/readme-hero.webp" alt="The Google Re-auth Helper landing page: skip the Verify it's you prompt" width="880" />
  <br />
  <sub><i>One password save. Then the prompt closes itself.</i></sub>
</p>

</div>

---

## 😤 “Verify it's you” — again

Once a day, sometimes more, Google decides it doesn't recognise your session. You get the same password screen you've passed a hundred times.

Browsers do not let extensions read saved passwords silently — it's a security boundary, and a good one. That leaves two options:

- Click through it yourself, every single day, on every machine.
- Or store the password **once, locally**, and let this extension do the typing.

## ✅ What it does automatically

1. Clicks **Next** on the account confirmation step.
2. Fills the password field.
3. Clicks **Next** / **Sign in**.

Then it gets out of the way. No dashboard, no popup to dismiss, no “rate us” screen.

## 🔒 Security

| | |
|---|---|
| **Local only** | The password is stored in `chrome.storage.local` on your machine — never transmitted anywhere. |
| **Scoped by design** | The extension runs only on `https://accounts.google.com/*`. |
| **You stay in control** | You can remove the saved password from the popup at any time. |
| **No workarounds** | It doesn't try to bypass 2FA, security keys or phone prompts. |

## 🚀 Install

### From the Chrome Web Store

[**Add to Chrome / Brave**](https://chromewebstore.google.com/detail/google-re-auth-helper/pjnhabfidohheomiidminkleemmpdfoj) — one click, updates automatically.

### From source

1. Open `brave://extensions`
2. Enable **Developer mode** (top right)
3. Click **Load unpacked**
4. Select this folder: `~/google-reauth-extension`
5. Pin the extension to the toolbar

## ⚙️ One-time setup

1. Open a Google re-auth tab (`accounts.google.com`)
2. Click the extension icon
3. Enter your Google password → **Save password**

After that, re-auth is **fully automatic** — no clicks needed on future sign-ins.

## 🩺 Troubleshooting

| Symptom | What to try |
|---|---|
| Nothing happens | Reload the extension on `brave://extensions` |
| Password not filled | Open the popup and save your password again |
| Wrong account | Save the password while on that account's sign-in page |

## 🚫 Not supported

2FA, SMS, security keys and “Tap Yes on your phone”. If Google asks for a second factor, it will still ask — this extension only handles the password step.

## 🌐 Landing page translations

`docs/` is the GitHub Pages site. The English page is `docs/index.html`; the other 14 locales are generated:

```sh
node scripts/i18n/build.mjs
```

- Copy per language: `scripts/i18n/translations.mjs`
- Language list, slugs, URLs: `LANGS` in the same file
- Output: `docs/<slug>/index.html` plus `docs/sitemap.xml` with the `hreflang` alternates

Re-run the script after changing translations, and add the matching `hreflang` link (or the new language) to `docs/index.html`, which is hand-written.
