import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createApp } from './app';
import { connectDB } from './config/db';
import { mongoStore } from './store/mongo';

const port = Number(process.env.PORT) || 4000;
let secret = process.env.JWT_SECRET ?? '';
if (secret.length < 32) {
  if (process.env.NODE_ENV === 'production') throw new Error('JWT_SECRET kamida 32 belgi bölişi şart');
  console.warn('JWT_SECRET yöq: vaqtinçalik kalit işlatilyapti, qayta işga tuşganda sessiyalar bekor böladi');
  secret = randomBytes(48).toString('hex');
}

// Odatda faqat shu kompyuterdan ochiq; deploy'da HOST=0.0.0.0 beriladi
const host = process.env.HOST || '127.0.0.1';
// Kalitlar berilmagan provayder tugmasi saytda ko'rinmaydi
const keys = (id?: string, key?: string) => (id && key ? { id, secret: key } : undefined);
const oauth = {
  appUrl: (process.env.APP_URL || process.env.RENDER_EXTERNAL_URL || 'http://localhost:5174').replace(/\/+$/, ''),
  google: keys(process.env.GOOGLE_CLIENT_ID, process.env.GOOGLE_CLIENT_SECRET),
  github: keys(process.env.GITHUB_CLIENT_ID, process.env.GITHUB_CLIENT_SECRET),
};
// Render RENDER_EXTERNAL_URL beradi: APP_URL yozilmagan bo'lsa o'sha ishlatiladi
const production = process.env.NODE_ENV === 'production';
const hops = Number(process.env.TRUST_PROXY);
const options = {
  staticDir: production ? fileURLToPath(new URL('../../client/dist', import.meta.url)) : undefined,
  trustProxy: Number.isInteger(hops) && hops > 0 ? hops : undefined,
};
// Avval baza, keyin port: deploy paytida Render trafikni bazasiz serverga ötkazib yubormasin
void connectDB(process.env.MONGODB_URI).then(() => {
  createApp(mongoStore, secret, oauth, options).listen(port, host, () => console.log(`API: http://${host}:${port}`));
});
