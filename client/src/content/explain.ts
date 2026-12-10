import type { Text } from './recruit';

/** "Tushunmadim": buyruqni bo'laklarga bo'lib, har birini oddiy tilda tushuntiradi */
export type Part = { part: string; text: Text };

const t = (uz: string, en: string, ru: string): Text => ({ uz, en, ru });

const operators: Record<string, Text> = {
  '|': t('Quvur: çapdagi buyruq natijasini öngdagisiga uzatadi.', 'Pipe: sends the output of the left command to the right one.', 'Конвейер: передаёт вывод левой команды правой.'),
  '>': t('Natijani faylga yozadi (eskisi öçadi).', 'Writes the output into a file (replacing it).', 'Записывает вывод в файл (заменяя его).'),
  '>>': t('Natijani fayl oxiriga qöşadi.', 'Appends the output to the end of a file.', 'Дописывает вывод в конец файла.'),
  '&&': t('Oldingisi muvaffaqiyatli bölsa, keyingisi işlaydi.', 'Runs the next command only if the previous one worked.', 'Следующая команда выполнится, если предыдущая удалась.'),
  '||': t('Oldingisi xato bersa, keyingisi işlaydi.', 'Runs the next command only if the previous one failed.', 'Следующая команда выполнится, если предыдущая не удалась.'),
  ';': t('Ikki buyruqni ketma-ket bajaradi.', 'Runs one command after another.', 'Выполняет команды по очереди.'),
};

const words: Record<string, Text> = {
  sudo: t('Administrator huquqi bilan bajariş.', 'Run with administrator rights.', 'Выполнить с правами администратора.'),
  '.': t('Hozirgi papka.', 'The current folder.', 'Текущая папка.'),
  '..': t('Bir pogona yuqoridagi papka.', 'The folder one level up.', 'Папка уровнем выше.'),
  '~': t('Sizning uy papkangiz.', 'Your home folder.', 'Ваша домашняя папка.'),
  '^O': t('Ctrl va O tugmalari: faylni saqlaş.', 'Press Ctrl and O: save the file.', 'Ctrl+O: сохранить файл.'),
  '^X': t('Ctrl va X tugmalari: muharrirdan çiqiş.', 'Press Ctrl and X: leave the editor.', 'Ctrl+X: выйти из редактора.'),
  '<Esc>': t('Esc tugmasi: yoziş rejimidan çiqiş.', 'The Esc key: leave typing mode.', 'Клавиша Esc: выйти из режима ввода.'),
  ':wq': t('vim da saqlab çiqiş.', 'In vim: save and quit.', 'В vim: сохранить и выйти.'),
  exit: t('Çiqiş.', 'Leave the session.', 'Выйти.'),
};

