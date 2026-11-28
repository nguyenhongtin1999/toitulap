# Incident detail: everyday Vietnamese workflows

Base: hosted v279, source `065a8b2921f454fc6db7b29095fac63ff5cf935e`.

## User-facing change

The library now addresses situations where someone can spend time resolving a problem: a bank trace, repair scope, rental deposit, disputed meter bill, missing SIM/OTP, a late submission, or medical check-in. Fire/flood content starts after safety has been established. A brief boundary provides access to the existing help directory; there is no simulated emergency assessment.

Each of 12 stable incident IDs has three selected cases, each with its own three ordered stages (108 total), a criterion for having achieved each stage, a case-specific tool, editable message, concrete next task, expected outcome and fallback. Only the selected case's route is rendered. The first stage is expanded; later stages and optional tools/messages can be opened when needed. The open stages/tool/message/related-tools disclosures are retained per case in the owner-scoped session so that returning from another app can restore the working area. Nested toggle events are guarded. Existing illustrations, aurora theme and main SOS design are retained.

| Stable ID | Three current cases |
| --- | --- |
| scam | Wrong transfer; debited but not received; suspicious transaction |
| key | Key inside room; lost keys/access card; locksmith adds charges |
| money | Income delayed; essential need; several bills due |
| overload | Blocked task; conflicting deadlines; recurring coordination problem |
| power | Repair responsibility; prolonged outage; water leak/bill mismatch |
| late | Last accepted arrival time; missed booked service; late handover |
| phone | Apple recovery; Android recovery; SIM ownership and lost OTP |
| lost-documents | Lost identity card; driving licence vs registration; missing document near deadline |
| vehicle | Repair quote; vehicle transport; same fault after repair |
| rent | Split payments; deposit settlement; unusual bill |
| fire-flood | Permission to return; damaged belongings; temporary stay and repairs |
| sick-alone | Preparing a visit; BHYT/electronic identity problem; results and follow-up visit |

## Practical corrections

- A bank trace, forwarded recall request and actual recovered money are different outcomes; no common refund deadline is invented.
- Replacing a SIM requires the actual carrier's verification. Blocking outgoing calls is not treated as blocking incoming OTPs; financial services need their own confirmation.
- Identity guidance links to the August 2026 BCA announcement and the official portal, rather than the older separate reissue procedure that was repealed.
- A driving licence and vehicle registration are separate applications. A receipt/appointment slip is not advertised as a universal substitute document.
- BHYT electronic-card access failures are distinguished from entitlement verification. The medical facility/BHXH determines the outcome; no automatic reimbursement or coverage is promised.
- Deposit settlement separates contract terms, handover, natural wear, disputed deductions and payment actually received. There is no automatic double-deposit remedy or universal refund period.
- Repair/locksmith/transport charges are itemized; extra work needs a new decision. A fault after repair is not automatically classified as covered by warranty.
- Stress content now helps negotiate scope and dependencies instead of repeating grounding/water instructions. Late-arrival content asks whether the receiving party can still accept the appointment.

## Tools and state

`content/incident-life-cases.ts` is the authoritative case definition. The playbook, message and follow-up adapters derive from it. `incidentBranchBook` resolves the selected tool for UI, validation, output and archived drafts.

The meter comparison uses fixed-point readings (up to three decimals), integer VND inputs and BigInt multiplication/rounding. Blank/invalid/backwards readings do not produce a total. The formula is a single entered rate plus separately entered fees; it is explicitly not a stepped tariff, legal-price assessment or permission to withhold payment. Both positive and negative differences are displayed.

Search can select the matching case and hands its ID to the full page. Earlier query words require full-word matches; the last word can be a prefix. Long narrative text must match within one passage, avoiding unrelated cross-case word matches. Private drafts/records are never indexed.

Existing 12 IDs and all original `completedSteps` strings remain unchanged. Saved contact/evidence/follow-up/safety data is not migrated or overwritten. Previous ticks are shown in a closed legacy disclosure only when relevant and are not used as progress for the new route. Safety stays in an optional record disclosure, separate from the primary work status. New tickets start without legacy ticks or an invented 30-minute checkpoint. Calendar preparation requires an explicit date and time; the user then saves through the existing calendar editor. Follow-up suggestions prioritize the selected case, with other cases behind a disclosure.

## Research scope

Checked 16–17 October 2026 (Vietnam time), using official/provider primary sources. Workflow, negotiation examples and worksheets are editorial suggestions. Sources substantiate their described procedural scope, not an expert-reviewed outcome in each case.

- Vietcombank trace timing and recall scope: https://digibankm5.vietcombank.com.vn/get_file/ibomni/html/thoi-gian-tra-soat.html
- BCA procedural change 5230/QĐ-BCA-C06, 18 August 2026: https://bocongan.gov.vn/chinh-sach-phap-luat/bai-viet/cong-bo-thu-tuc-hanh-chinh-moi-ban-hanh-thu-tuc-hanh-chinh-duoc-sua-doi-bo-sung-va-bai-bo-thuoc-tham-quyen-giai-quyet-cua-bo-cong-an-1787732411
- BCA service portal: https://dichvucong.bocongan.gov.vn/
- VNPT lost SIM and verification: https://daklak.vnpt.com.vn/tin-tuc-su-kien/202609/mat-sim-ien-thoai-thi-phai-lam-sao-huong-dan-khoa-va-lam-lai-sim-fbc1cc8/
- BHXH check-in, including electronic-card errors: https://baohiemxahoi.gov.vn/tintuc/Pages/linh-vuc-bao-hiem-y-te.aspx?CateID=0&ItemID=25292
- EVN official bill tool: https://www.evn.com.vn/vi-VN/cong-cu-tinh-hoa-don/Cong-cu-tinh-hoa-don-tien-dien-60-172
- Civil Code 2015, Articles 328, 477, 479, 482: https://vanban.chinhphu.vn/default.aspx?docid=183188&pageid=27160 (cross-checked through Ministry of Justice legal database ItemID 95942).
- Ministry of Industry and Trade on consumer negotiation/warranty: https://moit.gov.vn/tin-tuc/bao-chi-voi-nguoi-dan/mot-so-trach-nhiem-quan-trong-ve-bao-ve-quyen-loi-nguoi-tieu-dung-cua-cac-to-chuc-ca-nhan-phan-phoi-ban-le-hang-tieu-dun.html
- Apple lost/stolen device: https://support.apple.com/vi-vn/120837
- Google lost Android: https://support.google.com/accounts/answer/6160491?hl=vi

## Validation

- 74 related Node tests: workflow/case/tool controllers and SSR, captures, owner isolation, legacy normalization, search and exact branch handoff, ticket filters, notes, writing/calendar handoffs and existing navigation/storage boundaries.
- New everyday fixture covers 36 routes, 108 stages, 87 SSR/controller states, all-size record outputs, original persisted labels and fixed-point bill boundaries.
- TypeScript `tsc --noEmit`.
- Lightning CSS parsing for Safari 16: new life styles plus existing playbook/ticket styles; zero warnings.
- Production build/package through Sites workflow, followed by archive/source/asset verification.

No supported control-browser capability is exposed in this managed environment. Browser layout, native disclosure behavior, focus, clipboard/dialler, actual carrier/bank processing and real account/medical outcomes are not verified by SSR/controller checks.
