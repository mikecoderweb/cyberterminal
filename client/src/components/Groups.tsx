import QRCode from 'qrcode';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type { Text } from '../content/recruit';
import { countOf, keyOf, sectionsOf } from '../game';
import { systems } from '../systems';

export type GroupMember = { id: string; username: string; firstName: string; lastName: string; role?: string; groupId?: string; done: string[]; xp: number; lastSeen?: string | null };
type Group = { id: string; name: string; code: string; members?: GroupMember[] };

const button = 'cursor-pointer rounded border border-white/20 px-3 py-1.5 text-xs hover:border-neon';

/**
 * Guruh egasining ko'rinishi: har guruhda kim qayerda turgani.
 * users berilsa — admin (hamma guruhlar), berilmasa — foydalanuvchining o'z guruhlari.
 */
export default function Groups({ users, reload }: { users?: GroupMember[]; reload?: () => Promise<void> }) {
  const admin = !!users;
  const [qr, setQr] = useState<{ id: string; src: string } | null>(null);
  const { t, i18n } = useTranslation();
  const [groups, setGroups] = useState<Group[] | null>(null);
  const [pending, setPending] = useState('');
  const [copied, setCopied] = useState('');
  const [failed, setFailed] = useState('');

  const load = useCallback(async () => {
    const response = await fetch(admin ? '/api/admin/groups' : '/api/group/mine').catch(() => null);
    if (response?.ok) setGroups(((await response.json()) as { groups: Group[] }).groups);
    else setFailed('server');
  }, [admin]);

  useEffect(() => {
    void load();
  }, [load]);

  const send = async (path: string, method: 'POST' | 'DELETE', body?: unknown) => {
    const response = await fetch(`/api${path}`, { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body ?? {}) }).catch(() => null);
    setFailed(response?.ok ? '' : (((await response?.json().catch(() => null)) as { error?: string } | null)?.error ?? 'server'));
    setPending('');
    await Promise.all([load(), reload?.()]);
    return !!response?.ok;
  };
  const removeGroup = (id: string) => (admin ? send(`/admin/groups/${id}`, 'DELETE') : send(`/group/${id}/delete`, 'POST'));
  const kick = (group: string, userId: string) => (admin ? send(`/admin/users/${userId}/group`, 'DELETE') : send(`/group/${group}/remove`, 'POST', { userId }));
  const invite = (code: string) => `${window.location.origin}/account?join=${code}`;
  // QR brauzerning o'zida chiziladi
  const showQr = async (group: Group) => setQr(qr?.id === group.id ? null : { id: group.id, src: await QRCode.toDataURL(invite(group.code), { width: 280, margin: 2 }) });

  const create = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (await send(admin ? '/admin/groups' : '/group/create', 'POST', Object.fromEntries(new FormData(form)))) form.reset();
  };

  const copy = async (code: string) => {
    // http orqali clipboard ishlamasa, kod ekranda ko'rinib turibdi
    await navigator.clipboard?.writeText(invite(code)).then(() => setCopied(code), () => undefined);
  };

  /** Eng ko'p ishlayotgan tizimidagi birinchi bajarilmagan vazifa: "qayerda to'xtab qoldi" */
  const current = (user: GroupMember) => {
    const best = systems.map((os) => ({ os, ...countOf({ done: user.done, hints: {} }, os.id) })).sort((a, b) => b.done - a.done)[0];
    const next = sectionsOf(best.os.id).flatMap((s) => s.entries).find((e) => !user.done.includes(keyOf(best.os.id, e.id)));
    const name = next ? ('command' in next ? next.command : next.title[i18n.language as keyof Text]) : '✔';
    return `${best.os.name} ${best.done}/${best.total} → ${name}`;
  };

  return (
    <div className="mt-6 space-y-5">
      <form onSubmit={create} className="flex flex-wrap gap-2">
        <input name="name" required maxLength={40} placeholder={t('group.name')} aria-label={t('group.name')} autoComplete="off" className="min-w-0 flex-1 rounded border border-white/15 bg-bg px-3 py-2 font-mono text-sm focus:border-neon focus:outline-none" />
        <button className="cursor-pointer rounded bg-neon px-4 py-2 text-sm font-bold text-bg">+ {t('group.create')}</button>
      </form>
      {failed && <p role="alert" className="text-sm text-red-400">{t(`auth.errors.${failed}`, { defaultValue: t('auth.errors.server') })}</p>}
      {groups?.length === 0 && <p className="text-muted">{t('group.none')}</p>}

      {groups?.map((group) => {
        const members = users ? users.filter((u) => u.groupId === group.id && u.role !== 'admin').sort((a, b) => b.xp - a.xp) : (group.members ?? []);
        return (
          <section key={group.id} className="rounded-xl border border-white/10 bg-panel p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold">{group.name} <span className="text-sm font-normal text-muted">{t('group.count', { n: members.length })}</span></h2>
              <div className="flex flex-wrap items-center gap-2">
                <code className="rounded bg-bg px-3 py-1 font-mono text-lg tracking-widest text-neon">{group.code}</code>
                <button onClick={() => void copy(group.code)} className={button}>{copied === group.code ? `✔ ${t('profile.copied')}` : t('group.copyLink')}</button>
                <button onClick={() => void showQr(group)} aria-expanded={qr?.id === group.id} className={button}>QR</button>
                {pending === group.id ? (
                  <>
                    <span className="text-xs text-red-300">{t('admin.confirm.delete')}</span>
                    <button onClick={() => void removeGroup(group.id)} className={button}>{t('admin.yes')}</button>
                    <button onClick={() => setPending('')} className={button}>{t('admin.no')}</button>
                  </>
                ) : (
                  <button onClick={() => setPending(group.id)} className={`${button} text-red-300`}>{t('admin.delete')}</button>
                )}
              </div>
            </div>
            {qr?.id === group.id && (
              // Doskaga chiqarish uchun: katta kod va QR
              <div className="mt-4 flex flex-col items-center gap-3 rounded-lg border border-neon/40 p-5">
                <img src={qr.src} alt={t('group.qrAlt')} width={280} height={280} className="rounded-lg" />
                <p className="font-mono text-5xl font-bold tracking-[0.3em] text-neon">{group.code}</p>
                {['localhost', '127.0.0.1'].includes(window.location.hostname) && <p className="text-xs text-yellow-300">{t('profile.localWarning')}</p>}
              </div>
            )}
            {members.length === 0 ? (
              <p className="mt-3 text-sm text-muted">{t('group.empty')}</p>
            ) : (
              <ul className="mt-3 divide-y divide-white/10">
                {members.map((user) => (
                  <li key={user.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2 text-sm">
                    <span className="w-40 truncate font-bold">{[user.firstName, user.lastName].filter(Boolean).join(' ') || user.username}</span>
                    <span className="min-w-0 flex-1 truncate font-mono text-muted">{current(user)}</span>
                    {admin && <span className="text-muted">{user.lastSeen ? new Date(user.lastSeen).toLocaleDateString(i18n.language) : '—'}</span>}
                    <span className="w-20 text-right font-mono text-cyan">{user.xp} XP</span>
                    <button onClick={() => void kick(group.id, user.id)} className={button}>{t('group.remove')}</button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
