import { Link } from 'react-router-dom';
import { Code2 } from 'lucide-react';

export function Footer() {
  return (
    <footer className="hidden sm:block border-t border-white/10 bg-slate-950/90 text-slate-400 mt-12">
      <div className="max-w-6xl mx-auto px-4 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-2 text-slate-200 font-semibold">
          <Code2 className="w-4 h-4 text-indigo-400" />
          <span>HackFinder Karnataka</span>
        </div>
        <div className="flex items-center gap-5">
          <Link to="/" className="hover:text-white transition">Explore</Link>
          <Link to="/saved" className="hover:text-white transition">Saved</Link>
          <Link to="/profile" className="hover:text-white transition">Profile</Link>
        </div>
        <p className="text-slate-500 text-center sm:text-right">
          Built for Karnataka &amp; Indian college students.
        </p>
      </div>
    </footer>
  );
}
