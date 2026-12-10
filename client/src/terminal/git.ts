import { MAX_TEXT, done, fail, type Command, type Reply, type Shell } from './core';
import { dir, file, getNode, resolvePath, type DirNode, type FsNode, type Tree } from './fs';

/**
 * Git simulyatori. Omborning holati fayl tizimidagi `.git/state` faylida (JSON) saqlanadi:
 * shuning uchun "Qaytadan" tugmasi, server tekshiruvi va mashqning boshlang'ich holati
 * oddiy fayllar bilan ishlaydi. Ishchi papka — oddiy fayllarning o'zi.
 */
export type Commit = { id: string; seq: number; message: string; parents: string[]; files: Record<string, string> };
export type Repo = {
  head: string;
  refs: Record<string, string>;
  commits: Record<string, Commit>;
  index: Record<string, string>;
  seq: number;
  merging?: string;
  tags?: Record<string, string>;
  stash?: { index: Files; work: Files; message: string }[];
  /** Masofaviy ombor (server tomoni): o'zining commit'lari va shoxlari bor */
  remote?: Remote;
  /** Oxirgi fetch'dagi holat: `origin/main` -> commit */
  remoteRefs?: Record<string, string>;
  mergeName?: string;
  conflicts?: string[];
};
type Files = Record<string, string>;
export type Remote = { name: string; url: string; refs: Record<string, string>; commits: Record<string, Commit>; tags?: Record<string, string> };

const STATE = '.git/state';
const AUTHOR = 'Agent <agent@cyberterminal>';

const hash = (text: string) => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return (h >>> 0).toString(16).padStart(8, '0').slice(0, 7);
};

const freshRepo = (): Repo => ({ head: 'main', refs: {}, commits: {}, index: {}, seq: 0 });

const addCommit = (repo: Repo, message: string, parents: string[], files: Files): Commit => {
  const seq = ++repo.seq;
  const commit: Commit = { id: hash(`${seq}|${message}|${parents.join()}|${JSON.stringify(files)}`), seq, message, parents, files: { ...files } };
  repo.commits[commit.id] = commit;
  return commit;
};

export type Spec = {
  /** `from` — ota commit tartib raqami (bo'lmasa oldingisi) */
  history: { message: string; files: Files; from?: number }[];
  /** Shox nomi -> commit tartib raqami. Ko'rsatilmasa main oxirgi commitda turadi */
  refs?: Record<string, number>;
  head?: string;
  /** Ombor ishga tayyor holda: staged (index) va ishchi papkaga qo'shimcha o'zgarishlar */
  stage?: Files;
  work?: Files;
  /** Ishchi papkadan olib tashlanadigan fayllar */
  remove?: string[];
  /** Masofaviy ombor: `pushed` — unda bor oxirgi commit raqami, `ahead` — undagi, lekin sizda hali yo'q commit'lar */
  remote?: { url?: string; pushed?: number; ahead?: { message: string; files: Files }[] };
};

const nest = (files: Files): Tree => {
  const root: Tree = {};
  for (const [path, content] of Object.entries(files)) {
    const parts = path.split('/');
    let node = root;
    for (const part of parts.slice(0, -1)) node = (node[part] ??= {}) as Tree;
    node[parts[parts.length - 1]] = content;
  }
  return root;
};

/** Mashq boshlang'ich holati uchun tayyor ombor: papka tarkibi (ishchi fayllar + `.git`) */
export function gitFolder(spec: Spec): Tree {
  const { repo, work } = buildRepo(spec);
  return { ...nest(work), '.git': { state: JSON.stringify(repo) } };
}

function buildRepo(spec: Spec): { repo: Repo; work: Files } {
  const repo = freshRepo();
  repo.head = spec.head ?? 'main';
  const ids: string[] = [];
  for (const [i, entry] of spec.history.entries()) {
    const parent = entry.from ?? i - 1;
    ids.push(addCommit(repo, entry.message, parent >= 0 ? [ids[parent]] : [], entry.files).id);
  }
  repo.refs = Object.fromEntries(Object.entries({ main: ids.length - 1, ...spec.refs }).map(([name, i]) => [name, ids[i]]).filter(([, id]) => id));
  const base = repo.commits[repo.refs[repo.head]]?.files ?? {};
  repo.index = { ...base, ...spec.stage };
  const work = { ...base, ...spec.stage, ...spec.work };
  for (const path of spec.remove ?? []) delete work[path];
  if (spec.remote) {
    const tip = ids[spec.remote.pushed ?? ids.length - 1];
    const remote: Remote = { name: 'origin', url: spec.remote.url ?? DEFAULT_URL, refs: tip ? { main: tip } : {}, commits: {} };
    for (const id of ancestors(repo, tip)) remote.commits[id] = repo.commits[id];
    repo.remoteRefs = tip ? { 'origin/main': tip } : {};
    let last = tip;
    for (const extra of spec.remote.ahead ?? []) {
      const commit = addCommit(repo, extra.message, last ? [last] : [], extra.files);
      delete repo.commits[commit.id];
      remote.commits[commit.id] = commit;
      last = commit.id;
    }
    if (last) remote.refs.main = last;
    repo.remote = remote;
  }
  return { repo, work };
}

const DEFAULT_URL = 'https://github.com/cyberterminal/project.git';

/** Ma'lum serverlar: `git clone` shu manzillardan ishlaydi */
const SERVERS: Record<string, Spec> = {
  'https://github.com/cyberterminal/demo.git': {
    history: [
      { message: 'Initial commit', files: { 'README.md': '# Demo project\n' } },
      { message: 'Add login page', files: { 'README.md': '# Demo project\n', 'login.txt': 'login form\n' } },
      { message: 'Add config', files: { 'README.md': '# Demo project\n', 'login.txt': 'login form\n', 'config.txt': 'mode=basic\n' } },
    ],
  },
};

// ---------- fayl tizimi bilan ishlash ----------

const rootOf = (shell: Shell): string | undefined => {
  let path = shell.cwd;
  for (;;) {
    if (getNode(shell.root, `${path}/.git`)?.type === 'dir') return path;
    if (path === '/') return undefined;
    path = path.slice(0, path.lastIndexOf('/')) || '/';
  }
};

const load = (shell: Shell, root: string): Repo => {
  const node = getNode(shell.root, `${root}/${STATE}`);
  if (node?.type === 'file') {
    try {
      return JSON.parse(node.content) as Repo;
    } catch {
      /* buzilgan holat: yangi ombor */
    }
  }
  return freshRepo();
};

const save = (shell: Shell, root: string, repo: Repo) => {
  const folder = getNode(shell.root, `${root}/.git`) as DirNode;
  folder.children.set('state', file(JSON.stringify(repo)));
};

