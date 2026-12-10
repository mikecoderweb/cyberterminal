// npm va Node.js yo'nalishi (hammasi simulyatsiya)
import { installed, packageOf } from '../terminal/npm';
import type { Tree } from '../terminal/fs';
import type { Challenge, Check, Group, Lesson, Text } from './recruit';

const t = (uz: string, en: string, ru: string): Text => ({ uz, en, ru });
const lesson = (id: string, command: string, full: string, syntax: string, what: Text, when: Text, task: Text, setup: Tree, check: Check, group?: Group): Lesson =>
  ({ id, command, full, syntax, what, when, task, setup, check, group });
const pkg = (extra: object = {}): string => `${JSON.stringify({ name: 'app', version: '1.0.0', ...extra }, null, 2)}\n`;
const ran = (command: RegExp, expected?: RegExp): Check => (_s, line, r) => r.ok && command.test(line.trim()) && (!expected || expected.test(r.output));
const dependency = (s: Parameters<Check>[0], name: string) => packageOf(s)?.dependencies?.[name];

export const npmPlayground: Tree = { 'app.js': "console.log('Salom, Node!')\n", 'package.json': pkg({ scripts: { start: 'node app.js' } }) };

export const npmLessons: Lesson[] = [
  lesson('version', 'node -v', 'check Node.js', 'node -v',
    t('Node.js — JavaScript ni brauzersiz işlatadigan dastur. -v versiyasini aytadi.', 'Node.js runs JavaScript outside the browser. -v prints its version.', 'Node.js запускает JavaScript вне браузера. -v показывает версию.'),
    t('Örnatilganini tekşirişda.', 'To check it is installed.', 'Проверить, что он установлен.'),
    t('Node versiyasini köring.', 'Print the Node version.', 'Выведите версию Node.'), {}, ran(/^node\s+(-v|--version)$/, /v\d+/)),
  lesson('run', 'node file.js', 'run a script', 'node app.js',
    t('JavaScript faylini işga tuşiradi.', 'Runs a JavaScript file.', 'Запускает файл JavaScript.'),
    t('Yozgan kodingizni sinaşda.', 'To try the code you wrote.', 'Проверить написанный код.'),
    t('app.js ni işga tuşiring.', 'Run app.js.', 'Запустите app.js.'), { 'app.js': "console.log('Salom, Node!')\n" }, ran(/^node\s+app\.js$/, /Salom/)),
  lesson('init', 'npm init', 'start a project', 'npm init -y',
    t('package.json yaratadi: loyihaning pasporti. -y savollarsiz.', 'Creates package.json, the passport of your project. -y skips the questions.', 'Создаёт package.json — паспорт проекта. -y без вопросов.'),
    t('Har bir yangi loyihaning boşida.', 'At the start of every project.', 'В начале каждого проекта.'),
    t('Yangi loyiha yarating.', 'Create a new project.', 'Создайте новый проект.'), {}, (s) => !!packageOf(s)),

  lesson('install', 'npm install', 'add a library', 'npm install NAME',
    t('Tayyor kutubxonani yuklab, loyihaga qöşadi.', 'Downloads a library and adds it to the project.', 'Скачивает библиотеку и добавляет в проект.'),
    t('Hamma narsani noldan yozmaslik uçun.', 'So you do not write everything yourself.', 'Чтобы не писать всё с нуля.'),
    t('express kutubxonasini örnating.', 'Install express.', 'Установите express.'), { 'package.json': pkg() }, (s) => !!dependency(s, 'express') && installed(s, 'express'), 'packages'),
  lesson('devdep', 'npm install -D', 'developer tool', 'npm install -D NAME',
    t('Faqat dasturlaş paytida kerak bölgan vositani qöşadi.', 'Adds a tool needed only while developing.', 'Добавляет инструмент, нужный только при разработке.'),
    t('Test va avto-qayta yuklaş vositalari uçun.', 'For test and auto-reload tools.', 'Для тестов и автоперезагрузки.'),
    t('nodemon ni dev kutubxona sifatida örnating.', 'Install nodemon as a dev dependency.', 'Установите nodemon как dev-зависимость.'), { 'package.json': pkg() }, (s) => !!packageOf(s)?.devDependencies?.nodemon, 'packages'),
  lesson('all', 'npm install', 'install everything', 'npm install',
    t('Nomsiz yozilsa, package.json dagi hamma kutubxonani yuklaydi.', 'With no name it installs everything listed in package.json.', 'Без имени ставит всё из package.json.'),
    t('Loyihani GitHub dan yuklab olgandan keyin birinçi buyruq.', 'The first command after cloning a project.', 'Первая команда после клонирования проекта.'),
    t('Loyihaning hamma kutubxonalarini örnating.', 'Install all the project dependencies.', 'Установите все зависимости проекта.'), { 'package.json': pkg({ dependencies: { express: '^5.2.1', dayjs: '^1.11.19' } }) }, (s) => installed(s, 'express') && installed(s, 'dayjs'), 'packages'),
  lesson('list', 'npm list', 'what is installed', 'npm list',
    t('Loyihadagi kutubxonalar va versiyalari.', 'The libraries in the project and their versions.', 'Библиотеки проекта и их версии.'),
    t('Qaysi versiya turganini bilişda.', 'To see which version you have.', 'Узнать, какая версия стоит.'),
    t('Kutubxonalar röyxatini çiqaring.', 'List the packages.', 'Выведите список пакетов.'), { 'package.json': pkg({ dependencies: { axios: '^1.13.2' } }) }, ran(/^npm\s+(list|ls)$/, /axios/), 'packages'),
  lesson('uninstall', 'npm uninstall', 'remove a library', 'npm uninstall NAME',
    t('Keraksiz kutubxonani olib taşlaydi.', 'Removes a library you no longer need.', 'Удаляет ненужную библиотеку.'),
    t('Loyihani yengil va xavfsiz saqlaşda.', 'Keeping the project small and safe.', 'Чтобы проект был лёгким и безопасным.'),
    t('dayjs ni olib taşlang.', 'Remove dayjs.', 'Удалите dayjs.'), { 'package.json': pkg({ dependencies: { express: '^5.2.1', dayjs: '^1.11.19' } }) }, (s) => !dependency(s, 'dayjs') && !!dependency(s, 'express'), 'packages'),

  lesson('script', 'npm run', 'run a script', 'npm run NAME',
    t('package.json dagi qisqa nomli buyruqni bajaradi.', 'Runs a named command from package.json.', 'Выполняет команду из package.json по имени.'),
    t('Loyihani işga tuşiriş va yiğişda.', 'Starting and building a project.', 'Запуск и сборка проекта.'),
    t('hello skriptini işlating.', 'Run the hello script.', 'Запустите скрипт hello.'), { 'package.json': pkg({ scripts: { hello: 'echo Salom' } }) }, ran(/^npm\s+run\s+hello$/, /Salom/), 'scripts'),
  lesson('test', 'npm test', 'run tests', 'npm test',
    t('Loyiha testlarini işga tuşiradi.', 'Runs the project tests.', 'Запускает тесты проекта.'),
    t('Kodni yuborişdan oldin hammasi işlayotganini tekşiriş.', 'Checking everything works before you push.', 'Проверить, что всё работает, перед отправкой.'),
    t('Testlarni işga tuşiring.', 'Run the tests.', 'Запустите тесты.'), { 'package.json': pkg({ scripts: { test: 'echo All tests passed' } }) }, ran(/^npm\s+(run\s+)?test$/, /passed/), 'scripts'),
  lesson('audit', 'npm audit fix', 'fix vulnerabilities', 'npm audit | npm audit fix',
    t('audit zaif kutubxonalarni topadi, fix ularni xavfsiz versiyaga ötkazadi.', 'audit finds vulnerable libraries, fix upgrades them.', 'audit находит уязвимые библиотеки, fix обновляет их.'),
    t('Xaker eski kutubxonadan kirib kelmasligi uçun.', 'So attackers cannot get in through an old library.', 'Чтобы хакер не вошёл через старую библиотеку.'),
    t('Zaiflikni toping va tuzating.', 'Find the vulnerability and fix it.', 'Найдите уязвимость и исправьте.'), { 'package.json': pkg({ dependencies: { lodash: '^4.17.15' } }) }, (s, line) => /^npm\s+audit\s+fix$/.test(line.trim()) && dependency(s, 'lodash') === '^4.17.21', 'scripts'),
];

