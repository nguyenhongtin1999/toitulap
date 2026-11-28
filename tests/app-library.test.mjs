import test from 'node:test';
import {mkdir, mkdtemp, rm, readFile} from 'node:fs/promises';
import {build} from 'esbuild';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import assert from 'node:assert/strict';
import {transform} from 'lightningcss';

test('eight restored category cards expose every app directly and retain search and Back behavior', async () => {
  const runtime = new URL('../.sites-runtime/', import.meta.url);
  await mkdir(runtime, {recursive:true});
  const dir = await mkdtemp(new URL('app-library-', runtime));
  try {
    const outfile = dir + '/smoke.mjs';
    await build({entryPoints:[new URL('./app-library-ui-smoke.tsx', import.meta.url).pathname], outfile,
      bundle:true, platform:'node', format:'esm', packages:'external', jsx:'automatic', logLevel:'warning'});
    const result = await promisify(execFile)(process.execPath, [outfile], {cwd:new URL('../',import.meta.url), maxBuffer:1024*1024});
    console.log(result.stdout.trim());
  } finally { await rm(dir, {recursive:true, force:true}); }
});

test('restored library styling compiles for mobile Safari', async () => {
  const css = await readFile(new URL('../app/app-library.css', import.meta.url));
  assert.ok(transform({filename:'app-library.css', code:css, targets:{safari:17<<16}, errorRecovery:false}).code.length);
});
