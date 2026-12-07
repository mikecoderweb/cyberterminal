import { done, fail, type Command, type Shell } from './core';
import { getNode, type Tree } from './fs';

/**
 * Bulut (AWS) simulyatori: `aws` buyrug'ining kichik qismi.
 * Bulut holati uy papkasidagi `.aws/state` faylida (JSON): haqiqiy bulutga hech qanday so'rov yuborilmaydi.
 */
export type Bucket = { name: string; acl: 'private' | 'public-read'; objects: string[] };
export type CloudUser = { name: string; mfa: boolean; policies: string[] };
export type SecurityGroup = { id: string; name: string; ingress: { port: number; cidr: string }[] };
export type CloudState = { account: string; me: string; buckets: Bucket[]; users: CloudUser[]; groups: SecurityGroup[] };

const PATH = '.aws/state';
export const cloudFolder = (state: CloudState, files: Tree = {}): Tree => ({ ...files, '.aws': { state: JSON.stringify(state) } });

export const readCloud = (shell: Shell): CloudState | undefined => {
  const node = getNode(shell.root, `${shell.home}/${PATH}`);
  if (node?.type !== 'file') return undefined;
  try {
    return JSON.parse(node.content) as CloudState;
  } catch {
    return undefined;
  }
};
const save = (shell: Shell, state: CloudState) => {
  const node = getNode(shell.root, `${shell.home}/${PATH}`);
  if (node?.type === 'file') node.content = JSON.stringify(state);
};

const json = (value: unknown) => JSON.stringify(value, null, 2);
const ALL_USERS = 'http://acs.amazonaws.com/groups/global/AllUsers';
const ARN = (name: string) => `arn:aws:iam::aws:policy/${name}`;

/** --name value juftlarini o'qiydi */
const flags = (args: string[]) => {
  const map: Record<string, string> = {};
  const rest: string[] = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i].startsWith('--') && i + 1 < args.length) map[args[i].slice(2)] = args[++i];
    else rest.push(args[i]);
  }
  return { map, rest };
};
const missing = (name: string) => fail(`aws: error: the following arguments are required: --${name}`);
const denied = (what: string) => fail(`An error occurred (NoSuchEntity) when calling the ${what} operation: not found`);

export const cloud: Record<string, Command> = {
  aws: {
    help: 'cloud CLI: aws s3 | s3api | iam | ec2 | sts',
    run: ({ shell, args }) => {
      const state = readCloud(shell);
      if (!state) return fail('aws: no cloud account configured here');
      const [service, action, ...tail] = args;
      const { map, rest } = flags(tail);
      if (!service) return fail('usage: aws <service> <command> [options]');

      if (service === 'sts' && action === 'get-caller-identity')
        return done(json({ UserId: 'AIDAEXAMPLE', Account: state.account, Arn: `arn:aws:iam::${state.account}:user/${state.me}` }));

      if (service === 's3' && action === 'ls') {
        if (!rest[0]) return done(state.buckets.map((b) => `2026-11-01 10:00:00 ${b.name}`).join('\n'));
        const name = rest[0].replace(/^s3:\/\//, '').replace(/\/$/, '');
        const bucket = state.buckets.find((b) => b.name === name);
        if (!bucket) return fail('An error occurred (NoSuchBucket) when calling the ListObjectsV2 operation: The specified bucket does not exist');
        return done(bucket.objects.map((o, i) => `2026-11-0${(i % 9) + 1} 10:00:00 ${String(1024 * (i + 1)).padStart(8)} ${o}`).join('\n'));
      }

      if (service === 's3api' && action === 'get-bucket-acl') {
        if (!map.bucket) return missing('bucket');
        const bucket = state.buckets.find((b) => b.name === map.bucket);
        if (!bucket) return fail('An error occurred (NoSuchBucket) when calling the GetBucketAcl operation: The specified bucket does not exist');
        const grants: unknown[] = [{ Grantee: { Type: 'CanonicalUser', ID: 'owner' }, Permission: 'FULL_CONTROL' }];
        if (bucket.acl === 'public-read') grants.push({ Grantee: { Type: 'Group', URI: ALL_USERS }, Permission: 'READ' });
        return done(json({ Owner: { ID: 'owner' }, Grants: grants }));
      }
      if (service === 's3api' && action === 'put-bucket-acl') {
        if (!map.bucket) return missing('bucket');
        if (!map.acl) return missing('acl');
        const bucket = state.buckets.find((b) => b.name === map.bucket);
        if (!bucket) return fail('An error occurred (NoSuchBucket) when calling the PutBucketAcl operation: The specified bucket does not exist');
        if (map.acl !== 'private' && map.acl !== 'public-read') return fail(`aws: error: unsupported --acl "${map.acl}" (use private or public-read)`);
        bucket.acl = map.acl;
        save(shell, state);
        return done();
      }

      if (service === 'iam') {
        if (action === 'list-users') return done(json({ Users: state.users.map((u) => ({ UserName: u.name, Arn: `arn:aws:iam::${state.account}:user/${u.name}` })) }));
        const user = state.users.find((u) => u.name === map['user-name']);
        if (['list-mfa-devices', 'list-attached-user-policies', 'detach-user-policy'].includes(action ?? '')) {
          if (!map['user-name']) return missing('user-name');
          if (!user) return denied(action!);
        }
        if (action === 'list-mfa-devices') return done(json({ MFADevices: user!.mfa ? [{ SerialNumber: `arn:aws:iam::${state.account}:mfa/${user!.name}` }] : [] }));
        if (action === 'list-attached-user-policies')
          return done(json({ AttachedPolicies: user!.policies.map((p) => ({ PolicyName: p, PolicyArn: ARN(p) })) }));
        if (action === 'detach-user-policy') {
          if (!map['policy-arn']) return missing('policy-arn');
          const policy = user!.policies.find((p) => ARN(p) === map['policy-arn']);
          if (!policy) return denied('DetachUserPolicy');
          user!.policies = user!.policies.filter((p) => p !== policy);
          save(shell, state);
          return done();
        }
      }

      if (service === 'ec2' && action === 'describe-security-groups') {
        return done(json({
          SecurityGroups: state.groups.map((g) => ({
            GroupId: g.id, GroupName: g.name,
            IpPermissions: g.ingress.map((r) => ({ IpProtocol: 'tcp', FromPort: r.port, ToPort: r.port, IpRanges: [{ CidrIp: r.cidr }] })),
          })),
        }));
      }
      if (service === 'ec2' && action === 'revoke-security-group-ingress') {
        if (!map['group-id']) return missing('group-id');
        const group = state.groups.find((g) => g.id === map['group-id']);
        if (!group) return fail('An error occurred (InvalidGroup.NotFound) when calling the RevokeSecurityGroupIngress operation: The security group does not exist');
        const before = group.ingress.length;
        group.ingress = group.ingress.filter((r) => !(String(r.port) === map.port && r.cidr === map.cidr));
        if (group.ingress.length === before) return fail('An error occurred (InvalidPermission.NotFound) when calling the RevokeSecurityGroupIngress operation: The specified rule does not exist in this security group');
        save(shell, state);
        return done();
      }
      return fail(`aws: '${[service, action].filter(Boolean).join(' ')}' is not supported in this lab. Try: aws s3 ls, aws iam list-users, aws ec2 describe-security-groups`);
    },
  },
};
