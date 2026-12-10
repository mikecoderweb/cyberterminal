// Kubernetes yo'nalishi: pod, deployment va service (hammasi simulyatsiya)
import { clusterOf, kubeFolder, type Cluster } from '../terminal/k8s';
import type { Tree } from '../terminal/fs';
import type { Challenge, Check, Group, Lesson, Text } from './recruit';

const t = (uz: string, en: string, ru: string): Text => ({ uz, en, ru });
const lesson = (id: string, command: string, full: string, syntax: string, what: Text, when: Text, task: Text, setup: Tree, check: Check, group?: Group): Lesson =>
  ({ id, command, full, syntax, what, when, task, setup, check, group });

const basic: Partial<Cluster> = {
  pods: [
    { name: 'web', image: 'nginx', status: 'Running', logs: ['nginx started', 'GET / 200'] },
    { name: 'api', image: 'node:24', status: 'CrashLoopBackOff', logs: ['starting api', 'Error: DB_HOST is not set'] },
  ],
};
const withWeb: Partial<Cluster> = {
  deployments: [{ name: 'web', image: 'nginx:1.28', replicas: 2 }],
  pods: [1, 2].map((n) => ({ name: `web-${n}`, image: 'nginx:1.28', status: 'Running' as const, logs: ['nginx started'], deployment: 'web' })),
};
const ran = (command: RegExp, expected?: RegExp): Check => (_s, line, r) => r.ok && command.test(line.trim()) && (!expected || expected.test(r.output));
const deployment = (s: Parameters<Check>[0], name: string) => clusterOf(s).deployments.find((d) => d.name === name);

export const k8sPlayground: Tree = kubeFolder(basic, { 'app.yaml': 'name: shop\nimage: nginx\nreplicas: 2\n' });

