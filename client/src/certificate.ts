const encoder = new TextEncoder();

/**
 * Bitta sahifali PDF: sahifa to'liq JPEG rasm bilan to'ldiriladi. Kutubxona kerak emas.
 * `page` — sahifa o'lchami (pt); rasm piksellari undan katta bo'lishi mumkin (aniqroq chiqadi)
 */
export function pdfFromJpeg(jpeg: Uint8Array, width: number, height: number, page: [number, number] = [width, height]): Uint8Array {
  const parts: Uint8Array[] = [];
  const offsets: number[] = [];
  let length = 0;
  const push = (data: Uint8Array | string) => {
    const bytes = typeof data === 'string' ? encoder.encode(data) : data;
    parts.push(bytes);
    length += bytes.length;
  };
  const begin = (n: number) => {
    offsets[n] = length;
    push(`${n} 0 obj\n`);
  };

  const [pw, ph] = page;
  const content = `q ${pw} 0 0 ${ph} 0 0 cm /Im0 Do Q`;
  push('%PDF-1.4\n');
  begin(1);
  push('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  begin(2);
  push('<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');
  begin(3);
  push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`);
  begin(4);
  push(`<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`);
  push(jpeg);
  push('\nendstream\nendobj\n');
  begin(5);
  push(`<< /Length ${content.length} >>\nstream\n${content}\nendstream\nendobj\n`);

  const xref = length;
  push(`xref\n0 6\n0000000000 65535 f \n`);
  for (let n = 1; n <= 5; n++) push(`${String(offsets[n]).padStart(10, '0')} 00000 n \n`);
  push(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);

  const out = new Uint8Array(length);
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

export type CertificateText = {
  title: string;
  presented: string;
  name: string;
  reached: string;
  rank: string;
  /** Erishilgan daraja ko'nikmalari: vergul bilan ajratilgan matn, teg qilib chiziladi */
  skills: string;
  /** Daraja tartibi (0 dan) va barcha daraja nomlari (zina uchun) */
  rankIndex: number;
  ladder: string[];
  /** Yo'nalish sertifikati: zinadagi joriy bosqich va medal belgisi (berilmasa daraja ishlatiladi) */
  current?: number;
  medal?: string;
  xp: string;
  /** Uchta ko'rsatkich kartasi */
  stats: { label: string; value: string }[];
  dateLabel: string;
  date: string;
  /** Berilsa, sertifikat raqami faqat şundan hisoblanadi: ism, til yoki sana özgarsa ham raqam özgarmaydi */
  seed?: string;
  siteLabel: string;
  site: string;
  /** QR kod ochadigan havola va uning tagidagi yozuv */
  qr: string;
  qrLabel: string;
  /** Namuna belgisi: berilsa, kartochka ustiga bu yozuv xira qilib tushiriladi */
  sample?: string;
};

// Mantiqiy o'lcham (A4 albom nisbati); rasm SCALE barobar aniqroq chiziladi
const W = 1600;
const H = 1131;
const SCALE = 2;
const PREVIEW_SCALE = 0.4;
const INK = '#101828';
const MUTED = '#667085';
const BORDER = '#e6e9f2';
const MONO = '"JetBrains Mono", ui-monospace, "SF Mono", Menlo, monospace';
const SANS = 'Inter, system-ui, -apple-system, "Segoe UI", Helvetica, Arial, sans-serif';
const SERIF = 'Georgia, "Times New Roman", "Noto Serif", serif';
/** Har daraja o'z rang juftiga ega: [yorqin, to'q] */
export const RANK_COLORS: [string, string][] = [
  ['#34d399', '#0f7b5f'],
  ['#22d3ee', '#0b6a96'],
  ['#6b95ff', '#2a3fb5'],
  ['#b18cff', '#5b2fb8'],
  ['#ffb04d', '#d9480f'],
  ['#ff5d6c', '#8a0f22'],
];
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];

type G = CanvasRenderingContext2D;
type Pair = [string, string];

/** Harflar orasini ochib yozadi (brauzer qo'llasa) */
function spaced(g: G, text: string, x: number, y: number, spacing: number) {
  const context = g as G & { letterSpacing?: string };
  if ('letterSpacing' in context) context.letterSpacing = `${spacing}px`;
  const shift = g.textAlign === 'center' ? spacing / 2 : g.textAlign === 'right' ? spacing : 0;
  g.fillText(text, x + shift, y);
  if ('letterSpacing' in context) context.letterSpacing = '0px';
}

/** Ma'lumotlardan hosil bo'ladigan qisqa raqam: bir xil natija — bir xil raqam */
function serial(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  const hex = (h >>> 0).toString(16).toUpperCase().padStart(8, '0');
  return `CT-${hex.slice(0, 4)}-${hex.slice(4)}`;
}

const diagonal = (g: G, x: number, y: number, size: number, [light, dark]: Pair) => {
  const gradient = g.createLinearGradient(x, y, x + size, y + size);
  gradient.addColorStop(0, light);
  gradient.addColorStop(1, dark);
  return gradient;
};

const horizontal = (g: G, x: number, width: number, [light, dark]: Pair) => {
  const gradient = g.createLinearGradient(x, 0, x + width, 0);
  gradient.addColorStop(0, light);
  gradient.addColorStop(1, dark);
  return gradient;
};

function glow(g: G, x: number, y: number, r: number, color: string) {
  const gradient = g.createRadialGradient(x, y, 0, x, y, r);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, 'transparent');
  g.fillStyle = gradient;
  g.fillRect(0, 0, W, H);
}

const CARD = { x: 40, y: 40, w: W - 80, h: H - 80, r: 44 };
const LEFT = 116;
const RIGHT = W - 116;
const MEDAL = { x: 1262, y: 392 };

function scene(g: G, colors: Pair) {
  const [light, dark] = colors;
  const base = g.createLinearGradient(0, 0, W, H);
  base.addColorStop(0, '#f5f7fc');
  base.addColorStop(1, '#e8ecf6');
  g.fillStyle = base;
  g.fillRect(0, 0, W, H);
  glow(g, 1380, 80, 640, `${light}55`);
  glow(g, 120, 1080, 620, `${dark}30`);

  // Kartochka
  g.save();
  g.shadowColor = 'rgba(16,24,40,0.20)';
  g.shadowBlur = 60;
  g.shadowOffsetY = 22;
  g.fillStyle = '#fff';
  g.beginPath();
  g.roundRect(CARD.x, CARD.y, CARD.w, CARD.h, CARD.r);
  g.fill();
  g.restore();

  g.save();
  g.beginPath();
  g.roundRect(CARD.x, CARD.y, CARD.w, CARD.h, CARD.r);
  g.clip();
  // Medal atrofidagi halqalar va yengil rangli bulut
  glow(g, MEDAL.x, MEDAL.y, 560, `${light}38`);
  g.strokeStyle = `${dark}14`;
  g.lineWidth = 2;
  for (let r = 250; r < 900; r += 56) {
    g.beginPath();
    g.arc(MEDAL.x, MEDAL.y, r, 0, Math.PI * 2);
    g.stroke();
  }
  // Pastki chap burchakda nuqtali bezak
  g.fillStyle = `${dark}22`;
  for (let x = 0; x < 9; x++) for (let y = 0; y < 5; y++) g.fillRect(CARD.x + 40 + x * 22, CARD.y + CARD.h - 40 - y * 22, 3, 3);
  g.restore();

  // Kartochka chegarasi: nozik gradient
  g.strokeStyle = diagonal(g, 0, 0, W, colors);
  g.globalAlpha = 0.5;
  g.lineWidth = 2;
  g.beginPath();
  g.roundRect(CARD.x, CARD.y, CARD.w, CARD.h, CARD.r);
  g.stroke();
  g.globalAlpha = 1;
}

function header(g: G, colors: Pair, id: string) {
  g.fillStyle = diagonal(g, LEFT, 92, 60, colors);
  g.beginPath();
  g.roundRect(LEFT, 92, 60, 60, 16);
  g.fill();
  g.fillStyle = '#fff';
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  g.font = `700 30px ${MONO}`;
  g.fillText('>_', LEFT + 30, 131);

  g.textAlign = 'left';
  g.font = `700 32px ${MONO}`;
  g.fillStyle = INK;
  g.fillText('Cyber', LEFT + 80, 132);
  const width = g.measureText('Cyber').width;
  g.fillStyle = colors[1];
  g.fillText('Terminal', LEFT + 80 + width, 132);

  g.textAlign = 'right';
  g.fillStyle = MUTED;
  g.font = `500 13px ${MONO}`;
  spaced(g, 'ID', RIGHT, 112, 5);
  g.fillStyle = INK;
  g.font = `600 24px ${MONO}`;
  spaced(g, id, RIGHT, 142, 2);
}

function medal(g: G, [light, dark]: Pair, numeral: string) {
  const { x: cx, y: cy } = MEDAL;

  // Tasma (medal orqasida)
  for (const side of [-1, 1]) {
    g.save();
    g.shadowColor = 'rgba(16,24,40,0.25)';
    g.shadowBlur = 16;
    g.shadowOffsetY = 6;
    g.fillStyle = side < 0 ? dark : light;
    g.beginPath();
    g.moveTo(cx + side * 24, cy + 110);
    g.lineTo(cx + side * 100, cy + 138);
    g.lineTo(cx + side * 132, cy + 306);
    g.lineTo(cx + side * 88, cy + 272);
    g.lineTo(cx + side * 44, cy + 312);
    g.closePath();
    g.fill();
    g.restore();
  }

  // Yulduzsimon tashqi chet
  g.save();
  g.shadowColor = `${dark}66`;
  g.shadowBlur = 36;
  g.shadowOffsetY = 14;
  g.fillStyle = diagonal(g, cx - 180, cy - 180, 360, [light, dark]);
  g.beginPath();
  const points = 32;
  for (let i = 0; i < points * 2; i++) {
    const radius = i % 2 ? 160 : 182;
    const angle = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const px = cx + radius * Math.cos(angle);
    const py = cy + radius * Math.sin(angle);
    if (i) g.lineTo(px, py);
    else g.moveTo(px, py);
  }
  g.closePath();
  g.fill();
  g.restore();

  // Oq halqa va ichki disk
  g.fillStyle = '#fff';
  g.beginPath();
  g.arc(cx, cy, 142, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = diagonal(g, cx - 124, cy - 124, 248, [dark, light]);
  g.beginPath();
  g.arc(cx, cy, 126, 0, Math.PI * 2);
  g.fill();

  // Yaltiroq: diskning yuqori qismida oq nur
  g.save();
  g.beginPath();
  g.arc(cx, cy, 126, 0, Math.PI * 2);
  g.clip();
  const gloss = g.createLinearGradient(cx, cy - 126, cx, cy + 30);
  gloss.addColorStop(0, 'rgba(255,255,255,0.38)');
  gloss.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gloss;
  g.beginPath();
  g.ellipse(cx, cy - 58, 150, 92, 0, 0, Math.PI * 2);
  g.fill();
  g.restore();

  g.strokeStyle = 'rgba(255,255,255,0.65)';
  g.lineWidth = 2;
  g.setLineDash([2, 9]);
  g.lineCap = 'round';
  g.beginPath();
  g.arc(cx, cy, 108, 0, Math.PI * 2);
  g.stroke();
  g.setLineDash([]);

  g.save();
  g.shadowColor = 'rgba(0,0,0,0.3)';
  g.shadowBlur = 10;
  g.shadowOffsetY = 4;
  g.fillStyle = '#fff';
  g.textAlign = 'center';
  g.font = `700 ${numeral.length > 2 ? 78 : 112}px ${SERIF}`;
  g.fillText(numeral, cx, cy + (numeral.length > 2 ? 28 : 40));
  g.restore();
}

function identity(g: G, text: CertificateText, colors: Pair) {
  const [light, dark] = colors;
  g.textAlign = 'left';
  g.textBaseline = 'alphabetic';

  // Sarlavha: kichik chiziq + ochiq harflar
  g.fillStyle = horizontal(g, LEFT, 60, colors);
  g.beginPath();
  g.roundRect(LEFT, 248, 56, 6, 3);
  g.fill();
  g.fillStyle = dark;
  g.font = `800 30px ${SANS}`;
  spaced(g, text.title, LEFT + 78, 260, 12);

  g.fillStyle = MUTED;
  g.font = `400 28px ${SANS}`;
  g.fillText(text.presented, LEFT, 330);

  let size = 108;
  g.font = `800 ${size}px ${SANS}`;
  while (g.measureText(text.name).width > 900 && size > 40) {
    size -= 4;
    g.font = `800 ${size}px ${SANS}`;
  }
  const nameY = 346 + size * 0.86;
  g.fillStyle = INK;
  g.fillText(text.name, LEFT, nameY);
  const width = Math.min(g.measureText(text.name).width, 900);

  g.fillStyle = BORDER;
  g.fillRect(LEFT, nameY + 30, Math.max(width, 380), 2);
  g.fillStyle = horizontal(g, LEFT, 180, colors);
  g.beginPath();
  g.roundRect(LEFT, nameY + 28, 180, 6, 3);
  g.fill();

  const reachedY = nameY + 92;
  g.fillStyle = MUTED;
  g.font = `400 27px ${SANS}`;
  g.fillText(text.reached, LEFT, reachedY);

  const rankY = reachedY + 92;
  g.font = `800 80px ${SANS}`;
  g.fillStyle = horizontal(g, LEFT, Math.max(g.measureText(text.rank).width, 300), [light, dark]);
  g.fillText(text.rank, LEFT, rankY);
  return rankY;
}

/** Ko'nikmalar: ranglangan tuxumsimon teglar, sig'masa keyingi qatorga o'tadi */
function chips(g: G, skills: string, [light, dark]: Pair, top: number) {
  const items = skills.split(/,\s*|\s+(?:va|and|и)\s+/i).map((item) => item.trim()).filter(Boolean).map((item) => item.charAt(0).toUpperCase() + item.slice(1)).slice(0, 6);
  g.font = `600 22px ${SANS}`;
  g.textAlign = 'left';
  let x = LEFT;
  let y = top;
  for (const item of items) {
    const width = g.measureText(item).width + 40;
    if (x + width > 1040) {
      x = LEFT;
      y += 56;
    }
    g.fillStyle = `${light}2e`;
    g.beginPath();
    g.roundRect(x, y, width, 42, 21);
    g.fill();
    g.strokeStyle = `${dark}44`;
    g.lineWidth = 1.5;
    g.stroke();
    g.fillStyle = dark;
    g.fillText(item, x + 20, y + 28);
    x += width + 12;
  }
}

/** Darajalar yo'li: erishilganlari rangli chiziq bilan ulangan */
function stepper(g: G, names: string[], current: number) {
  const y = 776;
  const x = (i: number) => LEFT + 24 + (i * (RIGHT - LEFT - 48)) / (names.length - 1);

  g.lineCap = 'round';
  g.strokeStyle = '#e4e7ef';
  g.lineWidth = 6;
  g.beginPath();
  g.moveTo(x(0), y);
  g.lineTo(x(names.length - 1), y);
  g.stroke();

  if (current > 0) {
    const line = g.createLinearGradient(x(0), 0, x(current), 0);
    for (let i = 0; i <= current; i++) line.addColorStop(i / current, RANK_COLORS[i % RANK_COLORS.length][1]);
    g.strokeStyle = line;
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(x(0), y);
    g.lineTo(x(current), y);
    g.stroke();
  }

  names.forEach((name, i) => {
    const color = RANK_COLORS[i % RANK_COLORS.length];
    const here = i === current;
    const reached = i <= current;
    if (here) {
      g.fillStyle = `${color[0]}40`;
      g.beginPath();
      g.arc(x(i), y, 34, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = reached ? color[1] : '#fff';
    g.beginPath();
    g.arc(x(i), y, here ? 23 : 16, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = reached ? '#fff' : '#cfd4e1';
    g.lineWidth = here ? 4 : 3;
    g.stroke();
    g.textAlign = 'center';
    g.fillStyle = reached ? '#fff' : '#98a2b3';
    g.font = `700 ${here ? 18 : 13}px ${SANS}`;
    g.fillText(ROMAN[i] ?? String(i + 1), x(i), y + (here ? 6.5 : 4.8));

    g.fillStyle = here ? color[1] : reached ? '#475467' : '#98a2b3';
    g.font = `${here ? 800 : 500} ${here ? 21 : 18}px ${SANS}`;
    const half = g.measureText(name).width / 2;
    g.fillText(name, Math.min(Math.max(x(i), LEFT + half), RIGHT - half), y + 62);
  });
}

function statCards(g: G, stats: CertificateText['stats'], [light, dark]: Pair) {
  const width = 248;
  const gap = 18;
  stats.slice(0, 3).forEach((stat, i) => {
    const x = LEFT + i * (width + gap);
    const y = 892;
    g.save();
    g.shadowColor = 'rgba(16,24,40,0.10)';
    g.shadowBlur = 24;
    g.shadowOffsetY = 8;
    g.fillStyle = '#fff';
    g.beginPath();
    g.roundRect(x, y, width, 124, 22);
    g.fill();
    g.restore();
    g.strokeStyle = BORDER;
    g.lineWidth = 1.5;
    g.beginPath();
    g.roundRect(x, y, width, 124, 22);
    g.stroke();

    g.fillStyle = horizontal(g, x, 40, [light, dark]);
    g.beginPath();
    g.roundRect(x + 24, y + 26, 28, 5, 2.5);
    g.fill();
    g.textAlign = 'left';
    g.fillStyle = MUTED;
    g.font = `500 13px ${MONO}`;
    spaced(g, stat.label.toUpperCase(), x + 24, y + 56, 4);
    let size = 52;
    g.font = `800 ${size}px ${SANS}`;
    while (g.measureText(stat.value).width > width - 48 && size > 24) {
      size -= 4;
      g.font = `800 ${size}px ${SANS}`;
    }
    g.fillStyle = INK;
    g.fillText(stat.value, x + 24, y + 106);
  });
}

function facts(g: G, text: CertificateText) {
  const x = 924;
  g.textAlign = 'left';
  const label = (value: string, y: number) => {
    g.fillStyle = MUTED;
    g.font = `500 13px ${MONO}`;
    spaced(g, value, x, y, 5);
  };
  const value = (v: string, y: number) => {
    g.fillStyle = INK;
    g.font = `600 22px ${MONO}`;
    g.fillText(v, x, y);
  };
  label(text.dateLabel, 926);
  value(text.date, 958);
  label(text.siteLabel, 996);
  value(text.site, 1028);
}

async function qrBlock(g: G, url: string, caption: string, [light, dark]: Pair) {
  const { default: QRCode } = await import('qrcode');
  const code = document.createElement('canvas');
  await QRCode.toCanvas(code, url, { width: 320, margin: 0, errorCorrectionLevel: 'M', color: { dark: INK, light: '#ffffff' } });
  const size = 148;
  const x = RIGHT - size;
  const y = 876;
  g.save();
  g.shadowColor = 'rgba(16,24,40,0.12)';
  g.shadowBlur = 24;
  g.shadowOffsetY = 8;
  g.fillStyle = '#fff';
  g.beginPath();
  g.roundRect(x - 14, y - 14, size + 28, size + 28, 22);
  g.fill();
  g.restore();
  g.strokeStyle = horizontal(g, x, size, [light, dark]);
  g.lineWidth = 2.5;
  g.beginPath();
  g.roundRect(x - 14, y - 14, size + 28, size + 28, 22);
  g.stroke();
  g.drawImage(code, x, y, size, size);

  g.textAlign = 'center';
  g.fillStyle = MUTED;
  g.font = `500 13px ${MONO}`;
  spaced(g, caption.toUpperCase(), x + size / 2, y + size + 48, 4);
}

/** "NAMUNA" yozuvi: kartochka bo'ylab qiyshiq, xira */
function stamp(g: G, label: string) {
  g.save();
  g.translate(W / 2, H / 2 + 20);
  g.rotate(-0.28);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `800 210px ${SANS}`;
  g.lineWidth = 6;
  g.strokeStyle = 'rgba(16,24,40,0.16)';
  g.fillStyle = 'rgba(16,24,40,0.07)';
  const context = g as G & { letterSpacing?: string };
  if ('letterSpacing' in context) context.letterSpacing = '24px';
  g.strokeText(label, 0, 0);
  g.fillText(label, 0, 0);
  g.restore();
}

let fontsReady: Promise<unknown> | undefined;
const loadFonts = () =>
  (fontsReady ??= Promise.all(['500', '600', '700'].map((weight) => document.fonts.load(`${weight} 32px "JetBrains Mono"`))).catch(() => undefined));

async function render(text: CertificateText, scale: number): Promise<HTMLCanvasElement> {
  // Shrift yuklanmagan bo'lsa canvas zaxira shriftni chizib yuboradi
  await loadFonts();

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(W * scale);
  canvas.height = Math.round(H * scale);
  const g = canvas.getContext('2d')!;
  g.scale(scale, scale);
  const index = Math.min(text.rankIndex, RANK_COLORS.length - 1);
  const colors = RANK_COLORS[index];

  scene(g, colors);
  header(g, colors, serial(text.seed ?? `${text.name}|${text.rank}|${text.xp}|${text.date}`));
  medal(g, colors, text.medal ?? ROMAN[index]);
  const rankY = identity(g, text, colors);
  chips(g, text.skills, colors, rankY + 30);
  stepper(g, text.ladder, Math.min(text.current ?? index, text.ladder.length - 1));
  statCards(g, text.stats, colors);
  facts(g, text);
  await qrBlock(g, text.qr, text.qrLabel, colors);
  if (text.sample) stamp(g, text.sample);
  return canvas;
}

/** Sertifikatni canvas'ga chizib, PDF baytlarini qaytaradi */
export async function makeCertificate(text: CertificateText): Promise<Uint8Array> {
  const canvas = await render(text, SCALE);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.95));
  if (!blob) throw new Error('canvas');
  // A4 albom: 842 x 595 pt
  return pdfFromJpeg(new Uint8Array(await blob.arrayBuffer()), canvas.width, canvas.height, [842, 595]);
}

/** Ekranda ko'rsatish uchun kichik rasm (data URL). `width` — piksel */
export async function certificatePreview(text: CertificateText, width = W * PREVIEW_SCALE): Promise<string> {
  return (await render(text, width / W)).toDataURL('image/jpeg', 0.88);
}

/** Story uçun 1080x1920 rasm: sarlavha, sertifikat va sayt manzili (muhim qismi o'rtada) */
export async function certificateStory(text: CertificateText, headline: string): Promise<Blob> {
  const card = await render(text, 1);
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#0b101c';
  g.fillRect(0, 0, 1080, 1920);
  g.textAlign = 'center';
  g.fillStyle = '#9fef00';
  g.font = '700 64px "JetBrains Mono", monospace';
  g.fillText(headline, 540, 520, 980);
  const width = 1000;
  const height = (card.height / card.width) * width;
  g.drawImage(card, 40, 620, width, height);
  g.fillStyle = '#e8eef7';
  g.font = '600 44px "JetBrains Mono", monospace';
  g.fillText(text.site, 540, 620 + height + 120);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('canvas');
  return blob;
}

/** Telefonda ulaşiş oynasi (Instagram → Story), boşqa joyda fayl bölib yuklanadi */
export async function shareImage(blob: Blob, filename: string) {
  const files = [new File([blob], filename, { type: 'image/png' })];
  if (navigator.canShare?.({ files })) {
    try {
      await navigator.share({ files });
      return;
    } catch (error) {
      if ((error as Error).name === 'AbortError') return;
    }
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadPdf(bytes: Uint8Array, filename: string) {
  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'application/pdf' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
