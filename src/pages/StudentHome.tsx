import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Code2, LogOut, Search, User } from 'lucide-react';
import { arrayRemove, arrayUnion, collection, doc, getDoc, getDocs, query, updateDoc, where } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage, type Lang } from '../contexts/LanguageContext';
import type { Hackathon, HackathonRegion } from '../types/database';
import { getDaysLeft, HackathonCard } from '../components/HackathonCard';
import { BottomNav } from '../components/BottomNav';
import { Footer } from '../components/Footer';
import { AiChatbot } from '../components/AiChatbot';
import { Hero3D } from '../components/Hero3D';
import { recommendHackathons } from '../lib/ml';

const KARNATAKA_CITIES = ['All', 'Bengaluru', 'Mysuru', 'Mangaluru', 'Hubballi', 'Belagavi', 'Online'];

export function StudentHome() {
  const { profile, signOut } = useAuth();
  const { lang, setLang, t } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const [hackathons, setHackathons] = useState<Hackathon[]>([]);
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  const [regionTab, setRegionTab] = useState<HackathonRegion>('Karnataka');
  const [search, setSearch] = useState('');
  const [cityFilter, setCityFilter] = useState('All');
  const [modeFilter, setModeFilter] = useState('all');
  const [feeFilter, setFeeFilter] = useState<'all' | 'free' | 'paid'>('all');
  const [tagFilter, setTagFilter] = useState('All');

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
      setBookmarkedIds((prev) => {
        const next = new Set(prev);
        if (isSaved) next.add(id);
        else next.delete(id);
        return next;
      });
    }
  };

  // Hide hackathons whose registration deadline has passed
  const activeHackathons = useMemo(
    () => hackathons.filter((h) => h.status === 'published' && getDaysLeft(h.registration_deadline) >= 0),
    [hackathons]
  );

  const recommended = useMemo(
    () => recommendHackathons(profile, activeHackathons),
    [profile, activeHackathons]
  );

  const allTags = useMemo(() => {
    const set = new Set<string>();
    activeHackathons.forEach((h) => h.tags.forEach((t) => set.add(t)));
    return ['All', ...Array.from(set).sort()];
  }, [activeHackathons]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeHackathons.filter((h) => {
      if (h.region !== regionTab) return false;
      if (cityFilter !== 'All' && h.city.toLowerCase() !== cityFilter.toLowerCase()) return false;
      if (modeFilter !== 'all' && h.mode !== modeFilter) return false;
      if (feeFilter === 'free' && h.registration_fee > 0) return false;
      if (feeFilter === 'paid' && h.registration_fee === 0) return false;
      if (tagFilter !== 'All' && !h.tags.includes(tagFilter)) return false;
      if (q) {
        const hay = `${h.title} ${h.organizer} ${h.college_or_company} ${h.city} ${h.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [activeHackathons, regionTab, cityFilter, modeFilter, feeFilter, tagFilter, search]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-24 sm:pb-12">
      <header className="sticky top-0 z-30 bg-slate-950/80 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-6xl mx-auto px-4 py-3.5 flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center">
              <Code2 className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-base sm:text-lg tracking-tight">{t('appTitle')}</span>
          </Link>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              aria-label="Toggle dark/light mode"
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4 text-indigo-400" />}
            </button>

            <select
              value={lang}
              onChange={(e) => setLang(e.target.value as Lang)}
              aria-label="Language"
              className="px-2 py-1.5 rounded-xl bg-slate-900 border border-white/10 text-xs text-slate-200"
            >
              <option value="en">EN</option>
              <option value="kn">ಕನ್ನಡ</option>
              <option value="hi">हिन्दी</option>
              <option value="ta">தமிழ்</option>
            </select>

            <div className="hidden sm:flex items-center gap-2">
              <Link to="/saved" className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-medium flex items-center gap-1.5">
                <Bookmark className="w-3.5 h-3.5 text-indigo-400" />
                {t('saved')} ({bookmarkedIds.size})
              </Link>
              <Link to="/profile" className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-medium flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-cyan-400" />
                {t('profile')}
              </Link>
              <button onClick={signOut} className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300" title="Sign Out">
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 pt-6 space-y-6">
        <Hero3D />
        {/* Recommended for You */}
        {!loading && recommended.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm sm:text-base font-bold text-indigo-300">
                {t('recommendedForYou')}
              </h2>
              <Link to="/profile" className="text-xs text-slate-400 hover:text-white">
                {t('updateSkillsCity')}
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {recommended.map((h) => (
                <HackathonCard
                  key={`rec-${h.id}`}
                  hackathon={h}
                  isBookmarked={bookmarkedIds.has(h.id)}
                  onToggleBookmark={toggleBookmark}
                />
              ))}
            </div>
          </section>
        )}

        {/* Region Tabs */}
        <div className="grid grid-cols-2 gap-2 p-1.5 bg-slate-900/80 border border-white/10 rounded-2xl max-w-md">
          {(['Karnataka', 'National'] as HackathonRegion[]).map((tab) => (
            <button
              key={tab}
              onClick={() => setRegionTab(tab)}
              className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold transition ${
                regionTab === tab
                  ? 'bg-gradient-to-r from-indigo-600 to-cyan-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab === 'Karnataka' ? t('karnatakaTab') : t('nationalTab')}
            </button>
          ))}
        </div>

        {/* Search & Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="lg:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('searchPlaceholder')}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900/80 border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <select
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            className="px-3 py-2.5 rounded-xl bg-slate-900/80 border border-white/10 text-sm text-white"
          >
            {KARNATAKA_CITIES.map((c) => (
              <option key={c} value={c}>{c === 'All' ? 'All Cities' : c}</option>
            ))}
          </select>

          <select
            value={modeFilter}
            onChange={(e) => setModeFilter(e.target.value)}
            className="px-3 py-2.5 rounded-xl bg-slate-900/80 border border-white/10 text-sm text-white"
          >
            <option value="all">All Modes</option>
            <option value="offline">Offline</option>
            <option value="online">Online</option>
            <option value="hybrid">Hybrid</option>
          </select>

          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={toggleTheme}
              aria-label="Toggle dark/light mode"
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4 text-indigo-400" />}
            </button>

            <select
              value={feeFilter}
              onChange={(e) => setFeeFilter(e.target.value as 'all' | 'free' | 'paid')}
              className="px-2.5 py-2.5 rounded-xl bg-slate-900/80 border border-white/10 text-sm text-white"
            >
              <option value="all">All Fees</option>
              <option value="free">Free</option>
              <option value="paid">Paid</option>
            </select>
            <button
              onClick={toggleTheme}
              aria-label="Toggle dark/light mode"
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4 text-indigo-400" />}
            </button>

            <select
              value={tagFilter}
              onChange={(e) => setTagFilter(e.target.value)}
              className="px-2.5 py-2.5 rounded-xl bg-slate-900/80 border border-white/10 text-sm text-white"
            >
              {allTags.map((t) => (
                <option key={t} value={t}>{t === 'All' ? 'All Tags' : t}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Grid */}
        {loading ? (
          <div className="text-center py-12 text-slate-400 text-sm">Loading hackathons...</div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12 bg-slate-900/40 rounded-2xl border border-white/10 text-slate-400 text-sm">
            No upcoming {regionTab} hackathons match your filters.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((h) => (
              <HackathonCard
                key={h.id}
                hackathon={h}
                isBookmarked={bookmarkedIds.has(h.id)}
                onToggleBookmark={toggleBookmark}
              />
            ))}
          </div>
        )}
      </main>

      <Footer />
      <AiChatbot hackathons={activeHackathons} />
      <BottomNav />
    </div>
  );
}
