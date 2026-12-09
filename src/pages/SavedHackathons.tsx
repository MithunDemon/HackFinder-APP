import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Bookmark } from 'lucide-react';
import { arrayRemove, arrayUnion, collection, doc, getDoc, getDocs, query, updateDoc, where } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import type { Hackathon } from '../types/database';
import { HackathonCard } from '../components/HackathonCard';
import { BottomNav } from '../components/BottomNav';
import { Footer } from '../components/Footer';

export function SavedHackathons() {
  const { profile } = useAuth();
  const [hackathons, setHackathons] = useState<Hackathon[]>([]);
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const q = query(collection(db, 'hackathons'), where('status', '==', 'published'));
        const snap = await getDocs(q);
        setHackathons(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Hackathon)));
        if (profile?.id) {
          const userSnap = await getDoc(doc(db, 'users', profile.id));
          const bms = (userSnap.data()?.bookmarks as string[]) || [];
          setBookmarkedIds(new Set(bms));
        }
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [profile?.id]);

  const toggleBookmark = async (id: string) => {
    if (!profile?.id) return;
    const isSaved = bookmarkedIds.has(id);
    setBookmarkedIds((prev) => {
      const next = new Set(prev);
      if (isSaved) next.delete(id);
      else next.add(id);
      return next;
    });
    try {
      await updateDoc(doc(db, 'users', profile.id), {
        bookmarks: isSaved ? arrayRemove(id) : arrayUnion(id),
      });
    } catch {
      // ignore
    }
  };

  const saved = hackathons.filter((h) => bookmarkedIds.has(h.id));

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-24 sm:pb-12">
      <header className="sticky top-0 z-30 bg-slate-950/80 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-6xl mx-auto px-4 py-3.5 flex items-center gap-3">
          <Link to="/" className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <h1 className="text-lg font-bold flex items-center gap-2">
            <Bookmark className="w-4 h-4 text-indigo-400" />
            Saved Hackathons
          </h1>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 pt-6">
        {loading ? (
          <div className="text-center py-12 text-slate-400 text-sm">Loading saved hackathons...</div>
        ) : saved.length === 0 ? (
          <div className="text-center py-12 bg-slate-900/40 rounded-2xl border border-white/10 space-y-3">
            <p className="text-slate-400 text-sm">You haven&apos;t saved any hackathons yet.</p>
            <Link to="/" className="inline-block px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium">
              Explore Hackathons
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {saved.map((h) => (
              <HackathonCard
                key={h.id}
                hackathon={h}
                isBookmarked={true}
                onToggleBookmark={toggleBookmark}
              />
            ))}
          </div>
        )}
      </main>

      <Footer />
      <BottomNav />
    </div>
  );
}
