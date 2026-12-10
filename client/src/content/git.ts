import { getNode } from '../terminal/fs';
import { gitFolder, headFiles, logOrder, repoOf } from '../terminal/git';
import type { Shell } from '../terminal/shell';
import type { Challenge, Check, Lesson, Text } from './recruit';

const used = (line: string, ...words: string[]) => {
  const parts = line.trim().split(/\s+/);
  return parts[0] === 'git' && words.every((w, i) => (w.startsWith('-') ? parts.slice(1).includes(w) : parts[i + 1] === w));
};
const text = (shell: Shell, path: string) => {
  const node = getNode(shell.root, `${shell.home}/${path}`);
  return node?.type === 'file' ? node.content : undefined;
};
const head = (shell: Shell) => {
  const repo = repoOf(shell);
  return repo ? repo.commits[repo.refs[repo.head]] : undefined;
};

const lesson = (
  id: string, command: string, full: string, syntax: string, what: Text, when: Text, task: Text,
  setup: Lesson['setup'], check: Check, extra: Pick<Lesson, 'group'> = {},
): Lesson => ({ id, command, full, syntax, what, when, task, setup, check, ...extra });

const app = { 'app.txt': 'version 1\n' };
const typed = (shell: Shell, pattern: RegExp) => shell.history.some((line) => pattern.test(line));

