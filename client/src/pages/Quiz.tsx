import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { questions, ROUND, shuffle, type Lang } from '../quiz';

const BEST = 'ct-quiz-best';
const text = (value: string | Record<Lang, string>, lang: Lang) => (typeof value === 'string' ? value : value[lang]);

export default function Quiz() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language as Lang;
  const [round, setRound] = useState(0);
  const set = useMemo(() => shuffle(questions).slice(0, ROUND), [round]);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => Number(localStorage.getItem(BEST) ?? 0));
  const finished = index >= set.length;
  const question = set[index];

  const choose = (choice: number) => {
    if (picked !== null) return;
    setPicked(choice);
    if (choice === question.answer) setScore(score + 1);
  };
  const next = () => {
    const last = index + 1 >= set.length;
    if (last && score > best) {
      localStorage.setItem(BEST, String(score));
      setBest(score);
    }
    setPicked(null);
    setIndex(index + 1);
  };
  const again = () => {
    setRound(round + 1);
    setIndex(0);
    setPicked(null);
    setScore(0);
  };

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="font-mono text-2xl text-neon">$ {t('quiz.title')}</h1>
      <p className="mt-2 text-muted">{t('quiz.intro', { n: ROUND })}</p>

      {!finished ? (
        <div className="mt-6 rounded-xl border border-white/10 bg-panel p-5">
          <p className="font-mono text-xs text-cyan">{index + 1}/{set.length} · {t('quiz.score')}: {score}</p>
          <h2 className="mt-3 text-lg font-bold">{question.q[lang]}</h2>
          <ul className="mt-4 grid gap-2">
            {question.options.map((option, i) => {
              const right = picked !== null && i === question.answer;
              const wrong = picked === i && i !== question.answer;
              return (
                <li key={i}>
                  <button
                    onClick={() => choose(i)}
                    disabled={picked !== null}
                    className={`w-full cursor-pointer rounded-lg border px-4 py-2 text-left disabled:cursor-default ${right ? 'border-neon bg-neon/15 text-neon' : wrong ? 'border-red-400 bg-red-500/10 text-red-300' : 'border-white/10 hover:border-neon'}`}
                  >
                    {text(option, lang)} {right && '✔'} {wrong && '✘'}
                  </button>
                </li>
              );
            })}
          </ul>
          {picked !== null && (
            <button onClick={next} className="mt-4 cursor-pointer rounded bg-neon px-5 py-2 font-bold text-bg">
              {index + 1 >= set.length ? t('quiz.finish') : t('quiz.next')} →
            </button>
          )}
        </div>
      ) : (
        <div className="mt-6 rounded-xl border border-neon/60 bg-panel p-8 text-center">
          <p className="text-sm text-muted uppercase">{t('quiz.result')}</p>
          <p className="mt-2 font-mono text-6xl font-bold text-neon">{score}/{set.length}</p>
          <p className="mt-3">{t(score >= 9 ? 'quiz.great' : score >= 6 ? 'quiz.good' : 'quiz.learn')}</p>
          <p className="mt-1 font-mono text-sm text-cyan">{t('quiz.best')}: {best}/{ROUND}</p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button onClick={again} className="cursor-pointer rounded bg-neon px-5 py-2 font-bold text-bg">{t('quiz.again')}</button>
            <Link to="/" className="rounded border border-white/20 px-5 py-2 hover:border-neon">{t('quiz.learnLink')}</Link>
          </div>
        </div>
      )}
    </div>
  );
}