/** Ishchi papkadagi (`.git`siz) hamma fayllar */
const workFiles = (shell: Shell, root: string): Files => {
  const out: Files = {};
  const walk = (node: FsNode, prefix: string) => {
    if (node.type !== 'dir') return;
    for (const [name, child] of node.children) {
      if (name === '.git') continue;
      if (child.type === 'file') {
        if (!child.link) out[prefix + name] = child.content;
      } else walk(child, `${prefix}${name}/`);
    }
  };
  const top = getNode(shell.root, root);
  if (top) walk(top, '');
  return out;
};

const writeWork = (shell: Shell, root: string, path: string, content: string) => {
  let node = getNode(shell.root, root) as DirNode;
  const parts = path.split('/');
  for (const part of parts.slice(0, -1)) {
    let next = node.children.get(part);
    if (next?.type !== 'dir') node.children.set(part, (next = dir()));
    node = next;
  }
  node.children.set(parts[parts.length - 1], file(content));
};

const removeWork = (shell: Shell, root: string, path: string) => {
  const parts = path.split('/');
  const parent = getNode(shell.root, `${root}/${parts.slice(0, -1).join('/')}`);
  if (parent?.type === 'dir') parent.children.delete(parts[parts.length - 1]);
};

/** Ishchi papkani berilgan holatga keltiradi: `from` da bo'lib, `to` da yo'q fayllar o'chadi */
const checkoutFiles = (shell: Shell, root: string, from: Files, to: Files) => {
  for (const path of Object.keys(from)) if (!(path in to)) removeWork(shell, root, path);
  for (const [path, content] of Object.entries(to)) writeWork(shell, root, path, content);
};

// ---------- hisob-kitob ----------

const headId = (repo: Repo) => repo.refs[repo.head];
const headFiles = (repo: Repo): Files => repo.commits[headId(repo)]?.files ?? {};
const ancestors = (repo: Repo, id: string | undefined) => {
  const seen = new Set<string>();
  const stack = id ? [id] : [];
  while (stack.length) {
    const next = stack.pop()!;
    if (seen.has(next)) continue;
    seen.add(next);
    stack.push(...repo.commits[next].parents);
  }
  return seen;
};
const sameFiles = (a: Files, b: Files) => {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  return [...keys].every((k) => a[k] === b[k]);
};
const sorted = (paths: Iterable<string>) => [...paths].sort();

/** .gitignore: *.log, build/, /secret.txt, name kabi qoidalar */
const ignoreRules = (work: Files) =>
  (work['.gitignore'] ?? '').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#') && !l.startsWith('!'));
