// Renders the localized landing pages in docs/<slug>/ and docs/sitemap.xml.
// The English page (docs/index.html) is hand-written and not generated.
// Run from the repo root: node scripts/i18n/build.mjs

import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { GITHUB_URL, LANGS, SITE, STORE_URL, TEXT } from "./translations.mjs";
import { CONTENT } from "./content.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const DOCS = join(ROOT, "docs");
const LASTMOD = "2026-12-22";

const escapeHtml = (value) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const urlFor = (lang) => (lang.slug ? `${SITE}${lang.slug}/` : SITE);
const assetBase = (lang) => (lang.slug ? "../" : "");

function hreflangTags() {
  return LANGS.map(
    (lang) => `    <link rel="alternate" hreflang="${lang.code}" href="${urlFor(lang)}" />`,
  )
    .concat(`    <link rel="alternate" hreflang="x-default" href="${SITE}" />`)
    .join("\n");
}

function languageMenu(current, t) {
  const base = assetBase(current) || "./";
  const items = LANGS.map((lang) => {
    const href = lang.slug ? `${base}${lang.slug}/` : base;
    const isCurrent = lang.code === current.code;
    return `              <li><a href="${href}" hreflang="${lang.code}" lang="${lang.code}"${
      isCurrent ? ' aria-current="true"' : ""
    }>${lang.name}</a></li>`;
  }).join("\n");

  return `          <details class="lang-menu">
            <summary class="nav-link lang-summary" aria-label="${t.langAria}: ${current.name}">
              <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 100 20 10 10 0 000-20zm6.9 6H16a15.6 15.6 0 00-1.3-3.6A8 8 0 0118.9 8zM12 4c.8 1.2 1.4 2.5 1.8 4h-3.6c.4-1.5 1-2.8 1.8-4zM4.3 14a8.1 8.1 0 010-4h3.3a16.5 16.5 0 000 4H4.3zm.8 2h2.9a15.6 15.6 0 001.3 3.6A8 8 0 015.1 16zM8 8H5.1a8 8 0 014.2-3.6A15.6 15.6 0 008 8zm4 12c-.8-1.2-1.4-2.5-1.8-4h3.6c-.4 1.5-1 2.8-1.8 4zm2.2-6H9.8a14.7 14.7 0 010-4h4.4a14.7 14.7 0 010 4zm.5 5.6A15.6 15.6 0 0016 16h2.9a8 8 0 01-4.2 3.6zM16.7 14a16.5 16.5 0 000-4h3a8.1 8.1 0 010 4h-3z"/></svg>
              <span>${current.short}</span>
              <svg class="icon lang-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="M7.4 8.6 12 13.2l4.6-4.6L18 10l-6 6-6-6z"/></svg>
            </summary>
            <ul class="lang-list">
${items}
            </ul>
          </details>`;
}

