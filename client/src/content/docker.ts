// Docker yo'nalishi: image, konteyner, port, Dockerfile va compose
import type { Tree } from '../terminal/fs';
import { dockerFolder, stateOf } from '../terminal/docker';
import type { Shell } from '../terminal/shell';
import type { Challenge, Check, Lesson, Text } from './recruit';

const t = (uz: string, en: string, ru: string): Text => ({ uz, en, ru });

const lesson = (
  id: string, command: string, full: string, syntax: string, what: Text, when: Text, task: Text,
  setup: Tree, check: Check, extra: Pick<Lesson, 'group'> = {},
): Lesson => ({ id, command, full, syntax, what, when, task, setup, check, ...extra });

const used = (line: string, ...words: string[]) => {
  const parts = line.trim().split(/\s+/);
  return parts[0] === 'docker' && words.every((w, i) => (w.startsWith('-') ? parts.slice(1).includes(w) : parts[i + 1] === w));
};
const typed = (shell: Shell, pattern: RegExp) => shell.history.some((line) => pattern.test(line));

export const dockerLessons: Lesson[] = [
  lesson('hello', 'docker run', 'first container', 'docker run hello-world',
    t("docker run image'dan konteyner yaratib, işga tuşiradi. Image local bölmasa, Docker Hub'dan özi yuklab oladi.", 'docker run creates a container from an image and starts it. If the image is not local, Docker downloads it from Docker Hub.', 'docker run создаёт контейнер из образа и запускает его. Если образа нет локально, Docker сам скачает его с Docker Hub.'),
    t("Docker örnatilgani va işlayotganini tekşiriş uçun birinçi qadam.", 'The first step to check that Docker is installed and working.', 'Первый шаг, чтобы проверить, что Docker установлен и работает.'),
    t('hello-world konteynerini işlating.', 'Run the hello-world container.', 'Запустите контейнер hello-world.'),
    dockerFolder({}),
    (_s, line, r) => r.ok && used(line, 'run', 'hello-world') && r.output.includes('Hello from Docker!'),
    {}),

  lesson('pull', 'docker pull', 'download an image', 'docker pull alpine',
    t("pull image'ni Docker Hub'dan kompyuteringizga yuklaydi, lekin işga tuşirmaydi. Image — konteyner uçun qolip.", 'pull downloads an image from Docker Hub without running it. An image is the template for containers.', 'pull скачивает образ с Docker Hub, но не запускает его. Образ — шаблон для контейнеров.'),
    t("Image'ni oldindan tayyorlab qöyiş yoki yangilaş uçun.", 'To prepare or update an image in advance.', 'Чтобы заранее подготовить или обновить образ.'),
    t("alpine image'ini yuklang.", 'Download the alpine image.', 'Скачайте образ alpine.'),
    dockerFolder({}),
    (s) => stateOf(s).images.some((i) => i.repo === 'alpine') && typed(s, /^docker pull\b/),
    {}),

  lesson('images', 'docker images', 'list images', 'docker images',
    t("images kompyuteringizdagi image'lar röyxatini körsatadi: nomi, teg, hajmi.", 'images lists the images on your machine: name, tag and size.', 'images показывает образы на вашем компьютере: имя, тег и размер.'),
    t("Qaysi image'lar disk joyini egallab turganini bilişda.", 'To see which images are taking up disk space.', 'Чтобы узнать, какие образы занимают место на диске.'),
    t("Mavjud image'lar röyxatini çiqaring.", 'Print the list of local images.', 'Выведите список локальных образов.'),
    dockerFolder({ images: [{ name: 'nginx' }, { name: 'alpine' }, { name: 'redis' }] }),
    (_s, line, r) => r.ok && used(line, 'images') && r.output.includes('nginx') && r.output.includes('redis'),
    {}),

  lesson('run', 'docker run image cmd', 'one-off command', 'docker run alpine echo hello',
    t('Image nomidan keyin buyruq yozilsa, konteyner şuni bajarib tugaydi. Konteyner içidagi buyruq sizning kompyuteringizga tegmaydi.', 'A command after the image name runs inside the container, which exits when it finishes. Nothing touches your own machine.', 'Команда после имени образа выполняется в контейнере, который завершается по её окончании. Ваш компьютер при этом не затрагивается.'),
    t('Toza muhitda tez bir buyruq sinab körişda.', 'To try a quick command in a clean environment.', 'Чтобы быстро попробовать команду в чистой среде.'),
    t('alpine konteynerida «hello» deb çiqaring.', 'Print "hello" inside an alpine container.', 'Выведите «hello» в контейнере alpine.'),
    dockerFolder({ images: [{ name: 'alpine' }] }),
    (_s, line, r) => r.ok && used(line, 'run', 'alpine') && r.output.trim() === 'hello',
    {}),

  lesson('ps', 'docker ps', 'list containers', 'docker ps [-a]',
    t("ps işlayotgan konteynerlarni körsatadi. -a töxtaganlarini ham qöşadi.", 'ps shows running containers. -a adds the stopped ones too.', 'ps показывает работающие контейнеры. -a добавляет и остановленные.'),
    t('Nima işlayotganini va nima yiqilganini bilişda.', 'To see what is running and what has crashed.', 'Чтобы узнать, что работает, а что упало.'),
    t("Hamma konteynerlarni (töxtaganlarini ham) körsating.", 'Show all containers, including stopped ones.', 'Покажите все контейнеры, включая остановленные.'),
    dockerFolder({ containers: [{ name: 'web', image: 'nginx', ports: ['8080:80'] }, { name: 'job', image: 'alpine', running: false }] }),
    (_s, line, r) => r.ok && used(line, 'ps', '-a') && r.output.includes('job') && r.output.includes('web'),
    {}),

  lesson('detach', 'docker run -d', 'run in background', 'docker run -d --name web nginx',
    t('-d konteynerni fonda işlatadi, --name unga nom beradi. Server dasturlari (nginx, redis) şunday işga tuşiriladi.', '-d runs the container in the background and --name gives it a name. Servers such as nginx or redis are started this way.', '-d запускает контейнер в фоне, --name даёт ему имя. Так запускают серверы вроде nginx или redis.'),
    t('Veb-server yoki baza doimiy işlab turişi kerak bölganda.', 'When a web server or database has to keep running.', 'Когда веб-серверу или базе нужно работать постоянно.'),
    t('nginx ni fonda, web nomi bilan işga tuşiring.', 'Start nginx in the background with the name web.', 'Запустите nginx в фоне с именем web.'),
    dockerFolder({ images: [{ name: 'nginx' }] }),
    (s) => stateOf(s).containers.some((c) => c.name === 'web' && c.status === 'running' && c.image.startsWith('nginx')),
    { group: 'containers' }),

  lesson('ports', '-p', 'publish a port', 'docker run -d -p 8080:80 nginx',
    t('-p 8080:80 — konteyner içidagi 80-portni sizning kompyuteringizning 8080-portiga ulaydi. Şundan keyin localhost:8080 konteynerga olib boradi.', '-p 8080:80 connects port 80 inside the container to port 8080 on your machine. After that, localhost:8080 reaches the container.', '-p 8080:80 соединяет порт 80 в контейнере с портом 8080 вашего компьютера. После этого localhost:8080 ведёт в контейнер.'),
    t('Brauzer yoki curl konteynerdagi saytga kira olişi uçun.', 'So a browser or curl can reach the site inside the container.', 'Чтобы браузер или curl могли открыть сайт в контейнере.'),
    t('nginx ni 8080 portga ulab işga tuşiring va curl localhost:8080 bilan oçing.', 'Start nginx on port 8080 and open it with curl localhost:8080.', 'Запустите nginx на порту 8080 и откройте его через curl localhost:8080.'),
    dockerFolder({ images: [{ name: 'nginx' }] }),
    (_s, line, r) => r.ok && /^curl\b/.test(line) && r.output.includes('Welcome to nginx!'),
    { group: 'containers' }),

  lesson('logs', 'docker logs', 'read the output', 'docker logs <name>',
    t('logs konteyner çiqargan matnni körsatadi: xatolar va işga tuşiş xabarlari şu yerda.', 'logs shows what the container printed: errors and start-up messages live here.', 'logs показывает всё, что вывел контейнер: ошибки и сообщения запуска.'),
    t('Konteyner nima uçun işlamayotganini aniqlaşda eng birinçi qadam.', 'The first step when finding out why a container misbehaves.', 'Первый шаг, когда нужно понять, почему контейнер ведёт себя плохо.'),
    t('web konteynerining logini çiqaring.', 'Print the logs of the web container.', 'Выведите логи контейнера web.'),
    dockerFolder({ containers: [{ name: 'web', image: 'nginx', logs: ['nginx: ready for start up', 'GET / 200'] }] }),
    (_s, line, r) => r.ok && used(line, 'logs') && r.output.includes('ready for start up'),
    { group: 'containers' }),

  lesson('exec', 'docker exec', 'run inside', 'docker exec <name> command',
    t('exec işlayotgan konteyner içida buyruq bajaradi. -it sh bilan içiga kirib, qobiqda işlasa böladi.', 'exec runs a command inside a running container. With -it sh you can step inside and work in its shell.', 'exec выполняет команду внутри работающего контейнера. С -it sh можно зайти внутрь и работать в его оболочке.'),
    t('Konteyner içidagi fayl yoki sozlamani tekşiriş uçun.', 'To inspect a file or setting inside a container.', 'Чтобы проверить файл или настройку внутри контейнера.'),
    t("web içidagi /usr/share/nginx/html/index.html faylini cat bilan öqing.", 'Read /usr/share/nginx/html/index.html inside web with cat.', 'Прочитайте внутри web файл /usr/share/nginx/html/index.html через cat.'),
    dockerFolder({ containers: [{ name: 'web', image: 'nginx' }] }),
    (_s, line, r) => r.ok && used(line, 'exec', 'web') && r.output.includes('Welcome to nginx'),
    { group: 'containers' }),

  lesson('interactive', 'docker run -it', 'step inside', 'docker run -it alpine sh',
    t('-it konteyner içida haqiqiy qobiq oçadi: promptingiz özgaradi, buyruqlar konteynerda bajariladi. exit bilan çiqiladi.', '-it opens a real shell inside the container: your prompt changes and commands run there. Leave with exit.', '-it открывает настоящую оболочку внутри контейнера: приглашение меняется, команды выполняются там. Выход — exit.'),
    t("Konteynerni qölda tekşiriş yoki sinab körişda.", 'To explore or test a container by hand.', 'Чтобы вручную исследовать или проверить контейнер.'),
    t('alpine ga -it bilan kiring, cat /etc/os-release ni işlating va exit bilan çiqing.', 'Enter alpine with -it, run cat /etc/os-release and leave with exit.', 'Зайдите в alpine через -it, выполните cat /etc/os-release и выйдите через exit.'),
    dockerFolder({ images: [{ name: 'alpine' }] }),
    (s, line) => line === 'exit' && !s.session && typed(s, /^docker run -it alpine/) && s.input.includes('cat /etc/os-release'),
    { group: 'containers' }),

  lesson('env', '-e', 'environment variables', 'docker run -e NAME=value image',
    t('-e konteynerga muhit özgaruvçisini beradi. Sozlamalar (parol, manzil) şu yöl bilan uzatiladi.', '-e passes an environment variable into the container. Settings such as passwords and addresses travel this way.', '-e передаёт в контейнер переменную окружения. Так передают настройки: пароли, адреса.'),
    t("Image'ni qayta yiğmasdan sozlamani almaştiriş uçun.", 'To change a setting without rebuilding the image.', 'Чтобы менять настройку без пересборки образа.'),
    t("alpine ni -e MODE=prod bilan işlatib, env buyruği bilan özgaruvçini körsating.", 'Run alpine with -e MODE=prod and show the variable with the env command.', 'Запустите alpine с -e MODE=prod и покажите переменную командой env.'),
    dockerFolder({ images: [{ name: 'alpine' }] }),
    (_s, line, r) => r.ok && /-e\s+MODE=prod/.test(line) && /(^|\n)MODE=prod($|\n)/.test(r.output),
    { group: 'containers' }),

  lesson('stop', 'docker stop', 'stop a container', 'docker stop <name>',
    t("stop işlayotgan konteynerni töxtatadi. U o'çmaydi: keyin start bilan qayta yoqsa böladi.", 'stop halts a running container. It is not deleted: you can start it again later.', 'stop останавливает работающий контейнер. Он не удаляется: позже его можно снова запустить.'),
    t('Xizmatni vaqtinça öçirişda.', 'To switch a service off for a while.', 'Чтобы временно выключить сервис.'),
    t("web konteynerini töxtating.", 'Stop the web container.', 'Остановите контейнер web.'),
    dockerFolder({ containers: [{ name: 'web', image: 'nginx', ports: ['8080:80'] }] }),
    (s) => stateOf(s).containers.find((c) => c.name === 'web')?.status === 'exited',
    { group: 'containers' }),

  lesson('start', 'docker start', 'start again', 'docker start <name>',
    t("start töxtagan konteynerni qayta yoqadi: nomi, sozlamalari va portlari avvalgidek qoladi. restart — töxtatib, yana yoqadi.", 'start brings a stopped container back with the same name, settings and ports. restart stops and starts it in one go.', 'start снова запускает остановленный контейнер с прежним именем, настройками и портами. restart останавливает и запускает за один шаг.'),
    t("Töxtagan xizmatni yöqotmasdan qaytariş uçun.", 'To bring a stopped service back without losing its setup.', 'Чтобы вернуть остановленный сервис, не теряя настроек.'),
    t("Töxtagan web konteynerini qayta yoqing.", 'Start the stopped web container again.', 'Снова запустите остановленный контейнер web.'),
    dockerFolder({ containers: [{ name: 'web', image: 'nginx', running: false, ports: ['8080:80'] }] }),
    (s) => stateOf(s).containers.find((c) => c.name === 'web')?.status === 'running',
    { group: 'containers' }),

  lesson('rm', 'docker rm', 'remove containers', 'docker rm <name> ; docker rm -f <name>',
    t('rm konteynerni butunlay öçiradi. Işlayotganni faqat -f (majburan) bilan öçirsa böladi.', 'rm deletes a container for good. A running one can only be removed with -f (force).', 'rm удаляет контейнер насовсем. Работающий можно удалить только с -f (принудительно).'),
    t("Keraksiz konteynerlar töplanib qolmasligi uçun.", 'So unused containers do not pile up.', 'Чтобы ненужные контейнеры не копились.'),
    t("old (töxtagan) ni oddiy, web (işlayotgan) ni -f bilan öçiring.", 'Remove the stopped old normally and the running web with -f.', 'Удалите остановленный old обычным способом, а работающий web — с -f.'),
    dockerFolder({ containers: [{ name: 'old', image: 'alpine', running: false }, { name: 'web', image: 'nginx' }] }),
    (s) => stateOf(s).containers.length === 0 && typed(s, /^docker rm -f web$/),
    { group: 'containers' }),

  lesson('dockerfile', 'docker build', 'build your own image', 'docker build -t myapp .',
    t("Dockerfile — image'ni qanday yiğişni yozuvçi fayl: FROM (asos), COPY (fayl qöşiş), RUN (buyruq), CMD (işga tuşganda nima qilişi). build undan image yasaydi.", 'A Dockerfile describes how to build an image: FROM (the base), COPY (add files), RUN (commands) and CMD (what to do on start). build turns it into an image.', 'Dockerfile описывает, как собрать образ: FROM (основа), COPY (добавить файлы), RUN (команды), CMD (что делать при запуске). build превращает его в образ.'),
    t('Özingizning dasturingizni boşqa maşinada ham bir xil işlatiş uçun.', 'To run your own program the same way on any machine.', 'Чтобы ваша программа одинаково запускалась на любой машине.'),
    t("Joriy papkadagi Dockerfile'dan myapp image'ini yiğing va uni docker run bilan işga tuşiring.", 'Build the image myapp from the Dockerfile in this folder and run it with docker run.', 'Соберите образ myapp из Dockerfile в этой папке и запустите его через docker run.'),
    dockerFolder({ images: [{ name: 'alpine' }] }, { Dockerfile: 'FROM alpine\nCOPY app.sh /app.sh\nRUN chmod +x /app.sh\nCMD ["sh", "/app.sh"]\n', 'app.sh': 'echo "hello from myapp"\n' }),
    (_s, line, r) => r.ok && used(line, 'run', 'myapp') && r.output.trim() === 'hello from myapp',
    { group: 'images' }),

  lesson('volume', 'docker volume', 'keep data', 'docker volume create data ; docker run -v data:/data ...',
    t("Konteyner öçsa, içidagi ma'lumot ham yöqoladi. Hajm (volume) ma'lumotni konteynerdan taşqarida saqlaydi; -v nom:yöl bilan ulanadi.", 'When a container is deleted its data goes with it. A volume keeps data outside the container; attach it with -v name:path.', 'Когда контейнер удаляется, его данные пропадают. Том (volume) хранит данные вне контейнера; подключается через -v имя:путь.'),
    t("Baza fayllari kabi muhim ma'lumotni saqlab qolişda.", 'To keep important data such as database files.', 'Чтобы сохранить важные данные, например файлы базы.'),
    t('data hajmini yarating va uni /data ga ulab alpine da «saved» deb çiqaring.', 'Create a volume data and attach it at /data while printing "saved" in alpine.', 'Создайте том data и подключите его в /data, выведя в alpine «saved».'),
    dockerFolder({ images: [{ name: 'alpine' }] }),
    (s) => stateOf(s).volumes.includes('data') && stateOf(s).containers.some((c) => c.volumes.includes('data:/data')),
    { group: 'images' }),

  lesson('network', 'docker network', 'connect containers', 'docker network create backend',
    t('Bir tarmoqdagi konteynerlar bir-birini nomi bilan topadi. network create tarmoq yaratadi, --network esa konteynerni unga ulaydi.', 'Containers on the same network find each other by name. network create makes one and --network attaches a container to it.', 'Контейнеры в одной сети находят друг друга по имени. network create создаёт сеть, а --network подключает к ней контейнер.'),
    t('Ilova va bazani bir-biriga ulaşda, taşqariga öçiq qoldirmasdan.', 'To link an app and its database without exposing them to the outside.', 'Чтобы связать приложение и базу, не открывая их наружу.'),
    t("backend tarmoğini yarating va api nomli alpine konteynerini (sleep 300) şu tarmoqda işga tuşiring.", 'Create a network backend and start an alpine container named api (sleep 300) on it.', 'Создайте сеть backend и запустите в ней контейнер alpine с именем api (sleep 300).'),
    dockerFolder({ images: [{ name: 'alpine' }] }),
    (s) => stateOf(s).networks.includes('backend') && stateOf(s).containers.some((c) => c.name === 'api' && c.network === 'backend' && c.status === 'running'),
    { group: 'images' }),

  lesson('compose', 'docker compose', 'several containers', 'docker compose up -d',
    t('docker-compose.yml bir neçta konteynerni (veb, baza...) bitta faylda tasvirlaydi. compose up -d hammasini birdan yoqadi, down esa öçiradi.', 'docker-compose.yml describes several containers (web, database...) in one file. compose up -d starts them all and down removes them.', 'docker-compose.yml описывает сразу несколько контейнеров (веб, база...) в одном файле. compose up -d запускает все, down удаляет.'),
    t("Butun loyihani bitta buyruq bilan kötarişda.", 'To bring up a whole project with a single command.', 'Чтобы поднять весь проект одной командой.'),
    t('shop papkasiga kiring va compose bilan loyihani fonda işga tuşiring.', 'Enter the shop folder and start the project in the background with compose.', 'Зайдите в папку shop и запустите проект в фоне через compose.'),
    dockerFolder({}, { shop: { 'docker-compose.yml': 'services:\n  web:\n    image: nginx\n    ports:\n      - "8081:80"\n  cache:\n    image: redis\n' } }),
    (s) => stateOf(s).containers.filter((c) => c.project === 'shop' && c.status === 'running').length === 2 && typed(s, /^docker compose up -d$/),
    { group: 'images' }),

  lesson('rmi', 'docker rmi', 'remove an image', 'docker rmi <image>',
    t("rmi keraksiz image'ni diskdan öçiradi.", 'rmi deletes an image you no longer need.', 'rmi удаляет ненужный образ с диска.'),
    t('Disk töla bölganda yoki eski versiyani tozalaşda.', 'When the disk fills up or to clean old versions.', 'Когда диск заполняется или нужно убрать старые версии.'),
    t("redis image'ini öçiring.", 'Delete the redis image.', 'Удалите образ redis.'),
    dockerFolder({ images: [{ name: 'nginx' }, { name: 'redis' }] }),
    (s) => !stateOf(s).images.some((i) => i.repo === 'redis') && stateOf(s).images.some((i) => i.repo === 'nginx') && typed(s, /^docker (rmi|image rm)\b/),
    { group: 'images' }),
];

