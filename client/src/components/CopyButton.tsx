import { useState } from 'react';
import { useTranslation } from 'react-i18next';

export default function CopyButton({ text, className = '' }: { text: string; className?: string }) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const copy = () => navigator.clipboard.writeText(text).then(() => {
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }).catch(() => {});
  return (
    <button type="button" onClick={copy} className={`absolute top-2 right-2 rounded border border-line px-2 py-1 font-sans text-xs text-muted hover:text-neon ${className}`}>
      <span aria-live="polite">{t(copied ? 'doc.copied' : 'doc.copy')}</span>
    </button>
  );
}
