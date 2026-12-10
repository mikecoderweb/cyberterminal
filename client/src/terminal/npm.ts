// Node.js va npm simulyatori: hech narsa internetdan yuklanmaydi, JavaScript bajarilmaydi
import { done, fail, locate, writeFile, type Command, type Reply, type Shell } from './core';
import { dir, type DirNode } from './fs';

type Package = { name: string; version: string; scripts?: Record<string, string>; dependencies?: Record<string, string>; devDependencies?: Record<string, string> };

const versions: Record<string, string> = { express: '5.2.1', lodash: '4.17.21', nodemon: '3.1.11', dayjs: '1.11.19', axios: '1.13.2', jest: '30.2.0' };
/** Zaif versiyalar: `npm audit` shularni topadi */
const vulnerable: Record<string, string> = { lodash: '4.17.15' };

const cwd = (shell: Shell) => locate(shell, shell.cwd).node as DirNode;
export const packageOf = (shell: Shell): Package | undefined => {
  const node = cwd(shell).children.get('package.json');
  if (node?.type !== 'file') return undefined;
  try {
    return JSON.parse(node.content) as Package;
  } catch {
    return undefined;
  }
};
const save = (shell: Shell, pkg: Package) => writeFile(shell, 'package.json', `${JSON.stringify(pkg, null, 2)}\n`, false);
export const installed = (shell: Shell, name: string) => {
  const modules = cwd(shell).children.get('node_modules');
  return modules?.type === 'dir' && modules.children.has(name);
};
const modules = (shell: Shell) => {
  const here = cwd(shell);
  let found = here.children.get('node_modules');
  if (found?.type !== 'dir') here.children.set('node_modules', (found = dir()));
  return found as DirNode;
};
const all = (pkg: Package) => ({ ...pkg.dependencies, ...pkg.devDependencies });

/** console.log('...') ichidagi matnlar */
const printed = (code: string) => [...code.matchAll(/console\.log\(\s*(['"`])(.*?)\1\s*\)/g)].map((m) => m[2]).join('\n');

function script(shell: Shell, command: string): string {
  const [tool, file] = command.split(/\s+/);
  if (tool === 'echo') return command.slice(5).replace(/^["']|["']$/g, '');
  if (tool === 'node' && file) {
    const node = locate(shell, file).node;
    return node?.type === 'file' ? printed(node.content) : `Error: Cannot find module '${file}'`;
  }
  return '';
}

function npm(shell: Shell, args: string[]): Reply {
  const [verb = '', ...rest] = args;
  if (verb === '-v' || verb === '--version') return done('11.6.2');
  if (verb === 'init') {
    if (!rest.includes('-y')) return fail('Simulator cannot ask questions. Run: npm init -y');
    const name = shell.cwd.split('/').pop() || 'app';
    const pkg: Package = { name, version: '1.0.0', scripts: { test: 'echo "Error: no test specified"' } };
    save(shell, pkg);
    return done(`Wrote to ${shell.cwd}/package.json`);
  }
  const pkg = packageOf(shell);
  if (!pkg) return fail('npm error code ENOENT\nnpm error Could not read package.json. Run: npm init -y');
  const names = rest.filter((a) => !a.startsWith('-'));

  if (['install', 'i', 'add'].includes(verb)) {
    const dev = rest.includes('-D') || rest.includes('--save-dev');
    for (const name of names) {
      if (!Object.hasOwn(versions, name)) return fail(`npm error 404 '${name}' is not in this registry.`);
      const key = dev ? 'devDependencies' : 'dependencies';
      (pkg[key] ??= {})[name] = `^${versions[name]}`;
    }
    const wanted = Object.keys(all(pkg));
    const folder = modules(shell);
    for (const name of wanted) folder.children.set(name, dir({ 'package.json': `{"name":"${name}"}\n` }));
    if (names.length) save(shell, pkg);
    return done(`added ${names.length || wanted.length} package${(names.length || wanted.length) === 1 ? '' : 's'} in 1s`);
  }
  if (['uninstall', 'remove', 'rm'].includes(verb)) {
    if (!names.length) return fail('usage: npm uninstall NAME');
    for (const name of names) {
      delete pkg.dependencies?.[name];
      delete pkg.devDependencies?.[name];
      modules(shell).children.delete(name);
    }
    save(shell, pkg);
    return done(`removed ${names.length} package${names.length === 1 ? '' : 's'}`);
  }
  if (verb === 'list' || verb === 'ls') {
    const entries = Object.entries(all(pkg));
    return done([`${pkg.name}@${pkg.version}`, ...entries.map(([name, version]) => `├── ${name}@${version.replace('^', '')}${installed(shell, name) ? '' : '  UNMET DEPENDENCY'}`)].join('\n') + (entries.length ? '' : '\n└── (empty)'));
  }
  if (verb === 'run' || verb === 'test' || verb === 'start') {
    const name = verb === 'run' ? names[0] : verb;
    const scripts = pkg.scripts ?? {};
    if (!name) return done(['Scripts available:', ...Object.entries(scripts).map(([key, value]) => `  ${key}\n    ${value}`)].join('\n'));
    if (!Object.hasOwn(scripts, name)) return fail(`npm error Missing script: "${name}"`);
    return done(`> ${pkg.name}@${pkg.version} ${name}\n> ${scripts[name]}\n\n${script(shell, scripts[name])}`);
  }
  if (verb === 'audit') {
    const bad = Object.entries(all(pkg)).filter(([name, version]) => vulnerable[name] === version.replace('^', ''));
    if (!bad.length) return done('found 0 vulnerabilities');
    if (names[0] === 'fix') {
      for (const [name] of bad) for (const list of [pkg.dependencies, pkg.devDependencies]) if (list?.[name]) list[name] = `^${versions[name]}`;
      save(shell, pkg);
      return done(`changed ${bad.length} package\nfound 0 vulnerabilities`);
    }
    return done([...bad.map(([name, version]) => `${name}  ${version}\nSeverity: high - Prototype Pollution\nfix available via \`npm audit fix\``), '', `${bad.length} high severity vulnerability`].join('\n'));
  }
  return fail(`Unknown command: "${verb}"\nTry: init, install, uninstall, list, run, test, audit`);
}

export const nodeTools: Record<string, Command> = {
  npm: { help: 'packages: init, install, uninstall, list, run, audit', run: ({ shell, args }) => npm(shell, args) },
  node: {
    help: 'run JavaScript: node app.js',
    run: ({ shell, args }) => {
      const [file] = args;
      if (file === '-v' || file === '--version') return done('v24.11.0');
      if (!file) return fail('usage: node file.js');
      const node = locate(shell, file).node;
      return node?.type === 'file' ? done(printed(node.content)) : fail(`Error: Cannot find module '${file}'`);
    },
  },
};
