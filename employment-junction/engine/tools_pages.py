import sys,json;sys.path.insert(0,'/home/user/AkshayKhoyani/employment-junction/engine')
from wp import req
def faq(items):
    h='<h2>Frequently Asked Questions</h2>'
    for q,a in items: h+=f'<h3>{q}</h3><p>{a}</p>'
    ld={"@context":"https://schema.org","@type":"FAQPage","mainEntity":[{"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}} for q,a in items]}
    return h+'<script type="application/ld+json">'+json.dumps(ld)+'</script>'
def app(name,url,desc):
    return '<script type="application/ld+json">'+json.dumps({"@context":"https://schema.org","@type":"WebApplication","name":name,"url":url,"applicationCategory":"UtilitiesApplication","operatingSystem":"Any","offers":{"@type":"Offer","price":"0","priceCurrency":"INR"},"description":desc})+'</script>'
B='https://employmentjunction.in'
pages=[
dict(slug='govt-exam-age-calculator',title='Govt Exam Age Calculator 2027 – Check Age Limit with Category Relaxation',
excerpt='Free age calculator for SSC, UPSC, Railway, Bank and State govt exams. Find your exact age on the cut-off date and check eligibility with OBC, SC/ST and PwBD relaxation.',
content='''<p>Every government recruitment notification fixes an age limit "as on" a particular cut-off date. Being even one day over the limit makes a form invalid, so use this free calculator to find your <strong>exact age on the cut-off date</strong> and check whether you are eligible after category relaxation.</p>
[ej_age_calc]
<h2>How to use the age calculator</h2>
<ol><li>Enter your date of birth exactly as written in your Class 10 certificate.</li><li>Enter the "age as on" date printed in the notification (often 1 January or 1 August of the exam year).</li><li>Enter the minimum and maximum age for the General category from the notification.</li><li>Select your category and click <em>Calculate age</em>.</li></ol>
<h2>Standard age relaxation for central govt jobs</h2>
<table><thead><tr><th>Category</th><th>Relaxation in upper age limit</th></tr></thead><tbody>
<tr><td>OBC (Non-Creamy Layer)</td><td>3 years</td></tr><tr><td>SC / ST</td><td>5 years</td></tr>
<tr><td>PwBD (General/EWS)</td><td>10 years</td></tr><tr><td>PwBD (OBC)</td><td>13 years</td></tr><tr><td>PwBD (SC/ST)</td><td>15 years</td></tr>
<tr><td>Ex-Servicemen</td><td>Military service + 3 years (varies by exam)</td></tr></tbody></table>
<p>State governments set their own rules — many give extra relaxation to women, domicile candidates or state govt employees. Always read the official notification.</p>
<h2>Typical age limits</h2>
<ul><li><a href="/competitive-exams/">SSC CGL / CHSL / MTS</a>: 18–27 or 18–32 depending on post</li><li>UPSC Civil Services: 21–32</li><li>Railway NTPC / Group D: 18–33 / 18–36</li><li>Bank PO / Clerk: 20–30 / 20–28</li></ul>
<p>Find jobs that match your age on our <a href="/jobs/">latest govt jobs</a> page, or browse by qualification: <a href="/iti-govt-jobs/">ITI</a>, <a href="/diploma-govt-jobs/">Diploma</a>, <a href="/graduate-govt-jobs/">Graduate</a>. Planning your salary? Try the <a href="/7th-pay-commission-salary-calculator/">7th Pay Commission salary calculator</a>.</p>
'''+faq([("How is age calculated for govt exams?","Age is counted in completed years, months and days from your date of birth to the cut-off date mentioned in the notification, not to the exam date or today's date."),
("Is the date of birth in the Aadhaar card valid?","Most recruiting bodies accept only the date of birth recorded in the Class 10 (matriculation) certificate. Make sure your application uses the same date."),
("If I turn 28 on the cut-off date, am I eligible for an 18–27 age limit?","Generally no. Candidates must not have completed the upper age on the cut-off date, but each notification defines the exact birth-date range, so check the 'born not before / not after' line."),
("Does EWS get age relaxation?","No. Under central government rules EWS candidates get reservation but no age relaxation.")])+app('Govt Exam Age Calculator',B+'/govt-exam-age-calculator/','Calculate exact age on the cut-off date and check age eligibility with category relaxation.')),
dict(slug='7th-pay-commission-salary-calculator',title='7th Pay Commission Salary Calculator – In-Hand Salary by Pay Level',
excerpt='Free 7th CPC salary calculator: choose pay level 1 to 18, DA rate, city class and years of service to estimate basic pay, DA, HRA, TA, gross and in-hand salary.',
content='''<p>Want to know the real monthly salary of a government job before you apply? Choose the pay level from the notification, enter the current DA rate and your city class, and this calculator estimates <strong>basic pay, DA, HRA, transport allowance, gross and in-hand salary</strong> under the 7th Central Pay Commission.</p>
[ej_salary_calc]
<h2>How the salary is calculated</h2>
<ul><li><strong>Basic pay</strong> – the entry pay of the selected level in the 7th CPC pay matrix. Each annual increment adds 3%, rounded to the nearest ₹100.</li>
<li><strong>Dearness Allowance (DA)</strong> – a percentage of basic pay, revised every January and July. Enter the latest rate from the DoE order.</li>
<li><strong>HRA</strong> – 30% (X cities), 20% (Y) or 10% (Z) of basic pay, once DA has crossed 50%.</li>
<li><strong>Transport Allowance</strong> – fixed by level and city, plus DA on TA.</li>
<li><strong>NPS</strong> – 10% of (basic + DA) is deducted for employees under NPS/UPS.</li></ul>
<h2>Entry pay of popular posts</h2>
<table><thead><tr><th>Post (example)</th><th>Pay level</th><th>Starting basic</th></tr></thead><tbody>
<tr><td>MTS, Railway Group D</td><td>Level 1</td><td>₹18,000</td></tr><tr><td>LDC / JSA, Constable</td><td>Level 2–3</td><td>₹19,900–21,700</td></tr>
<tr><td>SSC CHSL DEO, Stenographer D</td><td>Level 4</td><td>₹25,500</td></tr><tr><td>SSC CGL Inspector, ASO</td><td>Level 7</td><td>₹44,900</td></tr>
<tr><td>Junior Engineer (some depts)</td><td>Level 6</td><td>₹35,400</td></tr><tr><td>Group A officers (UPSC CSE entry)</td><td>Level 10</td><td>₹56,100</td></tr></tbody></table>
<p>The 8th Pay Commission has been constituted; when its pay matrix is notified this calculator will be updated. Check your age eligibility with the <a href="/govt-exam-age-calculator/">govt exam age calculator</a> and find openings on <a href="/jobs/">latest govt jobs</a>.</p>
'''+faq([("What is the in-hand salary of Level 7?","At the entry basic of ₹44,900 with 58% DA in a Y city, gross pay is roughly ₹82,000 a month and in-hand after NPS is about ₹75,000, before income tax. Use the calculator above for your exact case."),
("Is HRA paid if government quarters are allotted?","No. HRA is not paid to employees living in government accommodation."),
("Does this include income tax?","No. Income tax depends on your regime and investments, so it is not deducted. CGHS and CGEGIS are also small deductions not shown here."),
("Do state government employees get the same salary?","Not always. Many states follow their own pay commission and DA rates, so use this as a guide for central government posts.")])+app('7th Pay Commission Salary Calculator',B+'/7th-pay-commission-salary-calculator/','Estimate basic pay, DA, HRA, TA and in-hand salary for 7th CPC pay levels.')),
dict(slug='free-govt-jobs-widget',title='Free Latest Govt Jobs Widget for Your Website or Blog',
excerpt='Add an auto-updating Latest Govt Jobs box to your coaching website, blog or college portal. Free, lightweight, no sign-up — just copy and paste two lines of code.',
content='''<p>Run a coaching institute website, a college portal or an education blog? Show your visitors the <strong>latest government job notifications</strong> with this free widget. It updates automatically every 30 minutes, loads asynchronously (it will not slow down your page) and needs no sign-up.</p>
[ej_widget_demo]
<h2>How to add the widget</h2>
<ol><li><strong>WordPress:</strong> go to Appearance → Widgets (or a page editor), add a <em>Custom HTML</em> block and paste the code.</li>
<li><strong>Blogger:</strong> Layout → Add a Gadget → HTML/JavaScript → paste the code.</li>
<li><strong>Any HTML site:</strong> paste the code where you want the box to appear.</li></ol>
<h2>Why use it?</h2><ul><li>Always fresh – new jobs appear without any work from you.</li><li>Each listing links to a detailed page with eligibility, dates and the official apply link.</li><li>Mobile-friendly, accessible and only about 3 KB.</li><li>Completely free. Please keep the small "Powered by Employment Junction" credit.</li></ul>
<p>Need help or a custom version (state-wise or qualification-wise)? <a href="/contact-us/">Contact us</a>. You may also like our free <a href="/govt-exam-age-calculator/">age calculator</a> and <a href="/7th-pay-commission-salary-calculator/">salary calculator</a>.</p>
'''+faq([("Is the widget really free?","Yes. There is no cost or sign-up. We only ask that you keep the credit link."),
("Will it slow down my website?","No. The script is loaded with the async attribute and is served from cache, so it does not block your page."),
("Can I change the number of jobs or the colour?","Yes. Add data-count (4 to 10) and data-color (a hex colour) to the div, as shown above.")])),
]
for p in pages:
    ex=req('GET',f"/wp/v2/pages?slug={p['slug']}&_fields=id")
    body=dict(title=p['title'],slug=p['slug'],content=p['content'],excerpt=p['excerpt'],status='publish',comment_status='closed')
    r=req('POST',f"/wp/v2/pages/{ex[0]['id']}" if ex else '/wp/v2/pages',body)
    print(r.get('id'),r.get('link'))
