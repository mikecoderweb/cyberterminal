import type { Text } from './recruit';

// Docs va topşiriqlardagi haqiqiy voqealar, uç tilda, oddiy söz bilan.
// Har bir yozuvda manba (src) bor; 2026-12-25 da internetdan tekşirilgan.
// Yangi voqea qöşganda sana va raqamlarni tekşirib, manbasini yozing.
export type Incident = { date: string | Text; who: string | Text; text: Text; lesson: Text; cve?: string; kind?: 'research' | 'outage'; src?: string };

const t = (uz: string, en: string, ru: string): Text => ({ uz, en, ru });

const list = {
  heartland: {
    date: "2008", who: "Heartland Payment Systems",
    text: t("Karta tölovlarini ötkazadigan kompaniyaga sayt formasi orqali bazaga buyruq yuborib kirişgan (SQL injection). 130 millionga yaqin bank kartasi ma'lumoti öğirlangan.", "Attackers slipped database commands into a web form (SQL injection) at a card payment company. About 130 million bank card records were stolen.", "Через веб-форму в базу отправили свои команды (SQL-инъекция). Украли данные около 130 миллионов банковских карт."),
    lesson: t("Saytga yozilgan matnni hiç qaçon buyruq sifatida işlatmang.", "Never let text typed into a site run as a command.", "Текст, введённый на сайте, не должен выполняться как команда."),
    src: 'https://www.csoonline.com/article/523812/malware-cybercrime-miami-man-indicted-for-massive-credit-hack.html',
  },
  talktalk: {
    date: t("Oktabr 2015", "October 2015", "Октябрь 2015"), who: "TalkTalk",
    text: t("Britaniya aloqa kompaniyasining eski sahifalari orqali bazaga kirişgan (SQL injection). 157 mingga yaqin mijoz ma'lumoti olingan, kompaniyaga 400 ming funt jarima solingan.", "Old pages of a British phone company let attackers into its database (SQL injection). About 157,000 customers were affected and the company was fined £400,000.", "Через старые страницы британского оператора проникли в базу (SQL-инъекция). Пострадали около 157 000 клиентов, штраф 400 000 фунтов."),
    lesson: t("Unutilgan eski sahifa ham eşik: uni yangilang yoki öçiring.", "A forgotten old page is still a door: update it or remove it.", "Забытая старая страница тоже вход: обновите или удалите её."),
    src: 'https://ico.org.uk/about-the-ico/media-centre/talktalk-cyber-attack-how-the-ico-investigation-unfolded',
  },
  moveit: {
    date: t("May 2023", "May 2023", "Май 2023"), who: "MOVEit Transfer",
    text: t("Ko'p taşkilotlar fayl yuboriş uçun işlatadigan dasturda teşik topilgan. Cl0p jinoiy guruhi u orqali fayllarni öğirlab, tovon talab qilgan.", "A flaw was found in a program many organisations use to send files. The Cl0p gang used it to steal files and demand money.", "В программе для передачи файлов нашли дыру. Группа Cl0p украла через неё файлы и требовала выкуп."),
    lesson: t("Bitta maşhur dasturdagi teşik minglab taşkilotga zarar beradi: yangilanişni darrov örnating.", "One flaw in popular software hurts thousands: install updates at once.", "Одна дыра в популярной программе бьёт по тысячам: ставьте обновления сразу."),
    cve: 'CVE-2023-34362', src: 'https://cisa.gov/news-events/cybersecurity-advisories/aa23-158a',
  },
  samy: {
    date: t("Oktabr 2005", "October 2005", "Октябрь 2005"), who: "MySpace",
    text: t("Samy ismli yigit profiliga kod yozgan (XSS). Profilni öqigan har kimning sahifasiga şu kod özi köçgan va 20 soatda bir milliondan ortiq akkauntga tarqalgan.", "A young man named Samy put code into his profile (XSS). It copied itself to everyone who viewed it and reached over a million accounts in 20 hours.", "Парень по имени Samy вставил код в профиль (XSS). Код копировался к каждому посетителю и за 20 часов заразил более миллиона аккаунтов."),
    lesson: t("Foydalanuvçi yozgan matn sahifada kod bölib işlamasligi kerak.", "Text written by users must never run as code on the page.", "Текст пользователя не должен выполняться как код на странице."),
    src: 'https://en.wikipedia.org/wiki/Samy_(computer_worm)',
  },
  britishAirways: {
    date: "2018", who: "British Airways",
    text: t("Aviakompaniya saytiga begona kod qöşib qöyilgan va u tölov paytida yozilgan karta ma'lumotlarini nusxalab olgan. 429 mingdan ortiq odam zarar körgan, jarima 20 million funt.", "Foreign code was added to the airline site and copied card details as people paid. More than 429,000 people were affected; the fine was £20 million.", "На сайт авиакомпании добавили чужой код, копировавший данные карт при оплате. Пострадали более 429 000 человек, штраф 20 миллионов фунтов."),
    lesson: t("Tölov sahifasida qaysi skriptlar işlayotganini nazorat qiling.", "Watch which scripts run on your payment page.", "Следите, какие скрипты работают на странице оплаты."),
    src: 'https://www.theregister.com/2020/10/16/british_airways_ico_fine_20m/',
  },
  utorrent: {
    date: "2008", who: t("uTorrent veb boşqaruvi", "uTorrent web interface", "Веб-интерфейс uTorrent"),
    text: t("Tadqiqotçilar teşik topgan (CSRF): yomon sahifani oçgan odamning nomidan dasturga buyruq yuboriş mumkin bölgan. Haqiqiy odamlarga hujum bölgani tasdiqlanmagan.", "Researchers found a flaw (CSRF): a bad web page could send commands to the program in your name. No real attack is confirmed.", "Исследователи нашли дыру (CSRF): вредная страница могла слать программе команды от вашего имени. Реальные атаки не подтверждены."),
    lesson: t("Muhim amalni bajarişdan oldin sayt sörov haqiqatan sizdan ekanini tekşirişi kerak.", "Before an important action a site must check the request really came from you.", "Перед важным действием сайт должен проверить, что запрос действительно ваш."),
    cve: 'CVE-2008-6586', kind: 'research', src: 'https://nvd.nist.gov/vuln/detail/CVE-2008-6586',
  },
  capitalOne: {
    date: "2019", who: "Capital One",
    text: t("Bank serveridagi notöğri sozlama orqali bulutda saqlanayotgan ma'lumotlarga yetilgan. AQŞda 100 milliondan ortiq mijozga ta'sir qilgan.", "A wrong setting on a bank server gave access to data stored in the cloud. It affected more than 100 million people in the US.", "Ошибка настройки на сервере банка открыла доступ к данным в облаке. Затронуты более 100 миллионов человек в США."),
    lesson: t("Har bir serverga faqat işiga kerakli eng kam huquq bering.", "Give each server only the access it needs.", "Давайте каждому серверу только нужные права."),
    src: 'https://www.justice.gov/usao-wdwa/pr/former-seattle-tech-worker-convicted-wire-fraud-and-computer-intrusions',
  },
  firstAmerican: {
    date: t("May 2019", "May 2019", "Май 2019"), who: "First American Financial",
    text: t("Havoladagi raqamni özgartirsa, birovning hujjati oçilib qolgan. 885 millionga yaqin fayl şunday oçiq turgan.", "Changing a number in the link opened someone else's document. About 885 million files were exposed this way.", "Стоило изменить номер в ссылке, и открывался чужой документ. Так были открыты около 885 миллионов файлов."),
    lesson: t("Sayt har safar «bu hujjat şu odamnikimi?» deb tekşirişi kerak.", "A site must check every time that the document belongs to you.", "Сайт каждый раз должен проверять, ваш ли это документ."),
    src: 'https://krebsonsecurity.com/2019/05/first-american-financial-corp-leaked-hundreds-of-millions-of-title-insurance-records/',
  },
  log4shell: {
    date: t("Dekabr 2021", "December 2021", "Декабрь 2021"), who: "Apache Log4j",
    text: t("Minglab dasturlar işlatadigan jurnal (log) kutubxonasida teşik topilgan: bitta maxsus matn serverni hujumçiga böysundirgan.", "A logging library used by thousands of programs had a flaw: one special line of text could take over a server.", "В библиотеке журналов, которую используют тысячи программ, нашли дыру: одна особая строка давала власть над сервером."),
    lesson: t("Dasturingiz qaysi kutubxonalardan tuzilganini biling.", "Know which libraries your software is built from.", "Знайте, из каких библиотек состоит ваша программа."),
    cve: 'CVE-2021-44228', src: 'https://cisa.gov/news-events/alerts/2021/12/22/mitigating-log4shell-and-other-log4j-related-vulnerabilities',
  },
  equifax: {
    date: "2017", who: "Equifax",
    text: t("Kredit tarixi kompaniyasi tayyor yangilanişni örnatmagan. Hujumçilar şu teşikdan kirib, 147 millionga yaqin odam ma'lumotini olgan.", "A credit history company did not install an available fix. Attackers used that hole and took data on about 147 million people.", "Бюро кредитных историй не установило готовое исправление. Через эту дыру украли данные около 147 миллионов человек."),
    lesson: t("Yangilaniş çiqqan bölsa, keçiktirmang.", "When a fix is out, do not delay.", "Вышло исправление — не откладывайте."),
    cve: 'CVE-2017-5638', src: 'https://oversight.house.gov/wp-content/uploads/2018/12/Equifax-Report.pdf',
  },
  shellshock: {
    date: t("Sentabr 2014", "September 2014", "Сентябрь 2014"), who: t("Bash işlatadigan serverlar", "Servers running Bash", "Серверы с Bash"),
    text: t("Linux dagi buyruq qobiği Bash da eski teşik topilgan. E'lon qilinganidan bir neça soat ötib ommaviy hujum boşlangan.", "An old flaw was found in Bash, the Linux command shell. Mass attacks began within hours of the announcement.", "В оболочке Bash нашли старую дыру. Массовые атаки начались через несколько часов после объявления."),
    lesson: t("Köp yillik tanish dasturda ham xato bölişi mumkin.", "Even old, familiar software can hide a bug.", "Даже в старой знакомой программе может быть ошибка."),
    cve: 'CVE-2014-6271', src: 'https://en.wikipedia.org/wiki/Shellshock_(software_bug)',
  },
  solarwinds: {
    date: "2020", who: "SolarWinds",
    text: t("Hujumçilar tarmoq boşqaruv dasturining rasmiy yangilanişiga yaşirin eşik qöşgan. Uni 18 minggaça mijoz özi örnatgan.", "Attackers hid a back door inside an official update of network management software. Up to 18,000 customers installed it themselves.", "В официальное обновление программы управления сетью спрятали чёрный ход. Его сами установили до 18 000 клиентов."),
    lesson: t("Işonçli manbadan kelgan yangilanişni ham kuzatib boring.", "Keep watching even updates from a trusted source.", "Следите даже за обновлениями из надёжного источника."),
    src: 'https://thehackernews.com/2020/12/nearly-18000-solarwinds-customers.html',
  },
  colonial: {
    date: t("May 2021", "May 2021", "Май 2021"), who: "Colonial Pipeline",
    text: t("AQŞdagi yirik yoqilği quvuriga sizib çiqqan bitta parol bilan kirilgan: ikkinçi tasdiqlaş (MFA) yöq edi. Quvur bir neça kun töxtagan, 4,4 million dollarga yaqin tovon tölangan.", "One leaked password opened a major US fuel pipeline: there was no second check (MFA). It stopped for days and about $4.4 million was paid.", "Один утёкший пароль открыл крупный топливный трубопровод США: не было второго подтверждения (MFA). Он стоял несколько дней, выкуп около 4,4 млн долларов."),
    lesson: t("Parolning özi yetmaydi: ikkinçi tasdiqlaşni yoqing.", "A password alone is not enough: turn on a second check.", "Одного пароля мало: включите второе подтверждение."),
    src: 'https://www.govinfo.gov/content/pkg/CHRG-117hhrg45085/html/CHRG-117hhrg45085.htm',
  },
  wannacry: {
    date: t("12-may 2017", "12 May 2017", "12 мая 2017"), who: t("Britaniya şifoxonalari va boşqalar", "British hospitals and others", "Больницы Британии и другие"),
    text: t("Fayllarni qulflab pul talab qiladigan virus (ransomware) özi kompyuterdan kompyuterga ötgan. 150 ta davlatda 200 mingdan ortiq kompyuter zararlangan.", "A virus that locks files and demands money (ransomware) spread by itself. Over 200,000 computers in 150 countries were hit.", "Вирус, блокирующий файлы и требующий деньги, распространялся сам. Заражены более 200 000 компьютеров в 150 странах."),
    lesson: t("Tizimni yangilang va muhim fayllarning alohida nusxasini saqlang.", "Update your system and keep a separate copy of important files.", "Обновляйте систему и храните отдельную копию важных файлов."),
    cve: 'CVE-2017-0144', src: 'https://workers.cloudflare.com/learning/security/ransomware/wannacry-ransomware',
  },
  notpetya: {
    date: t("Iyun 2017", "June 2017", "Июнь 2017"), who: "Maersk, Merck",
    text: t("Buxgalteriya dasturining yangilanişi orqali kirgan virus kompyuterlardagi ma'lumotni yöq qilgan. Zarar milliardlab dollar bölgan.", "A virus delivered through an accounting program update destroyed data on computers. Damage ran to billions of dollars.", "Вирус, пришедший с обновлением бухгалтерской программы, уничтожал данные. Ущерб — миллиарды долларов."),
    lesson: t("Zaxira nusxa tarmoqdan uzilgan joyda tursin.", "Keep a backup that is disconnected from the network.", "Держите резервную копию отключённой от сети."),
    src: 'https://www.maritime-executive.com/article/six-russian-gru-agents-indicted-in-connection-with-notpetya-attack',
  },
  mirai: {
    date: t("21-oktabr 2016", "21 October 2016", "21 октября 2016"), who: "Dyn",
    text: t("Paroli özgartirilmagan kamera va routerlar egallab olinib, hammasi birdan sörov yuborgan (DDoS). Twitter, Netflix, Reddit kabi saytlar oçilmay qolgan.", "Cameras and routers with unchanged passwords were taken over and all sent requests at once (DDoS). Sites like Twitter, Netflix and Reddit would not open.", "Захватили камеры и роутеры с заводскими паролями, и они разом слали запросы (DDoS). Twitter, Netflix, Reddit не открывались."),
    lesson: t("Qurilmaning zavoddan kelgan parolini almaştiring.", "Change the factory password on your devices.", "Меняйте заводские пароли на устройствах."),
    src: 'https://www.pbs.org/newshour/nation/internet-attack-america-dyn-dns-ddos',
  },
  github2018: {
    date: t("28-fevral 2018", "28 February 2018", "28 февраля 2018"), who: "GitHub",
    text: t("Saytga soniyasiga 1,35 terabit keraksiz trafik yuborilgan (DDoS). Sayt bir neça daqiqa uzilib işlagan, keyin trafik himoya xizmatiga burilib, hujum qaytarilgan.", "The site was flooded with 1.35 terabits of junk traffic per second (DDoS). It was patchy for a few minutes until traffic moved to a protection service.", "Сайт залили мусорным трафиком 1,35 терабит в секунду (DDoS). Несколько минут он работал с перебоями, пока трафик не перевели на защитный сервис."),
    lesson: t("Katta hujumni bitta server kötarolmaydi: himoya xizmati oldindan tayyor tursin.", "One server cannot absorb a big attack: arrange protection in advance.", "Один сервер не выдержит большую атаку: защиту готовят заранее."),
    src: 'https://www.theregister.com/2018/03/01/github_ddos_biggest_ever/',
  },
  google2023: {
    date: t("Avgust 2023", "August 2023", "Август 2023"), who: "Google, Cloudflare, AWS",
    text: t("Sörovni yuborib darrov bekor qiliş hiylasi bilan soniyasiga yuz millionlab sörovli hujum uyuştirilgan.", "By sending a request and cancelling it at once, attackers reached hundreds of millions of requests per second.", "Отправляя запрос и тут же отменяя его, атакующие достигли сотен миллионов запросов в секунду."),
    lesson: t("Hujum usullari yangilanib turadi: server dasturini ham yangilang.", "Attack methods keep changing: keep server software updated.", "Методы атак меняются: обновляйте серверные программы."),
    cve: 'CVE-2023-44487', src: 'https://cloud.google.com/blog/products/identity-security/google-cloud-mitigated-largest-ddos-attack-peaking-above-398-million-rps',
  },
  myetherwallet: {
    date: t("Aprel 2018", "April 2018", "Апрель 2018"), who: "MyEtherWallet",
    text: t("Internet yöllari (BGP) aldanib, saytning nomi soxta serverga burilgan. Soxta sahifaga kirganlarning kriptovalyutasi öğirlangan.", "Internet routing (BGP) was tricked so the site name led to a fake server. People who logged in there lost cryptocurrency.", "Обманули маршрутизацию интернета (BGP), и имя сайта вело на поддельный сервер. У вошедших украли криптовалюту."),
    lesson: t("Brauzer sertifikat haqida ogohlantirsa, davom etmang.", "If the browser warns about the certificate, stop.", "Браузер предупреждает о сертификате — остановитесь."),
    src: 'https://www.internetsociety.org/blog/2018/04/amazons-route-53-bgp-hijack/',
  },
  tjx: {
    date: "2005–2007", who: "TJX (T.J. Maxx)",
    text: t("Dökonlar tarmoğidan 45 millionga yaqin karta raqami öğirlangan. Xabarlarga köra, hujumçilar zaif himoyalangan Wi-Fi orqali kirgan.", "About 45 million card numbers were stolen from a retail chain. Reports say attackers got in through weakly protected Wi-Fi.", "Из сети магазинов украли около 45 миллионов номеров карт. По сообщениям, вошли через слабо защищённый Wi-Fi."),
    lesson: t("Wi-Fi da eski himoyani (WEP) işlatmang.", "Do not use old Wi-Fi protection (WEP).", "Не используйте старую защиту Wi-Fi (WEP)."),
    src: 'https://priv.gc.ca/en/opc-actions-and-decisions/investigations/investigations-into-businesses/2007/tjx_rep_070925/',
  },
  adobe: {
    date: t("Oktabr 2013", "October 2013", "Октябрь 2013"), who: "Adobe",
    text: t("150 millionga yaqin akkaunt ma'lumoti sizib çiqqan. Parollar notöğri usulda saqlangani uçun köpini tiklab olişgan.", "Data on about 150 million accounts leaked. Passwords were stored the wrong way, so many could be recovered.", "Утекли данные около 150 миллионов аккаунтов. Пароли хранились неправильно, и многие восстановили."),
    lesson: t("Parol qaytarib oçiladigan emas, faqat bir tomonlama xeş körinişida saqlanadi.", "Store passwords as one-way hashes, never in a reversible form.", "Пароли храните только в виде односторонних хешей."),
    src: 'https://haveibeenpwned.com/Breach/Adobe',
  },
  linkedin: {
    date: t("Iyun 2012", "June 2012", "Июнь 2012"), who: "LinkedIn",
    text: t("Parollar zaif usulda xeşlangani (saltsiz) uçun sizganidan keyin tez topilgan. Keyinroq 100 milliondan ortiq akkaunt ta'sirlangani ma'lum bölgan.", "Passwords were hashed weakly (without salt) and were cracked quickly after the leak. Later it emerged that over 100 million accounts were affected.", "Пароли хешировались слабо (без соли) и быстро подбирались после утечки. Позже выяснилось: более 100 миллионов аккаунтов."),
    lesson: t("Har parolga alohida tasodifiy qöşimça (salt) va sekin algoritm kerak.", "Each password needs its own random salt and a slow algorithm.", "Каждому паролю нужна своя соль и медленный алгоритм."),
    src: 'https://krebsonsecurity.com/2016/05/as-scope-of-2012-breach-expands-linkedin-to-again-reset-passwords-for-some-users/',
  },
  andme: {
    date: "2023", who: "23andMe",
    text: t("Boşqa saytlardan sizgan parollar sinab körilib, 14 mingga yaqin akkauntga kirilgan. Qarindoş qidiriş funksiyasi orqali 6,9 millionga yaqin odam ma'lumoti olingan.", "Passwords leaked from other sites opened about 14,000 accounts. Through the relative-finder feature, data on about 6.9 million people was taken.", "Паролями из других утечек вошли примерно в 14 000 аккаунтов. Через поиск родственников получили данные около 6,9 миллиона человек."),
    lesson: t("Bitta parolni ikki saytda işlatmang.", "Never reuse a password on two sites.", "Не используйте один пароль на двух сайтах."),
    src: 'https://www.axios.com/2023/12/04/23andme-customers-stolen-data',
  },
  midnight: {
    date: t("Yanvar 2024", "January 2024", "Январь 2024"), who: "Microsoft",
    text: t("Hujumçilar ommabop parollarni köp akkauntda sinab, ikkinçi tasdiqlaşi yöq eski sinov akkauntiga kirgan va rahbarlar pochtasigaça yetgan.", "Attackers tried common passwords on many accounts, got into an old test account with no second check, and reached leaders' email.", "Пробуя популярные пароли на многих аккаунтах, вошли в старый тестовый без второго подтверждения и добрались до почты руководителей."),
    lesson: t("Unutilgan sinov akkauntlarini öçiring.", "Remove forgotten test accounts.", "Удаляйте забытые тестовые аккаунты."),
    src: 'https://www.microsoft.com/en-us/security/blog/2024/01/25/midnight-blizzard-guidance-for-responders-on-nation-state-attack/',
  },
  twitter2020: {
    date: t("15-iyul 2020", "15 July 2020", "15 июля 2020"), who: "Twitter",
    text: t("Hujumçilar xodimlarga telefon qilib, özini IT bölimidan deb tanitgan. Içki panelga kirib, mashhur akkauntlardan firibgar postlar joylagan.", "Attackers phoned staff pretending to be the IT department. They reached an internal panel and posted scams from famous accounts.", "Звонили сотрудникам, представляясь IT-отделом. Попали во внутреннюю панель и опубликовали мошеннические посты от известных аккаунтов."),
    lesson: t("Telefonda parol yoki kod söralsa, bermang va özingiz qayta qöngiroq qiling.", "If a caller asks for a password or code, refuse and call back yourself.", "Если по телефону просят пароль или код, не давайте и перезвоните сами."),
    src: 'https://www.dfs.ny.gov/Twitter_Report',
  },
  uber2022: {
    date: t("Sentabr 2022", "September 2022", "Сентябрь 2022"), who: "Uber",
    text: t("Hujumçi öğirlangan parol bilan qayta-qayta kirişga uringan. Xodim telefonidagi sörovlardan birini tasdiqlab yuborgan.", "With a stolen password the attacker kept trying to sign in until the worker approved one of the phone prompts.", "С украденным паролем атакующий раз за разом входил, пока сотрудник не подтвердил один из запросов."),
    lesson: t("Özingiz boşlamagan kirişni hiç qaçon tasdiqlamang.", "Never approve a sign-in you did not start.", "Не подтверждайте вход, который начали не вы."),
    src: 'https://www.uber.com/en-EG/newsroom/security-update',
  },
  uber2016: {
    date: "2016", who: "Uber",
    text: t("Kodga yozib qöyilgan bulut kaliti GitHub dan topilgan. 57 million odam ma'lumoti olingan va kompaniya buni bir yil yaşirgan.", "A cloud key written into code was found on GitHub. Data on 57 million people was taken and the company hid it for a year.", "Ключ от облака, записанный в коде, нашли на GitHub. Взяли данные 57 миллионов человек, компания скрывала это год."),
    lesson: t("Kalit va parolni kod içiga yozmang.", "Never write keys or passwords into code.", "Не пишите ключи и пароли в коде."),
    src: 'https://www.ftc.gov/node/54285',
  },
  toyota: {
    date: t("2022 (e'lon qilingan)", "2022 (announced)", "2022 (объявлено)"), who: "Toyota T-Connect",
    text: t("Bazaga kiriş kaliti qariyb 5 yil hammaga oçiq GitHub da turgan. 296 ming mijoz ma'lumoti xavf ostida qolgan.", "A database key sat on public GitHub for almost 5 years, putting 296,000 customers at risk.", "Ключ к базе почти 5 лет лежал в открытом GitHub. Под угрозой были 296 000 клиентов."),
    lesson: t("Kodni oçiq joyga qöyişdan oldin içida kalit yöqligini tekşiring.", "Check code for keys before you publish it.", "Перед публикацией кода проверьте, нет ли в нём ключей."),
    src: 'https://techcrunch.com/2022/10/12/toyota-customer-email-addresses-exposed/',
  },
  microsoftSas: {
    date: "2023", who: "Microsoft",
    text: t("Oçiq kod bilan ulaşilgan bitta havola butun omborni — 38 TB içki ma'lumotni — oçib qöygan. Buni tadqiqotçilar topgan.", "A single link shared with open code exposed a whole storage account: 38 TB of internal data. Researchers found it.", "Одна ссылка в открытом коде открыла всё хранилище: 38 ТБ внутренних данных. Это нашли исследователи."),
    lesson: t("Havola ulaşsangiz, faqat keraklisiga va qisqa muddatga ruxsat bering.", "When sharing a link, allow only what is needed, for a short time.", "Делясь ссылкой, давайте только нужный доступ и ненадолго."),
    kind: 'research', src: 'https://wiz.io/blog/38-terabytes-of-private-data-accidentally-exposed-by-microsoft-ai-researchers',
  },
  snowflake: {
    date: "2024", who: "Ticketmaster, Snowflake",
    text: t("Oldin virus orqali öğirlangan parollar bilan bulutdagi bazalarga kirilgan: ikkinçi tasdiqlaş yoqilmagan edi.", "Passwords stolen earlier by malware opened cloud databases where no second check was turned on.", "Паролями, украденными вирусами, вошли в облачные базы без второго подтверждения."),
    lesson: t("Bulutdagi har bir akkauntda MFA yoqilsin.", "Turn on MFA for every cloud account.", "Включайте MFA на каждом облачном аккаунте."),
    src: 'https://cloud.google.com/blog/topics/threat-intelligence/unc5537-snowflake-data-theft-extortion',
  },
  tesla: {
    date: t("Fevral 2018", "February 2018", "Февраль 2018"), who: "Tesla",
    text: t("Server boşqaruv paneli parolsiz oçiq qolgan. Hujumçilar kompaniya serverlarida kriptovalyuta qazigan.", "A server control panel had no password. Attackers mined cryptocurrency on the company's servers.", "Панель управления серверами была без пароля. На серверах компании майнили криптовалюту."),
    lesson: t("Boşqaruv paneli internetga parolsiz çiqmasin.", "Never expose a control panel without a password.", "Панель управления не должна быть открыта без пароля."),
    src: 'https://www.engadget.com/2018-02-20-tesla-cryptojacking-report.html',
  },
  dockerHub: {
    date: t("Aprel 2019", "April 2019", "Апрель 2019"), who: "Docker Hub",
    text: t("Dasturçilar xizmatining bazasiga begona kirgan: 190 mingga yaqin akkaunt ma'lumoti va ayrim kiriş kalitlari xavf ostida qolgan.", "Someone broke into a developer service database: about 190,000 accounts and some access tokens were at risk.", "Проникли в базу сервиса для разработчиков: под угрозой около 190 000 аккаунтов и токены."),
    lesson: t("Sizgan bölişi mumkin bölgan kalitni darhol almaştiring.", "Replace a key at once if it may have leaked.", "Ключ мог утечь — сразу замените."),
    src: 'https://www.bleepingcomputer.com/news/security/hacked-docker-hub-database-exposed-sensitive-data-of-190k-users/',
  },
  codecov: {
    date: "2021", who: "Codecov",
    text: t("Dasturçilar işlatadigan skript yaşirincha özgartirilgan va mijozlarning maxfiy kalitlarini begona serverga yuborgan.", "A script used by developers was secretly changed to send customers' secret keys to a stranger's server.", "Скрипт для разработчиков тайно изменили, и он отправлял секретные ключи клиентов на чужой сервер."),
    lesson: t("Internetdan yuklab işlatadigan skriptni tekşirib oling.", "Verify any script you download and run.", "Проверяйте скрипт, который скачиваете и запускаете."),
    src: 'https://about.codecov.io/security-update/',
  },
  xz: {
    date: t("Mart 2024", "March 2024", "Март 2024"), who: "xz Utils (Linux)",
    text: t("Yillar davomida işonç qozongan odam bepul kutubxonaga yaşirin eşik qöşgan. Keng tarqalişidan oldin tasodifan topilgan.", "Someone who had earned trust over years added a back door to a free library. It was found by chance before it spread widely.", "Человек, годами зарабатывавший доверие, добавил чёрный ход в свободную библиотеку. Его случайно нашли до распространения."),
    lesson: t("Bepul kutubxonani kim yuritayotgani ham xavfsizlikning bir qismi.", "Who maintains a free library is part of your security.", "Кто ведёт свободную библиотеку — тоже часть безопасности."),
    cve: 'CVE-2024-3094', src: 'https://www.cisa.gov/news-events/alerts/2024/03/29/reported-supply-chain-compromise-affecting-xz-utils-data-compression-library-cve-2024-3094',
  },
  eventStream: {
    date: t("Noyabr 2018", "November 2018", "Ноябрь 2018"), who: "npm: event-stream",
    text: t("Mashhur paket yangi egasiga berilgan, u içiga kripto-hamyondan pul öğirlaydigan kod qöşgan.", "A popular package was handed to a new owner, who added code that stole from crypto wallets.", "Популярный пакет передали новому владельцу, и тот добавил код, воровавший из криптокошельков."),
    lesson: t("Paket örnatişdan oldin uni kim yuritayotganiga qarang.", "Before installing a package, check who runs it.", "Перед установкой пакета смотрите, кто его ведёт."),
    src: 'https://blog.npmjs.org/post/180565383195/details-about-the-event-stream-incident',
  },
  torchtriton: {
    date: t("Dekabr 2022", "December 2022", "Декабрь 2022"), who: "PyTorch",
    text: t("Hujumçi içki paket bilan bir xil nomli zararli paketni ommaviy omborga joylagan. Örnatganlarning fayl va kalitlari yuborilgan.", "An attacker published a malicious package with the same name as an internal one. It sent away files and keys of those who installed it.", "Выложили вредный пакет с именем внутреннего. Он отправлял файлы и ключи установивших."),
    lesson: t("Paket qayerdan yuklanayotganini tekşiring.", "Check where a package is downloaded from.", "Проверяйте, откуда скачивается пакет."),
    src: 'https://pytorch.org/blog/compromised-nightly-dependency/',
  },
  flashback: {
    date: "2012", who: t("macOS foydalanuvçilari", "macOS users", "Пользователи macOS"),
    text: t("Zararli dastur yangilanmagan Java orqali 600 mingga yaqin Mac kompyuterga örnaşgan.", "Malware got onto about 600,000 Macs through an unpatched Java.", "Вредная программа через необновлённую Java попала примерно на 600 000 Mac."),
    lesson: t("«Mac ga virus yuqmaydi» degan gap notöğri.", "It is not true that Macs cannot be infected.", "Неправда, что Mac не заражаются."),
    src: 'https://www.npr.org/sections/thetwo-way/2012/04/05/150063548/security-company-says-about-600-000-macs-infected-with-trojan-virus',
  },
  kaseya: {
    date: t("2-iyul 2021", "2 July 2021", "2 июля 2021"), who: "Kaseya VSA",
    text: t("Kompyuterlarni masofadan boşqaradigan dastur orqali himoya öçirilib, fayllar qulflangan. 1500 gaça kompaniya zarar körgan.", "Remote management software was used to switch off protection and lock files. Up to 1,500 businesses were hit.", "Через программу удалённого управления отключили защиту и заблокировали файлы. Пострадали до 1500 компаний."),
    lesson: t("Masofadan boşqaruv vositasi eng kuçli kalit: uni qattiq himoyalang.", "Remote management tools are master keys: guard them closely.", "Средства удалённого управления — главный ключ: берегите их."),
    src: 'https://www.sophos.com/en-us/blog/independence-day-revil-uses-supply-chain-exploit-to-attack-hundreds-of-businesses',
  },
  target: {
    date: "2013", who: "Target",
    text: t("Pudratçi paroli orqali dökon tarmoğiga kirilib, 40 million karta öğirlangan. Himoya tizimi ogohlantirgan, lekin e'tibor berilmagan.", "A contractor's password opened a retailer's network and 40 million cards were stolen. The security system warned, but nobody acted.", "Паролем подрядчика вошли в сеть магазинов и украли 40 миллионов карт. Система защиты предупреждала, но не отреагировали."),
    lesson: t("Ogohlantirişni köriş yetmaydi: unga javob beradigan odam bölsin.", "Seeing an alert is not enough: someone must act on it.", "Мало увидеть тревогу: кто-то должен на неё отреагировать."),
    src: 'https://www.bankinfosecurity.com/senate-report-analyzes-target-breach-a-6677',
  },
  proxylogon: {
    date: t("Mart 2021", "March 2021", "Март 2021"), who: t("Microsoft Exchange pochta serverlari", "Microsoft Exchange mail servers", "Почтовые серверы Microsoft Exchange"),
    text: t("Pochta serveridagi teşiklar orqali hujumçilar masofadan boşqariş fayli (web shell) qoldirgan. Faqat AQŞda kamida 30 ming taşkilot zarar körgan.", "Through holes in the mail server, attackers left a remote control file (web shell). At least 30,000 US organisations were hit.", "Через дыры почтового сервера оставляли файл удалённого управления (web shell). Только в США пострадали минимум 30 000 организаций."),
    lesson: t("Yangilaşning özi yetmaydi: allaqaçon kirilmaganini ham tekşiring.", "Patching is not enough: check whether someone already got in.", "Обновить мало: проверьте, не проникли ли уже."),
    cve: 'CVE-2021-26855', src: 'https://krebsonsecurity.com/2021/03/at-least-30000-u-s-organizations-newly-hacked-via-holes-in-microsofts-email-software/',
  },
  changeHealth: {
    date: t("Fevral 2024", "February 2024", "Февраль 2024"), who: "Change Healthcare",
    text: t("Ikkinçi tasdiqlaşi yöq masofaviy kirişga öğirlangan parol bilan kirilgan. AQŞda dorixona tölovlari haftalab izdan çiqqan.", "A stolen password opened a remote login with no second check. US pharmacy payments were disrupted for weeks.", "Украденным паролем вошли в удалённый доступ без второго подтверждения. Оплата в аптеках США нарушилась на недели."),
    lesson: t("Masofadan kirişning hammasida MFA bölsin.", "Every remote login needs MFA.", "Любой удалённый вход — только с MFA."),
    src: 'https://techcrunch.com/2024/04/30/uhg-change-healthcare-ransomware-compromised-credentials-mfa/',
  },
  gitlab: {
    date: t("31-yanvar 2017", "31 January 2017", "31 января 2017"), who: "GitLab.com",
    text: t("Xodim adaşib notöğri serverda bazani öçirib yuborgan, zaxira nusxalar ham yaxşi işlamagan. Bir neça soatlik ma'lumot yöqolgan.", "A worker deleted a database on the wrong server by mistake, and backups did not work well. Several hours of data were lost.", "Сотрудник по ошибке удалил базу не на том сервере, а копии работали плохо. Потеряли несколько часов данных."),
    lesson: t("Zaxira nusxani tiklab körmaguningizça u bor deb hisoblamang.", "A backup you never restored may not exist.", "Не проверенной копии считайте что нет."),
    kind: 'outage', src: 'https://about.gitlab.com/blog/postmortem-of-database-outage-of-january-31/',
  },
  cloudflareRegex: {
    date: t("2-iyul 2019", "2 July 2019", "2 июля 2019"), who: "Cloudflare",
    text: t("Bitta yomon yozilgan qidiruv andozasi (regex) serverlar protsessorini töldirib, minglab saytni taxminan yarim soatga töxtatgan.", "One badly written search pattern (regex) maxed out processors and stopped thousands of sites for about half an hour.", "Один неудачный шаблон поиска (regex) загрузил процессоры и остановил тысячи сайтов примерно на полчаса."),
    lesson: t("Qoidani avval kiçik qismda sinab köring.", "Test a new rule on a small part first.", "Новое правило сначала проверьте на малой части."),
    kind: 'outage', src: 'https://blog.cloudflare.com/details-of-the-cloudflare-outage-on-july-2-2019',
  },
  airCanada: {
    date: "2024", who: "Air Canada",
    text: t("Saytdagi çat-bot mijozga notöğri çegirma qoidasini aytgan. Sud kompaniyani tölaşga majbur qilgan.", "The site chatbot told a customer a wrong discount rule. A tribunal made the airline pay.", "Чат-бот на сайте назвал неверное правило скидки. Суд обязал компанию заплатить."),
    lesson: t("AI javobi ham kompaniya javobi: uni nazorat qiling.", "What your AI says is what you say: supervise it.", "Ответ ИИ — это ваш ответ: контролируйте его."),
    kind: 'outage', src: 'https://www.americanbar.org/groups/business_law/resources/business-law-today/2024-february/bc-tribunal-confirms-companies-remain-liable-information-provided-ai-chatbot/',
  },
  diginotar: {
    date: "2011", who: "DigiNotar",
    text: t("Saytlarning haqiqiyligini tasdiqlaydigan markaz buzilib, soxta Google sertifikati yasalgan. 300 mingga yaqin foydalanuvçi (asosan Eronda) trafigi ortadan kuzatilgan bölişi mumkin.", "A company that vouches for websites was hacked and a fake Google certificate made. Traffic of about 300,000 users, mostly in Iran, may have been watched.", "Взломали центр, удостоверяющий сайты, и сделали поддельный сертификат Google. Трафик около 300 000 пользователей (в основном в Иране) могли перехватывать."),
    lesson: t("Qulf belgisi ham işonçli markazga boğliq: brauzeringizni yangilab turing.", "The padlock depends on trusted authorities: keep your browser updated.", "Замочек зависит от центров доверия: обновляйте браузер."),
    src: 'https://www.computerworld.com/article/1434814/nearly-300-000-iranian-ip-addresses-likely-compromised.html',
  },
  superfish: {
    date: "2015", who: t("Lenovo noutbuklari", "Lenovo laptops", "Ноутбуки Lenovo"),
    text: t("Noutbukka oldindan örnatilgan reklama dasturi himoyalangan (HTTPS) trafikni ortada turib oçgan va hammani xavf ostiga qöygan.", "Ad software preinstalled on laptops opened protected (HTTPS) traffic in the middle and put everyone at risk.", "Рекламная программа, предустановленная на ноутбуки, вскрывала защищённый трафик (HTTPS) и подвергала всех риску."),
    lesson: t("Keraksiz oldindan örnatilgan dasturlarni öçiring.", "Remove preinstalled software you do not need.", "Удаляйте ненужные предустановленные программы."),
    src: 'https://www.ftc.gov/system/files/documents/cases/1523134_lenovo_united_states_analysis.pdf',
  },
  opcw: {
    date: t("Aprel 2018", "April 2018", "Апрель 2018"), who: "OPCW",
    text: t("Gaagadagi xalqaro taşkilot yonida Wi-Fi ni buziş uskunasi ortilgan maşina va rus razvedkaçilari töxtatilgan.", "A car with Wi-Fi hacking gear and Russian intelligence officers was stopped next to an international organisation in The Hague.", "У международной организации в Гааге задержали машину с оборудованием для взлома Wi-Fi и российских разведчиков."),
    lesson: t("Wi-Fi binodan taşqariga ham yetadi: uni kuçli himoyalang.", "Wi-Fi reaches outside the walls: protect it strongly.", "Wi-Fi выходит за стены здания: защищайте его."),
    src: 'https://www.npr.org/2018/10/04/654306774/russian-cyber-unit-accused-of-attacking-opcw-chemical-weapons-watchdog',
  },
} satisfies Record<string, Incident>;

