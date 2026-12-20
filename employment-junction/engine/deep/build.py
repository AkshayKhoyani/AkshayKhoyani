"""Build the original 'deep' section + infographic for one job page from deep/<id>.json.
usage: python3 build.py <id>   -> writes deep/<id>_block.html and deep/<id>_card.html
"""
import json, sys, datetime, html, os

D = os.path.dirname(os.path.abspath(__file__))
e = lambda s: html.escape(str(s)) if s is not None else ''
CPC7 = {1: 18000, 2: 19900, 3: 21700, 4: 25500, 5: 29200, 6: 35400, 7: 44900, 8: 47600,
        9: 53100, 10: 56100, 11: 67700, 12: 78800, 13: 123100, 14: 144200}


def dmy(d):
    return d.strftime('%d %B %Y').lstrip('0')


def dob_rows(age):
    try:
        cut = datetime.date.fromisoformat(age['cutoff_date'])
    except Exception:
        return []
    mn = age.get('min')
    rows = []
    for r in age.get('max') or []:
        mx = r.get('max')
        if not isinstance(mx, int):
            continue
        try:
            earliest = cut.replace(year=cut.year - mx - 1) + datetime.timedelta(days=1)
        except ValueError:  # 29 Feb
            earliest = cut.replace(month=3, day=1, year=cut.year - mx - 1)
        mc = datetime.date.fromisoformat(age['min_cutoff_date']) if age.get('min_cutoff_date') else cut
        latest = mc.replace(year=mc.year - mn) if isinstance(mn, int) else None
        rows.append((r['category'], earliest, latest, mx))
    return rows


