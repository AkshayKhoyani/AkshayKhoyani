"""Merge landing/premium_lp.css into the bridge config page (1409) css, between /*tnlp*/ markers. Backs up live config."""
import json, os, re, subprocess
S = "https://tradenestnaturals.com/wp-json/wp/v2/pages/1409"
D = os.path.dirname(os.path.abspath(__file__))
raw = json.loads(subprocess.run(["curl", "-s", S + "?context=edit&_fields=content"], capture_output=True, text=True).stdout)["content"]["raw"]
cfg = json.loads(raw.split("<!-- tn-config -->")[1].split("<!-- /tn-config -->")[0])
json.dump(cfg, open(os.path.join(D, "..", "mu-plugins", "bridge-config.json"), "w"), ensure_ascii=False, indent=1)
css = re.sub(r"/\*.*?\*/", "", open(os.path.join(D, "premium_lp.css")).read(), flags=re.S)
css = re.sub(r"\s*\n\s*", "", css).strip()
base = re.sub(r"/\*tnlp\*/.*?/\*/tnlp\*/", "", cfg["css"], flags=re.S)
cfg["css"] = base + "/*tnlp*/" + css + "/*/tnlp*/"
r = subprocess.run(["curl", "-s", "-o", "/dev/null", "-w", "%{http_code}", "-X", "POST", S, "-H", "Content-Type: application/json", "--data-binary", "@-"],
                   input=json.dumps({"content": "<!-- tn-config -->" + json.dumps(cfg, ensure_ascii=False) + "<!-- /tn-config -->"}), capture_output=True, text=True)
json.dump(cfg, open(os.path.join(D, "..", "mu-plugins", "bridge-config.json"), "w"), ensure_ascii=False, indent=1)
print("config", r.stdout, len(cfg["css"]))