type Id = keyof typeof list;
export const incidentList: Record<string, Incident> = list;

/** Kalit docs.ts dagi bilan bir xil: veb zaiflikda mavzu id si, qolganida «yönaliş/bölim» */
const map: Record<string, Id[]> = {
  sqli: ['moveit', 'talktalk', 'heartland'], xss: ['samy', 'britishAirways'], csrf: ['utorrent'], ssrf: ['capitalOne', 'proxylogon'],
  cors: ['capitalOne'], rce: ['log4shell', 'equifax'], prompt: ['airCanada'], hijack: ['samy'], apikey: ['uber2016', 'toyota'],
  noauth: ['tesla', 'firstAmerican'], mass: ['firstAmerican'], webhook: ['codecov'], bucket: ['capitalOne', 'microsoftSas'],
  input: ['log4shell', 'heartland'], upload: ['proxylogon'], aiperms: ['airCanada'], privesc: ['colonial'], bypass: ['midnight'],

  owasp: ['moveit', 'equifax'], fixxss: ['samy', 'britishAirways'], fixauth: ['midnight', 'colonial'], fixbucket: ['capitalOne', 'microsoftSas'],
  'owasp/a01': ['firstAmerican'], 'owasp/a02': ['adobe', 'linkedin'], 'owasp/a03': ['moveit', 'heartland'], 'owasp/a04': ['firstAmerican'],
  'owasp/a05': ['tesla', 'microsoftSas'], 'owasp/a06': ['log4shell', 'equifax'], 'owasp/a07': ['andme', 'midnight'],
  'owasp/a08': ['solarwinds', 'codecov'], 'owasp/a09': ['target'], 'owasp/a10': ['capitalOne'],

  linux: ['shellshock', 'gitlab'], macos: ['flashback'], windows: ['wannacry', 'notpetya'], powershell: ['kaseya'],
  bash: ['shellshock', 'codecov'], ssh: ['xz'], regex: ['cloudflareRegex'], sql: ['moveit', 'talktalk'],
  nmap: ['wannacry'], osint: ['twitter2020'], hydra: ['andme', 'midnight', 'linkedin'], metasploit: ['wannacry', 'equifax'],
  burp: ['firstAmerican', 'talktalk'], webfuzz: ['firstAmerican', 'tesla'], wazuh: ['target', 'solarwinds'], soc: ['target', 'colonial'],
  netbasics: ['myetherwallet', 'mirai'], cloud: ['capitalOne', 'snowflake', 'microsoftSas'], k8s: ['tesla'], docker: ['dockerHub', 'tesla'],
  git: ['toyota', 'uber2016'], ir: ['notpetya', 'colonial', 'changeHealth'], netdef: ['mirai', 'github2018'],
  hardening: ['equifax', 'mirai'], crypto: ['adobe', 'linkedin'], forensics: ['solarwinds'], python: ['torchtriton'],
  npm: ['eventStream'], wifi: ['tjx'], arsenal: ['andme', 'twitter2020'], machine: ['equifax', 'log4shell'], web: ['moveit', 'samy'],
  'mitre/basics': ['solarwinds', 'colonial'], 'mitre/detect': ['target', 'uber2022'], 'mitre/defend': ['wannacry', 'changeHealth'],
  'mitm/basics': ['diginotar', 'superfish'], 'mitm/detect': ['diginotar', 'myetherwallet'], 'mitm/defend': ['opcw', 'superfish'],
  'ddos/basics': ['mirai', 'github2018'], 'ddos/detect': ['google2023'], 'ddos/defend': ['github2018', 'google2023'],

  'core/cWeb': ['moveit', 'capitalOne'], 'core/cNetwork': ['mirai', 'myetherwallet'], 'core/cCrypto': ['adobe', 'linkedin'],
  'core/cMalware': ['wannacry', 'notpetya'], 'core/cIr': ['colonial', 'changeHealth'], 'core/cSiem': ['target'],
  'core/cIam': ['changeHealth', 'uber2022'], 'core/cCloud': ['capitalOne', 'snowflake'], 'core/cPass': ['andme', 'midnight'],
  'core/cSocial': ['twitter2020', 'uber2022'], 'core/cFrame': ['equifax'], 'core/cVulns': ['log4shell', 'equifax'],
  'core/cPentest': ['proxylogon'], 'core/cCoding': ['log4shell', 'heartland'], 'core/cEndpoint': ['kaseya', 'wannacry'],
  'core/cWifi': ['tjx'], 'core/cPrivacy': ['talktalk', 'uber2016'],
};

/** Kalitlar aniqlikdan umumiyga beriladi: mavzu, bölim; hiç biri bölmasa yönalişniki */
export function incidentsFor(...keys: string[]): Incident[] {
  // «sqli-fix» maşqi ham «sqli» voqealarini körsatadi
  const all = keys.map((key) => key.replace(/-fix$/, ''));
  const ids = all.map((key) => map[key]).find(Boolean) ?? map[all[0].split('/')[0]] ?? [];
  return ids.map((id) => list[id]);
}