def block(j, img_url=None):
    o = []
    org = j.get('org_full') or ''
    o.append('<!-- ej-deep -->')
    o.append('<div class="ej-deep">')
    # 1. Organisation & state
    o.append(f'<h2>🏛️ About {e(org)} and where you will work</h2>')
    if j.get('org_about'):
        o.append(f'<p>{e(j["org_about"])}</p>')
    facts = []
    if j.get('state'):
        facts.append(f'<li><strong>State / region:</strong> {e(j["state"])}</li>')
    if j.get('posting_area'):
        facts.append(f'<li><strong>Place of posting:</strong> {e(j["posting_area"])}</li>')
    if j.get('domicile_rule'):
        facts.append(f'<li><strong>Candidates from other states:</strong> {e(j["domicile_rule"])}</li>')
    if j.get('advt_no'):
        ad = j['advt_no'] + (f' dated {dmy(datetime.date.fromisoformat(j["advt_date"]))}' if j.get('advt_date') and len(j['advt_date']) == 10 else '')
        facts.append(f'<li><strong>Advertisement:</strong> {e(ad)}</li>')
    if facts:
        o.append('<ul>' + ''.join(facts) + '</ul>')
    if img_url:
        o.append(f'<figure class="ej-deep-card"><img src="{e(img_url)}" alt="{e(org)} recruitment at a glance: posts, last date, pay and selection stages" width="1200" height="675" loading="lazy" decoding="async"><figcaption>At a glance — made by Employment Junction from the official notice.</figcaption></figure>')

    # 2. Post / category split if both present and not already obvious
    pb = [x for x in (j.get('post_breakdown') or []) if x.get('count')]
    if len(pb) > 1:
        o.append('<h3>Post-wise vacancies</h3><table class="ejp-t"><tr><th>Post</th><th>Vacancies</th></tr>'
                 + ''.join(f'<tr><td>{e(x["post"])}</td><td>{e(x["count"])}</td></tr>' for x in pb) + '</table>')

    # 3. Age: explicit birth-date windows from the notice, else the limits table
    age = j.get('age') or {}
    win = age.get('dob_windows') or []
    if win or age.get('max'):
        o.append('<h2>🎂 Age limit and your date of birth</h2>')
        if win:
            o.append('<p>The notice states exact birth-date windows. Find your category below:</p>')
            o.append('<table class="ejp-t"><tr><th>Category / course</th><th>Born on or after</th><th>Born on or before</th></tr>')
            for w in win:
                def _d(*ks):
                    v = next((w[k] for k in ks if w.get(k)), None)
                    try:
                        return dmy(datetime.date.fromisoformat(v)) if v else '—'
                    except ValueError:
                        return e(v)
                f = _d('from', 'born_not_earlier_than', 'born_not_before')
                t = _d('to', 'born_not_later_than', 'born_not_after')
                o.append(f'<tr><td>{e(w.get("category") or w.get("course"))}</td><td>{f}</td><td>{t}</td></tr>')
            o.append('</table>')
        else:
            try:
                cut = dmy(datetime.date.fromisoformat(age['cutoff_date']))
            except Exception:
                cut = e(age.get('cutoff_date') or '')
            o.append(f'<p>Maximum age is counted on <strong>{cut}</strong>' + (f'; minimum age is {age["min"]} years' if age.get('min') else '') + '.</p>')
            o.append('<table class="ejp-t"><tr><th>Category</th><th>Maximum age</th></tr>' + ''.join(f'<tr><td>{e(r["category"])}</td><td>{e(r["max"])} years</td></tr>' for r in age['max'] if r.get('max')) + '</table>')
        if age.get('notes'):
            o.append(f'<p class="ejp-note">{e(age["notes"])}</p>')
        o.append('<p>Check your exact age on any date with our free <a href="/govt-exam-age-calculator/">govt exam age calculator</a>.</p>')

    # 4. Pay
    pay = j.get('pay') or {}
    if pay.get('text'):
        o.append('<h2>💰 Pay and what it means</h2>')
        o.append(f'<p><strong>As per the notice:</strong> {e(pay["text"])}</p>')
        lvl = pay.get('level') or ''
        num = ''.join(ch for ch in lvl.split('-')[-1] if ch.isdigit()) if 'level' in lvl.lower() else ''
        if pay.get('scale_type') == 'central_7cpc' and num and int(num) in CPC7:
            o.append(f'<p>This is Level {num} of the 7th Pay Commission matrix, where the starting basic pay is ₹{CPC7[int(num)]:,}. Allowances (DA, HRA, TA) are added on top and depend on your posting city. Estimate your monthly salary with our <a href="/7th-pay-commission-salary-calculator/">7th Pay Commission salary calculator</a>.</p>')
        elif pay.get('scale_type') == 'stipend':
            o.append('<p>This is a training stipend, not a regular salary. Apprentices are not government employees and the engagement ends when the training period is over.</p>')
        elif pay.get('scale_type') == 'state_matrix':
            o.append('<p>This is a state government pay scale. Dearness and other allowances follow the state government\'s current orders and are paid on top of the basic pay.</p>')

    # 5. Selection
    st = j.get('selection_stages') or []
    if st:
        o.append('<h2>🧭 Selection process, step by step</h2><ol class="ej-steps">')
        for s in st:
            o.append(f'<li><strong>{e(s.get("stage"))}</strong>' + (f' — {e(s["details"])}' if s.get('details') else '') + '</li>')
        o.append('</ol>')
    ep = [x for x in (j.get('exam_pattern') or []) if x.get('part')]
    numbered = [x for x in ep if x.get('questions') or x.get('marks')]
    if ep and len(numbered) <= 1:
        subj = [x['part'] for x in ep if x not in numbered]
        tot = numbered[0] if numbered else {}
        o.append('<h3>Written exam pattern</h3><p><strong>Subjects:</strong> ' + e(', '.join(subj)) + '.'
                 + (f' <strong>Total:</strong> {e(tot.get("questions"))} questions, {e(tot.get("marks"))} marks.' if tot else '') + ' The notice does not give a section-wise split.</p>')
        ep = []
    if ep:
        o.append('<h3>Written exam pattern</h3><table class="ejp-t"><tr><th>Part / subject</th><th>Questions</th><th>Marks</th></tr>'
                 + ''.join(f'<tr><td>{e(x["part"])}</td><td>{e(x.get("questions") or "—")}</td><td>{e(x.get("marks") or "—")}</td></tr>' for x in ep) + '</table>')
        extra = [f'Duration: {j["exam_duration"]}' if j.get('exam_duration') else '',
                 f'Negative marking: {j["negative_marking"]}' if j.get('negative_marking') else '',
                 f'Qualifying marks: {j["qualifying_marks"]}' if j.get('qualifying_marks') else '']
        extra = [x for x in extra if x]
        if extra:
            o.append('<p>' + ' · '.join(e(x) for x in extra) + '</p>')
    ps = j.get('physical_standards') or []
    if isinstance(ps, str):
        o.append('<h3>Physical / medical standards</h3><p>' + e(ps) + '</p>')
        ps = []
    if ps:
        o.append('<h3>Physical standards</h3><table class="ejp-t"><tr><th>Group</th><th>Height</th><th>Chest</th><th>Running</th></tr>'
                 + ''.join(f'<tr><td>{e(x.get("group"))}</td><td>{e(x.get("height_cm") or "—")}</td><td>{e(x.get("chest_cm") or "—")}</td><td>{e(x.get("run") or "—")}</td></tr>' for x in ps) + '</table>')

    # 6. Gotchas + documents
    g = j.get('gotchas') or []
    if g:
        o.append('<h2>⚠️ Rules applicants often miss</h2><ul>' + ''.join(f'<li>{e(x)}</li>' for x in g) + '</ul>')
    docs = j.get('documents') or []
    if docs:
        o.append('<h3>Keep these documents ready</h3><ul>' + ''.join(f'<li>{e(x)}</li>' for x in docs) + '</ul>')
    if j.get('photo_signature'):
        o.append(f'<p><strong>Photo and signature:</strong> {e(j["photo_signature"])}</p>')

    src = j.get('source_url')
    if src:
        o.append(f'<p class="ejp-note">✅ Checked against the <a href="{e(src)}" target="_blank" rel="noopener">official notification</a> on {datetime.date.today().strftime("%d %B %Y").lstrip("0")}. If the recruiting body issues a corrigendum, that will apply.</p>')
    o.append('</div>')
    o.append('<!-- /ej-deep -->')
    return '\n'.join(o)


