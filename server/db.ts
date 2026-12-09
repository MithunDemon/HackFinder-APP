import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, '..', 'hackfinder.db');

export const db = new DatabaseSync(dbPath);

// Enable foreign keys
db.exec('PRAGMA foreign_keys = ON;');

// Initialize tables
db.exec(`
  CREATE TABLE IF NOT EXISTS profiles (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    full_name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'admin')),
    branch TEXT,
    skills TEXT NOT NULL DEFAULT '[]',
    interests TEXT NOT NULL DEFAULT '[]',
    city TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS hackathons (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    organizer TEXT NOT NULL,
    college_or_company TEXT NOT NULL,
    description TEXT NOT NULL,
    poster_url TEXT,
    region TEXT NOT NULL CHECK (region IN ('Karnataka', 'National')),
    mode TEXT NOT NULL CHECK (mode IN ('online', 'offline', 'hybrid')),
    city TEXT NOT NULL,
    venue TEXT,
    maps_link TEXT,
    registration_link TEXT NOT NULL,
    registration_fee INTEGER NOT NULL DEFAULT 0 CHECK (registration_fee >= 0),
    prize_pool TEXT NOT NULL,
    team_size TEXT NOT NULL,
    eligibility TEXT NOT NULL,
    tags TEXT NOT NULL DEFAULT '[]',
    start_date TEXT NOT NULL,
    end_date TEXT NOT NULL,
    registration_deadline TEXT NOT NULL,
    contact_details TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
    created_by TEXT REFERENCES profiles(id) ON DELETE SET NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS bookmarks (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    hackathon_id TEXT NOT NULL REFERENCES hackathons(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE (user_id, hackathon_id)
  );
`);

// Seed 4 SAMPLE hackathons if table is empty
const countRow = db.prepare('SELECT COUNT(*) as count FROM hackathons').get() as { count: number };
if (countRow.count === 0) {
  const addDays = (days: number) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString().split('T')[0];
  };

  const insert = db.prepare(`
    INSERT INTO hackathons (
      id, title, organizer, college_or_company, description, poster_url,
      region, mode, city, venue, maps_link, registration_link,
      registration_fee, prize_pool, team_size, eligibility, tags,
      start_date, end_date, registration_deadline, contact_details, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const samples = [
    [
      crypto.randomUUID(),
      'SAMPLE: Bengaluru AI & CivicTech Hack 2027',
      'IEEE RVCE Student Branch',
      'RV College of Engineering',
      'SAMPLE hackathon focused on building AI-driven solutions for urban mobility, water management, and civic infrastructure in Karnataka.',
      null,
      'Karnataka',
      'offline',
      'Bengaluru',
      'RVCE Main Auditorium, Mysore Road, Bengaluru',
      'https://maps.google.com/?q=RV+College+of+Engineering+Bengaluru',
      'https://example.com/register-blr-ai',
      0,
      '₹1,50,000',
      '2-4 members',
      'All B.E./B.Tech/MCA/M.Tech students',
      JSON.stringify(['AI/ML', 'CivicTech', 'Python', 'React']),
      addDays(20),
      addDays(21),
      addDays(15),
      'ieee@rvce-sample.edu.in | +91 98765 00001',
      'published',
    ],
    [
      crypto.randomUUID(),
      'SAMPLE: Mysuru AgriTech & IoT Sprint',
      'NIE Innovation Cell',
      'The National Institute of Engineering (NIE)',
      'SAMPLE 24-hour hardware + software hackathon for smart farming, soil sensors, and rural supply chain optimization.',
      null,
      'Karnataka',
      'hybrid',
      'Mysuru',
      'NIE Golden Jubilee Block, Mysuru',
      'https://maps.google.com/?q=NIE+Mysuru',
      'https://example.com/register-mysuru-agri',
      0,
      '₹75,000',
      '2-3 members',
      'Undergraduate & Postgraduate students in India',
      JSON.stringify(['IoT', 'AgriTech', 'Embedded', 'Cloud']),
      addDays(28),
      addDays(29),
      addDays(22),
      'innovation@nie-sample.ac.in | +91 98765 00002',
      'published',
    ],
    [
      crypto.randomUUID(),
      'SAMPLE: Mangaluru FinTech & Web3 Hack',
      'NITKACM & FinClub',
      'NITK Surathkal',
      'SAMPLE coastal Karnataka hackathon exploring UPI-scale payments, decentralized identity, and financial literacy tools.',
      null,
      'Karnataka',
      'offline',
      'Mangaluru',
      'NITK Lecture Hall Complex, Surathkal',
      'https://maps.google.com/?q=NITK+Surathkal',
      'https://example.com/register-nitk-fintech',
      200,
      '₹2,00,000',
      '1-4 members',
      'College students across India',
      JSON.stringify(['FinTech', 'Web3', 'TypeScript', 'Security']),
      addDays(35),
      addDays(37),
      addDays(27),
      'acm@nitk-sample.edu.in | +91 98765 00003',
      'published',
    ],
    [
      crypto.randomUUID(),
      'SAMPLE: National Open Source Cloud Challenge',
      'Cloud Native India',
      'CNCF Student Chapter',
      'SAMPLE national online hackathon to build developer tools, Kubernetes operators, and observability dashboards.',
      null,
      'National',
      'online',
      'Online',
      'Virtual / Discord',
      '',
      'https://example.com/register-national-cloud',
      0,
      '₹3,00,000',
      '1-3 members',
      'Open to all college students in India',
      JSON.stringify(['Cloud', 'DevOps', 'Go', 'Open Source']),
      addDays(40),
      addDays(42),
      addDays(32),
      'hello@cncf-sample.org',
      'published',
    ],
  ];

  for (const row of samples) {
    insert.run(...row);
  }
}

// Ensure single admin account exists with the configured credentials
const adminEmail = 'mithunrittimath2005@gmail.com';
const adminHash = bcrypt.hashSync('Mithun@2005', 10);
const existingAdmin = db.prepare('SELECT id FROM profiles WHERE email = ?').get(adminEmail) as { id: string } | undefined;
if (existingAdmin) {
  db.prepare("UPDATE profiles SET role = 'admin', password_hash = ?, updated_at = datetime('now') WHERE id = ?").run(
    adminHash,
    existingAdmin.id
  );
} else {
  db.prepare(
    "INSERT INTO profiles (id, email, password_hash, full_name, role) VALUES (?, ?, ?, 'Admin', 'admin')"
  ).run(crypto.randomUUID(), adminEmail, adminHash);
}
