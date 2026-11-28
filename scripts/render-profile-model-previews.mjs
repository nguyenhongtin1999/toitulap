/** Regenerate lightweight library covers from the existing models. No browser/WebGL is needed. */
import {build} from 'esbuild';
import {mkdir,rm} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const temporary=resolve('.sites-runtime/profile-model-previews.mjs');
await mkdir(resolve('.sites-runtime'),{recursive:true});
try{
  await build({stdin:{contents:`
    import React from 'react';
    import {renderToStaticMarkup} from 'react-dom/server';
    import {mkdir,writeFile} from 'node:fs/promises';
    import {createMiniFridge} from './lib/mini-fridge-state.ts';
    import {createMiniFridgeFigure} from './lib/mini-fridge-figure.mjs';
    import {createMiniKitchen} from './lib/mini-kitchen-state.ts';
    import {createMiniKitchenFigure} from './lib/mini-kitchen-figure.mjs';
    import {createLaundryMachineFigure} from './lib/laundry-machine-figure.mjs';
    import {createLaundryMachineState} from './lib/laundry-machine-simulation.mjs';
    import {createPackingFigure} from './lib/packing-figure.mjs';
    import {WardrobeFallback} from './components/clothing-wardrobe-model.tsx';
    import {wardrobeModelItems} from './lib/wardrobe-model-state.mjs';
    import {CLOTHING_PIECES} from './content/clothing-catalog.ts';
    const directory='public/profile-models';await mkdir(directory,{recursive:true});
    const save=(id,viewBox,markup)=>writeFile(directory+'/'+id+'.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+viewBox+'">'+markup+'</svg>');
    const fridge=createMiniFridgeFigure(),fridgeState={...createMiniFridge(),items:[],selected:''};
    await save('fridge',fridge.viewBox,fridge.render(fridgeState,'profile-fridge','sky','plain'));
    const kitchen=createMiniKitchenFigure(),kitchenState={...createMiniKitchen(),clean:true,colour:'sage'};
    await save('kitchen',kitchen.viewBoxFor(kitchenState),kitchen.render(kitchenState,'profile-kitchen'));
    const washer=createLaundryMachineFigure();
    await save('washer',washer.viewBox,washer.render(createLaundryMachineState(),'profile-washer',undefined,{colour:'mint',decoration:'plain'}));
    const suitcase=createPackingFigure();
    await save('suitcase',suitcase.viewBox,suitcase.render({open:0,laid:0},'profile-suitcase'));
    const wardrobe=renderToStaticMarkup(React.createElement(WardrobeFallback,{frame:{open:.45,drawers:[0,0],items:wardrobeModelItems(CLOTHING_PIECES,{}).items,selectedId:''},scope:'profile-wardrobe',onAction:()=>{}}));
    await writeFile(directory+'/wardrobe.svg',wardrobe.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" '));
  `,resolveDir:process.cwd(),sourcefile:'profile-model-previews.mjs',loader:'js'},outfile:temporary,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',loader:{'.css':'empty'},logLevel:'warning'});
  await import(pathToFileURL(temporary).href);
  console.log('Rendered five previews from the existing models.');
}finally{await rm(temporary,{force:true});}
