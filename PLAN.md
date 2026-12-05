# CyberTerminal — reja (v2)

## Maqsad
Terminalni çuqur örgatadigan, kiberxavfsizlikka yönaltirilgan, öyin uslubidagi platforma.

## Qarorlar
- Tillar: özbek, ingliz, rus
- OS: Linux, macOS, Windows (avval CMD, keyin PowerShell)
- Backend va baza bor: MongoDB Atlas
- Buyruqlar simulyatsiya qilinadi, serverda ham, foydalanuvçi kompyuterida ham haqiqiy shell işga tuşmaydi

## Stack
| Qism | Tanlov | Sabab |
|---|---|---|
| Frontend | React + Vite + TypeScript | katta loyiha uçun tartibli |
| Stil | Tailwind CSS | tez va bir xil dizayn |
| Animatsiya | Motion (Framer Motion) | öyin effektlari |
| Terminal | xterm.js | haqiqiy terminalga öxşaydi |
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
- Flag va javoblar faqat serverda tekşiriladi, client'ga yuborilmaydi
- Parol hash qilinadi, login'ga rate limit, kiruvçi ma'lumot validatsiya qilinadi
- Atlas ulaniş satri faqat server/.env faylida, git'ga kirmaydi

## Örganiş yöli (darajalar)
1. Recruit: navigatsiya, fayllar
2. Operator: öqiş, qidiriş, pipe, redirect
3. Admin: ruxsatlar, userlar, jarayonlar, paketlar
4. Network: ping, curl, portlar, DNS, ssh
5. Defender: log tahlili, şubhali jarayonni topiş, tizimni mustahkamlaş
6. Hunter (CTF): yaşirin fayllar, encoding, hash, forensika

Buyruqlar ma'lumot sifatida yoziladi, şuning uçun yangilarini qöşiş oson.

## Öyin qismi
- Har bir modul hikoyali missiya ("Server buzildi, izini top")
- Daraja xaritasi, modul oxirida "boss" challenge
- XP, rank, streak, nişonlar, leaderboard
- Hint işlatilsa ball kamayadi
- Animatsiyalar: boot ekrani, matn terilişi, glitch, "ACCESS GRANTED", level up

## Dizayn
- Töq kök-qora fon, neon yaşil asosiy rang, cyan va binafşa urğu
- OS ranglari: Linux sariq, macOS kumuş, Windows kök
- Matn uçun oddiy sans, terminal uçun JetBrains Mono (kirill harflari bor)
- Telefonga moslaşgan, animatsiyani öçiriş imkoni

## Bosqiçlar
1. Asos: client + server, Atlas ulanişi, 3 til, dizayn, OS tanlaş
2. Terminal dvigateli, Linux 1-daraja, 3 ta challenge
3. Auth, progress, XP
4. Linux 2-3 daraja, animatsiyalar, leaderboard
5. macOS va CMD
6. Cybersecurity darajalari va CTF
7. PowerShell, admin panel, deploy
