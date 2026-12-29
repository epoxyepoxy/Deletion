/* Turns raw Wikipedia responses into one shape the UI understands. */
const Parser = {
  // Splits plain text with "== Heading ==" lines into sections.
  splitSections(fullText) {
    const lines = (fullText || "").split("\n");
    const sections = [];
    let current = { heading: "", body: [] };

    for (const line of lines) {
      const m = line.match(/^=+\s*(.+?)\s*=+$/);
      if (m) {
        if (current.heading || current.body.join("").trim()) {
          sections.push({ heading: current.heading, body: current.body.join("\n").trim() });
        }
        current = { heading: m[1], body: [] };
      } else {
        current.body.push(line);
      }
    }
    if (current.heading || current.body.join("").trim()) {
      sections.push({ heading: current.heading, body: current.body.join("\n").trim() });
    }
    return sections.filter(s => s.body);
  },

  buildArticle({ summary, fullText, categories, related, languages }) {
    return {
      title: summary.title,
      lang: API.lang,
      summary: summary.extract || "",
      image: summary.thumbnail?.source || null,
      url: summary.content_urls?.desktop?.page || "",
      sections: this.splitSections(fullText),
      categories: categories || [],
      related: related || [],
      languages: languages || [],
      fetchedAt: Date.now()
    };
  }
};
