import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { keyOf } from './game';
import type { Progress } from './progress';
import type { OS } from './terminal/shell';

type Role = 'user' | 'admin';
export type Profile = { id: string; username: string; firstName: string; lastName: string; avatar: string; publicProfile: boolean; streak: number; doneToday: boolean; provider: string };
type ServerUser = Progress & Profile & { role: Role; xp: number };
type Account = {
  user: Profile | null;
  /** Profil sozlamalarini yuboradi; xato kodi yoki null */
  saveProfile: (path: '/profile' | '/profile/avatar', body: object) => Promise<string | null>;
  ready: boolean;
  username: string | null;
  role: Role | null;
  progress: Progress;
  error: string;
  login: (mode: 'login' | 'register', username: string, password: string) => Promise<string | null>;
  logout: () => Promise<void>;
  complete: (os: OS, id: string, commands: string[]) => void;
  hint: (os: OS, id: string) => void;
};

async function api(path: string, body?: unknown) {
  const response = await fetch(`/api${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: body === undefined ? undefined : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = (await response.json().catch(() => ({}))) as { user?: ServerUser | null; error?: string };
  if (!response.ok) throw new Error(data.error ?? 'server');
  return data;
}

// Mehmon progressi faqat ochiq sahifada turadi: saqlash uchun akkaunt kerak
const empty: Progress = { done: [], hints: {} };

const Context = createContext<Account | null>(null);
export const useAccount = () => useContext(Context)!;

export function AccountProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [username, setUsername] = useState<string | null>(null);
  const [role, setRole] = useState<Role | null>(null);
  const [user, setUser] = useState<Profile | null>(null);
  const [progress, setProgress] = useState<Progress>(empty);
  const [error, setError] = useState('');
  // So'rovlar navbat bilan: oldingi vazifa saqlanmaguncha keyingisi yuborilmaydi
  const queue = useRef(Promise.resolve());

  const apply = (user: ServerUser | null | undefined) => {
    setUser(user ?? null);
    setUsername(user?.username ?? null);
    setRole(user?.role ?? null);
    setProgress(user ? { done: user.done, hints: user.hints } : empty);
  };

  useEffect(() => {
    api('/auth/me')
      .then((data) => apply(data.user))
      .catch(() => apply(null))
      .finally(() => setReady(true));
  }, []);

  const send = (path: string, body: unknown) => {
    queue.current = queue.current.then(async () => {
      try {
        const { user } = await api(path, body);
        // Navbatda turgan boshqa vazifalar yo'qolmasligi uchun birlashtiramiz
        if (user) setProgress((p) => ({ done: [...new Set([...p.done, ...user.done])], hints: { ...p.hints, ...user.hints } }));
        setError('');
      } catch (failure) {
        setError((failure as Error).message);
        // Server qabul qilmadi: haqiqiy holatga qaytamiz
        await api('/auth/me').then((data) => apply(data.user)).catch(() => undefined);
      }
    });
  };

  const value: Account = {
    user,
    saveProfile: async (path, body) => {
      await queue.current;
      try {
        apply((await api(path, body)).user);
        return null;
      } catch (failure) {
        return (failure as Error).message;
      }
    },
    ready,
    username,
    role,
    progress,
    error,
    login: async (mode, name, password) => {
      try {
        apply((await api(`/auth/${mode}`, { username: name, password })).user);
        setError('');
        return null;
      } catch (failure) {
        return (failure as Error).message;
      }
    },
    logout: async () => {
      await queue.current;
      await api('/auth/logout', {}).catch(() => undefined);
      apply(null);
    },
    complete: (os, id, commands) => {
      const key = keyOf(os, id);
      setProgress((p) => (p.done.includes(key) ? p : { ...p, done: [...p.done, key] }));
      if (username) send('/progress/complete', { os, id, commands });
    },
    hint: (os, id) => {
      const key = keyOf(os, id);
      setProgress((p) => ({ ...p, hints: { ...p.hints, [key]: (p.hints[key] ?? 0) + 1 } }));
      if (username) send('/progress/hint', { os, id });
    },
  };

  return <Context.Provider value={value}>{children}</Context.Provider>;
}
