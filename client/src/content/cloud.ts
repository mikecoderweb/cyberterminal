// Cloud Security yönalişi: AWS xavfsizligining boşlang'ich qadamlari (hammasi simulyatsiya, haqiqiy bulutga ulanmaydi)
import { cloudFolder, readCloud, type CloudState } from '../terminal/cloud';
import type { Tree } from '../terminal/fs';
import type { Challenge, Check, Lesson, Text } from './recruit';

const t = (uz: string, en: string, ru: string): Text => ({ uz, en, ru });

const lesson = (
  id: string, command: string, full: string, syntax: string, what: Text, when: Text, task: Text,
  setup: Tree, check: Check, extra: Pick<Lesson, 'group'> = {},
): Lesson => ({ id, command, full, syntax, what, when, task, setup, check, ...extra });

const challenge = (id: string, difficulty: 1 | 2 | 3, points: number, title: Text, story: Text, task: Text, setup: Tree, hints: Text[], check: Check): Challenge => ({
  id, difficulty, points, title, story, task, setup, hints, check,
});

const out = (r: { output: string }) => r.output.trim();

const STATE: CloudState = {
  account: '123456789012',
  me: 'auditor',
  buckets: [
    { name: 'customer-exports', acl: 'public-read', objects: ['customers.csv', 'invoices-2026.zip'] },
    { name: 'website-assets', acl: 'public-read', objects: ['logo.png', 'style.css'] },
    { name: 'app-logs', acl: 'private', objects: ['app-2026-11.log'] },
  ],
  users: [
    { name: 'analyst', mfa: true, policies: ['ReadOnlyAccess'] },
    { name: 'intern', mfa: false, policies: ['AdministratorAccess'] },
    { name: 'deploy', mfa: false, policies: ['AmazonEC2FullAccess'] },
  ],
  groups: [
    { id: 'sg-web', name: 'web-servers', ingress: [{ port: 80, cidr: '0.0.0.0/0' }, { port: 443, cidr: '0.0.0.0/0' }, { port: 22, cidr: '0.0.0.0/0' }] },
    { id: 'sg-db', name: 'database', ingress: [{ port: 3306, cidr: '10.0.0.0/16' }] },
  ],
};
const lab = (extra: Tree = {}): Tree => cloudFolder(STATE, extra);

const bucket = (s: Parameters<Check>[0], name: string) => readCloud(s)?.buckets.find((b) => b.name === name);
const user = (s: Parameters<Check>[0], name: string) => readCloud(s)?.users.find((u) => u.name === name);
const group = (s: Parameters<Check>[0], id: string) => readCloud(s)?.groups.find((g) => g.id === id);

