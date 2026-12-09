import { Link } from 'react-router-dom';
import { Bookmark, Calendar, MapPin, Trophy } from 'lucide-react';
import type { Hackathon } from '../types/database';

interface HackathonCardProps {
  hackathon: Hackathon;
  isBookmarked: boolean;
  onToggleBookmark: (id: string) => void;
}

export function getDaysLeft(deadline: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(deadline);
  target.setHours(0, 0, 0, 0);
  return Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function HackathonCard({ hackathon, isBookmarked, onToggleBookmark }: HackathonCardProps) {
  const daysLeft = getDaysLeft(hackathon.registration_deadline);

  return (
    <div className="group rounded-2xl bg-slate-900/70 backdrop-blur-xl border border-white/10 overflow-hidden hover:border-indigo-500/40 transition-all duration-300 flex flex-col">
      <Link to={`/hackathon/${hackathon.id}`} className="block relative h-40 bg-slate-800 overflow-hidden">
        {hackathon.poster_url ? (
          <img
            src={hackathon.poster_url}
            alt={hackathon.title}
            className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-indigo-900/60 via-slate-900 to-cyan-900/60 flex items-center justify-center p-4 text-center">
            <span className="text-sm font-semibold text-indigo-200/80 line-clamp-2">{hackathon.college_or_company}</span>
          </div>
        )}
        <div className="absolute top-3 left-3 flex gap-1.5">
          <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-950/80 backdrop-blur text-indigo-300 border border-white/10">
            {hackathon.mode.toUpperCase()}
          </span>
          <span
            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold backdrop-blur border border-white/10 ${
              hackathon.registration_fee === 0
                ? 'bg-emerald-500/20 text-emerald-300'
                : 'bg-amber-500/20 text-amber-300'
            }`}
          >
            {hackathon.registration_fee === 0 ? 'FREE' : `₹${hackathon.registration_fee}`}
          </span>
        </div>
      </Link>

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-start justify-between gap-2">
            <Link to={`/hackathon/${hackathon.id}`} className="font-semibold text-base text-white hover:text-indigo-300 transition line-clamp-2">
              {hackathon.title}
            </Link>
            <button
              type="button"
              onClick={() => onToggleBookmark(hackathon.id)}
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 shrink-0 transition"
              aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark hackathon'}
            >
              <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-indigo-400 text-indigo-400' : 'text-slate-400'}`} />
            </button>
          </div>

          <div className="mt-2 space-y-1 text-xs text-slate-400">
            <div className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <span className="truncate">{hackathon.city}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
              <span>{hackathon.start_date}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="text-slate-200 font-medium">{hackathon.prize_pool}</span>
            </div>
          </div>
        </div>

        <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs">
          <span className={daysLeft <= 5 ? 'text-rose-300 font-semibold' : 'text-slate-400'}>
            {daysLeft === 0 ? 'Closes today!' : `${daysLeft} day${daysLeft === 1 ? '' : 's'} left`}
          </span>
          <Link to={`/hackathon/${hackathon.id}`} className="text-indigo-400 hover:text-indigo-300 font-medium">
            View details →
          </Link>
        </div>
      </div>
    </div>
  );
}
