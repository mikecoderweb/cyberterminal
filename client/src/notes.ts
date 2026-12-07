import { useSyncExternalStore } from 'react';

export type NoteSummary = { id: string; title: string; body: string; track: string; lesson: string; images: number; createdAt: string; updatedAt: string };
export type Note = Omit<NoteSummary, 'images'> & { images: string[] };
export type Draft = { id?: string; title: string; body: string; track: string; lesson: string; images: string[] };

export const MAX_IMAGES = 3;
export const emptyDraft = (track = '', lesson = ''): Draft => ({ title: '', body: '', track, lesson, images: [] });

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/notes${path}`, { cache: 'no-cache', headers: { 'content-type': 'application/json' }, ...init });
  if (!res.ok) throw Object.assign(new Error(String(res.status)), { status: res.status });
  return res.json();
}

export const listNotes = () => request<{ notes: NoteSummary[] }>('').then((r) => r.notes);
export const getNote = (id: string) => request<Note>(`/${encodeURIComponent(id)}`);
export const removeNote = (id: string) => request<{ ok: true }>(`/${encodeURIComponent(id)}`, { method: 'DELETE' });
export const saveNote = (draft: Draft) => {
  const { id, ...body } = draft;
  return request<Note>(id ? `/${encodeURIComponent(id)}` : '', { method: id ? 'PUT' : 'POST', body: JSON.stringify(body) });
};

// ---------- Hozirgi dars (panel yozuvni shunga bog'laydi) ----------
export type NoteContext = { track: string; lesson: string } | null;
let context: NoteContext = null;
const listeners = new Set<() => void>();
export function setNoteContext(next: NoteContext) {
  if (next?.track === context?.track && next?.lesson === context?.lesson) return;
  context = next;
  listeners.forEach((fn) => fn());
}
export const useNoteContext = () =>
  useSyncExternalStore((fn) => (listeners.add(fn), () => void listeners.delete(fn)), () => context);

// ---------- Rasm: har qanday rasm siqilgan JPEG ga aylantiriladi ----------
const MAX_SIDE = 1280;
const MAX_CHARS = 420_000;

export async function toJpeg(source: Blob | HTMLVideoElement): Promise<string> {
  const bitmap = source instanceof Blob ? await createImageBitmap(source) : null;
  const width = bitmap?.width ?? (source as HTMLVideoElement).videoWidth;
  const height = bitmap?.height ?? (source as HTMLVideoElement).videoHeight;
  if (!width || !height) throw new Error('empty');
  let scale = Math.min(1, MAX_SIDE / Math.max(width, height));
  for (let attempt = 0; attempt < 6; attempt++) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const g = canvas.getContext('2d')!;
    g.fillStyle = '#fff';
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.drawImage((bitmap ?? source) as CanvasImageSource, 0, 0, canvas.width, canvas.height);
    const url = canvas.toDataURL('image/jpeg', Math.max(0.5, 0.78 - attempt * 0.06));
    if (url.length <= MAX_CHARS) return url;
    scale *= 0.8;
  }
  throw new Error('tooBig');
}

/** Ekranni (yoki oyna/tabni) bitta kadr sifatida oladi */
export async function captureScreen(): Promise<string> {
  const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
  try {
    const video = document.createElement('video');
    video.srcObject = stream;
    video.muted = true;
    await video.play();
    await new Promise((resolve) => setTimeout(resolve, 250));
    return await toJpeg(video);
  } finally {
    stream.getTracks().forEach((track) => track.stop());
  }
}