/** Ko'p uchraydigan kalitlar: "buyruq kalit" */
const flags: Record<string, Text> = {
  'ls -a': t('Yaşirin fayllarni ham körsatadi.', 'Also show hidden files.', 'Показать и скрытые файлы.'),
  'ls -l': t('Batafsil röyxat: huquq, hajm, sana.', 'Long list: permissions, size, date.', 'Подробный список: права, размер, дата.'),
  'rm -r': t('Papkani içidagilari bilan öçiradi.', 'Delete a folder with its contents.', 'Удалить папку вместе с содержимым.'),
  'rm -f': t('Sörab ötirmasdan öçiradi.', 'Delete without asking.', 'Удалить без вопросов.'),
  'mkdir -p': t('Oradagi papkalarni ham yaratadi.', 'Also create parent folders.', 'Создать и родительские папки.'),
  'cp -r': t('Papkani töliq nusxalaydi.', 'Copy a whole folder.', 'Скопировать папку целиком.'),
  'grep -i': t('Katta-kiçik harfni farqlamaydi.', 'Ignore upper and lower case.', 'Не различать регистр.'),
  'grep -n': t('Qator raqamini ham körsatadi.', 'Show line numbers.', 'Показать номера строк.'),
  'grep -r': t('Hamma papka içidan qidiradi.', 'Search inside all folders.', 'Искать во всех папках.'),
  'grep -v': t('Mos KELMAGAN qatorlarni körsatadi.', 'Show lines that do NOT match.', 'Показать несовпадающие строки.'),
  'grep -c': t('Mos qatorlar sonini sanaydi.', 'Count the matching lines.', 'Посчитать совпадения.'),
  'grep -E': t('Kengaytirilgan regex işlatadi.', 'Use extended regular expressions.', 'Расширенные регулярные выражения.'),
  'grep -o': t('Qatorning faqat mos qismini çiqaradi.', 'Print only the matching part.', 'Выводить только совпавшую часть.'),
  'find -name': t('Fayl nomi böyiça qidiradi.', 'Search by file name.', 'Искать по имени файла.'),
  'uniq -c': t('Har bir qator neça marta kelganini sanaydi.', 'Count how often each line appears.', 'Посчитать повторы строк.'),
  'head -n': t('Neça qator körsatilişini belgilaydi.', 'How many lines to show.', 'Сколько строк показать.'),
  'tail -n': t('Neça qator körsatilişini belgilaydi.', 'How many lines to show.', 'Сколько строк показать.'),
  'ping -c': t('Neça marta signal yuboriş.', 'How many packets to send.', 'Сколько пакетов отправить.'),
  'tar -c': t('Yangi arxiv yaratadi.', 'Create an archive.', 'Создать архив.'),
  'tar -z': t('gzip bilan siqadi.', 'Compress with gzip.', 'Сжать gzip.'),
  'tar -f': t('Arxiv fayli nomi keyin keladi.', 'The archive file name follows.', 'Дальше идёт имя архива.'),
  'tar -x': t('Arxivni oçadi.', 'Extract an archive.', 'Распаковать архив.'),
  'zip -r': t('Papkani içidagilari bilan oladi.', 'Include the whole folder.', 'Взять папку целиком.'),
  'nmap -p': t('Qaysi portlarni tekşirişni belgilaydi.', 'Which ports to scan.', 'Какие порты сканировать.'),
  'nmap -sV': t('Portdagi dastur versiyasini aniqlaydi.', 'Detect service versions.', 'Определить версии служб.'),
  'nmap -O': t('Operatsion tizimni aniqlaydi.', 'Detect the operating system.', 'Определить операционную систему.'),
  'nmap -p-': t('Hamma 65535 portni tekşiradi.', 'Scan all 65535 ports.', 'Сканировать все порты.'),
  'docker -d': t('Fonda işga tuşiradi.', 'Run in the background.', 'Запустить в фоне.'),
  'docker -p': t('Portni ulaydi: tashqi:içki.', 'Publish a port: outside:inside.', 'Проброс порта: снаружи:внутри.'),
  'docker -a': t('Töxtaganlarini ham körsatadi.', 'Include stopped ones.', 'Показать и остановленные.'),
  'docker -it': t('Konteyner içida buyruq yozişga imkon beradi.', 'Interactive terminal inside the container.', 'Интерактивный терминал в контейнере.'),
  'docker -e': t('Özgaruvçi beradi.', 'Set an environment variable.', 'Задать переменную окружения.'),
  'docker -v': t('Papka yoki volume ulaydi.', 'Attach a volume.', 'Подключить том.'),
  'docker -t': t('Obrazga nom beradi.', 'Name the image.', 'Дать имя образу.'),
  'docker -f': t('Majburan bajaradi.', 'Force it.', 'Выполнить принудительно.'),
  'git -m': t('Commit izohi.', 'The commit message.', 'Сообщение коммита.'),
  'git -c': t('Yangi branch yaratib, unga ötadi.', 'Create a new branch and switch to it.', 'Создать ветку и перейти в неё.'),
};