export const gitLessons: Lesson[] = [
  lesson('init', 'git init', 'initialize', 'git init',
    { uz: 'Joriy papkani Git ombori qiladi: şundan keyin özgarişlar tarixi yuritiladi.', en: 'Turns the current folder into a Git repository so its changes get a history.', ru: 'Превращает текущую папку в репозиторий Git: изменения начинают храниться в истории.' },
    { uz: 'Har bir yangi loyihaning birinçi qadami.', en: 'The very first step of every new project.', ru: 'Первый шаг любого нового проекта.' },
    { uz: 'Bu papkada Git omborini yarating.', en: 'Create a Git repository in this folder.', ru: 'Создайте репозиторий Git в этой папке.' },
    { 'readme.txt': 'my first project\n' },
    (s, line, r) => r.ok && used(line, 'init') && !!repoOf(s)),

  lesson('status', 'git status', 'status', 'git status',
    { uz: 'Qaysi fayllar özgargani, qaysilari saqlanişga tayyorligini körsatadi.', en: 'Shows which files changed and which are ready to be saved.', ru: 'Показывает, какие файлы изменились и какие готовы к сохранению.' },
    { uz: 'Har bir amaldan oldin va keyin: "hozir nima holat?"', en: 'Before and after every action: "where do I stand?"', ru: 'До и после каждого действия: «что сейчас происходит?»' },
    { uz: 'Ombor holatini köring.', en: 'Look at the state of the repository.', ru: 'Посмотрите состояние репозитория.' },
    gitFolder({ history: [{ message: 'Initial commit', files: app }], work: { 'todo.txt': 'write tests\n' } }),
    (_s, line, r) => r.ok && used(line, 'status') && r.output.includes('Untracked')),

  lesson('add', 'git add', 'add to staging', 'git add <file> | git add .',
    { uz: 'Faylni keyingi commit\'ga qöşadi ("staging" maydoni). "." — hamma özgarişlar.', en: 'Puts a file into the next commit (the "staging area"). "." means everything.', ru: 'Добавляет файл в следующий коммит («индекс»). «.» — всё сразу.' },
    { uz: 'Commit\'ga nima kirişini siz tanlaysiz.', en: 'You choose exactly what goes into a commit.', ru: 'Вы сами выбираете, что попадёт в коммит.' },
    { uz: 'notes.txt faylini commit uçun tayyorlang.', en: 'Stage notes.txt for the next commit.', ru: 'Подготовьте notes.txt к коммиту.' },
    gitFolder({ history: [{ message: 'Initial commit', files: app }], work: { 'notes.txt': 'remember the milk\n' } }),
    (s) => repoOf(s)?.index['notes.txt'] === 'remember the milk\n'),

  lesson('commit', 'git commit', 'commit', 'git commit -m "message"',
    { uz: 'Tayyorlangan özgarişlarni tarixga yozadi. -m bilan qisqa izoh beriladi.', en: 'Records the staged changes in history. -m gives a short message.', ru: 'Записывает подготовленные изменения в историю. -m задаёт короткое сообщение.' },
    { uz: 'Commit — qaytib kelsa böladigan saqlaş nuqtasi.', en: 'A commit is a save point you can always return to.', ru: 'Коммит — точка сохранения, к которой всегда можно вернуться.' },
    { uz: 'Tayyor turgan özgarişni "Add notes" izohi bilan commit qiling.', en: 'Commit the staged change with the message "Add notes".', ru: 'Закоммитьте подготовленное изменение с сообщением «Add notes».' },
    gitFolder({ history: [{ message: 'Initial commit', files: app }], stage: { 'notes.txt': 'remember the milk\n' } }),
    (s, line, r) => r.ok && used(line, 'commit') && head(s)?.message === 'Add notes'),

  lesson('log', 'git log', 'log', 'git log [--oneline]',
    { uz: 'Commit tarixini körsatadi. --oneline har commit\'ni bir qatorda beradi.', en: 'Shows the commit history. --oneline prints one line per commit.', ru: 'Показывает историю коммитов. --oneline — по одной строке на коммит.' },
    { uz: 'Kim, qaçon va nima üzgartirganini bilişning yöli.', en: 'The way to learn who changed what and when.', ru: 'Так узнают, кто, когда и что менял.' },
    { uz: 'Tarixni bir qatorli körinişda çiqaring.', en: 'Print the history in the one-line format.', ru: 'Выведите историю в однострочном виде.' },
    gitFolder({ history: [{ message: 'Initial commit', files: app }, { message: 'Add login page', files: { ...app, 'login.txt': 'form\n' } }, { message: 'Fix typo', files: { ...app, 'login.txt': 'form!\n' } }] }),
    (_s, line, r) => r.ok && used(line, 'log', '--oneline') && r.output.includes('Fix typo')),

  lesson('diff', 'git diff', 'difference', 'git diff [--staged]',
    { uz: 'Hali saqlanmagan özgarişlarni qator-qator körsatadi. --staged — tayyorlanganlarni.', en: 'Shows unsaved changes line by line. --staged shows the staged ones.', ru: 'Показывает несохранённые изменения по строкам. --staged — подготовленные.' },
    { uz: 'Commit qilişdan oldin nima özgarganini tekşiriş uçun.', en: 'To review what changed before you commit.', ru: 'Чтобы проверить изменения перед коммитом.' },
    { uz: 'app.txt'+'dagi özgarişni köring.', en: 'See the change made to app.txt.', ru: 'Посмотрите, что изменилось в app.txt.' },
    gitFolder({ history: [{ message: 'Initial commit', files: app }], work: { 'app.txt': 'version 2\n' } }),
    (_s, line, r) => r.ok && used(line, 'diff') && r.output.includes('+version 2'),
    { group: 'history' }),

  lesson('restore', 'git restore', 'restore', 'git restore <file> | git restore --staged <file>',
    { uz: 'Faylni oxirgi saqlangan holatiga qaytaradi. --staged faqat tayyorlaşni bekor qiladi.', en: 'Puts a file back to its last saved state. --staged only un-stages it.', ru: 'Возвращает файл к последнему сохранённому виду. --staged лишь убирает его из индекса.' },
    { uz: 'Xato tahrirni yöqotiş yoki tasodifan add qilingan faylni qaytariş uçun.', en: 'To throw away a bad edit or un-stage something added by mistake.', ru: 'Чтобы отбросить неудачную правку или убрать лишнее из индекса.' },
    { uz: 'app.txt dagi özgarişni bekor qiling.', en: 'Discard the change in app.txt.', ru: 'Отмените изменение в app.txt.' },
    gitFolder({ history: [{ message: 'Initial commit', files: app }], work: { 'app.txt': 'oops, broke it\n' } }),
    (s) => text(s, 'app.txt') === 'version 1\n',
    { group: 'history' }),

  lesson('unstage', 'git restore --staged', 'unstage', 'git restore --staged <file>',
    { uz: 'Fayl add qilingan, lekin commit\'ga kirmasligi kerak: tayyorlaşdan çiqaring. Fayl özi öçmaydi.', en: 'Removes a file from the staging area. The file itself stays.', ru: 'Убирает файл из индекса. Сам файл остаётся.' },
    { uz: 'Parol yoki maxfiy kalit tasodifan add qilinganda.', en: 'When a password or secret key was staged by mistake.', ru: 'Когда пароль или секретный ключ случайно попали в индекс.' },
    { uz: 'passwords.txt ni commit\'dan çiqaring, lekin faylni saqlab qoling.', en: 'Un-stage passwords.txt but keep the file.', ru: 'Уберите passwords.txt из индекса, но сохраните файл.' },
    gitFolder({ history: [{ message: 'Initial commit', files: app }], stage: { 'passwords.txt': 'admin:hunter2\n' } }),
    (s) => !!repoOf(s) && !('passwords.txt' in repoOf(s)!.index) && text(s, 'passwords.txt') !== undefined,
    { group: 'history' }),

  lesson('reset', 'git reset', 'reset', 'git reset --hard HEAD~1',
    { uz: 'Şoxni eski commit\'ga qaytaradi. HEAD~1 — bitta oldingi. --hard fayllarni ham qaytaradi.', en: 'Moves the branch back to an older commit. HEAD~1 is one before. --hard resets files too.', ru: 'Откатывает ветку к старому коммиту. HEAD~1 — на один назад. --hard возвращает и файлы.' },
    { uz: 'Oxirgi commit xato bölsa, uni "yöq qiliş" uçun (yolğiz özingizdagi tarixda).', en: 'To throw away a bad last commit (only on history that is just yours).', ru: 'Чтобы убрать неудачный последний коммит (только в своей истории).' },
    { uz: 'Oxirgi commit\'ni bekor qiling.', en: 'Undo the last commit.', ru: 'Отмените последний коммит.' },
    gitFolder({ history: [{ message: 'Initial commit', files: app }, { message: 'Oops, wrong file', files: { ...app, 'wrong.txt': 'x\n' } }] }),
    (s) => head(s)?.message === 'Initial commit' && text(s, 'wrong.txt') === undefined,
    { group: 'history' }),

  lesson('branch', 'git branch', 'branch', 'git branch [name]',
    { uz: 'Şoxlar röyxatini körsatadi yoki yangi şox yaratadi. Şox — mustaqil iş liniyasi.', en: 'Lists branches or creates one. A branch is an independent line of work.', ru: 'Показывает ветки или создаёт новую. Ветка — независимая линия работы.' },
    { uz: 'Yangi imkoniyatni asosiy kodni buzmay sinab körişda.', en: 'To try a new feature without breaking the main code.', ru: 'Чтобы пробовать новую функцию, не ломая основной код.' },
    { uz: '"feature" nomli şox yarating.', en: 'Create a branch named "feature".', ru: 'Создайте ветку «feature».' },
    gitFolder({ history: [{ message: 'Initial commit', files: app }] }),
    (s) => !!repoOf(s)?.refs.feature,
    { group: 'branches' }),

  lesson('switch', 'git switch', 'switch branch', 'git switch <branch> | git switch -c <new>',
    { uz: 'Boşqa şoxga ötadi. -c yangi şox yaratib, öziga ötadi. Fayllar şu şoxdagi holatga almaşadi.', en: 'Moves to another branch. -c creates and enters a new one. Files change to match that branch.', ru: 'Переключает на другую ветку. -c создаёт и сразу входит. Файлы меняются под эту ветку.' },
    { uz: 'Har bir vazifa uçun alohida şoxda işlaş odati.', en: 'The habit of working on a separate branch for each task.', ru: 'Привычка вести каждую задачу в отдельной ветке.' },
    { uz: 'feature şoxiga ötib, uning faylini köring.', en: 'Switch to the feature branch.', ru: 'Переключитесь на ветку feature.' },
    gitFolder({ history: [{ message: 'Initial commit', files: app }, { message: 'Add feature', files: { ...app, 'feature.txt': 'new!\n' } }], refs: { main: 0, feature: 1 } }),
    (s) => repoOf(s)?.head === 'feature' && text(s, 'feature.txt') === 'new!\n',
    { group: 'branches' }),

  lesson('merge', 'git merge', 'merge', 'git merge <branch>',
    { uz: 'Boşqa şoxdagi işni joriy şoxga qöşadi. Konflikt çiqsa, faylni özingiz tuzatasiz.', en: 'Brings another branch\'s work into the current one. On a conflict you fix the file yourself.', ru: 'Вливает работу другой ветки в текущую. При конфликте файл правите вы сами.' },
    { uz: 'Imkoniyat tayyor bölgaç, uni asosiy şoxga qaytariş uçun.', en: 'When a feature is ready, to bring it back into the main branch.', ru: 'Когда функция готова — вернуть её в основную ветку.' },
    { uz: 'feature şoxini main\'ga birlaştiring.', en: 'Merge feature into main.', ru: 'Влейте feature в main.' },
    gitFolder({ history: [{ message: 'Initial commit', files: app }, { message: 'Add feature', files: { ...app, 'feature.txt': 'new!\n' } }], refs: { main: 0, feature: 1 } }),
    (s) => repoOf(s)?.head === 'main' && text(s, 'feature.txt') === 'new!\n',
    { group: 'branches' }),
  lesson('gitignore', '.gitignore', 'ignore files', 'echo "*.log" > .gitignore',
    { uz: ".gitignore fayli Git e'tiborsiz qoldiradigan fayllar naqşlarini saqlaydi: loglar, parollar, qurilma fayllari. Ular status da körinmaydi va add . ga kirmaydi.", en: '.gitignore lists patterns Git should ignore: logs, secrets, build output. They vanish from status and are skipped by add .', ru: '.gitignore хранит шаблоны файлов, которые Git игнорирует: логи, секреты, сборка. Они пропадают из status и не попадают в add .' },
    { uz: 'Parol, log va vaqtinçalik fayllar tasodifan commit bölmasligi uçun.', en: 'So passwords, logs and temp files never get committed by accident.', ru: 'Чтобы пароли, логи и временные файлы не попали в коммит случайно.' },
    { uz: 'debug.log ni *.log qoidasi bilan .gitignore ga qöşing va git status da körinmasligini tekşiring.', en: 'Ignore debug.log with a *.log rule and confirm it vanishes from git status.', ru: 'Добавьте правило *.log в .gitignore и убедитесь, что debug.log пропал из git status.' },
    gitFolder({ history: [{ message: 'Initial commit', files: app }], work: { 'debug.log': 'noise\n', 'notes.txt': 'keep\n' } }),
    (s, line, r) => r.ok && used(line, 'status') && !r.output.includes('debug.log') && r.output.includes('notes.txt') && (text(s, '.gitignore') ?? '').includes('log'),
    { group: 'advanced' }),
  lesson('stash', 'git stash', 'shelve work', 'git stash ; git stash pop',
    { uz: 'Tugallanmagan özgarişlarni vaqtinça yaşirib, papkani toza holatga qaytaradi. pop ularni qaytarib beradi.', en: 'Shelves unfinished changes and gives you a clean folder. pop brings them back.', ru: 'Прячет незаконченные изменения и возвращает чистую папку. pop возвращает их обратно.' },
    { uz: 'Iş yarimda, lekin şoşilinç boşqa şoxga ötiş kerak bölganda.', en: 'When you are mid-task but must urgently switch to something else.', ru: 'Когда работа не закончена, а срочно нужно переключиться.' },
    { uz: 'app.txt dagi qoralamani stash bilan yaşiring, keyin pop bilan qaytaring.', en: 'Stash the draft in app.txt, then bring it back with pop.', ru: 'Спрячьте черновик в app.txt через stash и верните через pop.' },
    gitFolder({ history: [{ message: 'Initial commit', files: app }], work: { 'app.txt': 'version 2 (draft)\n' } }),
    (s) => repoOf(s)?.stash?.length === 0 && text(s, 'app.txt') === 'version 2 (draft)\n' && typed(s, /^git stash( push)?$/) && typed(s, /^git stash pop$/),
    { group: 'advanced' }),
  lesson('tag', 'git tag', 'label a version', 'git tag v1.0',
    { uz: "Muhim commit'ga (masalan, reliz) özgarmas nom beradi. Şox harakatlanadi, yorliq esa joyida qoladi.", en: 'Gives an important commit (say, a release) a permanent name. Branches move; a tag stays put.', ru: 'Даёт важному коммиту (например, релизу) постоянное имя. Ветка движется, тег остаётся на месте.' },
    { uz: 'Reliz versiyasini belgilab qöyiş uçun.', en: 'To mark a release version.', ru: 'Чтобы отметить версию релиза.' },
    { uz: "Joriy commit'ni v1.0 deb belgilang.", en: 'Mark the current commit as v1.0.', ru: 'Отметьте текущий коммит как v1.0.' },
    gitFolder({ history: [{ message: 'Initial commit', files: app }, { message: 'Release candidate', files: { ...app, 'rc.txt': 'ready\n' } }] }),
    (s) => !!repoOf(s)?.tags?.['v1.0'] && repoOf(s)!.tags!['v1.0'] === repoOf(s)!.refs.main,
    { group: 'advanced' }),
  lesson('revert', 'git revert', 'undo safely', 'git revert <commit>',
    { uz: "Commit'ni öçirmaydi: uning teskarisini yangi commit qilib yozadi. Tarix saqlanadi.", en: 'Does not delete a commit: it records its opposite as a new commit. History stays intact.', ru: 'Не удаляет коммит, а записывает новый — его противоположность. История сохраняется.' },
    { uz: 'Xato commit allaqaçon serverga yuborilgan, reset esa xavfli bölganda.', en: 'When the bad commit is already shared and reset would be dangerous.', ru: 'Когда плохой коммит уже опубликован и reset опасен.' },
    { uz: "Oxirgi commit'ni revert bilan bekor qiling (tarix öçmasin).", en: 'Undo the last commit with revert (history must stay).', ru: 'Отмените последний коммит через revert (история должна остаться).' },
    gitFolder({ history: [{ message: 'Initial commit', files: app }, { message: 'Add buggy feature', files: { ...app, 'bug.txt': 'crash\n' } }] }),
    (s) => !!head(s)?.message.startsWith('Revert') && text(s, 'bug.txt') === undefined && logOrder(repoOf(s)!).length === 3,
    { group: 'advanced' }),
  lesson('cherrypick', 'git cherry-pick', 'copy one commit', 'git cherry-pick <commit>',
    { uz: "Boşqa şoxdagi bitta commit'ni nusxalab, joriy şoxga qöyadi. Butun şoxni birlaştirmaydi.", en: 'Copies a single commit from another branch onto the current one, without merging the whole branch.', ru: 'Копирует один коммит из другой ветки в текущую, не сливая всю ветку.' },
    { uz: 'Faqat bitta tayyor tuzatişni olişingiz kerak bölganda.', en: 'When you want just one finished fix.', ru: 'Когда нужно забрать только одно готовое исправление.' },
    { uz: "feature dagi sönggi commit'ni (Add logo) main'ga köçiring; wip.txt köçmasin.", en: 'Copy the latest commit of feature (Add logo) onto main; wip.txt must not come along.', ru: 'Скопируйте последний коммит feature (Add logo) в main; wip.txt переносить не нужно.' },
    gitFolder({ history: [{ message: 'Initial commit', files: app }, { message: 'WIP experiment', files: { ...app, 'wip.txt': 'half done\n' } }, { message: 'Add logo', files: { ...app, 'wip.txt': 'half done\n', 'logo.txt': 'logo\n' } }], refs: { main: 0, feature: 2 }, head: 'main' }),
    (s) => repoOf(s)?.head === 'main' && head(s)?.message === 'Add logo' && head(s)?.parents.length === 1 && text(s, 'logo.txt') === 'logo\n' && text(s, 'wip.txt') === undefined,
    { group: 'advanced' }),
  lesson('rebase', 'git rebase', 'replay on top', 'git rebase <branch>',
    { uz: "Şoxdagi commit'larni boşqa şoxning oxiriga qayta qöyib çiqadi: tarix töğri çiziqqa aylanadi, merge commit bölmaydi.", en: "Replays your branch's commits on top of another branch, giving a straight history without a merge commit.", ru: 'Переносит коммиты ветки поверх другой ветки: история становится прямой, без merge-коммита.' },
    { uz: 'Özingizning şoxingizni yangi main bilan yangilab, tarixni tartibli saqlaş uçun.', en: 'To bring your branch up to date with main while keeping history tidy.', ru: 'Чтобы обновить свою ветку по main и сохранить аккуратную историю.' },
    { uz: 'feature şoxini main ustiga rebase qiling.', en: 'Rebase feature onto main.', ru: 'Сделайте rebase ветки feature на main.' },
    gitFolder({ history: [{ message: 'Initial commit', files: app }, { message: 'Update docs', files: { ...app, 'docs.txt': 'guide\n' } }, { message: 'Add feature', files: { ...app, 'feature.txt': 'new!\n' }, from: 0 }], refs: { main: 1, feature: 2 }, head: 'feature' }),
    (s) => repoOf(s)?.head === 'feature' && head(s)?.message === 'Add feature' && logOrder(repoOf(s)!).every((c) => c.parents.length <= 1) && logOrder(repoOf(s)!).some((c) => c.message === 'Update docs') && text(s, 'docs.txt') === 'guide\n',
    { group: 'advanced' }),
  lesson('clone', 'git clone', 'copy a repository', 'git clone <url>',
    { uz: "Serverdagi omborni töliq tarixi bilan kompyuteringizga nusxalaydi va origin aloqasini özi sozlaydi.", en: 'Copies a server repository with its whole history to your machine and sets up the origin link.', ru: 'Копирует репозиторий с сервера вместе со всей историей и сам настраивает связь origin.' },
    { uz: 'Mavjud loyihada işlaşni boşlaşda.', en: 'When you start working on an existing project.', ru: 'Когда вы начинаете работу над существующим проектом.' },
    { uz: 'https://github.com/cyberterminal/demo.git omborini nusxalang.', en: 'Clone https://github.com/cyberterminal/demo.git', ru: 'Склонируйте https://github.com/cyberterminal/demo.git' },
    {},
    (s, line, r) => r.ok && used(line, 'clone') && !!repoOf(s, `${s.home}/demo`)?.remote,
    { group: 'remote' }),
  lesson('remote', 'git remote', 'link to a server', 'git remote add origin <url>',
    { uz: "Omboringizni serverga boğlaydi. origin — odatiy nom; -v manzillarni körsatadi.", en: 'Links your repository to a server. origin is the usual name; -v shows the addresses.', ru: 'Связывает репозиторий с сервером. origin — обычное имя; -v показывает адреса.' },
    { uz: "Özingiz boşlagan loyihani GitHub'ga yuborişdan oldin.", en: 'Before you send a project you started yourself to GitHub.', ru: 'Перед отправкой своего проекта на GitHub.' },
    { uz: 'origin nomi bilan https://github.com/me/app.git manzilini ulang va git remote -v bilan tekşiring.', en: 'Add https://github.com/me/app.git as origin and check it with git remote -v.', ru: 'Подключите https://github.com/me/app.git как origin и проверьте через git remote -v.' },
    gitFolder({ history: [{ message: 'Initial commit', files: app }] }),
    (s, line, r) => r.ok && used(line, 'remote', '-v') && r.output.includes('app.git') && !!repoOf(s)?.remote,
    { group: 'remote' }),
  lesson('push', 'git push', 'send commits', 'git push [-u origin main]',
    { uz: "Commit'laringizni serverga yuboradi. Server sizdan yangi bölsagina qabul qiladi, aks holda avval pull kerak.", en: 'Sends your commits to the server. It accepts them only if you are not behind; otherwise pull first.', ru: 'Отправляет ваши коммиты на сервер. Принимает, только если вы не отстаёте; иначе сначала pull.' },
    { uz: 'Işingizni jamoa bilan ulaşişda va zaxira qilişda.', en: 'To share your work with the team and back it up.', ru: 'Чтобы поделиться работой с командой и сохранить копию.' },
    { uz: "git status sizning commit'ingiz serverdan oldinda ekanini aytadi. Uni serverga yuboring.", en: 'git status says your commit is ahead of the server. Push it.', ru: 'git status говорит, что ваш коммит впереди сервера. Отправьте его.' },
    gitFolder({ history: [{ message: 'Initial commit', files: app }, { message: 'Add notes', files: { ...app, 'notes.txt': 'todo\n' } }], remote: { pushed: 0 } }),
    (s) => !!repoOf(s)?.remote && head(s)?.id === repoOf(s)!.remote!.refs.main,
    { group: 'remote' }),
  lesson('pull', 'git pull', "get teammates' work", 'git pull',
    { uz: "Serverdagi yangi commit'larni olib (fetch), joriy şoxga birlaştiradi (merge).", en: 'Downloads new commits from the server (fetch) and merges them into your branch.', ru: 'Скачивает новые коммиты с сервера (fetch) и вливает их в вашу ветку.' },
    { uz: 'Işni boşlaşdan oldin va push rad etilganda.', en: 'Before you start working, and whenever a push is rejected.', ru: 'Перед началом работы и когда push отклонён.' },
    { uz: 'Hamkasbingiz serverga docs.txt qöşdi. Uni oling.', en: 'A teammate added docs.txt on the server. Get it.', ru: 'Коллега добавил docs.txt на сервер. Получите его.' },
    gitFolder({ history: [{ message: 'Initial commit', files: app }], remote: { pushed: 0, ahead: [{ message: 'Teammate adds docs', files: { ...app, 'docs.txt': 'guide\n' } }] } }),
    (s) => text(s, 'docs.txt') === 'guide\n',
    { group: 'remote' }),

  lesson('fetch', 'git fetch', 'download without merging', 'git fetch',
    { uz: "Serverdagi yangi commit'larni yuklab oladi, lekin fayllaringizga tegmaydi.", en: 'Downloads new commits from the server without touching your files.', ru: 'Скачивает новые коммиты с сервера, не трогая ваши файлы.' },
    { uz: 'Hamkasblar nima qilganini birlaştirişdan oldin körib olişda.', en: 'To see what teammates did before you merge it.', ru: 'Чтобы посмотреть, что сделали коллеги, до слияния.' },
    { uz: "Serverdagi yangiliklarni yuklab oling (birlaştirmang).", en: 'Download the news from the server without merging it.', ru: 'Скачайте новое с сервера, не сливая.' },
    gitFolder({ history: [{ message: 'Initial commit', files: app }], remote: { pushed: 0, ahead: [{ message: 'Teammate adds docs', files: { ...app, 'docs.txt': 'guide\n' } }] } }),
    (s, line, r) => r.ok && used(line, 'fetch') && !!repoOf(s)?.remoteRefs?.['origin/main'] && repoOf(s)!.remoteRefs!['origin/main'] !== head(s)?.id,
    { group: 'remote' }),

  lesson('show', 'git show', 'look at one commit', 'git show [commit]',
    { uz: "Bitta commit'ning izohi va aynan nima özgarganini körsatadi.", en: 'Shows one commit: its message and exactly what it changed.', ru: 'Показывает один коммит: сообщение и что именно изменилось.' },
    { uz: 'Xato qaysi özgarişdan keyin paydo bölganini tekşirişda.', en: 'To inspect the change that introduced a bug.', ru: 'Чтобы изучить изменение, после которого появилась ошибка.' },
    { uz: "Oxirgi commit'da nima özgarganini köring.", en: 'See what the latest commit changed.', ru: 'Посмотрите, что изменил последний коммит.' },
    gitFolder({ history: [{ message: 'Initial commit', files: { 'config.txt': 'port=80\n' } }, { message: 'Enable debug', files: { 'config.txt': 'port=80\ndebug=true\n' } }] }),
    (_s, line, r) => r.ok && used(line, 'show') && r.output.includes('+debug=true'),
    { group: 'history' }),

  lesson('blame', 'git blame', 'who wrote each line', 'git blame <file>',
    { uz: "Faylning har bir qatori qaysi commit'da yozilganini körsatadi.", en: 'Shows which commit wrote each line of a file.', ru: 'Показывает, каким коммитом написана каждая строка файла.' },
    { uz: 'Şubhali qator qaçon va nima uçun qöşilganini topişda.', en: 'To find when and why a suspicious line was added.', ru: 'Чтобы узнать, когда и зачем добавили подозрительную строку.' },
    { uz: "config.txt dagi debug qatori qaysi commit'da qöşilganini toping.", en: 'Find which commit added the debug line in config.txt.', ru: 'Узнайте, каким коммитом добавлена строка debug в config.txt.' },
    gitFolder({ history: [{ message: 'Initial commit', files: { 'config.txt': 'port=80\n' } }, { message: 'Enable debug', files: { 'config.txt': 'port=80\ndebug=true\n' } }] }),
    (_s, line, r) => r.ok && used(line, 'blame') && r.output.includes('debug=true'),
    { group: 'history' }),
];

