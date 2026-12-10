import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { db } from './db.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const app = express();
const PORT = Number(process.env.PORT) || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'hackfinder-karnataka-dev-secret';

app.use(cors());
app.use(express.json({ limit: '5mb' }));
app.use('/uploads', express.static(uploadsDir));

// Multer setup for poster uploads
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || '.png';
    cb(null, `${Date.now()}-${crypto.randomUUID().slice(0, 8)}${ext}`);
  },
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });

interface AuthUser {
  id: string;
  email: string;
  role: 'student' | 'admin';
}

interface AuthRequest extends Request {
  user?: AuthUser;
}

function parseProfile(row: Record<string, unknown>) {
  return {
    id: row.id,
    email: row.email,
    full_name: row.full_name,
    role: row.role,
    branch: row.branch,
    skills: JSON.parse((row.skills as string) || '[]'),
    interests: JSON.parse((row.interests as string) || '[]'),
    city: row.city,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function parseHackathon(row: Record<string, unknown>) {
  return {
    ...row,
    tags: JSON.parse((row.tags as string) || '[]'),
  };
}

function authenticateOptional(req: AuthRequest, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.slice(7);
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as AuthUser;
      req.user = decoded;
    } catch {
      // ignore invalid token for optional auth
    }
  }
  next();
}

function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const token = authHeader.slice(7);
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as AuthUser;
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

function requireAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const row = db.prepare('SELECT role FROM profiles WHERE id = ?').get(req.user.id) as { role: string } | undefined;
  if (!row || row.role !== 'admin') {
    res.status(403).json({ error: 'Admin access required' });
    return;
  }
  next();
}

// --- AUTH ROUTES ---
app.post('/api/auth/signup', async (req: Request, res: Response) => {
  const { email, password, full_name } = req.body as { email?: string; password?: string; full_name?: string };
  if (!email || !password || !full_name) {
    res.status(400).json({ error: 'Email, password, and full name are required' });
    return;
  }
  if (password.length < 6) {
    res.status(400).json({ error: 'Password must be at least 6 characters' });
    return;
  }

  const existing = db.prepare('SELECT id FROM profiles WHERE email = ?').get(email.toLowerCase().trim());
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists' });
    return;
  }

  const id = crypto.randomUUID();
  const passwordHash = await bcrypt.hash(password, 10);
  db.prepare(
    `INSERT INTO profiles (id, email, password_hash, full_name, role) VALUES (?, ?, ?, ?, 'student')`
  ).run(id, email.toLowerCase().trim(), passwordHash, full_name.trim());

  const row = db.prepare('SELECT * FROM profiles WHERE id = ?').get(id) as Record<string, unknown>;
  const token = jwt.sign({ id, email: row.email, role: 'student' }, JWT_SECRET, { expiresIn: '7d' });

  res.status(201).json({ token, profile: parseProfile(row) });
});

app.post('/api/auth/login', async (req: Request, res: Response) => {
  const { email, password } = req.body as { email?: string; password?: string };
  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required' });
    return;
  }

  const row = db.prepare('SELECT * FROM profiles WHERE email = ?').get(email.toLowerCase().trim()) as Record<string, unknown> | undefined;
  if (!row) {
    res.status(401).json({ error: 'Invalid email or password' });
    return;
  }

  const valid = await bcrypt.compare(password, row.password_hash as string);
  if (!valid) {
    res.status(401).json({ error: 'Invalid email or password' });
    return;
  }

  const token = jwt.sign({ id: row.id, email: row.email, role: row.role }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, profile: parseProfile(row) });
});

app.get('/api/auth/me', requireAuth, (req: AuthRequest, res: Response) => {
  const row = db.prepare('SELECT * FROM profiles WHERE id = ?').get(req.user!.id) as Record<string, unknown> | undefined;
  if (!row) {
    res.status(404).json({ error: 'Profile not found' });
    return;
  }
  res.json({ profile: parseProfile(row) });
});

