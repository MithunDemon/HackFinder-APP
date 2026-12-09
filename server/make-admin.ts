import { db } from './db.ts';

const email = process.argv[2];
if (!email) {
  console.error('Usage: npm run make-admin -- <email>');
  process.exit(1);
}

const user = db.prepare('SELECT id, email, role FROM profiles WHERE email = ?').get(email.toLowerCase().trim()) as
  | { id: string; email: string; role: string }
  | undefined;

if (!user) {
  console.error(`No user found with email: ${email}`);
  process.exit(1);
}

db.prepare("UPDATE profiles SET role = 'admin', updated_at = datetime('now') WHERE id = ?").run(user.id);
console.log(`Success! ${user.email} is now an admin.`);
