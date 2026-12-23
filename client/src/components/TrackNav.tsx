import { useTranslation } from 'react-i18next';
import type { Challenge, Lesson, Text } from '../content/recruit';
import Icon from './Icon';

type Entry = Lesson | Challenge;
type Props = {
  title: string;
  entries: Entry[];
  open: boolean;
  onToggle: () => void;
  current: string;
  /** Hozir oçiq qöllanma (dars id yoki bölim kaliti) */
  doc: string;
  /** Bölimning umumiy qöllanmasi bölsa, uning kaliti */
  overview?: string;
  overviewOpen: boolean;
  onDoc: (id: string) => void;
  isDone: (id: string) => boolean;
  isOpen: (id: string) => boolean;
  onPick: (id: string) => void;
};

const Node = ({ done, active, locked }: { done: boolean; active: boolean; locked: boolean }) => (
  <span aria-hidden className={`relative z-10 grid size-4 shrink-0 place-items-center rounded-full border-2 bg-bg ${done ? '!bg-neon border-neon text-bg' : active ? 'border-neon shadow-[0_0_0_4px_rgb(159_239_0/0.18)]' : locked ? 'border-line' : 'border-edge'}`}>
    {done && <Icon name="check" className="size-2.5" />}
  </span>
);

/** Bölim — ketma-ket oçiladigan yöl. Har buyruqda ikki qator: «docs» (ixtiyoriy) va «task» (majburiy) */
export default function TrackNav({ title, entries, open, onToggle, current, doc, overview, overviewOpen, isDone, isOpen, onPick, onDoc }: Props) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language as keyof Text;
  const finished = entries.filter((e) => isDone(e.id)).length;
  const row = 'flex w-full cursor-pointer items-center gap-3 rounded-md pr-2 pl-2 text-left text-sm hover:text-neon disabled:cursor-not-allowed disabled:text-muted disabled:hover:text-muted aria-[current=true]:bg-neon/10 aria-[current=true]:text-neon';
  const lock = <Icon name="lock" className="ml-auto size-3 shrink-0" />;
  // docs ham task bilan birga oçiladi; bölim xulosasi — hamma vazifa bajarilgaç
  const docRow = (id: string, label: string, unlocked: boolean) => (
    <li key={`doc:${id}`}>
      <button onClick={() => onDoc(id)} disabled={!unlocked} aria-current={doc === id} className={`${row} py-1.5 text-muted`}>
        <span aria-hidden className="relative z-10 grid size-4 shrink-0 place-items-center bg-bg"><Icon name="book" className="size-3.5" /></span>
        <span className="truncate font-mono">{label}</span>
        {!unlocked && lock}
      </button>
    </li>
  );

  return (
    <section className="border-t border-line py-2">
      <button onClick={onToggle} aria-expanded={open} className="w-full cursor-pointer rounded px-2 py-1.5 text-left hover:bg-white/5">
        <span className="flex items-baseline justify-between gap-2">
          <span className="font-display text-sm font-bold">{title}</span>
          <span className="font-mono text-xs text-muted">{finished}/{entries.length}</span>
        </span>
        <span aria-hidden className="mt-2 flex gap-0.5">
          {entries.map((e) => <span key={e.id} className={`h-1 flex-1 ${isDone(e.id) ? 'bg-neon' : 'bg-white/10'}`} />)}
        </span>
      </button>
      {open && (
        <ol className="relative mt-1 before:absolute before:top-4 before:bottom-4 before:left-[15px] before:w-px before:bg-line">
          {entries.flatMap((entry) => {
            const active = !doc && entry.id === current;
            const task = (
              <li key={entry.id}>
                <button onClick={() => onPick(entry.id)} disabled={!isOpen(entry.id)} aria-current={active} className={`${row} py-2`}>
                  <Node done={isDone(entry.id)} active={active} locked={!isOpen(entry.id)} />
                  {'command' in entry ? (
                    <span className="font-mono leading-snug">{entry.command} task</span>
                  ) : (
                    <span className="leading-snug">
                      <Icon name="flag" className="mr-1.5 inline size-3.5 text-violet" />
                      {entry.title[lang]} <span className="text-xs text-amber-400">{'★'.repeat(entry.difficulty)}</span>
                    </span>
                  )}
                  {!isOpen(entry.id) && lock}
                </button>
              </li>
            );
            return 'command' in entry && !entry.id.endsWith('-fix') ? [docRow(entry.id, `${entry.command} docs`, isOpen(entry.id)), task] : [task];
          })}
          {overview && docRow(overview, t('nav2.overview'), overviewOpen)}
        </ol>
      )}
    </section>
  );
}
