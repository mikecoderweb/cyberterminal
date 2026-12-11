// Kiberxavfsizlik sohalari böyiça roadmap: har sohada bosqiçlar tartib bilan öqiladi
import type { IconName } from '../components/Icon';
import type { OS } from '../terminal/core';

export type Text = { uz: string; en: string; ru: string };
const t = (uz: string, en: string, ru: string): Text => ({ uz, en, ru });
/** Uç tilda bir xil yoziladigan nom va atamalar */
const same = (value: string): Text => t(value, value, value);

/** Bosqiç: nomi, örganiladigan mavzular va saytdagi maşq yönalişlari */
export type Step = { title: Text; topics: Text[]; tracks: OS[] };
const step = (title: Text, topics: Text[], tracks: OS[] = []): Step => ({ title, topics, tracks });

export type Roadmap = { id: string; name: Text; icon: IconName; about: Text; steps: Step[]; certs: string[]; jobs: string };

export const roadmaps: Roadmap[] = [
  {
    id: 'basics', name: t('Umumiy asos', 'Foundations', 'Основы'), icon: 'book',
    about: t('Hamma soha uçun poydevor. Qaysi yönalişni tanlasangiz ham, şundan boşlang.', 'The foundation for every field. Start here whichever one you choose.', 'Фундамент для любого направления. Начните отсюда, что бы вы ни выбрали.'),
    steps: [
      step(t('Operatsion tizimlar', 'Operating systems', 'Операционные системы'), [
        t('Fayl tizimi, jarayonlar, foydalanuvçilar va huquqlar', 'File system, processes, users and permissions', 'Файловая система, процессы, пользователи и права'),
        t('Linux terminali', 'The Linux terminal', 'Терминал Linux'),
        t('Windows CMD va PowerShell', 'Windows CMD and PowerShell', 'Windows CMD и PowerShell'),
      ], ['linux', 'windows', 'powershell']),
      step(t('Tarmoq asoslari', 'Networking basics', 'Основы сетей'), [
        t('OSI va TCP/IP modellari', 'The OSI and TCP/IP models', 'Модели OSI и TCP/IP'),
        t('IP manzil, subnet, port', 'IP addresses, subnets, ports', 'IP-адреса, подсети, порты'),
        t('DNS, DHCP, HTTP va HTTPS', 'DNS, DHCP, HTTP and HTTPS', 'DNS, DHCP, HTTP и HTTPS'),
      ], ['netbasics']),
      step(t('Skript va vositalar', 'Scripting and tools', 'Скрипты и инструменты'), [
        t('Bash bilan avtomatlaştiriş', 'Automation with Bash', 'Автоматизация на Bash'),
        t('Python asoslari', 'Python basics', 'Основы Python'),
        t('Git va muntazam ifodalar (regex)', 'Git and regular expressions', 'Git и регулярные выражения'),
      ], ['bash', 'python', 'git', 'regex']),
      step(t('Xavfsizlik tuşunçalari', 'Security concepts', 'Понятия безопасности'), [
        t('Maxfiylik, butunlik, mavjudlik (CIA)', 'Confidentiality, integrity, availability (CIA)', 'Конфиденциальность, целостность, доступность (CIA)'),
        t('Keng tarqalgan hujumlar: fişing, zararli dastur, parol buziş', 'Common attacks: phishing, malware, password cracking', 'Частые атаки: фишинг, вредоносы, подбор паролей'),
        t('Şifrlaş, xeş va ikki bosqiçli kiriş', 'Encryption, hashing and two-factor login', 'Шифрование, хеши и двухфакторный вход'),
      ], ['crypto']),
    ],
    certs: ['CompTIA A+', 'CompTIA Network+', 'CompTIA Security+', 'ISC2 CC'],
    jobs: 'IT Support, Junior System Administrator',
  },
  {
    id: 'pentest', name: same('Penetration Testing'), icon: 'bug',
    about: t('Yozma ruxsat bilan tizimga hujum qilib, zaif joylarni jinoyatçidan oldin topiş.', 'Attacking systems with written permission to find weaknesses before criminals do.', 'Атака систем с письменного разрешения, чтобы найти уязвимости раньше преступников.'),
    steps: [
      step(t('Asos va qonun', 'Basics and the law', 'База и закон'), [
        t('Linux, tarmoq va bitta skript tili', 'Linux, networking and one scripting language', 'Linux, сети и один скриптовый язык'),
        t('Ruxsat, qamrov (scope) va etika qoidalari', 'Authorisation, scope and ethics', 'Разрешение, рамки теста и этика'),
      ], ['linux', 'netbasics', 'bash']),
      step(t('Razvedka va skanerlaş', 'Recon and scanning', 'Разведка и сканирование'), [
        t('Oçiq manbalardan malumot yiğiş', 'Gathering public information', 'Сбор открытой информации'),
        t('Nmap bilan port va xizmatlarni aniqlaş', 'Finding ports and services with Nmap', 'Поиск портов и сервисов с Nmap'),
        t('Saytdagi yaşirin papka va fayllarni topiş', 'Finding hidden directories and files', 'Поиск скрытых каталогов и файлов'),
      ], ['osint', 'nmap', 'webfuzz']),
      step(t('Ekspluatatsiya', 'Exploitation', 'Эксплуатация'), [
        t('Veb zaifliklar', 'Web vulnerabilities', 'Веб-уязвимости'),
        t('Parollarni sinaş va xeşlarni oçiş', 'Password testing and hash cracking', 'Проверка паролей и взлом хешей'),
        t('Metasploit bilan işlaş', 'Working with Metasploit', 'Работа с Metasploit'),
      ], ['web', 'hydra', 'metasploit']),
      step(t('Kirgandan keyin va hisobot', 'Post-exploitation and reporting', 'Постэксплуатация и отчёт'), [
        t('Huquqni oşiriş (Linux va Windows)', 'Privilege escalation (Linux and Windows)', 'Повышение привилегий (Linux и Windows)'),
        t('Tarmoq ichida harakatlaniş', 'Lateral movement', 'Перемещение по сети'),
        t('Hisobot: topilma, xavf darajasi va tuzatiş yöli', 'Report: finding, severity and fix', 'Отчёт: находка, критичность и исправление'),
      ]),
    ],
    certs: ['eJPT', 'CEH', 'CompTIA PenTest+', 'PNPT', 'HTB CPTS', 'OSCP'],
    jobs: 'Junior Pentester, Penetration Tester, Security Consultant',
  },
  {
    id: 'web', name: t('Veb xavfsizlik', 'Web security', 'Веб-безопасность'), icon: 'search',
    about: t('Sayt va API larni tekşirib, zaifliklarini topiş va yopiş.', 'Testing websites and APIs, finding their flaws and fixing them.', 'Проверка сайтов и API, поиск и устранение уязвимостей.'),
    steps: [
      step(t('Veb qanday işlaydi', 'How the web works', 'Как работает веб'), [
        t('HTTP sörov va javob, cookie, sessiya', 'HTTP requests and responses, cookies, sessions', 'HTTP-запросы и ответы, cookie, сессии'),
        t('HTML, JavaScript va SQL asoslari', 'HTML, JavaScript and SQL basics', 'Основы HTML, JavaScript и SQL'),
      ], ['netbasics', 'sql', 'npm']),
      step(same('OWASP Top 10'), [
        t('SQL injection va XSS', 'SQL injection and XSS', 'SQL-инъекции и XSS'),
        t('Ruxsat nazoratidagi xatolar (IDOR)', 'Broken access control (IDOR)', 'Нарушение контроля доступа (IDOR)'),
        t('CSRF, SSRF, notöğri sozlamalar', 'CSRF, SSRF, misconfiguration', 'CSRF, SSRF, ошибки настройки'),
      ], ['web', 'owasp']),
      step(t('Vositalar', 'Tools', 'Инструменты'), [
        t('Burp Suite: proxy, repeater, intruder', 'Burp Suite: proxy, repeater, intruder', 'Burp Suite: proxy, repeater, intruder'),
        t('Yaşirin yöllarni qidiriş (ffuf, gobuster)', 'Content discovery (ffuf, gobuster)', 'Поиск скрытых путей (ffuf, gobuster)'),
      ], ['burp', 'webfuzz']),
      step(t('Çuqurlaşiş', 'Advanced', 'Углубление'), [
        t('API xavfsizligi, JWT va OAuth', 'API security, JWT and OAuth', 'Безопасность API, JWT и OAuth'),
        t('Biznes mantiqdagi xatolar', 'Business logic flaws', 'Ошибки бизнес-логики'),
        t('PortSwigger Web Security Academy laboratoriyalari', 'PortSwigger Web Security Academy labs', 'Лаборатории PortSwigger Web Security Academy'),
      ]),
    ],
    certs: ['eWPT', 'HTB CWES', 'Burp Suite Certified Practitioner', 'OSWA', 'OSWE'],
    jobs: 'Web Pentester, Application Security Engineer',
  },
  {
    id: 'bugbounty', name: same('Bug Bounty'), icon: 'target',
    about: t('Kompaniyalarning ruxsat berilgan dasturlarida zaiflik topib, mukofot oliş.', 'Finding bugs in programmes that companies open to you, and getting paid.', 'Поиск уязвимостей в официальных программах компаний за вознаграждение.'),
    steps: [
      step(t('Veb asoslari', 'Web basics', 'Основы веба'), [
        t('HTTP, brauzer DevTools, JavaScript', 'HTTP, browser DevTools, JavaScript', 'HTTP, DevTools браузера, JavaScript'),
        t('OWASP Top 10', 'OWASP Top 10', 'OWASP Top 10'),
      ], ['web', 'owasp']),
      step(t('Razvedka', 'Recon', 'Разведка'), [
        t('Subdomenlarni topiş', 'Finding subdomains', 'Поиск поддоменов'),
        t('Papka va parametrlarni qidiriş', 'Discovering paths and parameters', 'Поиск путей и параметров'),
      ], ['osint', 'webfuzz']),
      step(t('Zaiflik oviga çiqiş', 'Hunting', 'Охота за багами'), [
        t('Burp Suite bilan qölda tekşiriş', 'Manual testing with Burp Suite', 'Ручное тестирование в Burp Suite'),
        t('Bitta zaiflik turini çuqur örganiş (masalan IDOR)', 'Mastering one bug class (for example IDOR)', 'Глубокое изучение одного класса багов (например, IDOR)'),
      ], ['burp']),
      step(t('Platformalar va hisobot', 'Platforms and reports', 'Платформы и отчёты'), [
        t('HackerOne, Bugcrowd, Intigriti', 'HackerOne, Bugcrowd, Intigriti', 'HackerOne, Bugcrowd, Intigriti'),
        t('Dastur qoidalari va qamrovidan çiqmaslik', 'Staying within programme rules and scope', 'Соблюдение правил и рамок программы'),
        t('Takrorlab böladigan aniq hisobot yoziş', 'Writing clear, reproducible reports', 'Понятные, воспроизводимые отчёты'),
      ]),
    ],
    certs: ['eWPT', 'HTB CWES', 'Burp Suite Certified Practitioner'],
    jobs: 'Bug Bounty Hunter, Security Researcher',
  },
  {
    id: 'redteam', name: same('Red Team'), icon: 'flame',
    about: t('Haqiqiy hujumçi kabi uzoq va yaşirin amaliyot ötkazib, himoyani sinaş. Pentestdan keyingi bosqiç.', 'Long, stealthy exercises that imitate a real adversary. The step after pentesting.', 'Долгие скрытные операции, имитирующие реального противника. Следующий шаг после пентеста.'),
    steps: [
      step(t('Pentest tajribasi', 'Pentest experience', 'Опыт пентеста'), [
        t('Razvedka, ekspluatatsiya, hisobot', 'Recon, exploitation, reporting', 'Разведка, эксплуатация, отчёт'),
      ], ['linux', 'nmap', 'metasploit']),
      step(same('Active Directory'), [
        t('Domen, Kerberos, guruh siyosatlari', 'Domains, Kerberos, group policy', 'Домены, Kerberos, групповые политики'),
        t('AD ga qarşi hujumlar va ulardan himoya', 'Attacks on AD and how to defend against them', 'Атаки на AD и защита от них'),
      ], ['windows', 'powershell']),
      step(t('Düşmanni taqlid qiliş', 'Adversary emulation', 'Эмуляция противника'), [
        t('MITRE ATT&CK böyiça reja', 'Planning with MITRE ATT&CK', 'Планирование по MITRE ATT&CK'),
        t('Ijtimoiy muhandislik (faqat ruxsat bilan)', 'Social engineering (only when authorised)', 'Социальная инженерия (только с разрешения)'),
        t('C2 vositalari qanday işlaşini laboratoriyada örganiş', 'Learning how C2 frameworks work in a lab', 'Изучение работы C2 в лаборатории'),
      ], ['osint']),
      step(t('Blue Team bilan işlaş', 'Working with the Blue Team', 'Работа с Blue Team'), [
        t('Nima payqaldi, nima ötib ketdi: birga tahlil', 'What was detected and what slipped through', 'Что обнаружили, а что пропустили'),
        t('Rahbariyatga hisobot', 'Reporting to leadership', 'Отчёт для руководства'),
      ]),
    ],
    certs: ['CRTP', 'CRTO', 'OSCP', 'OSEP'],
    jobs: 'Red Team Operator, Adversary Emulation Specialist',
  },
  {
    id: 'soc', name: same('SOC / Blue Team'), icon: 'shield',
    about: t('Tizimni kuzatib, hujumni payqaş va töxtatiş. Soha uçun eng köp boşlanadigan iş.', 'Monitoring systems, spotting attacks and stopping them. The most common first job in the field.', 'Мониторинг систем, обнаружение и остановка атак. Самый частый старт в профессии.'),
    steps: [
      step(t('Asos', 'Basics', 'База'), [
        t('Linux, Windows va tarmoq', 'Linux, Windows and networking', 'Linux, Windows и сети'),
      ], ['linux', 'windows', 'netbasics']),
      step(t('Log tahlili', 'Log analysis', 'Анализ логов'), [
        t('Linux loglari va Windows Event Log', 'Linux logs and the Windows Event Log', 'Логи Linux и журнал событий Windows'),
        t('grep, awk va regex bilan qidiriş', 'Searching with grep, awk and regex', 'Поиск с grep, awk и регулярками'),
      ], ['soc', 'regex']),
      step(t('SIEM va trafik', 'SIEM and traffic', 'SIEM и трафик'), [
        t('Wazuh yoki Splunk da qoida va ogohlantiriş', 'Rules and alerts in Wazuh or Splunk', 'Правила и алерты в Wazuh или Splunk'),
        t('IDS/IPS: Suricata, Snort', 'IDS/IPS: Suricata, Snort', 'IDS/IPS: Suricata, Snort'),
        t('Paketlarni tahlil qiliş', 'Packet analysis', 'Анализ пакетов'),
      ], ['wazuh', 'netdef', 'nmap']),
      step(t('Hodisa bilan işlaş', 'Handling incidents', 'Работа с инцидентами'), [
        t('Triaj: haqiqiy hujummi yoki yolğon signal', 'Triage: real attack or false positive', 'Триаж: атака или ложное срабатывание'),
        t('MITRE ATT&CK bilan hujumni tasniflaş', 'Classifying attacks with MITRE ATT&CK', 'Классификация атак по MITRE ATT&CK'),
        t('Threat hunting: signal kutmasdan qidiriş', 'Threat hunting: searching without waiting for alerts', 'Threat hunting: поиск без ожидания алертов'),
      ], ['ir']),
    ],
    certs: ['CompTIA Security+', 'Blue Team Level 1', 'Splunk Core Certified User', 'HTB CDSA', 'CompTIA CySA+', 'Microsoft SC-200'],
    jobs: 'SOC Analyst (L1–L3), Detection Engineer, Threat Hunter',
  },
  {
    id: 'ir', name: same('Incident Response'), icon: 'live',
    about: t('Buzilgan tizimni qutqariş: zararni töxtatiş, sababini topiş va tiklaş.', 'Rescuing a breached system: contain the damage, find the cause, recover.', 'Спасение взломанной системы: локализовать, найти причину, восстановить.'),
    steps: [
      step(t('Asos', 'Basics', 'База'), [
        t('Linux, Windows, tarmoq va loglar', 'Linux, Windows, networking and logs', 'Linux, Windows, сети и логи'),
      ], ['linux', 'powershell', 'soc']),
      step(t('Javob jarayoni', 'The response process', 'Процесс реагирования'), [
        t('Tayyorgarlik, aniqlaş, cheklaş, tozalaş, tiklaş, xulosa', 'Preparation, detection, containment, eradication, recovery, lessons', 'Подготовка, обнаружение, локализация, устранение, восстановление, выводы'),
        t('Şubhali jarayon va ulanişlarni topiş', 'Finding suspicious processes and connections', 'Поиск подозрительных процессов и соединений'),
      ], ['ir', 'netdef']),
      step(t('Dalil yiğiş', 'Collecting evidence', 'Сбор доказательств'), [
        t('Xotira va disk nusxasi', 'Memory and disk images', 'Образы памяти и дисков'),
        t('Voqealar vaqt çizigi', 'Building a timeline', 'Построение таймлайна'),
      ], ['forensics']),
      step(t('Reja va maşqlar', 'Plans and exercises', 'Планы и учения'), [
        t('Playbook yoziş', 'Writing playbooks', 'Написание плейбуков'),
        t('Stol atrofida maşq (tabletop)', 'Tabletop exercises', 'Штабные учения (tabletop)'),
      ]),
    ],
    certs: ['Blue Team Level 1', 'GCIH', 'ECIH'],
    jobs: 'Incident Responder, CSIRT Analyst',
  },
  {
    id: 'forensics', name: t('Raqamli kriminalistika', 'Digital forensics', 'Компьютерная криминалистика'), icon: 'search',
    about: t('Disk, xotira va fayllardan nima bölganini isbotlaydigan izlarni topiş.', 'Finding traces on disks, in memory and in files that prove what happened.', 'Поиск следов на дисках, в памяти и файлах, доказывающих, что произошло.'),
    steps: [
      step(t('Asos', 'Basics', 'База'), [
        t('Fayl tizimlari: NTFS, ext4', 'File systems: NTFS, ext4', 'Файловые системы: NTFS, ext4'),
        t('Linux va Windows ichki tuzilişi', 'Linux and Windows internals', 'Устройство Linux и Windows'),
      ], ['linux', 'windows']),
      step(t('Fayl tahlili', 'File analysis', 'Анализ файлов'), [
        t('Metamalumot, fayl imzosi, yaşirilgan malumot', 'Metadata, file signatures, hidden data', 'Метаданные, сигнатуры, скрытые данные'),
        t('Xeş bilan dalil butunligini saqlaş', 'Preserving evidence integrity with hashes', 'Сохранение целостности улик хешами'),
      ], ['forensics', 'crypto']),
      step(t('Disk va xotira', 'Disk and memory', 'Диск и память'), [
        t('Autopsy va FTK Imager', 'Autopsy and FTK Imager', 'Autopsy и FTK Imager'),
        t('Volatility bilan xotira tahlili', 'Memory analysis with Volatility', 'Анализ памяти с Volatility'),
        t('Windows artefaktlari: registry, event log, prefetch', 'Windows artefacts: registry, event logs, prefetch', 'Артефакты Windows: реестр, журналы, prefetch'),
      ], ['python', 'regex']),
      step(t('Xulosa va huquq', 'Reporting and law', 'Отчёт и право'), [
        t('Dalillar zanjiri (chain of custody)', 'Chain of custody', 'Цепочка хранения доказательств'),
        t('Sudga yaroqli hisobot', 'Court-ready reports', 'Отчёты, пригодные для суда'),
      ]),
    ],
    certs: ['CHFI', 'GCFE', 'GCFA'],
    jobs: 'Digital Forensics Analyst, DFIR Specialist',
  },
  {
    id: 'malware', name: t('Zararli dastur tahlili', 'Malware analysis', 'Анализ вредоносов'), icon: 'bug',
    about: t('Virus va troyanlarni xavfsiz muhitda qismlarga ajratib, nima qilişini aniqlaş.', 'Taking viruses and trojans apart in a safe environment to learn what they do.', 'Разбор вирусов и троянов в безопасной среде, чтобы понять, что они делают.'),
    steps: [
      step(t('Asos', 'Basics', 'База'), [
        t('Windows ichki tuzilişi va jarayonlar', 'Windows internals and processes', 'Устройство Windows и процессы'),
        t('Python, C asoslari', 'Python and basic C', 'Python и основы C'),
      ], ['windows', 'python']),
      step(t('Statik tahlil', 'Static analysis', 'Статический анализ'), [
        t('Dasturni işga tuşirmasdan tekşiriş: xeş, satrlar, importlar', 'Without running it: hashes, strings, imports', 'Без запуска: хеши, строки, импорты'),
        t('YARA qoidalari', 'YARA rules', 'Правила YARA'),
      ], ['forensics', 'regex']),
      step(t('Dinamik tahlil', 'Dynamic analysis', 'Динамический анализ'), [
        t('Ajratilgan virtual maşina va sandbox', 'Isolated virtual machines and sandboxes', 'Изолированные виртуалки и песочницы'),
        t('Fayl, registry va tarmoqdagi harakatni kuzatiş', 'Watching file, registry and network activity', 'Наблюдение за файлами, реестром и сетью'),
      ], ['nmap']),
      step(t('Teskari muhandislik', 'Reverse engineering', 'Реверс-инжиниринг'), [
        t('x86/x64 assembler', 'x86/x64 assembly', 'Ассемблер x86/x64'),
        t('Ghidra, IDA, x64dbg', 'Ghidra, IDA, x64dbg', 'Ghidra, IDA, x64dbg'),
      ]),
    ],
    certs: ['PMRP', 'GREM'],
    jobs: 'Malware Analyst, Reverse Engineer',
  },
  {
    id: 'exploit', name: t('Zaiflik tadqiqoti va exploit', 'Exploit development', 'Разработка эксплойтов'), icon: 'live',
    about: t('Dasturlardan yangi zaiflik topiş va uni laboratoriyada isbotlaş. Eng murakkab yönalişlardan biri.', 'Finding new vulnerabilities in software and proving them in a lab. One of the hardest fields.', 'Поиск новых уязвимостей в программах и их проверка в лаборатории. Одно из самых сложных направлений.'),
    steps: [
      step(t('Dasturlaş', 'Programming', 'Программирование'), [
        t('C va C++, xotira bilan işlaş', 'C and C++, memory management', 'C и C++, работа с памятью'),
        t('Python', 'Python', 'Python'),
      ], ['python', 'linux']),
      step(t('Past daraja', 'Low level', 'Низкий уровень'), [
        t('Assembler, stack va heap', 'Assembly, stack and heap', 'Ассемблер, стек и куча'),
        t('Debugger: GDB, x64dbg', 'Debuggers: GDB, x64dbg', 'Отладчики: GDB, x64dbg'),
      ]),
      step(t('Zaiflik turlari', 'Vulnerability classes', 'Классы уязвимостей'), [
        t('Buffer overflow, use-after-free', 'Buffer overflow, use-after-free', 'Переполнение буфера, use-after-free'),
        t('Himoya mexanizmlari: ASLR, DEP', 'Protections: ASLR, DEP', 'Защиты: ASLR, DEP'),
        t('CTF dagi pwn vazifalari', 'Pwn challenges in CTFs', 'Задачи pwn в CTF'),
      ]),
      step(t('Tadqiqot', 'Research', 'Исследование'), [
        t('Fuzzing', 'Fuzzing', 'Фаззинг'),
        t('CVE larni örganiş va mas’uliyatli xabar beriş', 'Studying CVEs and responsible disclosure', 'Изучение CVE и ответственное раскрытие'),
      ]),
    ],
    certs: ['OSED', 'OSEE', 'GXPN'],
    jobs: 'Vulnerability Researcher, Exploit Developer',
  },
  {
    id: 'network', name: t('Tarmoq xavfsizligi', 'Network security', 'Сетевая безопасность'), icon: 'users',
    about: t('Tarmoqni qurib, uni firewall, VPN va monitoring bilan himoyalaş.', 'Building networks and protecting them with firewalls, VPNs and monitoring.', 'Построение сетей и их защита файрволами, VPN и мониторингом.'),
    steps: [
      step(t('Tarmoq asoslari', 'Networking', 'Сети'), [
        t('Subnetting, routing, switching, VLAN', 'Subnetting, routing, switching, VLANs', 'Подсети, маршрутизация, коммутация, VLAN'),
      ], ['netbasics', 'linux']),
      step(t('Trafik tahlili', 'Traffic analysis', 'Анализ трафика'), [
        t('Wireshark, tshark, tcpdump', 'Wireshark, tshark, tcpdump', 'Wireshark, tshark, tcpdump'),
        t('Nmap bilan öz tarmoğingizni tekşiriş', 'Auditing your own network with Nmap', 'Аудит своей сети с Nmap'),
      ], ['nmap']),
      step(t('Himoya', 'Defence', 'Защита'), [
        t('Firewall: ufw, iptables, pfSense', 'Firewalls: ufw, iptables, pfSense', 'Файрволы: ufw, iptables, pfSense'),
        t('VPN va SSH', 'VPN and SSH', 'VPN и SSH'),
        t('IDS/IPS va tarmoqni bölaklaş', 'IDS/IPS and segmentation', 'IDS/IPS и сегментация'),
      ], ['netdef', 'ssh']),
      step(t('Arxitektura', 'Architecture', 'Архитектура'), [
        t('Zero Trust', 'Zero Trust', 'Zero Trust'),
        t('Wi-Fi xavfsizligi', 'Wi-Fi security', 'Безопасность Wi-Fi'),
        t('DDoS dan himoya', 'DDoS protection', 'Защита от DDoS'),
      ], ['hardening']),
    ],
    certs: ['CompTIA Network+', 'CCNA', 'CCNP Security'],
    jobs: 'Network Security Engineer, Network Administrator',
  },
  {
    id: 'system', name: t('Tizim xavfsizligi', 'System hardening', 'Защита систем'), icon: 'settings',
    about: t('Server va kompyuterlarni sozlab, hujum qiliş mumkin bölgan joylarni kamaytiriş.', 'Configuring servers and computers so there is less to attack.', 'Настройка серверов и компьютеров, чтобы атаковать было нечего.'),
    steps: [
      step(t('Administratorlik', 'Administration', 'Администрирование'), [
        t('Linux va Windows Server', 'Linux and Windows Server', 'Linux и Windows Server'),
      ], ['linux', 'windows']),
      step(t('Avtomatlaştiriş', 'Automation', 'Автоматизация'), [
        t('Bash va PowerShell skriptlari', 'Bash and PowerShell scripts', 'Скрипты Bash и PowerShell'),
        t('Ansible', 'Ansible', 'Ansible'),
      ], ['bash', 'powershell']),
      step(t('Mustahkamlaş', 'Hardening', 'Укрепление'), [
        t('Keraksiz xizmatlarni oçiriş, huquqlarni kamaytiriş', 'Removing unused services, least privilege', 'Отключение лишнего, минимум прав'),
        t('SSH ni kalit bilan himoyalaş', 'Securing SSH with keys', 'Защита SSH ключами'),
        t('CIS Benchmarks', 'CIS Benchmarks', 'CIS Benchmarks'),
      ], ['hardening', 'ssh']),
      step(t('Kuzatuv va zaxira', 'Monitoring and backups', 'Мониторинг и резервные копии'), [
        t('Yangilanişlarni boşqariş', 'Patch management', 'Управление обновлениями'),
        t('Zaxira nusxa va tiklaşni sinaş', 'Backups and restore tests', 'Резервные копии и проверка восстановления'),
      ], ['wazuh']),
    ],
    certs: ['Linux+', 'RHCSA', 'Microsoft SC-200'],
    jobs: 'Security Administrator, System Administrator',
  },
  {
    id: 'cloud', name: t('Bulut xavfsizligi', 'Cloud security', 'Облачная безопасность'), icon: 'chart',
    about: t('AWS, Azure va Google Cloud dagi malumot va xizmatlarni himoyalaş.', 'Protecting data and services in AWS, Azure and Google Cloud.', 'Защита данных и сервисов в AWS, Azure и Google Cloud.'),
    steps: [
      step(t('Asos', 'Basics', 'База'), [
        t('Linux va tarmoq', 'Linux and networking', 'Linux и сети'),
      ], ['linux', 'netbasics']),
      step(t('Bitta bulut platformasi', 'One cloud platform', 'Одна облачная платформа'), [
        t('Hisoblaş, saqlaş, tarmoq xizmatlari', 'Compute, storage and network services', 'Вычисления, хранилище, сети'),
        t('IAM: kimga nima mumkin', 'IAM: who can do what', 'IAM: кому что разрешено'),
      ], ['cloud']),
      step(t('Konteynerlar', 'Containers', 'Контейнеры'), [
        t('Docker va Kubernetes xavfsizligi', 'Docker and Kubernetes security', 'Безопасность Docker и Kubernetes'),
      ], ['docker', 'k8s']),
      step(t('Nazorat', 'Governance', 'Контроль'), [
        t('Notöğri sozlamalarni topiş (Prowler, ScoutSuite)', 'Finding misconfigurations (Prowler, ScoutSuite)', 'Поиск ошибок настройки (Prowler, ScoutSuite)'),
        t('Terraform kodini tekşiriş', 'Scanning Terraform code', 'Проверка кода Terraform'),
        t('Bulut loglari va ogohlantirişlar', 'Cloud logging and alerting', 'Облачные логи и алерты'),
      ], ['hardening']),
    ],
    certs: ['AWS Cloud Practitioner', 'AWS Security Specialty', 'Microsoft SC-500', 'CCSP'],
    jobs: 'Cloud Security Engineer, Cloud Security Architect',
  },
  {
    id: 'devsecops', name: same('DevSecOps'), icon: 'settings',
    about: t('Dastur yiğilib, serverga çiqadigan har bir qadamga xavfsizlik tekşiruvini qöşiş.', 'Adding security checks to every step from code to production.', 'Проверки безопасности на каждом шаге от кода до продакшена.'),
    steps: [
      step(t('Asos', 'Basics', 'База'), [
        t('Linux, Git, skript yoziş', 'Linux, Git, scripting', 'Linux, Git, скрипты'),
      ], ['linux', 'git', 'bash']),
      step(t('DevOps vositalari', 'DevOps tooling', 'Инструменты DevOps'), [
        t('Docker va Kubernetes', 'Docker and Kubernetes', 'Docker и Kubernetes'),
        t('CI/CD: GitHub Actions, GitLab CI', 'CI/CD: GitHub Actions, GitLab CI', 'CI/CD: GitHub Actions, GitLab CI'),
      ], ['docker', 'k8s', 'npm']),
      step(t('Pipeline da xavfsizlik', 'Security in the pipeline', 'Безопасность в пайплайне'), [
        t('Kodni tekşiriş (SAST): Semgrep, SonarQube', 'Code scanning (SAST): Semgrep, SonarQube', 'Анализ кода (SAST): Semgrep, SonarQube'),
        t('Kutubxona va imij zaifliklari: Trivy, Snyk', 'Dependency and image scanning: Trivy, Snyk', 'Проверка зависимостей и образов: Trivy, Snyk'),
        t('Koddagi maxfiy kalitlarni topiş: Gitleaks', 'Finding leaked secrets: Gitleaks', 'Поиск секретов в коде: Gitleaks'),
      ]),
      step(t('Işlab turgan tizim', 'Production', 'Продакшен'), [
        t('Maxfiy kalitlarni saqlaş (Vault)', 'Secrets management (Vault)', 'Хранение секретов (Vault)'),
        t('Infratuzilma kodi va monitoring', 'Infrastructure as code and monitoring', 'Инфраструктура как код и мониторинг'),
      ], ['cloud', 'hardening']),
    ],
    certs: ['CKA', 'CKS', 'Terraform Associate'],
    jobs: 'DevSecOps Engineer, Platform Security Engineer',
  },
  {
    id: 'appsec', name: same('Application Security'), icon: 'lock',
    about: t('Dasturçilar bilan birga işlab, zaiflik kodga tuşmasidan oldin oldini oliş.', 'Working with developers to prevent vulnerabilities before they reach the code.', 'Работа с разработчиками, чтобы уязвимости не попадали в код.'),
    steps: [
      step(t('Dasturlaş', 'Programming', 'Программирование'), [
        t('Bitta til yaxşi: JavaScript, Python yoki Java', 'One language well: JavaScript, Python or Java', 'Один язык хорошо: JavaScript, Python или Java'),
        t('Git va malumotlar bazasi', 'Git and databases', 'Git и базы данных'),
      ], ['python', 'npm', 'git', 'sql']),
      step(t('Zaifliklar', 'Vulnerabilities', 'Уязвимости'), [
        t('OWASP Top 10 va uni kodda tuzatiş', 'OWASP Top 10 and how to fix it in code', 'OWASP Top 10 и исправление в коде'),
      ], ['owasp', 'web']),
      step(t('Xavfsiz loyihalaş', 'Secure design', 'Безопасное проектирование'), [
        t('Tahdidlarni modellaştiriş (STRIDE)', 'Threat modelling (STRIDE)', 'Моделирование угроз (STRIDE)'),
        t('Autentifikatsiya va ruxsatlar', 'Authentication and authorisation', 'Аутентификация и авторизация'),
      ], ['crypto']),
      step(t('Tekşiriş', 'Review and testing', 'Ревью и тестирование'), [
        t('Kod review', 'Code review', 'Код-ревью'),
        t('SAST, DAST, kutubxonalar nazorati', 'SAST, DAST, dependency checks', 'SAST, DAST, контроль зависимостей'),
      ], ['burp']),
    ],
    certs: ['CSSLP', 'OSWE', 'GWEB'],
    jobs: 'Application Security Engineer, Secure Code Reviewer',
  },
  {
    id: 'mobile', name: t('Mobil xavfsizlik', 'Mobile security', 'Мобильная безопасность'), icon: 'search',
    about: t('Android va iOS ilovalaridagi zaifliklarni topiş.', 'Finding vulnerabilities in Android and iOS apps.', 'Поиск уязвимостей в приложениях Android и iOS.'),
    steps: [
      step(t('Asos', 'Basics', 'База'), [
        t('Android va iOS tuzilişi', 'How Android and iOS are built', 'Устройство Android и iOS'),
        t('Java/Kotlin yoki Swift asoslari', 'Basic Java/Kotlin or Swift', 'Основы Java/Kotlin или Swift'),
      ], ['linux']),
      step(t('Statik tahlil', 'Static analysis', 'Статический анализ'), [
        t('APK ni oçiş: jadx, apktool', 'Unpacking APKs: jadx, apktool', 'Разбор APK: jadx, apktool'),
        t('Koddagi maxfiy malumotlarni topiş', 'Finding secrets in the code', 'Поиск секретов в коде'),
      ], ['regex']),
      step(t('Dinamik tahlil', 'Dynamic analysis', 'Динамический анализ'), [
        t('Emulyator va adb', 'Emulators and adb', 'Эмуляторы и adb'),
        t('Ilova trafigini Burp bilan köriş', 'Inspecting app traffic with Burp', 'Просмотр трафика приложения через Burp'),
        t('Frida', 'Frida', 'Frida'),
      ], ['burp']),
      step(t('Standartlar', 'Standards', 'Стандарты'), [
        t('OWASP Mobile Top 10 va MASVS', 'OWASP Mobile Top 10 and MASVS', 'OWASP Mobile Top 10 и MASVS'),
      ], ['owasp']),
    ],
    certs: ['eMAPT', 'GMOB'],
    jobs: 'Mobile Security Tester, Mobile AppSec Engineer',
  },
  {
    id: 'crypto', name: t('Kriptografiya', 'Cryptography', 'Криптография'), icon: 'lock',
    about: t('Malumotni şifrlaş usullari va ularni töğri qöllaş.', 'How data is encrypted and how to use it correctly.', 'Методы шифрования и их правильное применение.'),
    steps: [
      step(t('Matematika', 'Maths', 'Математика'), [
        t('Modulli arifmetika, tub sonlar, ehtimollik', 'Modular arithmetic, primes, probability', 'Модульная арифметика, простые числа, вероятность'),
      ]),
      step(t('Algoritmlar', 'Algorithms', 'Алгоритмы'), [
        t('Simmetrik (AES) va asimmetrik (RSA, ECC)', 'Symmetric (AES) and asymmetric (RSA, ECC)', 'Симметричные (AES) и асимметричные (RSA, ECC)'),
        t('Xeş va elektron imzo', 'Hashes and digital signatures', 'Хеши и электронная подпись'),
      ], ['crypto']),
      step(t('Amalda', 'In practice', 'На практике'), [
        t('TLS va sertifikatlar', 'TLS and certificates', 'TLS и сертификаты'),
        t('SSH kalitlari', 'SSH keys', 'SSH-ключи'),
        t('Parollarni töğri saqlaş (bcrypt, Argon2)', 'Storing passwords properly (bcrypt, Argon2)', 'Правильное хранение паролей (bcrypt, Argon2)'),
      ], ['ssh', 'python']),
      step(t('Kriptotahlil', 'Cryptanalysis', 'Криптоанализ'), [
        t('Zaif qöllaşdagi xatolar', 'Mistakes in how it is used', 'Ошибки применения'),
        t('CryptoHack va CTF vazifalari', 'CryptoHack and CTF challenges', 'CryptoHack и задачи CTF'),
      ], ['hydra']),
    ],
    certs: ['CompTIA Security+', 'CISSP'],
    jobs: 'Cryptography Engineer, Security Researcher',
  },
  {
    id: 'osint', name: t('OSINT va tahdid razvedkasi', 'OSINT and threat intelligence', 'OSINT и киберразведка'), icon: 'target',
    about: t('Oçiq manbalardan malumot yiğib, kim va qanday hujum qilayotganini aniqlaş.', 'Using open sources to learn who is attacking and how.', 'По открытым источникам выяснять, кто и как атакует.'),
    steps: [
      step(t('Qidiruv', 'Searching', 'Поиск'), [
        t('Qidiruv operatorlari, whois, DNS', 'Search operators, whois, DNS', 'Операторы поиска, whois, DNS'),
        t('Qonun va şaxsiy malumot chegaralari', 'Legal and privacy limits', 'Законные границы и приватность'),
      ], ['osint', 'netbasics']),
      step(t('Vositalar', 'Tools', 'Инструменты'), [
        t('Shodan, theHarvester, Maltego', 'Shodan, theHarvester, Maltego', 'Shodan, theHarvester, Maltego'),
        t('Python bilan yiğişni avtomatlaştiriş', 'Automating collection with Python', 'Автоматизация сбора на Python'),
      ], ['python', 'regex']),
      step(t('Tahdid razvedkasi', 'Threat intelligence', 'Киберразведка'), [
        t('IOC: zararli IP, domen, xeşlar', 'IOCs: malicious IPs, domains, hashes', 'IOC: вредоносные IP, домены, хеши'),
        t('MITRE ATT&CK va hujumçi guruhlar', 'MITRE ATT&CK and threat groups', 'MITRE ATT&CK и группировки'),
        t('MISP', 'MISP', 'MISP'),
      ], ['soc']),
      step(t('Hisobot', 'Reporting', 'Отчёты'), [
        t('Manbani tekşiriş va xulosa yoziş', 'Verifying sources and writing assessments', 'Проверка источников и выводы'),
      ]),
    ],
    certs: ['GOSI', 'GCTI', 'CTIA'],
    jobs: 'Threat Intelligence Analyst, OSINT Investigator',
  },
  {
    id: 'grc', name: t('GRC: boşqaruv, xavf va muvofiqlik', 'GRC: governance, risk and compliance', 'GRC: управление, риски и соответствие'), icon: 'note',
    about: t('Qoidalar yoziş, xavflarni baholaş va qonunga muvofiqlikni tekşiriş. Kod kam, muloqot köp.', 'Writing policies, assessing risk and checking compliance. Little code, lots of communication.', 'Политики, оценка рисков и соответствие законам. Мало кода, много общения.'),
    steps: [
      step(t('Asos', 'Basics', 'База'), [
        t('Xavfsizlik tuşunçalari va IT qanday işlaşi', 'Security concepts and how IT works', 'Понятия безопасности и устройство IT'),
      ], ['netbasics']),
      step(t('Xavf boşqaruvi', 'Risk management', 'Управление рисками'), [
        t('Aktiv, tahdid, zaiflik, xavf bahosi', 'Assets, threats, vulnerabilities, risk rating', 'Активы, угрозы, уязвимости, оценка риска'),
        t('Xavfsizlik siyosatlari', 'Security policies', 'Политики безопасности'),
      ]),
      step(t('Standartlar va qonunlar', 'Standards and laws', 'Стандарты и законы'), [
        t('ISO 27001, NIST CSF', 'ISO 27001, NIST CSF', 'ISO 27001, NIST CSF'),
        t('GDPR, PCI DSS', 'GDPR, PCI DSS', 'GDPR, PCI DSS'),
        t('Özbekistonning şaxsga doir malumotlar töğrisidagi qonuni', "Uzbekistan's personal data law", 'Закон Узбекистана о персональных данных'),
      ]),
      step(t('Audit va odamlar', 'Audit and people', 'Аудит и люди'), [
        t('Ichki audit', 'Internal audit', 'Внутренний аудит'),
        t('Xodimlarni örgatiş', 'Security awareness training', 'Обучение сотрудников'),
        t('Falokatdan keyin tiklaş rejasi', 'Disaster recovery planning', 'План восстановления после аварий'),
      ]),
    ],
    certs: ['ISO 27001 Lead Auditor', 'CRISC', 'CISA', 'CISM', 'CISSP'],
    jobs: 'GRC Analyst, IT Auditor, CISO',
  },
  {
    id: 'iam', name: t('Hisob va ruxsatlar (IAM)', 'Identity and access (IAM)', 'Учётные записи и доступ (IAM)'), icon: 'users',
    about: t('Kim tizimga kira olişi va u yerda nima qila olişini boşqariş.', 'Controlling who can get in and what they can do there.', 'Управление тем, кто может войти и что ему там можно.'),
    steps: [
      step(t('Asos', 'Basics', 'База'), [
        t('Linux va Windows foydalanuvçilari va huquqlari', 'Linux and Windows users and permissions', 'Пользователи и права в Linux и Windows'),
      ], ['linux', 'windows']),
      step(t('Katalog xizmatlari', 'Directory services', 'Службы каталогов'), [
        t('Active Directory, LDAP, Microsoft Entra ID', 'Active Directory, LDAP, Microsoft Entra ID', 'Active Directory, LDAP, Microsoft Entra ID'),
      ], ['powershell']),
      step(t('Zamonaviy kiriş', 'Modern sign-in', 'Современный вход'), [
        t('SSO, SAML, OAuth, OpenID Connect', 'SSO, SAML, OAuth, OpenID Connect', 'SSO, SAML, OAuth, OpenID Connect'),
        t('MFA va passkey', 'MFA and passkeys', 'MFA и passkey'),
      ], ['crypto']),
      step(t('Nazorat', 'Governance', 'Контроль'), [
        t('Minimal huquq va rollar (RBAC)', 'Least privilege and roles (RBAC)', 'Минимум прав и роли (RBAC)'),
        t('Imtiyozli hisoblarni himoyalaş (PAM)', 'Protecting privileged accounts (PAM)', 'Защита привилегированных учёток (PAM)'),
      ], ['cloud']),
    ],
    certs: ['Microsoft SC-300', 'Okta Certified Professional'],
    jobs: 'IAM Engineer, Identity Analyst',
  },
  {
    id: 'iot', name: t('IoT va sanoat tizimlari', 'IoT and industrial (OT) security', 'Безопасность IoT и АСУ ТП'), icon: 'settings',
    about: t('Aqlli qurilmalar, kameralar va zavod boşqaruv tizimlarini himoyalaş.', 'Protecting smart devices, cameras and factory control systems.', 'Защита умных устройств, камер и промышленных систем управления.'),
    steps: [
      step(t('Asos', 'Basics', 'База'), [
        t('Linux va tarmoq', 'Linux and networking', 'Linux и сети'),
        t('Elektronika va mikrokontroller asoslari', 'Basic electronics and microcontrollers', 'Основы электроники и микроконтроллеров'),
      ], ['linux', 'netbasics']),
      step(t('Protokollar', 'Protocols', 'Протоколы'), [
        t('MQTT, Bluetooth, Zigbee', 'MQTT, Bluetooth, Zigbee', 'MQTT, Bluetooth, Zigbee'),
        t('Modbus va SCADA', 'Modbus and SCADA', 'Modbus и SCADA'),
      ], ['nmap']),
      step(t('Qurilma tahlili', 'Device analysis', 'Анализ устройств'), [
        t('Proşivkani oçiş (binwalk)', 'Unpacking firmware (binwalk)', 'Разбор прошивки (binwalk)'),
        t('UART va JTAG', 'UART and JTAG', 'UART и JTAG'),
      ], ['forensics']),
      step(t('Himoya', 'Defence', 'Защита'), [
        t('Tarmoqni ajratiş va monitoring', 'Network segmentation and monitoring', 'Сегментация сети и мониторинг'),
        t('IEC 62443 standarti', 'The IEC 62443 standard', 'Стандарт IEC 62443'),
      ], ['netdef']),
    ],
    certs: ['GICSP', 'GRID'],
    jobs: 'IoT Security Engineer, OT/ICS Security Specialist',
  },
  {
    id: 'ai', name: t('Sun’iy intellekt xavfsizligi', 'AI security', 'Безопасность ИИ'), icon: 'bulb',
    about: t('AI model va ular asosidagi ilovalarni hujumdan himoyalaş. Yangi va tez ösayotgan soha.', 'Protecting AI models and the apps built on them. A new, fast-growing field.', 'Защита моделей ИИ и приложений на них. Новое быстрорастущее направление.'),
    steps: [
      step(t('Asos', 'Basics', 'База'), [
        t('Python', 'Python', 'Python'),
        t('Mashinali örganiş va LLM qanday işlaşi', 'How machine learning and LLMs work', 'Как работают машинное обучение и LLM'),
      ], ['python']),
      step(t('Veb va API', 'Web and APIs', 'Веб и API'), [
        t('AI ilovalar ham oddiy veb zaifliklarga ega', 'AI apps have ordinary web flaws too', 'У ИИ-приложений есть и обычные веб-уязвимости'),
      ], ['web', 'owasp']),
      step(t('AI ga xos hujumlar', 'AI-specific attacks', 'Атаки на ИИ'), [
        t('Prompt injection', 'Prompt injection', 'Prompt injection'),
        t('Malumotni zaharlaş, modelni öğirlaş', 'Data poisoning, model theft', 'Отравление данных, кража модели'),
        t('OWASP Top 10 for LLM', 'OWASP Top 10 for LLM', 'OWASP Top 10 for LLM'),
      ]),
      step(t('Himoya', 'Defence', 'Защита'), [
        t('Kiriş va çiqişni tekşiriş, AI agentga minimal huquq', 'Checking inputs and outputs, least privilege for AI agents', 'Проверка ввода и вывода, минимум прав для агентов'),
        t('MITRE ATLAS', 'MITRE ATLAS', 'MITRE ATLAS'),
      ]),
    ],
    certs: ['CompTIA SecAI+'],
    jobs: 'AI Security Engineer, AI Red Teamer',
  },
];
