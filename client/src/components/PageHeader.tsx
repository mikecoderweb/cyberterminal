import type { ReactNode } from 'react';
import Icon, { type IconName } from './Icon';

/** Hamma bo'limlar uchun bir xil sarlavha: yo'l, nom, qisqa izoh va o'ngda amallar */
export default function PageHeader({ icon, title, children, actions }: { icon: IconName; title: ReactNode; children?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
      <div className="flex min-w-0 items-start gap-4">
        <Icon name={icon} className="mt-1.5 hidden size-6 shrink-0 text-neon sm:block" />
        <div className="min-w-0">
          <h1 className="text-2xl font-bold break-words sm:text-3xl">{title}</h1>
          {children && <p className="mt-2 max-w-2xl text-muted">{children}</p>}
        </div>
      </div>
      {actions}
    </header>
  );
}
