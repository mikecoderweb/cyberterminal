// Tarmoq asoslari: IP, DNS va portlar (Linux buyruqlari, hammasi simulyatsiya)
import type { Tree } from '../terminal/fs';
import type { Challenge, Check, Group, Lesson, Text } from './recruit';

const t = (uz: string, en: string, ru: string): Text => ({ uz, en, ru });
const lesson = (id: string, command: string, full: string, syntax: string, what: Text, when: Text, task: Text, check: Check, group?: Group): Lesson =>
  ({ id, command, full, syntax, what, when, task, setup: {}, check, group });
const challenge = (id: string, difficulty: 1 | 2 | 3, points: number, title: Text, story: Text, task: Text, hints: Text[], flag: string): Challenge =>
  ({ id, difficulty, points, title, story, task, setup: {}, hints, check: (_s, line) => line === `submit ${flag}` });
const shows = (command: RegExp, expected?: RegExp): Check => (_s, line, r) => r.ok && command.test(line.trim()) && (!expected || expected.test(r.output));

export const netbasicsPlayground: Tree = { 'readme.txt': 'Try: ip a, ping target.local, dig google.com, ss -tuln\n' };

export const netbasicsLessons: Lesson[] = [
  lesson('myip', 'ip a', 'show addresses', 'ip a',
    t('IP manzil — kompyuterning tarmoqdagi uy manzili. ip a şu manzillarni körsatadi.', 'An IP address is a computer\'s home address on the network. ip a shows yours.', 'IP-адрес — это адрес компьютера в сети. ip a показывает ваши адреса.'),
    t('«Mening manzilim qanaqa?» degan savolga birinçi javob.', 'The first answer to "what is my address?".', 'Первый ответ на вопрос «какой у меня адрес?».'),
    t('Öz IP manzilingizni köring.', 'See your IP address.', 'Посмотрите свой IP-адрес.'), shows(/^ip\s+a(ddr)?$/, /inet/)),
  lesson('reach', 'ping', 'is it alive', 'ping -c 2 host',
    t('ping boşqa kompyuterga «eşityapsanmi?» deb xabar yuboradi. Javob kelsa, aloqa bor.', 'ping asks another computer "can you hear me?". A reply means the connection works.', 'ping спрашивает другой компьютер «слышишь меня?». Ответ значит, что связь есть.'),
    t('Internet yoki server işlayotganini tekşirişda.', 'To check that the internet or a server is up.', 'Проверить, работает ли интернет или сервер.'),
    t('target.local ga ping yuboring.', 'Ping target.local.', 'Выполните ping target.local.'), shows(/^ping\s.*target\.local/, /10\.0\.0\.5/)),
  lesson('neighbors', 'arp -a', 'who is nearby', 'arp -a',
    t('Bir tarmoqdagi qöşni qurilmalarning IP va MAC manzillari.', 'IP and MAC addresses of the devices near you on the same network.', 'IP и MAC соседних устройств в вашей сети.'),
    t('Wi-Fi ga begona qurilma ulanganini sezişda.', 'To notice a stranger on your Wi-Fi.', 'Заметить чужое устройство в своём Wi-Fi.'),
    t('Qöşni qurilmalar röyxatini çiqaring.', 'List the neighbouring devices.', 'Выведите список соседних устройств.'), shows(/^arp\s+-a$/)),
  lesson('gateway', 'route', 'the way out', 'route',
    t('Marşrut jadvali: paketlar qaysi «eşik» (router) orqali internetga çiqadi.', 'The routing table: which "door" (router) packets use to reach the internet.', 'Таблица маршрутов: через какой «выход» (роутер) пакеты идут в интернет.'),
    t('Tarmoq bor, lekin internet yöq bölganda.', 'When the network works but the internet does not.', 'Когда сеть есть, а интернета нет.'),
    t('Marşrut jadvalini köring.', 'Show the routing table.', 'Покажите таблицу маршрутов.'), shows(/^route$/)),

  lesson('dig', 'dig', 'ask DNS', 'dig name +short',
    t('DNS — internetning telefon kitobi: sayt nomini IP manzilga aylantiradi.', 'DNS is the internet\'s phone book: it turns a name into an IP address.', 'DNS — телефонная книга интернета: превращает имя в IP-адрес.'),
    t('Sayt oçilmasa, nom töğri manzilga boryaptimi tekşiriş.', 'When a site fails, to check the name points to the right place.', 'Если сайт не открывается — проверить, куда ведёт имя.'),
    t('target.local ning IP manzilini dig +short bilan toping.', 'Find the IP of target.local with dig +short.', 'Найдите IP target.local через dig +short.'), shows(/^dig\s.*target\.local/, /10\.0\.0\.5/), 'dns'),
  lesson('lookup', 'nslookup', 'name lookup', 'nslookup name',
    t('DNS dan söraşning yana bir usuli, Windows da ham bor.', 'Another way to query DNS, available on Windows too.', 'Ещё один способ спросить DNS, есть и в Windows.'),
    t('Istalgan kompyuterda tez tekşiriş uçun.', 'A quick check on any computer.', 'Быстрая проверка на любом компьютере.'),
    t('google.com manzilini nslookup bilan toping.', 'Find the address of google.com with nslookup.', 'Найдите адрес google.com через nslookup.'), shows(/^nslookup\s+google\.com$/, /142\.250/), 'dns'),
  lesson('trace', 'traceroute', 'follow the path', 'traceroute host',
    t('Paket manzilga yetguça qaysi routerlardan ötişini körsatadi.', 'Shows every router a packet passes on its way.', 'Показывает все роутеры на пути пакета.'),
    t('Aloqa qaysi nuqtada sekinlaşayotganini topişda.', 'To find where the connection slows down.', 'Найти, где связь тормозит.'),
    t('target.local gaça bölgan yölni köring.', 'Trace the route to target.local.', 'Проследите путь до target.local.'), shows(/^traceroute\s+target\.local$/), 'dns'),

  lesson('listen', 'ss -tuln', 'open ports', 'ss -tuln',
    t('Port — kompyuterdagi raqamli eşik. ss qaysi eşiklar oçiqligini körsatadi.', 'A port is a numbered door on a computer. ss shows which doors are open.', 'Порт — пронумерованная дверь компьютера. ss показывает открытые.'),
    t('Keraksiz yoki şubhali oçiq portni topişda.', 'To find an unnecessary or suspicious open port.', 'Найти лишний или подозрительный открытый порт.'),
    t('Oçiq portlar röyxatini çiqaring.', 'List the open ports.', 'Выведите список открытых портов.'), shows(/^ss\s+-\w*l\w*$/, /LISTEN/), 'ports'),
  lesson('probe', 'nc -zv', 'knock on a port', 'nc -zv host port',
    t('Boşqa kompyuterdagi bitta port oçiq-yopiqligini tekşiradi.', 'Checks whether one port on another computer is open.', 'Проверяет, открыт ли один порт на другом компьютере.'),
    t('Sayt (80) yoki SSH (22) javob berayotganini bilişda.', 'To see whether web (80) or SSH (22) answers.', 'Узнать, отвечает ли веб (80) или SSH (22).'),
    t('target.local ning 80-portini tekşiring.', 'Check port 80 on target.local.', 'Проверьте порт 80 на target.local.'), shows(/^nc\s+-\w*z\w*\s+target\.local\s+80$/), 'ports'),
  lesson('fetch', 'curl', 'talk to a website', 'curl http://host',
    t('Brauzersiz sahifani söraydi va javobini terminalda körsatadi.', 'Requests a page without a browser and prints the reply.', 'Запрашивает страницу без браузера и печатает ответ.'),
    t('Server va API javobini tekşirişda.', 'To test what a server or API returns.', 'Проверить ответ сервера или API.'),
    t('http://target.local sahifasini oling.', 'Fetch http://target.local.', 'Получите страницу http://target.local.'), shows(/^curl\s.*target\.local/), 'ports'),
];

