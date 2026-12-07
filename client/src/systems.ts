export const systems = [
  { id: 'linux', kind: 'os', name: 'Linux', color: '#facc15', prompt: 'user@kali:~$', commands: ['ls', 'grep', 'chmod'] },
  { id: 'macos', kind: 'os', name: 'macOS', color: '#cbd5e1', prompt: 'user@mac ~ %', commands: ['ls', 'open', 'brew'] },
  { id: 'windows', kind: 'os', name: 'Windows', color: '#60a5fa', prompt: 'C:\\Users\\user>', commands: ['dir', 'findstr', 'ipconfig'] },
  { id: 'powershell', kind: 'tool', name: 'PowerShell', color: '#a5b4fc', prompt: 'PS C:\\Users\\agent>', commands: ['Get-ChildItem', 'Get-Process'] },
  { id: 'bash', kind: 'tool', name: 'Bash', color: '#4ade80', prompt: 'agent@cyber:~$', commands: ['for', 'if', 'bash script.sh'] },
  { id: 'ssh', kind: 'tool', name: 'SSH', color: '#2dd4bf', prompt: 'agent@cyber:~$', commands: ['ssh', 'ssh-keygen', 'scp'] },
  { id: 'regex', kind: 'tool', name: 'Regex', color: '#facc15', prompt: 'agent@cyber:~$', commands: ['grep -E', 'sed -E', '[0-9]+'] },
  { id: 'sql', kind: 'tool', name: 'SQL', color: '#a78bfa', prompt: 'agent@cyber:~$', commands: ['SELECT', 'JOIN', 'GROUP BY'] },
  { id: 'nmap', kind: 'tool', name: 'Nmap & Wireshark', color: '#f43f5e', prompt: 'agent@cyber:~$', commands: ['nmap', 'nc', 'tshark'] },
  { id: 'docker', kind: 'tool', name: 'Docker', color: '#38bdf8', prompt: 'agent@cyber:~$', commands: ['docker run', 'docker ps', 'docker build'] },
  { id: 'git', kind: 'tool', name: 'Git', color: '#fb923c', prompt: 'agent@cyber:~$', commands: ['git add', 'git commit', 'git merge'] },
] as const;
