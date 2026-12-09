import { Suspense, lazy, useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';

const HeroCanvas = lazy(() => import('./HeroCanvas'));

export function Hero3D() {
  const [allow3D, setAllow3D] = useState(false);

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const lowMemory = (navigator as { deviceMemory?: number }).deviceMemory !== undefined &&
      ((navigator as { deviceMemory?: number }).deviceMemory ?? 4) <= 2;
    setAllow3D(!reducedMotion && !lowMemory);
  }, []);

  return (
    <section className="relative rounded-3xl overflow-hidden border border-white/10 bg-gradient-to-br from-slate-900 via-indigo-950/50 to-slate-900 p-6 sm:p-8 min-h-[190px] flex items-center justify-between gap-6">
      <div className="relative z-10 max-w-xl space-y-2">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-xs font-medium">
          <Sparkles className="w-3.5 h-3.5" />
          Karnataka &amp; National Hackathons
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
          Build, Compete &amp; Win Across Karnataka
        </h1>
        <p className="text-xs sm:text-sm text-slate-300">
          Discover verified college &amp; national hackathons, get AI-powered recommendations, and never miss a deadline.
        </p>
      </div>

      {allow3D && (
        <div className="hidden sm:flex w-60 h-48 shrink-0 relative z-10 items-center justify-center">
          <Suspense fallback={<div className="w-full h-full rounded-2xl bg-indigo-500/10 animate-pulse" />}>
            <HeroCanvas />
          </Suspense>
        </div>
      )}
    </section>
  );
}
