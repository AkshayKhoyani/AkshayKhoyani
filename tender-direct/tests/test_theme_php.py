import os, subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
THEME = os.path.join(os.path.dirname(HERE), "theme")


def php(code):
    src = (f"require '{HERE}/php/stubs.php'; require '{THEME}/inc/helpers.php'; "
           f"require '{THEME}/inc/lifecycle.php'; " + code)
    r = subprocess.run(["php", "-r", src], capture_output=True, text=True)
    assert r.returncode == 0, r.stderr + r.stdout
    return r.stdout.strip()


def now(utc):  # epoch seconds for a UTC ISO time
    return php(f"echo (new DateTime('{utc}', new DateTimeZone('UTC')))->getTimestamp();")


def status(deadline, time="", award="", at="2026-12-01T06:00:00"):
    return php(f"echo td_lifecycle_status_at('{deadline}', '{time}', '{award}', {now(at)});")


def test_status_open():
    assert status("2026-12-20") == "Open"


def test_status_closing_soon_ist():
    # 20:00 UTC on 1 Dec = 01:30 IST on 2 Dec; a 2 Dec 23:59 deadline is still running -> Closing Soon
    assert status("2026-12-02", "23:59", at="2026-12-01T20:00:00") == "Closing Soon"


def test_status_closed_after_deadline_time():
    # 1 Dec 15:00 IST deadline; now 1 Dec 10:00 UTC = 15:30 IST -> Closed
    assert status("2026-12-01", "15:00", at="2026-12-01T10:00:00") == "Closed"


def test_status_closed():
    assert status("2026-11-20") == "Closed"


def test_status_awarded():
    assert status("2026-11-20", award="Awarded to XYZ Ltd") == "Awarded"


def test_org_types_has_ten():
    out = php("echo count(td_org_types());")
    assert out == "10"


def test_faq_pairs_from_content():
    src = (f"require '{HERE}/php/stubs.php'; function wp_strip_all_tags($s){{return strip_tags($s);}} "
           f"require '{THEME}/inc/seo.php'; "
           "$h='<h2>Intro</h2><h3>No</h3><p>x</p><h2>❓ Frequently Asked Questions</h2><h3>Q1?</h3><p>A1</p><h3>Q2?</h3><p>A2</p><h2>Final</h2><h3>Z</h3><p>z</p>';"
           "echo json_encode(td_faq_pairs($h));")
    r = subprocess.run(["php", "-r", src], capture_output=True, text=True)
    assert r.stdout.strip() == '[["Q1?","A1"],["Q2?","A2"]]', r.stderr


def test_rel_time():
    assert php("echo td_rel_time(1000, 1000 + 30);") == "just now"
    assert php("echo td_rel_time(1000, 1000 + 5 * 60);") == "5 min ago"
    assert php("echo td_rel_time(1000, 1000 + 2 * 3600 + 10);") == "2 hours ago"
    assert php("echo td_rel_time(1000, 1000 + 3 * 86400);") == "3 days ago"


def test_state_slug():
    assert php("echo td_state_slug('Jammu & Kashmir');") == "jammu-kashmir"
    assert php("echo td_state_slug('Dadra & Nagar Haveli and Daman & Diu');") == "dadra-nagar-haveli-and-daman-diu"


def test_countdown_uses_deadline_time():
    # deadline today 15:00 IST, now 10:00 IST -> closes today (not "Closed")
    out = php(f"$c = td_countdown_at('2026-12-01', '15:00', {now('2026-12-01T04:30:00')}); echo $c['text'];")
    assert out == "Closes today"
    out = php(f"$c = td_countdown_at('2026-12-01', '15:00', {now('2026-12-01T10:00:00')}); echo $c['text'];")
    assert out == "Closed"
    out = php(f"$c = td_countdown_at('2026-12-11', '', {now('2026-12-01T04:30:00')}); echo $c['text'];")
    assert out == "10d left"


def i18n(code):
    src = (f"require '{HERE}/php/stubs.php'; require '{THEME}/inc/i18n.php'; " + code)
    r = subprocess.run(["php", "-r", src], capture_output=True, text=True)
    assert r.returncode == 0, r.stderr + r.stdout
    return r.stdout.strip()


def test_state_language_mapping():
    assert i18n("echo td_state_language('Gujarat');") == "gu"
    assert i18n("echo td_state_language('Tamil Nadu');") == "ta"
    assert i18n("echo td_state_language('Telangana');") == "te"
    assert i18n("echo td_state_language('West Bengal');") == "bn"
    assert i18n("echo td_state_language('Uttar Pradesh');") == "hi"
    assert i18n("echo td_state_language('Assam');") == "as"
    assert i18n("echo td_state_language('Nowhere');") == ""


def test_languages_have_native_labels():
    out = i18n("$l = td_languages(); echo count($l) . '|' . $l['gu']['native'] . '|' . $l['en']['native'];")
    n, gu, en = out.split("|")
    assert int(n) >= 13 and gu == "ગુજરાતી" and en == "English"


def seo(code):
    src = (f"require '{HERE}/php/stubs.php'; function wp_strip_all_tags($s){{return strip_tags($s);}} "
           f"function home_url($p='/'){{return 'https://tenderdirect.in'.$p;}} function get_bloginfo($k){{return 'Tender Direct';}} "
           f"function get_option($k,$d=false){{return $d;}} function wp_get_attachment_image_url($i,$s='full'){{return '';}} "
           f"function get_site_icon_url($s=512){{return '';}} "
           f"require '{THEME}/inc/seo.php'; " + code)
    r = subprocess.run(["php", "-r", src], capture_output=True, text=True)
    assert r.returncode == 0, r.stderr + r.stdout
    return r.stdout.strip()