const FLAG = 'CT{d0ck3r_p0rts}';

const challenge = (
  id: string, difficulty: 1 | 2 | 3, points: number, title: Text, story: Text, task: Text, setup: Tree, hints: Text[], check: Check,
): Challenge => ({ id, difficulty, points, title, story, task, setup, hints, check });

export const dockerChallenges: Challenge[] = [
  challenge('webserver', 2, 200,
    t('Içki portal', 'The internal portal', 'Внутренний портал'),
    t('Jamoa image yuklagan: cyber/site:1.0. Unda içki portal bor, lekin heç kim uni işga tuşirmagan.', 'Your team pushed the image cyber/site:1.0. It holds an internal portal, but nobody has started it.', 'Команда выложила образ cyber/site:1.0. В нём внутренний портал, но никто его не запускал.'),
    t('Image\'ni fonda 8080 portga ulab işga tuşiring, sahifani curl bilan oçing va undagi flagni submit CT{...} bilan yuboring.', 'Start the image in the background on port 8080, open the page with curl and send the flag with submit CT{...}.', 'Запустите образ в фоне на порту 8080, откройте страницу через curl и отправьте флаг через submit CT{...}.'),
    dockerFolder({ images: [{ name: 'cyber/site:1.0', kind: 'daemon', port: 80, web: `<h1>Internal portal</h1>\n<!-- ${FLAG} -->` }] }),
    [
      t('docker run -d -p 8080:80 cyber/site:1.0', 'docker run -d -p 8080:80 cyber/site:1.0', 'docker run -d -p 8080:80 cyber/site:1.0'),
      t('Keyin curl localhost:8080 — sahifa kodida flag bor.', 'Then curl localhost:8080 — the flag is in the page source.', 'Затем curl localhost:8080 — флаг в коде страницы.'),
    ],
    (_s, line) => line === `submit ${FLAG}`),

  challenge('cleanup', 2, 250,
    t('Katta tozalaş', 'Spring cleaning', 'Генеральная уборка'),
    t('Serverda eski, töxtagan konteynerlar töplanib qolgan. Işlayotgan web esa tegmasligi kerak.', 'The server is full of old stopped containers. The running web must not be touched.', 'На сервере накопились старые остановленные контейнеры. Работающий web трогать нельзя.'),
    t('Hamma töxtagan konteynerlarni öçiring; faqat web işlaşda qolsin.', 'Remove every stopped container; only web may stay, still running.', 'Удалите все остановленные контейнеры; должен остаться только работающий web.'),
    dockerFolder({
      containers: [
        { name: 'web', image: 'nginx', ports: ['80:80'] },
        { name: 'old1', image: 'alpine', running: false },
        { name: 'old2', image: 'alpine', running: false, code: 1 },
        { name: 'old3', image: 'alpine', running: false, code: 137 },
      ],
    }),
    [
      t('docker ps -a bilan hammasini körin.', 'See everything with docker ps -a.', 'Посмотрите всё через docker ps -a.'),
      t('docker rm old1 old2 old3', 'docker rm old1 old2 old3', 'docker rm old1 old2 old3'),
    ],
    (s) => {
      const list = stateOf(s).containers;
      return list.length === 1 && list[0].name === 'web' && list[0].status === 'running';
    }),

  challenge('rescue', 3, 300,
    t('Yiqilgan API', 'The crashed API', 'Упавший API'),
    t('api konteyneri yiqilgan. Hamkasbingiz «işlamayapti» dedi, xolos.', 'The api container has crashed. Your teammate only said "it does not work".', 'Контейнер api упал. Коллега сказал лишь «не работает».'),
    t('Sababini logdan toping va api ni töğri muhit özgaruvçisi bilan (DB_HOST=db) qayta işga tuşiring.', 'Find the cause in the logs and bring api back with the right environment variable (DB_HOST=db).', 'Найдите причину в логах и верните api с нужной переменной окружения (DB_HOST=db).'),
    dockerFolder({
      images: [{ name: 'cyber/api:2.0', kind: 'daemon', port: 3000, requires: ['DB_HOST'] }],
      containers: [{ name: 'api', image: 'cyber/api:2.0', running: false, code: 1, logs: ['starting service...', 'fatal: missing required environment variable DB_HOST'] }],
    }),
    [
      t('docker logs api sababni aytadi.', 'docker logs api tells the cause.', 'docker logs api назовёт причину.'),
      t('Konteyner qayta yaratilişi kerak: docker rm api, keyin docker run -d --name api -e DB_HOST=db cyber/api:2.0', 'The container must be recreated: docker rm api, then docker run -d --name api -e DB_HOST=db cyber/api:2.0', 'Контейнер нужно пересоздать: docker rm api, затем docker run -d --name api -e DB_HOST=db cyber/api:2.0'),
    ],
    (s) => stateOf(s).containers.some((c) => c.name === 'api' && c.status === 'running' && c.env.includes('DB_HOST=db'))),
];

export const dockerPlayground: Tree = dockerFolder(
  { images: [{ name: 'alpine' }, { name: 'nginx' }] },
  { 'readme.txt': 'Docker practice. Type help.\n' },
);
