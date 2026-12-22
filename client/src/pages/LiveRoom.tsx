import { motion } from 'motion/react';
import QRCode from 'qrcode';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router';
import { useAccount } from '../account';
import { OsBackdrop } from '../components/OsLogo';
import LiveToasts from '../components/LiveToasts';
import PlayerLook from '../components/PlayerLook';
import { colors, icons, randomLook } from '../looks';
import Scoreboard, { Standings } from '../components/Scoreboard';
import { systems } from '../systems';
import { levels, type Challenge, type Lesson, type Text } from '../content/recruit';
import { sectionsOf } from '../game';
import { liveSend, tokenKey, useLive, type LiveView } from '../live';
import { createShell, type OS } from '../terminal/shell';
import Terminal from '../terminal/Terminal';

const primary = 'btn btn-primary';
const findEntry = (os: OS, id: string): Lesson | Challenge | undefined => (levels[os] ? sectionsOf(os).flatMap((s) => s.entries).find((e) => e.id === id) : undefined);

export default function LiveRoom() {
  const { code = '' } = useParams();
  return <Room key={code} code={/^\d{6}$/.test(code) ? code : '000000'} />;
}

function Room({ code }: { code: string }) {
  const { t } = useTranslation();
  const [token, setToken] = useState(() => sessionStorage.getItem(tokenKey(code)) ?? '');
  const { view, error, refresh } = useLive(code, token);
  const navigate = useNavigate();
  const { t: translate } = useTranslation();

  // Oyna yopilsa yoki boshqa sahifaga o'tilsa serverga darhol bildiriladi (keepalive: yopilayotganda ham yetib boradi)
  useEffect(() => {
    if (!token) return;
    const bye = () => void fetch(`/api/live/${code}/bye`, { method: 'POST', headers: { 'x-player': token }, keepalive: true }).catch(() => undefined);
    window.addEventListener('pagehide', bye);
    return () => {
      window.removeEventListener('pagehide', bye);
      bye();
    };
  }, [code, token]);

  const leave = async () => {
    await liveSend(`/${code}/leave`, {}, token);
    sessionStorage.removeItem(tokenKey(code));
    navigate('/live');
  };

  if (error === 'noGame')
    return (
      <p className="text-center text-muted">
        {t('live.errors.noGame')} <Link to="/live" className="text-neon underline">{t('live.title')}</Link>
      </p>
    );
  if (!view) return <p className="text-center font-mono text-muted">…</p>;
  if (!view.joined)
    return (
      <JoinForm
        code={code}
        over={view.status === 'finished'}
        onJoin={(value) => {
          sessionStorage.setItem(tokenKey(code), value);
          setToken(value);
        }}
      />
    );
  return (
    <>
      <OsBackdrop os={view.os} color={systems.find((s) => s.id === view.os)!.color} />
      {view.isHost ? <Host code={code} view={view} refresh={refresh} /> : <Player code={code} token={token} view={view} />}
      {!view.isHost && view.status !== 'finished' && (
        <div className="mt-8 text-center">
          <button onClick={() => void leave()} className="cursor-pointer text-sm text-muted underline hover:text-red-300">{translate('live.leave')}</button>
        </div>
      )}
      <LiveToasts events={view.events} />
    </>
  );
}

