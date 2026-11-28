'use client';
import {useLife} from './life-workspace';
import type {LifeGroup,LifeValues} from '../lib/life-tools';

/** Every kitchen write is based on the exact group shown by this render.
 * This also rejects a rapid second action before React has painted the first write. */
export function useKitchenLife(){
 const life=useLife();
 return {...life,set:<G extends LifeGroup>(group:G,value:LifeValues[G])=>life.set(group,value,{base:life.values[group]})};
}