const isIgnored = (work: Files, path: string) => {
  const parts = path.split('/');
  return ignoreRules(work).some((rule) => {
    const anchored = rule.startsWith('/') || rule.slice(0, -1).includes('/');
    const pattern = rule.replace(/^\//, '').replace(/\/$/, '');
    const re = new RegExp('^' + pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*').replace(/\?/g, '[^/]') + '$');
    if (anchored) return parts.some((_, i) => re.test(parts.slice(0, i + 1).join('/')));
    return parts.some((part, i) => re.test(part) && (!rule.endsWith('/') || i < parts.length - 1));
  });
};

/** Ishchi papka yo'li (cwd ga nisbatan) -> ombor ildiziga nisbatan yo'l */
const relative = (shell: Shell, root: string, path: string) => {
  const full = resolvePath(shell.cwd, path, shell.home);
  if (full === root) return '';
  return full.startsWith(`${root}/`) ? full.slice(root.length + 1) : undefined;
};

type Change = [kind: 'new file' | 'modified' | 'deleted', path: string];
const changes = (from: Files, to: Files): Change[] => {
  const out: Change[] = [];
  for (const path of sorted(new Set([...Object.keys(from), ...Object.keys(to)]))) {
    if (!(path in from)) out.push(['new file', path]);
    else if (!(path in to)) out.push(['deleted', path]);
    else if (from[path] !== to[path]) out.push(['modified', path]);
  }
  return out;
};

const label = (change: Change) => `\t${(change[0] + ':').padEnd(12)}${change[1]}`;

function statusText(repo: Repo, work: Files) {
  const staged = changes(headFiles(repo), repo.index);
  const unstaged = changes(
    repo.index,
    Object.fromEntries(Object.keys(repo.index).filter((p) => p in work).map((p) => [p, work[p]])),
  ).filter(([, path]) => !repo.conflicts?.includes(path));
  const untracked = sorted(Object.keys(work).filter((p) => !(p in repo.index) && !isIgnored(work, p)));
  const conflicts = repo.conflicts ?? [];
  const out = [`On branch ${repo.head}`];
  const tracking = trackingLine(repo);
  if (tracking) out.push(tracking);
  if (!headId(repo)) out.push('', 'No commits yet');
  if (repo.merging) out.push(conflicts.length ? 'You have unmerged paths.\n  (fix conflicts and run "git commit")' : 'All conflicts fixed but you are still merging.\n  (use "git commit" to conclude merge)');
  if (conflicts.length) out.push('', 'Unmerged paths:', '  (use "git add <file>..." to mark resolution)', ...conflicts.map((p) => `\tboth modified:   ${p}`));
  const stagedShown = staged.filter(([, path]) => !conflicts.includes(path));
  if (stagedShown.length) out.push('', 'Changes to be committed:', '  (use "git restore --staged <file>..." to unstage)', ...stagedShown.map(label));
  if (unstaged.length) out.push('', 'Changes not staged for commit:', '  (use "git add <file>..." to update what will be committed)', ...unstaged.map(label));
  if (untracked.length) out.push('', 'Untracked files:', '  (use "git add <file>..." to include in what will be committed)', ...untracked.map((p) => `\t${p}`));
  if (!stagedShown.length && !unstaged.length && !untracked.length && !conflicts.length)
    out.push(headId(repo) ? 'nothing to commit, working tree clean' : 'nothing to commit (create/copy files and use "git add" to track)');
  else if (!stagedShown.length && !conflicts.length)
    out.push('', unstaged.length ? 'no changes added to commit (use "git add" and/or "git commit -a")' : 'nothing added to commit but untracked files present (use "git add" to track)');
  return out.join('\n');
}

/** "Your branch is ahead of 'origin/main' by 1 commit" qatori */
function trackingLine(repo: Repo): string | undefined {
  const upstream = repo.remote && `${repo.remote.name}/${repo.head}`;
  const tip = upstream ? repo.remoteRefs?.[upstream] : undefined;
  if (!upstream || !tip) return undefined;
  const mine = ancestors(repo, headId(repo));
  const theirs = ancestors(repo, tip);
  const ahead = [...mine].filter((id) => !theirs.has(id)).length;
  const behind = [...theirs].filter((id) => !mine.has(id)).length;
  const plural = (n: number) => `${n} commit${n === 1 ? '' : 's'}`;
  if (!ahead && !behind) return `Your branch is up to date with '${upstream}'.`;
  if (!behind) return `Your branch is ahead of '${upstream}' by ${plural(ahead)}.\n  (use "git push" to publish your local commits)`;
  if (!ahead) return `Your branch is behind '${upstream}' by ${plural(behind)}, and can be fast-forwarded.\n  (use "git pull" to update your local branch)`;
  return `Your branch and '${upstream}' have diverged,\nand have ${ahead} and ${behind} different commits each, respectively.\n  (use "git pull" if you want to integrate the remote branch with yours)`;
}

const diffText = (from: Files, to: Files, only?: string[]) => {
  const out: string[] = [];
  for (const [, path] of changes(from, to)) {
    if (only && !only.includes(path)) continue;
    const a = from[path]?.replace(/\n$/, '').split('\n') ?? [];
    const b = to[path]?.replace(/\n$/, '').split('\n') ?? [];
    let start = 0;
    while (start < a.length && start < b.length && a[start] === b[start]) start++;
    let end = 0;
    while (end < a.length - start && end < b.length - start && a[a.length - 1 - end] === b[b.length - 1 - end]) end++;
    const removed = a.slice(start, a.length - end);
    const added = b.slice(start, b.length - end);
    out.push(
      `diff --git a/${path} b/${path}`,
      ...(path in from ? [] : ['new file mode 100644']),
      ...(path in to ? [] : ['deleted file mode 100644']),
      `--- ${path in from ? `a/${path}` : '/dev/null'}`,
      `+++ ${path in to ? `b/${path}` : '/dev/null'}`,
      `@@ -${start + 1},${removed.length} +${start + 1},${added.length} @@`,
      ...removed.map((l) => `-${l}`),
      ...added.map((l) => `+${l}`),
    );
  }
  return out.join('\n');
};

const resolveRev = (repo: Repo, rev: string): string | undefined => {
  const match = /^(.+?)(?:~(\d+))?$/.exec(rev);
  if (!match) return undefined;
  let id: string | undefined = match[1] === 'HEAD' ? headId(repo) : (repo.refs[match[1]] ?? repo.tags?.[match[1]] ?? repo.remoteRefs?.[match[1]] ?? Object.keys(repo.commits).find((c) => c.startsWith(match[1]) && match[1].length >= 4));
  for (let n = Number(match[2] ?? 0); n > 0 && id; n--) id = repo.commits[id].parents[0];
  return id;
};

const decorate = (repo: Repo, id: string) => {
  const names = Object.entries(repo.refs).filter(([, ref]) => ref === id).map(([name]) => name);
  const labels = [
    ...names.map((name) => (name === repo.head ? `HEAD -> ${name}` : name)),
    ...Object.entries(repo.remoteRefs ?? {}).filter(([, ref]) => ref === id).map(([name]) => name),
    ...Object.entries(repo.tags ?? {}).filter(([, ref]) => ref === id).map(([name]) => `tag: ${name}`),
  ];
  return labels.length ? ` (${labels.sort((a) => (a.startsWith('HEAD') ? -1 : 1)).join(', ')})` : '';
};

const logOrder = (repo: Repo) => [...ancestors(repo, headId(repo))].map((id) => repo.commits[id]).sort((a, b) => b.seq - a.seq);

// ---------- buyruqlar ----------

const NOT_REPO = 'fatal: not a git repository (or any of the parent directories): .git';

type Run = { shell: Shell; root: string; repo: Repo; args: string[] };

/** Faqat tracked fayllar o'zgargan bo'lsa true (checkout/merge ularni yozib yubormasligi uchun) */
const dirty = (repo: Repo, work: Files) =>
  !sameFiles(repo.index, headFiles(repo)) || Object.keys(repo.index).some((p) => work[p] !== repo.index[p]);

function switchTo(run: Run, name: string, create: boolean): Reply {
  const { shell, root, repo } = run;
  const exists = name in repo.refs;
  if (create && (exists || !headId(repo))) return fail(exists ? `fatal: a branch named '${name}' already exists` : `fatal: cannot create branch '${name}' without a commit`);
  if (!create && !exists) return fail(`error: pathspec '${name}' did not match any file(s) known to git`);
  if (name === repo.head && !create) return done(`Already on '${name}'`);
  const target = create ? headFiles(repo) : repo.commits[repo.refs[name]].files;
  const from = headFiles(repo);
  const work = workFiles(shell, root);
  const blocked = Object.keys({ ...from, ...target }).filter((p) => from[p] !== target[p] && (work[p] !== from[p] || repo.index[p] !== from[p]));
  if (blocked.length)
    return fail(`error: Your local changes to the following files would be overwritten by checkout:\n${blocked.sort().map((p) => `\t${p}`).join('\n')}\nPlease commit your changes or stash them before you switch branches.\nAborting`);
  if (create) repo.refs[name] = headId(repo);
  checkoutFiles(shell, root, from, target);
  for (const path of Object.keys(repo.index)) if (!(path in target)) delete repo.index[path];
  Object.assign(repo.index, Object.fromEntries(Object.entries(target).filter(([p]) => from[p] !== target[p] || !(p in repo.index))));
  repo.head = name;
  save(shell, root, repo);
  return done(create ? `Switched to a new branch '${name}'` : `Switched to branch '${name}'`);
}

function mergeBranch(run: Run, name: string): Reply {
  const { shell, root, repo } = run;
  if (name === '--abort') {
    if (!repo.merging) return fail('fatal: There is no merge to abort (MERGE_HEAD missing).');
    checkoutFiles(shell, root, workFiles(shell, root), headFiles(repo));
    repo.index = { ...headFiles(repo) };
    delete repo.merging, delete repo.mergeName, delete repo.conflicts;
    save(shell, root, repo);
    return done();
  }
  if (repo.merging) return fail('error: You have not concluded your merge (MERGE_HEAD exists).\nfatal: Exiting because of unfinished merge.');
  const other = repo.refs[name];
  if (!other) return fail(`merge: ${name} - not something we can merge`);
  const ours = headId(repo);
  if (!ours) return fail('fatal: You cannot merge into a branch without commits.');
  const mine = ancestors(repo, ours);
  if (mine.has(other)) return done('Already up to date.');
  const work = workFiles(shell, root);
  if (dirty(repo, work)) return fail('error: Your local changes would be overwritten by merge.\nPlease commit your changes before you merge.\nAborting');

  const theirs = repo.commits[other].files;
  const here = repo.commits[ours].files;
  // Fast-forward
  if (ancestors(repo, other).has(ours)) {
    checkoutFiles(shell, root, here, theirs);
    repo.refs[repo.head] = other;
    repo.index = { ...theirs };
    save(shell, root, repo);
    return done(`Updating ${ours}..${other}\nFast-forward\n${changes(here, theirs).map(([k, p]) => ` ${p} (${k})`).join('\n')}`);
  }
  const common = [...ancestors(repo, other)].filter((id) => mine.has(id)).sort((a, b) => repo.commits[b].seq - repo.commits[a].seq)[0];
  const base = common ? repo.commits[common].files : {};
  const merged: Files = {};
  const conflicts: string[] = [];
  const notes: string[] = [];
  for (const path of sorted(new Set([...Object.keys(base), ...Object.keys(here), ...Object.keys(theirs)]))) {
    const [b, o, t] = [base[path], here[path], theirs[path]];
    let value: string | undefined;
    if (o === t) value = o;
    else if (o === b) value = t;
    else if (t === b) value = o;
    else {
      conflicts.push(path);
      notes.push(`Auto-merging ${path}`, `CONFLICT (content): Merge conflict in ${path}`);
      value = `<<<<<<< HEAD\n${o ?? ''}${o?.endsWith('\n') || !o ? '' : '\n'}=======\n${t ?? ''}${t?.endsWith('\n') || !t ? '' : '\n'}>>>>>>> ${name}\n`;
    }
    if (value !== undefined) merged[path] = value;
  }
  checkoutFiles(shell, root, here, merged);
  if (conflicts.length) {
    repo.index = { ...here, ...Object.fromEntries(Object.entries(merged).filter(([p]) => !conflicts.includes(p))) };
    repo.merging = other;
    repo.mergeName = name;
    repo.conflicts = conflicts;
    save(shell, root, repo);
    return { out: `${notes.join('\n')}\nAutomatic merge failed; fix conflicts and then commit the result.`, ok: false };
  }
  const commit = addCommit(repo, `Merge branch '${name}'`, [ours, other], merged);
  repo.refs[repo.head] = commit.id;
  repo.index = { ...merged };
  save(shell, root, repo);
  return done(`Merge made by the 'ort' strategy.\n${changes(here, merged).map(([k, p]) => ` ${p} (${k})`).join('\n')}`);
}

function commitCmd(run: Run): Reply {
  const { shell, root, repo, args } = run;
  let message: string | undefined;
  let all = false;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '-m') message = args[++i];
    else if (/^-[a-z]*m$/.test(arg)) {
      all ||= arg.includes('a');
      message = args[++i];
    } else if (arg === '-a' || arg === '--all') all = true;
    else if (arg.startsWith('--message=')) message = arg.slice(10);
    else return fail(`error: unknown option '${arg}'`);
  }
  if (repo.conflicts?.length) return fail('error: Committing is not possible because you have unmerged files.\nhint: Fix them up in the work tree, and then use \'git add <file>\'\nfatal: Exiting because of an unresolved conflict.');
  if (all) {
    const work = workFiles(shell, root);
    for (const path of Object.keys(repo.index)) {
      if (path in work) repo.index[path] = work[path];
      else delete repo.index[path];
    }
  }
  const before = headFiles(repo);
  if (!repo.merging && sameFiles(before, repo.index)) {
    const status = statusText(repo, workFiles(shell, root));
    return fail(status.includes('Untracked') || status.includes('not staged') ? status : 'nothing to commit, working tree clean');
  }
  if (message === undefined && repo.merging) message = `Merge branch '${repo.mergeName}'`;
  if (!message?.trim()) return fail('Aborting commit due to empty commit message.');
  const first = !headId(repo);
  const parents = [headId(repo), repo.merging].filter((id): id is string => !!id);
  const commit = addCommit(repo, message, parents, repo.index);
  repo.refs[repo.head] = commit.id;
  delete repo.merging, delete repo.mergeName, delete repo.conflicts;
  save(shell, root, repo);
  const count = changes(before, commit.files).length;
  return done(`[${repo.head}${first ? ' (root-commit)' : ''} ${commit.id}] ${message}\n ${count} file${count === 1 ? '' : 's'} changed`);
}

