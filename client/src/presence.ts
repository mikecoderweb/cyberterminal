import { useEffect, useRef } from 'react';
import { systems } from './systems';

const KEY = 'ct-visitor';
const EVERY = 30_000;
const IDLE = 2 * 60_000;
// Mashq qilinadigan sahifalar: dars, jonli o'yin xonasi va viktorina
const practice = new RegExp(`^/((${systems.map((s) => s.id).join('|')})/recruit|live/\\d+|quiz)$`);

function visitorId() {
  const fresh = () => Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
  try {
    const saved = localStorage.getItem(KEY);
    if (saved) return saved;
    const id = fresh();
    localStorage.setItem(KEY, id);
    return id;
  } catch {
    return fresh();
  }
}

/**
 * Serverga "men shu yerdaman" deb xabar beradi (admin panelidagi jonli hisob uchun).
 * "Ishlayapti" = mashq sahifasida va oxirgi 2 daqiqada tugma yoki sichqoncha bosgan.
 */
export function usePresence(pathname: string, username: string) {
  const active = useRef(Date.now());
  useEffect(() => {
    const mark = () => {
      active.current = Date.now();
    };
    // capture: terminal tugma bosishini yuqoriga o'tkazmaydi
    window.addEventListener('keydown', mark, true);
    window.addEventListener('pointerdown', mark, true);
    return () => {
      window.removeEventListener('keydown', mark, true);
      window.removeEventListener('pointerdown', mark, true);
    };
  }, []);

  useEffect(() => {
    active.current = Date.now();
    const id = visitorId();
    const ping = () => {
      if (document.visibilityState !== 'visible') return;
      const working = practice.test(pathname) && Date.now() - active.current < IDLE;
      void fetch('/api/presence', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, working }) }).catch(() => undefined);
    };
    ping();
    const timer = setInterval(ping, EVERY);
    document.addEventListener('visibilitychange', ping);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', ping);
    };
  }, [pathname, username]);
}
