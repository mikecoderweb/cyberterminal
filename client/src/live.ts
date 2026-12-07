import { useCallback, useEffect, useState } from 'react';
import type { Look } from './looks';
import type { OS } from './terminal/shell';

export type LiveEvent = { seq: number; type: 'join' | 'leave'; name: string; look: Look };
export type LivePlayer = { away: boolean; id?: string; name: string; look: Look; score: number; solved: boolean; gained: number; correct: number; place: number; me: boolean };
export type LiveView = {
  joined: boolean;
  isHost: boolean;
  name: string;
  status: 'lobby' | 'question' | 'review' | 'finished';
  os: OS;
  index: number;
  total: number;
  task: string | null;
  remaining: number;
  solved: number;
  players: LivePlayer[];
  events: LiveEvent[];
};

export const tokenKey = (code: string) => `live:${code}`;

export async function liveSend<T>(path: string, body?: unknown, token = ''): Promise<{ data?: T; error?: string }> {
  const response = await fetch(`/api/live${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { ...(body !== undefined && { 'content-type': 'application/json' }), ...(token && { 'x-player': token }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  }).catch(() => null);
  const data = (await response?.json().catch(() => null)) as (T & { error?: string }) | null;
  return response?.ok && data ? { data } : { error: data?.error ?? 'server' };
}

/** Holat sekundiga bir marta so'raladi: sinf uchun yetarli va proxy orqali muammosiz ishlaydi */
export function useLive(code: string, token: string) {
  const [view, setView] = useState<LiveView | null>(null);
  const [error, setError] = useState('');
  const [tick, setTick] = useState(0);
  const refresh = useCallback(() => setTick((n) => n + 1), []);

  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      const { data, error } = await liveSend<LiveView>(`/${code}`, undefined, token);
      if (stopped) return;
      if (data) setView(data);
      setError(error ?? '');
      if (error !== 'noGame') timer = setTimeout(poll, 1000);
    };
    void poll();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [code, token, tick]);

  return { view, error, refresh };
}