function addCmd(run: Run): Reply {
  const { shell, root, repo, args } = run;
  const paths = args.filter((a) => !a.startsWith('-') || a === '-');
  const all = args.includes('-A') || args.includes('--all');
  if (!paths.length && !all) return fail('Nothing specified, nothing added.\nhint: Maybe you wanted to say \'git add .\'?');
  const work = workFiles(shell, root);
  const targets = all ? [''] : paths.map((p) => relative(shell, root, p));
  for (const [i, target] of targets.entries()) {
    if (target === undefined) return fail(`fatal: ${paths[i]}: '${paths[i]}' is outside repository at '${root}'`);
    const inside = (path: string) => target === '' || path === target || path.startsWith(`${target}/`);
    const explicit = !all && target !== '';
    const matched = [...Object.keys(work).filter((p) => p in repo.index || !isIgnored(work, p) || (explicit && p === target)), ...Object.keys(repo.index)].filter(inside);
    if (explicit && matched.length === 1 && !(target in repo.index) && isIgnored(work, target) && !args.includes('-f'))
      return fail(`The following paths are ignored by one of your .gitignore files:\n${paths[i]}\nhint: Use -f if you really want to add them.`);
    if (!matched.length) return fail(`fatal: pathspec '${paths[i]}' did not match any files`);
    for (const path of matched) {
      if (path in work) repo.index[path] = work[path];
      else delete repo.index[path];
      if (repo.conflicts) repo.conflicts = repo.conflicts.filter((c) => c !== path);
    }
  }
  save(shell, root, repo);
  return done();
}

function restoreCmd(run: Run, args: string[], staged: boolean): Reply {
  const { shell, root, repo } = run;
  const paths = args.filter((a) => !a.startsWith('-'));
  if (!paths.length) return fail('fatal: you must specify path(s) to restore');
  const work = workFiles(shell, root);
  const source = staged ? headFiles(repo) : repo.index;
  for (const path of paths) {
    const rel = relative(shell, root, path);
    const keys = rel === undefined ? [] : [...new Set([...Object.keys(source), ...Object.keys(work), ...Object.keys(repo.index)])].filter((p) => rel === '' || p === rel || p.startsWith(`${rel}/`));
    if (!keys.length || !keys.some((p) => p in source || (staged && p in repo.index))) return fail(`error: pathspec '${path}' did not match any file(s) known to git`);
    for (const key of keys) {
      if (staged) {
        if (key in source) repo.index[key] = source[key];
        else delete repo.index[key];
      } else if (key in source) writeWork(shell, root, key, source[key]);
      else if (key in work && key in repo.index) removeWork(shell, root, key);
    }
  }
  save(shell, root, repo);
  return done();
}