const keywords: Record<string, Text> = {
  SELECT: t('Qaysi ustunlarni olişni aytadi.', 'Choose which columns to read.', 'Какие столбцы взять.'),
  '*': t('Hammasi.', 'Everything.', 'Всё.'),
  FROM: t('Qaysi jadvaldan.', 'From which table.', 'Из какой таблицы.'),
  WHERE: t('Şart: faqat mos qatorlar.', 'Condition: only matching rows.', 'Условие: только подходящие строки.'),
  ORDER: t('Tartiblaş (BY bilan).', 'Sort (with BY).', 'Сортировка (с BY).'),
  BY: t('Qaysi ustun böyiça.', 'By which column.', 'По какому столбцу.'),
  DESC: t('Kattadan kiçikka.', 'From largest to smallest.', 'По убыванию.'),
  LIMIT: t('Neça qator olinadi.', 'How many rows.', 'Сколько строк.'),
  LIKE: t('Naqşga mos kelişi.', 'Matches a pattern.', 'Совпадает с шаблоном.'),
  AND: t('Ikkala şart ham bajarilişi kerak.', 'Both conditions must be true.', 'Оба условия верны.'),
  OR: t('Bitta şart bajarilsa yetadi.', 'Either condition is enough.', 'Достаточно одного условия.'),
  IN: t('Röyxatdagilardan biri.', 'One of a list.', 'Одно из списка.'),
  GROUP: t('Guruhlaş (BY bilan).', 'Group rows (with BY).', 'Группировка (с BY).'),
  JOIN: t('Ikkinçi jadvalni ulaydi.', 'Attach a second table.', 'Присоединить таблицу.'),
  ON: t('Jadvallar qaysi ustunda boğlanişi.', 'Which columns link the tables.', 'По каким столбцам связать.'),
  INSERT: t('Yangi qator qöşadi.', 'Add a new row.', 'Добавить строку.'),
  INTO: t('Qaysi jadvalga.', 'Into which table.', 'В какую таблицу.'),
  VALUES: t('Qöşiladigan qiymatlar.', 'The values to add.', 'Добавляемые значения.'),
  UPDATE: t('Mavjud qatorni özgartiradi.', 'Change existing rows.', 'Изменить строки.'),
  SET: t('Yangi qiymat.', 'The new value.', 'Новое значение.'),
  DELETE: t('Qatorlarni öçiradi.', 'Delete rows.', 'Удалить строки.'),
  CREATE: t('Yangi narsa yaratadi.', 'Create something new.', 'Создать новое.'),
  TABLE: t('Jadval.', 'A table.', 'Таблица.'),
};

const kinds = {
  option: t('Kalit (opsiya): buyruq qanday işlaşini özgartiradi.', 'An option: changes how the command works.', 'Опция: меняет поведение команды.'),
  url: t('Veb-manzil: sörov şu yerga yuboriladi.', 'A web address: where the request goes.', 'Веб-адрес: куда идёт запрос.'),
  ip: t('IP manzil: tarmoqdagi kompyuter raqami.', 'An IP address: a computer on the network.', 'IP-адрес компьютера в сети.'),
  host: t('Server nomi.', 'A server name.', 'Имя сервера.'),
  path: t('Fayl yoki papka yöli.', 'A path to a file or folder.', 'Путь к файлу или папке.'),
  file: t('Fayl nomi.', 'A file name.', 'Имя файла.'),
  quoted: t('Qöştirnoq içidagi matn bir butun deb olinadi.', 'Text in quotes is treated as one piece.', 'Текст в кавычках берётся целиком.'),
  variable: t('Özgaruvçi: içida saqlangan qiymat qoyiladi.', 'A variable: replaced by its stored value.', 'Переменная: подставляется её значение.'),
  assign: t('Nomga qiymat beriş: nom=qiymat.', 'Give a value to a name: name=value.', 'Присвоить значение: имя=значение.'),
  number: t('Son: miqdor yoki raqam.', 'A number.', 'Число.'),
  word: t('Buyruqqa beriladigan qiymat: nima ustida işlaşini aytadi.', 'An argument: tells the command what to work on.', 'Аргумент: над чем работает команда.'),
  typed: t('Buni oçilgan dastur içida yozasiz.', 'You type this inside the program you opened.', 'Это вводится внутри открытой программы.'),
};

