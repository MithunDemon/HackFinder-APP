import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  Calendar,
  ExternalLink,
  MapPin,
  Phone,
  Share2,
  Trophy,
  Users,
} from 'lucide-react';
import { arrayRemove, arrayUnion, doc, getDoc, updateDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import type { Hackathon } from '../types/database';
import { getDaysLeft } from '../components/HackathonCard';
import { BottomNav } from '../components/BottomNav';
import { Footer } from '../components/Footer';

export function HackathonDetail() {
  const { id } = useParams<{ id: string }>();
  const { profile } = useAuth();
  const [hackathon, setHackathon] = useState<Hackathon | null>(null);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const snap = await getDoc(doc(db, 'hackathons', id));
        if (snap.exists()) {
          setHackathon({ id: snap.id, ...snap.data() } as Hackathon);
        }
        if (profile?.id) {
          const userSnap = await getDoc(doc(db, 'users', profile.id));
          const bms = (userSnap.data()?.bookmarks as string[]) || [];
          setIsBookmarked(bms.includes(id));
        }
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id, profile?.id]);

  const toggleBookmark = async () => {
    if (!id || !profile?.id) return;
    const next = !isBookmarked;
    setIsBookmarked(next);
    try {
      await updateDoc(doc(db, 'users', profile.id), {
        bookmarks: next ? arrayUnion(id) : arrayRemove(id),
      });
    } catch {
      setIsBookmarked(!next);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center text-sm">
        Loading hackathon details...
      </div>
    );
  }

  if (!hackathon) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-300 flex flex-col items-center justify-center gap-3 p-6">
        <p className="text-sm">Hackathon not found.</p>
        <Link to="/" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm">
          Back to Explore
        </Link>
      </div>
    );
  }

  const daysLeft = getDaysLeft(hackathon.registration_deadline);
  const whatsappText = encodeURIComponent(
    `Check out ${hackathon.title} (${hackathon.city})! Prize: ${hackathon.prize_pool}. Register by ${hackathon.registration_deadline}: ${window.location.href}`
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-24 sm:pb-12">
      <header className="sticky top-0 z-30 bg-slate-950/80 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-4xl mx-auto px-4 py-3.5 flex items-center justify-between gap-3">
          <Link to="/" className="inline-flex items-center gap-2 text-sm text-slate-300 hover:text-white">
            <ArrowLeft className="w-4 h-4" />
            Back
          </Link>
          <div className="flex items-center gap-2">
            <button
              onClick={toggleBookmark}
              className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-medium flex items-center gap-1.5"
            >
              <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-indigo-400 text-indigo-400' : 'text-slate-300'}`} />
              {isBookmarked ? 'Saved' : 'Save'}
            </button>
            <a
              href={`https://wa.me/?text=${whatsappText}`}
              target="_blank"
              rel="noreferrer"
              className="px-3 py-2 rounded-xl bg-emerald-600/20 border border-emerald-500/30 text-emerald-300 text-xs font-medium flex items-center gap-1.5"
            >
              <Share2 className="w-4 h-4" />
              WhatsApp
            </a>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 pt-6 space-y-6">
        {hackathon.poster_url && (
          <div className="rounded-2xl overflow-hidden border border-white/10 max-h-80 bg-slate-900">
            <img src={hackathon.poster_url} alt={hackathon.title} className="w-full h-full object-cover" />
          </div>
        )}

        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/20 text-indigo-300">
              {hackathon.region}
            </span>
            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-cyan-500/20 text-cyan-300">
              {hackathon.mode.toUpperCase()}
            </span>
            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300">
              {hackathon.registration_fee === 0 ? 'FREE' : `₹${hackathon.registration_fee}`}
            </span>
            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-rose-500/20 text-rose-300">
              {daysLeft >= 0 ? `${daysLeft} days left` : 'Closed'}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold">{hackathon.title}</h1>
          <p className="text-sm text-slate-400">
            Organized by <span className="text-slate-200 font-medium">{hackathon.organizer}</span> •{' '}
            {hackathon.college_or_company}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-4 rounded-2xl bg-slate-900/70 border border-white/10 space-y-1 text-sm">
            <div className="text-xs text-slate-400 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-cyan-400" /> Location
            </div>
            <div className="font-medium">{hackathon.city}</div>
            {hackathon.venue && <div className="text-xs text-slate-400">{hackathon.venue}</div>}
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/70 border border-white/10 space-y-1 text-sm">
            <div className="text-xs text-slate-400 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-indigo-400" /> Dates
            </div>
            <div className="font-medium">
              {hackathon.start_date} to {hackathon.end_date}
            </div>
            <div className="text-xs text-slate-400">Register by {hackathon.registration_deadline}</div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/70 border border-white/10 space-y-1 text-sm">
            <div className="text-xs text-slate-400 flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5 text-amber-400" /> Prize Pool
            </div>
            <div className="font-semibold text-amber-300">{hackathon.prize_pool}</div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/70 border border-white/10 space-y-1 text-sm">
            <div className="text-xs text-slate-400 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-emerald-400" /> Team Size &amp; Eligibility
            </div>
            <div className="font-medium">{hackathon.team_size}</div>
            <div className="text-xs text-slate-400">{hackathon.eligibility}</div>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900/70 border border-white/10 space-y-3">
          <h2 className="font-semibold text-base">About</h2>
          <p className="text-sm text-slate-300 whitespace-pre-line leading-relaxed">{hackathon.description}</p>
          {hackathon.tags.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-2">
              {hackathon.tags.map((tag) => (
                <span key={tag} className="px-2.5 py-1 rounded-lg bg-white/5 text-xs text-slate-300 border border-white/10">
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="p-4 rounded-2xl bg-slate-900/70 border border-white/10 text-sm flex items-center gap-2 text-slate-300">
          <Phone className="w-4 h-4 text-indigo-400 shrink-0" />
          <span>Contact: {hackathon.contact_details}</span>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <a
            href={hackathon.registration_link}
            target="_blank"
            rel="noreferrer"
            className="flex-1 py-3.5 px-5 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/25"
          >
            Register Now
            <ExternalLink className="w-4 h-4" />
          </a>
          {hackathon.maps_link && (
            <a
              href={hackathon.maps_link}
              target="_blank"
              rel="noreferrer"
              className="py-3.5 px-5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 font-semibold text-sm flex items-center justify-center gap-2"
            >
              <MapPin className="w-4 h-4 text-cyan-400" />
              Open in Maps
            </a>
          )}
        </div>
      </main>

      <Footer />
      <BottomNav />
    </div>
  );
}
