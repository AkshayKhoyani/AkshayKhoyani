# Brief: keyword-targeted on-page SEO rewrite (toolkitforall.com)

Working dir: /tmp/claude-0/-home-user-AkshayKhoyani/19c28d96-1418-54f3-b5d4-d1acc1e5e900/scratchpad. Do NOT touch the website. Only write your output file.

Read the rules in /home/user/AkshayKhoyani/toolkitforall/STANDARDS.md, section 8 (PRO SEO) – follow them exactly (Google helpful content, no stuffing, no fake claims).

Inputs:
- `kw/tools.json` – every tool: id, slug, title (H1), seo_title, meta_desc, focus, faqs (current questions), how (steps), short (description), cat.
- `kw/suggest.json` – Google Autocomplete suggestions (India) per slug, for several seed queries.
- To know what a tool really does: for custom browser tools read `tools/<slug>.html` and `newtools/<slug>.json` if they exist; otherwise use the tool's fields/how/faqs in tools.json, and you may curl the live page https://toolkitforall.com/tools/<slug>/ (a few at most).

For EACH slug in your batch, output (object keyed by slug):
- "primary": the best primary keyword (lowercase), chosen from real autocomplete data with clear search intent matching the tool; it must be UNIQUE within your batch and should not equal another tool's obvious keyword (no cannibalisation). Ignore competitor brands (ilovepdf, smallpdf, adobe, sejda, online2pdf, canva…) and irrelevant suggestions.
- "secondary": 3–6 long-tail keywords from the suggestions that this tool genuinely satisfies (e.g. "pdf to jpg converter 100 kb" only if the tool can control size/quality – otherwise skip).
- "seo_title": ≤ 60 chars, starts with the primary keyword (natural casing), adds a strong benefit/modifier ("Free", "Online", "No Upload", "High Quality"…).
- "meta_description": 140–158 chars, primary + one secondary keyword, benefit + soft CTA, no double quotes.
- "intro": 80–120 words, primary keyword in the first sentence, 2–3 secondary keywords used naturally, specific and helpful (who it's for, an Indian example where natural). Plain text. Must only describe features that exist.
- "extra_faqs": 2 NEW [question, answer] pairs targeting long-tail/question queries from the suggestions (e.g. "How to … kaise" may be phrased in English like "How do I … on mobile?"), answers 30–60 words, accurate. Don't duplicate existing questions in tools.json.
- "alt": a descriptive image alt text (≤ 110 chars) containing the primary keyword.

Write your output to the file named in your task (JSON, validated: lengths, uniqueness of primary within batch, no double quotes in meta). Report: count, any tools where suggestions were empty/irrelevant (then use the best natural keyword), and anything you were unsure about.
