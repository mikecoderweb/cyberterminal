// Internetga joylanganda saytning o'zini ham shu server tarqatadi (devda buni Vite qiladi)
import { join } from 'node:path';
import express, { type Express } from 'express';

// Brauzerdagi router biladigan manzillar (client/src/main.tsx); qolgani haqiqiy 404 oladi
export const PAGES = ['admin', 'live', 'stats', 'groups', 'account', 'leaderboard', 'news', 'notes', 'quiz', 'attacks', 'teams', 'careers', 'roadmap'];
export const TRACKS = ['linux', 'macos', 'windows', 'powershell', 'bash', 'ssh', 'regex', 'sql', 'nmap', 'docker', 'soc', 'web', 'crypto', 'forensics', 'python', 'netbasics', 'k8s', 'npm', 'osint', 'webfuzz', 'hydra', 'burp', 'owasp', 'wazuh', 'metasploit', 'cloud', 'ir', 'netdef', 'hardening', 'git'];

export function isPage(path: string): boolean {
  const [first, second, ...rest] = path.split('/').filter(Boolean);
  if (first === undefined) return true;
  if (rest.length > 0) return false;
  if (second === undefined) return PAGES.includes(first) || TRACKS.includes(first);
  return first === 'u' || first === 'live' || (TRACKS.includes(first) && second === 'recruit');
}

export function serveClient(app: Express, dir: string) {
  // Nomida hash bor fayllar o'zgarmaydi; index.html esa har safar yangidan olinadi
  app.use('/assets', express.static(join(dir, 'assets'), { immutable: true, maxAge: '1y', fallthrough: false }));
  app.use(express.static(dir, { index: false }));
  // Sahifa manzillari (/live/123456 va hokazo) brauzerdagi router'ga beriladi
  app.use((req, res, next) => {
    if ((req.method !== 'GET' && req.method !== 'HEAD') || req.path === '/api' || req.path.startsWith('/api/')) return next();
    res.status(isPage(req.path) ? 200 : 404).sendFile('index.html', { root: dir, headers: { 'cache-control': 'no-cache' } });
  });
}
