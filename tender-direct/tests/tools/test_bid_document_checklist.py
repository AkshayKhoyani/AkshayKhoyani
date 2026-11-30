from tests.tools.nodeutil import run

SLUG = "bid-document-checklist"


def test_filter_by_type_includes_universal_and_type_specific_items():
    r = run(SLUG, """
      const ids = t => def.filterItems(def.ITEMS, t).map(i => i.id);
      console.log(JSON.stringify({all: ids('all').length, total: def.ITEMS.length, man: ids('manpower'), gem: ids('gem'), works: ids('works')}));""")
    assert r["all"] == r["total"]
    assert {"epf", "esic", "pan", "boq"} <= set(r["man"]) and "oem" not in r["man"]
    assert {"oem", "gemprofile", "gemprice"} <= set(r["gem"]) and "boq" not in r["gem"] and "dsc" not in r["gem"]
    assert {"equip", "solvency", "contreg"} <= set(r["works"]) and "epf" not in r["works"]


def test_every_category_has_items_and_ids_unique():
    r = run(SLUG, """
      const cats = def.CATS.map((c, i) => def.ITEMS.filter(it => it.cat === i).length);
      const ids = def.ITEMS.map(i => i.id);
      console.log(JSON.stringify({cats, dup: ids.length - new Set(ids).size}));""")
    assert all(n > 0 for n in r["cats"]) and len(r["cats"]) == 6
    assert r["dup"] == 0


def test_progress_counts_only_items_visible_for_the_type():
    r = run(SLUG, """
      const items = def.filterItems(def.ITEMS, 'works');
      const ticked = {pan: 1, gst: 1, epf: 1};   // epf is not a works item
      const p = def.progress(items, ticked);
      console.log(JSON.stringify({p, n: items.length, empty: def.progress([], {}), full: def.progress(items.slice(0, 2), {pan:1, gst:1})}));""")
    assert r["p"]["done"] == 2 and r["p"]["total"] == r["n"]
    assert r["p"]["pct"] == round(200 / r["n"])
    assert r["empty"] == {"done": 0, "total": 0, "pct": 0}
    assert r["full"]["pct"] == 100


def test_fill_template_replaces_known_and_keeps_blank_placeholders():
    r = run(SLUG, """
      const t = def.fillTemplate('M/s [COMPANY NAME] – [TENDER ID] – [DATE] [LOCAL CONTENT %]%', {'COMPANY NAME': 'ABC Infra', 'TENDER ID': '2026_PWD_1', DATE: '  ', 'LOCAL CONTENT %': '60'});
      console.log(JSON.stringify({t}));""")
    assert r["t"] == "M/s ABC Infra – 2026_PWD_1 – [DATE] 60%"


def test_four_templates_in_english_and_hindi_with_placeholders():
    r = run(SLUG, """
      const out = {};
      for (const k of Object.keys(def.TEMPLATES)) { const t = def.TEMPLATES[k];
        out[k] = {en: t.en.includes('[COMPANY NAME]') && t.en.includes('[TENDER ID]'), hi: t.hi.includes('[COMPANY NAME]') && /[\\u0900-\\u097F]/.test(t.hi)}; }
      console.log(JSON.stringify({out, bsd: def.TEMPLATES.bsd.en}));""")
    assert set(r["out"]) == {"blacklist", "accept", "bsd", "mii"}
    assert all(v["en"] and v["hi"] for v in r["out"].values())
    assert "Rule 170" in r["bsd"] and "NIT's own format" in r["bsd"]
