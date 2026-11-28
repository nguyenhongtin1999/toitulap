# Minh hoạ mục trống trang Việc — bộ 4

Ngày: 18/10/2026.

Giữ bố cục của bản được khôi phục từ v326. Thay sáu ảnh của bộ 3 bằng bộ minh hoạ có mảng màu rõ, ít vật dụng và diễn tả trực tiếp danh sách trống. Ảnh Đang chờ là khay rỗng với đồng hồ; Đã xong là túi hồ sơ rỗng có nhãn phân loại; Tạm cất là hộp rỗng; Đã xoá là giỏ rỗng; Tìm kiếm là kính lúp với thư mục rỗng. Không dùng cảnh bàn làm việc, cửa sổ hay các vật trang trí không liên quan.

Sửa cách chọn ảnh: chỉ dùng minh hoạ tìm kiếm khi `session.query.trim()` có nội dung. Chọn một nguồn công việc không làm mất minh hoạ theo trạng thái, và khoảng trắng không được coi là từ khoá.

Chế độ tạo ảnh: built-in `image_gen` (generate), `transparent_background: true`; không có ảnh tham chiếu đầu vào. Giữ nguyên các PNG gốc, chuyển định dạng/thu nhỏ sang WebP RGBA 640 × 640 bằng Pillow, quality 90, method 6, bảo toàn alpha. Khung hiển thị vẫn là 148 × 112 px, `object-fit: contain`; ảnh trang trí có `alt=""` và vùng chứa `aria-hidden="true"`.

| Tệp | Ngữ cảnh | Dung lượng |
| --- | --- | --- |
| empty-plans-v4.webp | Còn giữ / Đang dở / Dự định | 25744 byte |
| empty-waiting-v4.webp | Đang chờ | 21924 byte |
| empty-done-v4.webp | Đã xong | 21506 byte |
| empty-parked-v4.webp | Tạm cất | 27736 byte |
| empty-trash-v4.webp | Đã xoá | 50174 byte |
| empty-search-v4.webp | Có từ khoá tìm kiếm thực sự nhưng không có kết quả | 33860 byte |

Tổng dung lượng: 180944 byte. Sáu ảnh đều đã kiểm tra RGBA, 640 × 640 và alpha 0–255.

## Đường dẫn và prompt chính xác

### plans

Ảnh dùng trong ứng dụng: `/workspace/scratch/6ea60a691da4/ttl-laundry-next/public/task-art/empty-plans-v4.webp`.

PNG gốc: `/workspace/scratch/6ea60a691da4/generated_images/exec-eb83c91b-f447-41ee-a9f5-27c383b22fc2.png`.

Prompt:

```text
Use case: illustration-story.
Asset type: a professional small empty-state illustration for a mobile task organizer.
Style: clean contemporary flat editorial illustration, vector-like crisp silhouettes with a little layered paper depth. Bold rounded simple shapes; restrained navy contour details. Mostly flat color, only very subtle broad shading. Absolutely no photographic texture, noise, grain, clay, photorealism, specular shine or realistic 3D modeling. This is an illustration of the empty state itself, not a room or lifestyle scene.
Palette: bright cobalt blue, warm yellow, soft ivory and light periwinkle; tiny navy details. Use this palette consistently.
Composition: one compact centered object group, large simple readable shapes with at most two main objects. Nearly square footprint occupying about 78 percent of a square canvas. Entire silhouette visible with balanced transparent breathing room, readable at 112 px. Genuine transparent background, clean alpha edges, no white fringe, no sticker outline, no background panel or backdrop. No scenery, desk, shelf, lamp, plants, windows, cup, books, people, extra props, floating confetti, stars, streaks, glow, badges of achievement or emojis. No text, letters, numbers, logos or watermark.

Subject: a cobalt-blue empty document pocket holding one large entirely blank ivory task sheet. A single small yellow pencil rests alongside the pocket. The blank sheet is visibly empty: no lines, tick marks, words, filled boxes or fictional task entries. Make the empty planning sheet the obvious focal point. Calm and welcoming, not celebratory.
```

### waiting

Ảnh dùng trong ứng dụng: `/workspace/scratch/6ea60a691da4/ttl-laundry-next/public/task-art/empty-waiting-v4.webp`.

PNG gốc: `/workspace/scratch/6ea60a691da4/generated_images/exec-4f406d80-3267-4112-a7a9-1ac8b588d82d.png`.

Prompt:

