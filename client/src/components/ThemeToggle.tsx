import { useTranslation } from 'react-i18next';
import { toggleTheme, useTheme } from '../theme';
import Icon from './Icon';

export default function ThemeToggle() {
  const { t } = useTranslation();
  const theme = useTheme();
  const label = t(theme === 'dark' ? 'theme.light' : 'theme.dark');
  return (
    <button
      type="button"
      onMouseDown={(event) => event.preventDefault()}
      onClick={toggleTheme}
      title={label}
      aria-label={label}
      className="field grid size-8 shrink-0 cursor-pointer place-items-center text-muted hover:text-neon"
    >
      <Icon name={theme === 'dark' ? 'sun' : 'moon'} className="size-4" />
    </button>
  );
}
