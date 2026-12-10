import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';

export default function NotFound() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  return (
    <div className="mx-auto max-w-lg py-16 text-center">
      <p className="font-mono text-7xl font-bold text-neon">404</p>
      <p className="card mt-6 p-4 text-left font-mono text-sm break-all text-muted">
        <span className="text-neon">$</span> cd {pathname}
        <br />
        bash: cd: {pathname}: No such file or directory
      </p>
      <p className="mt-4 text-muted">{t('notFound.text')}</p>
      <Link to="/" className="btn btn-primary mt-6">cd ~ · {t('notFound.home')}</Link>
    </div>
  );
}