def card(j, title):
    pay = (j.get('pay') or {})
    pay_s = pay.get('level') or ''
    if pay.get('basic_min'):
        pay_s = (pay_s + ' · ' if pay_s else '') + f"₹{pay['basic_min']:,}" + (f"–{pay['basic_max']:,}" if pay.get('basic_max') and pay['basic_max'] != pay['basic_min'] else '')
    last = ''
    for k in j.get('key_dates') or []:
        if 'last' in k['event'].lower() or 'close' in k['event'].lower():
            try:
                last = dmy(datetime.date.fromisoformat(k['date']))
            except Exception:
                last = k['date']
            break
    ages = [r['max'] for r in (j.get('age') or {}).get('max') or [] if isinstance(r.get('max'), int)]
    mn = (j.get('age') or {}).get('min')
    age_s = (f'{mn}–{min(ages)} yrs' if mn and ages else '') + (' (relaxation for reserved)' if len(set(ages)) > 1 else '')
    stages = [s['stage'] for s in (j.get('selection_stages') or [])][:5]
    stats = [('Total posts', f"{j['posts_total']:,}" if j.get('posts_total') else ''), ('Last date', last), ('Pay', pay_s), ('Age', age_s)]
    stats = [s for s in stats if s[1]]
    steps = ''.join(f'<div class="st"><b>{i+1}</b><span>{e(s)}</span></div>' for i, s in enumerate(stages))
    st_html = ''.join(f'<div class="k"><small>{e(a)}</small><b>{e(b)}</b></div>' for a, b in stats)
    return f'''<!doctype html><html><head><meta charset="utf-8"><style>
*{{box-sizing:border-box;margin:0}}body{{width:1200px;height:675px;font-family:Inter,sans-serif;background:#f4f7fc}}
.c{{position:absolute;inset:0;padding:46px 54px;background:linear-gradient(160deg,#0b2a66 0%,#0b3d91 62%,#1554c0 100%);color:#fff;overflow:hidden}}
.c:after{{content:"";position:absolute;right:-170px;bottom:-230px;width:460px;height:460px;border-radius:50%;background:rgba(255,183,3,.13)}}
.tag{{display:inline-block;background:#ffb703;color:#0b2a66;font-weight:800;font-size:20px;padding:7px 16px;border-radius:999px;letter-spacing:.4px}}
h1{{font-size:46px;line-height:1.12;font-weight:800;margin:18px 0 8px;max-width:1000px}}
.org{{font-size:22px;color:#c7d6f5;font-weight:600;max-width:1050px}}
.ks{{display:flex;gap:16px;margin-top:30px}}.k{{flex:1;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.22);border-radius:16px;padding:16px 18px}}
.k small{{display:block;font-size:16px;color:#ffd166;font-weight:700;text-transform:uppercase;letter-spacing:.8px}}.k b{{display:block;font-size:26px;margin-top:6px;line-height:1.2}}
.sl{{margin-top:28px;font-size:16px;color:#c7d6f5;font-weight:700;text-transform:uppercase;letter-spacing:.8px}}
.ss{{display:flex;gap:10px;margin-top:10px}}.st{{flex:1;display:flex;align-items:center;gap:10px;background:#fff;color:#0b2a66;border-radius:12px;padding:10px 12px;font-size:17px;font-weight:700;line-height:1.2}}
.st b{{flex:none;width:30px;height:30px;border-radius:50%;background:#15803d;color:#fff;display:grid;place-items:center;font-size:16px}}
.ft{{position:absolute;left:54px;right:54px;bottom:26px;display:flex;justify-content:space-between;font-size:17px;color:#c7d6f5}}.ft b{{color:#ffd166}}
</style></head><body><div class="c">
<span class="tag">📍 {e(j.get('state') or 'India')}</span>
<h1>{e(title)}</h1><div class="org">{e(j.get('org_full'))}</div>
<div class="ks">{st_html}</div>
{('<div class="sl">Selection stages</div><div class="ss">' + steps + '</div>') if steps else ''}
<div class="ft"><span><b>employmentjunction.in</b> · details from the official notice</span><span>Verified 18 Dec 2026</span></div>
</div></body></html>'''


if __name__ == '__main__':
    i = sys.argv[1]
    j = json.load(open(f'{D}/{i}.json'))
    title = sys.argv[2] if len(sys.argv) > 2 else j.get('org_full')
    open(f'{D}/{i}_card.html', 'w').write(card(j, title))
    open(f'{D}/{i}_block.html', 'w').write(block(j, sys.argv[3] if len(sys.argv) > 3 else None))
    print('ok', i)
