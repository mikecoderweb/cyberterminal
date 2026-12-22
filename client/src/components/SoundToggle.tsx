import { useTranslation } from 'react-i18next';
import { setSound, useSound } from '../sound';
import Icon from './Icon';

export default function SoundToggle() {
  const { t } = useTranslation();
  const on = useSound();
  return (
    <button type="button" onClick={() => setSound(!on)} aria-pressed={on} aria-label={t('sound.label')} title={t('sound.label')} className={`grid size-9 shrink-0 cursor-pointer place-items-center rounded border border-line hover:bg-raised ${on ? 'text-neon' : 'text-muted'}`}>
      <Icon name={on ? 'sound' : 'mute'} />
    </button>
  );
}
