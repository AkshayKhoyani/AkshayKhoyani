"""Create / refresh the free tools hub (/tools/) and one SEO page per tool (/tools/<slug>/). Idempotent.

Usage: python3 setup/tools_pages.py
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "engine"))
from td import req  # noqa: E402

# slug: (page title, seo title <= 65, meta description <= 160, keyword, intro, [how-to steps], [(q, a), ...])
TOOLS = {
    "emd-calculator": (
        "EMD & Performance Security Calculator (Free)",
        "EMD Calculator for Tenders – EMD, PBG & BG Cost (Free)",
        "Free EMD calculator: earnest money, performance security / ePBG, MSE & startup exemption and bank guarantee cost for any Indian tender.",
        "EMD calculator",
        "Work out the Earnest Money Deposit (EMD), the performance security (PBG / ePBG) and what the bank guarantees will cost you before you bid. Check whether you can claim the MSE or startup EMD exemption.",
        ["Enter the estimated tender value from the NIT.", "Choose how the NIT states the EMD – a percentage or a fixed amount.", "Select your category (General, MSE, Startup) to see if EMD is exempt.", "Enter the performance security % and your bank's BG commission to see the total cost."],
        [("How much is EMD in government tenders?", "EMD is usually stated in the tender document. Under the General Financial Rules 2017 it is typically 2% to 5% of the estimated value, and many tenders accept a Bid Security Declaration instead."),
         ("Are MSEs exempt from EMD?", "Micro and Small Enterprises registered for the tendered item are generally exempt from EMD under the Public Procurement Policy for MSEs, but always follow the exemption clause in the tender document and upload proof."),
         ("What is performance security?", "Performance security (PBG / ePBG) is a guarantee the successful bidder gives after award, usually 3% to 10% of the contract value as per GFR 2017, valid until after the warranty or contract period."),
         ("Is this EMD calculator free?", "Yes. Every tool on Tender Direct is free and works in your browser; nothing you type is sent to our server.")]),
    "manpower-rate-calculator": (
        "Manpower / Security / Housekeeping Tender Rate Calculator",
        "Manpower Tender Rate Calculator – EPF, ESIC, Bonus, GST",
        "Free manpower rate calculator for security, housekeeping and outsourcing tenders: minimum wage, EPF, ESIC, bonus, leave, service charge and GST.",
        "manpower tender rate calculator",
        "Calculate the correct per-person monthly rate for security guard, housekeeping, data entry, driver and other outsourcing tenders. The tool adds EPF, ESIC, bonus, leave reserve, uniform and your service charge to the minimum wage and warns you if your rate falls below the statutory floor.",
        ["Enter the minimum wage + VDA for the category from your state or central labour notification.", "Keep EPF / ESIC / bonus switched on as applicable – the tool applies the statutory ceilings.", "Add leave reserve, uniform and relievers if the NIT asks for them.", "Enter your service charge to see the quoted rate, the monthly contract value and GST."],
        [("How is the manpower tender rate calculated?", "Rate = minimum wage (basic + VDA) + employer EPF, EDLI and admin charges + employer ESIC (if wages are within the ESIC limit) + bonus + leave and other reserves + uniform + service charge, plus GST on the total."),
         ("What is the ESIC wage limit?", "Employer ESIC contribution (3.25%) applies to employees whose gross monthly wage is up to ₹21,000. The tool switches it off automatically above that limit."),
         ("Can I quote zero service charge?", "Many tenders reject bids with zero or negative service charge, and rates below the statutory minimum are liable to rejection. Check the NIT for any minimum service charge rule."),
         ("Where do I find the minimum wage?", "Use the latest minimum wage notification of the state labour department for the category and zone, or the Chief Labour Commissioner (Central) rates for central government establishments.")]),
    "supply-bid-calculator": (
        "Supply Tender Bid Price Calculator",
        "Supply Tender Price Calculator – GST, Freight, Margin",
        "Free supply bid calculator: quote price from cost, GST, freight, insurance, installation, margin and interest cost of delayed payment.",
        "supply tender price calculator",
        "Price a goods / supply tender correctly: start from your ex-works cost and add GST, freight, insurance, installation, packing, warranty provision, overheads and margin. See your break-even price and the hidden cost of waiting for payment.",
        ["Enter the unit cost and quantity.", "Select the GST rate for the HSN code of your item.", "Add freight, insurance and installation as per the delivery terms in the NIT.", "Set your margin and payment days to see the final quote and profit."],
        [("Should I quote prices with or without GST?", "Follow the price bid format of the tender. GeM and most e-tenders ask for the price inclusive of all taxes; the calculator shows both."),
         ("How do I account for late payment?", "Enter the expected payment days and your cost of capital; the tool adds the interest cost so your margin is not eaten up by delays."),
         ("What is Make in India Class-I?", "Under the Public Procurement (Make in India) Order, a Class-I local supplier has local content of 50% or more and gets purchase preference where the tender allows it.")]),
    "space-licence-fee-calculator": (
        "Airport, Railway & Municipal Space Licence-Fee Bid Calculator",
        "Licence Fee Calculator – Airport, Railway, Shop Tender",
        "Free calculator for airport, railway and municipal shop, kiosk, F&B, parking and ad licence tenders: escalation, MAG vs revenue share, break-even.",
        "licence fee tender calculator",
        "Bidding for a shop, kiosk, food court, parking or advertising space at an airport, railway station, bus stand or municipal market? Work out the licence fee with annual escalation, compare MAG vs revenue share, see the security deposit and the monthly sales you need to break even.",
        ["Enter the area and the rate per square metre (or a lump-sum monthly fee).", "Enter the escalation % and licence period from the tender.", "If the tender is 'MAG or revenue share, whichever is higher', enter the share % and your expected sales.", "Add your own running costs to see profit and the highest rate you can safely bid."],
        [("What is MAG in airport tenders?", "MAG is the Minimum Annual Guarantee – the licensee pays the higher of the guaranteed amount or the agreed percentage of revenue."),
         ("Is GST payable on licence fee?", "Yes, GST is generally charged on licence fees and paid by the licensee; check the tender's commercial terms."),
         ("How much should I bid per square metre?", "Bid only up to the rate at which your expected sales still cover the fee, your costs and your target margin – the calculator shows this maximum rate.")]),
    "road-work-cost-calculator": (
        "Road & Civil Works Cost Calculator for Tenders",
        "Road Work Cost Calculator – Material, Labour, Machinery",
        "Free road and civil works costing tool: item-wise material, labour and machinery cost, overheads, profit, GST, labour cess and % above or below estimate.",
        "road work cost calculator",
        "Estimate what a road or civil work will really cost you – earthwork, GSB, WMM, bituminous layers, concrete, drains – with material, labour, machinery, carriage, overheads and profit, and see how far your bid is above or below the estimate put to tender.",
        ["Enter the BOQ quantities from the tender.", "Enter your rates from the state SOR / CPWD DSR or current market quotes.", "Add labour man-days and machinery hours.", "Set overheads and profit and compare your total with the estimated cost."],
        [("Where do I get road work rates?", "Use your state PWD / CPWD Schedule of Rates (SOR / DSR) and the latest bitumen price circular, adjusted for current market prices and lead."),
         ("What is labour cess in works contracts?", "Building and Other Construction Workers welfare cess of 1% of the cost of construction is generally deducted from contractor bills."),
         ("How much below estimate is too low?", "Very low bids may be asked for justification or extra performance security. Check the tender conditions and keep a realistic margin.")]),
    "building-cost-estimator": (
        "Building Construction Cost Estimator",
        "Building Construction Cost Estimator – Per Sq Ft (Free)",
        "Free building cost estimator: quick plinth-area estimate or item-wise cost with your local rates, services, contingencies and GST.",
        "building construction cost estimator",
        "Get a quick estimate of building construction cost per square metre / square foot using plinth-area rates, or build an item-wise estimate for excavation, concrete, brickwork, plaster, flooring, painting and doors & windows with your own rates.",
        ["Choose quick (plinth area) or item-wise mode.", "Enter the built-up area and your rate (CPWD Plinth Area Rates or local).", "Adjust the % for services and contingencies.", "Compare the result with the tender's estimated cost."],
        [("How is building cost estimated?", "A quick estimate multiplies the built-up area by a plinth-area rate and adds services; a detailed estimate adds up item-wise quantities × rates."),
         ("What are CPWD Plinth Area Rates?", "CPWD publishes plinth-area rates for different building types, updated with cost indices. Use the latest edition or local rates.")]),
    "l1-margin-check": (
        "L1 Bid Margin Check – How Low Can You Bid?",
        "L1 Margin Check – Profit at Every Discount Below Estimate",
        "Free L1 calculator: see your profit at every discount below the estimated cost, your break-even discount and whether you can match past L1 rates.",
        "L1 bid calculator",
        "Before you quote below the estimate, see exactly how much profit you make at each discount level, the discount at which you start losing money, and how your break-even compares with L1 discounts seen in similar tenders.",
        ["Enter the estimated cost put to tender and your total cost to execute.", "Optionally enter L1 discounts you have seen in similar tenders.", "Set the minimum profit you want.", "Read the table to pick a safe bid."],
        [("What is L1 in tenders?", "L1 is the lowest evaluated price bid. In most government tenders the contract goes to the L1 bidder among technically qualified bidders."),
         ("How do I decide the discount?", "Never go beyond your break-even discount; compare it with past L1 discounts in the same department to judge whether the tender is worth bidding.")]),
    "gem-bid-price-check": (
        "GeM Bid Price & MSE Purchase Preference Check",
        "GeM Price Check – L1, MSE Preference (L1+15%), RA",
        "Free GeM tool: compare your price with L1, check the MSE purchase preference band (L1 + 15%), Make in India preference and reverse auction steps.",
        "GeM L1 price check",
        "Check where your GeM bid stands against the L1 price, whether you fall inside the MSE purchase-preference band (L1 + 15%), and how many reverse-auction steps you can take before hitting your floor price.",
        ["Enter your price, the L1 price and your cost.", "Tick MSE / Make in India Class-I if applicable.", "Enter the reverse-auction decrement %.", "See your position and the lowest safe price."],
        [("What is MSE purchase preference on GeM?", "Under the Public Procurement Policy for MSEs, an MSE quoting within L1 + 15% may be allowed to supply part of the quantity (up to 25%) by matching the L1 price, where the bid permits."),
         ("What is reverse auction on GeM?", "If the bid has 'Bid to RA' enabled, qualified bidders compete in an online reverse auction where prices drop in steps.")]),
    "bid-document-checklist": (
        "Tender Bid Document Checklist & Annexure Formats (Hindi/English)",
        "Tender Document Checklist & Affidavit Formats (Free)",
        "Free tender document checklist with affidavit, undertaking, bid security declaration and Make in India certificate formats in Hindi and English.",
        "tender document checklist",
        "Most bids are rejected on paperwork, not price. Tick off every document you need – registrations, financials, experience, EMD, declarations – and use ready affidavit and undertaking formats in Hindi and English.",
        ["Pick the tender type (Works, Goods, Services, Manpower, GeM).", "Tick each document as you prepare it – your progress is saved in this browser.", "Open a template, fill in your details and print it on stamp paper/letterhead as the NIT requires."],
        [("Which documents are needed for a government tender?", "Typically PAN, GST, registration certificate, turnover and ITR proof, experience certificates, EMD or exemption proof and declarations such as non-blacklisting – but always follow the tender's own list."),
         ("Can I use these affidavit formats?", "Use the format given in the tender document if there is one. These are generic drafts to save time – get them checked before submission.")]),
    "emd-refund-tracker": (
        "EMD & Bank Guarantee Refund Tracker",
        "EMD Refund Tracker – Reminders, RTI & MSME Letters",
        "Free EMD / PBG refund tracker: see money blocked, overdue refunds and BG expiry, and draft refund request, RTI and MSME Samadhaan letters.",
        "EMD refund tracker",
        "Keep track of every EMD, bank guarantee and security deposit you have given. See how much money is blocked, which refunds are overdue and which BGs are expiring – and draft a refund request, an RTI application or an MSME Samadhaan note in one click. Your data stays in your browser.",
        ["Add each EMD / PBG / SD with amount, date and expected refund days.", "Check the overdue list regularly.", "For an overdue refund, generate a request letter or an RTI draft.", "Export a backup file so you don't lose your list."],
        [("How long does EMD refund take?", "Unsuccessful bidders' EMD is generally returned after the award of contract, commonly within about 30 days; check the tender's EMD refund clause."),
         ("Is my data uploaded anywhere?", "No. The tracker stores everything only in your own browser on this device. Use Export to keep a backup.")]),
    "tender-eligibility-checker": (
        "Tender Eligibility Checker – Turnover, Experience & Documents",
        "Tender Eligibility Checker – Turnover & Experience (Free)",
        "Free tender eligibility checker: compare the NIT's turnover, similar-work experience (3×40%, 2×50%, 1×80%), net worth and registrations with your own.",
        "tender eligibility checker",
        "Before you spend time on a bid, check if you qualify. Enter the tender's turnover, similar-work experience, net worth and registration conditions, then your own figures – get a clear go / no-go and the list of missing documents.",
        ["Enter the conditions from the tender's eligibility clause.", "Enter your last 3 years' turnover and completed similar works.", "Tick the registrations you hold.", "Read the verdict and fix the gaps before bidding."],
        [("What does 3 works of 40% mean?", "It is a common experience rule: three similar completed works each of at least 40% of the estimated cost, or two of 50%, or one of 80%, within the period stated in the NIT."),
         ("Do MSEs get relaxation in experience and turnover?", "Only if the tender allows it. Many GeM bids show 'MSE relaxation for years of experience and turnover: Yes/No' in the bid details.")]),
}


def page_html(slug, intro, steps, faq):
    out = [f"<p>{intro}</p>", f'[td_tool slug="{slug}"]', "<h2>How to use</h2><ol>"]
    out += [f"<li>{s}</li>" for s in steps]
    out.append("</ol><h2>Frequently Asked Questions</h2>")
    out += [f"<h3>{q}</h3><p>{a}</p>" for q, a in faq]
    out.append('<p><em>All Tender Direct tools are free and run in your browser. They give an indicative calculation; '
               'always follow the tender document, the latest notifications and your CA / engineer.</em></p>')
    return "\n".join(out)


def upsert(slug, title, content, parent=0):
    found = req("GET", f"/wp/v2/pages?slug={slug}&status=publish,draft&context=edit&parent={parent}")
    body = {"slug": slug, "title": title, "content": content, "status": "publish", "parent": parent}
    if found and found[0]["title"]["raw"] == title and found[0]["content"]["raw"].strip() == content.strip():
        return found[0]["id"], False
    p = req("POST", f"/wp/v2/pages/{found[0]['id']}" if found else "/wp/v2/pages", body)
    return p["id"], True


def seo(pid, title, desc, kw):
    req("POST", "/rankmath/v1/updateMeta", {"objectType": "post", "objectID": pid, "meta": {
        "rank_math_title": title + " | Tender Direct", "rank_math_description": desc, "rank_math_focus_keyword": kw}})


def main():
    changes = 0
    hub_html = ("<p>Free tools for Indian tender bidders – calculate EMD and bank-guarantee cost, manpower rates with EPF/ESIC/bonus, "
                "supply and works pricing, airport and railway licence fees, check your L1 margin and eligibility, and keep every document ready. "
                "No login, no fee – everything runs in your browser.</p>\n[td_tools_hub]")
    hub, ch = upsert("tools", "Free Tender Tools & Calculators", hub_html)
    if ch:
        seo(hub, "Free Tender Tools & Calculators for Bidders", "Free tender calculators: EMD, manpower rate, supply price, licence fee, road costing, L1 margin, GeM price, eligibility and document checklist.", "tender calculator")
        changes += 1
    for slug, (title, seo_t, desc, kw, intro, steps, faq) in TOOLS.items():
        pid, ch = upsert(slug, title, page_html(slug, intro, steps, faq), parent=hub)
        if ch:
            seo(pid, seo_t, desc, kw)
            req("POST", f"/wp/v2/pages/{pid}", {"excerpt": desc})
            changes += 1
    print(f"{changes} tool pages created/updated")


if __name__ == "__main__":
    main()
