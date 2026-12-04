"""Small edits to the live bridge config (page 1409): python3 cfg_set.py '<json patch for replace>' [meta_pixel=ID]. Keeps a local copy in bridge-config.json."""
import json, os, subprocess, sys
S = "https://tradenestnaturals.com/wp-json/wp/v2/pages/1409"
D = os.path.dirname(os.path.abspath(__file__))
raw = json.loads(subprocess.run(["curl", "-s", S + "?context=edit&_fields=content"], capture_output=True, text=True).stdout)["content"]["raw"]
cfg = json.loads(raw.split("<!-- tn-config -->")[1].split("<!-- /tn-config -->")[0])
for a in sys.argv[1:]:
    if a.startswith("meta_pixel="):
        cfg["meta_pixel"] = a.split("=", 1)[1]
    else:
        cfg["replace"].update(json.loads(a))
r = subprocess.run(["curl", "-s", "-o", "/dev/null", "-w", "%{http_code}", "-X", "POST", S, "-H", "Content-Type: application/json", "--data-binary", "@-"],
                   input=json.dumps({"content": "<!-- tn-config -->" + json.dumps(cfg, ensure_ascii=False) + "<!-- /tn-config -->"}), capture_output=True, text=True)
json.dump(cfg, open(os.path.join(D, "bridge-config.json"), "w"), ensure_ascii=False, indent=1)
print("config", r.stdout)
