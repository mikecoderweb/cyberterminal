type Props = { name: string; src: string; size?: number };

export default function Avatar({ name, src, size = 32 }: Props) {
  const style = { width: size, height: size, fontSize: size * 0.45 };
  return src ? (
    <img src={src} alt="" className="shrink-0 rounded-full object-cover" style={style} />
  ) : (
    <span aria-hidden className="flex shrink-0 items-center justify-center rounded-full bg-violet font-bold text-bg uppercase" style={style}>
      {name.slice(0, 1)}
    </span>
  );
}
