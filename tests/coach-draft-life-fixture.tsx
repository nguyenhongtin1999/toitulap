import {emptyDiary,emptyFinance,emptyShopping,emptyPantry} from '../lib/everyday';
import {emptyHome,emptyPacking,emptyWriting,emptyReading} from '../lib/life-tools';
import {emptyMoving} from '../lib/moving';
import {emptyPapers} from '../lib/papers-os.mjs';

// A loaded, isolated life context. Restoring a form must never write records.
const values={diary:emptyDiary(),finance:emptyFinance(),shopping:emptyShopping(),pantry:emptyPantry(),home:emptyHome(),packing:emptyPacking(),writing:emptyWriting(),guides:emptyReading(),moving:emptyMoving(),papers:emptyPapers()};
export function useLife(){return {values,ready:true,conflicts:{},localError:'',activityError:'',set:()=>{throw new Error('Restoring a form cannot write records');}};}
export function LifeSaveStatus(){return null;}
