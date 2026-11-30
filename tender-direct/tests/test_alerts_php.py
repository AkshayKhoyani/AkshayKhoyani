"""Pure alert logic (theme/inc/alerts-core.php): filter cleaning, matching, email HTML, VAPID JWT."""
import base64, json, os, subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
THEME = os.path.join(os.path.dirname(HERE), "theme")


def php(code, raw=False):
    src = (f"require '{HERE}/php/stubs.php'; require '{THEME}/inc/helpers.php'; "
           "if(!function_exists('esc_html')){function esc_html($s){return htmlspecialchars($s,ENT_QUOTES);} "
           "function esc_url($s){return htmlspecialchars($s,ENT_QUOTES);} function esc_attr($s){return htmlspecialchars($s,ENT_QUOTES);}} "
           f"require '{THEME}/inc/alerts-core.php'; " + code)
    r = subprocess.run(["php", "-r", src], capture_output=True, text=True)
    assert r.returncode == 0, r.stderr + r.stdout
    return r.stdout if raw else json.loads(r.stdout)


def norm(d):
    return php(f"echo json_encode(td_alert_norm(json_decode('{json.dumps(d)}', true)));")


def test_norm_cleans_and_limits():
    f = norm({"keywords": " Road, CCTV ,,road, " + ",".join(f"k{i}" for i in range(20)),
              "states": ["Gujarat", "Narnia"], "cats": ["Construction & Infra", "Bogus"],
              "orgs": ["PSU", "Martian"], "freq": "weird"})
    assert f["keywords"][:2] == ["road", "cctv"] and len(f["keywords"]) == 10
    assert f["states"] == ["Gujarat"]
    assert f["cats"] == ["Construction & Infra"]
    assert f["orgs"] == ["PSU"]
    assert f["freq"] == "daily"
    assert norm({"freq": "instant"})["freq"] == "instant"


def match(f, t):
    return php(f"echo json_encode(td_alert_match(td_alert_norm(json_decode('{json.dumps(f)}', true)), json_decode('{json.dumps(t)}', true)));")


T = {"title": "Construction of CC Road in Ward 12", "org_name": "Surat Municipal Corporation",
     "state": "Gujarat", "category": "Construction & Infra", "org_type": "Municipal", "text": "cement concrete road"}


def test_match_rules():
    assert match({}, T) is True                                   # no filters -> everything
    assert match({"keywords": "road"}, T) is True
    assert match({"keywords": "cctv, Surat"}, T) is True          # any keyword, org name counts
    assert match({"keywords": "cctv"}, T) is False
    assert match({"keywords": "ward 12"}, T) is True              # phrase
    assert match({"keywords": "roa"}, T) is False                 # whole words only
    assert match({"states": ["Gujarat"]}, T) is True
    assert match({"states": ["Bihar"]}, T) is False
    assert match({"states": ["Bihar"]}, dict(T, state="All India")) is True
    assert match({"orgs": ["PSU"]}, T) is False
    assert match({"cats": ["Construction & Infra"], "states": ["Gujarat"], "keywords": "road"}, T) is True


def test_email_html_escapes_and_links():
    h = php("echo td_alert_email_html('New tenders for you', array(array('title'=>'<b>X</b> & Y','url'=>'https://tenderdirect.in/tender/x/','meta'=>'Gujarat · Last date 5 Dec 2026')), array(), 'https://m', 'https://u');", raw=True)
    assert "&lt;b&gt;X&lt;/b&gt; &amp; Y" in h
    assert "https://tenderdirect.in/tender/x/" in h and "https://u" in h and "https://m" in h
    assert "<b>X</b>" not in h


def test_vapid_jwt_verifies():
    from cryptography.hazmat.primitives.asymmetric import ec
    from cryptography.hazmat.primitives import hashes
    from cryptography.hazmat.primitives.asymmetric.utils import encode_dss_signature
    out = php("$k=td_push_keygen(); $j=td_push_jwt('https://fcm.googleapis.com', 'mailto:alerts@tenderdirect.in', $k['private'], 1900000000);"
              "echo json_encode(array('pub'=>$k['public'],'jwt'=>$j));")

    def b64d(s):
        return base64.urlsafe_b64decode(s + "=" * (-len(s) % 4))
    pub = b64d(out["pub"])
    assert len(pub) == 65 and pub[0] == 4
    h, c, s = out["jwt"].split(".")
    assert json.loads(b64d(h)) == {"typ": "JWT", "alg": "ES256"}
    claims = json.loads(b64d(c))
    assert claims["aud"] == "https://fcm.googleapis.com" and claims["exp"] == 1900000000
    sig = b64d(s)
    assert len(sig) == 64
    key = ec.EllipticCurvePublicKey.from_encoded_point(ec.SECP256R1(), pub)
    der = encode_dss_signature(int.from_bytes(sig[:32], "big"), int.from_bytes(sig[32:], "big"))
    key.verify(der, (h + "." + c).encode(), ec.ECDSA(hashes.SHA256()))  # raises if invalid


def test_push_audience():
    assert php("echo json_encode(td_push_aud('https://fcm.googleapis.com/fcm/send/abc:def'));") == "https://fcm.googleapis.com"
    assert php("echo json_encode(td_push_endpoint_ok('https://updates.push.services.mozilla.com/wpush/v2/x'));") is True
    assert php("echo json_encode(td_push_endpoint_ok('http://evil.example/x'));") is False
    assert php("echo json_encode(td_push_endpoint_ok('https://127.0.0.1/x'));") is False