export const cloudLessons: Lesson[] = [
  lesson('whoami', 'aws sts', 'who am I', 'aws sts get-caller-identity',
    t('Bulutda ham «men kimman?» savoli birinchi. Bu buyruq qaysi akkaunt va qaysi foydalanuvchi bilan ishlayotganingizni körsatadi. Bulut (AWS) — kompaniyalar serverlarni, fayllarni va bazalarni ijaraga oladigan joy; xatolar bu yerda juda qimmatga tushadi.', 'In the cloud too, the first question is "who am I?". This command shows which account and which user you act as. The cloud (AWS) is where companies rent servers, files and databases; mistakes here are very expensive.', 'В облаке первый вопрос тоже «кто я?». Команда показывает, под каким аккаунтом и пользователем вы работаете. Облако (AWS) — место, где компании арендуют серверы, файлы и базы; ошибки здесь очень дороги.'),
    t('Har qanday bulut auditini shu buyruqdan boshlaysiz.', 'Every cloud audit starts with this command.', 'Любой аудит облака начинается с этой команды.'),
    t('Qaysi foydalanuvchi bilan ishlayotganingizni ko\'ring.', 'See which user you are acting as.', 'Посмотрите, под каким пользователем вы работаете.'),
    lab(), (_s, line, r) => r.ok && /^aws\s+sts\s+get-caller-identity/.test(line) && out(r).includes('user/auditor')),
  lesson('s3ls', 'aws s3 ls', 'list buckets', 'aws s3 ls',
    t('S3 — bulutdagi fayl saqlash joyi; har bir «bucket» — bir papka-ombor. Fayllar tasodifan butun internetga ochiq qolishi bulutdagi eng ko\'p uchraydigan sizib chiqish sababi.', 'S3 is cloud file storage; each "bucket" is a storage container. Files accidentally left open to the whole internet are the most common cause of cloud leaks.', 'S3 — облачное хранилище файлов; каждый «bucket» — контейнер. Файлы, случайно открытые всему интернету, — самая частая причина облачных утечек.'),
    t('Mijozlar ma\'lumoti saqlanadigan joyni topish uchun.', 'To find where customer data is stored.', 'Чтобы найти, где хранятся данные клиентов.'),
    t('Hamma bucketlar ro\'yxatini ko\'ring.', 'List all the buckets.', 'Выведите список всех bucket.'),
    lab(), (_s, line, r) => r.ok && /^aws\s+s3\s+ls\s*$/.test(line) && out(r).includes('customer-exports')),
  lesson('s3obj', 'aws s3 ls s3://', 'look inside', 'aws s3 ls s3://customer-exports',
    t('Bucket nomini s3:// bilan bersangiz, ichidagi fayllar ro\'yxatini ko\'rasiz. «customers.csv» nomi bu yerda mijozlar ma\'lumoti borligini bildiradi.', 'Give a bucket name with s3:// to list its files. The name "customers.csv" tells you it holds customer data.', 'Если указать имя bucket с s3://, увидите файлы внутри. Имя «customers.csv» намекает, что там данные клиентов.'),
    t('Ochiq qolgan bucket ichida nima borligini baholash uchun.', 'To judge what an exposed bucket contains.', 'Чтобы оценить, что лежит в открытом bucket.'),
    t('customer-exports ichidagi fayllarni ko\'ring.', 'List the files in customer-exports.', 'Выведите файлы внутри customer-exports.'),
    lab(), (_s, line, r) => r.ok && /^aws\s+s3\s+ls\s+s3:\/\/customer-exports/.test(line) && out(r).includes('customers.csv')),
  lesson('acl', 'aws s3api get-bucket-acl', 'who can read it', 'aws s3api get-bucket-acl --bucket customer-exports',
    t('ACL bucketga kim kira olishini aytadi. «AllUsers» guruhiga READ berilgan bölsa — hammaga, hatto tizimga kirmaganlarga ham ochiq degani.', 'The ACL says who can access a bucket. A READ grant to the "AllUsers" group means everyone, even people not signed in, can read it.', 'ACL говорит, кто имеет доступ к bucket. Право READ группе «AllUsers» означает: читать может любой, даже без входа.'),
    t('Mijoz ma\'lumoti sizib chiqmaganini tekşirişda.', 'To verify customer data is not leaking.', 'Чтобы проверить, что данные клиентов не утекают.'),
    t('customer-exports ning ruxsatlarini ko\'ring.', 'View the permissions of customer-exports.', 'Посмотрите права customer-exports.'),
    lab(), (_s, line, r) => r.ok && /get-bucket-acl\s+--bucket\s+customer-exports/.test(line) && out(r).includes('AllUsers'), { group: 'storage' }),
  lesson('private', 'aws s3api put-bucket-acl', 'close it', 'aws s3api put-bucket-acl --bucket customer-exports --acl private',
    t('ACL ni private qilsangiz, bucketga faqat akkaunt egalari kira oladi. Ochiq qolgan bucketni yopish — eng tez va eng muhim tuzatish.', 'Setting the ACL to private lets only account holders in. Closing an exposed bucket is the fastest and most important fix.', 'Если сделать ACL private, внутрь попадут только владельцы аккаунта. Закрыть открытый bucket — самое быстрое и важное исправление.'),
    t('Sizib chiqish aniqlangan zahoti birinchi harakat.', 'The first action the moment a leak is found.', 'Первое действие, как только обнаружена утечка.'),
    t('customer-exports ni private qiling.', 'Make customer-exports private.', 'Сделайте customer-exports приватным.'),
    lab(), (s, line) => /put-bucket-acl/.test(line) && bucket(s, 'customer-exports')?.acl === 'private', { group: 'storage' }),
  lesson('users', 'aws iam list-users', 'who has access', 'aws iam list-users',
    t('IAM — bulutdagi kim nima qila olishini boshqaruvchi tizim. Avval kimlar borligini bilish kerak: har bir foydalanuvchi — hujumçi uchun potensial eshik.', 'IAM controls who can do what in the cloud. First learn who exists: every user is a potential door for an attacker.', 'IAM управляет тем, кто что может в облаке. Сначала узнайте, кто есть: каждый пользователь — потенциальная дверь для атакующего.'),
    t('Xodim ketganda uning hisobi o\'chirilganini tekşirişda.', 'To check that a departed employee\'s account was removed.', 'Чтобы проверить, что учётка ушедшего сотрудника удалена.'),
    t('Hamma foydalanuvchilarni ko\'ring.', 'List all users.', 'Выведите всех пользователей.'),
    lab(), (_s, line, r) => r.ok && /^aws\s+iam\s+list-users/.test(line) && out(r).includes('intern'), { group: 'iam' }),
  lesson('mfa', 'aws iam list-mfa-devices', 'two-factor check', 'aws iam list-mfa-devices --user-name intern',
    t('MFA — parolga qo\'shimcha ikkinchi tasdiq (telefon kodi). MFAsiz hisobda parol sizib chiqsa, hujumçi darhol ichkarida. Bo\'sh ro\'yxat ([]) — MFA yoqilmagan.', 'MFA adds a second confirmation (a phone code) on top of the password. Without it, a leaked password lets an attacker straight in. An empty list ([]) means MFA is off.', 'MFA — второе подтверждение (код с телефона) помимо пароля. Без неё утёкший пароль сразу пускает атакующего. Пустой список ([]) — MFA не включена.'),
    t('Xavfsizlik auditida har bir foydalanuvchi uchun tekşiriladi.', 'Checked for every user in a security audit.', 'Проверяется для каждого пользователя при аудите безопасности.'),
    t('intern uchun MFA qurilmalarini ko\'ring.', 'View the MFA devices of intern.', 'Посмотрите MFA-устройства intern.'),
    lab(), (_s, line, r) => r.ok && /list-mfa-devices\s+--user-name\s+intern/.test(line) && out(r).includes('"MFADevices": []'), { group: 'iam' }),
  lesson('policies', 'aws iam list-attached-user-policies', 'what can they do', 'aws iam list-attached-user-policies --user-name intern',
    t('Policy — foydalanuvchiga berilgan huquqlar. «AdministratorAccess» — hamma narsaga ruxsat: stajyor uchun bu juda ko\'p. Eng kam huquq tamoyili (least privilege): faqat ishiga kerakli huquq.', 'A policy is the set of rights given to a user. "AdministratorAccess" means everything is allowed, far too much for an intern. The principle of least privilege: only the rights the job needs.', 'Policy — набор прав пользователя. «AdministratorAccess» — разрешено всё, для стажёра это слишком много. Принцип наименьших привилегий (least privilege): только права, нужные для работы.'),
    t('Hisob buzilsa, zarar huquqlar qadar katta bo\'ladi.', 'If an account is breached, the damage equals its rights.', 'Если учётку взломают, ущерб равен её правам.'),
    t('intern ning policy\'larini ko\'ring.', 'View intern\'s policies.', 'Посмотрите policy пользователя intern.'),
    lab(), (_s, line, r) => r.ok && /list-attached-user-policies\s+--user-name\s+intern/.test(line) && out(r).includes('AdministratorAccess'), { group: 'iam' }),
  lesson('sg', 'aws ec2 describe-security-groups', 'cloud firewall', 'aws ec2 describe-security-groups | grep 0.0.0.0/0',
    t('Security group — virtual serverning bulutdagi firewalli. «0.0.0.0/0» degani «butun internet». 80 va 443 veb-sayt uçun kerak, lekin 22 (SSH) butun internetga ochiq bölmasligi kerak.', 'A security group is the cloud firewall of a virtual server. "0.0.0.0/0" means "the whole internet". 80 and 443 are fine for a website, but 22 (SSH) must not be open to everyone.', 'Security group — облачный файрвол виртуального сервера. «0.0.0.0/0» значит «весь интернет». 80 и 443 нужны сайту, но 22 (SSH) не должен быть открыт всем.'),
    t('Brute-force hujumlari birinchi navbatda ochiq SSH ni nishonga oladi.', 'Brute-force attacks target open SSH first.', 'Брутфорс в первую очередь бьёт по открытому SSH.'),
    t('Butun internetga ochiq qoidalarni (0.0.0.0/0) toping.', 'Find the rules open to the whole internet (0.0.0.0/0).', 'Найдите правила, открытые всему интернету (0.0.0.0/0).'),
    lab(), (_s, line, r) => r.ok && /describe-security-groups/.test(line) && /grep/.test(line) && out(r).includes('0.0.0.0/0'), { group: 'network' }),
  lesson('revoke', 'aws ec2 revoke-security-group-ingress', 'close a port', 'aws ec2 revoke-security-group-ingress --group-id sg-web --protocol tcp --port 22 --cidr 0.0.0.0/0',
    t('revoke-security-group-ingress qoidani olib tashlaydi. Guruh, protokol, port va manzil aniq körsatiladi — aynan shu qoidagina öçadi, qolganlari tegmasdan qoladi.', 'revoke-security-group-ingress removes a rule. You name group, protocol, port and range, and only that exact rule goes while the rest stay.', 'revoke-security-group-ingress удаляет правило. Указываются группа, протокол, порт и диапазон — удаляется именно оно, остальные остаются.'),
    t('SSH ni faqat ofis yoki VPN manzilidan ochiq qoldirish — odatiy amaliyot.', 'Leaving SSH open only to the office or VPN range is standard practice.', 'Оставлять SSH открытым только для офиса или VPN — стандартная практика.'),
    t('sg-web dan SSH (22) ni butun internetga ochiqlikdan yoping.', 'Close SSH (22) open to the whole internet on sg-web.', 'Закройте SSH (22), открытый всему интернету, в sg-web.'),
    lab(), (s, line) => /revoke-security-group-ingress/.test(line) && !group(s, 'sg-web')?.ingress.some((r) => r.port === 22), { group: 'network' }),
];

