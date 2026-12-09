import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  Layers,
  LogOut,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  updateDoc,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { compressImageUnder200KB } from '../lib/imageCompress';
import { findPossibleDuplicates } from '../lib/ml';
import { useAuth } from '../contexts/AuthContext';
import type { Hackathon, HackathonMode, HackathonRegion, HackathonStatus } from '../types/database';

interface HackathonFormState {
  title: string;
  organizer: string;
  college_or_company: string;
  description: string;
  poster_url: string;
  region: HackathonRegion;
  mode: HackathonMode;
  city: string;
  venue: string;
  maps_link: string;
  registration_link: string;
  registration_fee: number;
  prize_pool: string;
  team_size: string;
  eligibility: string;
  tags: string;
  start_date: string;
  end_date: string;
  registration_deadline: string;
  contact_details: string;
  status: HackathonStatus;
}

const emptyForm: HackathonFormState = {
  title: '',
  organizer: '',
  college_or_company: '',
  description: '',
  poster_url: '',
  region: 'Karnataka',
  mode: 'offline',
  city: 'Bengaluru',
  venue: '',
  maps_link: '',
  registration_link: '',
  registration_fee: 0,
  prize_pool: '',
  team_size: '2-4 members',
  eligibility: 'All college students',
  tags: '',
  start_date: '',
  end_date: '',
  registration_deadline: '',
  contact_details: '',
  status: 'draft',
};

