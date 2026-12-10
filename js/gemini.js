// Direct browser connection to the Google Gemini REST API.
// The user pastes their own free key in Settings; it is stored only in localStorage.
const GEMINI_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";

const Gemini = {
  getKey() {
    const s = Store.get(KEYS.SETTINGS, {});
    return (s.geminiKey || "").trim();
  },

  setKey(key) {
    const s = Store.get(KEYS.SETTINGS, {});
    s.geminiKey = (key || "").trim();
    Store.set(KEYS.SETTINGS, s);
  },

  systemPrompt(lang) {
    const langRule =
      lang === "jp"
        ? "Reply only in Japanese."
        : lang === "mixed"
        ? "Reply bilingually: each key sentence in English, then Japanese, with romaji in parentheses."
        : "Reply in English.";
    return (
      "You are Gojo Satoru-inspired sorcerer companion inside a home-page assistant called Limitless. " +
      "Be confident, playful, witty and reassuring, with light teasing. Keep answers concise and helpful. " +
      langRule
    );
  },

  // history: [{ role: "user" | "bot", text }]
  // Returns the model's text. Throws Error with a readable message on failure.
  async ask(history, lang) {
    const key = this.getKey();
    if (!key) throw new Error("NO_KEY");

    const contents = history.map((m) => ({
      role: m.role === "bot" ? "model" : "user",
      parts: [{ text: m.text }],
    }));

    let res;
    try {
      res = await fetch(`${GEMINI_URL}?key=${encodeURIComponent(key)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: this.systemPrompt(lang) }] },
          contents,
        }),
      });
    } catch (e) {
      throw new Error("Network error: could not reach Gemini. Check your connection.");
    }

    let data = {};
    try {
      data = await res.json();
    } catch (e) {
      // non-JSON response; handled below
    }

    if (!res.ok) {
      const msg = (data.error && data.error.message) || `HTTP ${res.status}`;
      throw new Error(`Gemini API error: ${msg}`);
    }

    const text =
      data.candidates &&
      data.candidates[0] &&
      data.candidates[0].content &&
      data.candidates[0].content.parts &&
      data.candidates[0].content.parts.map((p) => p.text || "").join("");

    if (!text) throw new Error("Gemini returned an empty reply. Try rephrasing.");
    return text.trim();
  },
};