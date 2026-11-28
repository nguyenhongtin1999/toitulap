'use client';
import {useEffect,useState} from 'react';
import {FUEL_SNAPSHOT,liveFuelView} from './transport-os.mjs';

export type FuelView={effectiveAt:string;checkedAt:string;period:string;periodTime:string;label:string;url:string;latestUrl:string;prices:readonly {id:string;name:string;price:number;change:number|null}[]};

// Public price feed only: nothing about the person or their trip is sent.
// Offline, blocked or malformed readings keep the bundled copy.
export function useLatestFuel():FuelView{
  const [fuel,setFuel]=useState<FuelView>(FUEL_SNAPSHOT);
  useEffect(()=>{
    const controller=new AbortController();
    fetch('/api/widgets/fuel',{cache:'no-store',signal:controller.signal})
      .then(response=>response.ok?response.json():null)
      .then(data=>{const view=liveFuelView(data);if(view)setFuel(view);})
      .catch(()=>{});
    return()=>controller.abort();
  },[]);
  return fuel;
}
