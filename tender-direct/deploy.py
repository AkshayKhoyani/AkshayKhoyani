"""Pull / push TenderDirect theme + plugin files to Hostinger through the file-browser API.

Credentials: TD_UPLOAD_JSON points to a JSON file {url, auth_key, rest_auth_key} written by an
interactive session from Hostinger's hosting_files_generate-upload-url. Never commit that file.

Usage:
  python3 deploy.py --pull                 # download server theme + plugin into theme/ and plugin/
  python3 deploy.py <local> [<local>...]   # lint + upload these files (paths relative to tender-direct/)
  python3 deploy.py --theme                # lint + upload every file under theme/ that differs from the server
"""
import json
import os
import subprocess
import sys
import urllib.parse
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
MAP = [  # local prefix -> remote prefix (under public_html)
    ("theme/mu/", "wp-content/mu-plugins/"),
    ("theme/", "wp-content/themes/tenderdirect/"),
    ("plugin/", "wp-content/plugins/tenderdirect-sync/"),
]
SKIP = {"sample-tenders.csv", "screenshot.png"}


def remote_for(local):
    for lp, rp in MAP:
        if local.startswith(lp):
            return rp + local[len(lp):]
    raise ValueError("not a deployable path: " + local)


def lint(paths):
    ok = True
    for p in paths:
        if p.endswith(".php"):
            r = subprocess.run(["php", "-l", p], capture_output=True, text=True)
            if r.returncode != 0:
                print(r.stdout.strip() or r.stderr.strip())
                ok = False
    return ok


def _auth():
    a = json.load(open(os.environ["TD_UPLOAD_JSON"]))
    return a["url"].rsplit("/tus/", 1)[0], {"X-Auth": a["auth_key"], "X-Auth-Rest": a["rest_auth_key"]}, a["url"]


def _get(path):
    base, h, _ = _auth()
    r = urllib.request.Request(base + "/" + urllib.parse.quote(path), headers=h)
    with urllib.request.urlopen(r, timeout=60) as resp:
        return resp.read()


def list_remote(remote_dir):
    items = json.loads(_get("resources/public_html/" + remote_dir.rstrip("/") + "/"))["items"]
    out = []
    for it in items:
        rel = it["path"].split("/public_html/", 1)[1]
        out += list_remote(rel) if it["isDir"] else [rel]
    return out


def fetch(remote):
    return _get("raw/public_html/" + remote)


def upload(local_abs, remote):
    _, h, tus = _auth()
    data = open(local_abs, "rb").read()
    url = tus + "/" + urllib.parse.quote(remote) + "?override=true"
    hh = dict(h, **{"Tus-Resumable": "1.0.0", "Upload-Length": str(len(data)), "Upload-Offset": "0"})
    urllib.request.urlopen(urllib.request.Request(url, method="POST", headers=hh, data=b""), timeout=60)
    hh = dict(h, **{"Tus-Resumable": "1.0.0", "Upload-Offset": "0", "Content-Type": "application/offset+octet-stream"})
    urllib.request.urlopen(urllib.request.Request(url, method="PATCH", headers=hh, data=data), timeout=120)


def delete(remote):
    base, h, _ = _auth()
    urllib.request.urlopen(urllib.request.Request(base + "/resources/public_html/" + urllib.parse.quote(remote), method="DELETE", headers=h), timeout=60)


def pull():
    for lp, rp in MAP[1:]:
        for rel in list_remote(rp):
            name = rel[len(rp):]
            if os.path.basename(name) in SKIP:
                continue
            dst = os.path.join(HERE, lp, name)
            os.makedirs(os.path.dirname(dst), exist_ok=True)
            open(dst, "wb").write(fetch(rel))
            print("pulled", lp + name)


def upload_order(paths):
    """inc/ modules first, templates next, functions.php (which requires them) last."""
    def rank(p):
        if p.endswith("theme/functions.php"):
            return 2
        return 0 if "/inc/" in p else 1
    return sorted(paths, key=rank)


def purge_cache():
    """Purge LiteSpeed page cache via the admin-only tdops route (auth injected by the network proxy)."""
    r = urllib.request.Request("https://tenderdirect.in/wp-json/tdops/v1/purge", method="POST", data=b"",
                               headers={"User-Agent": "TD-Engine/1.0"})
    try:
        urllib.request.urlopen(r, timeout=60)
        print("cache purged")
    except urllib.error.HTTPError as e:
        print("cache purge failed:", e.code)


def push(locals_):
    locals_ = upload_order(locals_)
    abs_ = [os.path.join(HERE, p) for p in locals_]
    if not lint(abs_):
        sys.exit("php -l failed: nothing uploaded")
    for p, a in zip(locals_, abs_):
        upload(a, remote_for(p))
        print("uploaded", p, "->", remote_for(p))
    if locals_:
        purge_cache()


def changed_theme_files():
    out = []
    for root, _, files in os.walk(os.path.join(HERE, "theme")):
        for f in files:
            if f in SKIP:
                continue
            rel = os.path.relpath(os.path.join(root, f), HERE)
            try:
                same = fetch(remote_for(rel)) == open(os.path.join(HERE, rel), "rb").read()
            except urllib.error.HTTPError:
                same = False
            if not same:
                out.append(rel)
    return out


if __name__ == "__main__":
    args = sys.argv[1:]
    if args == ["--pull"]:
        pull()
    elif args == ["--theme"]:
        push(changed_theme_files())
    elif args:
        push(args)
    else:
        sys.exit(__doc__)
