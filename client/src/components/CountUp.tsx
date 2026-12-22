import { animate, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';

/** Son noldan o'z qiymatigacha sanab chiqadi */
export default function CountUp({ value }: { value: number }) {
  const still = useReducedMotion();
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (still) return setShown(value);
    const run = animate(0, value, { duration: 0.9, ease: 'easeOut', onUpdate: (v) => setShown(Math.round(v)) });
    return () => run.stop();
  }, [value, still]);
  return <>{shown}</>;
}
