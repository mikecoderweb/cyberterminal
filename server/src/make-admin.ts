// Ishlatish: npm run make-admin -- <foydalanuvchi_nomi> [--remove]
import 'dotenv/config';
import mongoose from 'mongoose';
import { mongoStore } from './store/mongo';

const [username, flag] = process.argv.slice(2);
const uri = process.env.MONGODB_URI;

if (!username || !uri) {
  console.error(uri ? 'Ishlatish: npm run make-admin -- <foydalanuvchi_nomi> [--remove]' : 'MONGODB_URI topilmadi');
  process.exit(1);
}

try {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
  const role = flag === '--remove' ? 'user' : 'admin';
  const found = await mongoStore.setRole(username, role);
  console.log(found ? `${username}: ${role}` : `${username} topilmadi. Avval saytda ro'yxatdan o'ting.`);
  process.exitCode = found ? 0 : 1;
} catch (error) {
  console.error('Xato:', (error as Error).name);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
