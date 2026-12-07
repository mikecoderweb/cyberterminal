import { useEffect } from 'react';

export const SITE = 'https://cyberterminal.onrender.com';

type Meta = { title: string; description: string };

/** Qidiruvda chiqadigan sahifalar. Qolganlari (akkaunt, admin, profil, o'yin xonasi) indekslanmaydi */
export const pages: Record<'uz' | 'en' | 'ru', Record<string, Meta>> = {
  "uz": {
    "/": {
      "title": "CyberTerminal — Linux, macOS, CMD va PowerShell buyruqlarini öyin orqali örganing",
      "description": "CyberTerminal (Cyber Terminal): terminal buyruqlari va kiberxavfsizlikni brauzerda öynab örganing. Linux, macOS, Windows CMD, PowerShell darslari, CTF challenge'lar va jonli öyin. Bepul, örnatiş şart emas."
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
    },
    "/live": {
      "title": "Jonli terminal öyini — kod bilan qöşiling | CyberTerminal",
      "description": "Kod yozib qöşiling va terminal vazifalarini boşqalar bilan tezlikda bajaring."
    }
  },
  "en": {
    "/": {
      "title": "CyberTerminal — learn Linux, macOS, CMD and PowerShell by playing",
      "description": "Learn terminal commands and cybersecurity in your browser: lessons, CTF challenges and live games for Linux, macOS, CMD and PowerShell."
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
    },
    "/live": {
      "title": "Live terminal game — join with a code | CyberTerminal",
      "description": "Enter a code and race others through terminal tasks."
    }
  },
  "ru": {
    "/": {
      "title": "CyberTerminal — изучайте Linux, macOS, CMD и PowerShell в игре",
      "description": "Команды терминала и кибербезопасность прямо в браузере: уроки, CTF-задания и живые игры."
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
    },
    "/live": {
      "title": "Живая игра в терминале — вход по коду | CyberTerminal",
      "description": "Введите код и решайте задания в терминале наперегонки."
    }
  }
};

function set(selector: string, create: () => HTMLElement, attribute: string, value: string) {
  let element = document.head.querySelector(selector);
  if (!element) element = document.head.appendChild(create());
  element.setAttribute(attribute, value);
}

const meta = (name: string) => () => Object.assign(document.createElement('meta'), { name });

export function useSeo(pathname: string, language: string) {
  useEffect(() => {
    const path = pathname.replace(/(.)\/+$/, '$1');
    const known = pages[language as keyof typeof pages] ?? pages.uz;
    const page = known[path];
    document.title = page?.title ?? 'CyberTerminal';
    set('meta[name="description"]', meta('description'), 'content', page?.description ?? known['/'].description);
    set('meta[name="robots"]', meta('robots'), 'content', page ? 'index, follow' : 'noindex, follow');
    set('link[rel="canonical"]', () => Object.assign(document.createElement('link'), { rel: 'canonical' }), 'href', SITE + path);
  }, [pathname, language]);
}
