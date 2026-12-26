import { motion } from 'motion/react';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router';
import { useAccount } from '../account';
import { guestProgress } from '../guest';
import SocialLogin from './SocialLogin';

const field = 'field mt-1 w-full px-3 py-2 font-mono';

export default function AuthForm() {
  const { t } = useTranslation();
  const { login } = useAccount();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  // Rejim manzildan olinadi: tepadagi "Ro'yxatdan o'tish" tugmasi shu sahifada ham ishlaydi
  const [params, setParams] = useSearchParams();
  const mode = params.get('mode') === 'register' ? 'register' : 'login';

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    // Kirishdan oldin ölçanadi: akkaunt oçilgaç mehmon progressi serverga köçib ketadi
    const fresh = mode === 'register' && guestProgress().done.length === 0;
    const failed = await login(mode, String(form.get('username')), String(form.get('password')));
    // Yangi öquvçi profilga emas, birinçi darsga borsin
    if (!failed && fresh) navigate('/linux/recruit?task=pwd');
    setError(failed ?? '');
    setBusy(false);
  };

  return (
    <motion.form
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      onSubmit={submit}
      className="card mx-auto mt-4 max-w-sm space-y-4 p-6 sm:mt-12 sm:p-8"
    >
      <h1 className="text-2xl font-bold">{t(`auth.${mode}`)}</h1>
      <label className="block text-sm">
        {t('auth.username')}
        <input name="username" required minLength={3} maxLength={20} pattern="[A-Za-z0-9_]+" autoComplete="username" className={field} />
      </label>
      <label className="block text-sm">
        {t('auth.password')}
        <input
          name="password"
          type="password"
          required
          minLength={8}
          maxLength={72}
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          className={field}
        />
      </label>
      {params.get('oauth') === 'failed' && !error && <p role="alert" className="text-sm text-red-400">{t('auth.oauthFailed')}</p>}
      {mode === 'register' && <p className="text-xs text-muted">{t('auth.rules')}</p>}
      {error && <p role="alert" className="text-sm text-red-400">{t(`auth.errors.${error}`, { defaultValue: t('auth.errors.server') })}</p>}
      <button disabled={busy} className="w-full btn btn-primary">
        {t(`auth.${mode}`)}
      </button>
      <SocialLogin />
      <button
        type="button"
        onClick={() => {
          const next = new URLSearchParams(params);
          if (mode === 'login') next.set('mode', 'register');
          else next.delete('mode');
          setParams(next);
          setError('');
        }}
        className="w-full cursor-pointer text-sm text-muted underline hover:text-neon"
      >
        {t(mode === 'login' ? 'auth.noAccount' : 'auth.haveAccount')}
      </button>
    </motion.form>
  );
}
