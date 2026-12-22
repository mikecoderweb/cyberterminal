import PageHeader from '../components/PageHeader';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useAccount } from '../account';
import { motion } from 'motion/react';
import { questions, ROUND, shuffle, type Lang } from '../quiz';

const BEST = 'ct-quiz-best';
type Summary = { attempts: number; best: number; average: number };
const text = (value: string | Record<Lang, string>, lang: Lang) => (typeof value === 'string' ? value : value[lang]);

export default function Quiz() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language as Lang;
  const [round, setRound] = useState(0);
  const set = useMemo(() => shuffle(questions).slice(0, ROUND), [round]);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const { username } = useAccount();
  const [best, setBest] = useState(() => Number(localStorage.getItem(BEST) ?? 0));
  // Akkauntga kirgan o'yinchining natijalari serverda alohida saqlanadi (XP va sertifikatga ta'sir qilmaydi)
  const [summary, setSummary] = useState<Summary | null>(null);
  useEffect(() => {
    if (!username) return void setSummary(null);
    fetch('/api/quiz/me', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).then(setSummary).catch(() => {});
  }, [username]);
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
    if (last && username) {
      fetch('/api/quiz', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ score, total: set.length }) })
        .then((r) => (r.ok ? r.json() : null))
        .then((body) => body && setSummary(body))
        .catch(() => {});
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
    <div className="mx-auto max-w-3xl">
      <PageHeader icon="quiz" title={t('quiz.title')}>{t('quiz.intro', { n: ROUND })}</PageHeader>
      {summary && summary.attempts > 0 && !finished && <p className="mt-1 font-mono text-xs text-cyan">{t('quiz.saved', { n: summary.attempts, best: summary.best, avg: summary.average })}</p>}

      {!finished ? (
        <div className="mt-6 card p-5">
          <p className="font-mono text-xs text-cyan">{index + 1}/{set.length} · {t('quiz.score')}: {score}</p>
          <div aria-hidden className="mt-2 flex gap-1">
            {set.map((_, i) => <span key={i} className={`h-1 flex-1 ${i < index ? 'bg-neon' : i === index ? 'bg-neon/50' : 'bg-white/8'}`} />)}
          </div>
          <h2 className="mt-4 text-lg font-bold">{question.q[lang]}</h2>
          <ul className="mt-4 grid gap-2">
            {question.options.map((option, i) => {
              const right = picked !== null && i === question.answer;
              const wrong = picked === i && i !== question.answer;
              return (
                // To'g'ri javob "sakraydi", xato javob silkinadi
                <motion.li key={i} animate={right ? { scale: [1, 1.04, 1] } : wrong ? { x: [0, -10, 10, -6, 6, 0] } : {}} transition={{ duration: 0.4 }}>
                  <button
                    onClick={() => choose(i)}
                    disabled={picked !== null}
                    className={`w-full cursor-pointer rounded-lg border px-4 py-3 text-left transition-colors disabled:cursor-default ${right ? 'border-neon bg-neon/15 text-neon' : wrong ? 'border-red-400 bg-red-500/10 text-red-300' : 'border-line bg-raised hover:border-neon hover:bg-neon/5'}`}
                  >
                    {text(option, lang)} {right && '✔'} {wrong && '✘'}
                  </button>
                </motion.li>
              );
            })}
          </ul>
          {picked !== null && (
            <button onClick={next} className="mt-4 btn btn-primary">
              {index + 1 >= set.length ? t('quiz.finish') : t('quiz.next')} →
            </button>
          )}
        </div>
      ) : (
        <div className="mt-6 card p-8 text-center">
          <p className="text-sm text-muted uppercase">{t('quiz.result')}</p>
          <p className="mt-2 font-mono text-6xl font-bold text-neon">{score}/{set.length}</p>
          <p className="mt-3">{t(score >= 9 ? 'quiz.great' : score >= 6 ? 'quiz.good' : 'quiz.learn')}</p>
          <p className="mt-1 font-mono text-sm text-cyan">{t('quiz.best')}: {best}/{ROUND}</p>
          {summary && <p className="mt-1 font-mono text-xs text-muted">{t('quiz.saved', { n: summary.attempts, best: summary.best, avg: summary.average })}</p>}
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button onClick={again} className="btn btn-primary">{t('quiz.again')}</button>
            <Link to="/" className="btn btn-secondary">{t('quiz.learnLink')}</Link>
          </div>
        </div>
      )}
    </div>
  );
}
