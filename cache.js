/* Small localStorage cache with expiry. Keys are namespaced by language. */
const Cache = {
  TTL: 24 * 60 * 60 * 1000,

  _key(lang, title) {
    return `wiki:${lang}:${title}`;
  },

  get(lang, title) {
    try {
      const raw = localStorage.getItem(this._key(lang, title));
      if (!raw) return null;
      const item = JSON.parse(raw);
      if (Date.now() - item.savedAt > this.TTL) {
        localStorage.removeItem(this._key(lang, title));
        return null;
      }
      return item.value;
    } catch {
      return null;
    }
  },

  set(lang, title, value) {
    try {
      localStorage.setItem(
        this._key(lang, title),
        JSON.stringify({ value, savedAt: Date.now() })
      );
    } catch {
      // Storage full or blocked: the app still works without cache.
    }
  }
};

/* Favorites are stored as a list of { lang, title } objects. */
const Favorites = {
  KEY: "wiki:favorites",

  all() {
    try {
      return JSON.parse(localStorage.getItem(this.KEY)) || [];
    } catch {
      return [];
    }
  },

  has(lang, title) {
    return this.all().some(f => f.lang === lang && f.title === title);
  },

  toggle(lang, title) {
    const list = this.all();
    const idx = list.findIndex(f => f.lang === lang && f.title === title);
    if (idx >= 0) list.splice(idx, 1);
    else list.push({ lang, title });
    try {
      localStorage.setItem(this.KEY, JSON.stringify(list));
    } catch {
      // ignore
    }
    return idx < 0; // true means now saved
  }
};