export const npmChallenges: Challenge[] = [
  {
    id: 'bootstrap', difficulty: 1, points: 50,
    title: t('Birinçi server', 'First server', 'Первый сервер'),
    story: t('Boş papkadan yangi veb-loyiha boşlanyapti.', 'A new web project starts from an empty folder.', 'Новый веб-проект начинается с пустой папки.'),
    task: t('Loyiha yarating va express örnating.', 'Create a project and install express.', 'Создайте проект и установите express.'),
    setup: {}, hints: [t('npm init -y, keyin npm install', 'npm init -y, then npm install', 'npm init -y, затем npm install')],
    check: (s) => !!dependency(s, 'express') && installed(s, 'express'),
  },
  {
    id: 'evil', difficulty: 2, points: 75,
    title: t('Zararli paket', 'The evil package', 'Вредный пакет'),
    story: t('Loyihaga parol öğirlaydigan paket kirib qolgan: nomi expresss (uçta s).', 'A password-stealing package slipped in: it is called expresss, with three s.', 'В проект попал пакет, ворующий пароли: expresss с тремя s.'),
    task: t('Soxta paketni olib taşlang, haqiqiy express qolsin.', 'Remove the fake package and keep the real express.', 'Удалите поддельный пакет, настоящий express оставьте.'),
    setup: { 'package.json': pkg({ dependencies: { express: '^5.2.1', expresss: '^1.0.0' } }) },
    hints: [t('npm list, keyin npm uninstall', 'npm list, then npm uninstall', 'npm list, затем npm uninstall')],
    check: (s) => !dependency(s, 'expresss') && !!dependency(s, 'express'),
  },
  {
    id: 'secret', difficulty: 2, points: 100,
    title: t('Yaşirin skript', 'The hidden script', 'Скрытый скрипт'),
    story: t('Oldingi dasturçi package.json ga maxfiy skript qoldirgan.', 'The previous developer left a secret script in package.json.', 'Прежний разработчик оставил секретный скрипт в package.json.'),
    task: t('Skriptni topib işlating va flagni yuboring.', 'Find the script, run it and submit the flag.', 'Найдите скрипт, запустите и отправьте флаг.'),
    setup: { 'package.json': pkg({ scripts: { start: 'node app.js', backup: 'echo CT{r34d_p4ck4g3_js0n}' } }) },
    hints: [t('npm run hamma skriptlarni körsatadi.', 'npm run lists every script.', 'npm run покажет все скрипты.')],
    check: (_s, line) => line === 'submit CT{r34d_p4ck4g3_js0n}',
  },
];
