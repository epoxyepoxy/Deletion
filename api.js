/* Only network calls to Wikipedia live here. No DOM access. */
const API = {
  lang: "ar",

  base() {
    return `https://${this.lang}.wikipedia.org`;
  },

  async _json(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`خطأ في الاتصال (${res.status})`);
    return res.json();
  },

  _firstPage(data) {
    const page = Object.values(data.query?.pages || {})[0];
    if (!page || page.missing !== undefined) {
      throw new Error("المقالة غير موجودة");
    }
    return page;
  },

  async search(query, limit = 8) {
    const url = `${this.base()}/w/api.php?action=opensearch&format=json&origin=*&limit=${limit}&search=${encodeURIComponent(query)}`;
    const [, titles, descriptions, links] = await this._json(url);
    return titles.map((t, i) => ({
      title: t,
      description: descriptions[i] || "",
      url: links[i]
    }));
  },

  async summary(title) {
    const url = `${this.base()}/api/rest_v1/page/summary/${encodeURIComponent(title)}`;
    const res = await fetch(url);
    if (res.status === 404) throw new Error("المقالة غير موجودة");
    if (!res.ok) throw new Error(`خطأ في الاتصال (${res.status})`);
    return res.json();
  },

  async fullText(title) {
    const url = `${this.base()}/w/api.php?action=query&prop=extracts&explaintext=1&format=json&origin=*&titles=${encodeURIComponent(title)}`;
    const page = this._firstPage(await this._json(url));
    return page.extract || "";
  },

  async categories(title) {
    const url = `${this.base()}/w/api.php?action=query&prop=categories&format=json&origin=*&cllimit=20&titles=${encodeURIComponent(title)}`;
    const page = this._firstPage(await this._json(url));
    return (page.categories || []).map(c => c.title.replace(/^[^:]+:/, ""));
  },

  async links(title, limit = 10) {
    const url = `${this.base()}/w/api.php?action=query&prop=links&pllimit=${limit}&plnamespace=0&format=json&origin=*&titles=${encodeURIComponent(title)}`;
    const page = this._firstPage(await this._json(url));
    return (page.links || []).map(l => l.title);
  },

  async languages(title) {
    const url = `${this.base()}/w/api.php?action=query&prop=langlinks&lllimit=50&format=json&origin=*&titles=${encodeURIComponent(title)}`;
    const page = this._firstPage(await this._json(url));
    return (page.langlinks || []).map(l => ({ lang: l.lang, title: l["*"] }));
  }
};