function JoinForm({ code, over, onJoin }: { code: string; over: boolean; onJoin: (token: string) => void }) {
  const { t } = useTranslation();
  const { user } = useAccount();
  const [error, setError] = useState('');
  const [look, setLook] = useState(randomLook);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const { data, error } = await liveSend<{ token: string }>(`/${code}/join`, { ...Object.fromEntries(new FormData(event.currentTarget)), look });
    if (data) onJoin(data.token);
    else setError(error!);
  };

  if (over) return <p className="text-center text-muted">{t('live.errors.over')}</p>;
  return (
    <form onSubmit={submit} className="mx-auto max-w-sm space-y-3 card p-6 text-center">
      <p className="font-mono text-3xl tracking-[0.3em] text-neon">{code}</p>
      {!user && <p className="text-xs text-muted">{t('live.loginToSave')}</p>}
      <motion.div key={`${look.icon}-${look.color}`} initial={{ scale: 0.6 }} animate={{ scale: 1 }}>
        <PlayerLook look={look} size={88} />
      </motion.div>
      <fieldset>
        <legend className="mx-auto mb-2 text-sm text-muted">{t('live.character')}</legend>
        <div className="grid grid-cols-8 gap-1">
          {icons.map((icon, index) => (
            <button key={icon} type="button" onClick={() => setLook({ ...look, icon: index })} aria-pressed={look.icon === index} className="cursor-pointer rounded border border-transparent py-1 text-xl hover:bg-white/8 aria-pressed:border-neon aria-pressed:bg-neon/15">
              {icon}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mx-auto mb-2 text-sm text-muted">{t('live.color')}</legend>
        <div className="flex justify-center gap-2">
          {colors.map((color, index) => (
            <button key={color} type="button" onClick={() => setLook({ ...look, color: index })} aria-pressed={look.color === index} aria-label={`${t('live.color')} ${index + 1}`} className="size-7 cursor-pointer rounded-full border-2 border-transparent aria-pressed:scale-125 aria-pressed:border-white" style={{ background: color }} />
          ))}
        </div>
      </fieldset>
      <input name="name" required minLength={2} maxLength={20} defaultValue={user ? (user.firstName || user.username).slice(0, 20) : ''} placeholder={t('live.nickname')} aria-label={t('live.nickname')} autoComplete="off" className="w-full field px-3 py-2 text-center text-lg focus:border-neon focus:outline-none" />
      <button className={primary}>{t('group.join')}</button>
      {error && <p role="alert" className="text-sm text-red-400">{t(`live.errors.${error}`, { defaultValue: t('auth.errors.server') })}</p>}
    </form>
  );
}

function Header({ view }: { view: LiveView }) {
  const { t } = useTranslation();
  const seconds = Math.ceil(view.remaining / 1000);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 font-mono">
      <span className="text-muted">{t('live.question', { n: view.index + 1, total: view.total })}</span>
      <span className="text-cyan">✔ {view.solved}/{view.players.filter((p) => !p.away || p.solved).length}</span>
      {view.status === 'question' && <span role="timer" className={`text-3xl font-bold ${seconds <= 10 ? 'animate-pulse text-red-400' : 'text-neon'}`}>⏱ {seconds}</span>}
      {view.status === 'review' && <span role="status" className="text-lg font-bold text-violet">{t(view.index + 1 < view.total ? 'live.nextIn' : 'live.resultsIn', { n: seconds })}</span>}
    </div>
  );
}

function Question({ view, answer }: { view: LiveView; answer: boolean }) {
  const { i18n, t } = useTranslation();
  const lang = i18n.language as keyof Text;
  const entry = findEntry(view.os, view.task ?? '');
  if (!entry) return null;
  return (
    <div className="card p-5">
      {'story' in entry && <p className="mb-2 text-sm text-muted">{entry.story[lang]}</p>}
      <p className="text-lg"><strong>{t('task.task')}:</strong> {entry.task[lang]}</p>
      {/* Javob savol yopilgach ko'rsatiladi */}
      {answer && 'command' in entry && <code className="mt-2 block font-mono text-cyan">{entry.syntax}</code>}
    </div>
  );
}

function Podium({ view, onClose }: { view: LiveView; onClose?: () => void }) {
  const { t } = useTranslation();
  const [closing, setClosing] = useState(false);
  return (
    <div className="space-y-5 text-center">
      <motion.h1 initial={{ scale: 0.3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="font-mono text-3xl font-bold text-neon">
        🏆 {t('live.finished')}
      </motion.h1>
      {view.name && <p className="text-lg font-bold text-violet">{view.name}</p>}
      <Scoreboard players={view.players} total={view.total} />
      {!onClose ? (
        <Link to="/live" className="inline-block text-muted underline hover:text-neon">{t('live.again')}</Link>
      ) : closing ? (
        <p className="flex flex-wrap items-center justify-center gap-3 text-red-300">
          {t('live.confirmClose')}
          <button onClick={onClose} className="cursor-pointer underline">{t('admin.yes')}</button>
          <button onClick={() => setClosing(false)} className="cursor-pointer underline">{t('admin.no')}</button>
        </p>
      ) : (
        <>
          <p className="text-sm text-muted">{t('live.stays')}</p>
          <button onClick={() => setClosing(true)} className="cursor-pointer rounded border border-red-400/50 px-4 py-2 text-sm text-red-300 hover:border-red-400">{t('live.close')}</button>
        </>
      )}
    </div>
  );
}

function Host({ code, view, refresh }: { code: string; view: LiveView; refresh: () => void }) {
  const { t } = useTranslation();
  const [qr, setQr] = useState('');
  const navigate = useNavigate();
  const link = `${window.location.origin}/live/${code}`;

  useEffect(() => {
    void QRCode.toDataURL(link, { width: 260, margin: 2 }).then(setQr);
  }, [link]);

  const post = async (path: string, body: unknown) => {
    await liveSend(`/${code}${path}`, body);
    refresh();
  };
  // Holat va raqam yuboriladi: ikki marta bosish savolni sakratib yubormaydi
  const next = () => void post('/next', { status: view.status, index: view.index });

  const close = async () => {
    await liveSend(`/${code}/close`, {});
    navigate('/live');
  };

  if (view.status === 'finished') return <Podium view={view} onClose={() => void close()} />;
  const present = view.players.filter((p) => !p.away);

  if (view.status === 'lobby')
    return (
      <div className="mx-auto max-w-4xl space-y-5">
        <h1 className="border-b border-line pb-4 text-2xl font-bold">{view.name || t('live.title')}</h1>
        <section className="card flex flex-col-reverse items-center gap-6 p-6 text-center sm:flex-row sm:justify-between sm:text-left">
          <div className="min-w-0">
            <p className="text-sm text-muted">{t('live.scan')}</p>
            <p className="mt-2 font-mono text-5xl font-bold tracking-widest sm:text-6xl">
              {code.slice(0, 3)} {code.slice(3)}
            </p>
            <p className="mt-3 font-mono text-sm break-all text-cyan">{link}</p>
            {['localhost', '127.0.0.1'].includes(window.location.hostname) && <p className="mt-2 text-sm text-yellow-300">{t('profile.localWarning')}</p>}
          </div>
          {qr && <img src={qr} alt={t('live.qrAlt')} width={180} height={180} className="shrink-0 rounded-lg" />}
        </section>
        <p className="font-semibold">{t('live.players', { n: present.length })}</p>
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {present.map((player) => (
            <motion.li key={player.name} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
              <button onClick={() => void post('/kick', { id: player.id })} title={t('group.remove')} className="card flex w-full cursor-pointer items-center gap-3 p-3 text-left font-semibold hover:!border-red-400 hover:line-through">
                <PlayerLook look={player.look} size={36} />
                <span className="truncate">{player.name}</span>
              </button>
            </motion.li>
          ))}
        </ul>
        <button onClick={next} disabled={!present.length} className={`${primary} w-full !py-3 sm:w-auto sm:!px-10`}>▶ {t('live.start')}</button>
      </div>
    );

  return (
    <div className="space-y-5">
      <Header view={view} />
      {view.status === 'question' && <Question view={view} answer={false} />}
      <Scoreboard players={view.players} gains={view.status === 'review'} />
      {view.status === 'review' && <Question view={view} answer />}
      {/* Keyingi savol o'zi boshlanadi; bu faqat savolni muddatidan oldin yopish uchun */}
      {view.status === 'question' && (
        <div className="text-center">
          <button onClick={next} className="cursor-pointer text-sm text-muted underline hover:text-neon">{t('live.skip')}</button>
        </div>
      )}
    </div>
  );
}

function Player({ code, token, view }: { code: string; token: string; view: LiveView }) {
  const { t } = useTranslation();
  const me = view.players.find((p) => p.me);

  if (!me) return null;
  if (view.status === 'finished') return <Podium view={view} />;
  if (view.status === 'lobby')
    return (
      <div className="space-y-3 text-center">
        <motion.div animate={{ y: [0, -10, 0] }} transition={{ duration: 1.6, repeat: Infinity }}>
          <PlayerLook look={me.look} size={110} />
        </motion.div>
        <p className="text-2xl font-bold text-neon">{me.name}</p>
        <p className="animate-pulse text-muted">{t('live.waiting')}</p>
        <p className="text-sm text-muted">{t('live.players', { n: view.players.filter((p) => !p.away).length })}</p>
      </div>
    );

  return (
    <div className="space-y-4">
      <Header view={view} />
      <p className="flex items-center gap-2 text-sm text-muted"><PlayerLook look={me.look} /> {me.name} · <span className="font-mono text-cyan">{me.score}</span></p>
      {view.status === 'review' ? (
        <>
          <p role="status" className={`text-center text-xl font-bold ${me.solved ? 'text-neon' : 'text-red-400'}`}>
            {me.solved ? `✔ +${me.gained}` : t('live.missed')} · {t('live.place', { n: me.place })}
          </p>
          <Scoreboard players={view.players} gains />
          <Question view={view} answer />
        </>
      ) : (
        <>
          <Standings players={view.players} />
          <Question view={view} answer={false} />
          {me.solved && <motion.p role="status" initial={{ scale: 0.5 }} animate={{ scale: 1 }} className="rounded-lg border border-neon bg-neon/10 p-3 text-center font-bold text-neon">✔ +{me.gained} · {t('live.waitOthers')}</motion.p>}
          {view.task && <Arena key={view.index} code={code} token={token} os={view.os} task={view.task} index={view.index} />}
        </>
      )}
    </div>
  );
}

/** Bitta savolning terminali: har savol toza fayl tizimidan boshlanadi */
function Arena({ code, token, os, task, index }: { code: string; token: string; os: OS; task: string; index: number }) {
  const { t } = useTranslation();
  const entry = findEntry(os, task)!;
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState('');
  const shell = useMemo(() => createShell(entry.setup, os, entry.hidden), [entry, os, attempt]);
  const sent = useMemo(() => ({ done: false }), [shell]);

  return (
    <div className="space-y-2">
      <Terminal
        key={attempt}
        shell={shell}
        welcome={t('task.welcome')}
        onEmptyEnter={() => false}
        onCommand={(line, result) => {
          if (sent.done || !entry.check(shell, line, result)) return;
          sent.done = true;
          void liveSend(`/${code}/answer`, { index, commands: [...shell.input] }, token).then(({ error }) => {
            setError(error ?? '');
          });
          return `✔ ${t('task.done')}`;
        }}
      />
      {error && <p role="alert" className="text-sm text-red-400">{t(`live.errors.${error}`, { defaultValue: t('auth.errors.server') })}</p>}
      <button onClick={() => setAttempt(attempt + 1)} className="cursor-pointer text-sm text-muted hover:text-neon">↺ {t('task.reset')}</button>
    </div>
  );
}