```text
Use case: illustration-story.
Asset type: a professional small empty-state illustration for a mobile task organizer.
Style: clean contemporary flat editorial illustration, vector-like crisp silhouettes with a little layered paper depth. Bold rounded simple shapes; restrained navy contour details. Mostly flat color, only very subtle broad shading. Absolutely no photographic texture, noise, grain, clay, photorealism, specular shine or realistic 3D modeling. This is an illustration of the empty state itself, not a room or lifestyle scene.
Palette: bright cobalt blue, warm yellow, soft ivory and light periwinkle; tiny navy details. Use this palette consistently.
Composition: one compact centered object group, large simple readable shapes with at most two main objects. Nearly square footprint occupying about 78 percent of a square canvas. Entire silhouette visible with balanced transparent breathing room, readable at 112 px. Genuine transparent background, clean alpha edges, no white fringe, no sticker outline, no background panel or backdrop. No scenery, desk, shelf, lamp, plants, windows, cup, books, people, extra props, floating confetti, stars, streaks, glow, badges of achievement or emojis. No text, letters, numbers, logos or watermark.

Subject: a completely empty cobalt-blue incoming correspondence tray, with a small simple warm-yellow clock leaning against its upper right side. The tray interior is plainly visible and has no letters, papers, messages or items. The clock has only two navy hands and no numbers or marks. Communicate the waiting category without suggesting a countdown or a received message.
```

### done

Ảnh dùng trong ứng dụng: `/workspace/scratch/6ea60a691da4/ttl-laundry-next/public/task-art/empty-done-v4.webp`.

PNG gốc: `/workspace/scratch/6ea60a691da4/generated_images/exec-306cc480-7dba-44a5-a958-770bdce7f0db.png`.

Prompt:

```text
Use case: illustration-story.
Asset type: a professional small empty-state illustration for a mobile task organizer.
Style: clean contemporary flat editorial illustration, vector-like crisp silhouettes with a little layered paper depth. Bold rounded simple shapes; restrained navy contour details. Mostly flat color, only very subtle broad shading. Absolutely no photographic texture, noise, grain, clay, photorealism, specular shine or realistic 3D modeling. This is an illustration of the empty state itself, not a room or lifestyle scene.
Palette: bright cobalt blue, warm yellow, soft ivory and light periwinkle; tiny navy details. Use this palette consistently.
Composition: one compact centered object group, large simple readable shapes with at most two main objects. Nearly square footprint occupying about 78 percent of a square canvas. Entire silhouette visible with balanced transparent breathing room, readable at 112 px. Genuine transparent background, clean alpha edges, no white fringe, no sticker outline, no background panel or backdrop. No scenery, desk, shelf, lamp, plants, windows, cup, books, people, extra props, floating confetti, stars, streaks, glow, badges of achievement or emojis. No text, letters, numbers, logos or watermark.

Subject: an open empty cobalt-blue document pocket with a small round yellow tab on its upper corner containing a single simple navy check. The check is a category label on the folder, not an entry on a task sheet. The large interior is visibly empty, with no papers, records, completed list, trophy, congratulations or celebration.
```

### parked

Ảnh dùng trong ứng dụng: `/workspace/scratch/6ea60a691da4/ttl-laundry-next/public/task-art/empty-parked-v4.webp`.

PNG gốc: `/workspace/scratch/6ea60a691da4/generated_images/exec-841b4327-fd6e-4217-9973-030d6bd99383.png`.

Prompt:

```text
Use case: illustration-story.
Asset type: a professional small empty-state illustration for a mobile task organizer.
Style: clean contemporary flat editorial illustration, vector-like crisp silhouettes with a little layered paper depth. Bold rounded simple shapes; restrained navy contour details. Mostly flat color, only very subtle broad shading. Absolutely no photographic texture, noise, grain, clay, photorealism, specular shine or realistic 3D modeling. This is an illustration of the empty state itself, not a room or lifestyle scene.
Palette: bright cobalt blue, warm yellow, soft ivory and light periwinkle; tiny navy details. Use this palette consistently.
Composition: one compact centered object group, large simple readable shapes with at most two main objects. Nearly square footprint occupying about 78 percent of a square canvas. Entire silhouette visible with balanced transparent breathing room, readable at 112 px. Genuine transparent background, clean alpha edges, no white fringe, no sticker outline, no background panel or backdrop. No scenery, desk, shelf, lamp, plants, windows, cup, books, people, extra props, floating confetti, stars, streaks, glow, badges of achievement or emojis. No text, letters, numbers, logos or watermark.

Subject: a simple warm-yellow archive storage box with its cobalt-blue lid resting slightly open and a visibly empty light-ivory interior. One navy finger slot on the front, no label or writing. Communicate a place to put work aside for later. No folders, documents or stored contents, no shelf or scene.
```

