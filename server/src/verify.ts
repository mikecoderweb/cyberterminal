// Klientdagi simulyator serverda ham ishlaydi: natija faqat qayta bajarib tekshiriladi
import { levels } from '../../client/src/content/recruit';
import { keyOf, sectionsOf } from '../../client/src/game';
import { countNodes } from '../../client/src/terminal/core';
import { createShell, execute, type OS } from '../../client/src/terminal/shell';

export const MAX_COMMANDS = 150;
export const MAX_LINE = 200;

export const isOS = (value: unknown): value is OS => value === 'linux' || value === 'macos' || value === 'windows' || value === 'powershell' || value === 'git' || value === 'bash';

export function findTask(os: OS, id: string) {
  const entries = sectionsOf(os).flatMap((s) => s.entries);
  const index = entries.findIndex((e) => e.id === id);
  if (index < 0) return undefined;
  return {
    item: entries[index],
    key: keyOf(os, id),
    maxHints: levels[os].challenges.find((c) => c.id === id)?.hints.length ?? 0,
  };
}

export const validCommands = (value: unknown): value is string[] =>
  Array.isArray(value) && value.length > 0 && value.length <= MAX_COMMANDS && value.every((v) => typeof v === 'string' && v.length <= MAX_LINE);

export function solves(os: OS, id: string, commands: string[]): boolean {
  const task = findTask(os, id);
  if (!task) return false;
  const shell = createShell(task.item.setup, os, task.item.hidden);
  for (const line of commands) {
    const result = execute(shell, line);
    if (!result.more && task.item.check(shell, result.command ?? line.trim(), result)) return true;
    if (countNodes(shell.root) + (shell.remote ? countNodes(shell.remote.root) : 0) > 1000) return false;
  }
  return false;
}
