import test from 'node:test';
import {mkdir, mkdtemp, rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {build} from 'esbuild';

for (const [name, entry] of [
  ['all canonical action workflows persist accurately and enforce safe state transitions', 'incident-action-board-smoke.ts'],
  ['guided actions extend the original incident detail and retain the original catalogue', 'incident-action-flow-smoke.tsx'],
  ['all key and lock cases separate preview, confirmation, fallback, tools and actual resolution', 'incident-key-sample-smoke.tsx'],
  ['all 36 guided cases preserve canonical actions, priority, per-case data and explicit outcomes', 'incident-guide-presentation-smoke.tsx'],
  ['result controls retain local feedback and keyboard focus without claiming failed or blocked changes', 'incident-outcome-controls-smoke.tsx'],
  ['guide progress remains visible in tickets and returns to all 36 exact cases without modifying records', 'incident-guide-ticket-smoke.tsx'],
  ['pending guide outcomes prepare reviewed follow-ups without overwriting open drafts or saved tickets', 'incident-guide-followup-smoke.tsx'],
]) test(name, async () => {
  const runtime = new URL('../.sites-runtime/', import.meta.url); await mkdir(runtime, {recursive: true});
  const directory = await mkdtemp(new URL('incident-action-flow-', runtime));
  try {
    const outfile = directory + '/test.mjs';
    await build({entryPoints: [new URL('./' + entry, import.meta.url).pathname], outfile, bundle: true, platform: 'node', format: 'esm', packages: 'external', jsx: 'automatic', logLevel: 'warning'});
    const result = await promisify(execFile)(process.execPath, [outfile], {cwd: new URL('../', import.meta.url), maxBuffer: 1024 * 1024});
    console.log(result.stdout.trim());
  } finally {await rm(directory, {recursive: true, force: true});}
});
