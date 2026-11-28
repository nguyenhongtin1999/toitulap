# Khôi phục v326 và minh hoạ mục trống trang Việc

Ngày: 18/10/2026.

Nền mã nguồn: phiên bản Sites 326, commit `895a81c34e223e663388190854c26e6c3daf6b0e`. Đã khôi phục cây mã nguồn từ phiên bản này, rồi thay phần biểu tượng trong thẻ trống của trang Việc bằng bộ minh hoạ mới. Phần component bên ngoài biến chọn ảnh và phần tử ảnh đã được đối chiếu khớp hoàn toàn với v326. Bộ chọn nguồn vẫn có 4 cột và biểu tượng 50 px của v326.

Ảnh được tạo bằng chế độ built-in `image_gen` (generate), `transparent_background: true`, không có ảnh tham chiếu đầu vào. PNG gốc được giữ nguyên; tạo bản WebP RGBA 640 × 640 bằng chuyển định dạng/thu nhỏ với Pillow, quality 88, method 6, giữ kênh alpha.

Ảnh mang vai trò trang trí: `alt=""`, vùng chứa `aria-hidden="true"`; nội dung chữ và hành động của v326 vẫn truyền đạt trạng thái. Khung minh hoạ 148 × 112 px, `max-width: 65%`, `object-fit: contain`; tải lazy và khai báo kích thước để giữ chỗ. Tìm kiếm/lọc nguồn được ưu tiên trước trạng thái.

| Tệp | Dùng cho | Dung lượng |
| --- | --- | --- |
| empty-plans-v3.webp | Còn giữ / Đang dở / Dự định | 62024 byte |
| empty-waiting-v3.webp | Đang chờ | 57688 byte |
| empty-done-v3.webp | Đã xong | 37770 byte |
| empty-parked-v3.webp | Tạm cất | 59814 byte |
| empty-trash-v3.webp | Đã xoá | 47726 byte |
| empty-search-v3.webp | Tìm kiếm hoặc nguồn được chọn không có kết quả | 63614 byte |

Tổng dung lượng sáu ảnh: 328.636 byte. Cả sáu ảnh có alpha 0–255.

## Đường dẫn và prompt chính xác

### plans

Tệp trong ứng dụng: `/workspace/scratch/6ea60a691da4/ttl-laundry-next/public/task-art/empty-plans-v3.webp`.

PNG gốc: `/workspace/scratch/6ea60a691da4/generated_images/exec-7065e29e-d7ae-4c61-94d5-7fe22231a1eb.png`.

Prompt:

```text
Use case: stylized-concept.
Asset type: small empty-state illustration for the Vietnamese mobile app Tôi Tự Lập, page Việc.
Style: a polished handcrafted editorial 3D miniature scene, soft matte surfaces, rounded yet precise forms, subtle paper and ceramic material, gentle daylight. A compact little everyday scene, visibly an illustration with several related objects rather than one enlarged UI symbol. Match a friendly task-page hero made of a golden desk lamp, cream notebook, cobalt blue desk and lavender pencil cup.
Palette: warm cream, cobalt blue, golden yellow, pale lavender and a restrained sage green accent.
Composition: square canvas, one centered compact scene occupying around 75 percent of the canvas, full objects visible with clean breathing space. Clear silhouettes readable at 112px on a phone. Genuine transparent background, no opaque backdrop or gradient. Soft local contact shadows only.
Constraints: no words, letters, numbers, logos, watermarks, people, emoji, app icon tile, border, frame, white sticker rim, decorative sparkles or confetti. No scene-wide ground plane or background wall. Premium, calm, approachable rather than toy-like or overly glossy.

Subject: a small cobalt blue desktop supporting an open cream notebook with completely blank pages, a golden yellow pencil resting diagonally on the pages, one thin lavender book and a tiny sage-leaf plant in a cream pot behind. An inviting little place for a new plan. Keep the notebook the main focus; no checkmarks, written lines or progress charts.
```

### waiting

Tệp trong ứng dụng: `/workspace/scratch/6ea60a691da4/ttl-laundry-next/public/task-art/empty-waiting-v3.webp`.

PNG gốc: `/workspace/scratch/6ea60a691da4/generated_images/exec-d5791366-5a3f-4e81-8012-06f39156ae85.png`.

Prompt:

