'use client';
import {useEffect,useMemo,useState} from 'react';
import {useLife} from './life-workspace';
import {useAccount} from './account-provider';
import {appStorage,subscribeAppStorage} from '../lib/app-storage';
import {normalizeRecords} from '../lib/account-data.mjs';
import {collectCollectionNative} from '../lib/collection-native';
import {usePaperDrafts} from './paper-form-library';
import {useLaundryEditorial} from './use-laundry-editorial';
import {useCmsExploreGuides} from './use-cms-explore-guides';
import {useCmsChannel} from './use-cms-channel';
import {cmsGuideRecord} from '../lib/cms-guide-presentation';
import {clothingWearer,wearerLooks} from '../lib/clothing-wearer.mjs';

const keys={tasks:'ttl-os-quick-captures',coach:'ttl-os-coach-history-v1',laundry:'ttl-os-laundry-receipts-v1',tickets:'ttl-os-incident-tickets',checklists:'ttl-os-checklists-v1',roommate:'ttl-os-roommate-agreements'};
export function useCollectionConnections(){
  const life=useLife(),account=useAccount(),owner=account.isMember?account.session.account!.id:'guest';
  const drafts=usePaperDrafts(),laundryEditorial=useLaundryEditorial().entry;
  const editorialGuides=useCmsExploreGuides(),clothingCms=useCmsChannel('clothing');
  const [extra,setExtra]=useState<{owner:string;values:Record<string,any>;errors:string[]}>({owner:'',values:{},errors:[]});
  useEffect(()=>{
    if(!life.ready)return;
    const read=()=>{const values:Record<string,any>={},errors:string[]=[];for(const [name,key] of Object.entries(keys)){try{const raw=appStorage.getItem(key);if(!raw)continue;const clean=normalizeRecords({[key]:raw})[key];if(!clean)throw new Error();values[name]=JSON.parse(clean);}catch{errors.push(({tasks:'Ghi chú',coach:'Trợ lý',laundry:'Giặt đồ',tickets:'Sự Cố',checklists:'Checklist',roommate:'Ở ghép'} as Record<string,string>)[name]);}}setExtra({owner,values,errors});};
    read();return subscribeAppStorage(key=>{if(Object.values(keys).includes(key))read();});
  },[owner,life.ready]);
  const ready=life.ready&&extra.owner===owner&&drafts.ready;
  const records=useMemo(()=>ready?collectCollectionNative({values:life.values,extras:{...extra.values,paperForms:drafts.error?null:drafts.value,laundryEditorial},conflicts:life.conflicts}):[],[ready,life.values,life.conflicts,extra.values,drafts.value,drafts.error,laundryEditorial]);
  // Bộ mẫu Mặc gì của bên kia không nằm trong danh sách để chọn thêm; thứ đã lưu từ trước vẫn mở được.
  const looks=useMemo(()=>new Set((wearerLooks(clothingWearer(life.values.clothing)) as {id:string}[]).map(look=>look.id)),[life.values.clothing]);
  const currentRecords=useMemo(()=>records.map(r=>{if(r.refId==='clothing-look')return looks.has(r.runId)?r:{...r,unlisted:true};if(r.refId!=='clothing-guide')return r;const release=cmsGuideRecord(clothingCms,r.runId);if(!release)return r;const d=release.document;return d?{...r,title:d.title,body:[d.description,...d.intro,...d.sections.map(s=>s.title+": "+s.text),...d.steps.map(s=>s.text),d.caution].filter(Boolean).join("\n\n"),unlisted:release.visibility!=="visible",updatedAt:release.publishedAt}:{...r,body:"Nội dung đã được thu hồi và đang rà soát.",unlisted:true};}),[records,clothingCms,looks]);
  return {ready,records:currentRecords,editorialGuides,laundry:ready?extra.values.laundry:null,tasks:ready?(extra.values.tasks||[]):[],checklists:ready?extra.values.checklists:null,savedGuides:ready&&!life.conflicts.guides?life.values.guides.saved:[],errors:ready?[...extra.errors,...(drafts.error?['Biểu mẫu']:[]),...Object.keys(life.conflicts).map(group=>'Công cụ '+group)]:[]};
}
