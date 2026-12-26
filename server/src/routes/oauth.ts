// Google va GitHub orqali kirish (OAuth 2.0 authorization code + PKCE)
import { createHash, randomBytes, randomInt } from 'node:crypto';
import { Router, type Request } from 'express';
import rateLimit from 'express-rate-limit';
import jwt from 'jsonwebtoken';
import { startSession } from '../auth';
import { hashPassword } from '../credentials';
import type { Store, User } from '../store/types';

export type ProviderName = 'google' | 'github';
export type OAuthConfig = {
  /** Saytning manzili. Qaytish manzili so'rov sarlavhasidan emas, faqat shundan olinadi */
  appUrl: string;
  google?: { id: string; secret: string };
  github?: { id: string; secret: string };
  fetch?: typeof fetch;
};

type Identity = { id: string; username: string; firstName: string; lastName: string };

const text = (value: unknown) => (typeof value === 'string' ? value : '');

// Faqat ism va hisob raqami so'raladi; email olinmaydi
const providers: Record<ProviderName, { authorize: string; token: string; profile: string; scope: string; identity: (data: Record<string, unknown>) => Identity }> = {
  google: {
    authorize: 'https://accounts.google.com/o/oauth2/v2/auth',
    token: 'https://oauth2.googleapis.com/token',
    profile: 'https://openidconnect.googleapis.com/v1/userinfo',
    scope: 'openid profile',
    identity: (d) => ({ id: text(d.sub), username: text(d.given_name) || text(d.name), firstName: text(d.given_name), lastName: text(d.family_name) }),
  },
  github: {
    authorize: 'https://github.com/login/oauth/authorize',
    token: 'https://github.com/login/oauth/access_token',
    profile: 'https://api.github.com/user',
    scope: '',
    identity: (d) => {
      const [firstName = '', ...rest] = text(d.name).split(' ');
      return { id: typeof d.id === 'number' ? String(d.id) : '', username: text(d.login), firstName, lastName: rest.join(' ') };
    },
  },
};

const STATE = 'oauth';
const stateCookie = () => ({ httpOnly: true, sameSite: 'lax' as const, secure: process.env.NODE_ENV === 'production', path: '/api/auth/oauth' });
const readCookie = (req: Request) => (req.headers.cookie ?? '').split(';').map((p) => p.trim()).find((p) => p.startsWith(`${STATE}=`))?.slice(STATE.length + 1) ?? '';
const clean = (value: string) => value.replace(/[\p{Cc}\p{Cf}]/gu, '').trim().slice(0, 40);

/** Provayderdagi akkauntga mos foydalanuvchi; birinchi kirishda yaratiladi. Mavjud akkauntlarga hech qachon o'zi ulanmaydi */
async function findOrCreate(store: Store, key: string, identity: Identity, fallback: string): Promise<User | null> {
  const existing = await store.findByProvider(key);
  if (existing) return existing;
  let base = identity.username.normalize('NFKD').replace(/[^A-Za-z0-9_]/g, '').slice(0, 15);
  if (base.length < 3) base = `${fallback}_user`;
  // Parol bilan kirib bo'lmaydi: hech kim bilmaydigan tasodifiy qiymat
  const passwordHash = await hashPassword(randomBytes(32).toString('base64'));
  for (let attempt = 0; attempt < 6; attempt++) {
    const user = await store.create(attempt ? `${base}_${randomInt(1000, 10000)}` : base, passwordHash, key);
    if (user) return (await store.updateProfile(user.id, { firstName: clean(identity.firstName), lastName: clean(identity.lastName) })) as User;
    const raced = await store.findByProvider(key);
    if (raced) return raced;
  }
  return null;
}

export function oauthRoutes(store: Store, secret: string, config: OAuthConfig) {
  const router = Router();
  const request = config.fetch ?? fetch;
  const redirectUri = (name: ProviderName) => `${config.appUrl}/api/auth/oauth/${name}/callback`;
  const configured = (name: unknown): name is ProviderName => (name === 'google' || name === 'github') && !!config[name];
  router.use(rateLimit({ windowMs: 60 * 1000, limit: 60, standardHeaders: true, legacyHeaders: false, message: { error: 'tooMany' } }));

  router.get('/', (_req, res) => {
    res.json({ providers: (['google', 'github'] as const).filter(configured), appUrl: config.appUrl });
  });

  router.get('/:provider/start', (req, res) => {
    const name = req.params.provider;
    if (!configured(name)) return void res.status(404).json({ error: 'notFound' });
    const state = randomBytes(24).toString('base64url');
    const verifier = randomBytes(32).toString('base64url');
    // state va verifier shu brauzerga bog'lanadi: boshqa odamning kirishini "tiqishtirib" bo'lmaydi
    res.cookie(STATE, jwt.sign({ state, verifier, name }, secret, { algorithm: 'HS256', expiresIn: '10m' }), { ...stateCookie(), maxAge: 10 * 60 * 1000 });
    const query = new URLSearchParams({
      client_id: config[name]!.id,
      redirect_uri: redirectUri(name),
      response_type: 'code',
      state,
      code_challenge: createHash('sha256').update(verifier).digest('base64url'),
      code_challenge_method: 'S256',
      ...(providers[name].scope && { scope: providers[name].scope }),
    });
    res.redirect(`${providers[name].authorize}?${query}`);
  });

  router.get('/:provider/callback', async (req, res) => {
    const name = req.params.provider;
    if (!configured(name)) return void res.status(404).json({ error: 'notFound' });
    res.clearCookie(STATE, stateCookie());
    const fail = () => res.redirect(`${config.appUrl}/account?oauth=failed`);
    try {
      const saved = jwt.verify(readCookie(req), secret, { algorithms: ['HS256'] }) as { state?: string; verifier?: string; name?: string };
      const { code, state } = req.query;
      if (typeof code !== 'string' || typeof state !== 'string' || !saved.state || state !== saved.state || saved.name !== name) return void fail();

      const provider = providers[name];
      const tokenResponse = await request(provider.token, {
        method: 'POST',
        headers: { accept: 'application/json', 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ client_id: config[name]!.id, client_secret: config[name]!.secret, code, redirect_uri: redirectUri(name), grant_type: 'authorization_code', code_verifier: saved.verifier! }),
        signal: AbortSignal.timeout(8000),
      });
      const { access_token: token } = (await tokenResponse.json()) as { access_token?: unknown };
      if (!tokenResponse.ok || typeof token !== 'string') return void fail();

      const profileResponse = await request(provider.profile, {
        headers: { accept: 'application/json', authorization: `Bearer ${token}`, 'user-agent': 'CyberTerminal' },
        signal: AbortSignal.timeout(8000),
      });
      if (!profileResponse.ok) return void fail();
      const identity = provider.identity((await profileResponse.json()) as Record<string, unknown>);
      const user = identity.id ? await findOrCreate(store, `${name}:${identity.id}`, identity, name) : null;
      if (!user) return void fail();
      startSession(res, user, secret);
      // Hali vazifa yechmagan odamni klient profil örniga birinçi darsga ötkazadi
      res.redirect(`${config.appUrl}/account${user.done.length ? '' : '?welcome=1'}`);
    } catch {
      // Sabab va kodlar jurnalga ham yozilmaydi
      fail();
    }
  });

  return router;
}
