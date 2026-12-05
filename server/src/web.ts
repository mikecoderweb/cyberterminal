// Internetga joylanganda saytning o'zini ham shu server tarqatadi (devda buni Vite qiladi)
import { join } from 'node:path';
import express, { type Express } from 'express';

export function serveClient(app: Express, dir: string) {
  // Nomida hash bor fayllar o'zgarmaydi; index.html esa har safar yangidan olinadi
  app.use('/assets', express.static(join(dir, 'assets'), { immutable: true, maxAge: '1y', fallthrough: false }));
  app.use(express.static(dir, { index: false }));
  // Sahifa manzillari (/live/123456 va hokazo) brauzerdagi router'ga beriladi
  app.use((req, res, next) => {
    if ((req.method !== 'GET' && req.method !== 'HEAD') || req.path === '/api' || req.path.startsWith('/api/')) return next();
    res.sendFile('index.html', { root: dir, headers: { 'cache-control': 'no-cache' } });
  });
}
