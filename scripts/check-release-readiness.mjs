import {readFile} from 'node:fs/promises';
const status=JSON.parse(await readFile(new URL('../release/readiness.json',import.meta.url),'utf8'));
const open=Object.entries(status.gates).filter(([,ready])=>ready!==true).map(([name])=>name);
console.log(JSON.stringify({ready:open.length===0,launchTarget:status.launchTarget,publisherModel:status.publisherModel,openGates:open},null,2));
if(open.length)process.exitCode=2;
