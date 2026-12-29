import { useEffect, useState } from 'react';
import { formatSkopjeClock } from '../utils/time';

export function useSkopjeClock() {
  const [clock, setClock] = useState(() => formatSkopjeClock());

  useEffect(() => {
    const interval = window.setInterval(() => {
      setClock(formatSkopjeClock());
    }, 15_000);
    return () => window.clearInterval(interval);
  }, []);

  return clock;
}
