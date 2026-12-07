// SQL yo'nalishi: sqlite3 bilan so'rovlar, birlashtirish va jadvallarni o'zgartirish
import type { Tree } from '../terminal/fs';
import { readDb, sqlFolder, table, type Db } from '../terminal/sql';
import type { Shell } from '../terminal/shell';
import type { Challenge, Check, Lesson, Text } from './recruit';

const t = (uz: string, en: string, ru: string): Text => ({ uz, en, ru });

const lesson = (
  id: string, command: string, full: string, syntax: string, what: Text, when: Text, task: Text,
  setup: Tree, check: Check, extra: Pick<Lesson, 'group'> = {},
): Lesson => ({ id, command, full, syntax, what, when, task, setup, check, ...extra });

const shop: Db = {
  tables: {
    users: table(['id', 'name', 'city', 'age', 'email'], [
      [1, 'Ali', 'Tashkent', 25, 'ali@mail.uz'], [2, 'Vali', 'Samarkand', 31, 'vali@mail.uz'], [3, 'Dilnoza', 'Tashkent', 22, 'dilnoza@mail.uz'],
      [4, 'Zara', 'Bukhara', 40, 'zara@mail.uz'], [5, 'Jasur', 'Samarkand', 28, 'jasur@mail.uz'], [6, 'Malika', 'Tashkent', 35, 'malika@mail.uz'],
    ]),
    orders: table(['id', 'user_id', 'item', 'total'], [
      [1, 1, 'laptop', 900], [2, 1, 'mouse', 25], [3, 3, 'phone', 600], [4, 5, 'book', 15], [5, 3, 'cable', 10], [6, 6, 'monitor', 300],
    ]),
  },
};
const lab = (files: Tree = {}) => sqlFolder({ 'shop.db': shop }, files);

const ask = (line: string) => /^sqlite3\s/.test(line.trim());
const has = (line: string, pattern: RegExp) => ask(line) && pattern.test(line);
const rowsOf = (out: string) => out.trim().split('\n').filter(Boolean);
const dbOf = (shell: Shell) => readDb(shell, 'shop.db');

