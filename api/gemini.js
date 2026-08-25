export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const { prompt = "", json = false } = req.body || {};

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return res.status(500).json({ error: "Server: Gemini API key not configured (set GEMINI_API_KEY in Vercel)." });

  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const body = {
    contents: [{ parts: [{ text: String(prompt || "") }] }],
    generationConfig: json ? { responseMimeType: "application/json" } : {},
  };

  try {
    const r = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    const text = await r.text();
    if (!r.ok) return res.status(r.status).send(text);

    let data;
    try { data = JSON.parse(text); } catch { data = null; }
    const out = data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join("") || "";
    return res.status(200).json({ text: out, raw: data });
  } catch (err) {
    return res.status(500).json({ error: String(err?.message || err) });
  }
}
