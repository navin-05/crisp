// Client util to call our backend Gemini proxy.
// No API keys are used on the client; the server reads GEMINI_API_KEY.

export type ExtractResult = { name: string; email: string; phone: string };
export type GeneratedQuestion = { question: string; difficulty: 'Easy' | 'Medium' | 'Hard' };
const tryParseJson = (text: string) => {
  try { return JSON.parse(text); } catch {
    const m = text.match(/\{[\s\S]*\}/);
    if (m) {
      try { return JSON.parse(m[0]); } catch {}
    }
    return null;
  }
};

export async function geminiGenerateQuestions(
  difficulties: Array<'Easy' | 'Medium' | 'Hard'> = ['Easy','Easy','Medium','Medium','Hard','Hard']
): Promise<GeneratedQuestion[] | null> {
  try {
    const res = await fetch('http://localhost:8787/api/gemini/generate-questions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ difficulties }),
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Gemini questions proxy error ${res.status}: ${text}`);
    }
    const data = await res.json();
    if (Array.isArray(data)) {
      return data as GeneratedQuestion[];
    }
    return null;
  } catch (e) {
    console.error('Gemini generate questions error:', e);
    return null;
  }
}
 

export async function geminiExtractResume(resumeText: string): Promise<ExtractResult | null> {
  try {
    const res = await fetch("http://localhost:8787/api/gemini/extract", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resumeText }),
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Gemini proxy error ${res.status}: ${text}`);
    }
    const data = await res.json();
    const parsed = tryParseJson(JSON.stringify(data)) || data;
    return {
      name: parsed.name || "",
      email: parsed.email || "",
      phone: parsed.phone || "",
    };
  } catch (e) {
    console.error("Gemini extraction error:", e);
    return null;
  }
}
