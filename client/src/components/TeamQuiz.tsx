import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { teamFor, teamQuestions } from '../content/teamQuiz';
import { teams } from '../content/teams';
import { systems } from '../systems';
import Icon from './Icon';

export default function TeamQuiz() {
  const { t, i18n } = useTranslation();
  const lang = (['uz', 'en', 'ru'].includes(i18n.language) ? i18n.language : 'uz') as 'uz' | 'en' | 'ru';
  // null — boshlanmagan
  const [picked, setPicked] = useState<Parameters<typeof teamFor>[0] | null>(null);
  const question = picked && teamQuestions[picked.length];
  const result = picked && !question ? teams.find((team) => team.id === teamFor(picked))! : null;
  const first = result && systems.find((s) => s.id === result.tracks[0])!;

  return (
    <section aria-live="polite" className="card mb-6 p-5">
      {!picked && (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold">{t('teamQuiz.title')}</h2>
            <p className="mt-1 text-sm text-muted">{t('teamQuiz.hint', { n: teamQuestions.length })}</p>
          </div>
          <button type="button" className="btn btn-primary" onClick={() => setPicked([])}>
            {t('teamQuiz.start')} <Icon name="arrow" className="size-4" />
          </button>
        </div>
      )}
      {picked && question && (
        <>
          <p className="text-sm text-muted tabular-nums">{picked.length + 1} / {teamQuestions.length}</p>
          <h2 className="mt-1 text-lg font-bold">{question.q[lang]}</h2>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {question.answers.map((answer) => (
              <button key={answer.team} type="button" className="btn btn-secondary !justify-start !text-left" onClick={() => setPicked([...picked, answer.team])}>
                {answer.text[lang]}
              </button>
            ))}
          </div>
          {picked.length > 0 && (
            <button type="button" className="mt-3 cursor-pointer text-sm text-muted hover:text-ink" onClick={() => setPicked(picked.slice(0, -1))}>
              ← {t('teamQuiz.back')}
            </button>
          )}
        </>
      )}
      {result && first && (
        <>
          <p className="text-sm text-muted">{t('teamQuiz.result')}</p>
          <h2 className="mt-1 flex items-center gap-2.5 text-2xl font-bold">
            <span aria-hidden className="size-4 rounded-full border border-muted" style={{ background: result.color }} />
            {result.name}
          </h2>
          <p className="mt-2 max-w-2xl">{result.what[lang]}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link to={`/${first.id}`} className="btn btn-primary">{t('teamQuiz.begin')}: {first.name} <Icon name="arrow" className="size-4" /></Link>
            <a href={`#${result.id}`} className="btn btn-secondary">{t('teamQuiz.more')}</a>
            <button type="button" className="btn btn-secondary" onClick={() => setPicked([])}>{t('teamQuiz.again')}</button>
          </div>
        </>
      )}
    </section>
  );
}
