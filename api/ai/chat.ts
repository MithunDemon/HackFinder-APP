export default async function handler(req: { method?: string; body?: { question?: string; hackathons?: unknown[] } }, res: { status: (code: number) => { json: (data: unknown) => void } }) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(500).json({ error: 'GEMINI_API_KEY is not configured in Vercel Environment Variables.' });
    return;
  }

  const { question, hackathons } = req.body || {};
  if (!question?.trim()) {
    res.status(400).json({ error: 'Please enter a question.' });
    return;
  }

  const context = JSON.stringify(hackathons || [], null, 2);
  const prompt = `You are HackNadu's helpful assistant. Answer the student's question using ONLY the published hackathons JSON below. If nothing matches, say so clearly. Keep your answer concise and friendly.

Published Hackathons:
${context}

Student Question: ${question}`;

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`;
    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
    });
    if (!resp.ok) {
      if (resp.status === 503 || resp.status === 429) {
        res.status(resp.status).json({ error: 'HackFinder AI is busy right now. Please try again in a few seconds!' });
        return;
      }
      const errText = await resp.text();
      res.status(502).json({ error: `Gemini API error (${resp.status}): ${errText.slice(0, 150)}` });
      return;
    }
    const data = (await resp.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const answer = data.candidates?.[0]?.content?.parts?.[0]?.text || 'No response.';
    res.status(200).json({ answer });
  } catch (err) {
    res.status(502).json({ error: err instanceof Error ? err.message : 'AI chat failed' });
  }
}
