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
  isDone: (id: string) => boolean;
  isOpen: (id: string) => boolean;
  onPick: (id: string) => void;
};

const Node = ({ done, active, locked }: { done: boolean; active: boolean; locked: boolean }) => (
  <span aria-hidden className={`relative z-10 grid size-4 shrink-0 place-items-center rounded-full border-2 bg-bg ${done ? '!bg-neon border-neon text-bg' : active ? 'border-neon shadow-[0_0_0_4px_rgb(159_239_0/0.18)]' : locked ? 'border-line' : 'border-edge'}`}>
    {done && <Icon name="check" className="size-2.5" />}
  </span>
);

/** Bölim — ketma-ket oçiladigan yöl. «Hujum» va «tuzatiş» juftligi bitta qatorda turadi */
export default function TrackNav({ title, entries, open, onToggle, current, isDone, isOpen, onPick }: Props) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language as keyof Text;
  const ids = new Set(entries.map((e) => e.id));
  const rows = entries.filter((e) => !(e.id.endsWith('-fix') && ids.has(e.id.slice(0, -4))));
  const finished = entries.filter((e) => isDone(e.id)).length;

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
          {rows.map((entry) => {
            const fix = entries.find((e) => e.id === `${entry.id}-fix`);
            const active = entry.id === current;
            const done = isDone(entry.id) && (!fix || isDone(fix.id));
            return (
              <li key={entry.id} className={`flex items-center gap-1 rounded-md pr-1 ${active || fix?.id === current ? 'bg-neon/10' : ''}`}>
                <button onClick={() => onPick(entry.id)} disabled={!isOpen(entry.id)} aria-current={active} className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-md py-2 pl-2 text-left text-sm hover:text-neon disabled:cursor-not-allowed disabled:text-muted aria-[current=true]:text-neon">
                  <Node done={done} active={active || fix?.id === current} locked={!isOpen(entry.id)} />
                  {'command' in entry ? (
                    <span className={`leading-snug ${fix ? '' : 'font-mono'}`}>{entry.command}</span>
                  ) : (
                    <span className="leading-snug">
                      <Icon name="flag" className="mr-1.5 inline size-3.5 text-violet" />
                      {entry.title[lang]} <span className="text-xs text-amber-400">{'★'.repeat(entry.difficulty)}</span>
                    </span>
                  )}
                </button>
                {fix && (
                  <button onClick={() => onPick(fix.id)} disabled={!isOpen(fix.id)} aria-current={fix.id === current} aria-label={`${'command' in fix ? fix.command : ''}`} className="shrink-0 cursor-pointer rounded border border-line px-1.5 py-0.5 text-[11px] text-muted hover:border-neon hover:text-neon disabled:cursor-not-allowed disabled:opacity-40 aria-[current=true]:border-neon aria-[current=true]:bg-neon aria-[current=true]:text-bg">
                    {isDone(fix.id) ? '✓ ' : ''}{t('nav2.fix')}
                  </button>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
