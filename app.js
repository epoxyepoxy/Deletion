/* Main controller: connects API, cache, parser and UI. */
const App = {
  currentTitle: null,
  searchTimer: null,

  async openArticle(title, lang = API.lang) {
    API.lang = lang;
    this.currentTitle = title;
    document.querySelectorAll(".lang-btn").forEach(b =>
      b.classList.toggle("is-active", b.dataset.lang === lang)
    );

    const cached = Cache.get(lang, title);
    if (cached) return this.render(cached);

    UI.showLoading();
    try {
      const [summary, fullText, categories, related, languages] = await Promise.all([
        API.summary(title),
        API.fullText(title),
        API.categories(title).catch(() => []),
        API.links(title).catch(() => []),
        API.languages(title).catch(() => [])
      ]);
      const article = Parser.buildArticle({ summary, fullText, categories, related, languages });
      Cache.set(lang, title, article);
      this.render(article);
    } catch (err) {
      UI.showError(err.message);
    }
  },

  render(article) {
    UI.showArticle(article, {
      onToggleFav: a => {
        Favorites.toggle(a.lang, a.title);
        this.render(a);
        this.renderFavorites();
      },
      onExport: a => UI.downloadJSON(a),
      onClose: () => this.closeArticle(),
      onOpenLang: (lang, title) => this.openArticle(title, lang),
      onOpenTitle: title => this.openArticle(title, API.lang)
    });
  },

  closeArticle() {
    UI.clearAll();
    document.getElementById("searchInput").focus();
  },

  renderFavorites() {
    UI.renderFavorites(Favorites.all(), (lang, title) => this.openArticle(title, lang));
  },

  // Debounced search: waits 400 ms after the last keystroke.
  onSearchInput(value) {
    clearTimeout(this.searchTimer);
    const q = value.trim();
    if (q.length < 2) {
      UI.clearAll();
      return;
    }
    this.searchTimer = setTimeout(() => this.runSearch(q), 400);
  },

  async runSearch(q) {
    try {
      UI.setStatus("جارٍ البحث...");
      const items = await API.search(q);
      UI.showResults(items, title => this.openArticle(title));
    } catch (err) {
      UI.showError("تعذّر البحث. تحقق من الاتصال بالإنترنت.");
    }
  },

  init() {
    document.getElementById("searchForm").addEventListener("submit", e => {
      e.preventDefault();
      const q = e.target.query.value.trim();
      if (q) this.runSearch(q);
    });

    document.getElementById("searchInput").addEventListener("input", e =>
      this.onSearchInput(e.target.value)
    );

    document.querySelectorAll(".lang-btn").forEach(btn =>
      btn.addEventListener("click", () => {
        API.lang = btn.dataset.lang;
        document.querySelectorAll(".lang-btn").forEach(b =>
          b.classList.toggle("is-active", b === btn)
        );
        const q = document.getElementById("searchInput").value.trim();
        if (q) this.runSearch(q);
      })
    );

    this.renderFavorites();
  }
};

document.addEventListener("DOMContentLoaded", () => App.init());