```text
Use case: stylized-concept.
Asset type: small empty-state illustration for the Vietnamese mobile app Tôi Tự Lập, page Việc.
Style: a polished handcrafted editorial 3D miniature scene, soft matte surfaces, rounded yet precise forms, subtle paper and ceramic material, gentle daylight. A compact little everyday scene, visibly an illustration with several related objects rather than one enlarged UI symbol. Match a friendly task-page hero made of a golden desk lamp, cream notebook, cobalt blue desk and lavender pencil cup.
Palette: warm cream, cobalt blue, golden yellow, pale lavender and a restrained sage green accent.
Composition: square canvas, one centered compact scene occupying around 75 percent of the canvas, full objects visible with clean breathing space. Clear silhouettes readable at 112px on a phone. Genuine transparent background, no opaque backdrop or gradient. Soft local contact shadows only.
Constraints: no words, letters, numbers, logos, watermarks, people, emoji, app icon tile, border, frame, white sticker rim, decorative sparkles or confetti. No scene-wide ground plane or background wall. Premium, calm, approachable rather than toy-like or overly glossy.

Subject: a small freestanding cream window arch with one softly draped cobalt curtain. A pale lavender letter tray with a sealed golden yellow envelope sits on its short sill; a single small cream paper airplane floats just beside the arch. A quiet scene about awaiting a reply. No clock, timer, hourglass, text or countdown. No room walls.
```

### done

Tệp trong ứng dụng: `/workspace/scratch/6ea60a691da4/ttl-laundry-next/public/task-art/empty-done-v3.webp`.

PNG gốc: `/workspace/scratch/6ea60a691da4/generated_images/exec-49f7fc90-a0be-4e16-b0ec-f650436a35ea.png`.

Prompt:

```text
Use case: stylized-concept.
Asset type: small empty-state illustration for the Vietnamese mobile app Tôi Tự Lập, page Việc.
Style: a polished handcrafted editorial 3D miniature scene, soft matte surfaces, rounded yet precise forms, subtle paper and ceramic material, gentle daylight. A compact little everyday scene, visibly an illustration with several related objects rather than one enlarged UI symbol. Match a friendly task-page hero made of a golden desk lamp, cream notebook, cobalt blue desk and lavender pencil cup.
Palette: warm cream, cobalt blue, golden yellow, pale lavender and a restrained sage green accent.
Composition: square canvas, one centered compact scene occupying around 75 percent of the canvas, full objects visible with clean breathing space. Clear silhouettes readable at 112px on a phone. Genuine transparent background, no opaque backdrop or gradient. Soft local contact shadows only.
Constraints: no words, letters, numbers, logos, watermarks, people, emoji, app icon tile, border, frame, white sticker rim, decorative sparkles or confetti. No scene-wide ground plane or background wall. Premium, calm, approachable rather than toy-like or overly glossy.

Subject: a neatly closed cobalt notebook beside a warm lavender cup of tea on a small golden coaster; a small cream completion card rests against the notebook with one simple blue checkmark, the only symbol permitted. One tiny sage sprig adds freshness. A calm pause after finishing, no trophy, award, score, celebration or confetti.
```

### parked

Tệp trong ứng dụng: `/workspace/scratch/6ea60a691da4/ttl-laundry-next/public/task-art/empty-parked-v3.webp`.

PNG gốc: `/workspace/scratch/6ea60a691da4/generated_images/exec-bc3d6af5-5fd8-4f7c-b89b-2bbdbea00dcf.png`.

Prompt:

```text
Use case: stylized-concept.
Asset type: small empty-state illustration for the Vietnamese mobile app Tôi Tự Lập, page Việc.
Style: a polished handcrafted editorial 3D miniature scene, soft matte surfaces, rounded yet precise forms, subtle paper and ceramic material, gentle daylight. A compact little everyday scene, visibly an illustration with several related objects rather than one enlarged UI symbol. Match a friendly task-page hero made of a golden desk lamp, cream notebook, cobalt blue desk and lavender pencil cup.
Palette: warm cream, cobalt blue, golden yellow, pale lavender and a restrained sage green accent.
Composition: square canvas, one centered compact scene occupying around 75 percent of the canvas, full objects visible with clean breathing space. Clear silhouettes readable at 112px on a phone. Genuine transparent background, no opaque backdrop or gradient. Soft local contact shadows only.
Constraints: no words, letters, numbers, logos, watermarks, people, emoji, app icon tile, border, frame, white sticker rim, decorative sparkles or confetti. No scene-wide ground plane or background wall. Premium, calm, approachable rather than toy-like or overly glossy.

Subject: a small low cream storage shelf with a cobalt blue archive box gently tucked into its open cubby. One lavender folder peeks neatly from the box; a golden yellow binder clip lies on the shelf. A tidy little place to keep work for later. No written labels, logos, checkmarks or stacks of clutter.
```

