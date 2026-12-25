import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createShell, execute, type OS } from '../terminal/shell';
import { levels } from './recruit';
import { solutions } from './solutions';

for (const os of ['linux', 'macos', 'windows', 'powershell', 'git', 'bash', 'docker', 'nmap', 'sql', 'regex', 'ssh', 'soc', 'web', 'crypto', 'forensics', 'hardening', 'netdef', 'ir', 'cloud', 'python', 'netbasics', 'k8s', 'npm', 'osint', 'webfuzz', 'hydra', 'burp', 'owasp', 'wazuh', 'metasploit', 'appsec', 'machine', 'wifi', 'ddos', 'mitm', 'mitre', 'arsenal', 'core'] as const) {
  for (const item of [...levels[os].lessons, ...levels[os].challenges]) {
    test(`${os} ${item.id}: solvable, and not solved before the last step`, () => {
      const shell = createShell(item.setup, os, item.hidden);
      const passed = solutions[os][item.id].map((line) => {
        const result = execute(shell, line);
        // diff farq topsa ataylab "muvaffaqiyatsiz" kod qaytaradi
        assert.ok(result.ok || item.id === 'open' || item.id === 'diff' || line === 'git merge feature' && item.id === 'conflict', `${line}: ${result.output}`);
        return item.check(shell, line, result);
      });
      assert.deepEqual(passed, solutions[os][item.id].map((_, i, all) => i === all.length - 1));
    });
  }
}

test('task ids are unique within each system', () => {
  for (const os of ['linux', 'macos', 'windows', 'powershell', 'git', 'bash', 'docker', 'nmap', 'sql', 'regex', 'ssh', 'soc', 'web', 'crypto', 'forensics', 'hardening', 'netdef', 'ir', 'cloud', 'python', 'netbasics', 'k8s', 'npm', 'osint', 'webfuzz', 'hydra', 'burp', 'owasp', 'wazuh', 'metasploit', 'appsec', 'machine', 'wifi', 'ddos', 'mitm', 'mitre', 'arsenal', 'core'] as const) {
    const ids = [...levels[os].lessons, ...levels[os].challenges].map((i) => i.id);
    assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), [], os);
  }
});

test('every section ends with a challenge and every challenge is placed once', async () => {
  const { sectionsOf } = await import('../game');
  for (const os of ['linux', 'macos', 'windows', 'powershell', 'git', 'bash', 'docker', 'nmap', 'sql', 'regex', 'ssh', 'soc', 'web', 'crypto', 'forensics', 'hardening', 'netdef', 'ir', 'cloud', 'python', 'netbasics', 'k8s', 'npm', 'osint', 'webfuzz', 'hydra', 'burp', 'owasp', 'wazuh', 'metasploit', 'appsec', 'machine', 'wifi', 'ddos', 'mitm', 'mitre', 'arsenal', 'core'] as const) {
    const sections = sectionsOf(os);
    for (const section of sections) assert.ok('points' in section.entries.at(-1)!, `${os} ${section.id}`);
    const placed = sections.flatMap((s) => s.entries).filter((e) => 'points' in e).map((e) => e.id).sort();
    assert.deepEqual(placed, levels[os].challenges.map((c) => c.id).sort(), os);
  }
});
