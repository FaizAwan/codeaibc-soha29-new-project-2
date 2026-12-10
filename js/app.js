// App wiring: chat, settings, auth buttons, and startup.
const App = {
  history: [],   // { role, text } for the current chat
  busy: false,

  init() {
    Dashboard.startClock();
    this.loadSettings();
    this.bindChat();
    this.bindSettings();
    this.bindAuth();
    this.renderAuthState();
    this.renderIntro();
  },

  // ---------- Settings ----------
  loadSettings() {
    const s = Store.get(KEYS.SETTINGS, {});
    const bgToggle = document.getElementById("bgToggle");
    if (bgToggle) bgToggle.checked = s.bg !== false;
    document.body.classList.toggle("bg-on", s.bg !== false);
    const langSelect = document.getElementById("langSelect");
    if (langSelect) langSelect.value = s.lang || "en";
    const keyInput = document.getElementById("geminiKey");
    if (keyInput) keyInput.value = Gemini.getKey();
    const nameInput = document.getElementById("displayName");
    if (nameInput) nameInput.value = (Auth.profile() || {}).displayName || "";
  },

  bindSettings() {
    const settingsBtn = document.getElementById("settingsBtn");
    if (settingsBtn) settingsBtn.onclick = () => this.openModal("settingsModal");

    const saveBtn = document.getElementById("saveSettings");
    if (saveBtn) {
      saveBtn.onclick = () => {
        const s = Store.get(KEYS.SETTINGS, {});
        s.lang = document.getElementById("langSelect").value;
        s.bg = document.getElementById("bgToggle").checked;
        Store.set(KEYS.SETTINGS, s);
        Gemini.setKey(document.getElementById("geminiKey").value);
        Auth.saveDisplayName(document.getElementById("displayName").value.trim());
        document.body.classList.toggle("bg-on", s.bg);
        this.closeModal("settingsModal");
        this.toast(Gemini.getKey() ? "Settings saved." : "Settings saved. Add your Gemini key to start chatting.");
        this.renderAuthState();
      };
    }

    document.querySelectorAll("[data-close]").forEach((btn) => {
      btn.onclick = () => this.closeModal(btn.dataset.close);
    });

    const toggleBg = document.getElementById("toggleBgBtn");
    if (toggleBg) {
      toggleBg.onclick = () => {
        const on = !document.body.classList.contains("bg-on");
        document.body.classList.toggle("bg-on", on);
        const s = Store.get(KEYS.SETTINGS, {});
        s.bg = on;
        Store.set(KEYS.SETTINGS, s);
      };
    }
  },

  // ---------- Auth ----------
  bindAuth() {
    const authBtn = document.getElementById("authBtn");
    if (authBtn) authBtn.onclick = () => this.openModal("authModal");

    const form = document.getElementById("authForm");
    const switchLink = document.getElementById("authSwitch");
    let mode = "login";
    if (switchLink) {
      switchLink.onclick = (e) => {
        e.preventDefault();
        mode = mode === "login" ? "signup" : "login";
        document.getElementById("authTitle").textContent = mode === "login" ? "Log In" : "Sign Up";
        document.getElementById("authSubmit").textContent = mode === "login" ? "Log In" : "Sign Up";
        switchLink.textContent = mode === "login" ? "Need an account? Sign Up" : "Have an account? Log In";
      };
    }
    if (form) {
      form.onsubmit = (e) => {
        e.preventDefault();
        const u = document.getElementById("authUser").value;
        const p = document.getElementById("authPass").value;
        const res = mode === "login" ? Auth.logIn(u, p) : Auth.signUp(u, p);
        const err = document.getElementById("authError");
        if (!res.ok) {
          err.textContent = res.error;
          err.classList.remove("hidden");
          return;
        }
        err.classList.add("hidden");
        this.closeModal("authModal");
        this.renderAuthState();
      };
    }

    const guest = document.getElementById("guestBtn");
    if (guest) guest.onclick = () => { Auth.guest(); this.closeModal("authModal"); this.renderAuthState(); };
    const google = document.getElementById("googleBtn");
    if (google) google.onclick = () => { Auth.google(); this.closeModal("authModal"); this.renderAuthState(); };
    const logout = document.getElementById("logoutBtn");
    if (logout) logout.onclick = () => { Auth.logOut(); this.closeModal("authModal"); this.renderAuthState(); };
  },

  renderAuthState() {
    const profile = Auth.profile();
    const authBtn = document.getElementById("authBtn");
    if (authBtn) authBtn.textContent = profile ? profile.displayName : "Log In / Sign Up";
    const logout = document.getElementById("logoutBtn");
    if (logout) logout.classList.toggle("hidden", !profile);
  },

  // ---------- Chat ----------
  bindChat() {
    const composer = document.getElementById("composer");
    const input = document.getElementById("chatInput");
    if (composer) {
      composer.onsubmit = (e) => {
        e.preventDefault();
        this.send();
      };
    }
    if (input) {
      input.onkeydown = (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
          e.preventDefault();
          this.send();
        }
      };
    }
    const newChat = document.getElementById("newChatBtn");
    if (newChat) newChat.onclick = () => this.newChat();
  },

  renderIntro() {
    if (!Gemini.getKey()) {
      this.addBubble(
        "bot",
        "Hey there! I'm Gojo-style sorcerer companion, and I'm the strongest. " +
          "But first I need a Gemini API key to talk to you. " +
          "Click the ⚙ gear icon in the top bar and paste your free Gemini API key. Easy."
      );
    } else {
      this.addBubble("bot", "Hey there! Ready to do something limitless today?");
    }
  },

  newChat() {
    this.history = [];
    document.getElementById("messages").innerHTML = "";
    this.renderIntro();
  },

  addBubble(role, text, extraClass) {
    const box = document.getElementById("messages");
    const div = document.createElement("div");
    div.className = `msg ${role}${extraClass ? " " + extraClass : ""}`;
    div.textContent = text;
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
    return div;
  },

  async send() {
    if (this.busy) return;
    const input = document.getElementById("chatInput");
    const text = input.value.trim();
    if (!text) return;
    input.value = "";

    this.addBubble("user", text);
    this.history.push({ role: "user", text });

    // No key yet: friendly Gojo prompt instead of calling the API.
    if (!Gemini.getKey()) {
      this.addBubble(
        "bot",
        "Oi, you forgot the key! Click the ⚙ gear icon, paste your free Gemini API key into the Gemini API Key box, and hit Save. Then I'll answer everything. Don't worry, I'm the strongest."
      );
      return;
    }

    this.busy = true;
    const thinking = this.addBubble("bot", "Thinking…", "typing");
    this.setMood("thinking");
    try {
      const lang = (Store.get(KEYS.SETTINGS, {}).lang) || "en";
      const reply = await Gemini.ask(this.history, lang);
      thinking.remove();
      this.addBubble("bot", reply);
      this.history.push({ role: "bot", text: reply });
      this.setMood("happy");
    } catch (err) {
      thinking.remove();
      if (err.message === "NO_KEY") {
        this.addBubble("bot", "Please add your Gemini API key in the ⚙ gear icon first.");
      } else {
        // Show the API error inside the chat bubble.
        this.addBubble("bot", `⚠ ${err.message}`, "error");
      }
      this.setMood("idle");
    } finally {
      this.busy = false;
    }
  },

  setMood(mood) {
    const stage = document.getElementById("avatarStage");
    const label = document.getElementById("moodLabel");
    if (stage) stage.className = `avatar-stage mood-${mood}`;
    if (label) label.textContent = mood;
    if (mood === "happy") setTimeout(() => this.setMood("idle"), 2500);
  },

  // ---------- Helpers ----------
  openModal(id) {
    document.getElementById(id).classList.remove("hidden");
  },
  closeModal(id) {
    document.getElementById(id).classList.add("hidden");
  },
  toast(text) {
    const t = document.getElementById("toast");
    t.textContent = text;
    t.classList.remove("hidden");
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => t.classList.add("hidden"), 2600);
  },
};

document.addEventListener("DOMContentLoaded", () => App.init());