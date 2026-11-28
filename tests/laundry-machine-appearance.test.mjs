import test from 'node:test';
import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';
import {createLaundryMachineFigure} from '../lib/laundry-machine-figure.mjs';
import {createLaundryMachineState} from '../lib/laundry-machine-simulation.mjs';
import {LAUNDRY_MACHINE_COLOURS,LAUNDRY_MACHINE_DECORATIONS,normalizeLaundryMachineAppearance,laundryMachineDecorationSvg} from '../lib/laundry-machine-appearance.mjs';

test('appearance preferences accept only known colours and prints, including malformed saved values',()=>{
  assert.equal(LAUNDRY_MACHINE_COLOURS.length,8);assert.equal(LAUNDRY_MACHINE_DECORATIONS.length,6);
  for(const invalid of [undefined,null,1,'gold',[],{colour:'url(javascript:1)',decoration:'<script>'}])assert.deepEqual(normalizeLaundryMachineAppearance(invalid),{colour:'mint',decoration:'plain'});
  assert.deepEqual(normalizeLaundryMachineAppearance({colour:'gold',decoration:'y2k',extra:'ignored'}),{colour:'gold',decoration:'y2k'});
  assert.equal(laundryMachineDecorationSvg('unknown'),'');assert.ok(laundryMachineDecorationSvg('flowers').includes('<ellipse'));
});

test('all 48 colour and print combinations remain physical, scoped and safe from the front and rear',()=>{
  const figure=createLaundryMachineFigure(),state=createLaundryMachineState(),frame={...figure.rotationFrame};
  for(const colour of LAUNDRY_MACHINE_COLOURS)for(const decoration of LAUNDRY_MACHINE_DECORATIONS)for(const yaw of [0,Math.PI]){
    const look={colour:colour.id,decoration:decoration.id},svg=figure.render(state,'style-test',{yaw,pitch:0,zoom:1.38},look);
    assert.doesNotMatch(svg,/NaN|Infinity|undefined|<script|<foreignObject|https?:\/\//);
    assert.equal(svg,figure.render(state,'style-test',{yaw,pitch:0,zoom:1.38},look));
    const {document}=parseHTML('<html><body><svg>'+svg+'</svg></body></html>');
    const ids=[...document.querySelectorAll('[id]')].map(node=>node.id);assert.equal(ids.length,new Set(ids).size);
    for(const match of svg.matchAll(/url\(#([^)]*)\)/g))assert.ok(ids.includes(match[1]),match[1]);
    assert.ok(document.querySelector(`[data-washer-colour="${colour.id}"][data-washer-decoration="${decoration.id}"]`));
    if(decoration.id!=='plain'||colour.id==='gold'){
      const prints=[...document.querySelectorAll('[data-washer-print]')];assert.equal(prints.length,3,'Prints cover the visible end, side and top');
      for(const print of prints){assert.equal(print.getAttribute('pointer-events'),'none');assert.ok(print.getAttribute('clip-path'));assert.ok(print.querySelector('g[transform]'));}
    }
    if(colour.id==='gold'){assert.ok(document.querySelector('[data-washer-metal="gold"]'));assert.ok(document.querySelector('[data-metal-glints]'));}
    else assert.equal(document.querySelector('[data-washer-metal]'),null);
    for(const control of document.querySelectorAll('[data-act]'))if(yaw===Math.PI)assert.ok(control.closest('[data-obscured=front][pointer-events=none]'));
    assert.deepEqual(figure.rotationFrame,frame,'A different coat never resizes or moves the model');
  }
});
