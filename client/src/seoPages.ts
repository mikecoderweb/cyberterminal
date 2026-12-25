// Sahifalar ma'lumoti: brauzer (seo.ts) ham, server (web.ts) ham shu fayldan oladi; React'ga bog'liq emas
export const SITE = 'https://cyberterminal.uz';

type Meta = { title: string; description: string };

/** Qidiruvda chiqadigan sahifalar. Qolganlari (akkaunt, admin, profil, o'yin xonasi) indekslanmaydi */
export const pages: Record<'uz' | 'en' | 'ru', Record<string, Meta>> = {
  "uz": {
    "/": {
      "title": "CyberTerminal — Linux, macOS, CMD va PowerShell buyruqlarini öyin orqali örganing",
      "description": "CyberTerminal (Cyber Terminal): terminal buyruqlari va kiberxavfsizlikni brauzerda öynab örganing. Linux, macOS, Windows CMD, PowerShell darslari va CTF challenge'lar. Bepul, örnatiş şart emas."
    },
    "/linux": {
      "title": "Linux terminal buyruqlari — darslar va challenge'lar | CyberTerminal",
      "description": "Linux buyruqlarini brauzerda maşq qiling: fayllar, qidiruv, huquqlar, jarayonlar, tarmoq va CTF vazifalari."
    },
    "/macos": {
      "title": "macOS Terminal buyruqlari — öyin orqali darslar | CyberTerminal",
      "description": "macOS Terminal buyruqlarini brauzerda amalda örganing."
    },
    "/windows": {
      "title": "Windows CMD buyruqlari — darslar va maşqlar | CyberTerminal",
      "description": "Windows buyruq qatori (CMD) buyruqlarini amaliy topşiriqlar bilan örganing."
    },
    "/git": {
      "title": "Git buyruqlari — tarix va shoxlar bilan örganing | CyberTerminal",
      "description": "Git'ni brauzerda maşq qilib örganing: commit, shox, merge va konfliktlar."
    },
    "/ssh": {
      "title": "SSH va kalitlar — serverga xavfsiz ulaning | CyberTerminal",
      "description": "SSH'ni brauzerda maşq qilib örganing: ssh-keygen, kalitlar, config va scp."
    },
    "/soc": {
      "title": "SOC va log tahlili — hujumni topiş va himoyalanış | CyberTerminal",
      "description": "grep, awk va iptables bilan loglardan brute-force, SQL injection va DDoS ni topib, IP'ni bloklashni örganing."
    },
    "/appsec": {
      "title": "18 ta veb zaifligi — amaliy darslar | CyberTerminal",
      "description": "SQL injection, XSS, CSRF, SSRF va boşqa 14 ta zaiflikni topiş va yopişni terminalda örganing."
    },
    "/web": {
      "title": "Veb xavfsizligi — SQL injection, XSS, IDOR | CyberTerminal",
      "description": "O'quv saytda SQL injection, XSS va IDOR zaifliklarini topiş va tuzatilgan sayt bilan solishtirişni örganing."
    },
    "/crypto": {
      "title": "Kriptografiya — xeş, parol va shifrlar | CyberTerminal",
      "description": "sha256sum, base64 va tr bilan xeşlar, parollarni sindiriş va shifrlarni brauzerda örganing."
    },
    "/forensics": {
      "title": "Forensika — dalillarni tahlil qilişni örganing | CyberTerminal",
      "description": "file, xxd, strings va exiftool bilan yolğon kengaytma, metama'lumot va yashirin matnni topiş."
    },
    "/python": {
      "title": "Python for Security — xavfsizlik uchun Python | CyberTerminal",
      "description": "Python skriptlari bilan log tahlili, xeshlar va parol tekshiruvini brauzerda mashq qilib örganing."
    },
    "/netbasics": {
      "title": "Tarmoq asoslari — IP, DNS va portlar | CyberTerminal",
      "description": "ip, ping, dig va ss buyruqlari bilan tarmoq asoslarini brauzerda mashq qilib örganing."
    },
    "/k8s": {
      "title": "Kubernetes — kubectl mashqlari | CyberTerminal",
      "description": "kubectl bilan pod, deployment va servislarni brauzerdagi simulyatorda boşqarişni örganing."
    },
    "/npm": {
      "title": "npm va Node.js mashqlari | CyberTerminal",
      "description": "npm init, install, run va audit buyruqlarini brauzerda mashq qilib örganing."
    },
    "/commands": {
      "title": "Buyruqlar luğati | CyberTerminal",
      "description": "Saytdagi barçа darslarning buyruqlari bir joyda. Qatorni bossangiz, öşa darsda sinab köring."
    },
    "/roadmap": {
      "title": "Kiberxavfsizlik roadmapi: hamma sohalar | CyberTerminal",
      "description": "Pentest, SOC, veb xavfsizlik, forensika, bulut va boşqa sohalar uçun bosqiçma-bosqiç yöl xaritasi."
    },
    "/careers": {
      "title": "IT va kiberxavfsizlik kasblari | CyberTerminal",
      "description": "Pentester, SOC analitik, DevOps va boşqa kasblar: nimani örganiş, qaysi toollar va buyruqlar kerak."
    },
    "/teams": {
      "title": "Kiberxavfsizlik jamoalari: Red, Blue, Purple | CyberTerminal",
      "description": "Red, Blue, Purple, Yellow, Orange, Green, White, Black va Gray jamoalari nima qiladi va nimani örganiş kerak."
    },
    "/osint": {
      "title": "OSINT — ochiq manbalardan razvedka qilishni örganing | CyberTerminal",
      "description": "OSINT darslari: ochiq manbalardan odam, domen va kompaniya haqida ma'lumot yig'ish, whois, DNS va metama'lumotlar bilan amaliy mashqlar brauzerda. Faqat o'quv nishonlari."
    },
    "/webfuzz": {
      "title": "Web Fuzzing — gobuster va ffuf bilan yashirin sahifalarni topish | CyberTerminal",
      "description": "Gobuster, ffuf va dirb bilan veb-saytdagi yashirin sahifa va papkalarni topishni brauzerda mashq qilib örganing. Faqat o'quv nishonlari."
    },
    "/hydra": {
      "title": "Hydra, John va Hashcat — parol xavfsizligini tekshirishni örganing | CyberTerminal",
      "description": "Hydra, John the Ripper va Hashcat bilan parollar qanchalik oson topilishini o'quv muhitida tekshiring va kuchli parol qoidalarini örganing."
    },
    "/burp": {
      "title": "Burp Suite — veb so'rovlarni ushlab tekshirishni örganing | CyberTerminal",
      "description": "Burp Suite bilan brauzer va sayt o'rtasidagi so'rovlarni ko'rish, o'zgartirish va zaifliklarni topishni o'quv saytida mashq qiling."
    },
    "/owasp": {
      "title": "OWASP Top 10 — eng xavfli veb zaifliklarni amalda örganing | CyberTerminal",
      "description": "OWASP Top 10 ro'yxatidagi zaifliklarni (SQL injection, XSS, buzilgan kirish nazorati va boshqalar) DVWA uslubidagi o'quv saytida topib tuzatishni mashq qiling."
    },
    "/wazuh": {
      "title": "Wazuh SIEM — hujumlarni sezadigan bepul tizimni örganing | CyberTerminal",
      "description": "Wazuh bilan serverlardan loglarni yig'ish, ogohlantirishlarni tahlil qilish va shubhali harakatlarni aniqlashni brauzerda mashq qiling."
    },
    "/metasploit": {
      "title": "Metasploit — zaifliklarni amalda sinashni örganing | CyberTerminal",
      "description": "Metasploit Framework bilan ma'lum zaifliklarni o'quv nishonlarida sinash, modul va payload tanlashni brauzerda mashq qiling. Faqat ruxsat etilgan nishonlar."
    },
    "/cloud": {
      "title": "Cloud Security — AWS xavfsizligini örganing | CyberTerminal",
      "description": "S3, IAM va security group xatolarini simulyatsiya qilingan AWS da topib tuzatishni brauzerda mashq qiling."
    },
    "/ir": {
      "title": "Incident Response — kiberhodisaga javob berishni örganing | CyberTerminal",
      "description": "Hujumni aniqlash, to'xtatish, tozalash va hisobot yozishni brauzerda mashq qilib örganing."
    },
    "/netdef": {
      "title": "Network Defense — tarmoq trafigini tahlil qilib himoyalaning | CyberTerminal",
      "description": "tshark, ufw va iptables bilan port skanerlash va DNS orqali ma'lumot o'g'irlashni topib, hujumni bloklashni mashq qiling."
    },
    "/hardening": {
      "title": "Linux Hardening — serverni mustahkamlashni örganing | CyberTerminal",
      "description": "SSH, ruxsatlar, ufw firewall va xizmatlarni brauzerda mashq qilib, serverni hujumdan himoyalashni örganing."
    },
    "/regex": {
      "title": "Regex — muntazam ifodalarni grep va sed bilan örganing | CyberTerminal",
      "description": "Regex'ni brauzerda maşq qilib örganing: grep, sed, guruhlar, takrorlar va almashtirish."
    },
    "/sql": {
      "title": "SQL so'rovlari — ma'lumotlar bazasini örganing | CyberTerminal",
      "description": "SQL'ni brauzerda maşq qilib örganing: SELECT, JOIN, GROUP BY va jadvallarni özgartirish."
    },
    "/mitm": {
      "title": "MITM hujumi: aniqlaş va himoya | CyberTerminal",
      "description": "Man-in-the-middle nima, ARP spoofing va soxta sertifikatni qanday aniqlaş. Xavfsiz simulyatsiya."
    },
    "/mitre": {
      "title": "MITRE ATT&CK darslari: taktika va texnikalar | CyberTerminal",
      "description": "MITRE ATT&CK nima, taktika va texnika farqi, ogohlantirişni texnikaga moslaş. Xavfsiz maşqlar."
    },
    "/ddos": {
      "title": "DDoS hujumi: turlari, aniqlaş va himoya | CyberTerminal",
      "description": "DDoS nima, uni logdan qanday aniqlaş va toxtatiş. Brauzerdagi xavfsiz simulyatsiya."
    },
    "/feedback": {
      "title": "Fikrlar — sayt haqida yozing | CyberTerminal",
      "description": "CyberTerminal haqida fikr va takliflaringizni qoldiring."
    },
    "/wifi": {
      "title": "Wi-Fi xavfsizligi: WPA2, WPA3 va WPS | CyberTerminal",
      "description": "WPA2/WPA3 qanday işlaşini, zaif parol va WPS xavfini örganing. Haqiqiy tarmoqqa hujum emas."
    },
    "/arsenal": {
      "title": "Security Arsenal: Hydra, Sherlock va boşqalar | CyberTerminal",
      "description": "Kiberxavfsizlikda keng işlatiladigan vositalarni (Hydra, Sherlock, ipconfig) terminalda sinab köring."
    },
    "/core": {
      "title": "Cyber Core: kiberxavfsizlikning 17 bölimi, docs va vazifalar | CyberTerminal",
      "description": "Veb, tarmoq, kriptografiya, SOC, bulut va boşqa mavzular: avval qöllanma, keyin terminalda vazifa."
    },
    "/machine": {
      "title": "Nişon maşina Falcon — razvedkadan rootgaça | CyberTerminal",
      "description": "Bitta nişonni nmap, gobuster va ssh bilan tekşirib, user va root flaglarini oling."
    },
    "/nmap": {
      "title": "Nmap va Wireshark — tarmoqni skanerlab örganing | CyberTerminal",
      "description": "Nmap va tshark'ni brauzerda maşq qilib örganing: port skanerlash va paketlarni tahlil qilish."
    },
    "/docker": {
      "title": "Docker konteynerlari — image va compose bilan örganing | CyberTerminal",
      "description": "Docker'ni brauzerda maşq qilib örganing: konteynerlar, portlar, Dockerfile va compose."
    },
    "/bash": {
      "title": "Bash skriptlari — skript yozib örganing | CyberTerminal",
      "description": "Bash'ni brauzerda maşq qilib örganing: skriptlar, özgaruvçilar, if, for va funksiyalar."
    },
    "/powershell": {
      "title": "PowerShell buyruqlari — öyin orqali darslar | CyberTerminal",
      "description": "PowerShell cmdlet'larini brauzerda maşq qilib örganing."
    }
  },
  "en": {
    "/": {
      "title": "CyberTerminal — learn Linux, macOS, CMD and PowerShell by playing",
      "description": "Learn terminal commands and cybersecurity in your browser: lessons and CTF challenges for Linux, macOS, CMD and PowerShell."
    },
    "/linux": {
      "title": "Linux terminal commands — lessons and challenges | CyberTerminal",
      "description": "Practise Linux commands in the browser: files, search, permissions, processes, networking and CTF tasks."
    },
    "/macos": {
      "title": "macOS Terminal commands — learn by playing | CyberTerminal",
      "description": "Learn macOS Terminal commands hands-on in your browser."
    },
    "/windows": {
      "title": "Windows CMD commands — lessons and practice | CyberTerminal",
      "description": "Learn Windows Command Prompt with practical tasks."
    },
    "/git": {
      "title": "Git commands — learn history and branches | CyberTerminal",
      "description": "Practise Git in your browser: commits, branches, merges and conflicts."
    },
    "/ssh": {
      "title": "SSH and keys — connect to servers safely | CyberTerminal",
      "description": "Practise SSH in your browser: ssh-keygen, keys, config and scp."
    },
    "/soc": {
      "title": "SOC and log analysis — detect and defend | CyberTerminal",
      "description": "Find brute force, SQL injection and DDoS in logs with grep, awk and iptables, then block the IP."
    },
    "/appsec": {
      "title": "18 web vulnerabilities — hands-on lessons | CyberTerminal",
      "description": "Find and fix SQL injection, XSS, CSRF, SSRF and 14 more in a simulated terminal."
    },
    "/web": {
      "title": "Web security — SQL injection, XSS, IDOR | CyberTerminal",
      "description": "Find SQL injection, XSS and IDOR on a training site and compare it with the fixed version."
    },
    "/crypto": {
      "title": "Cryptography — hashes, passwords and ciphers | CyberTerminal",
      "description": "Learn hashes, password cracking and ciphers in your browser with sha256sum, base64 and tr."
    },
    "/forensics": {
      "title": "Forensics — analyse digital evidence | CyberTerminal",
      "description": "Find lying extensions, metadata and hidden text with file, xxd, strings and exiftool."
    },
    "/python": {
      "title": "Python for Security — scripting for defenders | CyberTerminal",
      "description": "Practise log analysis, hashing and password checks with Python scripts right in the browser."
    },
    "/netbasics": {
      "title": "Networking basics — IP, DNS and ports | CyberTerminal",
      "description": "Practise ip, ping, dig and ss in your browser and learn how networks work."
    },
    "/k8s": {
      "title": "Learn Kubernetes with kubectl | CyberTerminal",
      "description": "Manage pods, deployments and services with kubectl in a browser simulator."
    },
    "/npm": {
      "title": "Learn npm and Node.js | CyberTerminal",
      "description": "Practise npm init, install, run and audit right in your browser."
    },
    "/commands": {
      "title": "Command reference | CyberTerminal",
      "description": "Every command from the lessons in one place. Open a row to try it in that lesson."
    },
    "/roadmap": {
      "title": "Cybersecurity roadmap for every field | CyberTerminal",
      "description": "Step-by-step roadmaps for pentesting, SOC, web security, forensics, cloud security and more."
    },
    "/careers": {
      "title": "IT and cybersecurity careers | CyberTerminal",
      "description": "Pentester, SOC analyst, DevOps and more: what to learn and which tools and commands you need."
    },
    "/teams": {
      "title": "Cybersecurity teams: Red, Blue, Purple | CyberTerminal",
      "description": "What the Red, Blue, Purple, Yellow, Orange, Green, White, Black and Gray teams do and what to learn."
    },
    "/osint": {
      "title": "OSINT — learn open-source intelligence | CyberTerminal",
      "description": "OSINT lessons: gather information about people, domains and companies from public sources, with hands-on whois, DNS and metadata exercises in your browser. Practice targets only."
    },
    "/webfuzz": {
      "title": "Web Fuzzing — find hidden pages with gobuster and ffuf | CyberTerminal",
      "description": "Practise finding hidden pages and directories with gobuster, ffuf and dirb right in your browser. Practice targets only."
    },
    "/hydra": {
      "title": "Hydra, John and Hashcat — learn password auditing | CyberTerminal",
      "description": "See how easily passwords can be guessed with Hydra, John the Ripper and Hashcat in a safe training environment, and learn strong-password rules."
    },
    "/burp": {
      "title": "Burp Suite — intercept and test web requests | CyberTerminal",
      "description": "Practise viewing, modifying and testing requests between browser and site with Burp Suite, and find vulnerabilities on a training site."
    },
    "/owasp": {
      "title": "OWASP Top 10 — learn the most serious web vulnerabilities hands-on | CyberTerminal",
      "description": "Practise finding and fixing OWASP Top 10 vulnerabilities (SQL injection, XSS, broken access control and more) on a DVWA-style training site."
    },
    "/wazuh": {
      "title": "Wazuh SIEM — learn the free system that detects attacks | CyberTerminal",
      "description": "Practise collecting server logs, analysing alerts and detecting suspicious activity with Wazuh right in your browser."
    },
    "/metasploit": {
      "title": "Metasploit — learn to test known vulnerabilities | CyberTerminal",
      "description": "Practise the Metasploit Framework on training targets: choosing modules and payloads right in your browser. Authorised targets only."
    },
    "/cloud": {
      "title": "Cloud Security — learn AWS security | CyberTerminal",
      "description": "Practise finding and fixing S3, IAM and security group mistakes in a simulated AWS right in the browser."
    },
    "/ir": {
      "title": "Incident Response — handle a cyber incident | CyberTerminal",
      "description": "Practise detecting, containing, cleaning up and reporting an attack right in the browser."
    },
    "/netdef": {
      "title": "Network Defense — analyse traffic and block attacks | CyberTerminal",
      "description": "Practise spotting port scans and DNS data theft with tshark, then block the attacker with ufw and iptables."
    },
    "/hardening": {
      "title": "Linux Hardening — secure a server | CyberTerminal",
      "description": "Practise locking down SSH, permissions, the ufw firewall and services right in the browser."
    },
    "/regex": {
      "title": "Regex — learn regular expressions with grep and sed | CyberTerminal",
      "description": "Practise regex in your browser: grep, sed, groups, repeats and replacements."
    },
    "/sql": {
      "title": "SQL queries — learn databases | CyberTerminal",
      "description": "Practise SQL in your browser: SELECT, JOIN, GROUP BY and changing tables."
    },
    "/mitm": {
      "title": "MITM attacks: detection and defence | CyberTerminal",
      "description": "What a man-in-the-middle attack is and how to spot ARP spoofing and bad certificates. A safe simulation."
    },
    "/mitre": {
      "title": "MITRE ATT&CK lessons: tactics and techniques | CyberTerminal",
      "description": "What MITRE ATT&CK is, tactics vs techniques, and mapping alerts to techniques. Safe exercises."
    },
    "/ddos": {
      "title": "DDoS attacks: types, detection and defence | CyberTerminal",
      "description": "What a DDoS is, how to spot it in logs and how to stop it. A safe in-browser simulation."
    },
    "/feedback": {
      "title": "Feedback | CyberTerminal",
      "description": "Leave your comments and suggestions about CyberTerminal."
    },
    "/wifi": {
      "title": "Wi-Fi security: WPA2, WPA3 and WPS | CyberTerminal",
      "description": "Learn how WPA2/WPA3 work and why weak passwords and WPS are risky. No real-network attacks."
    },
    "/arsenal": {
      "title": "Security Arsenal: Hydra, Sherlock and more | CyberTerminal",
      "description": "Try widely used security tools (Hydra, Sherlock, ipconfig) in a simulated terminal."
    },
    "/core": {
      "title": "Cyber Core: 17 cybersecurity areas with docs and tasks | CyberTerminal",
      "description": "Web, network, cryptography, SOC, cloud and more: a guide first, then a terminal task. Lessons in Uzbek."
    },
    "/machine": {
      "title": "Machine Falcon — from recon to root | CyberTerminal",
      "description": "Scan one target with nmap, gobuster and ssh, then capture the user and root flags."
    },
    "/nmap": {
      "title": "Nmap and Wireshark — learn network scanning | CyberTerminal",
      "description": "Practise Nmap and tshark in your browser: port scanning and packet analysis."
    },
    "/docker": {
      "title": "Docker containers — learn images and compose | CyberTerminal",
      "description": "Practise Docker in your browser: containers, ports, Dockerfiles and compose."
    },
    "/bash": {
      "title": "Bash scripting — learn by writing scripts | CyberTerminal",
      "description": "Practise Bash in your browser: scripts, variables, if, for loops and functions."
    },
    "/powershell": {
      "title": "PowerShell commands — learn by playing | CyberTerminal",
      "description": "Practise PowerShell cmdlets in your browser."
    }
  },
  "ru": {
    "/": {
      "title": "CyberTerminal — изучайте Linux, macOS, CMD и PowerShell в игре",
      "description": "Команды терминала и кибербезопасность прямо в браузере: уроки и CTF-задания."
    },
    "/linux": {
      "title": "Команды терминала Linux — уроки и задания | CyberTerminal",
      "description": "Тренируйте команды Linux в браузере: файлы, поиск, права, процессы, сеть и CTF."
    },
    "/macos": {
      "title": "Команды Terminal в macOS — обучение в игре | CyberTerminal",
      "description": "Изучайте команды терминала macOS на практике в браузере."
    },
    "/windows": {
      "title": "Команды Windows CMD — уроки и практика | CyberTerminal",
      "description": "Командная строка Windows на практических заданиях."
    },
    "/git": {
      "title": "Команды Git — история и ветки | CyberTerminal",
      "description": "Тренируйте Git в браузере: коммиты, ветки, слияния и конфликты."
    },
    "/ssh": {
      "title": "SSH и ключи — безопасное подключение к серверам | CyberTerminal",
      "description": "Тренируйте SSH в браузере: ssh-keygen, ключи, config и scp."
    },
    "/soc": {
      "title": "SOC и анализ логов — обнаружение и защита | CyberTerminal",
      "description": "Находите брутфорс, SQL-инъекции и DDoS в логах через grep, awk и iptables и блокируйте IP."
    },
    "/appsec": {
      "title": "18 веб-уязвимостей — практика | CyberTerminal",
      "description": "Найдите и исправьте SQL-инъекцию, XSS, CSRF, SSRF и ещё 14 уязвимостей в терминале."
    },
    "/web": {
      "title": "Безопасность веба — SQL-инъекции, XSS, IDOR | CyberTerminal",
      "description": "Находите SQL-инъекции, XSS и IDOR на учебном сайте и сравнивайте с исправленной версией."
    },
    "/crypto": {
      "title": "Криптография — хеши, пароли и шифры | CyberTerminal",
      "description": "Изучайте хеши, подбор паролей и шифры в браузере: sha256sum, base64 и tr."
    },
    "/forensics": {
      "title": "Форензика — анализ цифровых улик | CyberTerminal",
      "description": "Находите лживые расширения, метаданные и скрытый текст через file, xxd, strings и exiftool."
    },
    "/python": {
      "title": "Python for Security — Python для безопасности | CyberTerminal",
      "description": "Тренируйте анализ логов, хеширование и проверку паролей на Python прямо в браузере."
    },
    "/netbasics": {
      "title": "Основы сетей — IP, DNS и порты | CyberTerminal",
      "description": "Практикуйте ip, ping, dig и ss прямо в браузере."
    },
    "/k8s": {
      "title": "Kubernetes и kubectl на практике | CyberTerminal",
      "description": "Управляйте подами, деплойментами и сервисами в симуляторе."
    },
    "/npm": {
      "title": "npm и Node.js на практике | CyberTerminal",
      "description": "Практикуйте npm init, install, run и audit в браузере."
    },
    "/commands": {
      "title": "Справочник команд | CyberTerminal",
      "description": "Все команды из уроков в одном месте. Нажмите на строку, чтобы попробовать в уроке."
    },
    "/roadmap": {
      "title": "Roadmap по кибербезопасности: все направления | CyberTerminal",
      "description": "Пошаговые карты обучения: пентест, SOC, веб-безопасность, форензика, облака и другое."
    },
    "/careers": {
      "title": "Профессии в IT и кибербезопасности | CyberTerminal",
      "description": "Пентестер, SOC-аналитик, DevOps и другие: что учить, какие инструменты и команды нужны."
    },
    "/teams": {
      "title": "Команды кибербезопасности: Red, Blue, Purple | CyberTerminal",
      "description": "Чем занимаются Red, Blue, Purple, Yellow, Orange, Green, White, Black и Gray команды и что изучать."
    },
    "/osint": {
      "title": "OSINT — разведка по открытым источникам | CyberTerminal",
      "description": "Уроки OSINT: сбор информации о людях, доменах и компаниях из открытых источников, практика с whois, DNS и метаданными прямо в браузере. Только учебные цели."
    },
    "/webfuzz": {
      "title": "Web Fuzzing — поиск скрытых страниц с gobuster и ffuf | CyberTerminal",
      "description": "Тренируйте поиск скрытых страниц и папок с gobuster, ffuf и dirb прямо в браузере. Только учебные цели."
    },
    "/hydra": {
      "title": "Hydra, John и Hashcat — аудит паролей | CyberTerminal",
      "description": "Проверьте в учебной среде, как легко подбираются пароли с Hydra, John the Ripper и Hashcat, и изучите правила надёжных паролей."
    },
    "/burp": {
      "title": "Burp Suite — перехват и проверка веб-запросов | CyberTerminal",
      "description": "Тренируйтесь просматривать и менять запросы между браузером и сайтом в Burp Suite и находить уязвимости на учебном сайте."
    },
    "/owasp": {
      "title": "OWASP Top 10 — главные уязвимости веба на практике | CyberTerminal",
      "description": "Тренируйтесь находить и исправлять уязвимости из OWASP Top 10 (SQL-инъекции, XSS, нарушенный контроль доступа и др.) на учебном сайте в стиле DVWA."
    },
    "/wazuh": {
      "title": "Wazuh SIEM — бесплатная система обнаружения атак | CyberTerminal",
      "description": "Тренируйтесь собирать логи серверов, разбирать оповещения и находить подозрительную активность с Wazuh прямо в браузере."
    },
    "/metasploit": {
      "title": "Metasploit — проверка известных уязвимостей | CyberTerminal",
      "description": "Тренируйтесь работать с Metasploit Framework на учебных целях: выбор модулей и payload прямо в браузере. Только разрешённые цели."
    },
    "/cloud": {
      "title": "Cloud Security — безопасность AWS | CyberTerminal",
      "description": "Тренируйте поиск и исправление ошибок S3, IAM и security group в симулированном AWS прямо в браузере."
    },
    "/ir": {
      "title": "Incident Response — реагирование на инциденты | CyberTerminal",
      "description": "Тренируйте обнаружение, сдерживание, очистку и отчёт об атаке прямо в браузере."
    },
    "/netdef": {
      "title": "Network Defense — анализ трафика и защита сети | CyberTerminal",
      "description": "Тренируйтесь находить сканирование портов и утечки через DNS с tshark и блокировать атакующего через ufw и iptables."
    },
    "/hardening": {
      "title": "Linux Hardening — укрепление сервера | CyberTerminal",
      "description": "Тренируйте защиту SSH, прав, файрвола ufw и служб прямо в браузере."
    },
    "/regex": {
      "title": "Regex — регулярные выражения с grep и sed | CyberTerminal",
      "description": "Тренируйте regex в браузере: grep, sed, группы, повторы и замены."
    },
    "/sql": {
      "title": "SQL-запросы — изучаем базы данных | CyberTerminal",
      "description": "Тренируйте SQL в браузере: SELECT, JOIN, GROUP BY и изменение таблиц."
    },
    "/mitm": {
      "title": "MITM-атаки: обнаружение и защита | CyberTerminal",
      "description": "Что такое man-in-the-middle и как заметить ARP spoofing и поддельный сертификат. Безопасная симуляция."
    },
    "/mitre": {
      "title": "Уроки MITRE ATT&CK: тактики и техники | CyberTerminal",
      "description": "Что такое MITRE ATT&CK, чем тактика отличается от техники и как сопоставлять события. Безопасные задания."
    },
    "/ddos": {
      "title": "DDoS-атаки: типы, обнаружение и защита | CyberTerminal",
      "description": "Что такое DDoS, как увидеть его в логах и остановить. Безопасная симуляция в браузере."
    },
    "/feedback": {
      "title": "Отзывы | CyberTerminal",
      "description": "Оставьте отзыв и предложения о CyberTerminal."
    },
    "/wifi": {
      "title": "Безопасность Wi-Fi: WPA2, WPA3 и WPS | CyberTerminal",
      "description": "Как работают WPA2/WPA3 и почему слабый пароль и WPS опасны. Без атак на реальные сети."
    },
    "/arsenal": {
      "title": "Security Arsenal: Hydra, Sherlock и другие | CyberTerminal",
      "description": "Попробуйте популярные инструменты безопасности (Hydra, Sherlock, ipconfig) в терминале."
    },
    "/core": {
      "title": "Cyber Core: 17 разделов кибербезопасности с заданиями | CyberTerminal",
      "description": "Веб, сети, криптография, SOC, облака: сначала теория, затем задание в терминале. Уроки на узбекском."
    },
    "/machine": {
      "title": "Машина Falcon — от разведки до root | CyberTerminal",
      "description": "Исследуйте одну цель через nmap, gobuster и ssh и захватите флаги user и root."
    },
    "/nmap": {
      "title": "Nmap и Wireshark — сканирование сети | CyberTerminal",
      "description": "Тренируйте Nmap и tshark в браузере: сканирование портов и анализ пакетов."
    },
    "/docker": {
      "title": "Контейнеры Docker — образы и compose | CyberTerminal",
      "description": "Тренируйте Docker в браузере: контейнеры, порты, Dockerfile и compose."
    },
    "/bash": {
      "title": "Скрипты Bash — учимся писать скрипты | CyberTerminal",
      "description": "Тренируйте Bash в браузере: скрипты, переменные, if, for и функции."
    },
    "/powershell": {
      "title": "Команды PowerShell — обучение в игре | CyberTerminal",
      "description": "Тренируйте командлеты PowerShell в браузере."
    }
  }
};