export const k8sLessons: Lesson[] = [
  lesson('nodes', 'kubectl get nodes', 'list machines', 'kubectl get nodes',
    t('Kubernetes köp konteynerni bir neça serverda boşqaradi. Node — şu serverlardan biri.', 'Kubernetes runs many containers across several servers. A node is one of those servers.', 'Kubernetes управляет контейнерами на нескольких серверах. Node — один из них.'),
    t('Klaster soğlom ekanini tekşirişda.', 'To check the cluster is healthy.', 'Проверить, что кластер здоров.'),
    t('Klasterdagi serverlarni körsating.', 'Show the nodes of the cluster.', 'Покажите узлы кластера.'),
    kubeFolder({}), ran(/^kubectl\s+get\s+nodes?$/, /worker-1/)),
  lesson('pods', 'kubectl get pods', 'list pods', 'kubectl get pods',
    t('Pod — işlab turgan konteynerning Kubernetes dagi qobiği.', 'A pod is the wrapper Kubernetes puts around a running container.', 'Pod — обёртка Kubernetes вокруг работающего контейнера.'),
    t('Nima işlayapti, nima yiqilgan?', 'What is running and what has crashed?', 'Что работает, а что упало?'),
    t('Podlar röyxatini çiqaring.', 'List the pods.', 'Выведите список подов.'),
    kubeFolder(basic), ran(/^kubectl\s+get\s+(pods?|po)$/, /CrashLoopBackOff/)),
  lesson('describe', 'kubectl describe', 'details of a pod', 'kubectl describe pod NAME',
    t('Bitta pod haqida batafsil: image, holat va voqealar.', 'Everything about one pod: image, status and events.', 'Всё об одном поде: образ, статус и события.'),
    t('Pod nega işga tuşmayotganini aniqlaşda.', 'To learn why a pod will not start.', 'Выяснить, почему под не стартует.'),
    t('api podi haqida batafsil malumot oling.', 'Describe the api pod.', 'Получите описание пода api.'),
    kubeFolder(basic), ran(/^kubectl\s+describe\s+pods?[\s/]api$/, /BackOff/)),
  lesson('logs', 'kubectl logs', 'read pod logs', 'kubectl logs NAME',
    t('Pod içidagi dastur yozgan xabarlar.', 'The messages written by the program inside the pod.', 'Сообщения программы внутри пода.'),
    t('Xatoning haqiqiy sababini topişda.', 'To find the real cause of an error.', 'Найти настоящую причину ошибки.'),
    t('api podining loglarini öqing.', 'Read the logs of the api pod.', 'Прочитайте логи пода api.'),
    kubeFolder(basic), ran(/^kubectl\s+logs\s+api$/, /DB_HOST/)),

  lesson('delete', 'kubectl delete', 'remove a pod', 'kubectl delete pod NAME',
    t('Podni öçiradi. Deployment boşqarsa, örniga yangisi paydo böladi.', 'Deletes a pod. If a deployment manages it, a new one takes its place.', 'Удаляет под. Если им управляет deployment, появится новый.'),
    t('Qotib qolgan yoki keraksiz podni olib taşlaş.', 'Removing a stuck or unwanted pod.', 'Убрать зависший или ненужный под.'),
    t('api podini öçiring.', 'Delete the api pod.', 'Удалите под api.'),
    kubeFolder(basic), (s) => !clusterOf(s).pods.some((p) => p.name === 'api') && clusterOf(s).pods.some((p) => p.name === 'web'), 'pods'),
  lesson('apply', 'kubectl apply', 'create from a file', 'kubectl apply -f app.yaml',
    t('YAML faylda nima kerakligini yozasiz, Kubernetes uni özi yaratadi.', 'You describe what you want in a YAML file and Kubernetes creates it.', 'Вы описываете желаемое в YAML, а Kubernetes создаёт это.'),
    t('Ilovani takrorlanadigan va kuzatiladigan tarzda joylaşda.', 'Deploying an app in a repeatable way.', 'Повторяемое развёртывание приложения.'),
    t('app.yaml ni qöllang.', 'Apply app.yaml.', 'Примените app.yaml.'),
    kubeFolder({}, { 'app.yaml': 'name: shop\nimage: nginx\nreplicas: 2\n' }), (s) => deployment(s, 'shop')?.replicas === 2, 'pods'),

  lesson('create', 'kubectl create deployment', 'run an app', 'kubectl create deployment NAME --image=IMAGE',
    t('Deployment — «şu ilovadan doim neçta nusxa işlab tursin» degan qoida.', 'A deployment is the rule "keep this many copies of my app running".', 'Deployment — правило «держи столько копий приложения».'),
    t('Yangi ilovani işga tuşirişda.', 'Launching a new application.', 'Запуск нового приложения.'),
    t('nginx image bilan web deployment yarating.', 'Create a deployment called web with the nginx image.', 'Создайте deployment web с образом nginx.'),
    kubeFolder({}), (s) => !!deployment(s, 'web')?.image.startsWith('nginx'), 'deploy'),
  lesson('scale', 'kubectl scale', 'more copies', 'kubectl scale deployment NAME --replicas=N',
    t('Ilova nusxalari sonini köpaytiradi yoki kamaytiradi.', 'Raises or lowers the number of copies.', 'Увеличивает или уменьшает число копий.'),
    t('Saytga odam köpayganda.', 'When more visitors arrive.', 'Когда посетителей стало больше.'),
    t('web ni 4 ta nusxaga yetkazing.', 'Scale web to 4 replicas.', 'Увеличьте web до 4 реплик.'),
    kubeFolder(withWeb), (s) => deployment(s, 'web')?.replicas === 4, 'deploy'),
  lesson('setimage', 'kubectl set image', 'update the version', 'kubectl set image deployment/NAME NAME=IMAGE',
    t('Ilovani yangi versiyaga ötkazadi.', 'Moves the app to a new version.', 'Переводит приложение на новую версию.'),
    t('Yangi reliz çiqarişda.', 'Shipping a new release.', 'Выпуск новой версии.'),
    t('web image ini nginx:1.29 ga yangilang.', 'Update web to the nginx:1.29 image.', 'Обновите web до образа nginx:1.29.'),
    kubeFolder(withWeb), (s) => deployment(s, 'web')?.image === 'nginx:1.29', 'deploy'),
  lesson('expose', 'kubectl expose', 'give it an address', 'kubectl expose deployment NAME --port=80',
    t('Service yaratadi: podlar özgarsa ham özgarmaydigan manzil.', 'Creates a service: a stable address even while pods change.', 'Создаёт service: постоянный адрес, даже когда поды меняются.'),
    t('Boşqa ilovalar sizning ilovangizni topa olişi uçun.', 'So other apps can find yours.', 'Чтобы другие приложения нашли ваше.'),
    t('web deployment ni 80-port bilan oçing.', 'Expose the web deployment on port 80.', 'Откройте deployment web на порту 80.'),
    kubeFolder(withWeb), (s) => clusterOf(s).services.some((x) => x.name === 'web' && x.port === 80), 'deploy'),
];

