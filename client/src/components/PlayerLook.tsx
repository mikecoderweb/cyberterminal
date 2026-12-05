import { colors, icons, type Look } from '../looks';

export default function PlayerLook({ look, size = 32 }: { look: Look; size?: number }) {
  return (
    <span aria-hidden className="inline-flex shrink-0 items-center justify-center rounded-full border-2" style={{ width: size, height: size, fontSize: size * 0.55, borderColor: colors[look.color], background: `${colors[look.color]}33` }}>
      {icons[look.icon]}
    </span>
  );
}
