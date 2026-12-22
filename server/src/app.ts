import express, { type ErrorRequestHandler } from 'express';
import { dayNumber } from '../../client/src/daily';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { requireUser } from './auth';
import { adminRoutes } from './routes/admin';
import { authRoutes } from './routes/auth';
import { groupRoutes } from './routes/group';
import { historyRoutes } from './routes/history';
import { liveRoutes } from './routes/live';
import { newsRoutes } from './routes/news';
import { oauthRoutes, type OAuthConfig } from './routes/oauth';
import { profileRoutes, publicProfileRoutes } from './routes/profile';
import { funnelRoutes } from './routes/funnel';
import { presenceRoutes } from './routes/presence';
import { createPresence } from './presence';
import { noteRoutes } from './routes/notes';
import { quizRoutes } from './routes/quiz';
import { progressRoutes } from './routes/progress';
import type { Store, User } from './store/types';
import { serveClient } from './web';

export type AppOptions = {
  /** Qurilgan sayt papkasi; berilsa shu server uni ham tarqatadi */
  staticDir?: string;
  /** Oldimizdagi proxy'lar soni (yoki 'loopback'): urinishlar cheklovi haqiqiy IP bo'yicha ishlashi uchun */
  trustProxy?: number | string;
  /** Yangiliklar manbasi (testlarda almashtiriladi) */
  news?: Parameters<typeof newsRoutes>[0];
};

export function createApp(store: Store, secret: string, oauth: OAuthConfig = { appUrl: 'http://localhost:5174' }, options: AppOptions = {}) {
  const app = express();
  app.use(helmet({ contentSecurityPolicy: { directives: { connectSrc: ["'self'", 'data:'], imgSrc: ["'self'", 'data:', 'https:'] } } }));
  // So'rovlar shu kompyuterdagi Vite proxy orqali keladi: limit haqiqiy IP bo'yicha ishlashi uchun
  app.set('trust proxy', options.trustProxy ?? 'loopback');
  // Eski Render manzili yangi domenga ko'chgan. /api/health joyida qoladi: Render uni tekshiradi
  app.use((req, res, next) => {
    if (req.hostname !== 'cyberterminal.onrender.com' || req.path === '/api/health') return next();
    res.redirect(301, `https://cyberterminal.uz${req.originalUrl}`);
  });
  // Sayt kamera, mikrofon va joylashuvni ishlatmaydi
  app.use((_req, res, next) => {
    res.set('permissions-policy', 'camera=(), microphone=(), geolocation=(), payment=()');
    next();
  });
  // Katta so'rov faqat tizimga kirgan odamdan o'qiladi: begona 1.8 MB li so'rovlar bilan serverni band qila olmaydi
  const signedIn = requireUser(store, secret);
  const member: express.RequestHandler = (req, res, next) => (store.ready() ? void signedIn(req, res, next) : void res.status(503).json({ error: 'offline' }));
  // Rasm yuklash uchun kattaroq chegara faqat shu manzilda
  app.use('/api/profile/avatar', member, express.json({ limit: '200kb' }));
  // Yozuvlarga 3 tagacha siqilgan rasm qo'shilishi mumkin
  app.use('/api/notes', member, express.json({ limit: '1800kb' }));
  // Mehmon progressini ko'chirishda bir so'rovda bir nechta vazifa keladi
  app.use('/api/progress/import', member, express.json({ limit: '300kb' }));
  app.use(express.json({ limit: '40kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, db: store.ready() ? 'connected' : 'disconnected' });
  });
  app.use('/api/news', newsRoutes(options.news));
  app.use('/api', (_req, res, next) => {
    if (store.ready()) next();
    else res.status(503).json({ error: 'offline' });
  });
  // Shaxsiy javoblar brauzer keshida qolmasin (sinfdagi umumiy kompyuterlar)
  app.use('/api', (_req, res, next) => {
    res.set('cache-control', 'no-store');
    next();
  });
  const presence = createPresence();
  app.use('/api/presence', presenceRoutes(store, secret, presence));
  app.use('/api/funnel', funnelRoutes(store));
  app.use('/api/auth/oauth', oauthRoutes(store, secret, oauth));
  app.use('/api/auth', authRoutes(store, secret));
  app.use('/api/progress', progressRoutes(store, secret));
  app.use('/api/admin', adminRoutes(store, secret, presence));
  app.use('/api/group', groupRoutes(store, secret));
  app.use('/api/history', historyRoutes(store, secret));
  app.use('/api/quiz', quizRoutes(store, secret));
  app.use('/api/notes', noteRoutes(store, secret));
  app.use('/api/live', liveRoutes(store, secret));
  app.use('/api/profile', profileRoutes(store, secret));
  app.use('/api/users', publicProfileRoutes(store, secret));
  // Mehmonlar ham ko'radi, shuning uchun faqat profilini o'zi ochiq qilganlar
  app.get('/api/leaderboard/public', rateLimit({ windowMs: 60 * 1000, limit: 60 }), async (_req, res) => {
    res.json({ players: await store.topPublic(10) });
  });
  app.get('/api/daily', rateLimit({ windowMs: 60 * 1000, limit: 60 }), async (_req, res) => {
    res.json({ players: await store.topDaily(dayNumber(), 5) });
  });
  // Oddiy foydalanuvchi faqat o'z o'rnini oladi; to'liq ro'yxat faqat adminga
  app.get('/api/leaderboard', rateLimit({ windowMs: 60 * 1000, limit: 60 }), requireUser(store, secret), async (_req, res) => {
    const user = res.locals.user as User;
    const me = { place: (await store.countAbove(user.xp)) + 1, xp: user.xp };
    res.json(user.role === 'admin' ? { me, players: await store.top(500) } : { me });
  });

  // Joylagandan keyin TRUST_PROXY to'g'riligini tekshirish uchun: ip sizning haqiqiy IP'ingiz bo'lishi kerak
  app.get('/api/admin/ip', requireUser(store, secret), (req, res) => {
    if ((res.locals.user as User).role !== 'admin') return void res.status(403).json({ error: 'forbidden' });
    res.json({ ip: req.ip, forwardedFor: req.headers['x-forwarded-for'] ?? '' });
  });
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'notFound' });
  });
  if (options.staticDir) serveClient(app, options.staticDir);

  // Ichki tafsilotlar klientga chiqmaydi
  const onError: ErrorRequestHandler = (error, _req, res, _next) => {
    const status = error.status ?? 500;
    if (status === 500) console.error(error.name, error.message);
    res.status(status).json({ error: status === 500 ? 'server' : 'request' });
  };
  app.use(onError);
  return app;
}
