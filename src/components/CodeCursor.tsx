import { useEffect, useRef, useState } from 'react';

const SYMBOLS = ['</>', '{}', '=>', '[]', '()'];
const COLORS = [
  'text-cyan-300 border-cyan-400/50',
  'text-indigo-300 border-indigo-400/50',
  'text-emerald-300 border-emerald-400/50',
  'text-amber-300 border-amber-400/50',
  'text-rose-300 border-rose-400/50',
];

interface TrailItem {
  id: number;
  x: number;
  y: number;
  symbol: string;
  colorClass: string;
}

export function CodeCursor() {
  const [trail, setTrail] = useState<TrailItem[]>([]);
  const [enabled, setEnabled] = useState(false);
  const nextId = useRef(0);
  const lastTime = useRef(0);

  useEffect(() => {
    const isTouch = window.matchMedia('(pointer: coarse)').matches;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (isTouch || reducedMotion) return;

    setEnabled(true);

    const onMove = (e: MouseEvent) => {
      const now = Date.now();
      if (now - lastTime.current < 45) return;
      lastTime.current = now;

      const id = nextId.current++;
      const symbol = SYMBOLS[id % SYMBOLS.length];
      const colorClass = COLORS[id % COLORS.length];
      setTrail((prev) => [...prev.slice(-7), { id, x: e.clientX, y: e.clientY, symbol, colorClass }]);

      setTimeout(() => {
        setTrail((prev) => prev.filter((item) => item.id !== id));
      }, 450);
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMove);
  }, []);

  if (!enabled) return null;

  return (
    <div className="fixed inset-0 pointer-events-none z-[9999] overflow-hidden select-none">
      {trail.map((item, idx) => (
        <span
          key={item.id}
          className={`fixed top-0 left-0 -translate-x-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded-full bg-slate-950/75 backdrop-blur border text-[10px] font-mono font-bold shadow-md transition-all duration-300 ${item.colorClass}`}
          style={{
            transform: `translate3d(${item.x}px, ${item.y}px, 0) scale(${0.7 + (idx / trail.length) * 0.35})`,
            opacity: (idx + 1) / trail.length,
          }}
        >
          {item.symbol}
        </span>
      ))}
    </div>
  );
}
