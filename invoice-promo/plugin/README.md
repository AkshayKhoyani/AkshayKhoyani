# Premium invoice — live code (yashi-toolkit plugin)

`inc/invoice-premium.php` is the file running on the site at
`wp-content/plugins/yashi-toolkit/inc/invoice-premium.php`.

Small edits made on the site alongside it:

- `yashi-toolkit.php`: `require_once YF_DIR . 'inc/invoice-premium.php';` after the `gst.php` line.
- `inc/admin.php` (GST & Invoices page): settings for the loyalty gift (on/off, amount, minimum order,
  days valid) and the promo banner (small heading, title with `{highlight}`, text, link, image).
- `inc/offers.php` (`yf_one_offer_only`): the loyalty gift coupon is not counted against the
  automatic offers, so it always comes on top.

What it does:

- Invoices (not credit notes) use the premium design; `&classic=1` shows the plain layout. If anything
  fails while building the page, the plain layout from `gst.php` is shown.
- Loyalty gift: when the invoice is issued, a coupon FIRSTNAME + amount (e.g. ZAHID100) is made:
  fixed ₹100 off the next order, minimum ₹999, valid for 30 days, one use, only for the customer's email.
  It can be used together with any other coupon, including "individual use" ones.
- Refer & Earn code of the customer (from `growth.php`); reward set to ₹149 once.
- Review QR, other colours of the same design (`colours.php`), promo banner, care tips, return-policy QR,
  Instagram help box. QR codes are drawn in the browser with `assets/qrcode.js`.