### trash

Tệp trong ứng dụng: `/workspace/scratch/6ea60a691da4/ttl-laundry-next/public/task-art/empty-trash-v3.webp`.

PNG gốc: `/workspace/scratch/6ea60a691da4/generated_images/exec-0aca4104-2afb-45c6-aa50-6301f2e5eda4.png`.

Prompt:

```text
Use case: stylized-concept.
Asset type: small empty-state illustration for the Vietnamese mobile app Tôi Tự Lập, page Việc.
Style: a polished handcrafted editorial 3D miniature scene, soft matte surfaces, rounded yet precise forms, subtle paper and ceramic material, gentle daylight. A compact little everyday scene, visibly an illustration with several related objects rather than one enlarged UI symbol. Match a friendly task-page hero made of a golden desk lamp, cream notebook, cobalt blue desk and lavender pencil cup.
Palette: warm cream, cobalt blue, golden yellow, pale lavender and a restrained sage green accent.
Composition: square canvas, one centered compact scene occupying around 75 percent of the canvas, full objects visible with clean breathing space. Clear silhouettes readable at 112px on a phone. Genuine transparent background, no opaque backdrop or gradient. Soft local contact shadows only.
Constraints: no words, letters, numbers, logos, watermarks, people, emoji, app icon tile, border, frame, white sticker rim, decorative sparkles or confetti. No scene-wide ground plane or background wall. Premium, calm, approachable rather than toy-like or overly glossy.

Subject: a clean empty rounded cobalt blue wastepaper basket with a cream interior, placed beside a tiny sage plant in a pale lavender pot. A single folded cream scrap rests neatly beside the base with a golden corner. An airy miniature scene for an empty deleted-items list. No dirt, full rubbish, recycling symbol or text.
```

### search

Tệp trong ứng dụng: `/workspace/scratch/6ea60a691da4/ttl-laundry-next/public/task-art/empty-search-v3.webp`.

PNG gốc: `/workspace/scratch/6ea60a691da4/generated_images/exec-97f9e13a-1061-4d43-8a99-a2f4df2f63e7.png`.

Prompt:

```text
Use case: stylized-concept.
Asset type: small empty-state illustration for the Vietnamese mobile app Tôi Tự Lập, page Việc.
Style: a polished handcrafted editorial 3D miniature scene, soft matte surfaces, rounded yet precise forms, subtle paper and ceramic material, gentle daylight. A compact little everyday scene, visibly an illustration with several related objects rather than one enlarged UI symbol. Match a friendly task-page hero made of a golden desk lamp, cream notebook, cobalt blue desk and lavender pencil cup.
Palette: warm cream, cobalt blue, golden yellow, pale lavender and a restrained sage green accent.
Composition: square canvas, one centered compact scene occupying around 75 percent of the canvas, full objects visible with clean breathing space. Clear silhouettes readable at 112px on a phone. Genuine transparent background, no opaque backdrop or gradient. Soft local contact shadows only.
Constraints: no words, letters, numbers, logos, watermarks, people, emoji, app icon tile, border, frame, white sticker rim, decorative sparkles or confetti. No scene-wide ground plane or background wall. Premium, calm, approachable rather than toy-like or overly glossy.

Subject: an open low lavender document drawer with three blank cream paper sheets, a little golden tab and a cobalt blue magnifying glass leaning naturally against its side. A compact desk scene suggesting a thoughtful search. No text, question mark, warning icon, checklist marks or decorative sparkles.
```

## Kiểm tra

- `node --test tests/task-hub-ui.test.mjs`: đạt 2/2 nhóm kiểm tra, 57 lượt render ngữ nghĩa và 39 thao tác. CSS được kiểm tra phạm vi, màn hình hẹp/chế độ tối và biên dịch cho Safari di động.
- `git diff --check`: đạt.
- Chưa kiểm tra trực quan trong trình duyệt hoặc trên iPhone thực; môi trường không có công cụ control-browser.