export const netbasicsChallenges: Challenge[] = [
  challenge('online', 1, 50, t('Server qayerda?', 'Where is the server?', 'Где сервер?'),
    t('Jamoa target.local serverining IP manzilini yöqotib qöydi.', 'The team lost the IP address of target.local.', 'Команда потеряла IP-адрес сервера target.local.'),
    t('IP manzilni toping va submit CT{manzil} deb yuboring.', 'Find the IP and send submit CT{address}.', 'Найдите IP и отправьте submit CT{адрес}.'),
    [t('ping javobida manzil körinadi.', 'The ping reply shows the address.', 'Адрес виден в ответе ping.')], 'CT{10.0.0.5}'),
  challenge('resolve', 2, 75, t('DNS tergovi', 'DNS detective', 'DNS-расследование'),
    t('Logda faqat nom bor: google.com. Firewall esa IP manzil söraydi.', 'The log only has a name, google.com, but the firewall needs an IP.', 'В логе только имя google.com, а файрволу нужен IP.'),
    t('google.com IP manzilini toping: submit CT{manzil}.', 'Find the IP of google.com: submit CT{address}.', 'Найдите IP google.com: submit CT{адрес}.'),
    [t('dig google.com +short', 'dig google.com +short', 'dig google.com +short')], 'CT{142.250.74.46}'),
  challenge('backdoor', 2, 100, t('Yaşirin eşik', 'The back door', 'Чёрный ход'),
    t('Serverda kimdir şubhali port oçib qöygan.', 'Someone has opened a suspicious port on the server.', 'Кто-то открыл на сервере подозрительный порт.'),
    t('Şubhali port raqamini toping: submit CT{raqam}.', 'Find the suspicious port number: submit CT{number}.', 'Найдите номер порта: submit CT{номер}.'),
    [t('ss -tuln röyxatida odatiy bölmagan raqamni qidiring.', 'Look for an unusual number in ss -tuln.', 'Ищите необычный номер в ss -tuln.')], 'CT{4444}'),
];
