# CyberTerminal

Kiberxavfsizlik va terminalni **brauzerda, o'yin orqali** o'rganish platformasi. Hamma narsa simulyatsiya: haqiqiy tizimga zarar yetmaydi.

**Jonli sayt:** https://cyberterminal.onrender.com

## Nima qila olasiz

- **20 ta yo'nalish:** Linux, macOS, Windows, PowerShell, Bash, Git, Docker, SSH, Regex, SQL, Nmap va Wireshark, SOC va loglar, veb xavfsizlik, kriptografiya, forensika, Linux Hardening, Network Defense, Incident Response, Cloud Security (AWS), Python for Security.
- **Brauzerdagi terminal simulyatori** (xterm.js): haqiqiy buyruqlar, virtual fayl tizimi, `grep`, `awk`, `curl`, `tshark`, `ufw`, `aws`, `python3` va boshqalar.
- Har yo'nalishda **«haqida» sahifasi**, darslar, challenge'lar (flag topish) va erkin mashq.
- **Sertifikatlar:** har yo'nalish tugatilganda PDF sertifikat va LinkedIn'ga qo'shish tugmasi.
- **Viktorina** (53 savol, natijalar alohida saqlanadi), **kunlik va haftalik vazifa**.
- **Kiber yangiliklar** (RSS, video, CISA zaifliklari) va **eng xavfli hujumlar** sahifasi, hujumdan mashqqa havolalar.
- **Yozuvlar (Notes):** yon panel, avto-saqlash, rasm va skrinshot.
- **Jonli o'yin xonalari**, reyting, profil, 3 til (uz, en, ru).

## Texnologiyalar

React 19, Vite, TypeScript, Tailwind CSS 4, react-i18next, xterm.js. Server: Express 5, Mongoose (MongoDB Atlas). Monorepo (npm workspaces: `client`, `server`).

## Ishga tushirish

```bash
npm install
npm run dev     # mijoz :5174, server :4000
npm test        # mijoz va server testlari
npm run build
```

Server `MONGODB_URI` va `JWT_SECRET` muhit o'zgaruvchilarini kutadi (`server/.env`).
