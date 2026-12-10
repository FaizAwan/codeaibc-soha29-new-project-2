// Thin wrapper around localStorage. All app data lives here.
const Store = {
  get(key, fallback = null) {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  },
  set(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  },
  remove(key) {
    localStorage.removeItem(key);
  },
};

// Keys used across the app
const KEYS = {
  USERS: "lim_users",          // { username: { password, avatar, displayName, createdAt } }
  SESSION: "lim_session",      // current username, or "guest"
  CHATS: "lim_chats",          // { username: [ { id, title, messages:[{role,text}], updatedAt } ] }
  ACTIVE: "lim_active_chat",   // { username: chatId }
  SETTINGS: "lim_settings",    // { lang, bg, voiceReply, pitch, rate, displayName }
  DASH: "lim_dash",            // { links:[], todos:[], notes:[], focusMinutes }
};

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}