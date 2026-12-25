import type { OS } from '../terminal/shell';

/** Fon uchun soddalashtirilgan, qo'lda chizilgan belgilar; rangi matn rangidan olinadi */
const shapes: Record<OS, React.ReactNode> = {
  // Pingvin
  linux: (
    <>
      <path fillRule="evenodd" d="M50 6C36 6 33 18 34 28c0 9-2 13-8 22-7 10-9 20-7 27l9 6h44l9-6c2-7 0-17-7-27-6-9-8-13-8-22 1-10-2-22-16-22ZM50 44c-10 0-18 17-18 28 0 8 8 12 18 12s18-4 18-12c0-11-8-28-18-28ZM43 20a4 5 0 1 0 .1 0ZM57 20a4 5 0 1 0 .1 0Z" />
      <path d="M41 31c3-3 15-3 18 0l-9 8ZM28 80c-9 2-15 8-12 12 4 4 17 4 22-1 3-5-3-12-10-11ZM72 80c9 2 15 8 12 12-4 4-17 4-22-1-3-5 3-12 10-11Z" />
    </>
  ),
  // Olma
  macos: (
    <path d="M52 27c5 0 10-5 18-4 7 0 13 4 16 9-14 8-12 29 3 35-4 12-15 28-24 28-5 0-8-3-14-3s-10 3-15 3C25 95 11 72 12 54c1-19 13-31 25-31 7 0 11 4 15 4ZM50 23c-1-10 8-20 18-21 1 11-8 21-18 21Z" />
  ),
  // To'rtta oyna
  windows: <path d="M6 18 45 12v36H6ZM49 11 94 5v43H49ZM6 52h39v36L6 82ZM49 52h45v43l-45-6Z" />,
  // Tarmoqlangan tarix: ikki shox va birlashuv
  git: (
    <>
      <path d="M30 14h10v40H30ZM30 54c0 14 12 20 30 20h6V64h-6c-12 0-20-2-20-10Z" />
      <circle cx="35" cy="16" r="11" />
      <circle cx="35" cy="84" r="11" />
      <circle cx="72" cy="69" r="11" />
      <path d="M30 72h10v12H30Z" />
    </>
  ),
  // Konteynerlar ko'tarib yurgan kit
  // SOC: qalqon ichida kattalashtirgich
  soc: (
    <path fillRule="evenodd" d="M50 4 10 18v28c0 24 17 42 40 50 23-8 40-26 40-50V18Zm-4 28a14 14 0 1 1 0 28 14 14 0 0 1 0-28Zm0 8a6 6 0 1 0 0 12 6 6 0 0 0 0-12Zm14 18 12 12-6 6-12-12Z" />
  ),
  // Veb: globus
  web: (
    <path fillRule="evenodd" d="M50 4a46 46 0 1 0 0 92 46 46 0 0 0 0-92Zm-8 10c-8 8-13 20-14 32H14c1-14 12-27 28-32Zm16 0c16 5 27 18 28 32H72c-1-12-6-24-14-32ZM38 46c1-12 6-24 12-31 6 7 11 19 12 31Zm-24 8h14c1 12 6 24 14 32-16-5-27-18-28-32Zm24 0h24c-1 12-6 24-12 31-6-7-11-19-12-31Zm34 0h14c-1 14-12 27-28 32 8-8 13-20 14-32Z" />
  ),
  // Kriptografiya: qulf
  crypto: (
    <path fillRule="evenodd" d="M50 4c-14 0-24 10-24 24v14H16v54h68V42H74V28C74 14 64 4 50 4Zm0 10c8 0 14 6 14 14v14H36V28c0-8 6-14 14-14Zm-5 46h10l-2 14h-6Z" />
  ),
  // Forensika: lupa ichida barmoq izi
  forensics: (
    <path fillRule="evenodd" d="M40 6a34 34 0 1 0 20 61l26 26 8-8-26-26A34 34 0 0 0 40 6Zm0 10a24 24 0 1 1 0 48 24 24 0 0 1 0-48Zm-2 8c-8 0-14 6-14 14h8c0-4 2-6 6-6s6 2 6 6c0 6-8 8-8 16h8c0-6 8-8 8-16 0-8-6-14-14-14Z" />
  ),
  // Python for Security
  python: (
    <path fillRule="evenodd" d="M50 4c-20 0-18 9-18 9v9h19v3H24S10 23 10 46s12 22 12 22h7V57s0-12 12-12h19s11 0 11-11V15S73 4 50 4Zm-10 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8Zm30 24v11s0 12-12 12H39s-11 0-11 11v19s-2 11 22 11 18-9 18-9v-9H49v-3h27s14 2 14-21-12-22-12-22h-8Zm-10 40a4 4 0 1 1 0 8 4 4 0 0 1 0-8Z" />
  ),
  // Tarmoq: uchta ulangan tugun
  netbasics: <path d="M38 6h24v22H55v14h25v22h7v30H63V64h7V52H30v12h7v30H13V64h7V42h25V28h-7Z" />,
  // Kubernetes: olti burchak va markaz
  k8s: <path fillRule="evenodd" d="M50 3 91 26v48L50 97 9 74V26Zm0 24a23 23 0 1 0 0 46 23 23 0 0 0 0-46Zm0 13a10 10 0 1 1 0 20 10 10 0 0 1 0-20Z" />,
  // npm: paket qutisi
  npm: <path fillRule="evenodd" d="M6 20h88v60H6Zm14 14v32h18V48h12v18h8V34Zm46 0v32h14V34Z" />,
  osint: <path fillRule="evenodd" d="M42 6a36 36 0 0 1 29 58l23 23-8 8-23-23A36 36 0 1 1 42 6Zm0 12a24 24 0 1 0 0 48 24 24 0 0 0 0-48Z" />,
  webfuzz: <path d="M8 16h84v12H8Zm10 28h64v12H18Zm10 28h44v12H28Z" />,
  hydra: <path d="M50 4c13 0 23 10 23 23v13h9v54H18V40h9V27C27 14 37 4 50 4Zm0 12c-6 0-11 5-11 11v13h22V27c0-6-5-11-11-11Zm-6 42v22h12V58Z" />,
  burp: <path d="M56 3 20 56h22l-6 41 44-60H56Z" />,
  owasp: <path fillRule="evenodd" d="M50 4a46 46 0 1 1 0 92 46 46 0 0 1 0-92Zm-6 20v34h12V24Zm0 42v12h12V66Z" />,
  wazuh: <path d="M6 46h20l10-30 16 56 12-36 8 10h22v10H66l-4-5-12 37-15-52-4 20H6Z" />,
  metasploit: <path d="M50 4 94 90H74L50 42 26 90H6Zm0 58 13 28H37Z" />,
  // Cloud Security
  cloud: (
    <path fillRule="evenodd" d="M72 36c-2-14-13-24-26-24-11 0-21 7-24 17C10 31 2 41 2 53c0 14 11 25 25 25h45c14 0 24-11 24-24 0-11-8-20-24-18Zm-6 14h12l-16 20L46 50h10V36h10v14Z" />
  ),
  // Incident Response
  ir: (
    <path fillRule="evenodd" d="M50 4 8 88h84L50 4Zm0 24 26 48H24l26-48Zm-5 14v16h10V42H45Zm0 22v10h10V64H45Z" />
  ),
  // Network Defense
  netdef: (
    <path fillRule="evenodd" d="M50 4 14 18v26c0 22 14 38 36 48 22-10 36-26 36-48V18L50 4Zm0 12 26 10v18c0 14-8 26-26 34-18-8-26-20-26-34V26l26-10Zm-3 18a12 12 0 1 0 0 24 12 12 0 0 0 0-24Zm0 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8Z" />
  ),
  // Linux Hardening
  mitm: <path d="M6 38h22v24H6zM72 38h22v24H72zM50 24a26 26 0 1 1 0 52 26 26 0 0 1 0-52Zm0 14a8 8 0 0 0-4 15l-2 11h12l-2-11a8 8 0 0 0-4-15Z" fillRule="evenodd" />,
  mitre: <path d="M8 16h24v18H8zM38 16h24v18H38zM68 16h24v18H68zM8 40h24v18H8zM38 40h24v18H38zM8 64h24v18H8z" />,
  ddos: <path fillRule="evenodd" d="M50 6 88 20v26c0 24-16 40-38 48C28 86 12 70 12 46V20L50 6Zm-6 22v30h12V28H44Zm0 38v12h12V66H44Z" />,
  wifi: <path fillRule="evenodd" d="M50 68a8 8 0 1 1 0 16 8 8 0 0 1 0-16Zm0-20c13 0 25 5 34 13l-9 10c-7-6-16-10-25-10s-18 4-25 10l-9-10c9-8 21-13 34-13Zm0-22c20 0 39 8 53 21l-9 10c-12-11-28-17-44-17s-32 6-44 17l-9-10c14-13 33-21 53-21Z" />,
  core: <path fillRule="evenodd" d="M50 4 12 20v28c0 24 16 40 38 48 22-8 38-24 38-48V20L50 4Zm0 24a20 20 0 1 1 0 40 20 20 0 0 1 0-40Zm0 12a8 8 0 1 0 0 16 8 8 0 0 0 0-16Z" />,
  arsenal: (
    <>
      <path d="M38 20h24a8 8 0 0 1 8 8v8h14a6 6 0 0 1 6 6v34a6 6 0 0 1-6 6H16a6 6 0 0 1-6-6V42a6 6 0 0 1 6-6h14v-8a8 8 0 0 1 8-8Zm0 10h24v-2a2 2 0 0 0-2-2H40a2 2 0 0 0-2 2Z" />
      <path d="M10 58h80v6H58v6H42v-6H10Z" />
    </>
  ),
  machine: <path fillRule="evenodd" d="M14 16h72a6 6 0 0 1 6 6v20a6 6 0 0 1-6 6H14a6 6 0 0 1-6-6V22a6 6 0 0 1 6-6Zm8 12v8h8v-8Zm-8 24h72a6 6 0 0 1 6 6v20a6 6 0 0 1-6 6H14a6 6 0 0 1-6-6V58a6 6 0 0 1 6-6Zm8 12v8h8v-8Z" />,
  appsec: (
    <path fillRule="evenodd" d="M50 4 12 20v28c0 24 16 40 38 48 22-8 38-24 38-48V20L50 4Zm0 12 26 11v21c0 16-10 28-26 35-16-7-26-19-26-35V27l26-11Zm-4 22v14H34v10h12v14h10V62h12V52H56V38H46Z" />
  ),
  hardening: (
    <path fillRule="evenodd" d="M50 4 12 20v28c0 24 16 40 38 48 22-8 38-24 38-48V20L50 4Zm0 12 26 11v21c0 16-10 28-26 35-16-7-26-19-26-35V27l26-11Zm-4 22v14H34v10h12v14h10V62h12V52H56V38H46Z" />
  ),
  // SSH: kalit
  ssh: (
    <path fillRule="evenodd" d="M30 14a26 26 0 0 0-8 50.7V88l10 8 10-8v-6l-6-6 6-6V64.7A26 26 0 0 0 30 14Zm0 10a6 6 0 1 1 0 12 6 6 0 0 1 0-12Zm46 4h22v10H76Zm0 20h16v10H76Zm0 20h22v10H76Z" />
  ),
  // Regex belgisi: .* yulduz
  regex: (
    <path fillRule="evenodd" d="M12 70a9 9 0 1 1 0 18 9 9 0 0 1 0-18Zm41-60h14v24l21-12 7 12-21 12 21 12-7 12-21-12v24H53V58L32 70l-7-12 21-12-21-12 7-12 21 12Z" />
  ),
  // Ma'lumotlar bazasi silindri
  sql: (
    <path fillRule="evenodd" d="M50 4c-22 0-38 7-38 16v60c0 9 16 16 38 16s38-7 38-16V20C88 11 72 4 50 4Zm0 8c19 0 30 5 30 8s-11 8-30 8-30-5-30-8 11-8 30-8Zm30 25v14c0 3-11 8-30 8s-30-5-30-8V37c7 4 17 6 30 6s23-2 30-6Zm0 31v12c0 3-11 8-30 8s-30-5-30-8V68c7 4 17 6 30 6s23-2 30-6Z" />
  ),
  // Radar: skaner
  nmap: (
    <path fillRule="evenodd" d="M50 4a46 46 0 1 0 0 92 46 46 0 0 0 0-92Zm0 10a36 36 0 1 1 0 72 36 36 0 0 1 0-72Zm0 14a22 22 0 1 0 0 44 22 22 0 0 0 0-44Zm0 12a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm2 8 30-22-10 34Z" />
  ),
  docker: (
    <path fillRule="evenodd" d="M14 36h14v12H14ZM31 36h14v12H31ZM48 36h14v12H48ZM31 21h14v12H31ZM48 21h14v12H48ZM65 36h14v12H65ZM48 6h14v12H48ZM2 52h82c6 0 11-3 13-9 5 2 6 6 3 11-5 20-24 32-50 32C26 86 8 74 2 52Z" />
  ),
  // Terminal oynasi ichida $_
  bash: (
    <path fillRule="evenodd" d="M12 14h76a8 8 0 0 1 8 8v56a8 8 0 0 1-8 8H12a8 8 0 0 1-8-8V22a8 8 0 0 1 8-8ZM20 30l-5 7 20 14-20 14 5 7 28-21Zm28 34v9h30v-9Z" />
  ),
  // Qiyshiq oyna ichida >_
  powershell: (
    <path fillRule="evenodd" d="M22 14h72a4 4 0 0 1 4 5L82 82a6 6 0 0 1-6 4H6a4 4 0 0 1-4-5l14-63a6 6 0 0 1 6-4ZM32 28l-6 8 22 15-29 20 6 8 40-27v-6ZM48 68v9h26v-9Z" />
  ),
};

export default function OsLogo({ os, className }: { os: OS; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" fill="currentColor" aria-hidden className={`pointer-events-none ${className ?? ''}`}>
      {shapes[os]}
    </svg>
  );
}

/** Butun sahifa orqasida turadigan katta, xira belgi */
export function OsBackdrop({ os, color }: { os: OS; color: string }) {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 flex items-center justify-end overflow-hidden" style={{ color }}>
      <OsLogo os={os} className="mr-[-6vw] size-[min(80vh,70vw)] opacity-[0.07]" />
    </div>
  );
}
