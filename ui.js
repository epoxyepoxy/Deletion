/* Renders data into the page. Never calls the network directly. */
const UI = {
  els: {
    results: () => document.getElementById("results"),
    status: () => document.getElementById("status"),
    article: () => document.getElementById("article"),
    favorites: () => document.getElementById("favorites"),
    favList: () => document.getElementById("favList")
  },

  el(tag, attrs = {}, text) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "class") node.className = v;
      else node.setAttribute(k, v);
    }
    if (text !== undefined) node.textContent = text;
    return node;
  },

  setStatus(message, isError = false) {
    const s = this.els.status();
    s.textContent = message;
    s.classList.toggle("is-error", isError);
  },

  clearAll() {
    this.els.results().replaceChildren();
    this.els.article().hidden = true;
    this.els.article().replaceChildren();
    this.setStatus("");
  },

  showLoading() {
    this.clearAll();
    this.setStatus("جارٍ التحميل...");
  },

  showError(message) {
    this.setStatus(message, true);
  },

  showResults(items, onPick) {
    const box = this.els.results();
    box.replaceChildren();
    this.setStatus(items.length ? "" : "لا توجد نتائج. جرّب كلمة أخرى.");

    items.forEach(item => {
      const btn = this.el("button", { type: "button", class: "result" });
      btn.append(
        this.el("span", { class: "result-title" }, item.title),
        this.el("span", { class: "result-desc" }, item.description)
      );
      btn.addEventListener("click", () => onPick(item.title));
      box.append(btn);
    });
  },

  showArticle(article, handlers) {
    const root = this.els.article();
    root.replaceChildren();
    this.els.results().replaceChildren();
    this.setStatus("");

    const head = this.el("div", { class: "article-head" });
    const textCol = this.el("div");
    textCol.append(this.el("h2", {}, article.title));

    const isSaved = Favorites.has(article.lang, article.title);
    const tools = this.el("div", { class: "tools" });
    const favBtn = this.el("button", {
      type: "button",
      class: "btn" + (isSaved ? " is-on" : ""),
      "aria-pressed": String(isSaved)
    }, isSaved ? "★ في المفضلة" : "☆ حفظ في المفضلة");
    favBtn.addEventListener("click", () => handlers.onToggleFav(article));

    const exportBtn = this.el("button", { type: "button", class: "btn" }, "تصدير JSON");
    exportBtn.addEventListener("click", () => handlers.onExport(article));

    const closeBtn = this.el("button", { type: "button", class: "btn" }, "رجوع");
    closeBtn.addEventListener("click", handlers.onClose);

    tools.append(favBtn, exportBtn, closeBtn);
    textCol.append(this.el("p", { class: "summary" }, article.summary));

    const meta = this.el("p", { class: "meta-line" });
    meta.append("المصدر: ");
    const link = this.el("a", { href: article.url, target: "_blank", rel: "noopener" }, "ويكيبيديا");
    meta.append(link, " · CC BY-SA 4.0");
    textCol.append(meta, tools);
    head.append(textCol);

    if (article.image) {
      head.append(this.el("img", {
        class: "article-thumb",
        src: article.image,
        alt: article.title,
        loading: "lazy"
      }));
    }
    root.append(head);

    if (article.categories.length) {
      root.append(this.el("p", { class: "label" }, "التصنيفات"));
      root.append(this._chips(article.categories));
    }

    if (article.languages.length) {
      root.append(this.el("p", { class: "label" }, "متوفرة بلغات أخرى"));
      const list = this.el("ul", { class: "chips" });
      article.languages.forEach(l => {
        const li = this.el("li");
        li.textContent = `${l.lang}: ${l.title}`;
        li.style.cursor = "pointer";
        li.addEventListener("click", () => handlers.onOpenLang(l.lang, l.title));
        list.append(li);
      });
      root.append(list);
    }

    article.sections.forEach((sec, i) => {
      const wrap = this.el("div", { class: "section" });
      if (sec.heading) {
        const h = this.el("h3");
        const toggle = this.el("button", {
          type: "button",
          class: "section-title-toggle",
          "aria-expanded": i < 2 ? "true" : "false"
        }, sec.heading);
        const body = this.el("p", {}, sec.body);
        body.hidden = i >= 2; // first two sections open, the rest collapsed
        toggle.addEventListener("click", () => {
          const open = body.hidden;
          body.hidden = !open;
          toggle.setAttribute("aria-expanded", String(open));
        });
        h.append(toggle);
        wrap.append(h, body);
      } else {
        wrap.append(this.el("p", {}, sec.body));
      }
      root.append(wrap);
    });

    if (article.related.length) {
      root.append(this.el("p", { class: "label" }, "مقالات مرتبطة"));
      root.append(this._chips(article.related, handlers.onOpenTitle));
    }

    root.hidden = false;
    root.scrollIntoView({ behavior: "smooth", block: "start" });
  },

  _chips(items, onClick) {
    const list = this.el("ul", { class: "chips" });
    items.forEach(text => {
      const li = this.el("li", {}, text);
      if (onClick) {
        li.style.cursor = "pointer";
        li.addEventListener("click", () => onClick(text));
      }
      list.append(li);
    });
    return list;
  },

  renderFavorites(items, onOpen) {
    const section = this.els.favorites();
    const list = this.els.favList();
    list.replaceChildren();
    section.hidden = items.length === 0;

    items.forEach(f => {
      const li = this.el("li");
      const btn = this.el("button", { type: "button" }, `${f.title}  (${f.lang})`);
      btn.addEventListener("click", () => onOpen(f.lang, f.title));
      li.append(btn);
      list.append(li);
    });
  },

  downloadJSON(article) {
    const blob = new Blob([JSON.stringify(article, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = this.el("a", { href: url, download: `${article.title}.json` });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
};
