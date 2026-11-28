# Mood sticker provenance · 02/10/2026

Two original raster stickers were generated with the built-in image tool in one asset-only parallel batch, one call per asset. The transparent PNGs were visually inspected before integration. Both depict fictional plush objects, not people, brands, existing characters or the application's Cò Vàng mascot. Existing sharp resizes/encodes the inspected originals to quality-85 WebP, preserving alpha; no new dependency or external hotlink is used.

| Local derivative | Dimensions | Bytes | Usage |
| --- | --- | --- | --- |
| public/assets/mood-cloud.webp | 360 × 360 | 19,924 | Home cloud/heart sticker and unsent-letter accent |
| public/assets/mood-friends.webp | 480 × 480 | 28,934 | Home connection shortcut, Cùng bạn heading and greeting preview |

## Cloud prompt

Asset type: standalone transparent sticker, not a screen mockup. One original friendly pearly-ivory cloud plush cuddling a small pink heart, subtle lilac accents, tiny friendly eyes, premium soft 3D clay/plush hybrid with gentle studio lighting. Complete silhouette, ample clear margin, real transparent background. No text, logos, people, interface, device frame, watermark or existing copyrighted character.

## Friends prompt

Asset type: standalone transparent sticker in the same soft 3D clay/plush style. Two original rounded lilac and peach blob-plush characters sitting together and sharing a buttery-yellow star cushion; kind, comfortable expressions, gentle studio lighting, complete figures and clear surrounding margin. Real transparent background. No text, logos, people, interface, device frame, watermark or existing copyrighted character.

## Sound

No sound file was copied or generated externally. lib/mood-sound.mjs synthesizes three short looping noise textures locally with Web Audio. The UI explicitly labels them synthetic. There is no microphone permission, recording, remote stream, therapeutic-frequency claim or autoplay. The engine closes/disconnects its resources on stop, cancels stale asynchronous starts and refuses replay after disposal; these behaviors have direct runtime tests.