// --- PROFILE ROUTE (students cannot change role) ---
app.put('/api/profile', requireAuth, (req: AuthRequest, res: Response) => {
  const { full_name, branch, skills, interests, city } = req.body as {
    full_name?: string;
    branch?: string;
    skills?: string[];
    interests?: string[];
    city?: string;
  };

  db.prepare(
    `UPDATE profiles
     SET full_name = COALESCE(?, full_name),
         branch = ?,
         skills = ?,
         interests = ?,
         city = ?,
         updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    full_name?.trim() || null,
    branch?.trim() || null,
    JSON.stringify(Array.isArray(skills) ? skills : []),
    JSON.stringify(Array.isArray(interests) ? interests : []),
    city?.trim() || null,
    req.user!.id
  );

  const row = db.prepare('SELECT * FROM profiles WHERE id = ?').get(req.user!.id) as Record<string, unknown>;
  res.json({ profile: parseProfile(row) });
});

// --- HACKATHONS ROUTES ---
app.get('/api/hackathons', authenticateOptional, (req: AuthRequest, res: Response) => {
  let isAdmin = false;
  if (req.user) {
    const profile = db.prepare('SELECT role FROM profiles WHERE id = ?').get(req.user.id) as { role: string } | undefined;
    isAdmin = profile?.role === 'admin';
  }

  const rows = isAdmin
    ? (db.prepare('SELECT * FROM hackathons ORDER BY start_date ASC').all() as Record<string, unknown>[])
    : (db.prepare("SELECT * FROM hackathons WHERE status = 'published' ORDER BY start_date ASC").all() as Record<string, unknown>[]);

  res.json({ hackathons: rows.map(parseHackathon) });
});

app.get('/api/hackathons/:id', authenticateOptional, (req: AuthRequest, res: Response) => {
  const row = db.prepare('SELECT * FROM hackathons WHERE id = ?').get(req.params.id) as Record<string, unknown> | undefined;
  if (!row) {
    res.status(404).json({ error: 'Hackathon not found' });
    return;
  }

  if (row.status !== 'published') {
    let isAdmin = false;
    if (req.user) {
      const profile = db.prepare('SELECT role FROM profiles WHERE id = ?').get(req.user.id) as { role: string } | undefined;
      isAdmin = profile?.role === 'admin';
    }
    if (!isAdmin) {
      res.status(404).json({ error: 'Hackathon not found' });
      return;
    }
  }

  res.json({ hackathon: parseHackathon(row) });
});

app.post('/api/hackathons', requireAuth, requireAdmin, (req: AuthRequest, res: Response) => {
  const b = req.body;
  const id = crypto.randomUUID();
  db.prepare(`
    INSERT INTO hackathons (
      id, title, organizer, college_or_company, description, poster_url,
      region, mode, city, venue, maps_link, registration_link,
      registration_fee, prize_pool, team_size, eligibility, tags,
      start_date, end_date, registration_deadline, contact_details, status, created_by
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    b.title,
    b.organizer,
    b.college_or_company,
    b.description,
    b.poster_url || null,
    b.region,
    b.mode,
    b.city,
    b.venue || null,
    b.maps_link || null,
    b.registration_link,
    Number(b.registration_fee) || 0,
    b.prize_pool,
    b.team_size,
    b.eligibility,
    JSON.stringify(Array.isArray(b.tags) ? b.tags : []),
    b.start_date,
    b.end_date,
    b.registration_deadline,
    b.contact_details,
    b.status === 'published' ? 'published' : 'draft',
    req.user!.id
  );

  const row = db.prepare('SELECT * FROM hackathons WHERE id = ?').get(id) as Record<string, unknown>;
  res.status(201).json({ hackathon: parseHackathon(row) });
});

app.put('/api/hackathons/:id', requireAuth, requireAdmin, (req: AuthRequest, res: Response) => {
  const b = req.body;
  const existing = db.prepare('SELECT id FROM hackathons WHERE id = ?').get(req.params.id);
  if (!existing) {
    res.status(404).json({ error: 'Hackathon not found' });
    return;
  }

  db.prepare(`
    UPDATE hackathons SET
      title = ?, organizer = ?, college_or_company = ?, description = ?, poster_url = ?,
      region = ?, mode = ?, city = ?, venue = ?, maps_link = ?, registration_link = ?,
      registration_fee = ?, prize_pool = ?, team_size = ?, eligibility = ?, tags = ?,
      start_date = ?, end_date = ?, registration_deadline = ?, contact_details = ?, status = ?,
      updated_at = datetime('now')
    WHERE id = ?
  `).run(
    b.title,
    b.organizer,
    b.college_or_company,
    b.description,
    b.poster_url || null,
    b.region,
    b.mode,
    b.city,
    b.venue || null,
    b.maps_link || null,
    b.registration_link,
    Number(b.registration_fee) || 0,
    b.prize_pool,
    b.team_size,
    b.eligibility,
    JSON.stringify(Array.isArray(b.tags) ? b.tags : []),
    b.start_date,
    b.end_date,
    b.registration_deadline,
    b.contact_details,
    b.status === 'published' ? 'published' : 'draft',
    req.params.id
  );

  const row = db.prepare('SELECT * FROM hackathons WHERE id = ?').get(req.params.id) as Record<string, unknown>;
  res.json({ hackathon: parseHackathon(row) });
});

app.delete('/api/hackathons/:id', requireAuth, requireAdmin, (req: AuthRequest, res: Response) => {
  db.prepare('DELETE FROM hackathons WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

// --- UPLOAD ROUTE (admin only) ---
app.post('/api/upload', requireAuth, requireAdmin, upload.single('poster'), (req: AuthRequest, res: Response) => {
  if (!req.file) {
    res.status(400).json({ error: 'No file uploaded' });
    return;
  }
  res.json({ url: `/uploads/${req.file.filename}` });
});

// --- BOOKMARKS ROUTES ---
app.get('/api/bookmarks', requireAuth, (req: AuthRequest, res: Response) => {
  const rows = db.prepare('SELECT hackathon_id FROM bookmarks WHERE user_id = ?').all(req.user!.id) as { hackathon_id: string }[];
  res.json({ hackathonIds: rows.map((r) => r.hackathon_id) });
});

app.post('/api/bookmarks/:hackathonId', requireAuth, (req: AuthRequest, res: Response) => {
  const id = crypto.randomUUID();
  db.prepare('INSERT OR IGNORE INTO bookmarks (id, user_id, hackathon_id) VALUES (?, ?, ?)').run(
    id,
    req.user!.id,
    req.params.hackathonId
  );
  res.status(201).json({ ok: true });
});

app.delete('/api/bookmarks/:hackathonId', requireAuth, (req: AuthRequest, res: Response) => {
  db.prepare('DELETE FROM bookmarks WHERE user_id = ? AND hackathon_id = ?').run(
    req.user!.id,
    req.params.hackathonId
  );
  res.json({ ok: true });
});

// --- AI RATE LIMITER ---
const aiRateMap = new Map<string, { count: number; resetAt: number }>();
function checkAiRateLimit(userId: string): boolean {
  const now = Date.now();
  const entry = aiRateMap.get(userId);
  if (!entry || now > entry.resetAt) {
    aiRateMap.set(userId, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= 15) return false;
  entry.count += 1;
  return true;
}

async function callGemini(prompt: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    throw new Error('GEMINI_API_KEY is not configured on the server. Add it to .env to use AI features.');
  }
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`;
  const resp = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
    }),
  });
  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`Gemini API error (${resp.status}): ${errText.slice(0, 150)}`);
  }
  const data = (await resp.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
}

// --- AI AUTO-FILL (admin only) ---
app.post('/api/ai/autofill', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  if (!checkAiRateLimit(req.user!.id)) {
    res.status(429).json({ error: 'Rate limit reached. Please wait a minute before trying again.' });
    return;
  }
  const { text } = req.body as { text?: string };
  if (!text?.trim()) {
    res.status(400).json({ error: 'Please paste hackathon announcement text.' });
    return;
  }

  const prompt = `Extract hackathon details from the text below into a JSON object with these exact keys:
title, organizer, college_or_company, description, region ("Karnataka" or "National"), mode ("online", "offline", or "hybrid"), city, venue, maps_link, registration_link, registration_fee (number, 0 if free), prize_pool, team_size, eligibility, tags (array of strings), start_date (YYYY-MM-DD), end_date (YYYY-MM-DD), registration_deadline (YYYY-MM-DD), contact_details.
Rules:
- Leave missing fields as "" (or 0 for registration_fee, [] for tags).
- NEVER invent or guess data that is not in the text.
- Return ONLY valid JSON, no markdown fences.

Text:
${text}`;

  try {
    const raw = await callGemini(prompt);
    const cleaned = raw.replace(/```json\s*/gi, '').replace(/```/g, '').trim();
    const parsed = JSON.parse(cleaned);
    res.json({ fields: parsed });
  } catch (err) {
    res.status(502).json({ error: err instanceof Error ? err.message : 'AI extraction failed' });
  }
});

// --- AI STUDENT CHATBOT ---
app.post('/api/ai/chat', requireAuth, async (req: AuthRequest, res: Response) => {
  if (!checkAiRateLimit(req.user!.id)) {
    res.status(429).json({ error: 'Too many questions! Please wait a minute and try again.' });
    return;
  }
  const { question, hackathons } = req.body as { question?: string; hackathons?: unknown[] };
  if (!question?.trim()) {
    res.status(400).json({ error: 'Please enter a question.' });
    return;
  }

  let contextData = hackathons;
  if (!Array.isArray(contextData) || contextData.length === 0) {
    const rows = db
      .prepare("SELECT title, organizer, college_or_company, region, mode, city, registration_fee, prize_pool, start_date, registration_deadline, tags FROM hackathons WHERE status = 'published'")
      .all() as Record<string, unknown>[];
    contextData = rows.map((r) => ({ ...r, tags: JSON.parse((r.tags as string) || '[]') }));
  }

  const context = JSON.stringify(contextData, null, 2);

  const prompt = `You are HackFinder Karnataka's helpful assistant. Answer the student's question using ONLY the published hackathons JSON below. If nothing matches, say so clearly. Keep your answer concise and friendly.

Published Hackathons:
${context}

Student Question: ${question}`;

  try {
    const answer = await callGemini(prompt);
    res.json({ answer });
  } catch (err) {
    res.status(502).json({ error: err instanceof Error ? err.message : 'AI chat failed' });
  }
});

app.listen(PORT, () => {
  console.log(`HackFinder Karnataka API running on http://localhost:${PORT}`);
});
