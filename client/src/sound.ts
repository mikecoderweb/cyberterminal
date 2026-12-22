// Qisqa o'yin tovushlari brauzerning o'zida yasaladi (Web Audio): fayl yuklanmaydi
import { useSyncExternalStore } from 'react';

const KEY = 'ct-sound';
export type Sound = 'key' | 'enter';

const read = () => {
  try {
    return localStorage.getItem(KEY) !== 'off';
  } catch {
    return true;
  }
};
let on = read();
let audio: AudioContext | undefined;
const listeners = new Set<() => void>();

let noise: AudioBuffer | undefined;

/** Filtrlangan shovqin zarbi: mexanik klavish, qulf "shiq" etishi */
function click(ctx: AudioContext, at: number, frequency: number, volume: number, length: number) {
  if (!noise) {
    noise = ctx.createBuffer(1, ctx.sampleRate * 0.2, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  source.buffer = noise;
  filter.type = 'bandpass';
  filter.frequency.value = frequency;
  filter.Q.value = 1.4;
  gain.gain.setValueAtTime(volume, at);
  gain.gain.exponentialRampToValueAtTime(0.001, at + length);
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start(at, Math.random() * 0.1, length);
}

/** Yumshoq sinus ohang: chastota "from" dan "to" ga siljiydi */
function tone(ctx: AudioContext, at: number, from: number, to: number, volume: number, length: number) {
  const source = ctx.createOscillator();
  const gain = ctx.createGain();
  source.type = 'sine';
  source.frequency.setValueAtTime(from, at);
  source.frequency.exponentialRampToValueAtTime(to, at + length);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(volume, at + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  source.connect(gain).connect(ctx.destination);
  source.start(at);
  source.stop(at + length);
}

export function play(name: Sound) {
  if (!on || typeof AudioContext === 'undefined') return;
  audio ??= new AudioContext();
  // Brauzer foydalanuvchi bir marta bosmaguncha tovushga ruxsat bermaydi
  if (audio.state === 'suspended') void audio.resume();
  const ctx = audio;
  const now = ctx.currentTime;
  // Har bosishda biroz boshqacha: haqiqiy klaviaturadek
  const vary = 0.85 + Math.random() * 0.3;
  if (name === 'key') {
    click(ctx, now, 3200 * vary, 0.22, 0.028);
    tone(ctx, now, 190 * vary, 110, 0.05, 0.04);
  } else {
    click(ctx, now, 1900 * vary, 0.32, 0.05);
    tone(ctx, now, 140, 70, 0.14, 0.09);
    click(ctx, now + 0.07, 2600, 0.1, 0.025);
  }
}

export function setSound(value: boolean) {
  on = value;
  try {
    localStorage.setItem(KEY, value ? 'on' : 'off');
  } catch {
    // Saqlash yopiq bo'lsa tanlov shu sahifa davomida amal qiladi
  }
  listeners.forEach((update) => update());
}

export const useSound = () => useSyncExternalStore((update) => (listeners.add(update), () => void listeners.delete(update)), () => on);