export function AdminDashboard() {
  const { signOut } = useAuth();
  const [hackathons, setHackathons] = useState<Hackathon[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<HackathonFormState>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [aiText, setAiText] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  const duplicates = findPossibleDuplicates(form.title, form.start_date, hackathons, editingId);

  const handleAiAutofill = async () => {
    if (!aiText.trim()) return;
    setAiLoading(true);
    setError(null);
    try {
      const resp = await fetch('/api/ai/autofill', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: aiText }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'AI Auto-fill failed');
      const f = data.fields || {};
      setForm((prev) => ({
        ...prev,
        title: f.title || prev.title,
        organizer: f.organizer || prev.organizer,
        college_or_company: f.college_or_company || prev.college_or_company,
        description: f.description || prev.description,
        region: f.region === 'National' ? 'National' : f.region === 'Karnataka' ? 'Karnataka' : prev.region,
        mode: f.mode === 'online' || f.mode === 'offline' || f.mode === 'hybrid' ? f.mode : prev.mode,
        city: f.city || prev.city,
        venue: f.venue || prev.venue,
        maps_link: f.maps_link || prev.maps_link,
        registration_link: f.registration_link || prev.registration_link,
        registration_fee: typeof f.registration_fee === 'number' ? f.registration_fee : prev.registration_fee,
        prize_pool: f.prize_pool || prev.prize_pool,
        team_size: f.team_size || prev.team_size,
        eligibility: f.eligibility || prev.eligibility,
        tags: Array.isArray(f.tags) ? f.tags.join(', ') : f.tags || prev.tags,
        start_date: f.start_date || prev.start_date,
        end_date: f.end_date || prev.end_date,
        registration_deadline: f.registration_deadline || prev.registration_deadline,
        contact_details: f.contact_details || prev.contact_details,
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI Auto-fill failed');
    } finally {
      setAiLoading(false);
    }
  };

  const loadHackathons = async () => {
    try {
      setLoading(true);
      const q = query(collection(db, 'hackathons'), orderBy('start_date', 'asc'));
      const snap = await getDocs(q);
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Hackathon));
      setHackathons(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load hackathons');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHackathons();
  }, []);

  const now = new Date();
  const in7Days = new Date();
  in7Days.setDate(now.getDate() + 7);

  const totalCount = hackathons.length;
  const publishedCount = hackathons.filter((h) => h.status === 'published').length;
  const draftCount = hackathons.filter((h) => h.status === 'draft').length;
  const closingSoonCount = hackathons.filter((h) => {
    const d = new Date(h.registration_deadline);
    return h.status === 'published' && d >= now && d <= in7Days;
  }).length;

  const openAdd = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
    setError(null);
  };

  const openEdit = (h: Hackathon) => {
    setEditingId(h.id);
    setForm({
      title: h.title,
      organizer: h.organizer,
      college_or_company: h.college_or_company,
      description: h.description,
      poster_url: h.poster_url || '',
      region: h.region,
      mode: h.mode,
      city: h.city,
      venue: h.venue || '',
      maps_link: h.maps_link || '',
      registration_link: h.registration_link,
      registration_fee: h.registration_fee,
      prize_pool: h.prize_pool,
      team_size: h.team_size,
      eligibility: h.eligibility,
      tags: h.tags.join(', '),
      start_date: h.start_date,
      end_date: h.end_date,
      registration_deadline: h.registration_deadline,
      contact_details: h.contact_details,
      status: h.status,
    });
    setShowForm(true);
    setError(null);
  };

  const handlePosterUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const dataUrl = await compressImageUnder200KB(file);
      setForm((prev) => ({ ...prev, poster_url: dataUrl }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Poster compression failed');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (form.end_date < form.start_date) {
      setError('End date cannot be before start date.');
      return;
    }

    setSaving(true);
    const payload = {
      ...form,
      registration_fee: Number(form.registration_fee) || 0,
      tags: form.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    };

    try {
      if (editingId) {
        await updateDoc(doc(db, 'hackathons', editingId), {
          ...payload,
          updated_at: new Date().toISOString(),
        });
      } else {
        await addDoc(collection(db, 'hackathons'), {
          ...payload,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        });
      }
      setShowForm(false);
      await loadHackathons();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save hackathon');
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (h: Hackathon) => {
    const nextStatus: HackathonStatus = h.status === 'published' ? 'draft' : 'published';
    try {
      await updateDoc(doc(db, 'hackathons', h.id), {
        status: nextStatus,
        updated_at: new Date().toISOString(),
      });
      await loadHackathons();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update status');
    }
  };

  const handleDelete = async (id: string, title: string) => {
    if (!window.confirm(`Delete "${title}"? This cannot be undone.`)) return;
    try {
      await deleteDoc(doc(db, 'hackathons', id));
      await loadHackathons();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete hackathon');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-16">
      <header className="sticky top-0 z-30 bg-slate-950/80 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-6xl mx-auto px-4 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div>
              <h1 className="text-lg font-bold tracking-tight">Admin Dashboard</h1>
              <p className="text-xs text-slate-400">Manage hackathons &amp; posters</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={openAdd}
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 text-white text-sm font-semibold flex items-center gap-1.5 shadow-lg shadow-indigo-500/20"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Add Hackathon</span>
            </button>
            <button
              onClick={signOut}
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 transition"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 pt-6 space-y-6">
        {error && (
          <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-200 text-sm">
            {error}
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="p-4 rounded-2xl bg-slate-900/70 border border-white/10">
            <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
              <span>Total</span>
              <Layers className="w-4 h-4 text-indigo-400" />
            </div>
            <div className="text-2xl font-bold">{totalCount}</div>
          </div>
          <div className="p-4 rounded-2xl bg-slate-900/70 border border-white/10">
            <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
              <span>Published</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-2xl font-bold text-emerald-300">{publishedCount}</div>
          </div>
          <div className="p-4 rounded-2xl bg-slate-900/70 border border-white/10">
            <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
              <span>Drafts</span>
              <FileText className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-2xl font-bold text-amber-300">{draftCount}</div>
          </div>
          <div className="p-4 rounded-2xl bg-slate-900/70 border border-white/10">
            <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
              <span>Closing Soon</span>
              <Clock className="w-4 h-4 text-rose-400" />
            </div>
            <div className="text-2xl font-bold text-rose-300">{closingSoonCount}</div>
          </div>
        </div>

        {/* List */}
        {loading ? (
          <div className="text-center py-12 text-slate-400 text-sm">Loading hackathons...</div>
        ) : hackathons.length === 0 ? (
          <div className="text-center py-12 bg-slate-900/40 rounded-2xl border border-white/10">
            <p className="text-slate-400 text-sm mb-3">No hackathons yet.</p>
            <button onClick={openAdd} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium">
              Add your first hackathon
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {hackathons.map((h) => (
              <div
                key={h.id}
                className="p-4 rounded-2xl bg-slate-900/70 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                        h.status === 'published'
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                          : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                      }`}
                    >
                      {h.status.toUpperCase()}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[11px] bg-indigo-500/15 text-indigo-300">
                      {h.region}
                    </span>
                    <span className="text-xs text-slate-400">{h.city} • {h.mode}</span>
                  </div>
                  <h2 className="font-semibold text-base truncate">{h.title}</h2>
                  <p className="text-xs text-slate-400 flex items-center gap-2 flex-wrap">
                    <span>{h.college_or_company}</span>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      Deadline: {h.registration_deadline}
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => togglePublish(h)}
                    className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-medium flex items-center gap-1.5 transition"
                  >
                    {h.status === 'published' ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5 text-amber-300" />
                        Unpublish
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5 text-emerald-300" />
                        Publish
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => openEdit(h)}
                    className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-indigo-300 transition"
                    title="Edit"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(h.id, h.title)}
                    className="p-2 rounded-xl bg-white/5 hover:bg-rose-500/20 text-rose-300 transition"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Add / Edit Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-2xl bg-slate-900 border border-white/15 rounded-2xl p-5 sm:p-6 my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold">{editingId ? 'Edit Hackathon' : 'Add Hackathon'}</h2>
              <button onClick={() => setShowForm(false)} className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* AI Auto-fill */}
            <div className="mb-4 p-3.5 rounded-xl bg-indigo-500/10 border border-indigo-500/25 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-300">
                <Sparkles className="w-3.5 h-3.5" />
                AI Auto-fill (paste announcement text)
              </div>
              <textarea
                rows={2}
                value={aiText}
                onChange={(e) => setAiText(e.target.value)}
                placeholder="Paste WhatsApp/email hackathon announcement here..."
                className="w-full px-3 py-2 rounded-lg bg-slate-950/70 border border-white/10 text-xs text-white"
              />
              <button
                type="button"
                onClick={handleAiAutofill}
                disabled={aiLoading || !aiText.trim()}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold disabled:opacity-50"
              >
                {aiLoading ? 'Extracting...' : 'Extract Fields'}
              </button>
            </div>

            {duplicates.length > 0 && (
              <div className="mb-4 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  Possible duplicate detected: <strong>{duplicates[0].title}</strong> ({duplicates[0].start_date})
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs text-slate-300 mb-1">Title *</label>
                  <input
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-white/10 text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Organizer *</label>
                  <input
                    required
                    value={form.organizer}
                    onChange={(e) => setForm({ ...form, organizer: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-white/10 text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">College / Company *</label>
                  <input
                    required
                    value={form.college_or_company}
                    onChange={(e) => setForm({ ...form, college_or_company: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-white/10 text-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs text-slate-300 mb-1">Description</label>
                  <textarea
                    rows={3}
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-white/10 text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs text-slate-300 mb-1">Region *</label>
                  <select
                    value={form.region}
                    onChange={(e) => setForm({ ...form, region: e.target.value as HackathonRegion })}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-white/10 text-white"
                  >
                    <option value="Karnataka">Karnataka</option>
                    <option value="National">National</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Mode *</label>
                  <select
                    value={form.mode}
                    onChange={(e) => setForm({ ...form, mode: e.target.value as HackathonMode })}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-white/10 text-white"
                  >
                    <option value="offline">Offline</option>
                    <option value="online">Online</option>
                    <option value="hybrid">Hybrid</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-slate-300 mb-1">City *</label>
                  <input
                    required
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    placeholder="Bengaluru, Mysuru, Mangaluru..."
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-white/10 text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Venue</label>
                  <input
                    value={form.venue}
                    onChange={(e) => setForm({ ...form, venue: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-white/10 text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs text-slate-300 mb-1">Google Maps Link</label>
                  <input
                    type="url"
                    value={form.maps_link}
                    onChange={(e) => setForm({ ...form, maps_link: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-white/10 text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Registration Link *</label>
                  <input
                    required
                    type="url"
                    value={form.registration_link}
                    onChange={(e) => setForm({ ...form, registration_link: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-white/10 text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs text-slate-300 mb-1">Registration Fee (₹, 0 = Free)</label>
                  <input
                    type="number"
                    min={0}
                    value={form.registration_fee}
                    onChange={(e) => setForm({ ...form, registration_fee: Number(e.target.value) })}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-white/10 text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Prize Pool *</label>
                  <input
                    required
                    value={form.prize_pool}
                    onChange={(e) => setForm({ ...form, prize_pool: e.target.value })}
                    placeholder="₹1,00,000"
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-white/10 text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs text-slate-300 mb-1">Team Size *</label>
                  <input
                    required
                    value={form.team_size}
                    onChange={(e) => setForm({ ...form, team_size: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-white/10 text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Eligibility *</label>
                  <input
                    required
                    value={form.eligibility}
                    onChange={(e) => setForm({ ...form, eligibility: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-white/10 text-white"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs text-slate-300 mb-1">Tags (comma-separated)</label>
                  <input
                    value={form.tags}
                    onChange={(e) => setForm({ ...form, tags: e.target.value })}
                    placeholder="AI/ML, Web3, IoT, FinTech"
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-white/10 text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs text-slate-300 mb-1">Start Date *</label>
                  <input
                    required
                    type="date"
                    value={form.start_date}
                    onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-white/10 text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">End Date *</label>
                  <input
                    required
                    type="date"
                    value={form.end_date}
                    onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-white/10 text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Registration Deadline *</label>
                  <input
                    required
                    type="date"
                    value={form.registration_deadline}
                    onChange={(e) => setForm({ ...form, registration_deadline: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-white/10 text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Status *</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as HackathonStatus })}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-white/10 text-white"
                  >
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs text-slate-300 mb-1">Contact Details</label>
                  <input
                    value={form.contact_details}
                    onChange={(e) => setForm({ ...form, contact_details: e.target.value })}
                    placeholder="email@college.edu.in | +91 98765 43210"
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-white/10 text-white"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs text-slate-300 mb-1">Poster Image</label>
                  <div className="flex items-center gap-3 flex-wrap">
                    <label className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 cursor-pointer inline-flex items-center gap-2 text-xs font-medium">
                      <Upload className="w-4 h-4 text-indigo-400" />
                      {uploading ? 'Uploading...' : 'Upload Poster'}
                      <input type="file" accept="image/*" onChange={handlePosterUpload} className="hidden" />
                    </label>
                    {form.poster_url && (
                      <span className="text-xs text-emerald-300 truncate max-w-xs">{form.poster_url}</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 text-white font-semibold disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingId ? 'Update Hackathon' : 'Create Hackathon'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
