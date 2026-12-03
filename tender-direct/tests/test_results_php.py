"""GeM bid-result parsing (theme/inc/results-parse.php), run against saved public GeM result pages."""
import gzip, json, os, subprocess, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
THEME = os.path.join(os.path.dirname(HERE), "theme")
FIX = os.path.join(HERE, "fixtures")
_cache = {}


def fixture(name):
    """Path to an ungzipped copy of a fixture page."""
    if name not in _cache:
        f = tempfile.NamedTemporaryFile("wb", suffix=".html", delete=False)
        f.write(gzip.open(os.path.join(FIX, name + ".html.gz")).read())
        f.close()
        _cache[name] = f.name
    return _cache[name]


def php(code):
    src = f"require '{HERE}/php/stubs.php'; require '{THEME}/inc/results-parse.php'; " + code
    r = subprocess.run(["php", "-r", src], capture_output=True, text=True)
    assert r.returncode == 0, r.stderr + r.stdout
    return json.loads(r.stdout)


def parse(name):
    return php(f"echo json_encode(td_res_parse_page(file_get_contents('{fixture(name)}')));")


def test_details_parsed():
    d = parse("gem_result")["details"]
    assert d["bid_number"] == "GEM/2026/B/8206625"
    assert d["quantity"] == "58"
    assert d["ministry"] == "Ministry Of Defence"
    assert d["department"] == "Department Of Military Affairs"
    assert d["organisation"] == "Indian Army"
    assert d["city"] == "DARJEELING"
    assert d["start"] == "2026-11-01" and d["end"] == "2026-11-11"


def test_technical_table():
    t = parse("gem_result")["tables"]
    tech = [x for x in t if x["kind"] == "technical"][0]["rows"]
    assert len(tech) == 10
    assert tech[0]["seller"] == "ANSARI TRADERS" and tech[0]["status"] == "Qualified" and tech[0]["mse"] is True
    assert tech[4]["seller"] == "IMPRESS COMPUTER AND OFFSET" and tech[4]["status"] == "Disqualified"
    assert "Make : Unbranded" in tech[0]["item"]


def test_financial_table_ra():
    t = parse("gem_result_ra")
    assert t["details"]["ra_number"] == "GEM/2026/R/778677"
    fin = [x for x in t["tables"] if x["kind"] == "financial"][0]["rows"]
    assert [r["rank"] for r in fin] == ["L1", "L2", "L3", "L4"]
    assert fin[0]["seller"] == "ANSARI TRADERS" and fin[0]["price"] == 390700.0
    assert fin[2]["price"] == 431100.0


def test_single_packet_evaluation_table():
    t = parse("gem_result_bid")["tables"]
    ev = [x for x in t if x["kind"] == "evaluation"][0]["rows"]
    assert len(ev) == 3
    assert ev[0]["seller"] == "SINGH SALES CORPORATION" and ev[0]["rank"] == "L1"
    assert ev[0]["price"] == 26892.0 and ev[0]["status"] == "Qualified"
    assert ev[1]["seller"] == "TECHNOLOGY WORLD RAJOURI"


def test_urls_for_ra_and_bid():
    ra = json.load(open(os.path.join(FIX, "gem_doc_ra.json")))
    bid = json.load(open(os.path.join(FIX, "gem_doc_bid.json")))
    u = php(f"echo json_encode(td_res_urls(json_decode('{json.dumps(ra)}', true)));")
    assert u == ["https://bidplus.gem.gov.in/bidding/bid/getBidResultView/10088212",
                 "https://bidplus.gem.gov.in/bidding/bid/getBidResultView/10227979"]
    u = php(f"echo json_encode(td_res_urls(json_decode('{json.dumps(bid)}', true)));")
    assert u == ["https://bidplus.gem.gov.in/bidding/bid/getSinglePacketResultView/10180314"]
    sched = dict(bid, b_eval_type=[1])
    assert php(f"echo json_encode(td_res_urls(json_decode('{json.dumps(sched)}', true)));") is None


def build(doc, pages):
    paths = ",".join(f"file_get_contents('{fixture(p)}')" for p in pages)
    return php(f"$d=json_decode(file_get_contents('{os.path.join(FIX, doc)}'), true);"
               f"echo json_encode(td_res_build($d, array({paths})));")


def test_build_ra_record():
    r = build("gem_doc_ra.json", ["gem_result", "gem_result_ra"])
    assert r["bid_number"] == "GEM/2026/B/8206625" and r["ra_number"] == "GEM/2026/R/778677"
    assert r["b_id"] == 10227979
    assert r["participants"] == 10 and r["qualified"] == 5
    assert r["l1_seller"] == "ANSARI TRADERS" and r["l1_price"] == 390700.0
    assert r["l2_price"] == 396000.0
    assert len(r["financial"]) == 4 and len(r["technical"]) == 10
    assert r["organisation"] == "Indian Army" and r["city"] == "DARJEELING"
    assert r["items"].startswith("Almirah Or Cabinets")


def test_build_single_packet_record():
    r = build("gem_doc_bid.json", ["gem_result_bid"])
    assert r["bid_number"] == "GEM/2026/B/8286483" and r["ra_number"] == ""
    assert r["participants"] == 3 and r["qualified"] == 3
    assert r["l1_seller"] == "SINGH SALES CORPORATION" and r["l1_price"] == 26892.0
    assert len(r["financial"]) == 3


def test_title_and_slug():
    r = build("gem_doc_bid.json", ["gem_result_bid"])
    f = tempfile.NamedTemporaryFile("w", suffix=".json", delete=False)
    json.dump(r, f)
    f.close()
    out = php(f"$r=json_decode(file_get_contents('{f.name}'), true);"
              "echo json_encode(array(td_res_title($r), td_res_slug($r)));")
    assert out[0].startswith("GeM Bid Result GEM/2026/B/8286483")
    assert "Indian Army" in out[0] and "L1" in out[0]
    assert out[1] == "gem-bid-result-gem-2026-b-8286483"


def test_items_deduplicated_and_mii_stripped():
    assert php("echo json_encode(td_res_items('Tap (V2),Tap (V2), Towel Ring,tap (v2)'));") == "Tap (V2), Towel Ring"
    r = php("echo json_encode(td_res_row(array('S.No.','Seller Name'), array('1','  LAKHDATAAR INFOTECH (MII) ')));")
    assert r["seller"] == "LAKHDATAAR INFOTECH" and r["mii"] is True
