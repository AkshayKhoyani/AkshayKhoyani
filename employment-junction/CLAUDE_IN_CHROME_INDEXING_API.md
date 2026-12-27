# Prompt for Claude in Chrome – Google Indexing API setup (employmentjunction.in)

Set up the Google Indexing API for my website https://employmentjunction.in/ . I am logged in to Google in this browser with the account that owns the site's Search Console property. Do the steps in order and stop to ask me whenever Google asks for a confirmation, billing details, a choice not described here, or a file to be picked.

1. Open https://console.cloud.google.com/projectcreate and create a new project named "EJ Indexing" (no organization). Wait until it is created and selected.
2. Open https://console.cloud.google.com/apis/library/indexing.googleapis.com (project "EJ Indexing" selected) and click ENABLE on "Web Search Indexing API". No billing is needed for this API.
3. Open https://console.cloud.google.com/iam-admin/serviceaccounts/create (same project). Service account name: "ej-indexing". Click CREATE AND CONTINUE, skip the role step (no role needed), click DONE.
4. In the service-accounts list open "ej-indexing" → tab KEYS → ADD KEY → Create new key → JSON → CREATE. A .json file downloads to my computer. Do not open, copy or show its contents anywhere. Note the service-account email (looks like ej-indexing@<project-id>.iam.gserviceaccount.com).
   - If key creation is blocked by an organization policy, stop and tell me.
5. Open https://search.google.com/search-console/users?resource_id=https%3A%2F%2Femploymentjunction.in%2F → ADD USER → paste the service-account email → Permission: **Owner** → ADD. (If Owner is not offered, use the "Users and permissions" page of the property settings; it must be Owner, not Full.)
6. Open https://employmentjunction.in/wp-admin/options-general.php?page=ej-google-indexing (I may need to log in to WordPress – ask me). Under "1. Upload the JSON key file" click the file chooser and ask me to select the .json file that downloaded in step 4, then click "Save key". The page must say "Key saved for ej-indexing@…".
7. Click "Test connection". Report the exact message shown (it should say "TEST PASSED").
8. After the test passes, remind me to delete the downloaded .json file from my Downloads folder.

Never paste the key's contents into any chat, form or website other than the WordPress page in step 6.