function resetCmd(run: Run): Reply {
  const { shell, root, repo, args } = run;
  const mode = args.find((a) => a === '--soft' || a === '--hard') ?? '--mixed';
  const rest = args.filter((a) => !a.startsWith('--'));
  const rev = rest.find((a) => resolveRev(repo, a));
  const paths = rest.filter((a) => a !== rev);
  if (paths.length) return restoreCmd(run, paths, true);
  const target = rev ? resolveRev(repo, rev) : headId(repo);
  if (!target) return fail(`fatal: ambiguous argument '${rest[0] ?? 'HEAD'}': unknown revision or path not in the working tree.`);
  const before = headFiles(repo);
  repo.refs[repo.head] = target;
  const files = repo.commits[target].files;
  if (mode !== '--soft') repo.index = { ...files };
  if (mode === '--hard') {
    checkoutFiles(shell, root, { ...workFiles(shell, root), ...before }, files);
    delete repo.merging, delete repo.mergeName, delete repo.conflicts;
  }
  save(shell, root, repo);
  return done(mode === '--hard' ? `HEAD is now at ${target} ${repo.commits[target].message}` : mode === '--mixed' ? 'Unstaged changes after reset:' : undefined);
}

function branchCmd(run: Run): Reply {
  const { shell, root, repo, args } = run;
  const del = args.find((a) => a === '-d' || a === '-D');
  const names = args.filter((a) => !a.startsWith('-'));
  if (del) {
    for (const name of names) {
      if (!(name in repo.refs)) return fail(`error: branch '${name}' not found.`);
      if (name === repo.head) return fail(`error: Cannot delete branch '${name}' checked out`);
      if (del === '-d' && !ancestors(repo, headId(repo)).has(repo.refs[name])) return fail(`error: the branch '${name}' is not fully merged.\nIf you are sure you want to delete it, run 'git branch -D ${name}'.`);
      const id = repo.refs[name];
      delete repo.refs[name];
      save(shell, root, repo);
      return done(`Deleted branch ${name} (was ${id}).`);
    }
    return fail('fatal: branch name required');
  }
  if (!names.length) {
    const all = sorted(new Set([...Object.keys(repo.refs), repo.head]));
    return done(all.map((n) => `${n === repo.head ? '*' : ' '} ${n}`).join('\n'));
  }
  const [name] = names;
  if (!headId(repo)) return fail(`fatal: not a valid object name: '${repo.head}'`);
  if (name in repo.refs) return fail(`fatal: a branch named '${name}' already exists`);
  if (!/^[\w][\w./-]*$/.test(name)) return fail(`fatal: '${name}' is not a valid branch name`);
  repo.refs[name] = headId(repo);
  save(shell, root, repo);
  return done();
}

function logCmd(run: Run): Reply {
  const { repo, args } = run;
  if (!headId(repo)) return fail(`fatal: your current branch '${repo.head}' does not have any commits yet`);
  const oneline = args.includes('--oneline');
  const limit = Number(args.find((a) => /^-\d+$/.test(a))?.slice(1) ?? args[args.indexOf('-n') + 1] ?? Infinity) || Infinity;
  const revArg = args.find((a) => !a.startsWith('-') && !/^\d+$/.test(a));
  const from = revArg ? resolveRev(repo, revArg) : headId(repo);
  if (!from) return fail(`fatal: ambiguous argument '${revArg}': unknown revision or path not in the working tree.`);
  const commits = [...ancestors(repo, from)].map((id) => repo.commits[id]).sort((a, b) => b.seq - a.seq).slice(0, args.includes('-n') || args.some((a) => /^-\d+$/.test(a)) ? limit : undefined);
  return done(
    commits
      .map((c) =>
        oneline
          ? `${c.id}${decorate(repo, c.id)} ${c.message}`
          : [`commit ${c.id}${decorate(repo, c.id)}`, ...(c.parents.length > 1 ? [`Merge: ${c.parents.join(' ')}`] : []), `Author: ${AUTHOR}`, 'Date:   Mon Dec 7 10:00:00 2026', '', `    ${c.message}`, ''].join('\n'),
      )
      .join(oneline ? '\n' : '\n')
      .trimEnd(),
  );
}


// ---------- qo'shimcha buyruqlar: stash, tag, revert, cherry-pick, rebase ----------

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** Commit o'zgarishini (u va ota-commit farqini) `here` ustiga qo'llaydi; ziddiyat bo'lsa undefined */
function applyChange(here: Files, commit: Commit, parent: Files, reverse = false): Files | undefined {
  const [from, to] = reverse ? [commit.files, parent] : [parent, commit.files];
  const out = { ...here };
  for (const [, path] of changes(from, to)) {
    const current = here[path];
    if (current === to[path]) continue;
    if (current !== from[path]) return undefined;
    if (path in to) out[path] = to[path];
    else delete out[path];
  }
  return out;
}

const parentFilesOf = (repo: Repo, commit: Commit): Files => repo.commits[commit.parents[0]]?.files ?? {};

/** Yangi commit yaratib, ishchi papkani unga o'tkazadi */
function commitFiles(run: Run, message: string, files: Files): Commit {
  const { shell, root, repo } = run;
  const here = headFiles(repo);
  checkoutFiles(shell, root, here, files);
  const commit = addCommit(repo, message, [headId(repo)], files);
  repo.refs[repo.head] = commit.id;
  repo.index = { ...files };
  return commit;
}

const summary = (repo: Repo, commit: Commit, before: Files, first = false) => {
  const count = changes(before, commit.files).length;
  return `[${repo.head}${first ? ' (root-commit)' : ''} ${commit.id}] ${commit.message}\n ${plural(count, 'file')} changed`;
};

function stashCmd(run: Run): Reply {
  const { shell, root, repo, args } = run;
  const sub = args[0] && !args[0].startsWith('-') ? args[0] : 'push';
  const list = (repo.stash ??= []);
  const work = workFiles(shell, root);
  if (sub === 'list') return done(list.map((e, i) => `stash@{${i}}: ${e.message}`).join('\n'));
  if (sub === 'clear') {
    repo.stash = [];
    save(shell, root, repo);
    return done();
  }
  if (sub === 'drop') {
    if (!list.length) return fail('error: stash@{0} is not a valid reference');
    list.shift();
    save(shell, root, repo);
    return done('Dropped refs/stash@{0}');
  }
  if (sub === 'pop' || sub === 'apply') {
    const entry = list[0];
    if (!entry) return fail('No stash entries found.');
    if (dirty(repo, work)) return fail('error: Your local changes would be overwritten by stash.\nPlease commit your changes or stash them before you apply.\nAborting');
    const head = headFiles(repo);
    checkoutFiles(shell, root, head, entry.work);
    repo.index = { ...head, ...Object.fromEntries(Object.entries(entry.work).filter(([p]) => !(p in head))) };
    if (sub === 'pop') list.shift();
    save(shell, root, repo);
    return done(`${statusText(repo, workFiles(shell, root))}${sub === 'pop' ? '\nDropped refs/stash@{0}' : ''}`);
  }
  if (sub !== 'push') return fail(`error: unknown subcommand: ${sub}`);
  const head = headFiles(repo);
  const tracked = Object.fromEntries(Object.entries(work).filter(([p]) => p in repo.index));
  if (sameFiles(repo.index, head) && sameFiles(tracked, repo.index)) return done('No local changes to save');
  const tip = repo.commits[headId(repo)];
  list.unshift({ index: { ...repo.index }, work: tracked, message: `WIP on ${repo.head}: ${tip?.id ?? ''} ${tip?.message ?? ''}`.trim() });
  checkoutFiles(shell, root, tracked, head);
  repo.index = { ...head };
  save(shell, root, repo);
  return done(`Saved working directory and index state ${list[0].message}`);
}

