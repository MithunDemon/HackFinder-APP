export default async function handler(req: { method?: string; body?: { text?: string } }, res: { status: (code: number) => { json: (data: unknown) => void } }) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(500).json({ error: 'GEMINI_API_KEY is not configured in Vercel Environment Variables.' });
    return;
  }

  const { text } = req.body || {};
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
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`;
    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
    });
    if (!resp.ok) {
      const errText = await resp.text();
      res.status(502).json({ error: `Gemini API error (${resp.status}): ${errText.slice(0, 150)}` });
      return;
    }
    const data = (await resp.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const raw = data.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const cleaned = raw.replace(/```json\s*/gi, '').replace(/```/g, '').trim();
    const fields = JSON.parse(cleaned);
    res.status(200).json({ fields });
  } catch (err) {
    res.status(502).json({ error: err instanceof Error ? err.message : 'AI extraction failed' });
  }
}
