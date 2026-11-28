# Minh hoạ trang chi tiết Sự cố — 2026-10-16

## Phương pháp và tệp giao

Đã tạo 12 minh hoạ raster mới bằng built-in `image_gen.imagegen`, mỗi chủ đề một lời nhắc và một lượt gọi riêng, `transparent_background: true`. Không dùng CLI/API hay nhà cung cấp ảnh khác. Không dùng ảnh tham chiếu. Đã xem trực tiếp cả 12 kết quả để kiểm tra chủ thể, bố cục, tính đồng bộ, chữ/logo và nền trong suốt.

Tệp triển khai: `public/incident-art/<id>-v1.webp`. Bản PNG gốc được giữ ở `.sites-runtime/incident-art-originals/<id>-v1.png`, ngoài `public`, không đưa bản trùng vào source triển khai. Chỉ chuẩn bị định dạng WebP lossless bằng Pillow (`lossless=True`, `quality=100`, `method=6`, `exact=True`); không đổi kích thước, không cắt ghép và không chỉnh sửa nội dung hình ảnh. Kiểm tra giải mã WebP cho kết quả RGBA giống hệt từng byte so với PNG gốc; alpha của từng ảnh có phạm vi 0–255.

Mọi ảnh đều 1254 × 1254 px, có alpha thật, không nền đặc, không chữ, logo, watermark hay dấu tích thể hiện sự cố đã được giải quyết. Các hình minh hoạ chỉ là đồ vật tượng trưng; không vẽ cảnh đau khổ hay hành động xử lý y tế/an toàn. Tổng dung lượng 12 WebP: 7,733,906 byte.

| ID | Tệp triển khai | Kích thước | Dung lượng byte |
| --- | --- | --- | ---: |
| fire-flood | `public/incident-art/fire-flood-v1.webp` | 1254 × 1254 | 513064 |
| key | `public/incident-art/key-v1.webp` | 1254 × 1254 | 506556 |
| late | `public/incident-art/late-v1.webp` | 1254 × 1254 | 675248 |
| lost-documents | `public/incident-art/lost-documents-v1.webp` | 1254 × 1254 | 692086 |
| money | `public/incident-art/money-v1.webp` | 1254 × 1254 | 712756 |
| overload | `public/incident-art/overload-v1.webp` | 1254 × 1254 | 637642 |
| phone | `public/incident-art/phone-v1.webp` | 1254 × 1254 | 583590 |
| power | `public/incident-art/power-v1.webp` | 1254 × 1254 | 702784 |
| rent | `public/incident-art/rent-v1.webp` | 1254 × 1254 | 668254 |
| scam | `public/incident-art/scam-v1.webp` | 1254 × 1254 | 610836 |
| sick-alone | `public/incident-art/sick-alone-v1.webp` | 1254 × 1254 | 651866 |
| vehicle | `public/incident-art/vehicle-v1.webp` | 1254 × 1254 | 779224 |

## Lời nhắc gốc

Mỗi lời nhắc hoàn chỉnh là **phần chung bên dưới**, một dấu cách, rồi **phần chủ thể tương ứng**. Các đoạn được giữ nguyên theo nội dung đã gửi tới built-in image_gen.

### Phần chung

```text
Use case: stylized-concept. Asset type: transparent square hero illustration for a Vietnamese mobile app incident-help detail page. Style: refined contemporary soft 3D clay and frosted glass studio illustration, rounded chunky friendly shapes, carefully modeled depth, soft ambient shadows, polished premium editorial UI illustration. Color palette: cornflower blue #82A7EF, pastel coral #F08C8D, mint #A9DDCB, lavender #C4B7E7, warm pale yellow #FFE2A6; neutral ivory highlights. Composition: centered balanced still-life object vignette occupying about 78 percent of the square canvas, roomy transparent margins on all sides, three-quarter front view, no cropped edges. Lighting: soft upper-left studio light, calm and reassuring. Background: genuinely transparent with alpha, no colored backdrop or rectangle/card frame. Constraints: no text, numerals, letters, logos, watermark, checkmark or tick badges, people, faces, distressing scenes, or procedural safety advice. Objects are symbolic.
```

### scam

```text
Primary subject: one friendly cornflower-blue smartphone tilted gently back, a blank abstract rounded alert card floating beside it, and a protective pastel coral shield in front; shield surface plain without emblem or checkmark. A small mint accent disc balances the arrangement. The phone screen is frosted light blue and completely blank.
```

### key

```text
Primary subject: a rounded soft golden house key on a thick lavender keyring, accompanied by one plain mint rounded tag without text. The key has a simple recognizable key blade, friendly sculpted shape, and subtle polished highlights. Small coral accent pebble. No house miniature.
```

### money

```text
Primary subject: a rounded mint-green wallet, two warm golden coins with completely blank faces and one short ivory receipt with no characters or numbers. Wallet gently open with lavender inner lining. Neat compact still life, calm and approachable.
```

### overload

```text
Primary subject: a soft lavender cloud sculpture, a small pale warm-yellow sun emerging gently from behind the cloud, and one rounded clear frosted-glass tumbler with water in front. Simple calm arrangement with a small mint pebble, no face and no weather text.
```

### power

```text
Primary subject: a chunky cornflower-blue electric plug with two rounded prongs, one mint translucent water-drop sculpture, and one separate small coral-red valve wheel with a short plain pipe base. Arrange as three distinct symbolic still-life objects, disconnected, no wire touching water, no instruction arrows and no repair action.
```

### late

```text
Primary subject: a friendly coral-pink rounded alarm clock with two bells and a completely blank pale dial, a mint sneaker with cream laces, and a small freestanding lavender desk-calendar shape with blank pages, no marks. Compact arranged still life conveying being in a hurry without motion trails.
```

### phone

```text
Primary subject: a cornflower-blue smartphone with a completely blank softly reflective screen, a chunky coral map pin with an empty circular hole, and one small neatly folded mint-and-ivory map with simple color blocks only, no route lines, street names or marks. The map pin stands next to the phone.
```

### lost-documents

```text
Primary subject: one friendly cornflower-blue document folder holding three blank ivory and mint identity-card shapes with rounded corners. A small lavender binder clip, golden rounded tab. Card faces completely blank: no portraits, no QR, no letters, no numbers, no seals. Tactile layered paper and soft clay folder.
```

### vehicle

```text
Primary subject: one miniature pastel mint city scooter in three-quarter view with visible cream front wheel, lavender seat, cornflower-blue accents, and one small rounded ivory-and-coral wrench resting separately in foreground. Friendly solid sculpted toy-like proportions, no rider, no brand or numberplate text, no repair action.
```

### rent

```text
Primary subject: a small two-story cornflower-blue and ivory apartment-building miniature with a soft coral roof accent, a completely blank ivory invoice sheet gently curved in front, and two plain pale golden coins. Mint door and lavender window details, calm simple solid architecture, no address, letters, numbers or currency signs.
```

### fire-flood

```text
Primary subject: a simple ivory house miniature with a cornflower-blue pitched roof and mint door, one separate small warm coral-and-yellow flame sculpture at left, and one separate translucent blue water-drop sculpture at right. These are distinct symbolic still-life objects beside the undamaged house, not a scene of destruction. No smoke, no people, no emergency action.
```

### sick-alone

```text
Primary subject: a rounded lavender medical supply pouch with a plain pale front pocket and mint zipper pull, one cornflower-blue digital thermometer with completely blank display resting separately in front, and a clear frosted-glass tumbler of water. Calm friendly clean studio objects. No pills, medicine labels, red cross or any cross symbol, no people and no procedures.
```

