import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { explain, readable, type Part } from '../content/explain';
import type { Lesson, Text } from '../content/recruit';
import type { OS } from '../terminal/shell';
import CopyButton from './CopyButton';
import Icon from './Icon';

const ui = {
  open: { uz: 'Tuşunmadim', en: "I don't get it", ru: 'Не понимаю' },
  title: { uz: 'Bölaklab tuşuntiramiz', en: 'Piece by piece', ru: 'Разберём по частям' },
  show: { uz: 'Tayyor javobni körsatiş', en: 'Show the answer', ru: 'Показать ответ' },
  answer: { uz: 'Terminalga şuni yozing, har qatordan keyin Enter bosing:', en: 'Type this in the terminal, pressing Enter after each line:', ru: 'Введите это в терминале, нажимая Enter после каждой строки:' },
};

/** Darsda tiqilib qolgan odam uchun: avval bo'laklar tushuntiriladi, keyin javob */
export default function LessonHelp({ os, lesson }: { os: OS; lesson: Lesson }) {
  const { i18n } = useTranslation();
  const lang = i18n.language as keyof Text;
  const [help, setHelp] = useState<{ lines: string[]; parts: Part[] } | null>(null);
  const [answer, setAnswer] = useState(false);

  const open = async () => {
    // Javoblar faqat so'ralganda yuklanadi
    const { solutions } = await import('../content/solutions');
    const lines = solutions[os][lesson.id];
    setHelp({ lines, parts: explain(lines, lesson) });
  };

  if (!help)
    return (
      <button type="button" onClick={open} className="card-hover mt-3 flex w-full cursor-pointer items-center gap-2 rounded-lg border border-line p-3 text-left text-sm font-semibold">
        <Icon name="bulb" className="size-4 text-amber-400" /> {ui.open[lang]}
      </button>
    );

  return (
    <div className="mt-3 rounded-lg border border-line bg-raised p-4 text-sm">
      <h2 className="flex items-center gap-2 font-bold">
        <Icon name="bulb" className="size-4 text-amber-400" /> {ui.title[lang]}
      </h2>
      <dl className="mt-3 space-y-2.5">
        {help.parts.map(({ part, text }) => (
          <div key={part}>
            <dt><code className="rounded bg-neon/10 px-1.5 py-0.5 font-mono break-all text-neon">{readable(part)}</code></dt>
            <dd className="mt-1 text-muted">{text[lang]}</dd>
          </div>
        ))}
      </dl>
      {answer ? (
        <>
          <p className="mt-4 font-semibold">{ui.answer[lang]}</p>
          <div className="relative mt-2">
            <pre className="field overflow-x-auto px-3 py-2.5 pr-28 font-mono whitespace-pre-wrap">{help.lines.map(readable).join('\n')}</pre>
            <CopyButton text={help.lines.join('\n')} className="!top-1.5" />
          </div>
        </>
      ) : (
        <button type="button" onClick={() => setAnswer(true)} className="btn btn-secondary mt-4">{ui.show[lang]}</button>
      )}
    </div>
  );
}
