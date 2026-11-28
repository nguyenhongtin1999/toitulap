# Đi lại · release and verification · 02/10/2026

The existing Tôi Tự Lập Site gains a Transport OS workspace with eight tools: Giá xăng, Chuyến đi, Sửa xe, Sự cố, Xe của tôi, Công cộng, Trước khi đi and Cẩm nang (14 short guides). Reuses the app shell and accessible sheets, with an editorial scooter cover, three-widget stack, icon shelf, Spotlight, Control Center, recent-mini-app switcher and reserved-space dock. Source maps from both supplied Drive folders are in DRIVE_REUSE.md.

## Functional checks

- Trip: entered 20 km, 2 l/100 km, 25,000 đ/l, 5,000 đ extras, 10% reserve, 22 days, 15,000 đ budget. UI showed 16,500 đ total, 1,500 đ reserve, 363,000 đ monthly and 1,500 đ shortfall. Round-trip doubles travel only. Electricity has independent cached rate/price fields (4 kWh/100 km × 20 km × 3,000 đ/kWh gives 2,400 đ travel and 8,140 đ total). Fare mode starts unknown and uses its own quoted amount. Negative money remains invalid; it is not silently rewritten as a positive quote.
- Repair: 2 × 100,000 đ parts + 50,000 đ labor + explicitly confirmed zero rescue fee, 8% extra tax, 20,000 đ extras, 10% reserve produced 319,000 đ. Components remain separate; tax only applies to quote lines, not separate extras. Blank prices remain unknown.
- Fuel: all three grades, dates, units, source links and reference-price-to-trip action verified. 100,000 đ ÷ 25,000 đ/l showed 4 l. Reference data is explicitly not live; stale warning begins after seven days.
- Care: user-entered 1,000/2,000 km showed 1,000 km remaining; 2026-10-02 showed the date milestone reached. ISO date parts use Vietnam time independently of locale separators. Native date input updates on input and change. No manufacturer schedule or push notification is inferred.
- Preparation: three contexts and optional rain checks work; switching context preserved the motorcycle check and displayed 1/7 when rain was enabled. Public transport has its own ticket composition, official route link and direct checklist/fare actions.
- Incident: case selector changes the steps. Flood case says not to restart, with Honda source. Emergency sheet explains 112 and exposes tel:112; no call was placed. A fictional incident draft copied the entered location and observations exactly; nothing was sent.
- Spotlight: “ngap nuoc” found the flood guide. Guide opens in LifeDialog; Escape closes it. Category filtering and no-result behavior have pure-helper coverage. Mini-app switcher reopens care inputs and checks.
- Export: clipboard verification contained trip values, separate electric values, repair total, care date, checklist and fictional incident. Browser displayed the honest “requested .txt download” state; this Cloud Browser did not expose a completed download event within five seconds. Actual file completion is not claimed; Copy is verified and available.
- Exit: attempted calendar navigation and Home both opened the export/leave guard. Cancel stayed in Đi lại; explicit exit returned home and opening Đi lại again had blank temporary data. Mặc gì and Sức khoẻ still opened normally.
- Layout: light and dark screenshots inspected. Title stayed centered (0 px center deviation with inner back visible); scroll region ended at y=762 and footer began at y=764 in the desktop preview, preventing dock overlap. No real physical iPhone or 360 px device run is claimed.

The final release runs TypeScript, the complete npm test/build workflow and artifact validation before publication. The suite includes transport arithmetic, bounds, unknown/zero semantics, Vietnam date boundaries, source dates, search and integration checks, plus existing account/data-isolation regressions. See the task result for the final pass count.

## Boundaries

Prices are maximum regulated reference values effective 15:00 01/10/2026, checked 02/10/2026: E5 RON92 26,569 đ/l; E10 RON95-III 27,189 đ/l; diesel 0.05S 29,717 đ/l. No Petrolimex retail-region price table was read or inferred. Opening a newer source does not automatically replace the app snapshot; users can enter a current posted unit price.

Inputs, drafts and checks last only while Transport is mounted. They are lost on exit, lock or reload; normal app navigation has an export guard. No account save, GPS, live bus arrival, route engine, booking, purchase, payment, repair diagnosis, provider verification, emergency dispatch or automatic ledger entry is implemented. Other apps retain their own existing data and consent boundaries.

## Primary references checked

- https://moit.gov.vn/tin-tuc/mot-so-thong-tin-dang-chu-y-ve-dieu-hanh-gia-xang-dau-ngay-1-10.html
- https://moit.gov.vn/upload/2005517/20261001/cv_7950_die____u_ha__nh_nga__y_01_10_2026_915e7.pdf
- https://www.petrolimex.com.vn/ndi/thong-cao-bao-chi.html
- https://xaydungchinhsach.chinhphu.vn/tong-dai-so-112-tiep-nhan-24-7-cac-thong-tin-ve-su-co-thien-tai-tham-hoa-119250902150528929.htm
- https://www.honda.com.vn/cau-hoi-thuong-gap?category=phu-tung&category_child=tu-van-su-dung-xe-may&category_tab=su-dung-xe
- https://buyttphcm.com.vn/RouteFinding

## Preview evidence

![Light cover](transport-os-cover-light-20261002.jpg)
![Dark cover](transport-os-cover-dark-20261002.jpg)
![Utility grid, light](transport-os-home-light-20261002.jpg)
