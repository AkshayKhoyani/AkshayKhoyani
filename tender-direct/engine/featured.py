"""Featured image (1536x1024 JPEG) rendered locally from featured.html with Playwright. No AI images."""
import json
import os
import subprocess

from td import inr, nice_date, PH

HERE = os.path.dirname(os.path.abspath(__file__))

ACCENT = {
    "Central Government": "#ff7a00", "State Government": "#f59e0b", "PSU": "#2563eb", "Bank": "#0ea5e9",
    "Municipal": "#16a34a", "Panchayat / Rural": "#65a30d", "Pvt Ltd": "#7c3aed", "MNC": "#db2777",
    "Society": "#14b8a6", "Education / Research": "#9333ea",
}
_P = {
    "landmark": '<path d="M3 22h18M6 18v-7m4 7v-7m4 7v-7m4 7v-7M2 11l10-7 10 7"/>',
    "factory": '<path d="M2 20h20M4 20V9l5 3V9l5 3V4h5v16"/>',
    "bank": '<path d="M3 21h18M5 21V10m4 11V10m6 11V10m4 11V10M2 10l10-6 10 6z"/>',
    "city": '<path d="M3 21h18M5 21V8l5-3v16M14 21V11h5v10"/>',
    "tree": '<path d="M12 22v-6M7 16h10l-5-12z"/>',
    "briefcase": '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/>',
    "building": '<path d="M4 22V4a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v18M15 9h4a1 1 0 0 1 1 1v12M8 7h2m-2 4h2m-2 4h2"/>',
    "users": '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8"/>',
    "cap": '<path d="M22 10 12 5 2 10l10 5 10-5zM6 12v5c3 2 9 2 12 0v-5"/>',
}
ICON = {"Central Government": "landmark", "State Government": "landmark", "PSU": "factory", "Bank": "bank",
        "Municipal": "city", "Panchayat / Rural": "tree", "Pvt Ltd": "briefcase", "MNC": "building",
        "Society": "users", "Education / Research": "cap"}


def _short(text, n=72):
    text = text.split(" | ")[0]
    if len(text) <= n:
        return text
    cut = text[:n].rsplit(" ", 1)[0]
    return cut.rstrip(" –-,") + "…"


def image_data(s):
    m = s["money"]
    chips = []
    if m.get("estimated_value") is not None:
        chips.append(["TENDER VALUE", inr(m["estimated_value"]), False])
    if m.get("emd_value") is not None:
        chips.append(["EMD", inr(m["emd_value"]), False])
    chips = chips[:2]
    chips.append(["LAST DATE", nice_date(s["deadline_date"]), True])
    icon = ICON.get(s["org_type"], "landmark")
    svg = f'<svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round">{_P[icon]}</svg>'
    return {
        "accent": ACCENT.get(s["org_type"], "#ff7a00"),
        "icon_svg": svg,
        "sticker": "NEW TENDER · " + (s.get("tender_type") or "BID NOW").upper(),
        "org": s["org_name"],
        "headline": _short(s.get("image_headline") or s["title"]),
        "chips": chips,
        "foot": f"{s['state']} · {s['org_type']} · tenderdirect.in",
    }


def template_json(data):
    """JSON for the inline <script> of featured.html; '</' escaped so text can never close the tag."""
    return json.dumps(data, ensure_ascii=False).replace("</", "<\\/")


def featured_image(s, path):
    tpl = open(os.path.join(HERE, "featured.html"), encoding="utf-8").read()
    tmp = os.path.abspath(path) + ".html"
    open(tmp, "w", encoding="utf-8").write(tpl.replace("__DATA__", template_json(image_data(s))))
    js = f"""
const {{ chromium }} = require('playwright');
(async () => {{ const b = await chromium.launch(); const p = await b.newPage({{ viewport: {{ width: 1536, height: 1024 }} }});
await p.goto('file://{tmp}'); await p.evaluate(() => document.fonts.ready);
await p.screenshot({{ path: '{os.path.abspath(path)}', type: 'jpeg', quality: 84 }}); await b.close(); }})();"""
    subprocess.run(["node", "-e", js], check=True)
    os.remove(tmp)
