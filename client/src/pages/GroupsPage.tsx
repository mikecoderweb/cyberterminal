import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useAccount } from '../account';
import Groups from '../components/Groups';

export default function GroupsPage() {
  const { t } = useTranslation();
  const { username } = useAccount();

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-mono text-2xl text-neon">$ {t('admin.tabs.groups')}</h1>
      {!username ? (
        <p className="mt-4 text-muted">
          {t('group.guest')} <Link to="/account?mode=register" className="font-bold text-neon underline">{t('auth.register')}</Link>
        </p>
      ) : (
        <>
          <h2 className="mt-6 font-mono text-cyan">$ {t('group.mine')}</h2>
          <p className="mt-1 text-sm text-muted">{t('group.mineHint')}</p>
          <Groups />
        </>
      )}
    </div>
  );
}