function tagCmd(run: Run): Reply {
  const { shell, root, repo, args } = run;
  const tags = (repo.tags ??= {});
  const names: string[] = [];
  let remove = false;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '-d' || args[i] === '--delete') remove = true;
    else if (args[i] === '-m') i++;
    else if (!args[i].startsWith('-')) names.push(args[i]);
  }
  if (!names.length) return done(sorted(Object.keys(tags)).join('\n'));
  const [name, rev] = names;
  if (remove) {
    if (!(name in tags)) return fail(`error: tag '${name}' not found.`);
    const id = tags[name];
    delete tags[name];
    save(shell, root, repo);
    return done(`Deleted tag '${name}' (was ${id})`);
  }
  if (name in tags) return fail(`fatal: tag '${name}' already exists`);
  const id = resolveRev(repo, rev ?? 'HEAD');
  if (!id) return fail(`fatal: Failed to resolve '${rev ?? 'HEAD'}' as a valid ref.`);
  tags[name] = id;
  save(shell, root, repo);
  return done();
}

function revertCmd(run: Run): Reply {
  const { shell, root, repo, args } = run;
  const rev = args.find((a) => !a.startsWith('-')) ?? 'HEAD';
  const id = resolveRev(repo, rev);
  if (!id) return fail(`fatal: bad revision '${rev}'`);
  const commit = repo.commits[id];
  if (commit.parents.length > 1) return fail(`error: commit ${id} is a merge but no -m option was given.\nfatal: revert failed`);
  if (dirty(repo, workFiles(shell, root))) return fail('error: your local changes would be overwritten by revert.\nhint: commit your changes or stash them to proceed.\nfatal: revert failed');
  const before = headFiles(repo);
  const next = applyChange(before, commit, parentFilesOf(repo, commit), true);
  if (!next) return fail(`error: could not revert ${id}... ${commit.message}\nhint: later commits changed the same lines (conflicts are not simulated here)`);
  if (sameFiles(before, next)) return fail('nothing to commit, working tree clean');
  const made = commitFiles(run, `Revert "${commit.message}"`, next);
  save(shell, root, repo);
  return done(summary(repo, made, before));
}

function cherryPickCmd(run: Run): Reply {
  const { shell, root, repo, args } = run;
  const rev = args.find((a) => !a.startsWith('-'));
  if (!rev) return fail('usage: git cherry-pick <commit>');
  const id = resolveRev(repo, rev);
  if (!id) return fail(`fatal: bad revision '${rev}'`);
  const commit = repo.commits[id];
  if (commit.parents.length > 1) return fail(`error: commit ${id} is a merge but no -m option was given.\nfatal: cherry-pick failed`);
  if (ancestors(repo, headId(repo)).has(id)) return fail('The previous cherry-pick is now empty: this commit is already in your history.');
  if (dirty(repo, workFiles(shell, root))) return fail('error: your local changes would be overwritten by cherry-pick.\nhint: commit your changes or stash them to proceed.\nfatal: cherry-pick failed');
  const before = headFiles(repo);
  const next = applyChange(before, commit, parentFilesOf(repo, commit));
  if (!next) return fail(`error: could not apply ${id}... ${commit.message}\nhint: the same lines changed on this branch (conflicts are not simulated here)`);
  if (sameFiles(before, next)) return fail('The previous cherry-pick is now empty: this commit is already in your history.');
  const made = commitFiles(run, commit.message, next);
  save(shell, root, repo);
  return done(summary(repo, made, before));
}

function rebaseCmd(run: Run): Reply {
  const { shell, root, repo, args } = run;
  const name = args.find((a) => !a.startsWith('-'));
  if (!name) return fail('usage: git rebase <branch>');
  const target = resolveRev(repo, name);
  if (!target) return fail(`fatal: invalid upstream '${name}'`);
  const ours = headId(repo);
  if (!ours) return fail('fatal: cannot rebase: no commits yet');
  if (dirty(repo, workFiles(shell, root))) return fail('error: cannot rebase: You have unstaged changes.\nerror: Please commit or stash them.');
  const mine = ancestors(repo, ours);
  const theirs = ancestors(repo, target);
  if (theirs.has(ours) && !mine.has(target)) {
    checkoutFiles(shell, root, headFiles(repo), repo.commits[target].files);
    repo.refs[repo.head] = target;
    repo.index = { ...repo.commits[target].files };
    save(shell, root, repo);
    return done(`Successfully rebased and updated refs/heads/${repo.head}.`);
  }
  if (mine.has(target)) return done(`Current branch ${repo.head} is up to date.`);
  const replay = [...mine].filter((id) => !theirs.has(id)).map((id) => repo.commits[id]).sort((a, b) => a.seq - b.seq);
  if (replay.some((c) => c.parents.length > 1)) return fail('error: rebasing merge commits is not simulated here');
  let files = repo.commits[target].files;
  let tip = target;
  const made: Commit[] = [];
  for (const commit of replay) {
    const next = applyChange(files, commit, parentFilesOf(repo, commit));
    if (!next) return fail(`CONFLICT: could not apply ${commit.id}... ${commit.message}\nhint: conflicts during rebase are not simulated here; nothing was changed`);
    files = next;
    made.push(addCommit(repo, commit.message, [tip], files));
    tip = made[made.length - 1].id;
  }
  checkoutFiles(shell, root, headFiles(repo), files);
  repo.refs[repo.head] = tip;
  repo.index = { ...files };
  save(shell, root, repo);
  return done(`Successfully rebased and updated refs/heads/${repo.head}.`);
}

// ---------- masofaviy ombor: remote, push, fetch, pull, clone ----------

const NO_REMOTE = "fatal: No configured push destination.\nEither specify the URL from the command line or configure a remote repository using\n\n    git remote add <name> <url>\n\nand then push using the remote name\n\n    git push <name>";

