export type Lang = 'uz' | 'en' | 'ru';
type L = Record<Lang, string>;
export type Question = { id: string; q: L; options: (string | L)[]; answer: number };

const t = (uz: string, en: string, ru: string): L => ({ uz, en, ru });

export const questions: Question[] = [
  { id: 'lsa', q: t("Yashirin fayllarni ham ko'rsatadigan buyruq qaysi?", 'Which command also shows hidden files?', 'Какая команда показывает и скрытые файлы?'), options: ['ls -a', 'pwd', 'cd ..', 'cat'], answer: 0 },
  { id: 'pwd', q: t("Hozir qaysi papkada turganingizni ko'rsatadi:", 'Shows which folder you are in:', 'Показывает, в какой вы папке:'), options: ['ls', 'pwd', 'cd', 'echo'], answer: 1 },
  { id: 'chmod', q: t("Fayl ruxsatlarini o'zgartiradigan buyruq:", 'The command that changes file permissions:', 'Команда, меняющая права файла:'), options: ['chown', 'chmod', 'mv', 'ps'], answer: 1 },
  { id: 'grep', q: t('Fayllar ichidan matn qidiradi:', 'Searches for text inside files:', 'Ищет текст внутри файлов:'), options: ['find', 'ls', 'grep', 'cp'], answer: 2 },
  { id: 'wc', q: t('Fayldagi qatorlar sonini sanaydi:', 'Counts the lines of a file:', 'Считает строки файла:'), options: ['wc -l', 'ls -l', 'sort', 'head'], answer: 0 },
  { id: 'https', q: t('HTTPS odatda qaysi portda ishlaydi?', 'Which port does HTTPS normally use?', 'Какой порт обычно использует HTTPS?'), options: ['22', '80', '443', '3306'], answer: 2 },
  { id: 'ssh', q: t('SSH odatda qaysi portda ishlaydi?', 'Which port does SSH normally use?', 'Какой порт обычно использует SSH?'), options: ['22', '21', '25', '53'], answer: 0 },
  { id: 'select', q: t("SQL'da ma'lumotni o'qiydigan buyruq:", 'The SQL command that reads data:', 'Команда SQL, читающая данные:'), options: ['INSERT', 'DELETE', 'SELECT', 'DROP'], answer: 2 },
  { id: 'where', q: t("SQL'da qatorlarni shart bo'yicha filtrlaydigan so'z:", 'The SQL keyword that filters rows by a condition:', 'Слово SQL, фильтрующее строки по условию:'), options: ['ORDER BY', 'WHERE', 'JOIN', 'LIMIT'], answer: 1 },
  { id: 'commit', q: t("Git'da o'zgarishlarni lokal saqlaydigan buyruq:", 'The Git command that saves changes locally:', 'Команда Git, сохраняющая изменения локально:'), options: ['git push', 'git clone', 'git commit', 'git pull'], answer: 2 },
  { id: 'push', q: t("Git'da commit'larni masofaviy omborga yuboradi:", 'The Git command that sends commits to the remote:', 'Команда Git, отправляющая коммиты на удалённый репозиторий:'), options: ['git push', 'git add', 'git log', 'git diff'], answer: 0 },
  { id: 'dockerrun', q: t('Konteynerni ishga tushiradigan buyruq:', 'The command that starts a container:', 'Команда, запускающая контейнер:'), options: ['docker build', 'docker run', 'docker rmi', 'docker ps'], answer: 1 },
  { id: 'encrypt', q: t('Qaysi biri haqiqiy shifrlash (kalit kerak)?', 'Which one is real encryption (needs a key)?', 'Что из этого настоящее шифрование (нужен ключ)?'), options: ['Base64', 'ROT13', 'AES', 'URL encoding'], answer: 2 },
  { id: 'hash', q: t('Qaysi biri xeş funksiyasi?', 'Which one is a hash function?', 'Что из этого хеш-функция?'), options: ['AES', 'SHA-256', 'RSA', 'TLS'], answer: 1 },
  { id: 'sqli', q: t("Formaga SQL kod yozib bazaga hujum qilish:", 'Typing SQL code into a form to attack the database:', 'Ввод SQL-кода в форму для атаки на базу:'), options: ['SQL injection', 'XSS', 'DDoS', 'Phishing'], answer: 0 },
  { id: 'xss', q: t("Saytga zararli JavaScript kiritish hujumi:", 'The attack that injects malicious JavaScript into a site:', 'Атака с внедрением вредоносного JavaScript в сайт:'), options: ['MITM', 'XSS', 'Brute force', 'Ransomware'], answer: 1 },
  { id: 'nmap', q: t("Tarmoqdagi ochiq portlarni skanerlaydigan vosita:", 'The tool that scans a network for open ports:', 'Инструмент, сканирующий открытые порты в сети:'), options: ['nmap', 'ssh', 'sed', 'tar'], answer: 0 },
  { id: 'tshark', q: t("Tarmoqdan o'tgan paketlarni o'qiydigan vosita:", 'The tool that reads packets that crossed the network:', 'Инструмент, читающий пакеты, прошедшие по сети:'), options: ['awk', 'tshark', 'chmod', 'cat'], answer: 1 },
  { id: 'chmod600', q: t('chmod 600 faylga nima beradi?', 'What does chmod 600 give a file?', 'Что даёт файлу chmod 600?'), options: [t("Faqat egasi o'qiydi va yozadi", 'Only the owner can read and write', 'Только владелец читает и пишет'), t('Hamma o\'qiydi va yozadi', 'Everyone can read and write', 'Все читают и пишут'), t('Hech kim o\'qiy olmaydi', 'Nobody can read it', 'Никто не может читать'), t('Hamma bajara oladi', 'Everyone can execute it', 'Все могут выполнять')], answer: 0 },
  { id: 'twofa', q: t('2FA (ikki bosqichli tasdiqlash) nima beradi?', 'What does 2FA (two-factor authentication) give you?', 'Что даёт 2FA (двухфакторная аутентификация)?'), options: [t("Parol o'g'irlansa ham hisob himoyalangan bo'ladi", 'The account stays safe even if the password leaks', 'Аккаунт защищён, даже если пароль украли'), t('Parolni unutmaslik', 'Never forgetting the password', 'Не забывать пароль'), t('Internet tezligini oshirish', 'Faster internet', 'Ускорение интернета'), t('Antivirus o\'rnini bosadi', 'Replaces antivirus', 'Заменяет антивирус')], answer: 0 },
  { id: 'sudo', q: t('sudo nima qiladi?', 'What does sudo do?', 'Что делает sudo?'), options: [t('Buyruqni administrator huquqi bilan bajaradi', 'Runs a command with admin rights', 'Выполняет команду с правами администратора'), t('Faylni o\'chiradi', 'Deletes a file', 'Удаляет файл'), t('Tarmoqni o\'chiradi', 'Turns the network off', 'Отключает сеть'), t('Tizimni yangilaydi', 'Updates the system', 'Обновляет систему')], answer: 0 },
  { id: 'sqlfix', q: t("SQL injection'dan eng ishonchli himoya:", 'The most reliable defence against SQL injection:', 'Самая надёжная защита от SQL-инъекций:'), options: [t("Parametrli so'rovlar (prepared statements)", 'Parameterised queries (prepared statements)', 'Параметризованные запросы (prepared statements)'), t("Saytni sekinlashtirish", 'Slowing the site down', 'Замедлить сайт'), t("Xatolarni foydalanuvchiga ko'rsatish", 'Showing errors to the user', 'Показывать ошибки пользователю'), t("Parolni kichik harfda saqlash", 'Storing passwords in lower case', 'Хранить пароли строчными')], answer: 0 },
  { id: 'strongpw', q: t('Qaysi parol eng kuchli?', 'Which password is the strongest?', 'Какой пароль самый надёжный?'), options: ['123456', 'password', 'qwerty', 'c0rrect-Horse-Battery-9!'], answer: 3 },
  { id: 'ddos', q: t("DDoS'dan qanday himoyalaniladi?", 'How do you defend against DDoS?', 'Как защищаются от DDoS?'), options: [t('Rate limit, WAF va CDN', 'Rate limits, a WAF and a CDN', 'Rate limit, WAF и CDN'), t('Kompyuterni o\'chirib qo\'yish', 'Switching the computer off', 'Выключить компьютер'), t('Parolni almashtirish', 'Changing the password', 'Сменить пароль'), t('Saytni yopish', 'Closing the site forever', 'Закрыть сайт навсегда')], answer: 0 },
];

export const ROUND = 10;

export function shuffle<T>(list: T[], random = Math.random): T[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
