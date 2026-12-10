import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

export default function BootScreen({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation();
  const lines = t('boot.lines', { returnObjects: true }) as string[];
  const [count, setCount] = useState(0);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = setTimeout(
      () => (count < lines.length ? setCount(count + 1) : onDone()),
      reduced ? 0 : 450,
    );
    return () => clearTimeout(timer);
  }, [count, lines.length, onDone]);

  return (
    <div className="dark-scope relative isolate min-h-screen bg-bg p-6 font-mono text-sm text-neon">
      {lines.slice(0, count).map((line) => (
        <p key={line}>[ OK ] {line}</p>
      ))}
      <span className="animate-pulse">█</span>
      <button onClick={onDone} className="fixed right-6 bottom-6 cursor-pointer text-muted hover:text-neon">
        {t('boot.skip')} →
      </button>
    </div>
  );
}
