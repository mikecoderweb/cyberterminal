// «Cyber Core» yönalişining docs matnlari (hozirça faqat özbekça).
// «- » bilan boşlangan qatorlar — röyxat bandlari.
export type Topic = { title: string; text: string };
export type Group = { id: string; title: string; topics: Topic[] };

export const topicGroups: Group[] = [
  {
    id: 'web', title: 'Veb xavfsizlik',
    topics: [
      { title: 'SQL injection', text: 'Foydalanuvçi yozgan matn SQL sörovga yopiştirilsa, matn buyruqqa aylanadi: parolsiz kiriş yoki bazani köçirib oliş mumkin bölib qoladi.\n- Himoya: parametrli sörov (prepared statement), bazada kam huquqli akkaunt, xato matnini yaşiriş.' },
      { title: 'XSS turlari', text: 'Sayt begona matnni HTML sifatida çiqarsa, boşqa odamning brauzerida skript işlaydi.\n- Stored: kod bazada saqlanadi (izoh, profil) va har bir köruvçida işlaydi.\n- Reflected: kod sörovda keladi va javobda darrov qaytadi (zararli havola).\n- DOM-based: server qatnaşmaydi, sahifadagi JavaScript özi xavfli joyga (innerHTML) yozadi.\n- Himoya: chiqişni kodlaş, textContent, Content-Security-Policy, httpOnly cookie.' },
      { title: 'CSRF', text: 'Siz kirib turgan saytga boşqa sahifa sizning nomingizdan sörov yuboradi, brauzer cookie ni özi qöşadi.\n- Himoya: SameSite cookie, CSRF tokeni, özgartiruvçi amallarni GET bilan qilmaslik.' },
      { title: 'IDOR', text: 'Manzildagi raqamni özgartirib (/order/15 → /order/16) birovning ma\'lumotini oçiş. Sabab: server «bu yozuv şu odamnikimi» deb tekşirmaydi.\n- Himoya: har sörovda egalikni serverda tekşiriş. ID ni yaşirişning özi yetarli emas.' },
      { title: 'XXE', text: 'XML öqiydigan server taşqi entity larga ruxsat bersa, hujumçi XML içida serverdagi faylni yoki içki manzilni çaqiradi.\n- Himoya: parserda DTD va taşqi entity larni öçiriş, imkon bölsa JSON işlatiş.' },
      { title: 'Command injection', text: 'Server terminal buyruğini foydalanuvçi matni bilan tuzsa, ; | && orqali qöşimça buyruq bajariladi.\n- Himoya: shell siz çaqiriş (argumentlar massivi), qiymatni qat\'iy tekşiriş, kam huquq.' },
      { title: 'SSRF', text: 'Server foydalanuvçi bergan manzilni oçsa, hujumçi server orqali içki tarmoqqa va bulut metadata manziliga yetadi.\n- Himoya: ruxsat etilgan domenlar röyxati, içki IP larni va redirect ni taqiqlaş.' },
    ],
  },
  {
    id: 'network', title: 'Tarmoq xavfsizligi',
    topics: [
      { title: 'TCP three-way handshake', text: 'Ulaniş uç qadamda örnatiladi: mijoz SYN yuboradi, server SYN-ACK qaytaradi, mijoz ACK bilan tasdiqlaydi.\n- SYN flood hujumi: SYN köp yuborilib, ACK berilmaydi va server navbati töladi. Himoya: SYN cookies, limit.' },
      { title: 'Firewall', text: 'Qaysi trafik ötişi mumkinligini qoidalar bilan hal qiladi.\n- Paket filtri: IP va portga qaraydi.\n- Stateful: ulaniş holatini eslab qoladi.\n- WAF: HTTP sörov mazmunini tekşiradi.\n- Asosiy tamoyil: hammasini taqiqlab, faqat keraklisiga ruxsat beriş (default deny).' },
      { title: 'IDS va IPS farqi', text: 'IDS trafikni kuzatadi va ogohlantiradi, lekin töxtatmaydi. IPS trafik yölida turadi va zararli paketni bloklaydi.\n- Signature usuli tanish hujumni topadi, anomaly usuli odatdagidan çetlaşişni.' },
      { title: 'VPN', text: 'Ommaviy tarmoq ustidan şifrlangan tunnel. Masofadagi xodim içki tarmoqqa xavfsiz ulanadi (WireGuard, OpenVPN, IPsec).\n- VPN trafikni yöl-yölakay yaşiradi, lekin zararli saytdan yoki virusdan himoya qilmaydi.' },
      { title: 'DMZ', text: 'Internetdan körinadigan serverlar (veb, pochta) uçun alohida zona. Ular buzilsa ham hujumçi içki tarmoqqa töğridan-töğri ötolmaydi.' },
      { title: 'NAT', text: 'Içki IP manzillarni (192.168.x.x) bitta taşqi IP ga almaştiradi. IPv4 manzillarni tejaydi.\n- NAT firewall emas: unga xavfsizlik vositasi sifatida tayanib bölmaydi.' },
      { title: 'Muhim portlar', text: '- 21 FTP, 22 SSH, 23 Telnet (şifrsiz), 25 SMTP\n- 53 DNS, 80 HTTP, 443 HTTPS\n- 110 POP3, 143 IMAP, 445 SMB, 3389 RDP\n- 3306 MySQL, 5432 PostgreSQL\nInternetga keraksiz oçiq port — ortiqça eşik.' },
      { title: 'DNS xavfsizligi', text: 'DNS domen nomini IP ga aylantiradi. Javob soxtalaştirilsa (cache poisoning), odam yolğon saytga tuşadi.\n- Himoya: DNSSEC (javob imzosi), DoH/DoT (şifrlaş), DNS loglarini kuzatiş (tunneling belgisi: uzun, tasodifiy subdomenlar).' },
      { title: 'ARP spoofing', text: 'Lokal tarmoqda ARP javobi tekşirilmaydi: hujumçi «şlyuz menman» deb, trafikni özi orqali ötkazadi (man-in-the-middle).\n- Himoya: switch da Dynamic ARP Inspection, statik yozuvlar, hamma joyda HTTPS.' },
    ],
  },
  {
    id: 'crypto', title: 'Kriptografiya',
    topics: [
      { title: 'Hash va şifrlaş', text: 'Hash — bir tomonlama: matndan barmoq izi olinadi, orqaga qaytarib bölmaydi (SHA-256). Butunlik va parol saqlaşda işlatiladi.\nŞifrlaş — ikki tomonlama: kalit bilan asl matn qaytariladi.\nBase64 — bularning hiç biri emas, şunçaki kodlaş.' },
      { title: 'AES va RSA', text: 'AES — simmetrik: bitta kalit ham şifrlaydi, ham oçadi. Tez, katta ma\'lumot uçun.\nRSA — asimmetrik: oçiq kalit bilan şifrlanadi, maxfiy kalit bilan oçiladi. Sekin, kalit almaşiş va imzo uçun.' },
      { title: 'TLS/SSL qanday işlaydi', text: 'SSL eskirgan, hozir TLS 1.2 va 1.3 işlatiladi.\n- Server sertifikatini körsatadi, brauzer uni işonçli markaz (CA) imzosi orqali tekşiradi.\n- Ikki tomon asimmetrik usulda umumiy seans kalitini keliştiradi.\n- Keyingi ma\'lumot tez simmetrik şifr bilan ketadi.' },
      { title: 'Parol uçun salt', text: 'Salt — har bir parolga qöşiladigan tasodifiy qiymat. Bir xil parollar ham har xil hash beradi va tayyor jadvallar (rainbow table) foydasiz bölib qoladi.\n- Parol uçun sekin algoritm kerak: bcrypt, scrypt yoki Argon2. Oddiy SHA-256 juda tez.' },
    ],
  },
  {
    id: 'malware', title: 'Zararli dasturlar (malware)',
    topics: [
      { title: 'Turlari', text: '- Virus: boşqa faylga yopişadi, fayl oçilganda tarqaladi.\n- Worm: odam yordamisiz, tarmoq orqali özi tarqaladi.\n- Trojan: foydali dastur qiyofasida keladi.\n- Ransomware: fayllarni şifrlab, tovon talab qiladi.\n- Rootkit: tizim çuqurida yaşirinib, özini va boşqa zararli kodni körsatmaydi.' },
      { title: 'Aniqlaş usullari', text: '- Signature: tanish hash yoki bayt namunasi (YARA).\n- Xulq-atvor: köp faylni birdan özgartiriş, notanişga ulaniş.\n- Statik tahlil: işga tuşirmasdan string va import larni köriş.\n- Dinamik tahlil: izolyatsiyalangan sandbox da işga tuşirib kuzatiş.' },
      { title: 'Himoya', text: 'Yangilanişlar, admin huquqisiz işlaş, noma\'lum fayl va makrolarni oçmaslik. Ransomware dan asosiy himoya — tarmoqdan uzilgan, tiklab körilgan zaxira nusxa.' },
    ],
  },
  {
    id: 'ir', title: 'Hodisalarga javob beriş (incident response)',
    topics: [
      { title: 'Boşqariş tartibi', text: '- Tayyorgarlik: reja, kontaktlar, backup.\n- Aniqlaş va tahlil.\n- Cheklaş (containment): zararlangan maşinani tarmoqdan ajratiş.\n- Tozalaş (eradication).\n- Tiklaş (recovery).\n- Xulosa: nima boldi va takrorlanmasligi uçun nima qilinadi.' },
      { title: 'Forensik tahlil', text: 'Dalilni buzmasdan yiğiş. Avval tez yöqoladigani (xotira, ulanişlar, jarayonlar), keyin disk.\n- Asl nusxada emas, obrazda işlanadi; hash olinadi; kim qaçon dalilga tekkani yoziladi (chain of custody).' },
      { title: 'Muhim loglar', text: '- Autentifikatsiya: Linux /var/log/auth.log, Windows Security log.\n- Veb server: access va error log.\n- Firewall, VPN, DNS va proxy loglari.\n- EDR ogohlantirişlari.\nLoglar alohida serverga yiğilsin: hujumçi mahalliysini öçirişi mumkin.' },
    ],
  },
  {
    id: 'siem', title: 'SIEM va SOC',
    topics: [
      { title: 'SIEM nima', text: 'Turli manbalardan loglarni bir joyga yiğib, ularni boğlaydi va şubhali holatda ogohlantiradi (Wazuh, Splunk, Elastic).' },
      { title: 'SOC analitigi nima qiladi', text: '- L1: ogohlantirişni köradi, haqiqiy yoki yolğonligini (false positive) ajratadi.\n- L2: çuqur tekşiradi va javob çorasini köradi.\n- L3: yaşirin tahdidlarni qidiradi (threat hunting), qoidalarni yaxşilaydi.' },
      { title: 'Sigma qoidalari', text: 'Log hodisalarini aniqlaş uçun umumiy YAML format: bir marta yozilib, turli SIEM sörovlariga aylantiriladi.\n- Asosiy qismlari: title, logsource, detection, condition, level.' },
      { title: 'Windows event ID lari', text: '- 4624: muvaffaqiyatli kiriş.\n- 4625: muvaffaqiyatsiz kiriş (ketma-ket köp bölsa — parol taxmini).\n- 4672: imtiyozli huquq bilan kiriş.\n- 4688: yangi jarayon.\n- 4720: foydalanuvçi yaratildi.\n- 1102: Security log tozalandi.\n- Logon Type 3 — tarmoqdan, 10 — masofaviy ekran (RDP).' },
    ],
  },
  {
    id: 'iam', title: 'Identifikatsiya va kiriş boşqaruvi',
    topics: [
      { title: 'Autentifikatsiya omillari', text: '- Biladigan narsangiz: parol, PIN.\n- Egalik qiladigan narsangiz: telefon, xavfsizlik kaliti.\n- Özingizga xos: barmoq izi, yuz.\nMFA — kamida ikkita HAR XIL turdagi omil. Ikkita parol MFA emas. SMS dan ilova yoki apparat kalit (passkey, FIDO2) yaxşiroq.\nAutentifikatsiya «kimsan?», avtorizatsiya «nima qila olasan?» degan savol.' },
      { title: 'RBAC va least privilege', text: 'RBAC: huquq odamga emas, rolga beriladi, odam rol oladi.\nLeast privilege: har kimga faqat işiga kerakli eng kam huquq. Vaqtinça kerak bölsa, vaqtinça beriladi.' },
      { title: 'SSO, OAuth va OpenID Connect', text: 'SSO — bir marta kirib, köp xizmatdan foydalaniş.\nOAuth 2.0 — ruxsat beriş: ilova parolingizni bilmasdan ma\'lumotingizga cheklangan token oladi.\nOpenID Connect — OAuth ustidagi autentifikatsiya: ID token «bu kim» ekanini bildiradi.' },
      { title: 'Kerberos', text: 'Active Directory dagi asosiy protokol. Parol tarmoqda yurmaydi: KDC avval TGT beradi, keyin TGT bilan har xizmatga alohida çipta olinadi. Soatlar mos bölişi şart.\n- Tanish hujum: Kerberoasting — xizmat çiptasini olib, parolini oflayn taxmin qiliş. Himoya: xizmat akkauntlariga uzun tasodifiy parol.' },
    ],
  },
  {
    id: 'cloud', title: 'Bulut xavfsizligi',
    topics: [
      { title: 'Shared responsibility model', text: 'Provayder bulutning özini himoya qiladi (bino, apparat, tarmoq). Siz bulut içidagini: ma\'lumot, akkauntlar, sozlamalar. IaaS da mas\'uliyatingiz köproq, SaaS da kamroq.' },
      { title: 'Oçiq S3 bucket', text: 'Fayl ombori «hammaga oçiq» qilib qöyilsa, manzilni topgan istalgan odam öqiydi.\n- Himoya: Block Public Access, şifrlaş, kiriş loglari.' },
      { title: 'IAM notöğri sozlanişi', text: '«*» huquqlar, MFA siz admin, kodga yozib qöyilgan kalitlar.\n- Himoya: least privilege, doimiy kalit örniga rol, kalitlarni almaştirib turiş, root akkauntni işlatmaslik.' },
      { title: 'CSPM', text: 'Cloud Security Posture Management: bulut sozlamalarini doimiy tekşirib, xavfli holatlarni (oçiq bucket, keraksiz port) topadigan vosita.' },
      { title: 'CIEM', text: 'Cloud Infrastructure Entitlement Management: kimda qanday huquq borligini tahlil qiladi va ortiqça yoki işlatilmaydigan huquqlarni körsatadi.\nQisqasi: CSPM — «sozlama töğrimi», CIEM — «huquq ortiqça emasmi».' },
    ],
  },
  {
    id: 'passwords', title: 'Parol xavfsizligi',
    topics: [
      { title: 'Parol siyosati', text: 'Uzunlik murakkablikdan muhim. NIST tavsiyasi: uzun parol-iboralarga ruxsat beriş, sizib çiqqan parollar röyxati bilan tekşiriş, sababsiz davriy almaştirişni talab qilmaslik, MFA.' },
      { title: 'Parol menejeri', text: 'Har saytga alohida tasodifiy parol yaratadi va şifrlab saqlaydi. Siz bitta kuçli asosiy parolni eslab qolasiz va unga MFA qöyasiz.' },
      { title: 'Credential stuffing', text: 'Bir saytdan sizgan login-parol juftliklarini boşqa saytlarda sinaş. Parolni takrorlaganlar zarar köradi.\n- Himoya: har joyga har xil parol, MFA, urinişlar limiti.' },
      { title: 'Password spraying', text: 'Köp akkauntga bir-ikkita ommabop parolni sinaş: har akkauntda uriniş kam bölgani uçun bloklaş işlamaydi.\n- Himoya: ommabop parollarni taqiqlaş, bir IP dan köp akkauntga urinişni kuzatiş, MFA.' },
    ],
  },
  {
    id: 'social', title: 'Social engineering',
    topics: [
      { title: 'Fishing va vishing', text: 'Fishing — soxta xat yoki sahifa orqali ma\'lumot oliş. Spear phishing — aniq odamga moslangani. Smishing — SMS, vishing — telefon qöngiroği.\n- Belgilar: şoşiliş, qörqitiş yoki mukofot, göyo tanişdan, lekin manzil boşqaça.' },
      { title: 'Pretexting', text: 'Oldindan töqilgan rol bilan işonç qozoniş: «IT bölimidanman, kodingizni ayting».\n- Qoida: parol va tasdiqlaş kodini hiç kimga aytmang; sörovni özingiz bilgan raqam orqali qayta tekşiring.' },
      { title: 'Xodimlarni öqitiş', text: 'Yiliga bir marta leksiya yetmaydi: qisqa muntazam darslar, ruxsat bilan ötkaziladigan sinov fishing xatlari, xabar beriş uçun oson tugma va xato qilganni jazolamaslik.' },
    ],
  },
  {
    id: 'frameworks', title: 'Xavfsizlik freymvorklari',
    topics: [
      { title: 'NIST CSF', text: 'Riskni boşqariş uçun 2.0 talqinida 6 funksiya: Govern, Identify, Protect, Detect, Respond, Recover.' },
      { title: 'ISO/IEC 27001', text: 'Axborot xavfsizligini boşqariş tizimi (ISMS) standarti, sertifikat beriladi. 2022 talqinidagi A ilovada 93 ta nazorat 4 guruhga bölingan: taşkiliy, odamlar, jismoniy, texnologik.' },
      { title: 'OWASP Top 10', text: 'Veb ilovalardagi eng muhim risklar röyxati, bir neça yilda yangilanadi. Birinçi örinda — Broken Access Control; röyxatda injection, notöğri sozlaş, kriptografik xatolar va ta\'minot zanjiri ham bor.' },
      { title: 'CIS Controls', text: 'Amaliy çoralarning ustuvorlik bilan tuzilgan röyxati (v8 da 18 ta). Boşlaş: qurilma va dasturlar röyxatini yuritiş, xavfsiz sozlaş, huquqlarni boşqariş.' },
      { title: 'MITRE ATT&CK', text: 'Haqiqiy hujumçilar xatti-harakatlarining bazasi. Tactic — maqsad (masalan, Persistence), technique — usul (masalan, Scheduled Task). SOC qoidalari qamrovini tekşirişda işlatiladi.' },
    ],
  },
  {
    id: 'vulns', title: 'Zaifliklarni boşqariş',
    topics: [
      { title: 'CVE va CVSS', text: 'CVE — aniq zaiflikning yagona raqami (CVE-2021-44228 — Log4Shell).\nCVSS — 0 dan 10 gaça oğirlik bahosi: 0.1–3.9 past, 4.0–6.9 örta, 7.0–8.9 yuqori, 9.0–10 kritik.' },
      { title: 'Patch management', text: 'Aktivlar röyxati → yangilanişlarni kuzatiş → sinov muhitida tekşiriş → örnatiş → natijani tasdiqlaş. Faol işlatilayotgan zaifliklar (CISA KEV röyxati) birinçi navbatda yopiladi.' },
      { title: 'Risk baholaş', text: 'Risk ≈ ehtimol × ta\'sir. Bir xil CVSS li zaiflik internetga oçiq serverda içkisidan xavfliroq.\n- Riskka javob: kamaytiriş, ötkaziş (suğurta), qoçiş yoki qabul qiliş.' },
    ],
  },
  {
    id: 'pentest', title: 'Pentest vositalari va jarayoni',
    topics: [
      { title: 'Muhim qoida', text: 'Faqat yozma ruxsat bor tizimda, keliştirilgan doira (scope) içida. Ruxsatsiz skanerlaş va hujum — qonun buziliş.' },
      { title: 'Pentest va vulnerability assessment farqi', text: 'Vulnerability assessment zaifliklarni keng qidirib, röyxat va ustuvorlik beradi.\nPentest esa ularni haqiqatan işlatib körib, qançalik zarar yetişini isbotlaydi. Birinçisi keng, ikkinçisi çuqur.' },
      { title: 'Pentest bosqiçlari', text: '- Keliştiriş va doirani belgilaş.\n- Razvedka (reconnaissance).\n- Skanerlaş va sanab çiqiş (enumeration).\n- Ekspluatatsiya.\n- Kirgandan keyingi işlar (post-exploitation).\n- Hisobot va qayta tekşiriş.' },
      { title: 'Exploit, payload va PoC', text: 'Exploit — zaiflikdan foydalanadigan kod yoki usul.\nPayload — zaiflik orqali kirgandan keyin bajariladigan qism (masalan, shell oçiş).\nPoC — zaiflik borligini zarar yetkazmasdan isbotlaydigan namuna.' },
      { title: 'Asosiy vositalar', text: '- Nmap: oçiq port va xizmatlarni topiş.\n- Burp Suite: veb sörovlarni ushlab tekşiriş.\n- Metasploit: ma\'lum zaifliklarni sinaş freymvorki.\n- Wireshark: tarmoq paketlarini tahlil qiliş.' },
    ],
  },
  {
    id: 'coding', title: 'Xavfsiz kodlaş (secure coding)',
    topics: [
      { title: 'Kiritişni tekşiriş', text: 'Har qanday taşqi ma\'lumot işonçsiz. Serverda turi, uzunligi va formatini tekşiring; taqiq röyxatidan ruxsat röyxati (allowlist) yaxşiroq. Brauzerdagi tekşiriş himoya emas.' },
      { title: 'Çiqişni kodlaş', text: 'Ma\'lumot qayerga çiqsa, şu joy uçun kodlanadi: HTML, atribut, URL, JavaScript. SQL uçun — parametrli sörov.' },
      { title: 'Buffer overflow dan himoya', text: 'Ajratilgan xotiradan ortiq yozilsa, qöşni ma\'lumot buziladi va kod boşqaruvi olinişi mumkin (asosan C/C++).\n- Himoya: uzunlikni tekşiriş, gets/strcpy örniga cheklovli funksiyalar, ASLR, DEP, stack canary, xotira xavfsiz tillar.' },
      { title: 'Sirlar va kutubxonalar', text: 'Parol va kalitlar kodda va git da turmaydi. Kutubxonalar yangilanadi va skanerlanadi (npm audit).' },
    ],
  },
  {
    id: 'endpoint', title: 'Endpoint xavfsizligi',
    topics: [
      { title: 'Antivirus va EDR', text: 'Antivirus asosan tanish zararli fayllarni topadi. EDR jarayonlar xatti-harakatini yozib boradi, şubhali zanjirni aniqlaydi va maşinani masofadan ajrata oladi.' },
      { title: 'Hardening', text: 'Hujum yuzasini kiçraytiriş: keraksiz xizmat va portlarni öçiriş, standart parollarni almaştiriş, diskni şifrlaş, yangilaş, admin huquqini cheklaş.' },
      { title: 'Application whitelisting', text: 'Faqat ruxsat etilgan dasturlar işga tuşadi, qolgan hammasi taqiqlanadi (Windows da AppLocker yoki WDAC).' },
    ],
  },
  {
    id: 'wireless', title: 'Simsiz tarmoq xavfsizligi',
    topics: [
      { title: 'WPA2 va WPA3', text: 'WPA2-Personal da handshake ushlab olinsa, kuçsiz parolni oflayn taxmin qiliş mumkin. WPA3 SAE usuli bilan buni keskin qiyinlaştiradi va forward secrecy beradi.\n- WPS ni öçiring, uzun parol qöying.' },
      { title: 'Evil Twin', text: 'Haqiqiy tarmoq nomi bilan qöyilgan soxta nuqta: odamlar ulanib, trafik hujumçidan ötadi.\n- Himoya: ommaviy Wi-Fi da VPN, HTTPS ogohlantirişini e\'tiborsiz qoldirmaslik, korxonada 802.1X sertifikat tekşiruvi.' },
      { title: 'Rogue access point', text: 'Ruxsatsiz korxona tarmoğiga ulangan nuqta (hatto xodim yaxşi niyatda qöygan bölsa ham) içki tarmoqqa orqa eşik oçadi.\n- Himoya: simsiz skaner (WIDS), portlarda 802.1X.' },
    ],
  },
  {
    id: 'privacy', title: 'Muvofiqlik va maxfiylik',
    topics: [
      { title: 'GDPR', text: 'Yevropa Ittifoqi odamlarining ma\'lumotini işlaydigan har kimga tegişli. Qonuniy asos, maqsadni cheklaş, keragiça ma\'lumot yiğiş, köriş va öçirtiriş huquqi. Jiddiy buzilişda nazorat organiga 72 soat içida xabar beriladi.' },
      { title: 'Şaxsiy ma\'lumotlar', text: 'Odamni aniqlaş mumkin bölgan har qanday ma\'lumot: ism, telefon, email, IP, joylaşuv. Soğliq va biometriya alohida himoya talab qiladi. Özbekistonda «Şaxsga doir ma\'lumotlar töğrisida»gi qonun amal qiladi.' },
      { title: 'Ma\'lumotlarni tasniflaş', text: 'Odatda 4 daraja: oçiq, içki, maxfiy, qat\'iy maxfiy. Darajaga qarab kim kira olişi, qayerda saqlanişi va qanday öçirilişi belgilanadi.' },
    ],
  },
];
