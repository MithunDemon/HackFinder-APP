import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, LogOut, Save, User } from 'lucide-react';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import { BottomNav } from '../components/BottomNav';
import { Footer } from '../components/Footer';

export function ProfilePage() {
  const { profile, refreshProfile, signOut } = useAuth();
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [branch, setBranch] = useState(profile?.branch || '');
  const [city, setCity] = useState(profile?.city || '');
  const [skills, setSkills] = useState((profile?.skills || []).join(', '));
  const [interests, setInterests] = useState((profile?.interests || []).join(', '));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      if (!profile?.id) throw new Error('Not signed in');
      await updateDoc(doc(db, 'users', profile.id), {
        full_name: fullName,
        branch,
        city,
        skills: skills.split(',').map((s) => s.trim()).filter(Boolean),
        interests: interests.split(',').map((s) => s.trim()).filter(Boolean),
        updated_at: new Date().toISOString(),
      });
      await refreshProfile();
      setMessage('Profile updated!');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-24 sm:pb-12">
      <header className="sticky top-0 z-30 bg-slate-950/80 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-2xl mx-auto px-4 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/" className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300">
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <h1 className="text-lg font-bold flex items-center gap-2">
              <User className="w-4 h-4 text-cyan-400" />
              My Profile
            </h1>
          </div>
          <button
            onClick={signOut}
            className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs text-slate-300 flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 pt-6">
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 rounded-2xl bg-slate-900/70 border border-white/10 space-y-4 text-sm">
          {message && (
            <div className="p-3 rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-200 text-xs">
              {message}
            </div>
          )}

          <div>
            <label className="block text-xs text-slate-400 mb-1">Email</label>
            <input
              disabled
              value={profile?.email || ''}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-800/40 border border-white/5 text-slate-400"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1">Full Name</label>
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-white/10 text-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-300 mb-1">Branch (e.g. CSE, ECE, ISE)</label>
              <input
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                placeholder="CSE"
                className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-white/10 text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">City</label>
              <input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Bengaluru, Mysuru..."
                className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-white/10 text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1">Skills (comma-separated)</label>
            <input
              value={skills}
              onChange={(e) => setSkills(e.target.value)}
              placeholder="React, Python, TypeScript, IoT"
              className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-white/10 text-white"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1">Interests (comma-separated)</label>
            <input
              value={interests}
              onChange={(e) => setInterests(e.target.value)}
              placeholder="AI/ML, FinTech, AgriTech, Cloud"
              className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-white/10 text-white"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 text-white font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </form>
      </main>

      <Footer />
      <BottomNav />
    </div>
  );
}