function remoteCmd({ shell, root, repo, args }: Run): Reply {
  const [sub, name, url] = args;
  if (!sub || sub === '-v') {
    if (!repo.remote) return done();
    const { name: n, url: u } = repo.remote;
    return done(sub === '-v' ? `${n}\t${u} (fetch)\n${n}\t${u} (push)` : n);
  }
  if (sub === 'add') {
    if (!name || !url) return fail('usage: git remote add <name> <url>');
    if (repo.remote) return fail(`error: remote ${repo.remote.name} already exists.`);
    const known = SERVERS[url];
    const server = known ? buildRepo(known).repo : undefined;
    repo.remote = { name, url, refs: server?.refs ?? {}, commits: server?.commits ?? {} };
    repo.remoteRefs = {};
    save(shell, root, repo);
    return done();
  }
  if (sub === 'remove' || sub === 'rm') {
    if (repo.remote?.name !== name) return fail(`error: No such remote: '${name}'`);
    delete repo.remote;
    delete repo.remoteRefs;
    save(shell, root, repo);
    return done();
  }
  return fail(`error: unknown subcommand: ${sub}`);
}

/** Serverdagi commit'larni o'z omboringizga ko'chiradi va `origin/<shox>` ni yangilaydi */
function fetchFrom(repo: Repo): string[] {
  const remote = repo.remote!;
  const lines: string[] = [];
  repo.remoteRefs ??= {};
  for (const [branch, id] of Object.entries(remote.refs)) {
    const seen = new Set<string>();
    const stack = [id];
    while (stack.length) {
      const next = stack.pop()!;
      if (seen.has(next)) continue;
      seen.add(next);
      repo.commits[next] ??= remote.commits[next];
      stack.push(...repo.commits[next].parents);
    }
    const key = `${remote.name}/${branch}`;
    const old = repo.remoteRefs[key];
    if (old === id) continue;
    lines.push(old ? `   ${old}..${id}  ${branch} -> ${key}` : ` * [new branch]      ${branch} -> ${key}`);
    repo.remoteRefs[key] = id;
  }
  for (const [tag, id] of Object.entries(remote.tags ?? {})) {
    repo.tags ??= {};
    if (!(tag in repo.tags)) {
      repo.tags[tag] = id;
      lines.push(` * [new tag]         ${tag} -> ${tag}`);
    }
  }
  return lines;
}

function pushCmd({ shell, root, repo, args }: Run): Reply {
  const remote = repo.remote;
  if (!remote) return fail(NO_REMOTE);
  const force = args.includes('-f') || args.includes('--force');
  const words = args.filter((a) => !a.startsWith('-'));
  if (words[0] && words[0] !== remote.name) return fail(`fatal: '${words[0]}' does not appear to be a git repository\nfatal: Could not read from remote repository.`);
  const ref = words[1] ?? repo.head;
  const key = `${remote.name}/${ref}`;
  const lines: string[] = [`To ${remote.url}`];
  if (repo.tags && ref in repo.tags && !(ref in repo.refs)) {
    remote.tags ??= {};
    if (remote.tags[ref] === repo.tags[ref]) return done('Everything up-to-date');
    remote.tags[ref] = repo.tags[ref];
    for (const id of ancestors(repo, repo.tags[ref])) remote.commits[id] ??= repo.commits[id];
    save(shell, root, repo);
    return done(`${lines[0]}\n * [new tag]         ${ref} -> ${ref}`);
  }
  const local = repo.refs[ref];
  if (!local) return fail(`error: src refspec ${ref} does not match any\nerror: failed to push some refs to '${remote.url}'`);
  const old = remote.refs[ref];
  if (old === local) return done('Everything up-to-date');
  if (old && !force && !ancestors(repo, local).has(old)) {
    const known = old in repo.commits;
    return {
      out: `${lines[0]}\n ! [rejected]        ${ref} -> ${ref} (${known ? 'non-fast-forward' : 'fetch first'})\nerror: failed to push some refs to '${remote.url}'\nhint: Updates were rejected because ${known ? 'the tip of your current branch is behind' : 'the remote contains work that you do not'}\nhint: ${known ? 'its remote counterpart' : 'have locally'}. Integrate the remote changes (for example 'git pull') before pushing again.`,
      ok: false,
    };
  }
  for (const id of ancestors(repo, local)) remote.commits[id] ??= repo.commits[id];
  remote.refs[ref] = local;
  repo.remoteRefs = { ...repo.remoteRefs, [key]: local };
  save(shell, root, repo);
  lines.push(old ? `   ${old}..${local}  ${ref} -> ${ref}` : ` * [new branch]      ${ref} -> ${ref}`);
  if (args.includes('-u') || args.includes('--set-upstream')) lines.push(`branch '${ref}' set up to track '${key}'.`);
  return done(lines.join('\n'));
}

function fetchCmd({ shell, root, repo }: Run): Reply {
  if (!repo.remote) return fail('fatal: No remote repository specified.  Please, specify either a URL or a\nremote name from which new revisions should be fetched.');
  const lines = fetchFrom(repo);
  save(shell, root, repo);
  return done(lines.length ? [`From ${repo.remote.url}`, ...lines].join('\n') : undefined);
}

function pullCmd(run: Run): Reply {
  const { shell, root, repo } = run;
  if (!repo.remote) return fail('There is no tracking information for the current branch.\nPlease specify which branch you want to merge with.\n\n    git pull <remote> <branch>');
  const branch = repo.head;
  if (!(branch in repo.remote.refs)) return fail(`There is no tracking information for the current branch.\nhint: the remote has no branch named '${branch}'`);
  const key = `${repo.remote.name}/${branch}`;
  fetchFrom(repo);
  // Birlashtirish uchun vaqtincha nom beramiz
  repo.refs[key] = repo.remoteRefs![key];
  save(shell, root, repo);
  const reply = mergeBranch(run, key);
  const after = load(shell, root);
  delete after.refs[key];
  save(shell, root, after);
  return reply;
}

function cloneCmd(shell: Shell, args: string[]): Reply {
  const words = args.filter((a) => !a.startsWith('-'));
  const url = words[0];
  if (!url) return fail('fatal: You must specify a repository to clone.');
  const spec = SERVERS[url];
  if (!spec) return fail(`fatal: repository '${url}' not found`);
  const name = words[1] ?? url.replace(/\/+$/, '').split('/').pop()!.replace(/\.git$/, '');
  const parent = getNode(shell.root, shell.cwd) as DirNode;
  const existing = parent.children.get(name);
  if (existing && (existing.type === 'file' || existing.children.size)) return fail(`fatal: destination path '${name}' already exists and is not an empty directory.`);
  const { repo: server } = buildRepo(spec);
  const tip = server.refs.main;
  const repo: Repo = {
    head: 'main',
    refs: { main: tip },
    commits: { ...server.commits },
    index: { ...server.commits[tip].files },
    seq: server.seq,
    remote: { name: 'origin', url, refs: { ...server.refs }, commits: { ...server.commits } },
    remoteRefs: { 'origin/main': tip },
  };
  parent.children.set(name, dir({ ...nest(server.commits[tip].files), '.git': { state: JSON.stringify(repo) } }));
  return done(`Cloning into '${name}'...`);
}

