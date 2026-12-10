// Gojo-inspired personality engine. Rule-based, works fully offline.
// Produces replies in English, Japanese, or bilingual (EN + JP with romaji and translation).
// Also detects tool intents: add_task, start_timer, save_note.

const Personality = {
  phrases: {
    confident: {
      en: "Don't worry, I'm the strongest.",
      jp: "心配しないで。私が最強だから。",
      romaji: "Shinpai shinaide. Watashi ga saikyō dakara.",
    },
    encourage: {
      en: "You've got this. Even I believe in you — a little.",
      jp: "君ならできるよ。ちょっとだけ信じてあげる。",
      romaji: "Kimi nara dekiru yo. Chotto dake shinjite ageru.",
    },
    happy: {
      en: "Nice work! Who's the genius? …Oh right, me.",
      jp: "よくやった！天才は誰だって？…もちろん僕さ。",
      romaji: "Yoku yatta! Tensai wa dare datte? …Mochiron boku sa.",
    },
    greet: {
      en: "Hey there! Ready to do something limitless today?",
      jp: "やあ！今日も無限の可能性を見せてもらおうかな？",
      romaji: "Yā! Kyō mo mugen no kanōsei o misete morō ka na?",
    },
    thanks: {
      en: "Anytime. Don't get used to me being this nice, though.",
      jp: "どういたしまして。でも、あまり慣れないでね。",
      romaji: "Dō itashimashite. Demo, amari narenaide ne.",
    },
    unknown: {
      en: "Hmm, that one's beyond even my Limitless. Try asking it differently?",
      jp: "うーん、それは僕の無下限でも読めないな。言い方を変えてみて？",
      romaji: "Ūn, sore wa boku no Mugen de mo yomenai na. Iikata o kaete mite?",
    },
  },

  detect(text) {
    const t = text.toLowerCase();
    if (/^(hi|hello|hey|yo|こんにちは|やあ)/.test(t)) return "greet";
    if (/(thank|thanks|ありがとう|arigato)/.test(t)) return "thanks";
    return null;
  },

  // Parse tool-style commands from natural text.
  // Returns { type, payload } or null.
  parseAction(text) {
    const t = text.trim();
    let m = t.match(/^(?:add task|add todo|todo|タスク追加)[:\s]+(.+)$/i);
    if (m) return { type: "add_task", payload: m[1].trim() };

    m = t.match(/^(?:start timer|timer|focus|タイマー)\s*(\d{1,3})?/i);
    if (m) return { type: "start_timer", payload: parseInt(m[1] || "25", 10) };

    m = t.match(/^(?:save note|note|メモ)[:\s]+(.+)$/i);
    if (m) return { type: "save_note", payload: m[1].trim() };

    return null;
  },

  // Format a phrase by language mode.
  format(key, lang) {
    const p = this.phrases[key];
    if (!p) return "";
    if (lang === "jp") return p.jp;
    if (lang === "mixed") return `${p.en}\n${p.jp}\n(${p.romaji}) — ${p.en}`;
    return p.en;
  },

  // Build a reply for a user message. Returns { text, mood, action }.
  reply(userText, lang) {
    const action = this.parseAction(userText);
    if (action) {
      const text = this.actionReply(action, lang);
      return { text, mood: "happy", action };
    }

    const intent = this.detect(userText);
    if (intent) return { text: this.format(intent, lang), mood: "speaking", action: null };

    // Generic: confident, reassuring fallback with a little personality.
    const t = userText.toLowerCase();
    let key = "unknown";
    if (/(help|worry|stress|anxious|scared|怖|心配|不安)/.test(t)) key = "encourage";
    else if (/(strong|best|power|最強)/.test(t)) key = "confident";
    const base = this.format(key, lang);
    const tip = this.tipFor(t, lang);
    return { text: tip ? `${base}\n\n${tip}` : base, mood: "speaking", action: null };
  },

  tipFor(t, lang) {
    if (/(study|exam|test|勉強)/.test(t)) {
      return lang === "jp"
        ? "勉強なら、25分タイマーを回してみて。"
        : lang === "mixed"
        ? "勉強なら25分のタイマーをどうぞ。Try a 25-minute focus timer. (ベンキョウ)"
        : "For studying, try a 25-minute focus timer.";
    }
    if (/(plan|todo|task|tasks|予定)/.test(t)) {
      return lang === "jp"
        ? "タスクは「add task ○○」で追加できるよ。"
        : lang === "mixed"
        ? "You can say \"add task …\" to add to your list. (タスク追加)"
        : "Tip: say \"add task …\" to add something to your to-do list.";
    }
    return "";
  },

  actionReply(action, lang) {
    if (action.type === "add_task") {
      const en = `Added "${action.payload}" to your to-do list. Done in a blink.`;
      const jp = `「${action.payload}」をタスクに追加したよ。一瞬だったでしょ？`;
      return this.pick(en, jp, lang);
    }
    if (action.type === "start_timer") {
      const en = `Focus timer started for ${action.payload} minutes. No peeking at your phone.`;
      const jp = `${action.payload}分の集中タイマーを開始！スマホは見ないでね。`;
      return this.pick(en, jp, lang);
    }
    if (action.type === "save_note") {
      const en = `Note saved: "${action.payload}". I never forget — the Limitless remembers.`;
      const jp = `メモを保存したよ：「${action.payload}」。僕は忘れないからね。`;
      return this.pick(en, jp, lang);
    }
    return "";
  },

  pick(en, jp, lang) {
    if (lang === "jp") return jp;
    if (lang === "mixed") return `${en}\n${jp}`;
    return en;
  },
};