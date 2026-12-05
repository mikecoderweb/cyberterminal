// "Tungi soya" operatsiyasi: Linux'ning birinchi uch bo'limini bog'laydigan hikoya
import type { Text } from './recruit';

const t = (uz: string, en: string, ru: string): Text => ({ uz, en, ru });

export const chapters: Record<string, { title: Text; intro: Text }> = {
  basics: {
    title: t('1-bob: Tungi signal', 'Chapter 1: The night alarm', 'Глава 1: Ночная тревога'),
    intro: t('Soat 03:12. Kompaniya serveridan signal keldi: kimdir kirgan. Tergovchi sizsiz.', '03:12. The company server raised an alarm: someone is in. You are the investigator.', '03:12. Сервер компании поднял тревогу: кто-то внутри. Следователь — вы.'),
  },
  system: {
    title: t('2-bob: Voqea joyi', 'Chapter 2: The scene', 'Глава 2: Место происшествия'),
    intro: t('Dalilga tegishdan oldin serverni o\'rganing: bu qanday mashina va unda nima bo\'lyapti?', 'Before touching evidence, study the server: what machine is this and what is happening on it?', 'Прежде чем трогать улики, изучите сервер: что это за машина и что на ней происходит?'),
  },
  search: {
    title: t('3-bob: Izlar', 'Chapter 3: The traces', 'Глава 3: Следы'),
    intro: t('Hujumchi iz qoldirgan. Minglab qator orasidan uni topish kerak.', 'The attacker left traces. Find them among thousands of lines.', 'Злоумышленник оставил следы. Найдите их среди тысяч строк.'),
  },
};

export const briefs: Record<string, Text> = {
  pwd: t('Serverga ulandingiz. Qorong\'ida birinchi savol: qayerdasiz?', 'You are connected. First question in the dark: where are you?', 'Вы подключились. Первый вопрос в темноте: где вы?'),
  ls: t('Hujumchi nimadir yashirgan bo\'lishi mumkin. Atrofga diqqat bilan qarang.', 'The intruder may have hidden something. Look around carefully.', 'Нарушитель мог что-то спрятать. Внимательно осмотритесь.'),
  cd: t('Hisobotlar papkasida kechagi yozuvlar bor.', 'Yesterday\'s notes are in the reports folder.', 'Вчерашние записи лежат в папке отчётов.'),
  mkdir: t('Tergov uchun o\'z ish joyingiz kerak.', 'You need your own workspace.', 'Вам нужно своё рабочее место.'),
  touch: t('Tergov daftarini oching.', 'Open an investigation notebook.', 'Заведите блокнот расследования.'),
  cat: t('Navbatchi ketishidan oldin xabar qoldirgan.', 'The night guard left a message.', 'Дежурный оставил сообщение.'),
  cp: t('Qoida: dalilga tegishdan oldin nusxa oling.', 'Rule one: copy before you touch.', 'Правило: сначала копия, потом изменения.'),
  mv: t('Qoralama hisobot tayyor bo\'ldi.', 'The draft report is ready.', 'Черновик отчёта готов.'),
  rm: t('Begona skript topildi. Faqat o\'shani yo\'q qiling.', 'A strange script turned up. Remove only that one.', 'Нашёлся чужой скрипт. Удалите только его.'),
  identity: t('Kim nomidan, qaysi mashinada ishlayapsiz? Hisobotga shu kerak.', 'Who are you here, and on which machine? The report needs it.', 'Кто вы здесь и на какой машине? Это нужно для отчёта.'),
  uname: t('Zaiflikni tushunish uchun tizim versiyasi kerak.', 'To understand the weakness you need the system version.', 'Чтобы понять уязвимость, нужна версия системы.'),
  find: t('Hujumchi kalit faylga qiziqqan. U qayerda turibdi?', 'The intruder wanted a key file. Where is it?', 'Нарушитель искал ключ. Где он лежит?'),
  grep: t('Logda minglab qator bor. Muvaffaqiyatsiz kirishlarni ajrating.', 'The log is huge. Pull out the failed logins.', 'Лог огромный. Выделите неудачные входы.'),
};

/** Challenge yechilgach ochiladigan dalil */
export const clues: Record<string, Text> = {
  base: t('Shtab tayyor. Signal manbasi: tashqaridan kelgan ulanish.', 'HQ is ready. The alarm came from an outside connection.', 'Штаб готов. Тревогу вызвало внешнее подключение.'),
  hunt: t('Dalil №1: yashirin fayl. Hujumchi ishini yashirishni biladi.', 'Clue 1: a hidden file. The intruder knows how to hide.', 'Улика 1: скрытый файл. Нарушитель умеет прятаться.'),
  cleanup: t('Dalil №2: logda 10.0.0.66 manzili va root foydalanuvchisi. U root huquqini nishonga olgan.', 'Clue 2: the log shows 10.0.0.66 and user root. Root was the target.', 'Улика 2: в логе 10.0.0.66 и пользователь root. Целью был root.'),
  needle: t('Dalil №3: dastur logida hujumchining belgisi. U bu yerda bo\'lgan.', 'Clue 3: the intruder\'s mark in the app log. They were here.', 'Улика 3: метка в логе приложения. Он здесь был.'),
  quarantine: t('Dalil №4: .update.sh evil.example serveriga ulanar ekan. Zanjir ochildi, davomi keyingi boblarda.', 'Clue 4: .update.sh calls evil.example. The chain is exposed; more to come.', 'Улика 4: .update.sh обращается к evil.example. Цепочка раскрыта; продолжение следует.'),
};
