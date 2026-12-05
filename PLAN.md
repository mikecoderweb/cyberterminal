# CyberTerminal — reja (v2)

## Maqsad
Terminalni chuqur o'rgatadigan, kiberxavfsizlikka yo'naltirilgan, o'yin uslubidagi platforma.

## Qarorlar
- Tillar: o'zbek, ingliz, rus
- OS: Linux, macOS, Windows (avval CMD, keyin PowerShell)
- Backend va baza bor: MongoDB Atlas
- Buyruqlar simulyatsiya qilinadi, serverda ham, foydalanuvchi kompyuterida ham haqiqiy shell ishga tushmaydi

## Stack
| Qism | Tanlov | Sabab |
|---|---|---|
| Frontend | React + Vite + TypeScript | katta loyiha uchun tartibli |
| Stil | Tailwind CSS | tez va bir xil dizayn |
| Animatsiya | Motion (Framer Motion) | o'yin effektlari |
| Terminal | xterm.js | haqiqiy terminalga o'xshaydi |
| Tillar | react-i18next | 3 til |
| Backend | Node.js + Express + TypeScript | frontend bilan bitta til |
| Baza | MongoDB Atlas + Mongoose | |
| Auth | bcrypt + JWT (httpOnly cookie) | |

## Struktura
```
cyberterminal/
  client/src/
    pages/  components/
    terminal/     virtual fayl tizimi, parser, buyruqlar (linux, macos, cmd)
    i18n/         uz, en, ru
  server/src/
    models/  routes/  middleware/  seed/
```

## Baza
- users: username, email, passwordHash, xp, level, streak, language, role
- lessons: os, module, order, content {uz,en,ru}, tasks
- challenges: os, difficulty, story {uz,en,ru}, filesystem, hints, points, flagHash
- progress: userId, itemId, status, hintsUsed, completedAt

## Xavfsizlik
- Flag va javoblar faqat serverda tekshiriladi, client'ga yuborilmaydi
- Parol hash qilinadi, login'ga rate limit, kiruvchi ma'lumot validatsiya qilinadi
- Atlas ulanish satri faqat server/.env faylida, git'ga kirmaydi

## O'rganish yo'li (darajalar)
1. Recruit: navigatsiya, fayllar
2. Operator: o'qish, qidirish, pipe, redirect
3. Admin: ruxsatlar, userlar, jarayonlar, paketlar
4. Network: ping, curl, portlar, DNS, ssh
5. Defender: log tahlili, shubhali jarayonni topish, tizimni mustahkamlash
6. Hunter (CTF): yashirin fayllar, encoding, hash, forensika

Buyruqlar ma'lumot sifatida yoziladi, shuning uchun yangilarini qo'shish oson.

## O'yin qismi
- Har bir modul hikoyali missiya ("Server buzildi, izini top")
- Daraja xaritasi, modul oxirida "boss" challenge
- XP, rank, streak, nishonlar, leaderboard
- Hint ishlatilsa ball kamayadi
- Animatsiyalar: boot ekrani, matn terilishi, glitch, "ACCESS GRANTED", level up

## Dizayn
- To'q ko'k-qora fon, neon yashil asosiy rang, cyan va binafsha urg'u
- OS ranglari: Linux sariq, macOS kumush, Windows ko'k
- Matn uchun oddiy sans, terminal uchun JetBrains Mono (kirill harflari bor)
- Telefonga moslashgan, animatsiyani o'chirish imkoni

## Bosqichlar
1. Asos: client + server, Atlas ulanishi, 3 til, dizayn, OS tanlash
2. Terminal dvigateli, Linux 1-daraja, 3 ta challenge
3. Auth, progress, XP
4. Linux 2-3 daraja, animatsiyalar, leaderboard
5. macOS va CMD
6. Cybersecurity darajalari va CTF
7. PowerShell, admin panel, deploy
