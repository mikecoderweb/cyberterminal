type Meta = { mode: number; hidden?: boolean; owner?: string; group?: string };
export type FileNode = Meta & { type: 'file'; content: string; link?: string };
export type DirNode = Meta & { type: 'dir'; children: Map<string, FsNode> };
export type FsNode = FileNode | DirNode;

/** Boshlang'ich fayl tizimi tavsifi: string = fayl, obyekt = papka */
export type Tree = { [name: string]: string | Tree };

export const file = (content = '', mode = 0o644): FileNode => ({ type: 'file', content, mode });

export function dir(tree: Tree = {}): DirNode {
  const children = new Map<string, FsNode>();
  for (const [name, value] of Object.entries(tree)) {
    children.set(name, typeof value === 'string' ? file(value) : dir(value));
  }
  return { type: 'dir', children, mode: 0o755 };
}

export const clone = (node: FsNode): FsNode =>
  node.type === 'file'
    ? { ...node }
    : { ...node, children: new Map([...node.children].map(([name, child]) => [name, clone(child)])) };

/** Nisbiy yo'lni to'liq yo'lga aylantiradi: ~, . va .. hisobga olinadi */
export function resolvePath(cwd: string, path: string, home: string): string {
  let full = path;
  if (path === '~' || path.startsWith('~/')) full = home + path.slice(1);
  else if (!path.startsWith('/')) full = `${cwd}/${path}`;

  const parts: string[] = [];
  for (const part of full.split('/')) {
    if (part === '' || part === '.') continue;
    if (part === '..') parts.pop();
    else parts.push(part);
  }
  return '/' + parts.join('/');
}

export function getNode(root: DirNode, path: string): FsNode | undefined {
  let node: FsNode | undefined = root;
  for (const part of path.split('/').filter(Boolean)) {
    if (node?.type !== 'dir') return undefined;
    node = node.children.get(part);
  }
  return node;
}

export function splitPath(path: string): [parent: string, name: string] {
  const index = path.lastIndexOf('/');
  return [path.slice(0, index) || '/', path.slice(index + 1)];
}

/** Windows katta-kichik harfni farqlamaydi: mavjud nomlarning asl yozilishini qaytaradi */
export function matchCase(root: DirNode, path: string): string {
  let node: FsNode | undefined = root;
  const parts = path.split('/').filter(Boolean).map((part) => {
    const children: Map<string, FsNode> | undefined = node?.type === 'dir' ? node.children : undefined;
    const name = children?.has(part) ? part : ([...(children?.keys() ?? [])].find((k) => k.toLowerCase() === part.toLowerCase()) ?? part);
    node = children?.get(name);
    return name;
  });
  return '/' + parts.join('/');
}