def test_site_graph_has_org_website_searchaction():
    import json
    g = json.loads(seo("echo json_encode(td_site_graph());"))
    types = [n["@type"] for n in g]
    assert "Organization" in types and "WebSite" in types
    ws = next(n for n in g if n["@type"] == "WebSite")
    assert ws["potentialAction"]["@type"] == "SearchAction"
    assert "{search_term_string}" in ws["potentialAction"]["target"]["urlTemplate"]
    assert ws["publisher"]["@id"] == "https://tenderdirect.in/#organization"


def test_collection_graph_lists_items():
    import json
    g = json.loads(seo("echo json_encode(td_collection_graph('PSU Tenders', 'https://tenderdirect.in/org/psu/', array(array('A','https://tenderdirect.in/tender/a/'), array('B','https://tenderdirect.in/tender/b/'))));"))
    page = next(n for n in g if n["@type"] == "CollectionPage")
    lst = next(n for n in g if n["@type"] == "ItemList")
    assert page["url"] == "https://tenderdirect.in/org/psu/" and lst["numberOfItems"] == 2
    assert lst["itemListElement"][1]["position"] == 2 and lst["itemListElement"][1]["url"].endswith("/b/")


def test_archive_titles():
    assert seo("echo td_tax_title('PSU', 'org_type');") == "PSU Tenders 2026 – Latest Open PSU Tenders in India"
    assert seo("echo td_tax_title('Railways', 'tender_category');") == "Railways Tenders 2026 – Latest Open Tenders in India"


def test_next_purge_after_ist_midnight():
    # now = 1 Dec 2026 10:00 IST (04:30 UTC) -> next purge 2 Dec 00:05 IST = 1 Dec 18:35 UTC
    out = php(f"echo gmdate('Y-m-d H:i', td_next_purge_ts({now('2026-12-01T04:30:00')}));")
    assert out == "2026-12-01 18:35"


def test_tax_title_uses_given_year():
    assert seo("echo td_tax_title('PSU', 'org_type', '2031');").startswith("PSU Tenders 2031")


def test_free_filter_only_zero_fee():
    src = open(os.path.join(THEME, "inc", "query.php")).read()
    i = src.index("if ( ! empty( $_GET['free'] ) )")
    block = src[i:i + 400]
    assert "NOT EXISTS" not in block and "'value' => ''" not in block


def test_faq_pairs_decode_entities():
    out = seo("echo json_encode(td_faq_pairs('<h2>Frequently Asked Questions</h2><h3>What&#x27;s the EMD?</h3><p>Rs. 5,000 &amp; no fee</p>'), JSON_UNESCAPED_UNICODE);")
    assert out == '[["What\'s the EMD?","Rs. 5,000 & no fee"]]'


def test_deadline_progress_percent():
    # published 1 Dec 00:00 IST, deadline 11 Dec 23:59 IST; now 6 Dec ~12:00 IST -> about half
    out = php(f"echo td_deadline_progress('2026-12-01', '2026-12-11', '', {now('2026-12-06T06:30:00')});")
    assert 45 <= int(out) <= 55
    assert php(f"echo td_deadline_progress('2026-12-01', '2026-12-11', '', {now('2026-12-20T00:00:00')});") == "100"
    assert php(f"echo td_deadline_progress('', '2026-12-11', '', {now('2026-12-06T00:00:00')});") == "0"


def test_crore_total_format():
    assert php("echo td_crore_label(123456789012);") == "₹12,346 Cr"
    assert php("echo td_crore_label(254300000);") == "₹25.4 Cr"
    assert php("echo td_crore_label(0);") == "₹0"
    assert php("echo td_crore_number(254300000);") == "25.4"


def tools(code):
    src = (f"require '{HERE}/php/stubs.php'; function add_shortcode(){{}} function home_url($p='/'){{return 'https://tenderdirect.in'.$p;}} "
           f"require '{THEME}/inc/tools.php'; " + code)
    r = subprocess.run(["php", "-r", src], capture_output=True, text=True)
    assert r.returncode == 0, r.stderr + r.stdout
    return r.stdout.strip()


def test_tools_for_security_tender():
    out = tools("echo implode(',', td_tools_for('Provision of Security Guards at District Hospital', 'Facility Management'));")
    assert out.split(",")[0] == "manpower-rate-calculator" and len(out.split(",")) == 3


def test_tools_for_airport_kiosk_and_road():
    assert tools("echo td_tools_for('AAI Tender – Licence for F&B Kiosk at Surat Airport', 'Consulting & Services')[0];") == "space-licence-fee-calculator"
    assert tools("echo td_tools_for('CC Road construction in Sakrail block', 'Roads & Bridges')[0];") == "road-work-cost-calculator"


def test_tools_for_unrelated_falls_back_to_universal():
    assert tools("echo implode(',', td_tools_for('EOI for GIS system', 'X'));") == "emd-calculator,bid-document-checklist,l1-margin-check"


def test_tool_app_schema():
    import json
    out = seo("echo json_encode(td_tool_app_schema('Manpower Rate Calculator', 'Per-person rate', 'https://tenderdirect.in/tools/manpower-rate-calculator/'));")
    d = json.loads(out)
    assert d["@type"] == "WebApplication" and d["isAccessibleForFree"] is True
    assert d["offers"]["price"] == "0" and d["offers"]["priceCurrency"] == "INR"
    assert d["url"].endswith("/manpower-rate-calculator/")
