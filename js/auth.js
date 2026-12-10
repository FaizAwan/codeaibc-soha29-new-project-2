// Local accounts, guest mode and a Google-style demo sign-in.
const Auth = {
  current() {
    return Store.get(KEYS.SESSION, null);
  },

  isGuest() {
    return this.current() === "guest";
  },

  // Returns { ok, error }
  signUp(username, password) {
    username = (username || "").trim();
    if (!username || !password) return { ok: false, error: "Enter a username and password." };
    if (password.length < 4) return { ok: false, error: "Password must be at least 4 characters." };
    const users = Store.get(KEYS.USERS, {});
    if (users[username]) return { ok: false, error: "That username is taken." };
    users[username] = { password, avatar: null, displayName: username, createdAt: Date.now() };
    Store.set(KEYS.USERS, users);
    Store.set(KEYS.SESSION, username);
    return { ok: true };
  },

  logIn(username, password) {
    username = (username || "").trim();
    const users = Store.get(KEYS.USERS, {});
    const user = users[username];
    if (!user || user.password !== password) {
      return { ok: false, error: "Wrong username or password." };
    }
    Store.set(KEYS.SESSION, username);
    return { ok: true };
  },

  guest() {
    Store.set(KEYS.SESSION, "guest");
    return { ok: true };
  },

  google() {
    // Demo only: creates a persistent "google" account using a fixed name.
    const name = "google_user";
    const users = Store.get(KEYS.USERS, {});
    if (!users[name]) {
      users[name] = { password: null, avatar: null, displayName: "Google User", createdAt: Date.now() };
      Store.set(KEYS.USERS, users);
    }
    Store.set(KEYS.SESSION, name);
    return { ok: true };
  },

  logOut() {
    Store.remove(KEYS.SESSION);
  },

  profile() {
    const session = this.current();
    if (!session) return null;
    if (session === "guest") return { username: "guest", displayName: "Guest", avatar: null };
    const users = Store.get(KEYS.USERS, {});
    const u = users[session];
    if (!u) return null;
    return { username: session, displayName: u.displayName || session, avatar: u.avatar || null };
  },

  saveAvatar(dataUrl) {
    const session = this.current();
    if (!session || session === "guest") {
      // Guests keep avatar in settings instead
      const s = Store.get(KEYS.SETTINGS, {});
      s.avatar = dataUrl;
      Store.set(KEYS.SETTINGS, s);
      return;
    }
    const users = Store.get(KEYS.USERS, {});
    if (users[session]) {
      users[session].avatar = dataUrl;
      Store.set(KEYS.USERS, users);
    }
  },

  clearAvatar() {
    const session = this.current();
    if (session && session !== "guest") {
      const users = Store.get(KEYS.USERS, {});
      if (users[session]) {
        users[session].avatar = null;
        Store.set(KEYS.USERS, users);
      }
    }
    const s = Store.get(KEYS.SETTINGS, {});
    delete s.avatar;
    Store.set(KEYS.SETTINGS, s);
  },

  getAvatar() {
    const session = this.current();
    if (session && session !== "guest") {
      const users = Store.get(KEYS.USERS, {});
      return users[session] ? users[session].avatar : null;
    }
    return Store.get(KEYS.SETTINGS, {}).avatar || null;
  },

  saveDisplayName(name) {
    const session = this.current();
    if (session && session !== "guest") {
      const users = Store.get(KEYS.USERS, {});
      if (users[session]) {
        users[session].displayName = name || session;
        Store.set(KEYS.USERS, users);
      }
    }
  },
};