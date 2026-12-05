import { useEffect } from 'react';

export const SITE = 'https://cyberterminal.onrender.com';

type Meta = { title: string; description: string };

/** Qidiruvda chiqadigan sahifalar. Qolganlari (akkaunt, admin, profil, o'yin xonasi) indekslanmaydi */
export const pages: Record<'uz' | 'en' | 'ru', Record<string, Meta>> = {
  "uz": {
    "/": {
      "title": "CyberTerminal — Linux, macOS, CMD va PowerShell buyruqlarini o'yin orqali o'rganing",
      "description": "CyberTerminal (Cyber Terminal): terminal buyruqlari va kiberxavfsizlikni brauzerda o'ynab o'rganing. Linux, macOS, Windows CMD, PowerShell darslari, CTF challenge'lar va jonli o'yin. Bepul, o'rnatish shart emas."
    },
    "/linux": {
      "title": "Linux terminal buyruqlari — darslar va challenge'lar | CyberTerminal",
      "description": "Linux buyruqlarini brauzerda mashq qiling: fayllar, qidiruv, huquqlar, jarayonlar, tarmoq va CTF vazifalari."
    },
    "/macos": {
      "title": "macOS Terminal buyruqlari — o'yin orqali darslar | CyberTerminal",
      "description": "macOS Terminal buyruqlarini brauzerda amalda o'rganing."
    },
    "/windows": {
      "title": "Windows CMD buyruqlari — darslar va mashqlar | CyberTerminal",
      "description": "Windows buyruq qatori (CMD) buyruqlarini amaliy topshiriqlar bilan o'rganing."
    },
    "/powershell": {
      "title": "PowerShell buyruqlari — o'yin orqali darslar | CyberTerminal",
      "description": "PowerShell cmdlet'larini brauzerda mashq qilib o'rganing."
    },
    "/live": {
      "title": "Jonli terminal o'yini — kod bilan qo'shiling | CyberTerminal",
      "description": "Kod yozib qo'shiling va terminal vazifalarini boshqalar bilan tezlikda bajaring."
    }
  },
  "en": {
    "/": {
      "title": "CyberTerminal — learn Linux, macOS, CMD and PowerShell by playing",
      "description": "Learn terminal commands and cybersecurity in your browser: lessons, CTF challenges and live games for Linux, macOS, CMD and PowerShell."
    },
    "/linux": {
      "title": "Linux terminal commands — lessons and challenges | CyberTerminal",
      "description": "Practise Linux commands in the browser: files, search, permissions, processes, networking and CTF tasks."
    },
    "/macos": {
      "title": "macOS Terminal commands — learn by playing | CyberTerminal",
      "description": "Learn macOS Terminal commands hands-on in your browser."
    },
    "/windows": {
      "title": "Windows CMD commands — lessons and practice | CyberTerminal",
      "description": "Learn Windows Command Prompt with practical tasks."
    },
    "/powershell": {
      "title": "PowerShell commands — learn by playing | CyberTerminal",
      "description": "Practise PowerShell cmdlets in your browser."
    },
    "/live": {
      "title": "Live terminal game — join with a code | CyberTerminal",
      "description": "Enter a code and race others through terminal tasks."
    }
  },
  "ru": {
    "/": {
      "title": "CyberTerminal — изучайте Linux, macOS, CMD и PowerShell в игре",
      "description": "Команды терминала и кибербезопасность прямо в браузере: уроки, CTF-задания и живые игры."
    },
    "/linux": {
      "title": "Команды терминала Linux — уроки и задания | CyberTerminal",
      "description": "Тренируйте команды Linux в браузере: файлы, поиск, права, процессы, сеть и CTF."
    },
    "/macos": {
      "title": "Команды Terminal в macOS — обучение в игре | CyberTerminal",
      "description": "Изучайте команды терминала macOS на практике в браузере."
    },
    "/windows": {
      "title": "Команды Windows CMD — уроки и практика | CyberTerminal",
      "description": "Командная строка Windows на практических заданиях."
    },
    "/powershell": {
      "title": "Команды PowerShell — обучение в игре | CyberTerminal",
      "description": "Тренируйте командлеты PowerShell в браузере."
    },
    "/live": {
      "title": "Живая игра в терминале — вход по коду | CyberTerminal",
      "description": "Введите код и решайте задания в терминале наперегонки."
    }
  }
};

function set(selector: string, create: () => HTMLElement, attribute: string, value: string) {
  let element = document.head.querySelector(selector);
  if (!element) element = document.head.appendChild(create());
  element.setAttribute(attribute, value);
}

const meta = (name: string) => () => Object.assign(document.createElement('meta'), { name });

export function useSeo(pathname: string, language: string) {
  useEffect(() => {
    const path = pathname.replace(/(.)\/+$/, '$1');
    const known = pages[language as keyof typeof pages] ?? pages.uz;
    const page = known[path];
    document.title = page?.title ?? 'CyberTerminal';
    set('meta[name="description"]', meta('description'), 'content', page?.description ?? known['/'].description);
    set('meta[name="robots"]', meta('robots'), 'content', page ? 'index, follow' : 'noindex, follow');
    set('link[rel="canonical"]', () => Object.assign(document.createElement('link'), { rel: 'canonical' }), 'href', SITE + path);
  }, [pathname, language]);
}
