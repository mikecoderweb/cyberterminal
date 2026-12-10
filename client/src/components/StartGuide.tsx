import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { goals, levelsOfSkill, startPlan, type Goal, type Skill } from '../content/start';
import type { Text } from '../content/recruit';
import { sectionsOf } from '../game';
import { systems } from '../systems';
import { tint } from '../theme';
import Icon from './Icon';
import OsLogo from './OsLogo';

const ui = {
  title: { uz: 'Qayerdan boşlay?', en: 'Where do I start?', ru: 'С чего начать?' },
  intro: { uz: 'Ikkita savolga javob bering, sizga mos yölni körsatamiz.', en: 'Answer two questions and we will show your path.', ru: 'Ответьте на два вопроса, и мы покажем ваш путь.' },
  skill: { uz: 'Hozir nimani bilasiz?', en: 'What do you know now?', ru: 'Что вы уже знаете?' },
  goal: { uz: 'Nima qilmoqçisiz?', en: 'What do you want to do?', ru: 'Чем хотите заниматься?' },
  path: { uz: 'Sizning yölingiz', en: 'Your path', ru: 'Ваш путь' },
  go: { uz: 'Birinçi darsni boşlaş', en: 'Start the first lesson', ru: 'Начать первый урок' },
  back: { uz: 'Orqaga', en: 'Back', ru: 'Назад' },
  again: { uz: 'Qaytadan tanlaş', en: 'Choose again', ru: 'Выбрать заново' },
};

const KEY = 'ct-start';
type Answer = { skill?: Skill; goal?: Goal };

function load(): Answer {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return {
      skill: levelsOfSkill.find((s) => s.id === saved.skill)?.id,
      goal: goals.find((g) => g.id === saved.goal)?.id,
    };
  } catch {
    return {};
  }
}

export default function StartGuide() {
  const { i18n } = useTranslation();
  const lang = i18n.language as keyof Text;
  const [answer, setAnswer] = useState<Answer>(load);
  const save = (next: Answer) => {
    setAnswer(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // Brauzer saqlashga ruxsat bermasa ham savollar ishlayveradi
    }
  };
  const { skill, goal } = answer;
  const plan = skill && goal ? startPlan(skill, goal) : null;
  const options = skill ? goals : levelsOfSkill;

  return (
    <section aria-labelledby="start-title" className="card p-5 sm:p-6">
      <h2 id="start-title" className="text-lg font-semibold">{ui.title[lang]}</h2>
      {!plan ? (
        <>
          <p className="mt-1 text-sm text-muted">{ui.intro[lang]}</p>
          <div className="mt-4 flex items-center justify-between gap-3">
            <h3 className="font-semibold">
              <span className="mr-2 text-neon">{skill ? '2/2' : '1/2'}</span>
              {(skill ? ui.goal : ui.skill)[lang]}
            </h3>
            {skill && (
              <button type="button" onClick={() => save({})} className="cursor-pointer text-sm text-muted hover:text-neon">← {ui.back[lang]}</button>
            )}
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {options.map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => save(skill ? { skill, goal: option.id as Goal } : { skill: option.id as Skill })}
                className="card-hover cursor-pointer rounded-lg border border-line px-4 py-3 text-left text-sm font-semibold"
              >
                {option.label[lang]}
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <p className="mt-1 text-sm text-muted">{ui.path[lang]}: {goals.find((g) => g.id === goal)!.label[lang]}</p>
          <ol className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {plan.map((id, index) => {
              const system = systems.find((s) => s.id === id)!;
              return (
                <li key={id}>
                  <Link to={`/${id}`} className="card-hover flex items-center gap-3 rounded-lg border border-line px-3 py-2.5">
                    <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-md bg-neon/15 text-xs font-bold text-neon">{index + 1}</span>
                    <span style={{ color: tint(system.color) }}><OsLogo os={id} className="size-4.5" /></span>
                    <span className="truncate text-sm font-semibold">{system.name}</span>
                  </Link>
                </li>
              );
            })}
          </ol>
          <div className="mt-5 flex flex-wrap items-center gap-4">
            <Link to={`/${plan[0]}/recruit?task=${sectionsOf(plan[0])[0].entries[0].id}`} className="btn btn-primary">
              {ui.go[lang]} <Icon name="arrow" className="size-4" />
            </Link>
            <button type="button" onClick={() => save({})} className="cursor-pointer text-sm text-muted hover:text-neon">↺ {ui.again[lang]}</button>
          </div>
        </>
      )}
    </section>
  );
}
