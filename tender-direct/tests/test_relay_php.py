import os, subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
MU = os.path.join(os.path.dirname(HERE), "theme", "mu", "td-relay.php")


def php(code):
    src = f"require '{HERE}/php/stubs.php'; function register_rest_route(){{}} require '{MU}'; " + code
    r = subprocess.run(["php", "-r", src], capture_output=True, text=True)
    assert r.returncode == 0, r.stderr + r.stdout
    return r.stdout.strip()


def allowed(url):
    return php(f"echo td_relay_allowed('{url}') ? 'yes' : 'no';")


def test_allows_gem_and_cppp_https():
    assert allowed("https://bidplus.gem.gov.in/all-bids") == "yes"
    assert allowed("https://bidplus.gem.gov.in/showbidDocument/123") == "yes"
    assert allowed("https://eprocure.gov.in/cppp/latestactivetendersnew") == "yes"
    assert allowed("https://gem.gov.in/") == "yes"


def test_blocks_other_hosts_and_tricks():
    assert allowed("https://example.com/") == "no"
    assert allowed("http://bidplus.gem.gov.in/") == "no"               # https only
    assert allowed("https://bidplus.gem.gov.in.evil.com/") == "no"     # suffix trick
    assert allowed("https://evil.com/?u=bidplus.gem.gov.in") == "no"
    assert allowed("https://user@evil.com/") == "no"
    assert allowed("https://bidplus.gem.gov.in:8443/") == "no"          # non-standard port
    assert allowed("file:///etc/passwd") == "no"
    assert allowed("https://127.0.0.1/") == "no"


def test_csrf_token_extracted_from_gem_page():
    html = "data: {'payload': JSON.stringify(postdata), 'csrf_bd_gem_nk': 'a60fd291a35590372f0601c7993dcdab'},"
    assert php(f"echo td_relay_gem_csrf(\"{html}\");") == "a60fd291a35590372f0601c7993dcdab"
    assert php("echo var_export(td_relay_gem_csrf('nothing'), true);") == "''"


def test_gem_payload_only_ongoing_bids():
    out = php("echo td_relay_gem_payload(3, 'transformer', 'Bid-Start-Date-Latest');")
    import json
    d = json.loads(out)
    assert d["page"] == 3 and d["param"]["searchBid"] == "transformer"
    assert d["filter"]["bidStatusType"] == "ongoing_bids" and d["filter"]["sort"] == "Bid-Start-Date-Latest"
    bad = json.loads(php("echo td_relay_gem_payload(1, '', 'DROP TABLE');"))
    assert bad["filter"]["sort"] == "Bid-End-Date-Oldest"


def test_rate_counter_is_atomic_db_increment():
    out = php("""
class FakeDB { public $options = 'wp_options'; public $q = array(); public $v = 0;
  function prepare($s, ...$a) { return vsprintf(str_replace('%s', "'%s'", $s), $a); }
  function query($s) { $this->q[] = $s; if (strpos($s, '+ 1') !== false) { $this->v++; } return 1; }
  function get_var($s) { return $this->v; } }
$GLOBALS['wpdb'] = new FakeDB();
function add_option($k, $v = '', $d = '', $a = 'yes') { return true; } function delete_option($k) { return true; }
for ($i = 0; $i < 3; $i++) { td_relay_rate_ok(1000); }
echo count(array_filter($GLOBALS['wpdb']->q, function ($s) { return strpos($s, 'option_value + 1') !== false; })) . '|' . (td_relay_rate_ok(3) ? 'ok' : 'limited');
""")
    assert out == "3|limited"


def test_gem_bids_listing_has_size_cap():
    src = open(MU).read()
    i = src.index("function td_relay_gem_bids")
    assert "CURLOPT_PROGRESSFUNCTION" in src[i:i + 2500]


def test_gem_payload_awarded_status():
    import json
    d = json.loads(php("echo td_relay_gem_payload(2, '', 'Bid-End-Date-Latest', 'awarded');"))
    assert d["filter"]["bidStatusType"] == "bidrastatus" and d["filter"]["byStatus"] == "bid_awarded"
    d = json.loads(php("echo td_relay_gem_payload(2, '', 'x', 'weird');"))
    assert d["filter"]["bidStatusType"] == "ongoing_bids" and "byStatus" not in d["filter"]
