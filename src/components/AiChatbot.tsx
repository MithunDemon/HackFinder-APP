import { useState, type FormEvent } from 'react';
import { Bot, Send, Sparkles, X } from 'lucide-react';
import { apiFetch } from '../lib/api';
import type { Hackathon } from '../types/database';

interface Message {
  role: 'user' | 'assistant';
  text: string;
}

export function AiChatbot({ hackathons = [] }: { hackathons?: Hackathon[] }) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      text: 'Hi! Ask me about published hackathons (e.g. "free hackathons in Mysuru" or "AI hackathons").',
    },
  ]);
  const [loading, setLoading] = useState(false);

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    const q = input.trim();
    if (!q || loading) return;

    setMessages((prev) => [...prev, { role: 'user', text: q }]);
    setInput('');
    setLoading(true);

    try {
      const data = await apiFetch<{ answer: string }>('/api/ai/chat', {
        method: 'POST',
        body: JSON.stringify({
          question: q,
          hackathons: hackathons.map((h) => ({
            title: h.title,
            organizer: h.organizer,
            college_or_company: h.college_or_company,
            region: h.region,
            mode: h.mode,
            city: h.city,
            registration_fee: h.registration_fee,
            prize_pool: h.prize_pool,
            start_date: h.start_date,
            registration_deadline: h.registration_deadline,
            tags: h.tags,
          })),
        }),
      });
      setMessages((prev) => [...prev, { role: 'assistant', text: data.answer }]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: err instanceof Error ? err.message : 'Sorry, I could not answer right now.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-20 sm:bottom-6 right-4 z-40 px-4 py-3 rounded-full bg-gradient-to-r from-indigo-600 to-cyan-600 text-white font-semibold text-xs sm:text-sm shadow-xl shadow-indigo-500/30 flex items-center gap-2 hover:scale-105 transition"
      >
        <Sparkles className="w-4 h-4" />
        Ask AI
      </button>

      {open && (
        <div className="fixed bottom-20 sm:bottom-6 right-4 z-50 w-[calc(100vw-2rem)] max-w-sm bg-slate-900/95 backdrop-blur-xl border border-white/15 rounded-2xl shadow-2xl flex flex-col overflow-hidden max-h-[70vh]">
          <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between bg-slate-950/60">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Bot className="w-4 h-4 text-cyan-400" />
              HackFinder AI
            </div>
            <button onClick={() => setOpen(false)} className="p-1 rounded-lg hover:bg-white/10 text-slate-400">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 p-4 space-y-3 overflow-y-auto text-xs sm:text-sm">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`p-3 rounded-xl max-w-[85%] whitespace-pre-line ${
                  m.role === 'user'
                    ? 'ml-auto bg-indigo-600 text-white'
                    : 'bg-slate-800/90 text-slate-200 border border-white/10'
                }`}
              >
                {m.text}
              </div>
            ))}
            {loading && <div className="text-xs text-slate-400 animate-pulse">Thinking...</div>}
          </div>

          <form onSubmit={handleSend} className="p-3 border-t border-white/10 flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about hackathons..."
              className="flex-1 px-3 py-2 rounded-xl bg-slate-800 border border-white/10 text-xs sm:text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="submit"
              disabled={loading}
              className="p-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
