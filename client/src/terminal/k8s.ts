// Kubernetes simulyatori: kubectl'ning kichik qismi. Klaster holati ~/.kube/state faylida (JSON)
import { done, fail, locate, type Command, type Reply, type Shell } from './core';
import { getNode, type Tree } from './fs';

export type Pod = { name: string; image: string; status: 'Running' | 'CrashLoopBackOff'; logs: string[]; deployment?: string };
export type Cluster = { pods: Pod[]; deployments: { name: string; image: string; replicas: number }[]; services: { name: string; port: number }[] };

export const kubeFolder = (state: Partial<Cluster>, files: Tree = {}): Tree => ({ ...files, '.kube': { state: JSON.stringify({ pods: [], deployments: [], services: [], ...state }) } });

const node = (shell: Shell) => getNode(shell.root, `${shell.home}/.kube/state`);
export const clusterOf = (shell: Shell): Cluster => {
  const found = node(shell);
  return found?.type === 'file' ? (JSON.parse(found.content) as Cluster) : { pods: [], deployments: [], services: [] };
};
const save = (shell: Shell, cluster: Cluster) => {
  const found = node(shell);
  if (found?.type === 'file') found.content = JSON.stringify(cluster);
};

const table = (rows: string[][]) => {
  const widths = rows[0].map((_, i) => Math.max(...rows.map((r) => r[i].length)) + 3);
  return rows.map((r) => r.map((cell, i) => cell.padEnd(widths[i])).join('').trimEnd()).join('\n');
};

/** Deployment'dagi replikalar soniga mos pod'lar */
function reconcile(cluster: Cluster) {
  for (const d of cluster.deployments) {
    const own = cluster.pods.filter((p) => p.deployment === d.name);
    for (let i = own.length; i < d.replicas; i++) {
      let n = 1;
      while (cluster.pods.some((p) => p.name === `${d.name}-${n}`)) n++;
      cluster.pods.push({ name: `${d.name}-${n}`, image: d.image, status: 'Running', logs: [`${d.image} started`], deployment: d.name });
    }
    for (const extra of own.slice(d.replicas)) cluster.pods.splice(cluster.pods.indexOf(extra), 1);
    for (const pod of cluster.pods) if (pod.deployment === d.name) pod.image = d.image;
  }
}

const kinds: Record<string, 'pods' | 'deployments' | 'services' | 'nodes'> = {
  pod: 'pods', pods: 'pods', po: 'pods', deployment: 'deployments', deployments: 'deployments', deploy: 'deployments',
  service: 'services', services: 'services', svc: 'services', node: 'nodes', nodes: 'nodes',
};

