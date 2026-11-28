# Incident details: continue when a stage is blocked

Base: published v284, source `ec29784da32fa35f5ff2ed21d5fd4dad2030b501`.

Each of the 36 current cases now has two specific obstacles, placed at the stage where they occur. The 72 disclosures begin closed. Opening one shows a practical next move, a question to edit, and the information to clarify before continuing. Examples include a bank call without a reference, a repair quote that grows, a rental deposit promised but not received, a booking passed between a reseller and operator, and electronic BHYT verification at reception.

The question opens the existing Soạn lời preview with the exact case's support/landlord/work scenario. The existing writing flow controls using, appending or replacing a draft. Opening the preview neither sends a message nor changes the incident tool message, evidence, safety, Calendar, or task record. Disabled actions also guard their handler.

Open obstacle IDs are optional metadata in each case's existing owner-scoped memory session. Switching cases and returning from another app retains these disclosures in the current session. Cloning and validation cover the new arrays; old views without the optional field remain valid. Reload persistence is not added. No account/storage schema is changed.

Public obstacle content is searchable with the correct case handoff and is included next to its stage in the downloadable guide. Exact public phrases containing common conversational filler words can now match without removing those words from the passage. Private drafts remain excluded from both search and guide exports.

## Content and source scope

The detours, negotiation questions and expected clarifications are editorial suggestions, not new provider deadlines, legal determinations or medical instructions. They do not promise a refund, grant a payment extension, establish repair liability, authorize return to a damaged room, or interpret test results.

Checked official/provider sources on 17 October 2026 Vietnam time. Existing per-guide source links and scopes remain available:

- Vietcombank distinguishes forwarding a recall request from actual recovery: https://digibankm5.vietcombank.com.vn/get_file/ibomni/html/thoi-gian-tra-soat.html
- Ministry of Industry and Trade describes consumer negotiation and warranty records: https://moit.gov.vn/tin-tuc/bao-chi-voi-nguoi-dan/mot-so-trach-nhiem-quan-trong-ve-bao-ve-quyen-loi-nguoi-tieu-dung-cua-cac-to-chuc-ca-nhan-phan-phoi-ban-le-hang-tieu-dun.html
- BHXH describes electronic-card/connectivity failures and verification by the medical facility/BHXH: https://baohiemxahoi.gov.vn/tintuc/Pages/linh-vuc-bao-hiem-y-te.aspx?CateID=0&ItemID=25292
- Apple explicitly permits signing in at iCloud.com/find to mark a lost device without a verification code, and warns against messages claiming a device was found: https://support.apple.com/vi-vn/120837
- Google describes the state-dependent options and consequences of Android remote erasure: https://support.google.com/accounts/answer/6160491?hl=vi
- VNPT describes lost-SIM verification and replacement; the questions direct other subscribers to their own carrier: https://daklak.vnpt.com.vn/tin-tuc-su-kien/202609/mat-sim-ien-thoai-thi-phai-lam-sao-huong-dan-khoa-va-lam-lai-sim-fbc1cc8/

## Verification

51 related Node tests passed, including all incident fixtures, action boundaries and writing handoffs. The new fixture covers all 36 cases/72 obstacles, 1,008 SSR/controller states and 1,584 explicit actions: stage placement, light/dark render contexts, exact writing scenario, disabled guards, native-toggle filtering, case switches, remounts, defensive copies, owner isolation, legacy views, public search and TXT exports. TypeScript and the content validator passed. Updated CSS parses and emits for Safari 16 without warnings.

Publication gates: production build and supported source/archive packaging. No supported control-browser capability is exposed in this managed environment; no preview server is started. Physical layout, native disclosure/focus, touch behavior and actual provider/medical outcomes remain unverified by these checks.
