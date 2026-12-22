export const systems = [
  { id: 'linux', kind: 'os', name: 'Linux', color: '#facc15', prompt: 'user@kali:~$', commands: ['ls', 'grep', 'chmod'] },
  { id: 'macos', kind: 'os', name: 'macOS', color: '#cbd5e1', prompt: 'user@mac ~ %', commands: ['ls', 'open', 'brew'] },
  { id: 'windows', kind: 'os', name: 'Windows', color: '#60a5fa', prompt: 'C:\\Users\\user>', commands: ['dir', 'findstr', 'ipconfig'] },
  { id: 'powershell', kind: 'tool', name: 'PowerShell', color: '#a5b4fc', prompt: 'PS C:\\Users\\agent>', commands: ['Get-ChildItem', 'Get-Process'] },
  { id: 'bash', kind: 'tool', name: 'Bash', color: '#4ade80', prompt: 'agent@cyber:~$', commands: ['for', 'if', 'bash script.sh'] },
  { id: 'ssh', kind: 'tool', name: 'SSH', color: '#2dd4bf', prompt: 'agent@cyber:~$', commands: ['ssh', 'ssh-keygen', 'scp'] },
  { id: 'regex', kind: 'tool', name: 'Regex', color: '#facc15', prompt: 'agent@cyber:~$', commands: ['grep -E', 'sed -E', '[0-9]+'] },
  { id: 'sql', kind: 'tool', name: 'SQL', color: '#a78bfa', prompt: 'agent@cyber:~$', commands: ['SELECT', 'JOIN', 'GROUP BY'] },
  { id: 'appsec', kind: 'tool', name: '18 Web Attacks', color: '#ff5d73', prompt: 'agent@cyber:~$', commands: ['SQLi', 'XSS', 'CSRF'] },
  { id: 'nmap', kind: 'tool', name: 'Nmap & Wireshark', color: '#f7607a', prompt: 'agent@cyber:~$', commands: ['nmap', 'nc', 'tshark'] },
  { id: 'docker', kind: 'tool', name: 'Docker', color: '#38bdf8', prompt: 'agent@cyber:~$', commands: ['docker run', 'docker ps', 'docker build'] },
  { id: 'soc', kind: 'tool', name: 'SOC & Logs', color: '#84cc16', prompt: 'analyst@soc:~$', commands: ['grep', 'awk', 'iptables'] },
  { id: 'web', kind: 'tool', name: 'Web Security', color: '#e879f9', prompt: 'agent@cyber:~$', commands: ['curl', 'SQLi', 'XSS'] },
  { id: 'crypto', kind: 'tool', name: 'Cryptography', color: '#fbbf24', prompt: 'agent@cyber:~$', commands: ['sha256sum', 'crack', 'base64'] },
  { id: 'forensics', kind: 'tool', name: 'Forensics', color: '#22d3ee', prompt: 'analyst@forensics:~$', commands: ['file', 'strings', 'exiftool'] },
  { id: 'python', kind: 'tool', name: "Python for Security", color: '#5b94f8', prompt: 'agent@py:~$', commands: ['python3', 'hashlib', 'open()'] },
  { id: 'netbasics', kind: 'tool', name: 'Networking', color: '#34d399', prompt: 'agent@cyber:~$', commands: ['ip a', 'dig', 'ss'] },
  { id: 'k8s', kind: 'tool', name: 'Kubernetes', color: '#818cf8', prompt: 'agent@cyber:~$', commands: ['kubectl get', 'kubectl logs', 'kubectl scale'] },
  { id: 'npm', kind: 'tool', name: 'npm & Node.js', color: '#f87171', prompt: 'agent@cyber:~$', commands: ['npm install', 'npm run', 'node'] },
  { id: 'osint', kind: 'tool', name: 'OSINT', color: '#38bdf8', prompt: 'agent@cyber:~$', commands: ['whois', 'subfinder', 'shodan'] },
  { id: 'webfuzz', kind: 'tool', name: 'Web Fuzzing', color: '#a3e635', prompt: 'agent@cyber:~$', commands: ['gobuster', 'ffuf', 'dirb'] },
  { id: 'hydra', kind: 'tool', name: 'Hydra & Passwords', color: '#fb7185', prompt: 'agent@cyber:~$', commands: ['hydra', 'john', 'hashcat'] },
  { id: 'burp', kind: 'tool', name: 'Burp Suite', color: '#fb923c', prompt: 'agent@cyber:~$', commands: ['proxy', 'repeater', 'intruder'] },
  { id: 'owasp', kind: 'tool', name: 'OWASP Top 10', color: '#c084fc', prompt: 'agent@cyber:~$', commands: ['A01-A10', 'dvwa', 'sqlmap'] },
  { id: 'wazuh', kind: 'tool', name: 'Wazuh SIEM', color: '#2dd4bf', prompt: 'agent@cyber:~$', commands: ['agent_control', 'alerts', 'rules'] },
  { id: 'metasploit', kind: 'tool', name: 'Metasploit', color: '#60a5fa', prompt: 'agent@cyber:~$', commands: ['search', 'use', 'run'] },
  { id: 'cloud', kind: 'tool', name: "Cloud Security", color: '#f59e0b', prompt: 'auditor@aws:~$', commands: ['aws s3', 'aws iam', 'aws ec2'] },
  { id: 'ir', kind: 'tool', name: "Incident Response", color: '#f56565', prompt: 'responder@srv:~$', commands: ['ps', 'kill', 'ufw'] },
  { id: 'netdef', kind: 'tool', name: "Network Defense", color: '#06b6d4', prompt: 'analyst@net:~$', commands: ['tshark', 'ufw', 'iptables'] },
  { id: 'hardening', kind: 'tool', name: "Linux Hardening", color: '#f97316', prompt: 'admin@server:~$', commands: ['sed -i', 'chmod 600', 'ufw'] },
  { id: 'git', kind: 'tool', name: 'Git', color: '#fb923c', prompt: 'agent@cyber:~$', commands: ['git add', 'git commit', 'git merge'] },
] as const;

export type Category = 'systems' | 'dev' | 'security';
const dev: string[] = ['bash', 'git', 'docker', 'sql', 'regex', 'ssh', 'python', 'k8s', 'npm'];
export const categoryOf = (system: (typeof systems)[number]): Category =>
  system.kind === 'os' || system.id === 'powershell' ? 'systems' : dev.includes(system.id) ? 'dev' : 'security';