export const sqlLessons: Lesson[] = [
  lesson('tables', '.tables', 'list tables', 'sqlite3 shop.db ".tables"',
    t('sqlite3 — fayldagi ma\'lumotlar bazasini ochuvçi dastur. .tables baza ichidagi jadvallarni körsatadi; .schema jadval ustunlarini aytadi.', 'sqlite3 opens a database stored in a file. .tables lists the tables inside; .schema shows the columns of a table.', 'sqlite3 открывает базу данных из файла. .tables показывает таблицы внутри; .schema — столбцы таблицы.'),
    t('Notanish bazaga kirganda birinçi savol: «unda nima bor?»', 'The first question on an unfamiliar database: "what is in here?"', 'Первый вопрос к незнакомой базе: «что в ней есть?»'),
    t('shop.db dagi jadvallar röyxatini çiqaring.', 'List the tables in shop.db.', 'Выведите список таблиц в shop.db.'),
    lab(), (_s, line, r) => r.ok && has(line, /shop\.db/) && line.includes('.tables') && r.output.includes('users') && r.output.includes('orders')),
  lesson('select', 'SELECT *', 'read all rows', 'SELECT * FROM users;',
    t('SELECT — jadvaldan ma\'lumot o\'qiydi. * hamma ustun degani, FROM esa qaysi jadval ekanini aytadi. Buyruq nuqta-vergul bilan tugaydi.', 'SELECT reads data from a table. * means every column and FROM names the table. A statement ends with a semicolon.', 'SELECT читает данные из таблицы. * — все столбцы, FROM — какая таблица. Команда заканчивается точкой с запятой.'),
    t('Jadvalda nima borligini tezda körişda.', 'To quickly look at what a table holds.', 'Чтобы быстро посмотреть, что лежит в таблице.'),
    t('users jadvalidagi hamma qatorlarni körsating.', 'Show every row of the users table.', 'Покажите все строки таблицы users.'),
    lab(), (_s, line, r) => r.ok && has(line, /select\s+\*\s+from\s+users/i) && rowsOf(r.output).length === 6),
  lesson('columns', 'SELECT col', 'pick columns', 'SELECT name, city FROM users;',
    t('Yulduzça o\'rniga kerakli ustunlarni vergul bilan yozing: natija qisqa va aniq bölali.', 'Instead of the star list the columns you need, separated by commas: the result is short and focused.', 'Вместо звёздочки перечислите нужные столбцы через запятую: результат будет коротким и точным.'),
    t('Ortiqça (masalan, email) ma\'lumotni körsatmaslik uçun.', 'To avoid showing extra data such as emails.', 'Чтобы не показывать лишние данные, например email.'),
    t('Faqat name va city ustunlarini körsating.', 'Show only the name and city columns.', 'Покажите только столбцы name и city.'),
    lab(), (_s, line, r) => r.ok && has(line, /select\s+name\s*,\s*city\s+from\s+users/i) && rowsOf(r.output).length === 6 && r.output.split('\n')[0].split('|').length === 2),
  lesson('where', 'WHERE', 'filter rows', "SELECT * FROM users WHERE city = 'Tashkent';",
    t('WHERE shartga mos qatorlarnigina qoldiradi. Matnlar bir tirnoqda yoziladi: \'Tashkent\'.', 'WHERE keeps only the rows that match a condition. Text goes in single quotes: \'Tashkent\'.', 'WHERE оставляет только подходящие строки. Текст пишется в одинарных кавычках: \'Tashkent\'.'),
    t('Minglab qator içidan keraklisini ajratişda.', 'To pick the relevant rows out of thousands.', 'Чтобы выбрать нужные строки из тысяч.'),
    t('Toshkentlik foydalanuvçilarni toping.', 'Find the users from Tashkent.', 'Найдите пользователей из Tashkent.'),
    lab(), (_s, line, r) => r.ok && has(line, /where\s+city\s*=\s*'Tashkent'/i) && rowsOf(r.output).length === 3),
  lesson('order', 'ORDER BY', 'sort', 'SELECT name, age FROM users ORDER BY age DESC;',
    t('ORDER BY natijani tartiblaydi. DESC — kattadan kiçikka, ASC (odatiy) — kiçikdan kattaga. LIMIT qatorlar sonini cheklaydi.', 'ORDER BY sorts the result. DESC runs from large to small, ASC (the default) from small to large. LIMIT caps the number of rows.', 'ORDER BY сортирует результат. DESC — от большего к меньшему, ASC (по умолчанию) — наоборот. LIMIT ограничивает число строк.'),
    t('«Eng katta», «eng yangi», «top-3» kabi savollarga javob berişda.', 'To answer "biggest", "newest" or "top 3" questions.', 'Чтобы отвечать на вопросы «самый большой», «самый новый», «топ-3».'),
    t('Eng katta yoşdagi 2 ta foydalanuvçining name va age sini körsating.', 'Show the name and age of the 2 oldest users.', 'Покажите name и age двух самых старших пользователей.'),
    lab(), (_s, line, r) => r.ok && has(line, /order\s+by\s+age\s+desc/i) && /limit\s+2/i.test(line) && rowsOf(r.output).length === 2 && r.output.startsWith('Zara|40')),
  lesson('like', 'LIKE', 'pattern search', "SELECT * FROM users WHERE email LIKE '%@mail.uz';",
    t('LIKE qisman moslikni qidiradi: % — istalgan matn, _ — bitta belgi. Katta-kiçik harf farq qilmaydi.', 'LIKE matches part of a text: % is any text, _ is one character. Case does not matter.', 'LIKE ищет частичное совпадение: % — любой текст, _ — один символ. Регистр не важен.'),
    t('Ismning boşlanişi yoki email domeni bo\'yiça qidirişda.', 'To search by the start of a name or an email domain.', 'Чтобы искать по началу имени или домену почты.'),
    t('Ismi «M» harfi bilan boşlanuvçi foydalanuvçini toping.', 'Find the user whose name starts with "M".', 'Найдите пользователя, имя которого начинается с «M».'),
    lab(), (_s, line, r) => r.ok && has(line, /like\s+'m%'/i) && rowsOf(r.output).length === 1 && r.output.includes('Malika'), { group: 'queries' }),
  lesson('logic', 'AND / OR / IN', 'combine conditions', "SELECT * FROM users WHERE city IN ('Tashkent', 'Samarkand') AND age > 25;",
    t('AND — ikkala shart, OR — birortasi, IN (...) — ro\'yxatdagi qiymatlardan biri. Murakkab shartlar qavs bilan guruhlanadi.', 'AND needs both conditions, OR either one, IN (...) any value of a list. Group complex conditions with parentheses.', 'AND — оба условия, OR — любое из них, IN (...) — любое значение из списка. Сложные условия группируют скобками.'),
    t('Bir nechta mezon bilan aniq tanlov qilişda.', 'To make a precise selection with several criteria.', 'Чтобы точно выбирать по нескольким критериям.'),
    t('Toshkent yoki Samarqanddagi, 25 dan katta yoşdagilarni toping.', 'Find users from Tashkent or Samarkand who are older than 25.', 'Найдите пользователей из Tashkent или Samarkand старше 25.'),
    lab(), (_s, line, r) => r.ok && has(line, /\bin\s*\(/i) && /\band\b/i.test(line) && /age\s*>\s*25/.test(line) && rowsOf(r.output).length === 3, { group: 'queries' }),
  lesson('count', 'COUNT', 'count rows', 'SELECT COUNT(*) FROM users WHERE age > 30;',
    t('COUNT(*) qatorlarni sanaydi. SUM, AVG, MIN, MAX esa raqamlar yig\'indisi, o\'rtachasi, eng kiçigi va eng kattasini beradi.', 'COUNT(*) counts rows. SUM, AVG, MIN and MAX give the total, average, smallest and largest of a number column.', 'COUNT(*) считает строки. SUM, AVG, MIN и MAX дают сумму, среднее, минимум и максимум числового столбца.'),
    t('Hisobot va statistika uçun: nechta, qancha, o\'rtaça qancha.', 'For reports and statistics: how many, how much, what average.', 'Для отчётов и статистики: сколько, на какую сумму, какое среднее.'),
    t('30 yoşdan katta foydalanuvçilar sonini aniqlang.', 'Count the users older than 30.', 'Посчитайте пользователей старше 30.'),
    lab(), (_s, line, r) => r.ok && has(line, /count\s*\(/i) && r.output.trim() === '3', { group: 'queries' }),
  lesson('sum', 'SUM', 'total and average', 'SELECT SUM(total), AVG(total) FROM orders;',
    t('Jami yig\'indi va o\'rtacha qiymat jadvalning raqamli ustunidan hisoblanadi.', 'Totals and averages are computed from a numeric column of a table.', 'Сумма и среднее считаются по числовому столбцу таблицы.'),
    t('Savdo, xarajat yoki ball kabi miqdorlarni jamlaşda.', 'To total amounts such as sales, costs or scores.', 'Чтобы подвести итог по суммам: продажи, расходы, баллы.'),
    t('Hamma buyurtmalarning jami summasini toping.', 'Find the total amount of all orders.', 'Найдите общую сумму всех заказов.'),
    lab(), (_s, line, r) => r.ok && has(line, /sum\s*\(\s*total\s*\)/i) && r.output.includes('1850'), { group: 'queries' }),
  lesson('group', 'GROUP BY', 'summaries per group', 'SELECT city, COUNT(*) FROM users GROUP BY city;',
    t('GROUP BY qatorlarni guruhlarga böladi va har bir guruh uçun alohida hisob beradi.', 'GROUP BY splits rows into groups and gives a separate calculation for each group.', 'GROUP BY делит строки на группы и считает отдельно для каждой.'),
    t('«Har bir shahar uçun nechta», «har bir mijoz uçun qancha» savollarida.', 'For "how many per city" or "how much per customer" questions.', 'Для вопросов «сколько в каждом городе», «сколько на каждого клиента».'),
    t('Har bir shahar uçun foydalanuvçilar sonini körsating.', 'Show the number of users per city.', 'Покажите число пользователей по каждому городу.'),
    lab(), (_s, line, r) => r.ok && has(line, /group\s+by\s+city/i) && rowsOf(r.output).length === 3 && r.output.includes('Tashkent|3'), { group: 'queries' }),
  lesson('join', 'JOIN', 'combine tables', 'SELECT users.name, orders.item FROM users JOIN orders ON users.id = orders.user_id;',
    t('JOIN ikki jadvalni umumiy ustun bo\'yiça birlashtiradi: orders.user_id — users.id ga ishora qiladi. Natijada «kim nima sotib oldi» ko\'rinadi.', 'JOIN combines two tables on a shared column: orders.user_id points to users.id. The result shows who bought what.', 'JOIN объединяет две таблицы по общему столбцу: orders.user_id указывает на users.id. Получается «кто что купил».'),
    t('Ma\'lumot bir necha jadvalga bölingan bölsa (bu doim şundoq).', 'Whenever data is split across tables, which is always.', 'Всякий раз, когда данные разнесены по таблицам, то есть всегда.'),
    t('Har bir buyurtma uçun mijoz ismi va mahsulotni (name, item) körsating.', 'Show the customer name and item (name, item) for every order.', 'Покажите для каждого заказа имя клиента и товар (name, item).'),
    lab(), (_s, line, r) => r.ok && has(line, /join\s+orders\s+on/i) && rowsOf(r.output).length === 6 && r.output.includes('Ali|laptop'), { group: 'tables' }),
  lesson('insert', 'INSERT', 'add a row', "INSERT INTO users VALUES (7, 'Bek', 'Khiva', 19, 'bek@mail.uz');",
    t('INSERT INTO jadvalga yangi qator qöşadi. VALUES ichida qiymatlar ustunlar tartibida yoziladi.', 'INSERT INTO adds a new row to a table. The values inside VALUES follow the column order.', 'INSERT INTO добавляет в таблицу новую строку. Значения в VALUES идут в порядке столбцов.'),
    t('Yangi foydalanuvçi, buyurtma yoki yozuv saqlanganda.', 'When a new user, order or record is saved.', 'Когда сохраняется новый пользователь, заказ или запись.'),
    t('id=7, Bek, Khiva, 19 yoşli yangi foydalanuvçi qöşing (email: bek@mail.uz).', 'Add a new user: id 7, Bek, Khiva, age 19, email bek@mail.uz.', 'Добавьте пользователя: id 7, Bek, Khiva, 19 лет, email bek@mail.uz.'),
    lab(), (s) => !!dbOf(s)?.tables.users.rows.some((r) => r[0] === 7 && r[1] === 'Bek' && r[2] === 'Khiva' && r[3] === 19), { group: 'tables' }),
  lesson('update', 'UPDATE', 'change rows', "UPDATE users SET city = 'Tashkent' WHERE name = 'Vali';",
    t('UPDATE mavjud qatorlarni o\'zgartiradi. WHERE ni unutmang: usiz jadvaldagi HAMMA qator özgaradi!', 'UPDATE changes existing rows. Never forget WHERE: without it EVERY row of the table changes!', 'UPDATE изменяет существующие строки. Не забывайте WHERE: без него изменятся ВСЕ строки таблицы!'),
    t('Manzil, narx yoki holatni yangilaşda.', 'To update an address, price or status.', 'Чтобы обновить адрес, цену или статус.'),
    t('Vali ning shahrini Toshkentga (Tashkent) özgartiring.', 'Change the city of Vali to Tashkent.', 'Измените город пользователя Vali на Tashkent.'),
    lab(), (s) => { const rows = dbOf(s)?.tables.users.rows ?? []; return rows.find((r) => r[1] === 'Vali')?.[2] === 'Tashkent' && rows.filter((r) => r[2] === 'Tashkent').length === 4; }, { group: 'tables' }),
  lesson('delete', 'DELETE', 'remove rows', "DELETE FROM orders WHERE total < 20;",
    t('DELETE FROM shartga mos qatorlarni öçiradi. UPDATE kabi, WHERE siz hamma qatorni öçirib yuboradi.', 'DELETE FROM removes the rows that match. Like UPDATE, without WHERE it wipes every row.', 'DELETE FROM удаляет подходящие строки. Как и UPDATE, без WHERE удалит все строки.'),
    t('Eskirgan yoki xato yozuvlarni tozalaşda.', 'To clean out outdated or wrong records.', 'Чтобы убрать устаревшие или ошибочные записи.'),
    t('Summasi 20 dan kam bölgan buyurtmalarni öçiring.', 'Delete the orders worth less than 20.', 'Удалите заказы на сумму меньше 20.'),
    lab(), (s) => { const rows = dbOf(s)?.tables.orders.rows ?? []; return rows.length === 4 && rows.every((r) => Number(r[3]) >= 20); }, { group: 'tables' }),
  lesson('create', 'CREATE TABLE', 'new table', 'CREATE TABLE tags (id INTEGER, label TEXT);',
    t('CREATE TABLE yangi jadval yaratadi: ustun nomlari va turlari (INTEGER, TEXT) sanaladi.', 'CREATE TABLE makes a new table: you list column names and types (INTEGER, TEXT).', 'CREATE TABLE создаёт новую таблицу: перечисляются имена и типы столбцов (INTEGER, TEXT).'),
    t('Yangi turdagi ma\'lumot saqlaş kerak bölganda.', 'When you need to store a new kind of data.', 'Когда нужно хранить новый вид данных.'),
    t('products jadvalini yarating: id (INTEGER), title (TEXT), price (INTEGER).', 'Create a table products with id (INTEGER), title (TEXT) and price (INTEGER).', 'Создайте таблицу products: id (INTEGER), title (TEXT), price (INTEGER).'),
    lab(), (s) => { const p = dbOf(s)?.tables.products; return !!p && p.columns.join() === 'id,title,price'; }, { group: 'tables' }),
];

const FLAG = { notes: 'CT{sql_l1ke_m4gic}', top: 'CT{dilnoza_wins}' };

const challenge = (id: string, difficulty: 1 | 2 | 3, points: number, title: Text, story: Text, task: Text, setup: Tree, hints: Text[], check: Check): Challenge => ({
  id, difficulty, points, title, story, task, setup, hints, check,
});

export const sqlChallenges: Challenge[] = [
  challenge('notes', 1, 150,
    t('Yashirin yozuv', 'The hidden note', 'Скрытая запись'),
    t('notes.db dagi jadvalda yüzlab oddiy yozuv bor, ularning birida esa flag yashiringan.', 'The table in notes.db holds hundreds of boring notes, and one of them hides a flag.', 'В таблице notes.db сотни скучных записей, и в одной спрятан флаг.'),
    t('Ichida «CT{» bor yozuvni LIKE bilan toping va flagni submit CT{...} bilan yuboring.', 'Find the note containing "CT{" with LIKE and send the flag with submit CT{...}.', 'Найдите запись с «CT{» через LIKE и отправьте флаг через submit CT{...}.'),
    sqlFolder({ 'notes.db': { tables: { notes: table(['id', 'body'], [[1, 'buy milk'], [2, 'call mom'], [3, `remember: ${FLAG.notes}`], [4, 'dentist at 5'], [5, 'gym on friday']]) } } }),
    [t("sqlite3 notes.db \"SELECT * FROM notes WHERE body LIKE '%CT{%';\"", "sqlite3 notes.db \"SELECT * FROM notes WHERE body LIKE '%CT{%';\"", "sqlite3 notes.db \"SELECT * FROM notes WHERE body LIKE '%CT{%';\"")],
    (_s, line) => line === `submit ${FLAG.notes}`),
  challenge('topspender', 2, 250,
    t('Eng yaxşi mijoz', 'The best customer', 'Лучший клиент'),
    t('Direktor bilmoqchi: kim eng ko\'p pul sarflagan? Javob flag ichida bölali: CT{ism_wins} (ism kiçik harflarda).', 'The director wants to know who spent the most. The answer forms the flag: CT{name_wins} with the name in lower case.', 'Директор хочет знать, кто потратил больше всех. Ответ — флаг: CT{имя_wins}, имя строчными буквами.'),
    t('JOIN, GROUP BY va SUM bilan eng ko\'p sarflagan mijozni toping, keyin flagni yuboring.', 'Use JOIN, GROUP BY and SUM to find the biggest spender, then send the flag.', 'С помощью JOIN, GROUP BY и SUM найдите самого щедрого клиента и отправьте флаг.'),
    lab(),
    [t('JOIN orders ON users.id = orders.user_id', 'JOIN orders ON users.id = orders.user_id', 'JOIN orders ON users.id = orders.user_id'), t('GROUP BY users.name ORDER BY SUM(orders.total) DESC LIMIT 1', 'GROUP BY users.name ORDER BY SUM(orders.total) DESC LIMIT 1', 'GROUP BY users.name ORDER BY SUM(orders.total) DESC LIMIT 1')],
    (_s, line) => line === `submit ${FLAG.top}`),
  challenge('spam', 3, 300,
    t('Spamdan tozalaş', 'Spam cleanup', 'Чистка от спама'),
    t('Ro\'yxatdan o\'tgan «foydalanuvçilar» orasida spam botlar bor: ularning emaili @spam.test bilan tugaydi.', 'Spam bots signed up as users: their emails end with @spam.test.', 'Среди зарегистрированных «пользователей» есть спам-боты: их email заканчивается на @spam.test.'),
    t('Hamma spam foydalanuvçilarni öçiring, haqiqiylariga tegmang. Ular buyurtmalari ham bo\'lsa — avval buyurtmalarni öçiring.', 'Delete every spam user and leave the real ones. If they have orders, delete those first.', 'Удалите всех спам-пользователей, настоящих не трогайте. Если у них есть заказы — сначала удалите заказы.'),
    sqlFolder({
      'users.db': {
        tables: {
          users: table(['id', 'name', 'email'], [[1, 'Ali', 'ali@mail.uz'], [2, 'bot1', 'x1@spam.test'], [3, 'Dilnoza', 'dil@mail.uz'], [4, 'bot2', 'x2@spam.test'], [5, 'Bek', 'bek@spam.test.uz']]),
          orders: table(['id', 'user_id', 'total'], [[1, 1, 50], [2, 2, 999], [3, 4, 1], [4, 3, 70]]),
        },
      },
    }),
    [t("DELETE FROM orders WHERE user_id IN (SELECT id ...) — ichki so'rov yöq, shuning uchun id larni qo'lda kiriting: 2 va 4.", 'There are no subqueries here: delete the orders of user ids 2 and 4 by hand.', 'Подзапросов здесь нет: удалите заказы пользователей с id 2 и 4 вручную.'), t("DELETE FROM users WHERE email LIKE '%@spam.test'", "DELETE FROM users WHERE email LIKE '%@spam.test'", "DELETE FROM users WHERE email LIKE '%@spam.test'")],
    (s) => {
      const db = readDb(s, 'users.db');
      if (!db) return false;
      const users = db.tables.users.rows.map((r) => r[0]);
      return users.join() === '1,3,5' && db.tables.orders.rows.every((r) => users.includes(r[1] as number));
    }),
];

export const sqlPlayground: Tree = lab({ 'readme.txt': 'SQL practice: sqlite3 shop.db. Type help.\n' });
