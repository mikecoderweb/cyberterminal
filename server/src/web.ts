// Internetga joylanganda saytning o'zini ham shu server tarqatadi (devda buni Vite qiladi)
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import express, { type Express } from 'express';
import { pages, SITE } from '../../client/src/seoPages';

// Brauzerdagi router biladigan manzillar (client/src/main.tsx); qolgani haqiqiy 404 oladi
export const PAGES = ['admin', 'live', 'stats', 'groups', 'account', 'leaderboard', 'news', 'notes', 'quiz', 'attacks', 'teams', 'careers', 'roadmap', 'commands'];
export const TRACKS = ['linux', 'macos', 'windows', 'powershell', 'bash', 'ssh', 'appsec', 'machine', 'wifi', 'arsenal', 'regex', 'sql', 'nmap', 'docker', 'soc', 'web', 'crypto', 'forensics', 'python', 'netbasics', 'k8s', 'npm', 'osint', 'webfuzz', 'hydra', 'burp', 'owasp', 'wazuh', 'metasploit', 'cloud', 'ir', 'netdef', 'hardening', 'git'];

export function isPage(path: string): boolean {
  const [first, second, ...rest] = path.split('/').filter(Boolean);
  if (first === undefined) return true;
  if (rest.length > 0) return false;
  if (second === undefined) return PAGES.includes(first) || TRACKS.includes(first);
  return first === 'u' || first === 'live' || (TRACKS.includes(first) && second === 'recruit');
}

const esc = (text: string) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const attr = (html: string, pattern: RegExp, value: string) => html.replace(pattern, (_all, before: string, _old: string, after: string) => `${before}${esc(value)}${after}`);

/**
 * Qidiruv tizimlari va havola ko'rinishlari (Telegram, Facebook) JavaScript'siz o'qiydi:
 * shuning uchun har sahifaning o'z sarlavhasi, tavsifi va canonical'i HTML'ning o'ziga yoziladi.
 */
export function renderPage(html: string, rawPath: string): string {
  const path = rawPath.replace(/(.)\/+$/, '$1');
  const page = pages.uz[path];
  // Indekslanmaydigan sahifa (404, admin, o'yin xonasi): canonical bosh sahifaga ishora qilmasin
  if (!page) return html.replace(/\s*<link rel="canonical"[^>]*>/, '').replace('</head>', '    <meta name="robots" content="noindex, follow" />\n  </head>');
  const url = SITE + (path === '/' ? '/' : path);
  let out = html.replace(/<title>[^<]*<\/title>/, `<title>${esc(page.title)}</title>`);
  out = attr(out, /(<meta name="description" content=")([^"]*)(")/, page.description);
  out = attr(out, /(<meta property="og:title" content=")([^"]*)(")/, page.title);
  out = attr(out, /(<meta property="og:description" content=")([^"]*)(")/, page.description);
  out = attr(out, /(<meta property="og:url" content=")([^"]*)(")/, url);
  out = attr(out, /(<meta name="twitter:title" content=")([^"]*)(")/, page.title);
  out = attr(out, /(<meta name="twitter:description" content=")([^"]*)(")/, page.description);
  out = attr(out, /(<link rel="canonical" href=")([^"]*)(")/, url);
  if (path !== '/') {
    const name = page.title.split(' | ')[0];
    const graph: object[] = [{
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'CyberTerminal', item: SITE + '/' },
        { '@type': 'ListItem', position: 2, name, item: url },
      ],
    }];
    if (TRACKS.includes(path.slice(1))) {
      graph.push({
        '@type': 'Course', name, description: page.description, url, inLanguage: 'uz', isAccessibleForFree: true,
        provider: { '@type': 'Organization', name: 'CyberTerminal', url: SITE + '/' },
      });
    }
    const ld = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
    out = out.replace('</head>', `    <script type="application/ld+json">${ld}</script>\n  </head>`);
  }
  return out;
}

export function serveClient(app: Express, dir: string) {
  // Sahifa -> tayyor HTML (deploy'da jarayon qayta ishga tushadi, shuning uchun yangilanib turadi)
  const shell = new Map<string, string>();
  // Nomida hash bor fayllar o'zgarmaydi; index.html esa har safar yangidan olinadi
  app.use('/assets', express.static(join(dir, 'assets'), { immutable: true, maxAge: '1y', fallthrough: false }));
  app.use(express.static(dir, { index: false }));
  // Sahifa manzillari (/live/123456 va hokazo) brauzerdagi router'ga beriladi
  app.use((req, res, next) => {
    if ((req.method !== 'GET' && req.method !== 'HEAD') || req.path === '/api' || req.path.startsWith('/api/')) return next();
    const known = isPage(req.path);
    let html = shell.get(req.path);
    if (html === undefined) {
      html = renderPage(readFileSync(join(dir, 'index.html'), 'utf8'), known ? req.path : '/\u0000');
      if (shell.size < 500) shell.set(req.path, html);
    }
    res.status(known ? 200 : 404).type('html').set('cache-control', 'no-cache').send(html);
  });
}