const config = (mode: string) => ({ 'config.txt': `mode=${mode}\n` });
const FLAG = 'CT{g1t_r3m3mb3rs}';

export const gitChallenges: Challenge[] = [
  {
    id: 'first', difficulty: 1, points: 100,
    title: { uz: 'Birinçi commit', en: 'First commit', ru: 'Первый коммит' },
    story: { uz: 'Yangi loyiha papkasi tayyor, lekin tarix yöq. Hammasini boşidan saqlang.', en: 'A fresh project folder with no history. Start tracking it.', ru: 'Свежая папка проекта без истории. Начните вести её.' },
    task: { uz: 'Ombor yarating va app.txt ni commit qiling (izoh ixtiyoriy).', en: 'Create a repository and commit app.txt (any message).', ru: 'Создайте репозиторий и закоммитьте app.txt (любое сообщение).' },
    setup: { 'app.txt': 'version 1\n' },
    hints: [
      { uz: 'git init, söng git add, söng git commit -m.', en: 'git init, then git add, then git commit -m.', ru: 'git init, потом git add, потом git commit -m.' },
      { uz: 'git add app.txt; git commit -m "first"', en: 'git add app.txt; git commit -m "first"', ru: 'git add app.txt; git commit -m "first"' },
    ],
    check: (s) => !!repoOf(s) && head(s)?.files['app.txt'] === 'version 1\n',
  },
  {
    id: 'oops', difficulty: 2, points: 200,
    title: { uz: 'Sizib çiqqan kalit', en: 'Leaked key', ru: 'Утёкший ключ' },
    story: { uz: 'Hamkasbingiz tasodifan secret.key ni commit qilib yubordi. Hali heç kimga yubormagan.', en: 'A teammate committed secret.key by accident. Nothing was shared yet.', ru: 'Коллега случайно закоммитил secret.key. Пока ничего не опубликовано.' },
    task: { uz: 'Xato commit\'ni bekor qiling: secret.key tarixdan ham, papkadan ham yöqolsin.', en: 'Undo the bad commit so secret.key is gone from history and from the folder.', ru: 'Отмените плохой коммит: secret.key должен исчезнуть и из истории, и из папки.' },
    setup: gitFolder({ history: [{ message: 'Initial commit', files: app }, { message: 'Add config', files: { ...app, 'secret.key': 'AKIA-DO-NOT-LEAK\n' } }] }),
    hints: [
      { uz: 'git log bilan tarixni köring.', en: 'Look at the history with git log.', ru: 'Посмотрите историю через git log.' },
      { uz: 'git reset --hard HEAD~1', en: 'git reset --hard HEAD~1', ru: 'git reset --hard HEAD~1' },
    ],
    check: (s) => logOrder(repoOf(s)!).every((c) => !('secret.key' in c.files)) && text(s, 'secret.key') === undefined && head(s)?.message === 'Initial commit',
  },
  {
    id: 'history', difficulty: 2, points: 250,
    title: { uz: 'Tarix esda saqlaydi', en: 'History remembers', ru: 'История помнит' },
    story: { uz: 'Biri flag.txt ni öçirib yubordi, lekin Git heç narsani unutmaydi.', en: 'Someone deleted flag.txt, but Git never forgets.', ru: 'Кто-то удалил flag.txt, но Git ничего не забывает.' },
    task: { uz: 'Tarixdan flagni toping va submit CT{...} bilan yuboring.', en: 'Find the flag in the history and send it with submit CT{...}.', ru: 'Найдите флаг в истории и отправьте через submit CT{...}.' },
    setup: gitFolder({ history: [{ message: 'Initial commit', files: app }, { message: 'Add flag', files: { ...app, 'flag.txt': `${FLAG}\n` } }, { message: 'Remove flag', files: app }] }),
    hints: [
      { uz: 'git log --oneline barça commit\'larni körsatadi.', en: 'git log --oneline lists every commit.', ru: 'git log --oneline показывает все коммиты.' },
      { uz: 'git show <commit> — öşa commit\'da nima qöşilganini körsatadi.', en: 'git show <commit> prints what that commit added.', ru: 'git show <commit> показывает, что добавил этот коммит.' },
    ],
    check: (_s, line) => line === `submit ${FLAG}`,
  },
  {
    id: 'conflict', difficulty: 3, points: 350,
    title: { uz: 'Konflikt', en: 'Merge conflict', ru: 'Конфликт слияния' },
    story: { uz: 'Ikki kişi config.txt ni turliça özgartirdi. Git qaysi biri töğriligini bilmaydi.', en: 'Two people changed config.txt differently. Git cannot guess which is right.', ru: 'Двое по-разному изменили config.txt. Git не знает, какой вариант верный.' },
    task: { uz: 'feature ni main\'ga birlaştiring va konfliktni hal qiling: config.txt da mode=secure qolsin. Birlaştiriş commit\'ini tugating.', en: 'Merge feature into main and resolve the conflict so config.txt says mode=secure. Finish the merge commit.', ru: 'Влейте feature в main и разрешите конфликт: в config.txt должно остаться mode=secure. Завершите коммит слияния.' },
    setup: gitFolder({
      history: [{ message: 'Add config', files: config('basic') }, { message: 'Harden config', files: config('secure'), from: 0 }, { message: 'Speed up config', files: config('fast'), from: 0 }],
      refs: { main: 1, feature: 2 },
    }),
    hints: [
      { uz: 'git merge feature — konflikt çiqadi, config.txt ni oçib körin.', en: 'git merge feature will report a conflict; open config.txt.', ru: 'git merge feature сообщит о конфликте; откройте config.txt.' },
      { uz: 'Faylni echo "mode=secure" > config.txt bilan qayta yozing.', en: 'Rewrite the file with echo "mode=secure" > config.txt.', ru: 'Перепишите файл: echo "mode=secure" > config.txt.' },
      { uz: 'Keyin git add config.txt va git commit -m "Merge".', en: 'Then git add config.txt and git commit -m "Merge".', ru: 'Затем git add config.txt и git commit -m "Merge".' },
    ],
    check: (s) => head(s)?.parents.length === 2 && text(s, 'config.txt') === 'mode=secure\n' && headFiles(repoOf(s)!)['config.txt'] === 'mode=secure\n',
  },
  {
    id: 'hotfix', difficulty: 3, points: 300,
    title: { uz: 'Faqat tuzatiş', en: 'Only the fix', ru: 'Только исправление' },
    story: { uz: 'main\'da xato bor (timeout=0). Tuzatiş feature şoxida, tugallanmagan iş bilan yonma-yon yotibdi.', en: 'main has a bug (timeout=0). The fix sits on feature, next to unfinished work.', ru: 'В main есть ошибка (timeout=0). Исправление лежит в feature рядом с незаконченной работой.' },
    task: { uz: 'Faqat tuzatişni main\'ga oling: config.txt da timeout=30 bölsin, ui.txt esa köçmasin.', en: 'Bring only the fix into main: config.txt must say timeout=30 and ui.txt must not come along.', ru: 'Заберите в main только исправление: в config.txt должно быть timeout=30, а ui.txt переноситься не должен.' },
    setup: gitFolder({
      history: [{ message: 'Add config', files: { 'config.txt': 'timeout=0\n' } }, { message: 'WIP new UI', files: { 'config.txt': 'timeout=0\n', 'ui.txt': 'half done\n' } }, { message: 'Fix timeout', files: { 'config.txt': 'timeout=30\n', 'ui.txt': 'half done\n' } }],
      refs: { main: 0, feature: 2 }, head: 'main',
    }),
    hints: [
      { uz: 'git log feature --oneline feature tarixini körsatadi.', en: 'git log feature --oneline shows the history of feature.', ru: 'git log feature --oneline показывает историю feature.' },
      { uz: 'git cherry-pick feature — şoxning faqat oxirgi commit\'ini oladi.', en: 'git cherry-pick feature takes only the last commit of that branch.', ru: 'git cherry-pick feature берёт только последний коммит ветки.' },
    ],
    check: (s) => repoOf(s)?.head === 'main' && text(s, 'config.txt') === 'timeout=30\n' && text(s, 'ui.txt') === undefined && head(s)?.parents.length === 1,
  },
  {
    id: 'sync', difficulty: 3, points: 300,
    title: { uz: 'Rad etilgan push', en: 'Rejected push', ru: 'Отклонённый push' },
    story: { uz: 'Siz commit qildingiz, hamkasbingiz esa sizdan oldin serverga boşqa fayl yubordi. Oddiy push rad etiladi.', en: 'You committed, but a teammate pushed another file before you. A plain push is rejected.', ru: 'Вы сделали коммит, но коллега раньше отправил на сервер другой файл. Обычный push отклоняется.' },
    task: { uz: 'Hamkasbingiz işini oling va ikkala işni ham serverga yuboring.', en: 'Get your teammate\'s work and push both pieces of work to the server.', ru: 'Получите работу коллеги и отправьте обе работы на сервер.' },
    setup: gitFolder({
      history: [{ message: 'Initial commit', files: app }, { message: 'Add my notes', files: { ...app, 'mine.txt': 'my notes\n' } }],
      remote: { pushed: 0, ahead: [{ message: 'Teammate adds docs', files: { ...app, 'remote.txt': 'from teammate\n' } }] },
    }),
    hints: [
      { uz: 'git push ni sinab, nima deyişini öqing.', en: 'Try git push and read what it says.', ru: 'Попробуйте git push и прочитайте сообщение.' },
      { uz: 'Avval git pull, keyin git push.', en: 'First git pull, then git push.', ru: 'Сначала git pull, потом git push.' },
    ],
    check: (s) => {
      const repo = repoOf(s);
      const tip = head(s);
      return !!repo?.remote && !!tip && repo.remote.refs.main === tip.id && 'mine.txt' in tip.files && 'remote.txt' in tip.files;
    },
  },
];

export const gitPlayground = gitFolder({
  history: [{ message: 'Initial commit', files: { 'readme.txt': 'Git practice. Type help.\n', 'app.txt': 'version 1\n' } }],
  remote: { pushed: 0 },
});
