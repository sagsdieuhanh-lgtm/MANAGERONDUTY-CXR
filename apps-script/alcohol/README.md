# MANAGER V2.24 — TEST integration (not a production release)

The existing V2.23 cron remains the source of roster selection and draft generation
at 08:30/18:30 ICT, with 3 additional five-minute slots. This branch adds a bounded
TEST-only Drive worker, not an approved archive writer. The test bridge can only
read the two actual cached V2.23 test drafts for 2027-01-01; it cannot retrieve
normal reports. Initial upload and at most three retries; claims expire after five
minutes. Failed or lost ACKs do not generate another filename, and file content,
parent, MIME, size and hash are rechecked. Do not enable recurring triggers until
the end-to-end test has passed. Disable the test retry trigger once completed.

Install the Apps Script under the authorized account; replace the two CONFIGURE
placeholders in the private script with the verified account and TEST folder ID
(a separate folder directly in My Drive, not under the official archive).
The manifest requests Google ID identity, file storage, HTTP requests and trigger
management. Authorize under the owner account. Never send Drive access tokens,
Supabase service role keys, or passwords to the script. Configure the Edge
function with the corresponding OAuth client audience and owner email as private
environment settings (for the initial test deployment, those two non-secret
values were pinned directly in its server code). JWT signature, expiry, issuer,
audience and verified email must pass. Deploy only this TEST function with
verify_jwt=false, because it validates Google ID tokens itself. Apply the
restricted SQL migration. Run syncTestDrafts, verify logs and both Drive files,
and compare sizes and SHA-256 with the database. Confirm the SQL ledger contains
the same IDs. Run again, confirm zero jobs and no duplicates.

The clean template upload was independently checked twice on 28 Dec 2026:
S 238284 bytes, T 237942 bytes, same IDs on retry. This verifies owner Drive write
permission only. The two cached Supabase test drafts were uploaded and verified on 28 Dec 2026: S 240512 bytes and T 240167 bytes. Both database receipts show one attempt and confirmed SHA-256/Drive ID; second run returned zero jobs. Drive listing verified only four private TEST files (two templates plus two generated drafts).
The ADMIN status read uses the separate, restricted TEST receipt RPC. An official archive worker is deliberately not wired. Do not enable production upload until approval requirements are resolved. Official
archive has no verified measurement source or authorized signatures yet; the
V2.23 approval gate remains locked. No official archive files are created.

## V2.25 routing preflight (not a release)
Add `RoutingV225.gs` without replacing Code.gs. Run `inspectOfficialArchiveV225` read-only, then `testArchiveRoutingV225` twice. No trigger. For results and outstanding approvals see `HDSD_ALCOHOL_V2.25.md` at the repository root.