const subcommands: Record<string, (run: Run) => Reply> = {
  stash: stashCmd,
  tag: tagCmd,
  revert: revertCmd,
  'cherry-pick': cherryPickCmd,
  rebase: rebaseCmd,
  remote: remoteCmd,
  push: pushCmd,
  fetch: fetchCmd,
  pull: pullCmd,
  blame: ({ shell, root, repo, args }) => {
    const target = args.find((a) => !a.startsWith('-'));
    const path = target && relative(shell, root, target);
    const current = path ? headFiles(repo)[path] : undefined;
    if (current === undefined) return fail(`fatal: no such path '${target ?? ''}' in HEAD`);
    // HEAD'dan orqaga birinchi ota bo'ylab: eng eskisi oldinda
    const chain: Commit[] = [];
    for (let id: string | undefined = repo.refs[repo.head]; id && repo.commits[id]; id = repo.commits[id].parents[0]) chain.unshift(repo.commits[id]);
    return done(
      current
        .replace(/\n$/, '')
        .split('\n')
        .map((line, index) => {
          let origin = chain.length - 1;
          while (origin > 0 && chain[origin - 1].files[path!]?.split('\n').includes(line)) origin--;
          return `${chain[origin].id} (Agent 2026-12-07 ${index + 1}) ${line}`;
        })
        .join('\n'),
    );
  },
  show: ({ repo, args }) => {
    const id = resolveRev(repo, args.find((a) => !a.startsWith('-')) ?? 'HEAD');
    if (!id) return fail(`fatal: ambiguous argument '${args[0] ?? 'HEAD'}': unknown revision or path not in the working tree.`);
    const commit = repo.commits[id];
    const before = repo.commits[commit.parents[0]]?.files ?? {};
    return done([`commit ${id}${decorate(repo, id)}`, `Author: ${AUTHOR}`, 'Date:   Mon Dec 7 10:00:00 2026', '', `    ${commit.message}`, '', diffText(before, commit.files)].join('\n').trimEnd());
  },
  status: ({ shell, root, repo }) => done(statusText(repo, workFiles(shell, root))),
  add: addCmd,
  commit: commitCmd,
  log: logCmd,
  branch: branchCmd,
  merge: (run) => (run.args[0] ? mergeBranch(run, run.args[0]) : fail('fatal: No remote for the current branch.')),
  reset: resetCmd,
  restore: (run) => restoreCmd(run, run.args, run.args.includes('--staged') || run.args.includes('-S')),
  diff: ({ shell, root, repo, args }) => {
    const work = workFiles(shell, root);
    const paths = args.filter((a) => !a.startsWith('-')).map((a) => relative(shell, root, a)).filter((p): p is string => p !== undefined && p !== '');
    if (args.includes('--staged') || args.includes('--cached')) return done(diffText(headFiles(repo), repo.index, paths.length ? paths : undefined));
    const current = Object.fromEntries(Object.keys(repo.index).filter((p) => p in work).map((p) => [p, work[p]]));
    return done(diffText(repo.index, current, paths.length ? paths : undefined));
  },
  rm: ({ shell, root, repo, args }) => {
    const cached = args.includes('--cached');
    const paths = args.filter((a) => !a.startsWith('-'));
    if (!paths.length) return fail('usage: git rm [--cached] <file>...');
    for (const path of paths) {
      const rel = relative(shell, root, path);
      if (rel === undefined || !(rel in repo.index)) return fail(`fatal: pathspec '${path}' did not match any files`);
      delete repo.index[rel];
      if (!cached) removeWork(shell, root, rel);
    }
    save(shell, root, repo);
    return done(paths.map((p) => `rm '${p}'`).join('\n'));
  },
  switch: (run) => {
    const create = run.args.includes('-c') || run.args.includes('--create');
    const name = run.args.find((a) => !a.startsWith('-'));
    return name ? switchTo(run, name, create) : fail('fatal: missing branch or commit argument');
  },
  checkout: (run) => {
    const { args } = run;
    const dashes = args.indexOf('--');
    if (dashes >= 0) return restoreCmd(run, args.slice(dashes + 1), false);
    const create = args.includes('-b');
    const name = args.find((a) => !a.startsWith('-'));
    return name ? switchTo(run, name, create) : fail('fatal: missing branch or commit argument');
  },
};

export const git: Record<string, Command> = {
  git: {
    help: 'distributed version control: init, add, commit, status, log, diff, branch, switch, merge, restore, reset, stash, tag, revert, cherry-pick, rebase, remote, push, pull, clone',
    run: ({ shell, args }) => {
      const [sub, ...rest] = args;
      if (!sub || sub === '--help' || sub === 'help')
        return done('usage: git <command> [<args>]\n\n  init      create an empty repository\n  add       stage changes\n  commit    record staged changes\n  status    show the working tree state\n  log       show history\n  diff      show changes\n  branch    list or create branches\n  switch    change branch\n  merge     join two histories\n  restore   undo changes\n  reset     move HEAD / unstage\n  stash     shelve changes\n  tag       name a commit\n  revert    undo a commit with a new commit\n  cherry-pick  copy one commit\n  rebase    replay commits on top of another branch\n  remote    manage the server\n  push      send commits to the server\n  pull      fetch and merge from the server\n  clone     copy a repository\n  fetch     download without merging\n  show      look at one commit\n  blame     who wrote each line');
      if (sub === '--version' || sub === 'version') return done('git version 2.45.0 (simulated)');
      if (sub === 'config') return done();
      if (sub === 'init') {
        const target = shell.cwd;
        const cwdNode = getNode(shell.root, target) as DirNode;
        if (cwdNode.children.get('.git')?.type === 'dir') return done(`Reinitialized existing Git repository in ${target}/.git/`);
        cwdNode.children.set('.git', dir({ state: JSON.stringify(freshRepo()) }));
        return done(`Initialized empty Git repository in ${target}/.git/`);
      }
      if (sub === 'clone') return cloneCmd(shell, rest);
      const root = rootOf(shell);
      if (!root) return fail(NOT_REPO);
      const handler = Object.hasOwn(subcommands, sub) ? subcommands[sub] : undefined;
      if (!handler) return fail(`git: '${sub}' is not a git command. See 'git --help'.`);
      const reply = handler({ shell, root, repo: load(shell, root), args: rest });
      return reply.out && reply.out.length > MAX_TEXT ? { ...reply, out: reply.out.slice(0, MAX_TEXT) } : reply;
    },
  },
};

/** Tekshiruv uchun: ombor holatini o'qiydi (yo'q bo'lsa undefined) */
export function repoOf(shell: Shell, path = shell.home): Repo | undefined {
  const node = getNode(shell.root, `${path}/${STATE}`);
  return node?.type === 'file' ? (JSON.parse(node.content) as Repo) : undefined;
}
export { workFiles, headFiles, ancestors, logOrder };
