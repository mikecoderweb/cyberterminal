import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import CopyButton from '../components/CopyButton';
import PageHeader from '../components/PageHeader';
import type { Lesson, Text } from '../content/recruit';
import { sectionsOf } from '../game';
import { systems } from '../systems';

// Darslardagi buyruqlarning o'zi: alohida ro'yxat yuritilmaydi
const commands = systems.flatMap((system) =>
  sectionsOf(system.id)
    .flatMap((section) => section.entries)
    .filter((entry): entry is Lesson => 'command' in entry)
    .map((lesson) => ({ system, lesson })),
);
const PAGE = 60;

export default function Commands() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language as keyof Text;
  const [query, setQuery] = useState('');
  const [track, setTrack] = useState('');
  const [limit, setLimit] = useState(PAGE);
  const needle = query.trim().toLowerCase();
  const found = commands.filter(
    ({ system, lesson }) => (!track || system.id === track) && (!needle || `${lesson.command} ${lesson.full} ${lesson.what[lang]}`.toLowerCase().includes(needle)),
  );

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader icon="search" title={t('cmd.title')}>{t('cmd.intro')}</PageHeader>
      <div className="flex flex-wrap gap-2">
        <input value={query} onChange={(e) => { setQuery(e.target.value); setLimit(PAGE); }} type="search" aria-label={t('cmd.search')} placeholder={t('cmd.search')} className="field min-w-0 flex-1 px-3 py-2 font-mono text-sm" />
        <select value={track} onChange={(e) => { setTrack(e.target.value); setLimit(PAGE); }} aria-label={t('home.tracks')} className="field px-3 py-2 text-sm">
          <option value="">{t('home.all')}</option>
          {systems.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </div>
      <p className="mt-3 text-sm text-muted" role="status">{t('cmd.found', { n: found.length })}</p>
      <ul className="mt-2 border-t border-line">
        {found.slice(0, limit).map(({ system, lesson }) => (
          <li key={`${system.id}:${lesson.id}`} className="relative">
            <Link to={`/${system.id}/recruit?task=${lesson.id}`} className="grid gap-x-4 gap-y-1 border-b border-line py-3 pr-28 pl-2 hover:bg-raised sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)_6rem]">
              <code className="font-mono text-sm font-bold break-words text-neon">{lesson.syntax}</code>
              <span className="text-sm">{lesson.what[lang]}</span>
              <span className="text-sm text-muted sm:text-right">{system.name}</span>
            </Link>
            <CopyButton text={lesson.syntax} />
          </li>
        ))}
      </ul>
      {found.length > limit && <button type="button" onClick={() => setLimit(limit + PAGE)} className="btn btn-secondary mt-4 w-full">{t('cmd.more')}</button>}
    </div>
  );
}
