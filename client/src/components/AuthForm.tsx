import { motion } from 'motion/react';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { useAccount } from '../account';
import SocialLogin from './SocialLogin';

const field = 'mt-1 w-full rounded border border-white/15 bg-bg px-3 py-2 font-mono focus:border-neon focus:outline-none';

export default function AuthForm() {
  const { t } = useTranslation();
  const { login } = useAccount();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  // Rejim manzildan olinadi: tepadagi "Ro'yxatdan o'tish" tugmasi shu sahifada ham ishlaydi
  const [params, setParams] = useSearchParams();
  const mode = params.get('mode') === 'register' ? 'register' : 'login';

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError((await login(mode, String(form.get('username')), String(form.get('password')))) ?? '');
    setBusy(false);
  };

  return (
    <motion.form
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      onSubmit={submit}
      className="mx-auto max-w-sm space-y-4 rounded-xl border border-white/10 bg-panel p-6"
    >
      <h1 className="font-mono text-2xl text-neon">$ {t(`auth.${mode}`)}</h1>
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
      <button disabled={busy} className="w-full cursor-pointer rounded bg-neon py-2 font-bold text-bg disabled:opacity-50">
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