function run(shell: Shell, args: string[]): Reply {
  const cluster = clusterOf(shell);
  const words = args.filter((a) => !a.startsWith('-'));
  const option = (name: string) => {
    const joined = args.find((a) => a.startsWith(`--${name}=`));
    if (joined) return joined.slice(name.length + 3);
    const at = args.indexOf(`--${name}`);
    return at >= 0 ? args[at + 1] : undefined;
  };
  const [verb, ...rest] = words;
  const missing = (kind: string, name: string) => fail(`Error from server (NotFound): ${kind} "${name}" not found`);
  const finish = (message: string) => {
    reconcile(cluster);
    save(shell, cluster);
    return done(message);
  };
  // "deployment/web" va "deployment web" ikkalasi ham qabul qilinadi
  const target = rest.flatMap((w, i) => (i === 0 && w.includes('/') ? w.split('/') : [w]));
  const [kindWord = '', name = ''] = target;
  const kind = kinds[kindWord];

  if (verb === 'version') return done('Client Version: v1.32.0\nServer Version: v1.32.0');
  if (verb === 'get') {
    if (kind === 'nodes') return done(table([['NAME', 'STATUS', 'ROLES', 'VERSION'], ['control-plane', 'Ready', 'control-plane', 'v1.32.0'], ['worker-1', 'Ready', '<none>', 'v1.32.0']]));
    if (kind === 'pods') return done(cluster.pods.length ? table([['NAME', 'READY', 'STATUS', 'IMAGE'], ...cluster.pods.map((p) => [p.name, p.status === 'Running' ? '1/1' : '0/1', p.status, p.image])]) : 'No resources found in default namespace.');
    if (kind === 'deployments') return done(cluster.deployments.length ? table([['NAME', 'READY', 'IMAGE'], ...cluster.deployments.map((d) => [d.name, `${d.replicas}/${d.replicas}`, d.image])]) : 'No resources found in default namespace.');
    if (kind === 'services') return done(table([['NAME', 'TYPE', 'PORT'], ['kubernetes', 'ClusterIP', '443/TCP'], ...cluster.services.map((s) => [s.name, 'ClusterIP', `${s.port}/TCP`])]));
    return fail('error: use kubectl get pods | deployments | services | nodes');
  }
  if (verb === 'describe') {
    if (kind !== 'pods') return fail('usage: kubectl describe pod NAME');
    const pod = cluster.pods.find((p) => p.name === name);
    if (!pod) return missing('pods', name);
    return done(`Name:     ${pod.name}\nNode:     worker-1\nStatus:   ${pod.status}\nImage:    ${pod.image}\nEvents:\n  ${pod.status === 'Running' ? 'Normal   Started   Started container' : 'Warning  BackOff   Back-off restarting failed container'}`);
  }
  if (verb === 'logs') {
    const pod = cluster.pods.find((p) => p.name === rest[0]);
    return pod ? done(pod.logs.join('\n')) : missing('pods', rest[0] ?? '');
  }
  if (verb === 'delete') {
    if (kind === 'pods') {
      const index = cluster.pods.findIndex((p) => p.name === name);
      if (index < 0) return missing('pods', name);
      cluster.pods.splice(index, 1);
      return finish(`pod "${name}" deleted`);
    }
    if (kind === 'deployments') {
      if (!cluster.deployments.some((d) => d.name === name)) return missing('deployments.apps', name);
      cluster.deployments = cluster.deployments.filter((d) => d.name !== name);
      cluster.pods = cluster.pods.filter((p) => p.deployment !== name);
      return finish(`deployment.apps "${name}" deleted`);
    }
    return fail('usage: kubectl delete pod NAME | kubectl delete deployment NAME');
  }
  if (verb === 'create' && kind === 'deployments') {
    const image = option('image');
    if (!/^[a-z0-9-]{1,30}$/.test(name) || !image) return fail('usage: kubectl create deployment NAME --image=IMAGE');
    if (cluster.deployments.some((d) => d.name === name)) return fail(`error: deployments.apps "${name}" already exists`);
    cluster.deployments.push({ name, image, replicas: 1 });
    return finish(`deployment.apps/${name} created`);
  }
  if (verb === 'scale') {
    const deployment = cluster.deployments.find((d) => d.name === name);
    const replicas = Number(option('replicas'));
    if (!deployment) return missing('deployments.apps', name);
    if (!Number.isInteger(replicas) || replicas < 0 || replicas > 20) return fail('error: --replicas must be a number from 0 to 20');
    deployment.replicas = replicas;
    return finish(`deployment.apps/${name} scaled`);
  }
  if (verb === 'set' && rest[0] === 'image') {
    const [, deploymentName = ''] = (rest[1] ?? '').split('/');
    const deployment = cluster.deployments.find((d) => d.name === deploymentName);
    const image = rest[2]?.split('=')[1];
    if (!deployment || !image) return fail('usage: kubectl set image deployment/NAME NAME=IMAGE');
    deployment.image = image;
    return finish(`deployment.apps/${deploymentName} image updated`);
  }
  if (verb === 'expose' && kind === 'deployments') {
    const port = Number(option('port'));
    if (!cluster.deployments.some((d) => d.name === name)) return missing('deployments.apps', name);
    if (!port) return fail('error: add --port=80');
    cluster.services = [...cluster.services.filter((s) => s.name !== name), { name, port }];
    return finish(`service/${name} exposed`);
  }
  if (verb === 'apply') {
    const path = option('filename') ?? args[args.indexOf('-f') + 1];
    const found = args.includes('-f') || option('filename') ? locate(shell, path ?? '').node : undefined;
    if (found?.type !== 'file') return fail('error: usage: kubectl apply -f file.yaml');
    const field = (key: string) => new RegExp(`^\\s*${key}:\\s*(\\S+)`, 'm').exec(found.content)?.[1];
    const appName = field('name');
    const image = field('image');
    if (!appName || !image) return fail('error: the file needs name: and image:');
    const replicas = Math.min(20, Number(field('replicas') ?? 1) || 1);
    const existing = cluster.deployments.find((d) => d.name === appName);
    if (existing) Object.assign(existing, { image, replicas });
    else cluster.deployments.push({ name: appName, image, replicas });
    return finish(`deployment.apps/${appName} ${existing ? 'configured' : 'created'}`);
  }
  return fail('kubectl: get, describe, logs, apply, create deployment, scale, set image, expose, delete, version');
}

export const k8s: Record<string, Command> = {
  kubectl: { help: 'manage the cluster: get, describe, logs, apply, scale, delete', run: ({ shell, args }) => run(shell, args) },
};
