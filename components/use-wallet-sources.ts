'use client';
import {useEffect,useState} from 'react';
import {useLife} from './life-workspace';
import {useAccount} from './account-provider';
import {appStorage,subscribeAppStorage} from '../lib/app-storage';
import {normalizeRecords} from '../lib/account-data.mjs';
import {INCIDENTS} from '../content/incident-catalog';
import {walletSourceCatalog,WALLET_SOURCE_NAMES} from '../lib/wallet-sources.mjs';
const keys={laundry:'ttl-os-laundry-receipts-v1',tickets:'ttl-os-incident-tickets'};
export function useWalletSources(){
 const life=useLife(),account=useAccount(),owner=account.isMember?account.session.account!.id:'guest';
 const [state,setState]=useState<{owner:string;extras:Record<string,any>;errors:string[]}>({owner:'',extras:{},errors:[]});
 useEffect(()=>{if(!life.ready)return;const read=()=>{const extras:Record<string,any>={},errors:string[]=[];for(const [name,key] of Object.entries(keys)){try{const raw=appStorage.getItem(key);if(!raw)continue;const clean=normalizeRecords({[key]:raw})[key];if(!clean)throw new Error();extras[name]=JSON.parse(clean);}catch{errors.push(name==='tickets'?'incident':'laundry');}}extras.incidentNames=Object.fromEntries(INCIDENTS.map(i=>[i.id,i.title]));setState({owner,extras,errors});};read();return subscribeAppStorage(key=>{if(Object.values(keys).includes(key))read();});},[owner,life.ready]);
 const ready=life.ready&&state.owner===owner,unavailable=[...(!ready?Object.keys(WALLET_SOURCE_NAMES):[]),...Object.keys(life.conflicts).map(g=>({home:'homecare',pantry:'meal',finance:'money'}[g as string]||g)),...state.errors];
 const catalog=ready?walletSourceCatalog(life.values,{...life.conflicts,...Object.fromEntries(state.errors.map(k=>[k,true]))},state.extras):[];
 return {ready,catalog,candidates:catalog.filter(r=>r.eligible),unavailable};
}