### trash

Ảnh dùng trong ứng dụng: `/workspace/scratch/6ea60a691da4/ttl-laundry-next/public/task-art/empty-trash-v4.webp`.

PNG gốc: `/workspace/scratch/6ea60a691da4/generated_images/exec-a44cf85a-8abf-435c-af82-abdf1d600ef7.png`.

Prompt:

```text
Use case: illustration-story.
Asset type: a professional small empty-state illustration for a mobile task organizer.
Style: clean contemporary flat editorial illustration, vector-like crisp silhouettes with a little layered paper depth. Bold rounded simple shapes; restrained navy contour details. Mostly flat color, only very subtle broad shading. Absolutely no photographic texture, noise, grain, clay, photorealism, specular shine or realistic 3D modeling. This is an illustration of the empty state itself, not a room or lifestyle scene.
Palette: bright cobalt blue, warm yellow, soft ivory and light periwinkle; tiny navy details. Use this palette consistently.
Composition: one compact centered object group, large simple readable shapes with at most two main objects. Nearly square footprint occupying about 78 percent of a square canvas. Entire silhouette visible with balanced transparent breathing room, readable at 112 px. Genuine transparent background, clean alpha edges, no white fringe, no sticker outline, no background panel or backdrop. No scenery, desk, shelf, lamp, plants, windows, cup, books, people, extra props, floating confetti, stars, streaks, glow, badges of achievement or emojis. No text, letters, numbers, logos or watermark.

Subject: a clean empty cobalt-blue wastepaper basket in a friendly simplified flat editorial style, seen from a slightly elevated three-quarter angle so its completely empty ivory interior is clear. A warm-yellow rim accent. No rubbish, crumpled paper, loose paper, plants, recycling symbol, dirt, smell or other objects anywhere.
```

### search

Ảnh dùng trong ứng dụng: `/workspace/scratch/6ea60a691da4/ttl-laundry-next/public/task-art/empty-search-v4.webp`.

PNG gốc: `/workspace/scratch/6ea60a691da4/generated_images/exec-41c10b50-5bbc-45b5-9ee5-d15df0aaf82e.png`.

Prompt:

```text
Use case: illustration-story.
Asset type: a professional small empty-state illustration for a mobile task organizer.
Style: clean contemporary flat editorial illustration, vector-like crisp silhouettes with a little layered paper depth. Bold rounded simple shapes; restrained navy contour details. Mostly flat color, only very subtle broad shading. Absolutely no photographic texture, noise, grain, clay, photorealism, specular shine or realistic 3D modeling. This is an illustration of the empty state itself, not a room or lifestyle scene.
Palette: bright cobalt blue, warm yellow, soft ivory and light periwinkle; tiny navy details. Use this palette consistently.
Composition: one compact centered object group, large simple readable shapes with at most two main objects. Nearly square footprint occupying about 78 percent of a square canvas. Entire silhouette visible with balanced transparent breathing room, readable at 112 px. Genuine transparent background, clean alpha edges, no white fringe, no sticker outline, no background panel or backdrop. No scenery, desk, shelf, lamp, plants, windows, cup, books, people, extra props, floating confetti, stars, streaks, glow, badges of achievement or emojis. No text, letters, numbers, logos or watermark.

Subject: a cobalt-blue magnifying glass overlapping the corner of a large open empty ivory-and-periwinkle folder. Its interior is completely blank, with no pages or records. A small yellow folder tab. The lens is clear with one simple pale-blue highlight. Clearly show searching an empty folder, without question marks, warning symbols, written content or result cards.
```

## Kiểm tra

- `node --test tests/task-hub-ui.test.mjs`: đạt 2/2 nhóm kiểm tra, 60 lượt render và 39 thao tác. Bổ sung tình huống chọn nguồn Sức khoẻ + Đang chờ, có/không có khoảng trắng trong từ khoá, và có từ khoá thực.
- CSS hiện tại được kiểm tra phạm vi, chế độ tối/màn hình hẹp và khả năng biên dịch cho Safari di động.
- `git diff --check`: đạt.
- Chưa kiểm tra trực quan trong trình duyệt hoặc trên iPhone thực vì môi trường không có công cụ control-browser.

