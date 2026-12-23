import { copyable, parse, tokens, type Token } from '../code';
import { systems } from '../systems';
import CopyButton from './CopyButton';

const color: Record<Token['type'], string> = {
  comment: 'text-muted italic', string: 'text-[#ffd479]', flag: 'text-cyan', var: 'text-[#5ee6d0]',
  number: 'text-[#ff9f7a]', keyword: 'text-violet', op: 'text-coral', plain: '',
};
const prompts: Partial<Record<string, string>> = { windows: 'C:\\>', powershell: 'PS>', macos: '%' };

/** Misol haqiqiy terminal oynasidek: sarlavha paneli, taklif belgisi, rangli kod */
export default function CodeBlock({ code, os }: { code: string; os: string }) {
  const lines = parse(code);
  const terminal = lines.some((l) => l.kind === 'cmd');
  const prompt = prompts[os] ?? '$';
  return (
    <figure className="overflow-hidden rounded-lg border border-line bg-sunken">
      <figcaption className="flex items-center gap-1.5 border-b border-line bg-raised/60 px-3 py-1.5">
        {['bg-[#ff5f57]', 'bg-[#febc2e]', 'bg-[#28c840]'].map((dot) => <span key={dot} aria-hidden className={`size-2.5 rounded-full ${dot}`} />)}
        <span className="ml-2 min-w-0 flex-1 truncate font-mono text-xs text-muted">{terminal ? `agent@cyber: ~ (${os})` : systems.find((s) => s.id === os)?.name}</span>
        <CopyButton text={copyable(lines)} className="!static" />
      </figcaption>
      <pre className="p-4 font-mono text-[13px] leading-6 break-words whitespace-pre-wrap">
        {lines.map((line, i) => (
          <span key={i} className={`block min-h-6 ${line.kind === 'out' ? 'text-muted' : line.kind === 'note' ? 'font-sans text-muted' : ''}`}>
            {line.kind === 'cmd' && !/^(then|else|fi|done)\b/.test(line.text) && <span aria-hidden className="mr-2 font-bold text-neon select-none">{prompt}</span>}
            {line.kind === 'out' || line.kind === 'note'
              ? line.text
              : tokens(line.text).map((token, j) => (
                  <span key={j} className={line.kind === 'cmd' && j === 0 && token.type === 'plain' ? '' : color[token.type]}>
                    {line.kind === 'cmd' && j === 0 && token.type === 'plain' ? <><b className="text-neon">{token.text.split(' ')[0]}</b>{token.text.slice(token.text.split(' ')[0].length)}</> : token.text}
                  </span>
                ))}
          </span>
        ))}
      </pre>
    </figure>
  );
}
