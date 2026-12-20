# Page-error fixer brief (Employment Junction)

For each assigned post id, D/deep/<id>.json (D = /tmp/claude-0/-home-user-AkshayKhoyani/86c6539b-be5f-5a9a-a5f4-6bbc2850eae1/scratchpad)
has "page_errors": statements on the live page that contradict the official notice (D/pdfs/<id>.txt).
Fix them on the live WordPress post with MINIMAL edits.

How:
```python
import sys; sys.path.insert(0,'/home/user/AkshayKhoyani/employment-junction/engine')
from wp import req
p = req('GET', f'/wp/v2/ej_job/{pid}?context=edit&_fields=content,meta,title')
raw = p['content']['raw']
```
1. Save a backup first: /home/user/AkshayKhoyani/employment-junction/engine/deep/backup_<id>.html (only if it does not exist yet).
2. For every page_error, re-check it yourself against D/pdfs/<id>.txt (open the notice text, find the page). Only fix it if the notice really says so.
3. Edit the exact sentence/table cell in `raw` with str.replace (assert the old text occurs). Change only the wrong words; keep HTML structure.
   Wrong claims with no source -> remove the claim or replace with what the notice says. Missing info ("Not confirmed", "as per rules") -> fill in the notice value.
   Also fix the same wrong fact if it appears in the FAQ section or in the meta fields (ej_fee_*, ej_salary_*, ej_last_date, ej_start_date etc. — only if wrong) and in the Rank Math description if present.
   Do NOT touch blocks between <!-- ej-related --> / <!-- ej-hindi --> / <!-- ej-mock --> markers except the Hindi block if it repeats the same wrong fact.
4. Save: req('POST', f'/wp/v2/ej_job/{pid}', {'content': new_raw}) (plus 'meta': {...} if needed).
5. Verify by re-reading the raw content.
Never rewrite whole sections, never add content beyond the fixes, never change titles/slugs/dates of posts.
Final reply: per id, a list of fixes made (old -> new, notice page) and any page_error you rejected and why.
