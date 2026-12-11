import mongoose from 'mongoose';

export async function connectDB(uri: string | undefined) {
  if (!uri) {
    console.warn('MONGODB_URI yöq: server bazasiz işlayapti');
    return;
  }
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
    console.log('MongoDB ulandi');
  } catch (err) {
    // Ulanish satrida parol bor, shuning uchun faqat xato turini chiqaramiz
    console.error('MongoDB ulanmadi:', (err as Error).name);
    // Birinçi ulaniş ötmasa mongoose özi qayta urinmaydi
    setTimeout(() => void connectDB(uri), 5000);
  }
}

