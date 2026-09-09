# Google Re-auth Helper (Brave / Chromium)

Automatically clicks through Google's daily **"Verify it's you"** re-auth page.

Browsers do not let extensions read saved passwords silently. This extension stores your Google password **once** locally, then fills and submits it automatically every time.

## Install (Chrome Web Store)

[**Add to Chrome / Brave**](https://chromewebstore.google.com/detail/google-re-auth-helper/pjnhabfidohheomiidminkleemmpdfoj)

## Install (unpacked)

1. Open `brave://extensions`
2. Enable **Developer mode** (top right)
3. Click **Load unpacked**
4. Select this folder: `~/google-reauth-extension`
5. Pin the extension to the toolbar

## One-time setup

1. Open a Google re-auth tab (`accounts.google.com`)
2. Click the extension icon
3. Enter your Google password → **Save password**

After that, re-auth is **fully automatic** — no clicks needed on future sign-ins.

## What it does automatically

1. Clicks **Next** on the account confirmation step
2. Fills the password field
3. Clicks **Next** / **Sign in**

## Troubleshooting

| Symptom | What to try |
|---------|-------------|
| Nothing happens | Reload the extension on `brave://extensions` |
| Password not filled | Open the popup and save your password again |
| Wrong account | Save the password while on that account's sign-in page |

## Security

- Password is stored locally in extension storage (`chrome.storage.local`) on your machine only
- Runs only on `https://accounts.google.com/*`
- Never transmitted anywhere

## Not supported

- 2FA / SMS / security key / "Tap Yes on your phone"
