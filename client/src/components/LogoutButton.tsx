import { useTranslation } from 'react-i18next';
import { useAccount } from '../account';
import Icon from './Icon';

export default function LogoutButton({ className = '' }: { className?: string }) {
  const { t } = useTranslation();
  const { logout } = useAccount();
  return (
    <button type="button" onClick={() => void logout()} className={`btn btn-secondary shrink-0 !text-red-400 ${className}`}>
      <Icon name="logout" className="size-4" />
      {t('auth.logout')}
    </button>
  );
}
