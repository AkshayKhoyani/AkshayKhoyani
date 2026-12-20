import json
import pytest
import spec

BASE = {
    "title": "NTPC Tender 2026 – Supply of Transformer Spares, Korba",
    "slug": "ntpc-transformer-spares-korba-tender-2026",
    "org_name": "NTPC Limited",
    "org_type": "PSU",
    "category": "Electrical",
    "state": "Chhattisgarh",
    "city": "Korba",
    "area": "Urban",
    "tender_type": "Goods",
    "tender_id": "GEM/2026/B/1234567",
    "portal_name": "GeM",
    "deadline": "15-12-2026 15:00",
    "money": {"estimated_value": 24000000, "emd_value": 480000, "document_fee": None},
    "links": [["Official Tender Document (PDF)", "https://bidplus.gem.gov.in/showbidDocument/1234567"]],
    "official_source_url": "https://bidplus.gem.gov.in/showbidDocument/1234567",
    "intro": ["NTPC has invited bids for transformer spares."],
    "sections": [{"h": "Scope of Work", "p": ["Supply of spares."]}],
    "faq": [["Q1?", "A1"], ["Q2?", "A2"], ["Q3?", "A3"], ["Q4?", "A4"]],
    "hindi_summary": "NTPC ne transformer spares ke liye tender nikala hai.",
    "seo": {"title": "NTPC Transformer Spares Tender 2026, Korba", "description": "NTPC tender for transformer spares.", "keyword": "NTPC tender 2026"},
}


def write(tmp_path, **over):
    d = json.loads(json.dumps(BASE))
    d.update(over)
    p = tmp_path / "s.json"
    p.write_text(json.dumps(d))
    return str(p)


def test_valid_spec_loads(tmp_path):
    s = spec.load(write(tmp_path))
    assert s["deadline_date"] == "2026-12-15" and s["deadline_time"] == "15:00"


@pytest.mark.parametrize("raw,date,time", [
    ("15-12-2026 15:00", "2026-12-15", "15:00"),
    ("15/12/2026", "2026-12-15", None),
    ("15 Dec 2026 03:00 PM", "2026-12-15", "15:00"),
    ("2026-12-15", "2026-12-15", None),
    ("15.12.2026 11:30 AM", "2026-12-15", "11:30"),
])
def test_parse_deadline_formats(raw, date, time):
    assert spec.parse_deadline(raw) == (date, time)


def test_rejects_aggregator_link(tmp_path):
    with pytest.raises(spec.SpecError, match="aggregator"):
        spec.load(write(tmp_path, links=[["Tender", "https://www.tendertiger.com/x"]]))


def test_rejects_missing_tender_id(tmp_path):
    with pytest.raises(spec.SpecError, match="tender_id"):
        spec.load(write(tmp_path, tender_id=""))


def test_rejects_unknown_org_type(tmp_path):
    with pytest.raises(spec.SpecError, match="org_type"):
        spec.load(write(tmp_path, org_type="Government Body"))


def test_rejects_too_few_faq(tmp_path):
    with pytest.raises(spec.SpecError, match="faq"):
        spec.load(write(tmp_path, faq=[["Q", "A"]]))


def test_example_spec_never_publishes(tmp_path):
    with pytest.raises(spec.SpecError, match="example"):
        spec.load(write(tmp_path, _example=True))


def test_slug_devanagari():
    s = spec.slugify("नगर निगम Tender 2026 – Road Work")
    assert s and s.isascii() and s == "tender-2026-road-work"


def _deep(**over):
    d = json.loads(json.dumps(BASE))
    d["intro"] = ["word " * 160, "word " * 160]
    d["sections"] = [{"h": f"S{i}", "p": ["word " * 160]} for i in range(6)]
    d["eligibility"] = ["e"] * 4
    d["documents_required"] = ["d"] * 5
    d["how_to_bid"] = ["h"] * 5
    d["documents_read"] = [{"title": "Bid document", "url": "https://bidplus.gem.gov.in/x", "pages": 18}]
    d.update(over)
    return d


def test_depth_ok():
    spec.check_depth(_deep())


@pytest.mark.parametrize("over,msg", [
    ({"documents_read": []}, "documents_read"),
    ({"documents_read": [{"url": "https://x.gov.in/a.pdf"}]}, "documents_read"),
    ({"sections": [{"h": "S", "p": ["word " * 900]}]}, "sections"),
    ({"how_to_bid": ["h"]}, "how_to_bid"),
    ({"sections": [{"h": f"S{i}", "p": ["w"]} for i in range(6)], "intro": ["a", "b"]}, "words"),
])
def test_depth_rejects(over, msg):
    with pytest.raises(spec.SpecError, match=msg):
        spec.check_depth(_deep(**over))