/** Bo'shliq bo'yicha bo'ladi, lekin qo'shtirnoq ichini buzmaydi */
export const tokens = (line: string): string[] => line.match(/(?:[^\s"';]|"[^"]*"|'[^']*')+|;/g) ?? [];

function describe(token: string, command: string): Text {
  if (operators[token]) return operators[token];
  if (words[token]) return words[token];
  if (/^["']/.test(token)) return kinds.quoted;
  if (token.startsWith('-')) {
    const exact = flags[`${command} ${token}`];
    if (exact) return exact;
    // -la yoki -czf: har bir harfi alohida kalit
    const letters = /^-[a-zA-Z]{2,4}$/.test(token) ? [...token.slice(1)].map((c) => flags[`${command} -${c}`]) : [];
    if (letters.length && letters.every(Boolean))
      return t(letters.map((l) => l!.uz).join(' '), letters.map((l) => l!.en).join(' '), letters.map((l) => l!.ru).join(' '));
    return kinds.option;
  }
  if (/^\w+:\/\//.test(token)) return kinds.url;
  if (/^(\d{1,3}\.){3}\d{1,3}(\/\d+)?$/.test(token)) return kinds.ip;
  if (token.startsWith('$')) return kinds.variable;
  if (/^[A-Za-z_]\w*=/.test(token)) return kinds.assign;
  if (/^\d+$/.test(token)) return kinds.number;
  if (/[/\\]/.test(token)) return kinds.path;
  if (/\.(local|example|com|uz|org)$/.test(token)) return kinds.host;
  if (/\.[a-z0-9]{1,5}$/i.test(token)) return kinds.file;
  return kinds.word;
}

/**
 * Yechim qatorlaridagi bo'laklar (takrorsiz).
 * `lesson` — darsning o'z tavsifi, birinchi buyruq shu bilan tushuntiriladi.
 */
export function explain(lines: string[], lesson: { command: string; what: Text }): Part[] {
  const parts: Part[] = [];
  const seen = new Set<string>();
  const add = (part: string, text: Text) => {
    if (!seen.has(part)) parts.push({ part, text });
    seen.add(part);
  };
  const main = lesson.command.split(' ')[0].toLowerCase();
  let interactive = false;
  for (const line of lines) {
    const list = tokens(line);
    // Muharrir ichida yozilgan matn buyruq emas
    if (interactive && !words[line]) {
      add(line, kinds.typed);
      continue;
    }
    let command = '';
    for (const token of list) {
      if (keywords[token.replace(/[;,]$/, '').toUpperCase()] && /^[A-Z*]+[;,]?$/.test(token)) {
        const key = token.replace(/[;,]$/, '');
        add(key, keywords[key]);
        command = command || key;
        continue;
      }
      if (!command && !operators[token] && token !== 'sudo') {
        command = token;
        add(token, words[token] ?? (token.toLowerCase() === main || parts.length === 0 || (parts.length === 1 && seen.has('sudo'))
          ? lesson.what
          : t('Yana bir buyruq: vazifaning keyingi qadami.', 'Another command: the next step of the task.', 'Ещё одна команда: следующий шаг.')));
        continue;
      }
      add(token, describe(token, command));
      if (operators[token] && token !== '>' && token !== '>>') command = '';
    }
    if (/^(nano|vim)\b/.test(line)) interactive = true;
  }
  return parts;
}

/** Maxsus tugmalar odam o'qiydigan ko'rinishda */
export const readable = (line: string) => ({ '^O': 'Ctrl+O', '^X': 'Ctrl+X', '<Esc>': 'Esc' })[line] ?? line;
