// Roadmap oxiridagi xalqaro sertifikatlar: kim beradi, darajasi va u bilan nima qila oliş mumkin
import type { Text } from './roadmaps';

const t = (uz: string, en: string, ru: string): Text => ({ uz, en, ru });

export type Level = 'junior' | 'middle' | 'senior';
export type Cert = { by: string; url: string; level: Level; can: Text };

const comptia = 'https://www.comptia.org';
const offsec = 'https://www.offsec.com';
const giac = 'https://www.giac.org';
const ine = 'https://ine.com/security';
const tcm = 'https://certifications.tcm-sec.com';
const isc2 = 'https://www.isc2.org';
const isaca = 'https://www.isaca.org';
const ec = 'https://www.eccouncil.org';
const htb = 'https://www.hackthebox.com';
const ms = 'https://learn.microsoft.com/credentials';
const cncf = 'https://www.cncf.io/training/certification';
const cisco = 'https://www.cisco.com';
const aws = 'https://aws.amazon.com/certification';
const portswigger = 'https://portswigger.net/web-security/certification';

const cert = (by: string, url: string, level: Level, can: Text): Cert => ({ by, url, level, can });

export const certs: Record<string, Cert> = {
  'CompTIA A+': cert('CompTIA', comptia, 'junior', t('Kompyuter, dastur va tarmoqdagi nosozliklarni tuzata olasiz. IT yordam xizmatida iş boşlaş uçun.', 'Fix hardware, software and network problems. A way into IT support.', 'Устранять неполадки железа, программ и сети. Старт в техподдержке.')),
  'CompTIA Network+': cert('CompTIA', comptia, 'junior', t('Tarmoq qurasiz, sozlaysiz va nosozligini topasiz.', 'Build, configure and troubleshoot networks.', 'Строить, настраивать и чинить сети.')),
  'CompTIA Security+': cert('CompTIA', comptia, 'junior', t('Asosiy tahdidlarni taniysiz va tizimni himoyalay olasiz. Boşlovçi xavfsizlik işlarida köp söraladi.', 'Recognise common threats and secure systems. Often asked for in entry-level security jobs.', 'Распознавать угрозы и защищать системы. Часто требуется на начальных вакансиях.')),
  'ISC2 CC': cert('ISC2', isc2, 'junior', t('Xavfsizlik asoslarini bilişingizni tasdiqlaydi. Tajribasiz ham topşirsa böladi.', 'Proves you know security fundamentals. No experience needed.', 'Подтверждает знание основ. Опыт не требуется.')),
  eJPT: cert('INE', ine, 'junior', t('Oddiy tarmoq va saytni ruxsat bilan sinab, zaifligini topa olasiz. Birinçi amaliy pentest sertifikati.', 'Test a simple network or website with permission and find its flaws. A first hands-on pentest certificate.', 'Тестировать простую сеть или сайт и находить уязвимости. Первый практический сертификат пентестера.')),
  CEH: cert('EC-Council', 'https://www.eccouncil.org/en/certifications/ceh', 'middle', t('Hujum usullari va vositalarini bilişingizni tasdiqlaydi. Iş elonlarida köp uçraydi.', 'Proves you know attack techniques and tools. Common in job ads.', 'Подтверждает знание техник и инструментов атак. Часто встречается в вакансиях.')),
  'HTB CPTS': cert('Hack The Box', htb, 'middle', t('Tarmoq, veb va Active Directory ga amaliy pentest qilib, professional hisobot yozasiz.', 'Pentest networks, web apps and Active Directory hands-on and write a professional report.', 'Проводить практический пентест сети, веба и Active Directory и писать отчёт.')),
  'HTB CWES': cert('Hack The Box', htb, 'middle', t('Veb saytlardagi zaifliklarni amalda topib, hisobot yozasiz. Bug bounty uçun qulay.', 'Find web vulnerabilities hands-on and report them. Good for bug bounty.', 'Практически находить веб-уязвимости и описывать их. Полезен для bug bounty.')),
  'HTB CDSA': cert('Hack The Box', htb, 'middle', t('SOC da hujumni tekşirib, hodisa böyiça hisobot yozasiz.', 'Investigate attacks in a SOC and write incident reports.', 'Расследовать атаки в SOC и писать отчёты об инцидентах.')),
  'CompTIA PenTest+': cert('CompTIA', comptia, 'middle', t('Pentestni rejalaştiriş, ötkaziş va hisobot yoziş.', 'Plan, run and report a penetration test.', 'Планировать, проводить пентест и писать отчёт.')),
  PNPT: cert('TCM Security', tcm, 'middle', t('Tarmoq va Active Directory ga töliq pentest qilib, hisobotni himoya qilasiz.', 'Run a full network and Active Directory pentest and present the report.', 'Провести пентест сети и Active Directory и защитить отчёт.')),
  OSCP: cert('OffSec', offsec, 'middle', t('Serverlarga qölda kirib, huquqni oşira olasiz. Pentester vakansiyalarida eng köp söraladiganlardan.', 'Break into servers by hand and escalate privileges. One of the most requested in pentest job ads.', 'Взламывать серверы вручную и повышать привилегии. Один из самых востребованных в вакансиях.')),
  eWPT: cert('INE', ine, 'middle', t('Veb ilovalarni qölda tekşirib, zaifliklarini topasiz.', 'Test web applications by hand and find vulnerabilities.', 'Вручную тестировать веб-приложения.')),
  'Burp Suite Certified Practitioner': cert('PortSwigger', portswigger, 'middle', t('Burp Suite bilan murakkab veb zaifliklarni topib, isbotlay olasiz.', 'Find and exploit tricky web vulnerabilities with Burp Suite.', 'Находить и доказывать сложные веб-уязвимости в Burp Suite.')),
  OSWA: cert('OffSec', offsec, 'middle', t('Saytlarga amaliy hujum qilib, zaifliklarini kösata olasiz.', 'Attack web apps in a practical way and demonstrate the flaws.', 'Практически атаковать веб-приложения.')),
  OSWE: cert('OffSec', offsec, 'senior', t('Dastur kodini öqib, çuqur zaifliklarni topasiz va exploit yozasiz.', 'Read source code, find deep flaws and write exploits.', 'Читать исходный код, находить глубокие уязвимости и писать эксплойты.')),
  CRTP: cert('Altered Security', 'https://www.alteredsecurity.com', 'middle', t('Active Directory ga hujum usullarini bilasiz va tekşira olasiz.', 'Assess Active Directory against common attacks.', 'Проверять Active Directory на типовые атаки.')),
  CRTO: cert('Zero-Point Security', 'https://www.zeropointsecurity.co.uk', 'middle', t('Red Team amaliyotini C2 vositasi bilan boşidan oxirigaça ötkaza olasiz.', 'Run a red team operation end to end with a C2 framework.', 'Проводить red team операцию с C2 от начала до конца.')),
  OSEP: cert('OffSec', offsec, 'senior', t('Himoya vositalari bor tarmoqda murakkab pentest qila olasiz.', 'Pentest well-defended networks.', 'Проводить пентест хорошо защищённых сетей.')),
  'Blue Team Level 1': cert('Security Blue Team', 'https://www.securityblue.team', 'junior', t('Fişing, log va forensika tahlili bilan hujumni tekşira olasiz.', 'Investigate attacks: phishing, logs and forensics.', 'Расследовать атаки: фишинг, логи, форензика.')),
  'CompTIA CySA+': cert('CompTIA', comptia, 'middle', t('Hujumni log va trafikdan aniqlab, javob qaytara olasiz. SOC analitik uçun.', 'Detect attacks in logs and traffic and respond. For SOC analysts.', 'Обнаруживать атаки по логам и трафику и реагировать. Для SOC.')),
  'Splunk Core Certified User': cert('Splunk', 'https://www.splunk.com/en_us/training.html', 'junior', t('Splunk da loglarni qidirib, hisobot va dashboard tuzasiz.', 'Search logs and build reports and dashboards in Splunk.', 'Искать по логам и строить отчёты в Splunk.')),
  GCIH: cert('GIAC (SANS)', giac, 'middle', t('Hodisani aniqlaş, töxtatiş va tiklaşni boşqara olasiz.', 'Detect, contain and recover from incidents.', 'Обнаруживать, локализовать и устранять инциденты.')),
  ECIH: cert('EC-Council', ec, 'middle', t('Hodisalarga javob jarayonini reja böyiça olib borasiz.', 'Run the incident handling process step by step.', 'Вести процесс реагирования по плану.')),
  CHFI: cert('EC-Council', ec, 'middle', t('Raqamli dalil yiğib, jinoyat izini tekşira olasiz.', 'Collect digital evidence and investigate cybercrime.', 'Собирать цифровые улики и расследовать преступления.')),
  GCFE: cert('GIAC (SANS)', giac, 'middle', t('Windows kompyuterida foydalanuvçi nima qilganini tiklay olasiz.', 'Reconstruct what a user did on a Windows machine.', 'Восстанавливать действия пользователя в Windows.')),
  GCFA: cert('GIAC (SANS)', giac, 'senior', t('Murakkab buzib kirişlarni xotira va disk orqali tekşirasiz.', 'Investigate advanced intrusions through memory and disk.', 'Расследовать сложные вторжения по памяти и дискам.')),
  PMRP: cert('TCM Security', tcm, 'middle', t('Zararli dasturni tahlil qilib, hisobot va aniqlaş qoidasini yozasiz.', 'Analyse malware, report on it and write detection rules.', 'Анализировать вредоносы, писать отчёты и правила обнаружения.')),
  GREM: cert('GIAC (SANS)', giac, 'senior', t('Zararli dasturni teskari muhandislik bilan töliq öçib berasiz.', 'Reverse engineer malware in depth.', 'Глубоко реверсить вредоносы.')),
  OSED: cert('OffSec', offsec, 'senior', t('Windows dasturlari uçun exploit yoza olasiz.', 'Write exploits for Windows software.', 'Писать эксплойты под Windows.')),
  OSEE: cert('OffSec', offsec, 'senior', t('Eng murakkab Windows exploitlarini (jumladan yadro) işlab çiqasiz.', 'Develop the most advanced Windows exploits, including kernel ones.', 'Разрабатывать самые сложные эксплойты, включая ядро.')),
  GXPN: cert('GIAC (SANS)', giac, 'senior', t('İlğor pentest va exploit yoziş.', 'Advanced penetration testing and exploit writing.', 'Продвинутый пентест и написание эксплойтов.')),
  CCNA: cert('Cisco', cisco, 'junior', t('Cisco router va switchlarni sozlab, tarmoq işlata olasiz.', 'Configure Cisco routers and switches and run a network.', 'Настраивать маршрутизаторы и коммутаторы Cisco.')),
  'CCNP Security': cert('Cisco', cisco, 'senior', t('Katta tarmoqda firewall, VPN va himoya tizimlarini boşqarasiz.', 'Manage firewalls, VPNs and defences in large networks.', 'Управлять файрволами, VPN и защитой крупных сетей.')),
  'Linux+': cert('CompTIA', comptia, 'junior', t('Linux serverni örnatib, boşqarib va himoyalay olasiz.', 'Install, manage and secure Linux servers.', 'Устанавливать, администрировать и защищать Linux.')),
  RHCSA: cert('Red Hat', 'https://www.redhat.com/en/services/certification', 'middle', t('Red Hat Linux serverlarini amalda boşqara olasiz.', 'Administer Red Hat Linux servers, proven in a practical exam.', 'Администрировать Red Hat Linux на практике.')),
  'Microsoft SC-200': cert('Microsoft', ms, 'middle', t('Microsoft Sentinel va Defender bilan tahdidlarni topib, javob berasiz.', 'Hunt and respond to threats with Microsoft Sentinel and Defender.', 'Искать угрозы и реагировать в Sentinel и Defender.')),
  'AWS Cloud Practitioner': cert('Amazon', aws, 'junior', t('AWS xizmatlari va ularning xavfsizlik asoslarini tuşunasiz.', 'Understand AWS services and their security basics.', 'Понимать сервисы AWS и основы их безопасности.')),
  'AWS Security Specialty': cert('Amazon', aws, 'senior', t('AWS dagi tizimlarni loyihalab, himoyalay olasiz.', 'Design and secure systems on AWS.', 'Проектировать и защищать системы в AWS.')),
  'Microsoft SC-500': cert('Microsoft', ms, 'middle', t('Azure bulutidagi va AI xizmatlaridagi xavfsizlikni sozlaysiz.', 'Secure Azure cloud and AI workloads.', 'Защищать облако Azure и ИИ-нагрузки.')),
  CCSP: cert('ISC2', isc2, 'senior', t('Har qanday bulutda xavfsizlik arxitekturasini boşqarasiz. Iş tajribasi talab qilinadi.', 'Lead security architecture on any cloud. Requires work experience.', 'Отвечать за архитектуру безопасности в любом облаке. Нужен опыт работы.')),
  CKA: cert('CNCF', cncf, 'middle', t('Kubernetes klasterini örnatib, boşqara olasiz.', 'Install and run Kubernetes clusters.', 'Разворачивать и администрировать кластеры Kubernetes.')),
  CKS: cert('CNCF', cncf, 'senior', t('Kubernetes klasteri va konteynerlarni himoyalaysiz.', 'Secure Kubernetes clusters and containers.', 'Защищать кластеры Kubernetes и контейнеры.')),
  'Terraform Associate': cert('HashiCorp', 'https://developer.hashicorp.com/certifications', 'junior', t('Server va bulut resurslarini kod bilan yaratasiz.', 'Create servers and cloud resources as code.', 'Создавать инфраструктуру кодом.')),
  CSSLP: cert('ISC2', isc2, 'senior', t('Dastur yaratişning hamma bosqiçida xavfsizlikni boşqarasiz.', 'Manage security across the whole software lifecycle.', 'Управлять безопасностью на всём цикле разработки.')),
  GWEB: cert('GIAC (SANS)', giac, 'middle', t('Veb ilovalarni xavfsiz yozişni va himoyalaşni bilasiz.', 'Build and defend secure web applications.', 'Разрабатывать и защищать веб-приложения.')),
  eMAPT: cert('INE', ine, 'middle', t('Android va iOS ilovalariga pentest qila olasiz.', 'Pentest Android and iOS apps.', 'Проводить пентест приложений Android и iOS.')),
  GMOB: cert('GIAC (SANS)', giac, 'middle', t('Mobil qurilma va ilovalar xavfsizligini baholaysiz.', 'Assess the security of mobile devices and apps.', 'Оценивать безопасность мобильных устройств и приложений.')),
  CISSP: cert('ISC2', isc2, 'senior', t('Kompaniya xavfsizligini boşqara olasiz: rahbarlik lavozimlari uçun. Kamida 5 yil tajriba kerak.', 'Lead a company’s security: for senior and management roles. Needs 5 years of experience.', 'Руководить безопасностью компании. Нужно 5 лет опыта.')),
  GOSI: cert('GIAC (SANS)', giac, 'middle', t('Oçiq manbalardan malumot yiğib, uni tekşirib tahlil qilasiz.', 'Collect, verify and analyse open-source intelligence.', 'Собирать, проверять и анализировать открытые данные.')),
  GCTI: cert('GIAC (SANS)', giac, 'senior', t('Hujumçi guruhlarni tahlil qilib, himoyaga tavsiya berasiz.', 'Analyse threat actors and advise defenders.', 'Анализировать группировки и давать рекомендации защите.')),
  CTIA: cert('EC-Council', ec, 'middle', t('Tahdid malumotini yiğib, foydali hisobotga aylantirasiz.', 'Turn threat data into useful intelligence reports.', 'Превращать данные об угрозах в полезные отчёты.')),
  'ISO 27001 Lead Auditor': cert('PECB', 'https://pecb.com', 'middle', t('Kompaniyani ISO 27001 standartiga muvofiqligini audit qila olasiz.', 'Audit organisations against ISO 27001.', 'Проводить аудит по ISO 27001.')),
  CRISC: cert('ISACA', isaca, 'senior', t('IT xavflarini baholab, boşqarasiz.', 'Assess and manage IT risk.', 'Оценивать и управлять IT-рисками.')),
  CISA: cert('ISACA', isaca, 'senior', t('Axborot tizimlarini professional audit qilasiz.', 'Audit information systems professionally.', 'Профессионально проводить аудит информационных систем.')),
  CISM: cert('ISACA', isaca, 'senior', t('Axborot xavfsizligi bölimiga rahbarlik qilasiz.', 'Manage an information security team and programme.', 'Руководить отделом информационной безопасности.')),
  'Microsoft SC-300': cert('Microsoft', ms, 'middle', t('Microsoft Entra ID da foydalanuvçi va ruxsatlarni boşqarasiz.', 'Manage users and access in Microsoft Entra ID.', 'Управлять пользователями и доступом в Entra ID.')),
  'Okta Certified Professional': cert('Okta', 'https://www.okta.com', 'junior', t('Okta da SSO, MFA va foydalanuvçilarni sozlaysiz.', 'Set up SSO, MFA and users in Okta.', 'Настраивать SSO, MFA и пользователей в Okta.')),
  GICSP: cert('GIAC (SANS)', giac, 'middle', t('Zavod va energetika boşqaruv tizimlarini himoyalaysiz.', 'Secure industrial control systems.', 'Защищать промышленные системы управления.')),
  GRID: cert('GIAC (SANS)', giac, 'senior', t('Sanoat tarmoqlarida hujumni aniqlab, javob berasiz.', 'Detect and respond to attacks on industrial networks.', 'Обнаруживать атаки в промышленных сетях и реагировать.')),
  'CompTIA SecAI+': cert('CompTIA', comptia, 'middle', t('AI tizimlarini himoyalaysiz va xavfsizlik işida AI dan töğri foydalanasiz.', 'Secure AI systems and use AI safely in security work.', 'Защищать ИИ-системы и применять ИИ в безопасности.')),
};
