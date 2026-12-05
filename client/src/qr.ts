import QRCode from 'qrcode';

// Skanerlar o'qiy olishi uchun nuqtalar doim to'q, fon doim och rangda
export const themes = {
  matrix: { dark: '#04381f', light: '#eafff2', accent: '#39ff88' },
  cyber: { dark: '#0a2a52', light: '#eaf8ff', accent: '#38e1ff' },
  violet: { dark: '#2e1065', light: '#f4f0ff', accent: '#a78bfa' },
  alert: { dark: '#5b0a12', light: '#fff1f1', accent: '#ff5a6a' },
  classic: { dark: '#000000', light: '#ffffff', accent: '#e6edf7' },
} as const;
export type Theme = keyof typeof themes;

/** 24x24 chizmalar: markazdagi kiberxavfsizlik belgisi */
export const icons = {
  shield: 'M12 2 4 5v6c0 5 3.4 9 8 11 4.6-2 8-6 8-11V5l-8-3Zm-1.2 13.6-3.4-3.4 1.6-1.6 1.8 1.8 4.4-4.4 1.6 1.6-6 6Z',
  lock: 'M7 10V8a5 5 0 0 1 10 0v2h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1h1Zm2 0h6V8a3 3 0 0 0-6 0v2Zm3 3a1.7 1.7 0 0 0-.9 3.1V18h1.8v-1.9A1.7 1.7 0 0 0 12 13Z',
  terminal: 'M3 4h18a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Zm2.3 5 3 3-3 3 1.4 1.4L11.1 12 6.7 7.6 5.3 9ZM12 15v2h6v-2h-6Z',
  bug: 'M9 3 7.6 4.4l1.5 1.5A5 5 0 0 0 7.6 8H4v2h3.1v2H4v2h3.1a5 5 0 0 0 .4 2H4.8L3 19.5 4.5 21l1.4-1.8h2.8a5 5 0 0 0 6.6 0h2.8L19.5 21l1.5-1.5-1.8-3.5h-2.7a5 5 0 0 0 .4-2H20v-2h-3.1v-2H20V8h-3.6a5 5 0 0 0-1.5-2.1l1.5-1.5L15 3l-2 2.1h-2L9 3Z',
} as const;
export type Icon = keyof typeof icons | 'photo';

const load = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });

/** Ramka, QR, markazdagi belgi va @nom bilan tayyor PNG */
export async function drawQr(url: string, username: string, theme: Theme, icon: Icon, avatar: string): Promise<string> {
  const { dark, light, accent } = themes[theme];
  const canvas = document.createElement('canvas');
  canvas.width = 560;
  canvas.height = 660;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#070b14';
  ctx.fillRect(0, 0, 560, 660);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  // To'rtta burchak qavsi
  for (const [x, y, dx, dy] of [[16, 16, 1, 1], [544, 16, -1, 1], [16, 644, 1, -1], [544, 644, -1, -1]]) {
    ctx.beginPath();
    ctx.moveTo(x, y + 60 * dy);
    ctx.lineTo(x, y);
    ctx.lineTo(x + 60 * dx, y);
    ctx.stroke();
  }

  // Markaz yopilgani uchun xatoni tuzatish darajasi eng yuqori (H)
  const code = document.createElement('canvas');
  await QRCode.toCanvas(code, url, { width: 480, margin: 3, errorCorrectionLevel: 'H', color: { dark, light } });
  ctx.drawImage(code, 40, 40, 480, 480);

  const center = 280;
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.arc(center, center, 56, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.arc(center, center, 48, 0, Math.PI * 2);
  ctx.clip();
  if (icon === 'photo' && avatar) {
    ctx.drawImage(await load(avatar), center - 48, center - 48, 96, 96);
  } else {
    ctx.fillStyle = dark;
    ctx.fillRect(center - 48, center - 48, 96, 96);
    ctx.translate(center - 30, center - 30);
    ctx.scale(2.5, 2.5);
    ctx.fillStyle = theme === 'classic' ? '#ffffff' : accent;
    ctx.fill(new Path2D(icons[icon === 'photo' ? 'shield' : icon]), 'evenodd');
  }
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.fillStyle = accent;
  ctx.font = 'bold 34px "JetBrains Mono", monospace';
  ctx.fillText(`@${username}`, center, 575);
  ctx.fillStyle = '#8c9ab5';
  ctx.font = '20px "JetBrains Mono", monospace';
  ctx.fillText('>_ CyberTerminal', center, 615);
  return canvas.toDataURL('image/png');
}
