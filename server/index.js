// Simple Express proxy to call Replicate securely from the server.
// Do NOT expose your Replicate token to the browser. Set REPLICATE_API_TOKEN in the server environment or .env (not VITE_ prefix).

import express from 'express';
import cors from 'cors';

const app = express();
app.use(cors());
app.use(express.json({ limit: '2mb' }));

const REPLICATE_BASE = 'https://api.replicate.com/v1';

const buildPrompt = (resumeText) => `Extract candidate info from the resume text. Return ONLY a JSON object (no markdown, no code fences, no extra text).

Schema:
{
  "name": "Full name of the candidate",
  "email": "Email address",
  "phone": "Phone number (digits only, may start with +country code)"
}

Rules:
- Use empty string for fields not found.
- Phone should be digits only optionally prefixed by +.

Resume text:
${resumeText}`;

const tryParseJson = (text) => {
  try { return JSON.parse(text); } catch (_) {}
  const m = text.match(/\{[\s\S]*\}/);
  if (m) { try { return JSON.parse(m[0]); } catch (_) {} }
  return null;
};

app.post('/api/replicate/extract', async (req, res) => {
  try {
    const token = process.env.REPLICATE_API_TOKEN;
    if (!token) {
      return res.status(500).json({ error: 'Server missing REPLICATE_API_TOKEN' });
    }
    const { resumeText } = req.body || {};
    if (!resumeText || typeof resumeText !== 'string') {
      return res.status(400).json({ error: 'resumeText is required' });
    }

    // 1) Get latest version
    const versionsRes = await fetch(`${REPLICATE_BASE}/models/anthropic/claude-4-sonnet/versions`, {
      headers: { Authorization: `Token ${token}` },
    });
    if (!versionsRes.ok) {
      const t = await versionsRes.text();
      return res.status(versionsRes.status).json({ error: 'versions failed', details: t });
    }
    const versions = await versionsRes.json();
    const version = versions?.results?.[0]?.id;
    if (!version) return res.status(500).json({ error: 'No model version found' });

    // 2) Create prediction
    const createRes = await fetch(`${REPLICATE_BASE}/predictions`, {
      method: 'POST',
      headers: {
        Authorization: `Token ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        version,
        input: {
          prompt: buildPrompt(resumeText),
          system_prompt: 'You are a helpful assistant that returns strict JSON only.',
        },
      }),
    });
    if (!createRes.ok) {
      const t = await createRes.text();
      return res.status(createRes.status).json({ error: 'create failed', details: t });
    }
    const created = await createRes.json();
    const predictionId = created?.id;
    if (!predictionId) return res.status(500).json({ error: 'No prediction id' });

    // 3) Poll
    let status = created.status;
    let output = created.output;
    const maxWaitMs = 45000;
    const start = Date.now();

    while (!output && status && ['starting', 'processing', 'queued'].includes(status) && Date.now() - start < maxWaitMs) {
      await new Promise((r) => setTimeout(r, 1500));
      const pollRes = await fetch(`${REPLICATE_BASE}/predictions/${predictionId}`, {
        headers: { Authorization: `Token ${token}` },
      });
      if (!pollRes.ok) {
        const t = await pollRes.text();
        return res.status(pollRes.status).json({ error: 'poll failed', details: t });
      }
      const polled = await pollRes.json();
      status = polled.status;
      output = polled.output;
      if (status === 'failed' || status === 'canceled') {
        return res.status(500).json({ error: `Prediction ${status}` });
      }
    }

    if (!output) return res.status(500).json({ error: 'No output from prediction' });

    let textOutput = '';
    if (typeof output === 'string') textOutput = output;
    else if (Array.isArray(output)) textOutput = output.join('\n');
    else textOutput = JSON.stringify(output);

    const parsed = tryParseJson(textOutput);
    if (!parsed) return res.status(502).json({ error: 'Model did not return valid JSON', raw: textOutput });

    return res.json({ name: parsed.name || '', email: parsed.email || '', phone: parsed.phone || '' });
  } catch (e) {
    console.error('Proxy error:', e);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Gemini proxy - extracts candidate info using Gemini on the server
app.post('/api/gemini/extract', async (req, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: 'Server missing GEMINI_API_KEY' });
    }
    const { resumeText } = req.body || {};
    if (!resumeText || typeof resumeText !== 'string') {
      return res.status(400).json({ error: 'resumeText is required' });
    }

    const model = 'gemini-1.5-flash-002';
    const prompt = `Extract candidate info from the resume text. Return ONLY a JSON object (no markdown, no code fences, no extra text).\n\nSchema:\n{\n  "name": "Full name of the candidate",\n  "email": "Email address",\n  "phone": "Phone number (digits only, may start with +country code)"\n}\n\nRules:\n- Use empty string for fields not found.\n- Phone should be digits only optionally prefixed by +.\n\nResume text:\n${resumeText}`;

    const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
      }),
    });
    if (!resp.ok) {
      const t = await resp.text();
      return res.status(resp.status).json({ error: 'gemini request failed', details: t });
    }
    const data = await resp.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';

    const tryParse = (s) => { try { return JSON.parse(s); } catch { const m = s.match(/\{[\s\S]*\}/); if (m) { try { return JSON.parse(m[0]); } catch {} } return null; } };
    const parsed = tryParse(text);
    if (!parsed) {
      return res.status(502).json({ error: 'Model did not return valid JSON', raw: text });
    }

    return res.json({ name: parsed.name || '', email: parsed.email || '', phone: parsed.phone || '' });
  } catch (e) {
    console.error('Gemini proxy error:', e);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Gemini - generate interview questions
app.post('/api/gemini/generate-questions', async (req, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return res.status(500).json({ error: 'Server missing GEMINI_API_KEY' });

    const { difficulties } = req.body || {};
    const diffs = Array.isArray(difficulties) && difficulties.length
      ? difficulties
      : ['Easy','Easy','Medium','Medium','Hard','Hard'];

    const model = 'gemini-1.5-flash-002';
    const prompt = `Generate interview questions as a JSON array. Return ONLY JSON, no markdown.\n\nEach item must be: {"question": string, "difficulty": "Easy"|"Medium"|"Hard"}.\nUse these difficulties in order: ${JSON.stringify(diffs)}. Do not include extra fields. Do not include numbering. Do not include code fences.`;

    const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
    });
    if (!resp.ok) {
      const t = await resp.text();
      return res.status(resp.status).json({ error: 'gemini request failed', details: t });
    }
    const data = await resp.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';

    const tryParse = (s) => { try { return JSON.parse(s); } catch { const m = s.match(/\[.*\]/s); if (m) { try { return JSON.parse(m[0]); } catch {} } return null; } };
    const parsed = tryParse(text);
    if (!parsed || !Array.isArray(parsed)) {
      return res.status(502).json({ error: 'Model did not return a JSON array', raw: text });
    }

    // Basic sanitize
    const cleaned = parsed
      .filter((it) => it && typeof it.question === 'string' && typeof it.difficulty === 'string')
      .map((it) => ({ question: String(it.question), difficulty: it.difficulty }));

    return res.json(cleaned);
  } catch (e) {
    console.error('Gemini questions proxy error:', e);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

const PORT = process.env.PORT || 8787;
app.listen(PORT, () => {
  console.log(`Replicate proxy running on http://localhost:${PORT}`);
});
