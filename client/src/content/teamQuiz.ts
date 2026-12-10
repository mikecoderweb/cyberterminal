// "Qaysi jamoa sizga mos?" testi. Har javob bitta jamoaga ball beradi
type Text = { uz: string; en: string; ru: string };
const t = (uz: string, en: string, ru: string): Text => ({ uz, en, ru });

type TeamId = 'red' | 'blue' | 'yellow' | 'purple' | 'orange' | 'green' | 'white';
type Answer = { team: TeamId; text: Text };
const a = (team: TeamId, uz: string, en: string, ru: string): Answer => ({ team, text: t(uz, en, ru) });

export const teamQuestions: { q: Text; answers: Answer[] }[] = [
  {
    q: t('Yangi dasturni körsangiz, birinçi nima qilasiz?', 'You see a new app. What do you do first?', 'Вы видите новую программу. Что сделаете первым делом?'),
    answers: [
      a('red', 'Qanday buzsa bölişini sinab köraman', 'Try to find a way to break it', 'Попробую найти способ её сломать'),
      a('yellow', 'Içida qanday yozilganiga qiziqaman', 'Wonder how it was built', 'Интересуюсь, как она устроена'),
      a('blue', 'Xavfsizmi, malumotim qayerga ketyapti deb tekşiraman', 'Check it is safe and where my data goes', 'Проверю, безопасна ли и куда уходят данные'),
      a('white', 'Foydalaniş şartlari va ruxsatlarini öqiyman', 'Read its terms and permissions', 'Прочитаю условия и разрешения'),
    ],
  },
  {
    q: t('Qaysi iş sizga zavq beradi?', 'Which work do you enjoy?', 'Какая работа вам в радость?'),
    answers: [
      a('yellow', 'Noldan biror narsa yaratiş', 'Creating something from scratch', 'Создавать что-то с нуля'),
      a('orange', 'Boşqalarga tuşuntirib örgatiş', 'Teaching and explaining to others', 'Учить и объяснять другим'),
      a('green', 'Takrorlanadigan işni avtomatlaştiriş', 'Automating repetitive work', 'Автоматизировать рутину'),
      a('red', 'Qiyin jumboqni yeçib, yöl topiş', 'Cracking a hard puzzle to find a way in', 'Решать сложную головоломку и находить лазейку'),
    ],
  },
  {
    q: t('Kompaniya serveriga hujum boşlandi. Siz...', 'The company server is under attack. You...', 'Сервер компании атакуют. Вы...'),
    answers: [
      a('blue', 'Loglarni oçib, hujumni töxtataman', 'Open the logs and stop the attack', 'Открываю логи и останавливаю атаку'),
      a('white', 'Jamoani yiğib, kim nima qilişini taqsimlayman', 'Gather the team and assign roles', 'Собираю команду и распределяю роли'),
      a('purple', 'Hujumçi usulini örganib, himoyaga yangi qoida yozaman', 'Study the attacker and write a new rule', 'Изучаю метод атакующего и пишу новое правило'),
      a('green', 'Teşik qolgan joyni kodda va sozlamada tuzataman', 'Fix the hole in the code and configuration', 'Исправляю дыру в коде и настройках'),
    ],
  },
  {
    q: t('Döstlaringiz sizni qanday tariflaydi?', 'How would friends describe you?', 'Как вас описали бы друзья?'),
    answers: [
      a('red', 'Qoidani aylanib ötadigan yölni topadi', 'Finds a way around any rule', 'Найдёт обход любого правила'),
      a('blue', 'Sabrli va hamma narsani sezadi', 'Patient and notices everything', 'Терпеливый и всё замечает'),
      a('purple', 'Ikki tomonni keliştira oladi', 'Brings two sides together', 'Умеет примирить две стороны'),
      a('orange', 'Murakkab narsani oddiy qilib aytadi', 'Makes hard things sound simple', 'Просто объясняет сложное'),
    ],
  },
  {
    q: t('Bitta kurs tanlang:', 'Pick one course:', 'Выберите один курс:'),
    answers: [
      a('yellow', 'Veb-ilova yasaş', 'Building web applications', 'Разработка веб-приложений'),
      a('green', 'Docker va bulut', 'Docker and the cloud', 'Docker и облака'),
      a('white', 'Risk boşqaruvi va qonunlar', 'Risk management and law', 'Управление рисками и право'),
      a('blue', 'Raqamli tergov', 'Digital forensics', 'Цифровая криминалистика'),
    ],
  },
  {
    q: t('Jamoada qaysi rol sizniki?', 'Your role in a team?', 'Ваша роль в команде?'),
    answers: [
      a('white', 'Reja tuzib, nazorat qiladigan', 'The one who plans and oversees', 'Тот, кто планирует и контролирует'),
      a('orange', 'Yangi kelganlarga yordam beradigan', 'The one who helps newcomers', 'Тот, кто помогает новичкам'),
      a('yellow', 'Asosiy kodni yozadigan', 'The one who writes the core code', 'Тот, кто пишет основной код'),
      a('purple', 'Hamma bölimni boğlaydigan', 'The one who connects everyone', 'Тот, кто всех связывает'),
    ],
  },
  {
    q: t('Qaysi natija sizni eng köp quvontiradi?', 'Which result makes you happiest?', 'Какой результат радует вас больше всего?'),
    answers: [
      a('red', '«Men içkariga kirdim!»', '"I got in!"', '«Я внутри!»'),
      a('blue', '«Hujum ötmadi»', '"The attack failed"', '«Атака не прошла»'),
      a('orange', '«Endi men ham tuşundim» degan öquvçi', 'A student saying "now I get it"', 'Ученик говорит «теперь понял»'),
      a('green', 'Hammasi özi, xatosiz işlaydigan tizim', 'A system that runs itself without errors', 'Система, которая сама работает без сбоев'),
    ],
  },
  {
    q: t('Boş vaqtda nima qilgan bölardingiz?', 'What would you do with a free evening?', 'Чем займётесь в свободный вечер?'),
    answers: [
      a('red', 'CTF musobaqasida qatnaşaman', 'Play a CTF competition', 'Участвую в CTF'),
      a('yellow', 'Öz loyihamni yozaman', 'Work on my own project', 'Пишу свой проект'),
      a('purple', 'Yangi hujum va undan himoyani birga sinayman', 'Try a new attack and its defence', 'Пробую новую атаку и защиту от неё'),
      a('white', 'Katta kompaniyalardagi hodisalar tahlilini öqiyman', 'Read reports on big company breaches', 'Читаю разборы инцидентов в компаниях'),
    ],
  },
];

/** Jamoa balli uning necha marta taklif qilinganiga nisbatan hisoblanadi, shunda kam uchraydiganlari yutqazmaydi */
export function teamFor(picked: TeamId[]): TeamId {
  const offered = teamQuestions.flatMap((question) => question.answers.map((answer) => answer.team));
  const share = (team: TeamId) => picked.filter((p) => p === team).length / offered.filter((o) => o === team).length;
  return [...new Set(offered)].reduce((best, team) => (share(team) > share(best) ? team : best));
}