export const k8sChallenges: Challenge[] = [
  {
    id: 'crash', difficulty: 1, points: 50,
    title: t('Nega yiqildi?', 'Why did it crash?', 'Почему упал?'),
    story: t('payment podi qayta-qayta yiqilyapti. Dasturçi logga kod qoldirgan.', 'The payment pod keeps crashing. A developer left a code in its log.', 'Под payment постоянно падает. Разработчик оставил код в логе.'),
    task: t('Loglardan flagni toping va yuboring.', 'Find the flag in the logs and submit it.', 'Найдите флаг в логах и отправьте.'),
    setup: kubeFolder({ pods: [{ name: 'payment', image: 'shop:2', status: 'CrashLoopBackOff', logs: ['starting', 'panic: config missing', 'debug CT{r34d_th3_l0gs}'] }] }),
    hints: [t('kubectl get pods, keyin kubectl logs', 'kubectl get pods, then kubectl logs', 'kubectl get pods, затем kubectl logs')],
    check: (_s, line) => line === 'submit CT{r34d_th3_l0gs}',
  },
  {
    id: 'rogue', difficulty: 2, points: 75,
    title: t('Begona pod', 'The rogue pod', 'Чужой под'),
    story: t('Klasterda kimdir kripto-mayner işga tuşirgan.', 'Someone is running a crypto miner in your cluster.', 'Кто-то запустил майнер в вашем кластере.'),
    task: t('Maynerni toping va öçiring, boşqalarga tegmang.', 'Find the miner and delete it, leave the rest.', 'Найдите майнер и удалите, остальное не трогайте.'),
    setup: kubeFolder({ pods: [{ name: 'web', image: 'nginx', status: 'Running', logs: ['ok'] }, { name: 'helper', image: 'xmrig', status: 'Running', logs: ['mining...'] }, { name: 'db', image: 'postgres', status: 'Running', logs: ['ready'] }] }),
    hints: [t('IMAGE ustuniga qarang.', 'Look at the IMAGE column.', 'Посмотрите на столбец IMAGE.')],
    check: (s) => clusterOf(s).pods.length === 2 && !clusterOf(s).pods.some((p) => p.name === 'helper'),
  },
  {
    id: 'traffic', difficulty: 2, points: 100,
    title: t('Qora juma', 'Black Friday', 'Чёрная пятница'),
    story: t('Saytga odamlar yopirildi, ikkita nusxa yetmayapti.', 'Traffic is exploding and two copies are not enough.', 'Наплыв посетителей, двух копий не хватает.'),
    task: t('web ni 6 nusxaga yetkazing va 80-portda oçing.', 'Scale web to 6 replicas and expose it on port 80.', 'Увеличьте web до 6 реплик и откройте на порту 80.'),
    setup: kubeFolder(withWeb),
    hints: [t('Avval scale, keyin expose.', 'First scale, then expose.', 'Сначала scale, потом expose.')],
    check: (s) => deployment(s, 'web')?.replicas === 6 && clusterOf(s).services.some((x) => x.name === 'web' && x.port === 80),
  },
];
