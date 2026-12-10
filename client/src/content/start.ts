import type { OS } from '../terminal/shell';
import { careers } from './careers';
import type { Text } from './recruit';

/** "Qayerdan boshlay?": ikki savol → bitta aniq yo'l */
const t = (uz: string, en: string, ru: string): Text => ({ uz, en, ru });

export const levelsOfSkill = [
  { id: 'new', label: t('Terminalni heç işlatmaganman', 'I have never used a terminal', 'Никогда не пользовался терминалом') },
  { id: 'some', label: t('Bir neçta buyruqni bilaman', 'I know a few commands', 'Знаю несколько команд') },
  { id: 'good', label: t('Linux da bemalol işlayman', 'I am comfortable with Linux', 'Свободно работаю в Linux') },
] as const;

export const goals = [
  { id: 'pentest', label: t('Tizimlarni buzib tekşirmoqçiman', 'Break into systems to test them', 'Тестировать системы на взлом') },
  { id: 'soc', label: t('Hujumlardan himoya qilmoqçiman', 'Defend against attacks', 'Защищать от атак') },
  { id: 'sysadmin', label: t('Serverlarni boşqarmoqçiman', 'Run servers', 'Управлять серверами') },
  { id: 'backend', label: t('Dastur yozmoqçiman', 'Write software', 'Писать программы') },
  { id: 'unsure', label: t('Hali bilmayman, sinab köraman', "I don't know yet, just exploring", 'Пока не знаю, хочу попробовать') },
] as const;

export type Skill = (typeof levelsOfSkill)[number]['id'];
export type Goal = (typeof goals)[number]['id'];

export function startPlan(skill: Skill, goal: Goal): OS[] {
  const tracks: OS[] = goal === 'unsure' ? ['linux', 'netbasics', 'bash', 'web'] : (careers.find((c) => c.id === goal)!.tracks as OS[]);
  // Yangi odam doim Linux'dan boshlaydi
  if (skill === 'new') return ['linux', ...tracks.filter((id) => id !== 'linux')];
  if (skill === 'good') return tracks.filter((id) => id !== 'linux');
  return tracks;
}
