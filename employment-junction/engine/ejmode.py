"""Application mode (online / offline / walk-in / email) read from a job page's own text."""
import re


def apply_mode(job):
    """Application mode from the page's own 'Application Mode' line, else its title, else its text."""
    c = (job.get("content") or {}).get("raw", "")
    # ignore our own generated blocks and buttons (they may say "Apply Online" for other jobs / old labels)
    c = re.sub(r"<!-- ej-(hindi|related|mock2?) -->.*?<!-- /ej-\1 -->", "", c, flags=re.S)
    c = re.sub(r'<a class="ejp-btn[^"]*"[^>]*>.*?</a>', "", c, flags=re.S)
    c = re.sub(r'<a [^>]*(wa\.me|t\.me|telegram)[^>]*>.*?</a>', "", c, flags=re.S)
    t = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", c)).lower()

    def classify(x):
        if re.search(r"walk[- ]?in", x):
            return "walkin"
        if re.search(r"offline|by post|speed post|registered post|courier|by hand", x):
            return "offline"
        if re.search(r"online", x):
            return "online"
        return ""
    m = re.search(r"(?:application|apply) mode\s*:?\s*(.{0,50})", t)
    if m:
        v = m.group(1)
        for key, pat in (("online", r"online"), ("walkin", r"walk[- ]?in"), ("email", r"(by )?e-?mail"),
                         ("offline", r"offline|registered post|speed post|sealed|by post|by hand|in person")):
            if re.match(pat, v):
                return key
    ttl = (job.get("title") or {}).get("raw", "").lower()
    m = re.search(r"(apply online|apply offline|walk-?in)", ttl)
    if m:
        return classify(m.group(1))
    if re.search(r"walk[- ]?in interview", t):
        return "walkin"
    if re.search(r"apply (offline|by post)|application (form )?(must|should) be sent|speed post|registered post", t):
        return "offline"
    if re.search(r"apply online|online application|register online", t):
        return "online"
    return ""



LABEL = {"online": "📝 Apply Online", "walkin": "📝 Walk-in Details & Form", "offline": "📝 Apply Offline (Form & Address)",
         "email": "📝 Apply by Email – Details", "": "📝 How to Apply"}


def apply_label(job):
    return LABEL[apply_mode(job)]
