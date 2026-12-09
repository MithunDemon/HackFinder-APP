import type { Hackathon, Profile } from '../types/database';

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 1);
}

function buildTfIdfVector(tokens: string[], idf: Map<string, number>): Map<string, number> {
  const tf = new Map<string, number>();
  for (const t of tokens) {
    tf.set(t, (tf.get(t) || 0) + 1);
  }
  const vec = new Map<string, number>();
  for (const [term, count] of tf.entries()) {
    const idfVal = idf.get(term) || 1;
    vec.set(term, (count / tokens.length) * idfVal);
  }
  return vec;
}

function cosineSimilarity(a: Map<string, number>, b: Map<string, number>): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (const val of a.values()) normA += val * val;
  for (const val of b.values()) normB += val * val;
  for (const [k, valA] of a.entries()) {
    const valB = b.get(k);
    if (valB) dot += valA * valB;
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

export function recommendHackathons(profile: Profile | null, hackathons: Hackathon[]): Hackathon[] {
  if (!profile) return hackathons.slice(0, 3);

  const profileText = [
    profile.branch || '',
    ...(profile.skills || []),
    ...(profile.interests || []),
  ]
    .join(' ')
    .trim();

  if (!profileText) {
    // New user with no profile: show upcoming hackathons
    return [...hackathons].sort((a, b) => a.start_date.localeCompare(b.start_date)).slice(0, 3);
  }

  const docs = hackathons.map((h) =>
    tokenize(`${h.title} ${h.description} ${h.tags.join(' ')} ${h.eligibility}`)
  );
  const profileTokens = tokenize(profileText);

  // Compute IDF across all hackathon docs + profile
  const df = new Map<string, number>();
  const allDocs = [...docs, profileTokens];
  for (const doc of allDocs) {
    for (const term of new Set(doc)) {
      df.set(term, (df.get(term) || 0) + 1);
    }
  }
  const idf = new Map<string, number>();
  for (const [term, count] of df.entries()) {
    idf.set(term, Math.log((allDocs.length + 1) / (count + 1)) + 1);
  }

  const profileVec = buildTfIdfVector(profileTokens, idf);

  const scored = hackathons.map((h, i) => {
    const docVec = buildTfIdfVector(docs[i], idf);
    let score = cosineSimilarity(profileVec, docVec);
    if (profile.city && h.city.toLowerCase() === profile.city.toLowerCase()) {
      score += 0.25; // City boost
    }
    return { hackathon: h, score };
  });

  const sorted = scored.sort((a, b) => b.score - a.score);
  const matching = sorted.filter((s) => s.score > 0);
  const result = matching.length > 0 ? matching : sorted;
  return result.slice(0, 3).map((s) => s.hackathon);
}

export function findPossibleDuplicates(
  title: string,
  startDate: string,
  existing: Hackathon[],
  excludeId?: string | null
): Hackathon[] {
  const tokensA = new Set(tokenize(title));
  if (tokensA.size === 0) return [];

  return existing.filter((h) => {
    if (excludeId && h.id === excludeId) return false;
    const tokensB = new Set(tokenize(h.title));
    let intersection = 0;
    for (const t of tokensA) {
      if (tokensB.has(t)) intersection++;
    }
    const union = new Set([...tokensA, ...tokensB]).size;
    const jaccard = union > 0 ? intersection / union : 0;

    let closeDate = true;
    if (startDate && h.start_date) {
      const diffDays = Math.abs(
        (new Date(startDate).getTime() - new Date(h.start_date).getTime()) / (1000 * 60 * 60 * 24)
      );
      closeDate = diffDays <= 7;
    }

    return jaccard >= 0.5 && closeDate;
  });
}
