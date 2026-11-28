# Onboarding v166 — everyday stories

This version replaces the v165 quiet canvas and destination questionnaire with three editorial photo scenes: morning food, a planning moment, and a pause to ask Cò Vàng. Vietnamese copy describes the current app and makes no claim that an example completes a real task.

## Final project assets

Created with the built-in ImageGen tool, not the fallback CLI. All three originals are portrait 1024 × 1536 PNGs. The project copies are WebP delivery encodings at the same dimensions, quality 88; no compositional or semantic editing was applied. Together the three delivery files total 439,846 bytes. Original PNGs remain in the generator output folder.

- /workspace/scratch/b74c1fb7bd45/.sites-checkout/public/onboarding/morning-v166.webp
- /workspace/scratch/b74c1fb7bd45/.sites-checkout/public/onboarding/plan-v166.webp
- /workspace/scratch/b74c1fb7bd45/.sites-checkout/public/onboarding/companion-v166.webp

The established gold/silver wordmarks and Cò Vàng mascot are reused without modification.

## Copy and interaction

1. **Tự lập, bớt loay hoay.** Bữa ăn, tiền bạc, việc cần nhớ. Sắp xếp những chuyện thường ngày theo cách hợp với bạn.
2. **Việc lớn? Bắt đầu nhỏ.** Checklist giúp bạn tìm cách làm. Giữ kết quả trong Việc của tôi, Lịch hẹn hoặc Thực đơn để tiếp tục thực hiện.
3. **Cần gợi ý? Cò Vàng đây.** Kể điều bạn đang băn khoăn. Cùng Cò Vàng tìm một bước vừa sức, rồi mở công cụ phù hợp để bắt đầu.

The middle screen has a user-triggered example labelled VÍ DỤ MINH HOẠ. It changes from a Checklist step to an example in Việc của tôi, explicitly marked Chưa hoàn tất. It can be reset; this local state does not create application records, call the assistant, or finish an action. Navigation retains the example state. The optional link opens the real Checklist. The last primary action opens Home; the optional link opens the existing Cò Vàng app.

## Motion and accessibility

Photos crossfade and settle, headlines arrive in two short beats, and supporting elements enter in sequence. Animations finish within 1.3 seconds; there is no autoplay, automatic paging, timer-driven task state or continuous decorative movement. Swipe, skip, back and manual page controls are immediately usable. Reduced-motion preferences disable both entrance animation and transitions. Inactive screens are inert and hidden from assistive technology; the active heading receives focus and the existing modal focus handling is preserved. Small-height screens have a vertical scrolling fallback while the primary action stays fixed. Existing account persistence and replay entry are retained.

## Final generation prompts

### Morning

Use case: photorealistic-natural. Asset: full-bleed portrait lifestyle photography for the professional mobile onboarding of Vietnamese daily-life app Tôi Tự Lập. A coherent youthful editorial photography series, warm ivory, muted olive and small buttery-yellow accents, real tactile materials, gentle natural film grain, believable compact Vietnamese rented studio, attainable everyday life rather than luxury. Vertical portrait 2:3, 35mm editorial composition; main storytelling subject in upper and middle half, lower third visually quiet for later HTML copy. Crisp natural photography with soft depth, no illustration, no 3D rendering, no text, no logos, no UI, no watermarks. Scene: morning breakfast by a small window. A Vietnamese woman about 23 with loosely tied dark hair and a plain white cotton T-shirt, photographed candidly from the side as she puts a simple bowl of noodles and fresh greens on a compact wood table. Warm light through a pale curtain, a small olive plant, ceramic cup, a cobalt blue notebook on the table. Natural expression, no camera posing, hands anatomically correct. The room is tidy but lived in. Crop with table in the middle, woman upper right, a calm darker wood/cloth foreground in lower third. Mood: a new day that feels manageable.

### Planning

Use case: photorealistic-natural. Asset: full-bleed portrait lifestyle photography for the professional mobile onboarding of Vietnamese daily-life app Tôi Tự Lập. A coherent youthful editorial photography series, warm ivory, muted olive and small buttery-yellow accents, real tactile materials, gentle natural film grain, believable compact Vietnamese rented studio, attainable everyday life rather than luxury. Vertical portrait 2:3, 35mm editorial composition; main storytelling subject in upper and middle half, lower third visually quiet for later HTML copy. Crisp natural photography with soft depth, no illustration, no 3D rendering, no text, no logos, no UI, no watermarks. Scene: close overhead editorial photograph of an everyday planning moment on a compact light-wood desk beside a window in a Vietnamese rented studio. One natural hand with a white cotton sleeve holding a butter-yellow pen above a blank cream notebook, a face-down cobalt-blue smartphone, simple ceramic mug, keys and a small olive plant arranged casually. Soft late afternoon light creates diagonal shadows, no readable marks anywhere. Main cluster occupies upper half to middle, lower third has a plain olive cloth and empty desk for later HTML copy. Real paper grain and subtle wear, physically believable hand, not an immaculate stock-photo flat lay. Mood: turning a vague concern into a clear small next step.

### Companion

Use case: photorealistic-natural. Asset: full-bleed portrait lifestyle photography for the professional mobile onboarding of Vietnamese daily-life app Tôi Tự Lập. A coherent youthful editorial photography series, warm ivory, muted olive and small buttery-yellow accents, real tactile materials, gentle natural film grain, believable compact Vietnamese rented studio, attainable everyday life rather than luxury. Vertical portrait 2:3, 35mm editorial composition; main storytelling subject in upper and middle half, lower third visually quiet for later HTML copy. Crisp natural photography with soft depth, no illustration, no 3D rendering, no text, no logos, no UI, no watermarks. Scene: a peaceful blue-hour break beside the window in the same kind of compact Vietnamese studio. Candid close side framing of a young Vietnamese woman in a plain white cotton T-shirt seated at a small wood table, her shoulders and forearms visible, holding a simple cobalt-blue smartphone naturally near a cream ceramic cup. A small warm desk lamp and olive plant, gently blurred city window behind, amber light balanced with cool dusk, relaxed and capable mood. Focus on the hands and phone in the upper middle; face may be mostly out of frame. Lower third quiet darker desk for HTML copy. Phone screen hidden or blank, no rendered chat or words. Real textures, no luxury office or staged corporate scene.

## Verification scope

Checks cover TypeScript, static React interaction/semantics, app navigation, stylesheet scope, valid assets and the production artifact. These checks do not replace browser rendering or physical-device Safari inspection; neither is available in this environment.

