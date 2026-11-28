'use client';
import {createContext,useContext,useState,useSyncExternalStore,type ReactNode} from 'react';
import {useAccount} from './account-provider';
import {createExploreDraftSession} from '../lib/explore-drafts.mjs';

export type ExploreCompose={body:string;audience:'community'|'friends';topic:string};
type DraftContext={compose:ExploreCompose;comments:Record<string,string>;busy:boolean;editCompose:(patch:Partial<ExploreCompose>)=>void;clearComposeIf:(draft:ExploreCompose)=>boolean;editComment:(id:string,body:string)=>void;clearCommentIf:(id:string,body:string)=>boolean;lock:()=>symbol|null;release:(token:symbol)=>void};
const Context=createContext<DraftContext|null>(null);
export function ExploreDraftProvider({children}:{children:ReactNode}) {
 const account=useAccount(),owner=account.isMember?`member:${account.session.account?.id}`:'guest';
 const [session]=useState(()=>createExploreDraftSession());
 session.selectOwner(owner);
 const snapshot=useSyncExternalStore(session.subscribe,session.getSnapshot,session.getSnapshot);
 return <Context.Provider value={{compose:snapshot.compose as ExploreCompose,comments:snapshot.comments,busy:snapshot.busy,editCompose:patch=>session.editCompose(owner,patch),clearComposeIf:draft=>session.clearComposeIf(owner,draft),editComment:(id,body)=>session.editComment(owner,id,body),clearCommentIf:(id,body)=>session.clearCommentIf(owner,id,body),lock:()=>session.lock(owner),release:session.release}}>{children}</Context.Provider>;
}
export function useExploreDrafts(){const value=useContext(Context);if(!value)throw new Error('ExploreDraftProvider is required');return value;}
