import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useAccount } from '../account';
import { frozen } from '../awards';
import { careerOwnerOf, saveCareerCertificate } from '../certificates';
import { careers } from '../content/careers';
import { countOf } from '../game';
import { systems } from '../systems';
import { tint } from '../theme';
import Icon from './Icon';
import OsLogo from './OsLogo';

/** Bitta kasb: bosqichlar, umumiy foiz va keyingi qadam yoki sertifikat. `details` — toollar sahifasiga havola */
export function CareerCard({ career: { id, icon, tracks }, details }: { career: (typeof careers)[number]; details?: boolean }) {
  const { t, i18n } = useTranslation();
  const { progress, user } = useAccount();
  const steps = tracks.map((os) => ({ system: systems.find((s) => s.id === os)!, ...countOf(progress, os) }));
  const done = steps.reduce((sum, s) => sum + s.done, 0);
  const total = steps.reduce((sum, s) => sum + s.total, 0);
  const percent = Math.round((done / total) * 100);
  // Birinchi tugallanmagan bosqich; hammasi tugagan bo'lsa boshiga
  const next = steps.find((s) => s.done < s.total) ?? steps[0];

  return (
    <li className="card flex flex-col p-5">
      <div className="flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-neon/15 text-neon">
          <Icon name={icon} />
        </span>
        <h3 className="font-semibold">{t(`careers.${id}.name`)}</h3>
      </div>
      <p className="mt-3 text-sm text-muted">{t(`careers.${id}.about`)}</p>
      <ol className="mt-4 space-y-1">
        {steps.map((step, index) => (
          <li key={step.system.id}>
            <Link to={`/${step.system.id}`} className="flex items-center gap-3 rounded-lg px-2 py-1.5 text-sm hover:bg-raised">
              <span aria-hidden className="w-4 shrink-0 text-xs text-muted tabular-nums">{index + 1}</span>
              <span style={{ color: tint(step.system.color) }}><OsLogo os={step.system.id} className="size-4" /></span>
              <span className="min-w-0 flex-1 truncate">{step.system.name}</span>
              {step.done === step.total ? (
                <Icon name="check" className="size-4 text-neon" />
              ) : (
                <span className="text-xs text-muted tabular-nums">{step.done}/{step.total}</span>
              )}
            </Link>
          </li>
        ))}
      </ol>
      <div className="mt-auto pt-4">
        <div className="flex items-center gap-3">
          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-raised">
            <span className="block h-full rounded-full bg-neon" style={{ width: `${percent}%` }} />
          </span>
          <span className="text-sm text-muted tabular-nums">{percent}%</span>
        </div>
        {done < total ? (
          <>
            <Link to={`/${next.system.id}`} className="btn btn-secondary mt-3 w-full">
              {t(done ? 'home.continue' : 'map.start')}: {next.system.name} <Icon name="arrow" className="size-4" />
            </Link>
            <p className="mt-2 text-center text-xs text-muted">{t('careers.certLocked')}</p>
          </>
        ) : user ? (
          <button type="button" className="btn btn-primary mt-3 w-full" onClick={() => void saveCareerCertificate(t, i18n.language, { ...careerOwnerOf(user, frozen(user.id, progress, 'career', id).progress, id), ...frozen(user.id, progress, 'career', id).stamp }, user.username)}>
            {t('careers.certDownload')}
          </button>
        ) : (
          <Link to="/account?mode=register" className="btn btn-primary mt-3 w-full">{t('careers.certRegister')}</Link>
        )}
        {details && (
          <Link to={`/careers?path=${id}`} className="mt-3 block text-center text-sm font-semibold text-neon hover:underline">{t('careers.details')}</Link>
        )}
      </div>
    </li>
  );
}

/** Bosh sahifada eng mashhur uchtasi, qolgani Kasblar sahifasida */
export default function CareerPaths() {
  const { t } = useTranslation();
  return (
    <section aria-labelledby="careers-title">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="careers-title" className="text-xl font-bold">{t('careers.title')}</h2>
          <p className="mt-1 text-sm text-muted">{t('careers.hint')}</p>
        </div>
        <Link to="/careers" className="btn btn-secondary">{t('careers.all', { n: careers.length })} <Icon name="arrow" className="size-4" /></Link>
      </div>
      <ul className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-3">
        {careers.slice(0, 3).map((career) => <CareerCard key={career.id} career={career} details />)}
      </ul>
    </section>
  );
}
