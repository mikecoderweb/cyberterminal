// "Tungi soya" operatsiyasi: Linux'ning birinchi uch bo'limini bog'laydigan hikoya
import type { Text } from './recruit';

const t = (uz: string, en: string, ru: string): Text => ({ uz, en, ru });

export const chapters: Record<string, { title: Text; intro: Text }> = {
  basics: {
    title: t('1-bob: Tungi signal', 'Chapter 1: The night alarm', 'Глава 1: Ночная тревога'),
    intro: t('Soat 03:12. Kompaniya serveridan signal keldi: kimdir kirgan. Tergovçi sizsiz.', '03:12. The company server raised an alarm: someone is in. You are the investigator.', '03:12. Сервер компании поднял тревогу: кто-то внутри. Следователь — вы.'),
  },
  system: {
    title: t('2-bob: Voqea joyi', 'Chapter 2: The scene', 'Глава 2: Место происшествия'),
    intro: t('Dalilga tegişdan oldin serverni örganing: bu qanday maşina va unda nima bölyapti?', 'Before touching evidence, study the server: what machine is this and what is happening on it?', 'Прежде чем трогать улики, изучите сервер: что это за машина и что на ней происходит?'),
  },
  search: {
    title: t('3-bob: Izlar', 'Chapter 3: The traces', 'Глава 3: Следы'),
    intro: t('Hujumçi iz qoldirgan. Minglab qator orasidan uni topiş kerak.', 'The attacker left traces. Find them among thousands of lines.', 'Злоумышленник оставил следы. Найдите их среди тысяч строк.'),
  },
};

export const briefs: Record<string, Text> = {
  pwd: t('Serverga ulandingiz. Qoronğida birinçi savol: qayerdasiz?', 'You are connected. First question in the dark: where are you?', 'Вы подключились. Первый вопрос в темноте: где вы?'),
  ls: t('Hujumçi nimadir yaşirgan bölişi mumkin. Atrofga diqqat bilan qarang.', 'The intruder may have hidden something. Look around carefully.', 'Нарушитель мог что-то спрятать. Внимательно осмотритесь.'),
  cd: t('Hisobotlar papkasida keçagi yozuvlar bor.', 'Yesterday\'s notes are in the reports folder.', 'Вчерашние записи лежат в папке отчётов.'),
  mkdir: t('Tergov uçun öz iş joyingiz kerak.', 'You need your own workspace.', 'Вам нужно своё рабочее место.'),
  touch: t('Tergov daftarini oçing.', 'Open an investigation notebook.', 'Заведите блокнот расследования.'),
  cat: t('Navbatçi ketişidan oldin xabar qoldirgan.', 'The night guard left a message.', 'Дежурный оставил сообщение.'),
  cp: t('Qoida: dalilga tegişdan oldin nusxa oling.', 'Rule one: copy before you touch.', 'Правило: сначала копия, потом изменения.'),
  mv: t('Qoralama hisobot tayyor böldi.', 'The draft report is ready.', 'Черновик отчёта готов.'),
  rm: t('Begona skript topildi. Faqat öşani yöq qiling.', 'A strange script turned up. Remove only that one.', 'Нашёлся чужой скрипт. Удалите только его.'),
  identity: t('Kim nomidan, qaysi maşinada işlayapsiz? Hisobotga şu kerak.', 'Who are you here, and on which machine? The report needs it.', 'Кто вы здесь и на какой машине? Это нужно для отчёта.'),
  uname: t('Zaiflikni tuşuniş uçun tizim versiyasi kerak.', 'To understand the weakness you need the system version.', 'Чтобы понять уязвимость, нужна версия системы.'),
  find: t('Hujumçi kalit faylga qiziqqan. U qayerda turibdi?', 'The intruder wanted a key file. Where is it?', 'Нарушитель искал ключ. Где он лежит?'),
  grep: t('Logda minglab qator bor. Muvaffaqiyatsiz kirişlarni ajrating.', 'The log is huge. Pull out the failed logins.', 'Лог огромный. Выделите неудачные входы.'),
};

/** Challenge yechilgach ochiladigan dalil */
export const clues: Record<string, Text> = {
  base: t('Ştab tayyor. Signal manbasi: taşqaridan kelgan ulaniş.', 'HQ is ready. The alarm came from an outside connection.', 'Штаб готов. Тревогу вызвало внешнее подключение.'),
  hunt: t('Dalil №1: yaşirin fayl. Hujumçi işini yaşirişni biladi.', 'Clue 1: a hidden file. The intruder knows how to hide.', 'Улика 1: скрытый файл. Нарушитель умеет прятаться.'),
  cleanup: t('Dalil №2: logda 10.0.0.66 manzili va root foydalanuvçisi. U root huquqini nişonga olgan.', 'Clue 2: the log shows 10.0.0.66 and user root. Root was the target.', 'Улика 2: в логе 10.0.0.66 и пользователь root. Целью был root.'),
  needle: t('Dalil №3: dastur logida hujumçining belgisi. U bu yerda bölgan.', 'Clue 3: the intruder\'s mark in the app log. They were here.', 'Улика 3: метка в логе приложения. Он здесь был.'),
  quarantine: t('Dalil №4: .update.sh evil.example serveriga ulanar ekan. Zanjir oçildi, davomi keyingi boblarda.', 'Clue 4: .update.sh calls evil.example. The chain is exposed; more to come.', 'Улика 4: .update.sh обращается к evil.example. Цепочка раскрыта; продолжение следует.'),
};
