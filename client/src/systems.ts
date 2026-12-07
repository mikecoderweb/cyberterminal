export const systems = [
  { id: 'linux', name: 'Linux', color: '#facc15', prompt: 'user@kali:~$', commands: ['ls', 'grep', 'chmod'] },
  { id: 'macos', name: 'macOS', color: '#cbd5e1', prompt: 'user@mac ~ %', commands: ['ls', 'open', 'brew'] },
  { id: 'windows', name: 'Windows', color: '#60a5fa', prompt: 'C:\\Users\\user>', commands: ['dir', 'findstr', 'ipconfig'] },
  { id: 'git', name: 'Git', color: '#fb923c', prompt: 'agent@cyber:~$', commands: ['git add', 'git commit', 'git merge'] },
  { id: 'powershell', name: 'PowerShell', color: '#a5b4fc', prompt: 'PS C:\\Users\\agent>', commands: ['Get-ChildItem', 'Get-Process'] },
] as const;
