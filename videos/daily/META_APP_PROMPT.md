# Claude ke liye prompt: Finance Junction Instagram autopost ka naya Meta app + token

(Ye prompt browser wale Claude, jaise Claude in Chrome, ko do. Tab pehle se business.facebook.com aur developers.facebook.com par login hona chahiye.)

---

Mujhe apne Instagram account **@financejunction.in** (Finance Junction) ke liye auto-post wapas chalu karna hai. Iske liye ek naya Meta app aur ek kabhi expire na hone wala System User token chahiye. Purana app maine khud delete kiya tha, kyunki woh Yashi Fashion ke ads setup se takra raha tha.

## Zaroori niyam (inhe todna nahi hai)
- **Yashi Fashion** ke ads, ad account, pixel, page, catalog, business portfolio ya uske kisi app ko **bilkul mat chhuna**: na edit, na delete, na naya asset jodna.
- Kuch bhi **delete mat karna**. Kisi aur app ya system user ki settings mat badalna.
- Agar Finance Junction aur Yashi Fashion ek hi business portfolio mein hain, to naye app aur system user ko **sirf Finance Junction ke assets** do (FB Page "Finance Junction" + IG @financejunction.in).
- Token banne ke baad use **kahin paste mat karna**, na chat mein, na kisi file mein, na screenshot mein. Sirf mujhe batao ki token ban gaya hai. Main khud copy karunga.
- Koi payment, billing ya ad spend wala step aaye to ruk jao aur mujhse pucho.
- Koi step samajh na aaye ya Meta ka page alag dikhe, to andaza mat lagao. Ruk kar mujhse pucho.

## Steps
1. **Sahi business portfolio pakka karo**: business.facebook.com par woh portfolio kholo jismein Finance Junction ka Facebook Page aur Instagram @financejunction.in hai. Mujhe portfolio ka naam batao aur mera confirm hone do.
2. **Naya app banao**: developers.facebook.com → My Apps → Create App.
   - App name: `FJ Autopost 2027`
   - Use case: "Other" → type **Business**.
   - Business portfolio: step 1 wala (Finance Junction).
   - App contact email: mera jo email pehle se bhara ho, wahi rehne do.
3. **App mein products jodo**: "Instagram" (Instagram API setup with Facebook Login / Instagram Graph API) aur "Facebook Login for Business" (agar maange). Koi review submit mat karna.
4. **System user**: business.facebook.com → Settings → Users → System users.
   - Agar Finance Junction ke liye pehle se koi system user hai, use use karo. Warna naya banao: name `fj-autopost`, role **Admin**.
5. **Assets assign karo** (sirf isi system user ko):
   - Pages → "Finance Junction" → Full control.
   - Instagram accounts → @financejunction.in → Full control.
   - Apps → `FJ Autopost 2027` → Full control (Manage app).
6. **Token banao**: usi system user par "Generate new token":
   - App: `FJ Autopost 2027`
   - Token expiration: **Never**
   - Permissions: `instagram_basic`, `instagram_content_publish`, `instagram_manage_comments`, `instagram_manage_insights`, `pages_show_list`, `pages_read_engagement`, `business_management`
   - Generate dabao. Token screen par dikhe, to mujhe bolo: "Token ban gaya, ab copy kar lo". Token khud copy ya paste mat karna.
7. **App ko Live karna (sirf agar Meta zidd kare)**: agar token ya publish ke liye app ko Live mode maange, to mujhe batao. Privacy policy URL ke liye main link dunga. Khud se kuch mat bharna.

## Aakhir mein mujhe ye batao (Hindi mein)
- Kaunsa business portfolio use hua.
- App ka naam aur App ID (ID batana theek hai, token nahi).
- System user ka naam.
- Kaunsi permissions token mein aayi, aur expiry "Never" hai ya nahi.
- Kahin koi step ruka ya Yashi Fashion ka kuch dikha to woh bhi.
