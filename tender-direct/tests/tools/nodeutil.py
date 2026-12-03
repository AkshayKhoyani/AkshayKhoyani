import json, os, subprocess

TOOLS = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "theme", "tools")


def run(slug, js):
    """Load theme/tools/<slug>.js as a node module bound to `def` and evaluate `js` (must print JSON)."""
    src = f"const def = require({json.dumps(os.path.join(TOOLS, slug + '.js'))}); {js}"
    r = subprocess.run(["node", "-e", src], capture_output=True, text=True)
    assert r.returncode == 0, r.stderr
    return json.loads(r.stdout)
