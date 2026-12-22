import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdir, mkdtemp, readFile, rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';

const read = path => readFile(new URL('../' + path, import.meta.url), 'utf8');

test('Bộ nhanh: bốn ô đang chọn, đổi công cụ khi đã đủ, thêm, bỏ và tìm đều chạy đúng', async () => {
  const runtime = new URL('../.sites-runtime/', import.meta.url);
  await mkdir(runtime, {recursive: true});
  const dir = await mkdtemp(new URL('quick-set-ui-', runtime));
  try {
    const outfile = dir + '/smoke.mjs';
    await build({entryPoints: [new URL('./quick-set-ui-smoke.tsx', import.meta.url).pathname], outfile, bundle: true, platform: 'node', format: 'esm', packages: 'external', jsx: 'automatic', logLevel: 'warning'});
    const {stdout} = await promisify(execFile)(process.execPath, [outfile]);
    assert.match(stdout, /Bộ nhanh: .* đều đạt\./);
  } finally { await rm(dir, {recursive: true, force: true}); }
});

test('Bộ nhanh: mỗi nhóm là một khung, không lồng viền; màu có bản sáng và bản tối; nút đủ 44 điểm', async () => {
  const css = await read('app/globals.css'), source = await read('components/quick-set.tsx'), menu = await read('components/personal-menu.tsx');
  // Kiểu cũ (thẻ có viền trong khung có viền, nút cộng bị khoá) đã bỏ hẳn.
  assert.doesNotMatch(css + menu + source, /personal-quick-|personal-selection-status/);
  assert.doesNotMatch(source, /disabled/);
  const block = css.slice(css.indexOf('/* Trang Bộ nhanh (components/quick-set.tsx)'), css.indexOf('.personal-start-steps { display: flex;'));
  assert.match(block, /\.quick-set-tools \{ display: grid; grid-template-columns: repeat\(4, minmax\(0, 1fr\)\);/);
  assert.match(block, /\.quick-set-tool \{ [^}]*border: 0;/);
  assert.match(block, /\.quick-set-slots \{ display: grid; grid-template-columns: repeat\(4, minmax\(0, 1fr\)\);/);
  assert.match(block, /\.quick-set-swap \.life-icon \{ min-width: 44px; min-height: 44px; \}/);
  for (const name of ['ink', 'sub', 'line', 'surface', 'dash', 'badge', 'badge-ink', 'on', 'press'])
    assert.equal([...css.matchAll(new RegExp(`:is\\(\\.quick-set, \\.quick-set-swap\\) \\{[^}]*--qs-${name}: `, 'g'))].length, 2, name);
  // Chữ và dấu chọn đủ tương phản trên nền thẻ ở cả hai giao diện.
  const light = value => { const channel = [1, 3, 5].map(i => parseInt(value.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * channel[0] + .7152 * channel[1] + .0722 * channel[2]; };
  const ratio = (a, b) => { const [x, y] = [light(a), light(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };
  for (const [, vars] of css.matchAll(/:is\(\.quick-set, \.quick-set-swap\) \{([^}]*)\}/g)) {
    const colour = name => vars.match(new RegExp(`--qs-${name}: (#[0-9a-f]{3,6});`))[1].replace(/^#(.)(.)(.)$/, '#$1$1$2$2$3$3');
    for (const name of ['ink', 'sub', 'on']) assert.ok(ratio(colour(name), colour('surface')) >= 4.5, name + ' ' + colour(name));
  }
  // Ô tìm dùng chung kiểu với ô tìm của trang Cài đặt.
  assert.match(source, /<label className="personal-search settings-search">/);
  assert.match(css, /\n\.quick-set \.settings-search,\n\.settings-directory \.settings-search \{ --ss-bg:/);
});
