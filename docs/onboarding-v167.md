# Onboarding v167 — return to Tôi Tự Lập

Three short screens introduce the current application: its everyday value, Checklist-to-tool continuation, and Cò Vàng. The visual direction follows the current brand: gold Cò Vàng, rounded app glyphs, a light paper / dark ink canvas, soft pastel illustration fields and a stable mobile action area. Photography is no longer loaded by the introduction.

## UX copy

1. **Tự lập là chuyện nhỏ.** Tiền bạc, bữa ăn, việc cần nhớ. Một nơi để bạn tự xoay xở dễ hơn.
2. **Từng bước nhỏ. Rõ cách làm.** Checklist chỉ cách làm. Lưu kết quả vào công cụ phù hợp để quay lại thực hiện.
3. **Băn khoăn gì, hỏi Cò Vàng.** Chưa biết bắt đầu từ đâu? Cò Vàng giúp bạn tìm gợi ý và mở đúng công cụ đang cần.

Primary: Tiếp tục on screens 1–2; Bắt đầu khám phá on screen 3 opens Home. Optional links open the existing Checklist or Cò Vàng. Skip is always available. No account form, new survey, assistant API call or record creation is added. The illustration on screen 2 is visibly labelled MINH HOẠ and hidden from assistive technology; it conveys saving a selected meal for preparation, without claiming the user has saved, performed or eaten anything.

## Design and motion

One large illustration and one short idea per screen. Headings and body text are centered; page progress, Back and the primary button are in a fixed footer. Source and result cards in the middle illustration use vertical flow rather than competing absolute text boxes. On small-height screens the illustration has a bounded minimum and content can scroll while actions remain fixed.

Welcome: the mascot arrives with a small soft overshoot, app glyphs appear in sequence, and decorative elements settle. Continuation: Checklist appears, the example selection reveals, a connector draws downward and the destination card arrives. Companion: the mascot arrives and the short question/suggestion bubbles follow. The longest sequence finishes within 1.65 seconds. Horizontal dragging gives the art a slight depth offset. There is no automatic advance, infinite animation or delayed side effect. Both the system and app reduced-motion preferences reveal final states immediately.

Light and dark modes share the same arrangement and character identity. The current gold/silver brand files remain unchanged. Inactive screens are inert and aria-hidden. Focus goes to the active heading, keyboard navigation stays in the dialog, and pointer capture is released when cancelling or changing pages. The existing completed-introduction key and replay location are preserved.

## Research used

- Apple Onboarding: https://developer.apple.com/design/human-interface-guidelines/onboarding
- Apple Motion: https://developer.apple.com/design/human-interface-guidelines/motion
- Android Authentication & Onboarding: https://developer.android.com/design/ui/mobile/guides/patterns/onboarding

The implementation applies their guidance on clear feature value, short optional education, explicit progress, user-controlled navigation and purposeful motion. These principles guide this design; they do not certify its visual quality.

## Final assets and generation method

Generated with the built-in ImageGen tool using the existing transparent mascot as the identity reference. The fallback CLI was not used. The two 1254 × 1254 RGBA originals remain in the generator output folder. The project uses WebP delivery encodings at the same dimensions, quality 92 and alpha quality 100; transparency is retained and no semantic or compositional editing was performed during encoding. Total delivery size: 354,250 bytes.

- /workspace/scratch/b74c1fb7bd45/.sites-checkout/public/onboarding/co-vang-welcome-v167.webp
- /workspace/scratch/b74c1fb7bd45/.sites-checkout/public/onboarding/co-vang-guide-v167.webp

Reference: /workspace/scratch/b74c1fb7bd45/.sites-checkout/public/tro-ly-mascot-transparent.png

## Final prompt set

### Welcome

Use case: identity-preserve / stylized-concept. Reference image: the provided transparent Cò Vàng mascot is the authoritative character identity and material reference. Create one new pose of exactly this same mascot for the Vietnamese mobile app Tôi Tự Lập onboarding. Preserve the recognizable huge round white eyes and black pupils, long orange bird beak, bright yellow color, two curving yellow crest feathers, smooth glossy 3D finish, proportions and cheerful personality. Clean professionally lit 3D character cutout on a genuinely transparent background. Square composition, whole head and hands visible with 8% breathing room, waist-up character fills most of the square. No background, no circle, no ground plane, no text, no logos, no extra characters, no clothes, no human feet, no props other than the familiar cream notebook and pencil. Match the reference, no new character design. Pose: a friendly welcome. Cò Vàng faces the viewer with a gentle head tilt and bright welcoming eyes. Its right yellow hand is raised beside its head in a small open-handed wave, all fingers neat and plausible in the same cartoon anatomy as the reference. Its left arm holds the familiar closed cream spiral notebook at chest height, with pink and cyan tabs. An elegant lively silhouette suitable for a large mobile hero. Warm soft studio lighting, polished but not overexposed.

### Companion

Use case: identity-preserve / stylized-concept. Reference image: the provided transparent Cò Vàng mascot is the authoritative character identity and material reference. Create one new pose of exactly this same mascot for the Vietnamese mobile app Tôi Tự Lập onboarding. Preserve the recognizable huge round white eyes and black pupils, long orange bird beak, bright yellow color, two curving yellow crest feathers, smooth glossy 3D finish, proportions and cheerful personality. Clean professionally lit 3D character cutout on a genuinely transparent background. Square composition, whole head and hands visible with 8% breathing room, waist-up character fills most of the square. No background, no circle, no ground plane, no text, no logos, no extra characters, no clothes, no human feet, no props other than the familiar cream notebook and pencil. Match the reference, no new character design. Pose: a helpful companion. Cò Vàng faces the viewer in a slight three-quarter turn, head tilted with an attentive friendly expression. The familiar cream spiral notebook with pink and cyan tabs is held low in its left arm. Its right yellow hand holds the familiar small yellow pencil and gently points it diagonally upward to the left, as if offering a suggestion beside a speech bubble that will be drawn separately in HTML. Keep the whole pencil, crest and hands within the frame, clean compact silhouette. No drawn speech bubble or typography. Warm soft studio lighting.

## Verification scope

TypeScript, React static interaction and semantic checks, existing app navigation tests, CSS scope, alpha metadata and production artifact integrity are checked. The supported browser-control skill is unavailable; no browser or physical-device Safari rendering is claimed.

