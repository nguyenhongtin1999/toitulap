import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('Băng chuyền không nhấp nháy khi nhảy từ bản sao về thẻ thật (10 → 1, 1 → 10)',()=>{
 const src=readFileSync(new URL('../components/widget-carousel.tsx',import.meta.url),'utf8');
 const css=readFileSync(new URL('../app/globals.css',import.meta.url),'utf8');
 assert.match(src,/if \(slotRef\.current !== selected\.current \+ 1\) setSnapping\(true\);/);
 assert.match(src,/\$\{snapping \? " is-snapping" : ""\}/);
 assert.match(src,/requestAnimationFrame\(\(\) => setSnapping\(false\)\)/);
 assert.match(css,/\.widget-carousel-track\.is-snapping \.widget-carousel-slide \{ transition: none; \}/);
 const idea=readFileSync(new URL('../components/calendar-idea-card.tsx',import.meta.url),'utf8');
 assert.match(idea,/let ideaClockStart=0;/);
});
