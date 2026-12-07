// Web xavfsizligi yönalişi: o'quv sayt (shop.local — zaif, safe.local — tuzatilgan). Faqat simulyatsiya, tarmoqqa chiqilmaydi.
import type { Tree } from '../terminal/fs';
import type { Challenge, Check, Lesson, Text } from './recruit';

const t = (uz: string, en: string, ru: string): Text => ({ uz, en, ru });

const lesson = (
  id: string, command: string, full: string, syntax: string, what: Text, when: Text, task: Text,
  check: Check, extra: Pick<Lesson, 'group'> = {},
): Lesson => ({ id, command, full, syntax, what, when, task, setup: {}, check, ...extra });

const challenge = (id: string, difficulty: 1 | 2 | 3, points: number, title: Text, story: Text, task: Text, hints: Text[], check: Check): Challenge => ({
  id, difficulty, points, title, story, task, setup: {}, hints, check,
});

const curled = (line: string) => /^curl\s/.test(line.trim());
const out = (r: { output: string }) => r.output;

export const webLessons: Lesson[] = [
  lesson('get', 'curl', 'fetch a page', 'curl http://shop.local/',
    t('curl veb-sahifani brauzersiz yuklab oladi va javobni terminalga çiqaradi. Hujumçilar ham, himoyaçilar ham veb-ilovani şu bilan tekşiradi.', 'curl downloads a web page without a browser and prints the answer in the terminal. Attackers and defenders both probe web apps with it.', 'curl загружает веб-страницу без браузера и выводит ответ в терминал. Им проверяют веб-приложения и атакующие, и защитники.'),
    t('API va saytlarni tez tekşirişda, skriptlarda.', 'To check APIs and sites quickly, and in scripts.', 'Чтобы быстро проверять API и сайты, а также в скриптах.'),
    t('Training sayt shop.local ning bosh sahifasini oçing.', 'Fetch the home page of the training site shop.local.', 'Откройте главную страницу учебного сайта shop.local.'),
    (_s, line, r) => r.ok && curled(line) && out(r).includes('Cyber Shop')),
  lesson('headers', 'curl -i', 'show response headers', 'curl -i http://shop.local/',
    t('Har bir javob sarlavhalardan (headers) va tanadan iborat. -i ikkalasini körsatadi: status kodi (200 OK, 404...), Server, Content-Type va boşqalar.', 'Every response has headers and a body. -i shows both: status code (200 OK, 404...), Server, Content-Type and more.', 'Каждый ответ состоит из заголовков и тела. -i показывает оба: код статуса (200 OK, 404...), Server, Content-Type и другое.'),
    t('Server qaysi dastur ekanini va holatini bilişda.', 'To learn which software a server runs and in what state.', 'Чтобы узнать, какое ПО работает на сервере и в каком оно состоянии.'),
    t('shop.local javobini sarlavhalari bilan körsating.', 'Show the shop.local response together with its headers.', 'Покажите ответ shop.local вместе с заголовками.'),
    (_s, line, r) => r.ok && /\s-i(\s|$)/.test(line) && out(r).startsWith('HTTP/1.1 200') && out(r).includes('Cyber Shop')),
  lesson('head', 'curl -I', 'headers only', 'curl -I http://shop.local/',
    t('-I faqat sarlavhalarni oladi. Server: Apache/2.2.8 kabi qator dastur versiyasini oşkor qiladi — eski versiya bölsa, hujumçiga tayyor yöl.', '-I fetches headers only. A line like Server: Apache/2.2.8 reveals the version: an outdated one hands attackers a ready-made road.', '-I получает только заголовки. Строка вроде Server: Apache/2.2.8 выдаёт версию: устаревшая версия — готовая дорога для атакующего.'),
    t('Razvedkada: server dasturi va versiyasini bilişda.', 'In recon: to learn the server software and version.', 'В разведке: чтобы узнать ПО сервера и его версию.'),
    t('shop.local ning faqat sarlavhalarini oling va Server qatoriga qarang.', 'Fetch only the headers of shop.local and read the Server line.', 'Получите только заголовки shop.local и посмотрите строку Server.'),
    (_s, line, r) => r.ok && /\s-I(\s|$)/.test(line) && out(r).includes('Server: Apache/2.2.8') && !out(r).includes('Cyber Shop')),
  lesson('robots', 'robots.txt', 'a file that leaks', 'curl http://shop.local/robots.txt',
    t('robots.txt qidiruv robotlariga «bu yerga kirma» deydi. Lekin u hammaga ochiq: yashirin sahifalar röyxati bölib qoladi.', 'robots.txt tells search robots "do not go here". But it is public, so it becomes a list of hidden pages.', 'robots.txt говорит поисковым роботам «сюда не ходить». Но он открыт всем и превращается в список скрытых страниц.'),
    t('Razvedka: sayt egasi yashirmoqçi bölgan yöllarni topişda.', 'In recon: to find the paths the owner wanted to hide.', 'В разведке: чтобы найти пути, которые владелец хотел скрыть.'),
    t('shop.local ning robots.txt faylini o\'qing.', 'Read the robots.txt of shop.local.', 'Прочитайте robots.txt сайта shop.local.'),
    (_s, line, r) => r.ok && curled(line) && out(r).includes('Disallow: /admin-backup')),
  lesson('query', '?q=', 'query parameters', 'curl "http://shop.local/search?q=phone"',
    t('URL dagi ? dan keyingi qism parametrlar: ?q=phone — «q» ga «phone» qiymati. Foydalanuvçi kiritgan har qanday qiymat hujum nişoni bölishi mumkin. URL ni qo\'shtirnoqqa oling.', 'The part after ? in a URL holds parameters: ?q=phone gives "q" the value "phone". Anything a user types can become an attack surface. Wrap the URL in quotes.', 'Часть URL после ? — параметры: ?q=phone задаёт «q» значение «phone». Всё, что вводит пользователь, может стать поверхностью атаки. Берите URL в кавычки.'),
    t('Qidiruv, login va filtr kabi barcha formalarda.', 'In every search box, login and filter form.', 'В каждой форме поиска, входа и фильтрации.'),
    t('shop.local da «phone» ni qidiring.', 'Search shop.local for "phone".', 'Найдите «phone» на shop.local.'),
    (_s, line, r) => r.ok && curled(line) && out(r).includes('<li>phone</li>')),
  lesson('xss', 'XSS', 'reflected XSS', 'curl "http://shop.local/search?q=<b>hi</b>"',
    t('Sayt kiritilgan matnni sahifaga AYNAN qaytarsa, hujumçi o\'z HTML yoki JavaScript kodini kiritadi (XSS). Natijada <b>hi</b> yozuvi sahifada tegi bilan chiqadi.', 'If a site echoes your input back EXACTLY, an attacker can inject their own HTML or JavaScript (XSS). The <b>hi</b> text then shows up in the page with its tags intact.', 'Если сайт возвращает ввод КАК ЕСТЬ, атакующий может внедрить свой HTML или JavaScript (XSS). Текст <b>hi</b> попадёт на страницу вместе с тегами.'),
    t('Brauzer boşqa foydalanuvçining seansini o\'g\'irlaydigan skriptni bajarib yuborişi mumkin.', 'A browser could run a script that steals another user\'s session.', 'Браузер может выполнить скрипт, крадущий сессию другого пользователя.'),
    t('shop.local qidiruviga <b>hi</b> yuboring va teglar o\'zgarmay qaytganini ko\'ring.', 'Send <b>hi</b> to the shop.local search and see the tags come back unchanged.', 'Отправьте <b>hi</b> в поиск shop.local и убедитесь, что теги вернулись без изменений.'),
    (_s, line, r) => r.ok && curled(line) && out(r).includes('Results for: <b>hi</b>'), { group: 'injection' }),
  lesson('sqlerror', "'", 'break the query', "curl \"http://shop.local/login?user=ann'&pass=x\"",
    t('Bitta tirnoq (\') ni qöşsangiz va sayt «SQL syntax error» desa — kiritilgan matn bevosita SQL so\'roviga yopişgan. Bu SQL injection ning birinçi belgisi.', 'Add a single quote (\') and if the site answers "SQL syntax error", your text is glued straight into an SQL query. That is the first sign of SQL injection.', 'Добавьте одинарную кавычку (\'), и если сайт отвечает «SQL syntax error», ваш текст вставлен прямо в SQL-запрос. Это первый признак SQL-инъекции.'),
    t('Pentestda zaiflikni qidirişda; himoyada — xato matni foydalanuvçiga körsatilmasligi kerak.', 'In a pentest to hunt for the flaw; in defence, error text must never reach the user.', 'В пентесте — чтобы искать уязвимость; в защите — текст ошибки не должен попадать к пользователю.'),
    t('login ga user=ann\' yuboring va xato xabarini ko\'ring.', "Send user=ann' to login and read the error.", "Отправьте user=ann' в login и прочитайте ошибку."),
    (_s, line, r) => r.ok && curled(line) && /user=ann'/.test(line) && out(r).includes('SQL syntax error'), { group: 'injection' }),
  lesson('sqlbypass', "--", 'skip the password check', "curl \"http://shop.local/login?user=ann'--&pass=x\"",
    t("-- SQL da izoh boşlanişi: qolgan hamma narsa e'tiborga olinmaydi. user=ann'-- deb yozsangiz, parol tekşiruvi so'rovdan «kesib tashlanadi» va siz parolsiz kirasiz.", "-- starts a comment in SQL: everything after it is ignored. With user=ann'-- the password check is cut out of the query and you walk in without a password.", "-- в SQL начинает комментарий: всё после него игнорируется. С user=ann'-- проверка пароля вырезается из запроса, и вы входите без пароля."),
    t('Aynan şunday xato minglab saytlarda ma\'lumotlar sızişiga olib kelgan.', 'This very mistake has led to data leaks on thousands of sites.', 'Именно такая ошибка приводила к утечкам данных на тысячах сайтов.'),
    t("Parolsiz ann sifatida kiring: user=ann'--", "Log in as ann without a password: user=ann'--", "Войдите как ann без пароля: user=ann'--"),
    (_s, line, r) => r.ok && curled(line) && out(r).includes('Welcome, ann!') && /--/.test(line), { group: 'injection' }),
  lesson('safexss', 'safe.local', 'escaping fixes XSS', 'curl "http://safe.local/search?q=<b>hi</b>"',
    t('Tuzatilgan sayt (safe.local) kiritilgan matnni «ekranlaydi»: < belgisi &lt; bölib qoladi va brauzer uni kod emas, oddiy matn deb körsatadi.', 'The fixed site (safe.local) "escapes" the input: < becomes &lt;, so the browser shows it as plain text instead of running it as code.', 'Исправленный сайт (safe.local) «экранирует» ввод: < превращается в &lt;, и браузер показывает его как текст, а не как код.'),
    t('Foydalanuvçi matnini sahifaga çiqarganda har doim ekranlang.', 'Always escape user text when printing it into a page.', 'Всегда экранируйте текст пользователя при выводе на страницу.'),
    t('Xuddi shu so\'rovni safe.local ga yuboring va farqni ko\'ring.', 'Send the same request to safe.local and spot the difference.', 'Отправьте тот же запрос на safe.local и найдите разницу.'),
    (_s, line, r) => r.ok && curled(line) && line.includes('safe.local') && out(r).includes('&lt;b&gt;hi&lt;/b&gt;'), { group: 'broken' }),
  lesson('safesql', '?', 'parameterised queries', "curl \"http://safe.local/login?user=ann'--&pass=x\"",
    t('Tuzatilgan sayt SQL ni «parametrli so\'rov» (prepared statement) bilan yuboradi: foydalanuvçi matni hech qaçon kod bölmaydi, faqat qiymat. Xuddi shu hujum endi ishlamaydi.', 'The fixed site uses a "parameterised query" (prepared statement): user text is only ever a value, never code. The same attack no longer works.', 'Исправленный сайт использует «параметризованный запрос» (prepared statement): текст пользователя всегда лишь значение, не код. Та же атака больше не работает.'),
    t('Bu SQL injection dan eng ishonçli himoya.', 'This is the most reliable defence against SQL injection.', 'Это самая надёжная защита от SQL-инъекций.'),
    t("Xuddi shu hujumni safe.local ga yuboring: kirişga ruxsat berilmasligi kerak.", 'Send the same attack to safe.local: it must not let you in.', 'Отправьте ту же атаку на safe.local: вход не должен состояться.'),
    (_s, line, r) => r.ok && curled(line) && line.includes('safe.local') && /user=ann'/.test(line) && out(r).includes('Login failed'), { group: 'broken' }),
  lesson('safeheaders', 'security headers', 'defensive headers', 'curl -I http://safe.local/',
    t('Xavfsiz sayt qöşimça sarlavhalar yuboradi: Content-Security-Policy (qaysi skriptga ruxsat), X-Frame-Options (sayt ramka ichida oçilmasin), Strict-Transport-Security (faqat HTTPS). Server versiyasi ham yashirilgan.', 'A hardened site sends extra headers: Content-Security-Policy (which scripts may run), X-Frame-Options (no framing) and Strict-Transport-Security (HTTPS only). The server version is hidden too.', 'Защищённый сайт отправляет дополнительные заголовки: Content-Security-Policy (какие скрипты можно), X-Frame-Options (без фреймов), Strict-Transport-Security (только HTTPS). Версия сервера тоже скрыта.'),
    t('Bir nechta qator sozlama — köp hujumga qarşi qöşimça qalqon.', 'A few lines of config are an extra shield against many attacks.', 'Несколько строк настройки — дополнительный щит от многих атак.'),
    t('safe.local sarlavhalarini oling va shop.local bilan solishtiring.', 'Fetch the headers of safe.local and compare with shop.local.', 'Получите заголовки safe.local и сравните с shop.local.'),
    (_s, line, r) => r.ok && /\s-I(\s|$)/.test(line) && line.includes('safe.local') && out(r).includes('Content-Security-Policy'), { group: 'broken' }),
  lesson('idor', 'IDOR', 'someone else\'s data', 'curl -H "Authorization: Bearer ann" http://shop.local/api/orders/3',
    t('-H sarlavha qöşadi. Bearer ann — «men ann man» tokeni. Agar sayt buyurtma egasini tekşirmasa, /orders/3 deb raqamni almaştirib BOŞQANING buyurtmasini körasiz. Bu — IDOR (Broken Access Control).', 'The -H flag adds a header. Bearer ann is the "I am ann" token. If the site never checks who owns the order, you can change the number in /orders/3 and read SOMEONE ELSE\'S order. That is IDOR (Broken Access Control).', 'Флаг -H добавляет заголовок. Bearer ann — токен «я ann». Если сайт не проверяет владельца заказа, можно менять номер в /orders/3 и читать ЧУЖОЙ заказ. Это IDOR (Broken Access Control).'),
    t('OWASP Top 10 dagi №1 xavf: ruxsat tekşirilmasligi.', 'The #1 risk of the OWASP Top 10: access that is not checked.', 'Риск №1 в OWASP Top 10: непроверяемый доступ.'),
    t('ann sifatida 3-buyurtmani oling (u boşqa odamniki).', "Fetch order 3 as ann (it belongs to someone else).", 'Получите заказ 3 от имени ann (он принадлежит другому человеку).'),
    (_s, line, r) => r.ok && curled(line) && /Bearer ann/.test(line) && out(r).includes('"owner":"bob"'), { group: 'broken' }),
  lesson('safeidor', '403', 'server-side check', 'curl -H "Authorization: Bearer ann" http://safe.local/api/orders/3',
    t('Tuzatilgan sayt har so\'rovda «bu buyurtma shu foydalanuvçiniki mi?» deb tekşiradi va yo\'q bölsa 403 Forbidden qaytaradi. Ruxsat DOIM serverda tekşiriladi.', 'The fixed site asks on every request "does this order belong to this user?" and answers 403 Forbidden if not. Access is ALWAYS checked on the server.', 'Исправленный сайт на каждый запрос проверяет «принадлежит ли заказ этому пользователю?» и отвечает 403 Forbidden, если нет. Доступ ВСЕГДА проверяют на сервере.'),
    t('Frontend yashirgani yetarli emas: har bir API şu tekşiruvga muhtoj.', 'Hiding things in the frontend is not enough: every API endpoint needs this check.', 'Скрыть что-то во фронтенде недостаточно: каждому API нужна эта проверка.'),
    t('safe.local da ann ning 3-buyurtmani olişga urinişi rad etilishini ko\'ring.', "See safe.local refuse ann's attempt to read order 3.", 'Убедитесь, что safe.local отказывает ann в заказе 3.'),
    (_s, line, r) => r.ok && curled(line) && line.includes('safe.local') && out(r).includes('forbidden'), { group: 'broken' }),
];

export const webChallenges: Challenge[] = [
  challenge('recon', 1, 150,
    t('Yashirin zaxira', 'The hidden backup', 'Скрытая резервная копия'),
    t('Do\'kon egasi eski zaxira nusxani saytda unutib qoldirgan va uni qidiruv robotlaridan yashirmoqçi bölgan.', 'The shop owner left an old backup on the site and tried to hide it from search robots.', 'Владелец магазина оставил на сайте старую резервную копию и пытался спрятать её от поисковых роботов.'),
    t('shop.local da yashirin sahifani toping va ichidagi tokenni yuboring: submit CT{...}', 'Find the hidden page on shop.local and send the token inside: submit CT{...}', 'Найдите скрытую страницу на shop.local и отправьте токен из неё: submit CT{...}'),
    [t('curl http://shop.local/robots.txt', 'curl http://shop.local/robots.txt', 'curl http://shop.local/robots.txt')],
    (_s, line) => line === 'submit CT{r0b0ts_l34k}'),
  challenge('bypass', 2, 250,
    t('Admin hisobi', 'The admin account', 'Аккаунт администратора'),
    t('Admin parolini hech kim bilmaydi, lekin login sahifasi SQL so\'roviga matnni bevosita yopiştiradi.', 'Nobody knows the admin password, but the login page glues text straight into an SQL query.', 'Пароль администратора никто не знает, но страница входа вклеивает текст прямо в SQL-запрос.'),
    t('shop.local da admin sifatida kiring va sahifadagi Secret tokenini yuboring: submit CT{...}', 'Log in to shop.local as admin and send the Secret token from the page: submit CT{...}', 'Войдите на shop.local как admin и отправьте токен Secret со страницы: submit CT{...}'),
    [t("user=admin'--", "user=admin'--", "user=admin'--")],
    (_s, line) => line === 'submit CT{sql_1nj3ct_0wn3d}'),
  challenge('otherorder', 3, 300,
    t('Boşqaning buyurtmasi', "Someone else's order", 'Чужой заказ'),
    t('Siz ann sifatida kirgansiz (token: ann). Buyurtmalar 1 dan 8 gacha raqamlangan; birining egasi admin va unda maxfiy izoh bor.', 'You are logged in as ann (token: ann). Orders are numbered 1 to 8; one belongs to admin and carries a secret note.', 'Вы вошли как ann (токен: ann). Заказы пронумерованы от 1 до 8; один принадлежит admin и содержит секретную заметку.'),
    t('Admin buyurtmasini toping va izohidagi tokenni yuboring: submit CT{...}', "Find admin's order and send the token in its note: submit CT{...}", 'Найдите заказ admin и отправьте токен из заметки: submit CT{...}'),
    [t('for i in 1 2 3 4 5 6 7 8; do curl -H "Authorization: Bearer ann" http://shop.local/api/orders/$i; done', 'for i in 1 2 3 4 5 6 7 8; do curl -H "Authorization: Bearer ann" http://shop.local/api/orders/$i; done', 'for i in 1 2 3 4 5 6 7 8; do curl -H "Authorization: Bearer ann" http://shop.local/api/orders/$i; done')],
    (_s, line) => line === 'submit CT{1d0r_f0und}'),
];

export const webPlayground: Tree = { 'readme.txt': 'Web lab: curl http://shop.local (vulnerable) and http://safe.local (fixed). Nothing leaves this sandbox. Type help.\n' };