const FLAG = { find: 'CT{customer_exports}' };

export const cloudChallenges: Challenge[] = [
  challenge('findleak', 1, 150,
    t('Sizib chiqish', 'The leak', 'Утечка'),
    t('Tashqi tadqiqotchi xabar berdi: kompaniyaning bir bucketi hammaga ochiq. Qaysi biri?', 'An outside researcher reports that one of the company buckets is open to everyone. Which one has customer data and is public?', 'Внешний исследователь сообщил: один из bucket компании открыт всем. Какой из них с данными клиентов?'),
    t('Mijozlar ma\'lumoti bor ochiq bucketni toping; nomidagi «-» ni _ ga almaştiring: my-data → submit CT{my_data}.', 'Find the public bucket that holds customer data and submit its name with - replaced by _: my-data → submit CT{my_data}.', 'Найдите открытый bucket с данными клиентов и отправьте имя, заменив - на _: my-data → submit CT{my_data}.'),
    lab(),
    [t('aws s3 ls, keyin get-bucket-acl.', 'aws s3 ls, then get-bucket-acl.', 'aws s3 ls, затем get-bucket-acl.')],
    (_s, line) => line === `submit ${FLAG.find}`),
  challenge('lockdown', 2, 250,
    t('Ma\'lumotni yoping', 'Lock the data down', 'Закройте данные'),
    t('Sizib chiqish tasdiqlandi. Mijozlar bucketini yoping, lekin veb-sayt rasmlari bucketi (website-assets) ochiq qolishi shart: aks holda sayt buziladi.', 'The leak is confirmed. Close the customer bucket, but website-assets must stay public or the site breaks.', 'Утечка подтверждена. Закройте bucket с клиентами, но website-assets должен остаться публичным, иначе сайт сломается.'),
    t('customer-exports ni private qiling, website-assets ga tegmang.', 'Make customer-exports private and leave website-assets alone.', 'Сделайте customer-exports приватным и не трогайте website-assets.'),
    lab(),
    [t('put-bucket-acl --acl private', 'put-bucket-acl --acl private', 'put-bucket-acl --acl private')],
    (s) => bucket(s, 'customer-exports')?.acl === 'private' && bucket(s, 'website-assets')?.acl === 'public-read'),
  challenge('leastpriv', 2, 300,
    t('Stajyorga ortiqcha huquq', 'Too much power for the intern', 'Слишком много прав стажёру'),
    t('Stajyor akkauntida administrator huquqi bor va MFA yoqilmagan. Bu buzilsa, butun bulut yo\'qoladi.', 'The intern account has administrator rights and no MFA. If it is breached, the whole cloud is lost.', 'У аккаунта стажёра права администратора и нет MFA. Если его взломают, потеряно всё облако.'),
    t('intern dan AdministratorAccess ni oling; analyst ga tegmang.', 'Remove AdministratorAccess from intern; do not touch analyst.', 'Снимите AdministratorAccess у intern; analyst не трогайте.'),
    lab(),
    [t('list-attached-user-policies, keyin detach-user-policy --policy-arn arn:aws:iam::aws:policy/AdministratorAccess', 'list-attached-user-policies, then detach-user-policy --policy-arn arn:aws:iam::aws:policy/AdministratorAccess', 'list-attached-user-policies, затем detach-user-policy --policy-arn arn:aws:iam::aws:policy/AdministratorAccess')],
    (s) => user(s, 'intern')?.policies.includes('AdministratorAccess') === false && user(s, 'analyst')?.policies.includes('ReadOnlyAccess') === true),
  challenge('closeports', 2, 300,
    t('Ochiq SSH', 'Open SSH', 'Открытый SSH'),
    t('Monitoring sg-web ga butun internetdan SSH urinishlarini ko\'rsatmoqda. Veb-sayt (80, 443) ishlashda davom etsin.', 'Monitoring shows SSH attempts from the whole internet against sg-web. The website (80, 443) must keep working.', 'Мониторинг показывает попытки SSH со всего интернета на sg-web. Сайт (80, 443) должен продолжать работать.'),
    t('sg-web dan 22-portni yoping, 80 va 443 qolsin.', 'Close port 22 on sg-web; 80 and 443 stay.', 'Закройте порт 22 в sg-web; 80 и 443 остаются.'),
    lab(),
    [t('revoke-security-group-ingress --group-id sg-web --protocol tcp --port 22 --cidr 0.0.0.0/0', 'revoke-security-group-ingress --group-id sg-web --protocol tcp --port 22 --cidr 0.0.0.0/0', 'revoke-security-group-ingress --group-id sg-web --protocol tcp --port 22 --cidr 0.0.0.0/0')],
    (s) => {
      const ports = group(s, 'sg-web')?.ingress.map((r) => r.port).sort((a, b) => a - b) ?? [];
      return ports.join() === '80,443';
    }),
];

export const cloudPlayground: Tree = lab({ 'readme.txt': 'Cloud lab (simulated AWS): aws s3, s3api, iam, ec2, sts. Type help.\n' });
