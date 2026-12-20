// Yulduzli xarita: tugunlar chiziqlar bilan bog'langan (tarmoq xaritasiga o'xshaydi). Faqat bezak.
const STARS: [number, number, number][] = [[298, 92, 1.2], [82, 277, 1.5], [521, 457, 1.5], [80, 64, 2], [835, 323, 2.6], [361, 489, 1.2], [499, 84, 2], [285, 412, 1.5], [182, 67, 1.2], [505, 317, 2], [605, 225, 1.5], [175, 394, 1.2], [773, 370, 1.5], [699, 413, 1.5], [618, 305, 2.6], [705, 53, 1.2], [832, 248, 1.2], [72, 357, 2.6], [874, 415, 1.5], [636, 446, 1.5], [131, 139, 2], [163, 213, 1.5], [763, 154, 2], [586, 26, 2.6], [544, 173, 1.5], [66, 452, 2.6], [357, 212, 1.2], [434, 212, 1.5], [619, 145, 1.5], [212, 280, 2.6]];
const LINKS: [number, number, number, number][] = [[544, 173, 434, 212], [357, 212, 434, 212], [499, 84, 544, 173], [835, 323, 773, 370], [773, 370, 699, 413], [361, 489, 285, 412], [605, 225, 619, 145], [835, 323, 874, 415], [505, 317, 618, 305], [298, 92, 182, 67], [521, 457, 361, 489], [175, 394, 72, 357], [298, 92, 357, 212], [605, 225, 544, 173], [82, 277, 163, 213], [175, 394, 212, 280], [705, 53, 586, 26], [832, 248, 763, 154], [499, 84, 586, 26], [773, 370, 874, 415], [605, 225, 618, 305], [182, 67, 131, 139], [521, 457, 636, 446], [82, 277, 72, 357], [699, 413, 636, 446], [175, 394, 66, 452], [544, 173, 619, 145], [705, 53, 763, 154], [131, 139, 163, 213], [80, 64, 182, 67], [835, 323, 832, 248], [163, 213, 212, 280], [80, 64, 131, 139], [521, 457, 505, 317], [72, 357, 66, 452], [505, 317, 434, 212], [285, 412, 175, 394]];

const NAMES: [number, number, string][] = [[0, 0, 'α'], [1, 0, 'β'], [2, 0, 'γ'], [3, 0, 'δ']];

export default function SkyMap() {
  // Eng yorqin to'rt yulduz yunoncha harf bilan belgilanadi (haqiqiy xaritalardagidek)
  const bright = STARS.map((s, i) => [s, i] as const).filter(([s]) => s[2] >= 2).slice(0, NAMES.length);
  return (
    <svg aria-hidden viewBox="250 -135 780 790" preserveAspectRatio="xMidYMid meet" className="sky-map pointer-events-none absolute top-1/2 right-[3rem] -z-10 hidden h-[54rem] -translate-y-1/2 text-neon xl:block">
      {/* Osmon sferasi: bo'laklangan halqa (graduslar), ichki doiralar, ekliptika va markaziy kesishma */}
      <g fill="none" stroke="currentColor">
        <circle cx="640" cy="260" r="392" strokeOpacity="0.32" strokeWidth="6" strokeDasharray="1 7.6" />
        <circle cx="640" cy="260" r="384" strokeOpacity="0.2" />
        <circle cx="640" cy="260" r="290" strokeOpacity="0.16" />
        <circle cx="640" cy="260" r="190" strokeOpacity="0.16" />
        <circle cx="640" cy="260" r="90" strokeOpacity="0.2" strokeDasharray="3 5" />
        <ellipse cx="640" cy="260" rx="384" ry="120" strokeOpacity="0.2" transform="rotate(-23 640 260)" strokeDasharray="10 6" />
        <path d="M640 -130V650M250 260H1030" strokeOpacity="0.14" />
      </g>
      <g stroke="currentColor" strokeOpacity="0.2" strokeWidth="1">
        {LINKS.map(([x1, y1, x2, y2]) => <line key={`${x1}${y1}${x2}${y2}`} x1={x1} y1={y1} x2={x2} y2={y2} />)}
      </g>
      <g fill="currentColor">
        {STARS.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r + 0.4} className="star" style={{ animationDelay: `${(i * 0.37) % 4}s`, opacity: r > 2 ? 1 : 0.6 }} />)}
      </g>
      <g fill="none" stroke="currentColor" strokeOpacity="0.5">
        {bright.map(([[x, y, r]], i) => <circle key={i} cx={x} cy={y} r={r + 5} />)}
      </g>
      <g fill="currentColor" fillOpacity="0.6" className="font-mono" fontSize="10">
        {bright.map(([[x, y, r], i2], i) => <text key={i2} x={x + r + 9} y={y - r - 5}>{NAMES[i][2]}</text>)}
        <text x="654" y="252">RA 14h 15m</text>
        <text x="654" y="276">DEC +19° 10′</text>
        <text x="520" y="494" fillOpacity="0.4">EKLIPTIKA</text>
      </g>
    </svg>
  );
}
