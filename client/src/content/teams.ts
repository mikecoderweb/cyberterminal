// Kiberxavfsizlik jamoalari ("ranglar g'ildiragi"): April Wright, Black Hat 2017; Black/Gray ta'riflari kiberxavfsizlik musobaqalaridan
import type { OS } from '../terminal/core';

type Text = { uz: string; en: string; ru: string };
type List = { uz: string[]; en: string[]; ru: string[] };
const t = (uz: string, en: string, ru: string): Text => ({ uz, en, ru });
const l = (uz: string[], en: string[], ru: string[]): List => ({ uz, en, ru });

export type Team = { id: string; name: string; color: string; role: Text; what: Text; tasks: List; learn: List; jobs: string; tools: string; tracks: OS[] };

export const teams: Team[] = [
  {
    id: 'red', name: 'Red Team', color: '#ef4444',
    role: t('Hujumçilar', 'Attackers', 'Атакующие'),
    what: t('Yozma ruxsat bilan haqiqiy xakerdek hujum qiladi va himoyadagi teşiklarni jinoyatçidan oldin topadi.', 'With written permission, attacks like a real hacker to find the holes before criminals do.', 'С письменного разрешения атакует как настоящий хакер и находит дыры раньше преступников.'),
    tasks: l(
      ['Nişon haqida oçiq malumot yiğiş (razvedka)', 'Port va zaifliklarni skanerlaş', 'Zaiflik orqali kirib, qayergaça kirib boriş mumkinligini isbotlaş', 'Hisobot: nima topildi va qanday tuzatiladi'],
      ['Gather public information about the target', 'Scan ports and vulnerabilities', 'Exploit a weakness to prove how far an attacker could get', 'Report what was found and how to fix it'],
      ['Сбор открытой информации о цели', 'Сканирование портов и уязвимостей', 'Эксплуатация, чтобы показать, как далеко пройдёт злоумышленник', 'Отчёт: что найдено и как исправить']),
    learn: l(
      ['Linux va tarmoq asoslari', 'Web zaifliklar (OWASP Top 10)', 'Python yoki Bash da skript yoziş', 'Parol va kriptografiya', 'Qonun va ruxsat qoidalari'],
      ['Linux and networking basics', 'Web vulnerabilities (OWASP Top 10)', 'Scripting in Python or Bash', 'Passwords and cryptography', 'The law and rules of engagement'],
      ['Linux и основы сетей', 'Веб-уязвимости (OWASP Top 10)', 'Скрипты на Python или Bash', 'Пароли и криптография', 'Закон и правила проведения тестов']),
    jobs: 'Penetration Tester, Red Team Operator, Bug Bounty Hunter', tools: 'Nmap, Burp Suite, Metasploit, Wireshark',
    tracks: ['linux', 'nmap', 'osint', 'webfuzz', 'hydra', 'burp', 'metasploit', 'owasp'],
  },
  {
    id: 'blue', name: 'Blue Team', color: '#3b82f6',
    role: t('Himoyaçilar', 'Defenders', 'Защитники'),
    what: t('Tizimni kunu tun himoya qiladi: hujumni payqaydi, töxtatadi va oqibatini tuzatadi.', 'Protects systems around the clock: spots attacks, stops them and repairs the damage.', 'Круглосуточно защищает системы: замечает атаки, останавливает и устраняет последствия.'),
    tasks: l(
      ['Log va ogohlantirişlarni kuzatiş', 'Hodisani tekşiriş va zararlangan kompyuterni ajratiş', 'Firewall va serverlarni mustahkamlaş', 'Zaxira nusxa va tiklaş rejasi'],
      ['Watch logs and alerts', 'Investigate incidents and isolate infected machines', 'Harden firewalls and servers', 'Backups and recovery plans'],
      ['Следить за логами и алертами', 'Расследовать инциденты и изолировать заражённые машины', 'Укреплять файрволы и серверы', 'Резервные копии и план восстановления']),
    learn: l(
      ['Linux va Windows boşqaruvi', 'Tarmoq va trafik tahlili', 'Log tahlili va SIEM', 'Incident response va forensika'],
      ['Linux and Windows administration', 'Networking and traffic analysis', 'Log analysis and SIEM', 'Incident response and forensics'],
      ['Администрирование Linux и Windows', 'Сети и анализ трафика', 'Анализ логов и SIEM', 'Реагирование на инциденты и форензика']),
    jobs: 'SOC Analyst, Incident Responder, Forensic Analyst, Security Engineer', tools: 'Splunk, Wazuh, Wireshark, Suricata',
    tracks: ['linux', 'netbasics', 'soc', 'wazuh', 'netdef', 'forensics', 'ir', 'hardening'],
  },
  {
    id: 'yellow', name: 'Yellow Team', color: '#eab308',
    role: t('Quruvçilar', 'Builders', 'Создатели'),
    what: t('Dastur va tizimlarni yaratadi. Ular xavfsiz yozsa, hujum uçun teşik kamroq böladi.', 'Builds the software and systems. The safer they build, the fewer holes there are to attack.', 'Создаёт программы и системы. Чем безопаснее код, тем меньше дыр.'),
    tasks: l(
      ['Ilova va API yoziş', 'Arxitekturani rejalaştiriş', 'Foydalanuvçi malumotini tekşiriş va himoyalaş', 'Kutubxonalarni yangilab turiş'],
      ['Write applications and APIs', 'Design the architecture', 'Validate and protect user data', 'Keep dependencies up to date'],
      ['Писать приложения и API', 'Проектировать архитектуру', 'Проверять и защищать данные пользователей', 'Обновлять зависимости']),
    learn: l(
      ['Bitta dasturlaş tili (JavaScript, Python)', 'Git va jamoada işlaş', 'Malumotlar bazasi va SQL', 'Xavfsiz kod yoziş qoidalari'],
      ['One programming language (JavaScript, Python)', 'Git and teamwork', 'Databases and SQL', 'Secure coding practices'],
      ['Один язык программирования (JavaScript, Python)', 'Git и командная работа', 'Базы данных и SQL', 'Безопасное программирование']),
    jobs: 'Software Developer, Software Architect, DevOps Engineer', tools: 'Git, Docker, npm, VS Code',
    tracks: ['git', 'python', 'sql', 'npm', 'docker', 'k8s'],
  },
  {
    id: 'purple', name: 'Purple Team', color: '#a855f7',
    role: t('Red + Blue', 'Red + Blue', 'Red + Blue'),
    what: t('Hujum va himoyani birlaştiradi: Red hujum qiladi, Blue körganmi-yöqmi birga tekşiriladi va himoya kuçaytiriladi.', 'Joins attack and defence: Red attacks, both check whether Blue saw it, and the defences are improved.', 'Объединяет атаку и защиту: Red атакует, вместе проверяют, увидел ли это Blue, и усиливают защиту.'),
    tasks: l(
      ['Hujum ssenariysini birga ötkaziş', 'Qaysi hujum sezilmay qolganini aniqlaş', 'Yangi aniqlaş qoidalarini yoziş', 'Natijani ikkala jamoaga tuşuntiriş'],
      ['Run attack scenarios together', 'Find which attacks went unnoticed', 'Write new detection rules', 'Share the results with both teams'],
      ['Совместно проигрывать сценарии атак', 'Находить незамеченные атаки', 'Писать новые правила обнаружения', 'Делиться результатами с обеими командами']),
    learn: l(
      ['Red va Blue asoslari', 'MITRE ATT&CK jadvali', 'Aniqlaş qoidalari (Sigma)', 'Muloqot va hisobot yoziş'],
      ['The basics of both Red and Blue', 'The MITRE ATT&CK framework', 'Detection rules (Sigma)', 'Communication and reporting'],
      ['Основы Red и Blue', 'Матрица MITRE ATT&CK', 'Правила обнаружения (Sigma)', 'Коммуникация и отчёты']),
    jobs: 'Purple Team Engineer, Detection Engineer, Threat Hunter', tools: 'MITRE ATT&CK, Atomic Red Team, Sigma',
    tracks: ['nmap', 'soc', 'netdef', 'ir'],
  },
  {
    id: 'orange', name: 'Orange Team', color: '#f97316',
    role: t('Red + Yellow', 'Red + Yellow', 'Red + Yellow'),
    what: t('Dasturçilarga xaker qanday fikrlaşini örgatadi, şunda ular zaif kod yozmaydi.', 'Teaches developers to think like an attacker so they stop writing vulnerable code.', 'Учит разработчиков думать как атакующий, чтобы они не писали уязвимый код.'),
    tasks: l(
      ['Dasturçilar uçun amaliy trening', 'Öz kodidagi zaiflikni körsatib beriş', 'Loyiha boşida xavflarni muhokama qiliş', 'Öquv CTF musobaqalari tayyorlaş'],
      ['Hands-on training for developers', 'Show vulnerabilities in their own code', 'Discuss threats at the design stage', 'Prepare training CTFs'],
      ['Практические тренинги для разработчиков', 'Показывать уязвимости в их коде', 'Обсуждать угрозы на этапе проектирования', 'Готовить учебные CTF']),
    learn: l(
      ['Web zaifliklar', 'Dasturlaş asoslari', 'Threat modeling (xavfni modellaştiriş)', 'Örgata oliş mahorati'],
      ['Web vulnerabilities', 'Programming basics', 'Threat modeling', 'Teaching skills'],
      ['Веб-уязвимости', 'Основы программирования', 'Моделирование угроз', 'Умение обучать']),
    jobs: 'Security Champion, Security Trainer, Application Security Engineer', tools: 'OWASP Juice Shop, Burp Suite, Threat Dragon',
    tracks: ['owasp', 'web', 'sql', 'python', 'git'],
  },
  {
    id: 'green', name: 'Green Team', color: '#22c55e',
    role: t('Blue + Yellow', 'Blue + Yellow', 'Blue + Yellow'),
    what: t('Himoyaçi va dasturçini boğlaydi: tizimni boşidanoq kuzatiladigan va himoyalanadigan qilib quradi.', 'Links defenders and builders so systems are easy to monitor and protect from day one.', 'Связывает защитников и разработчиков, чтобы системы с самого начала было легко контролировать и защищать.'),
    tasks: l(
      ['Dasturga töğri loglar qöşiş', 'Avtomatik xavfsizlik tekşiruvlari (CI/CD)', 'Server va konteynerlarni xavfsiz sozlaş', 'Hodisadan keyin koddagi sababni tuzatiş'],
      ['Add useful logging to the software', 'Automated security checks in CI/CD', 'Configure servers and containers safely', 'Fix the root cause in code after an incident'],
      ['Добавлять в программу полезные логи', 'Автоматические проверки в CI/CD', 'Безопасно настраивать серверы и контейнеры', 'Исправлять причину в коде после инцидента']),
    learn: l(
      ['DevOps: Git, Docker, Kubernetes', 'Log va monitoring', 'Bulut xavfsizligi', 'Serverni mustahkamlaş'],
      ['DevOps: Git, Docker, Kubernetes', 'Logging and monitoring', 'Cloud security', 'Server hardening'],
      ['DevOps: Git, Docker, Kubernetes', 'Логи и мониторинг', 'Безопасность облаков', 'Харденинг серверов']),
    jobs: 'DevSecOps Engineer, Cloud Security Engineer', tools: 'GitHub Actions, Docker, Grafana, Trivy',
    tracks: ['git', 'docker', 'k8s', 'cloud', 'hardening', 'soc'],
  },
  {
    id: 'white', name: 'White Team', color: '#e2e8f0',
    role: t('Hakamlar va rahbarlar', 'Referees and managers', 'Судьи и руководители'),
    what: t('Qoidalarni belgilaydi: nimaga hujum qiliş mumkin, qaçon töxtaş kerak, natija qanday baholanadi.', 'Sets the rules: what may be attacked, when to stop and how results are judged.', 'Устанавливает правила: что можно атаковать, когда остановиться и как оценивать результат.'),
    tasks: l(
      ['Test uçun yozma ruxsat va çegaralar', 'Maşqni boşqariş va hakamlik', 'Siyosat va standartlarga moslikni tekşiriş', 'Rahbariyatga xavflarni tuşuntiriş'],
      ['Written permission and scope for tests', 'Run and referee exercises', 'Check compliance with policies and standards', 'Explain risks to management'],
      ['Письменное разрешение и границы тестов', 'Проводить и судить учения', 'Проверять соответствие стандартам', 'Объяснять риски руководству']),
    learn: l(
      ['Risk boşqaruvi', 'ISO 27001, NIST standartlari', 'Şaxsiy malumot haqidagi qonunlar', 'Loyiha boşqaruvi'],
      ['Risk management', 'ISO 27001 and NIST standards', 'Data protection law', 'Project management'],
      ['Управление рисками', 'Стандарты ISO 27001 и NIST', 'Законы о защите данных', 'Управление проектами']),
    jobs: 'CISO, GRC Specialist, Security Auditor, Security Manager', tools: 'ISO 27001, NIST CSF, risk register',
    tracks: ['netbasics', 'cloud', 'hardening'],
  },
  {
    id: 'black', name: 'Black Team', color: '#0f172a',
    role: t('Infratuzilma yoki jismoniy hujum', 'Infrastructure or physical testing', 'Инфраструктура или физические тесты'),
    what: t('Bu nom ikki xil işlatiladi. Musobaqalarda — maydonni (serverlar, tarmoq) qurib işlatadigan jamoa. Bazi kompaniyalarda — binoga jismonan kirişni sinaydigan mutaxassislar.', 'The name has two uses. In competitions it is the team that builds and runs the arena. In some companies it means people who test physical break-ins.', 'Название используют двояко. На соревнованиях — команда, которая строит и поддерживает инфраструктуру. В некоторых компаниях — те, кто проверяет физическое проникновение.'),
    tasks: l(
      ['Maşq serverlari va tarmoğini qurib beriş', 'Musobaqa davomida hammasi işlaşini taminlaş', 'Ruxsat bilan eşik, karta va kameralarni sinaş', 'Xodimlar begonani içkari kiritadimi, tekşiriş'],
      ['Build the exercise servers and network', 'Keep everything running during the event', 'With permission, test doors, badges and cameras', 'Check whether staff let strangers in'],
      ['Строить серверы и сеть для учений', 'Поддерживать их работу во время соревнований', 'С разрешения проверять двери, пропуска и камеры', 'Проверять, впускают ли сотрудники посторонних']),
    learn: l(
      ['Server va tarmoq boşqaruvi', 'Virtualizatsiya va konteynerlar', 'Jismoniy xavfsizlik tizimlari', 'Ijtimoiy injeneriya va uning qonuniy çegarasi'],
      ['Server and network administration', 'Virtualisation and containers', 'Physical security systems', 'Social engineering and its legal limits'],
      ['Администрирование серверов и сетей', 'Виртуализация и контейнеры', 'Системы физической безопасности', 'Социальная инженерия и её законные границы']),
    jobs: 'Infrastructure Engineer, Physical Penetration Tester', tools: 'Proxmox, Docker, Ansible',
    tracks: ['linux', 'netbasics', 'ssh', 'docker'],
  },
  {
    id: 'gray', name: 'Gray Team', color: '#94a3b8',
    role: t('Oddiy foydalanuvçilar rolida', 'Playing ordinary users', 'В роли обычных пользователей'),
    what: t('Maşqlarda oddiy xodimlar rolini öynaydi: xat yuboradi, saytga kiradi. Şunda himoyaçilar hujumni oddiy harakatdan ajratişni örganadi. Bu nom kam uçraydi.', 'In exercises, plays normal staff who send email and browse, so defenders learn to tell attacks from everyday activity. The name is not common.', 'На учениях изображает обычных сотрудников: шлёт письма, ходит по сайтам, чтобы защитники учились отличать атаку от обычной активности. Название встречается редко.'),
    tasks: l(
      ['Oddiy trafik va xatlar yaratiş', 'Yordam sörab murojaat qiliş', 'Xizmatlar foydalanuvçi uçun işlayotganini tekşiriş'],
      ['Generate normal traffic and email', 'Send support requests', 'Check that services still work for users'],
      ['Создавать обычный трафик и письма', 'Обращаться в поддержку', 'Проверять, что сервисы работают для пользователей']),
    learn: l(
      ['Kompyuter va tarmoq asoslari', 'Oddiy skriptlar bilan avtomatlaştiriş', 'Foydalanuvçilar qanday xato qilişi'],
      ['Computer and network basics', 'Simple automation scripts', 'The mistakes users typically make'],
      ['Основы компьютеров и сетей', 'Простая автоматизация скриптами', 'Типичные ошибки пользователей']),
    jobs: 'Exercise Support, IT Support', tools: 'Python, email, browser',
    tracks: ['windows', 'netbasics', 'python'],
  },
];

