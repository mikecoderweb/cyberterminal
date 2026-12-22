// Chiziqli ikonkalar (24×24): hammasi bir xil qalinlikda, rangni matndan oladi
const paths = {
  learn: 'M4 17l6-5-6-5 M12 19h8',
  book: 'M12 6.5C10 5 7 4.5 3 5v14c4-.5 7 0 9 1.5 2-1.5 5-2 9-1.5V5c-4-.5-7 0-9 1.5z M12 6.5v14',
  bug: 'M8 10a4 4 0 0 1 8 0v5a4 4 0 0 1-8 0z M9.5 6 8 3.5 M14.5 6 16 3.5 M8 12H3 M21 12h-5 M8.5 16.5 4.5 20 M15.5 16.5l4 3.5 M8.5 9 4.5 6 M15.5 9l4-3',
  circle: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z M8.5 12l2.5 2.5 4.5-5',
  chevron: 'M6 9l6 6 6-6',
  bulb: 'M9 18h6 M10 21h4 M12 3a6 6 0 0 0-3.5 10.9c.6.5.9 1.2 1 2.1h5c.1-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z',
  target: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0z',
  live: 'M13 2 4 14h6l-1 8 9-12h-6z',
  quiz: 'M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3 M12 17h.01 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z',
  trophy: 'M8 21h8 M12 17v4 M7 4h10v5a5 5 0 0 1-10 0z M7 6H4v1a3 3 0 0 0 3 3 M17 6h3v1a3 3 0 0 1-3 3',
  shield: 'M12 22s8-3.5 8-10V5l-8-3-8 3v7c0 6.5 8 10 8 10z',
  news: 'M4 4h13v16H6a2 2 0 0 1-2-2z M17 8h3v10a2 2 0 0 1-2 2h-1 M8 8h5 M8 12h5 M8 16h3',
  chart: 'M4 20V10 M10 20V4 M16 20v-7 M22 20H2',
  note: 'M12 20h9 M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z',
  users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0z M22 21v-2a4 4 0 0 0-3-3.9 M16 3.1a4 4 0 0 1 0 7.8',
  settings: 'M4 6h10 M18 6h2 M4 12h4 M12 12h8 M4 18h12 M20 18h0 M16 4v4 M10 10v4 M18 16v4',
  logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4 M16 17l5-5-5-5 M21 12H9',
  more: 'M5 12h.01 M12 12h.01 M19 12h.01',
  sun: 'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0z M12 2v2 M12 20v2 M2 12h2 M20 12h2 M4.9 4.9l1.4 1.4 M17.7 17.7l1.4 1.4 M4.9 19.1l1.4-1.4 M17.7 6.3l1.4-1.4',
  moon: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z',
  flame: 'M12 22c4 0 7-2.700 7-6.500 0-3-1.700-5.200-3.500-7C14 7 13 5 13.500 2c-3 1.500-5.500 4.500-5.500 8-1 -.500-1.800-1.500-2-3C4.700 9 5 11 5 15.500 5 19.300 8 22 12 22z',
  lock: 'M6 11h12v10H6z M8 11V7a4 4 0 0 1 8 0v4',
  check: 'M4 12.500l5 5L20 6.500',
  arrow: 'M5 12h14 M13 6l6 6-6 6',
  back: 'M19 12H5 M11 6l-6 6 6 6',
  search: 'M21 21l-4.300-4.300 M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0z',
  flag: 'M5 22V4 M5 4h13l-3 4.500L18 13H5',
  close: 'M6 6l12 12 M18 6 6 18',
  sound: 'M11 5 6 9H3v6h3l5 4z M15.5 8.5a5 5 0 0 1 0 7 M19 5a10 10 0 0 1 0 14',
  mute: 'M11 5 6 9H3v6h3l5 4z M16 9l6 6 M22 9l-6 6',
} as const;

export type IconName = keyof typeof paths;

export default function Icon({ name, className = 'size-5' }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={name === 'more' ? 3 : 1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden className={`shrink-0 ${className}`}>
      <path d={paths[name]} />
    </svg>
  );
}