function render(lang) {
  const base = TEXT[lang.code];
  const content = CONTENT[lang.code];
  if (!base || !content) throw new Error(`Missing translation for ${lang.code}`);
  const raw = { ...base, ...content };

  const t = Object.fromEntries(
    Object.entries(raw).map(([key, value]) => [key, escapeHtml(value)]),
  );
  const url = urlFor(lang);
  const asset = assetBase(lang);
  const home = asset || "#";
  const ogImage = `${SITE}og.png`;

  const faq = [
    { q: raw.faq1q, a: raw.faq1a },
    { q: raw.faq2q, a: raw.faq2a },
    { q: raw.faq3q, a: raw.faq3a },
  ];
  const jsonLd = JSON.stringify(
    {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "SoftwareApplication",
          name: "Google Re-auth Helper",
          inLanguage: lang.code,
          applicationCategory: "BrowserApplication",
          operatingSystem: "Brave, Chromium, Chrome",
          description: raw.appDescription,
          offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
          url,
          downloadUrl: STORE_URL,
          softwareVersion: "1.0.0",
          image: ogImage,
          isAccessibleForFree: true,
          author: { "@type": "Person", name: "Felipe Tuyama", url: "https://ftuyama.github.io/" },
        },
        {
          "@type": "FAQPage",
          "@id": `${url}#faq`,
          inLanguage: lang.code,
          mainEntity: faq.map(({ q, a }) => ({
            "@type": "Question",
            name: q,
            acceptedAnswer: { "@type": "Answer", text: a },
          })),
        },
      ],
    },
    null,
    2,
  )
    .split("\n")
    .map((line) => `      ${line}`)
    .join("\n");

  return `<!DOCTYPE html>
<html lang="${lang.code}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${t.title}</title>
    <meta name="description" content="${t.description}" />
    <meta name="keywords" content="${t.keywords}" />
    <meta name="author" content="${t.author}" />
    <meta name="robots" content="index, follow" />
    <link rel="canonical" href="${url}" />
${hreflangTags()}

    <!-- Open Graph -->
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Google Re-auth Helper" />
    <meta property="og:title" content="${t.ogTitle}" />
    <meta property="og:description" content="${t.ogDescription}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:locale" content="${raw.ogLocale}" />
    <meta property="og:image" content="${ogImage}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${t.ogImageAlt}" />

    <!-- Twitter -->
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${t.ogTitle}" />
    <meta name="twitter:description" content="${t.ogDescription}" />
    <meta name="twitter:image" content="${ogImage}" />
    <meta name="twitter:image:alt" content="${t.ogImageAlt}" />

    <meta name="theme-color" content="#1a73e8" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;1,9..40,400&display=swap" rel="stylesheet" />
    <link rel="icon" href="${asset}favicon.svg" type="image/svg+xml" />
    <link rel="stylesheet" href="${asset}styles.css" />

    <script type="application/ld+json">
${jsonLd}
    </script>
  </head>
  <body>
    <div class="backdrop" aria-hidden="true">
      <div class="blob blob-a"></div>
      <div class="blob blob-b"></div>
      <div class="grid-lines"></div>
    </div>

    <div class="page">
      <div class="screen">
      <header class="header">
        <a class="brand" href="${home}" aria-label="Google Re-auth Helper — ${t.brandTag}">
          <img class="brand-icon" src="${asset}favicon.svg" alt="" width="32" height="32" />
          <span class="brand-copy">
            <span class="brand-name">Google Re-auth Helper</span>
            <span class="brand-tag">${t.brandTag}</span>
          </span>
        </a>
        <nav class="nav" aria-label="${t.navAria}">
${languageMenu(lang, t)}
          <a class="nav-link nav-link-cta" href="${STORE_URL}" rel="noopener noreferrer">
            <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 00-8.66 5h9.24a4 4 0 013.4 1.9l.05.1H21.5A10 10 0 0012 2zm-9.6 6.6A10 10 0 0010.7 21.9l4.1-7.1A4 4 0 019.2 9.7L8 7.6 2.4 8.6zM16 12a4 4 0 01-4 4h-.2l-4 6.9A10 10 0 0022 12a10 10 0 00-.6-3.4h-6.5A4 4 0 0116 12z"/></svg>
            ${t.storeCta}
          </a>
          <a class="nav-link" href="${GITHUB_URL}" rel="noopener noreferrer">
            <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2C6.477 2 2 6.484 2 12.021c0 4.428 2.865 8.178 6.839 9.504.5.092.682-.217.682-.483 0-.237-.009-.868-.014-1.703-2.782.605-3.369-1.342-3.369-1.342-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.021C22 6.484 17.522 2 12 2z"/></svg>
            GitHub
          </a>
        </nav>
      </header>

      <main class="main">
        <section class="hero">
          <div class="hero-copy">
            <div class="badges">
              <span class="badge badge-blue">Brave</span>
              <span class="badge badge-blue">Chromium</span>
              <span class="badge badge-green">${t.badgeFree}</span>
            </div>

            <h1>${t.h1Pre}<span class="headline-accent">${t.h1Accent}</span>${t.h1Post}</h1>

            <p class="lead">${t.lead}</p>

            <ul class="features" aria-label="${t.featuresAria}">
              <li>
                <span class="feature-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24"><path d="M12 2a5 5 0 00-5 5v2H6a2 2 0 00-2 2v9a2 2 0 002 2h12a2 2 0 002-2v-9a2 2 0 00-2-2h-1V7a5 5 0 00-5-5zm-3 7V7a3 3 0 116 0v2H9z"/></svg>
                </span>
                <div>
                  <strong>${t.f1Title}</strong>
                  <span>${t.f1Sub}</span>
                </div>
              </li>
              <li>
                <span class="feature-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24"><path d="M13 2.05v2.02c3.95.49 7 3.85 7 7.93 0 3.31-2.69 6-6 6v2c4.42 0 8-3.58 8-8 0-5.18-3.95-9.45-9-9.95zM12 19c-3.87 0-7-3.13-7-7 0-3.33 2.76-6.08 6.35-6.72L12 6.05v2.02c-2.23.37-4 2.25-4 4.68 0 2.48 2.02 4.5 4.5 4.5V19z"/></svg>
                </span>
                <div>
                  <strong>${t.f2Title}</strong>
                  <span>${t.f2Sub}</span>
                </div>
              </li>
              <li>
                <span class="feature-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24"><path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm0 10.99h7c-.53 4.12-3.28 7.79-7 8.94V12H5V6.3l7-3.11v8.8z"/></svg>
                </span>
                <div>
                  <strong>${t.f3Title}</strong>
                  <span>${t.f3Sub}</span>
                </div>
              </li>
            </ul>

            <div class="actions">
              <a class="btn btn-primary" href="${STORE_URL}" rel="noopener noreferrer">
                ${t.ctaPrimary}
                <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-7-7 7 7-7 7"/></svg>
              </a>
              <a class="btn btn-secondary" href="${GITHUB_URL}#install-unpacked" rel="noopener noreferrer">
                ${t.ctaSecondary}
              </a>
              <span class="note">${t.note}</span>
            </div>
          </div>

          <div class="hero-visual" aria-hidden="true">
            <div class="browser">
              <div class="browser-bar">
                <span class="dot dot-red"></span>
                <span class="dot dot-yellow"></span>
                <span class="dot dot-green"></span>
                <span class="browser-url">accounts.google.com</span>
                <span class="ext-pin">
                  <img src="${asset}favicon.svg" alt="" width="14" height="14" />
                </span>
              </div>
              <div class="browser-body">
                <div class="auth-card">
                  <div class="auth-logo">G</div>
                  <p class="auth-title">${t.authTitle}</p>
                  <p class="auth-sub">${t.authSub}</p>
                  <div class="auth-field filled">
                    <span class="auth-label">${t.authLabel}</span>
                    <span class="auth-dots">••••••••••</span>
                  </div>
                  <div class="auth-btn">${t.authBtn}</div>
                </div>
                <div class="flow-steps">
                  <span class="flow-step done">${t.flowAccount}</span>
                  <span class="flow-arrow">→</span>
                  <span class="flow-step active">${t.flowPassword}</span>
                  <span class="flow-arrow">→</span>
                  <span class="flow-step">${t.flowDone}</span>
                </div>
              </div>
            </div>
            <div class="status-chip">
              <span class="pulse"></span>
              ${t.statusChip}
            </div>
          </div>
        </section>
      </main>
      </div>

      <section class="info" aria-labelledby="how-title">
        <div class="info-inner">
          <h2 id="how-title">${t.howTitle}</h2>
          <ol class="steps">
            <li>${t.how1}</li>
            <li>${t.how2}</li>
            <li>${t.how3}</li>
          </ol>

          <h2 id="privacy-title">${t.privacyTitle}</h2>
          <ul class="privacy-list">
            <li>${t.privacy1}</li>
            <li>${t.privacy2}</li>
            <li>${t.privacy3}</li>
          </ul>

          <h2 id="faq-title">${t.faqTitle}</h2>
          <div class="faq">
            <div class="faq-item">
              <h3>${t.faq1q}</h3>
              <p>${t.faq1a}</p>
            </div>
            <div class="faq-item">
              <h3>${t.faq2q}</h3>
              <p>${t.faq2a}</p>
            </div>
            <div class="faq-item">
              <h3>${t.faq3q}</h3>
              <p>${t.faq3a}</p>
            </div>
          </div>
        </div>
      </section>

      <footer class="footer">
        <p>
          ${t.footerRunsOn} <code>accounts.google.com</code>
          <span class="sep">·</span>
          ${t.footerNo2fa}
        </p>
        <p>
          <a href="${asset}privacy.html">${t.privacy}</a>
        </p>
        <p class="copy">&copy; Google Re-auth Helper<span class="sep">·</span><a href="https://ftuyama.github.io/">Felipe Tuyama</a></p>
      </footer>
    </div>
  </body>
</html>
`;
}

function renderSitemap() {
  const entries = LANGS.map((lang) => {
    const alternates = LANGS.map(
      (alt) => `    <xhtml:link rel="alternate" hreflang="${alt.code}" href="${urlFor(alt)}" />`,
    )
      .concat(`    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE}" />`)
      .join("\n");

    return `  <url>
    <loc>${urlFor(lang)}</loc>
    <lastmod>${LASTMOD}</lastmod>
${alternates}
    <changefreq>monthly</changefreq>
    <priority>${lang.slug ? "0.9" : "1.0"}</priority>
  </url>`;
  }).join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entries}
  <url>
    <loc>${SITE}privacy.html</loc>
    <lastmod>${LASTMOD}</lastmod>
    <changefreq>yearly</changefreq>
    <priority>0.3</priority>
  </url>
</urlset>
`;
}

const localized = LANGS.filter((lang) => lang.slug);
for (const lang of localized) {
  const dir = join(DOCS, lang.slug);
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, "index.html"), render(lang), "utf8");
}

await writeFile(join(DOCS, "sitemap.xml"), renderSitemap(), "utf8");

console.log(`Rendered ${localized.length} localized pages and sitemap.xml`);