/** "Qalpoqlar" — jamoa emas, odamning niyati va ruxsati */
export const hats: { name: string; color: string; what: Text }[] = [
  { name: 'White Hat', color: '#e2e8f0', what: t('Ruxsat bilan işlaydigan halol mutaxassis.', 'An ethical professional who works with permission.', 'Этичный специалист, работающий с разрешения.') },
  { name: 'Black Hat', color: '#0f172a', what: t('Zarar yoki pul uçun ruxsatsiz buzadigan jinoyatçi.', 'A criminal who breaks in for money or to cause harm.', 'Преступник, взламывающий ради денег или вреда.') },
  { name: 'Gray Hat', color: '#94a3b8', what: t('Yomon niyati yöq, lekin ruxsatsiz buzadi. Bu ham qonunga zid.', 'Means no harm but breaks in without permission. This is still illegal.', 'Без злого умысла, но без разрешения. Это всё равно незаконно.') },
];

export const sources = [
  { name: 'April C. Wright — Orange Is the New Purple (Black Hat 2017)', url: 'https://www.blackhat.com/docs/us-17/wednesday/us-17-Wright-Orange-Is-The-New-Purple.pdf' },
  { name: 'Daniel Miessler — Red, Blue and Purple Teams', url: 'https://danielmiessler.com/study/red-blue-purple-teams/' },
  { name: 'Southwest CCDC — White, Black, Orange teams', url: 'https://southwestccdc.com/compete/' },
  { name: 'TechTarget — Types of hackers', url: 'https://www.techtarget.com/cybersecurity/answer/Types-of-hackers-Black-hat-white-hat-red-hat-and-more' },
];
