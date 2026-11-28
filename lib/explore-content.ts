import {EXPLORE_EDITORIAL,EXPLORE_PODCASTS,EXPLORE_VIDEOS} from '../content/explore-catalog';

/** Resolve only entries that actually exist in the current discovery catalogue. */
export function findExploreContent(id:string){
 const video=EXPLORE_VIDEOS.find(item=>item.id===id);if(video)return {kind:'video' as const,item:video};
 const podcast=EXPLORE_PODCASTS.find(item=>item.id===id);if(podcast)return {kind:'podcast' as const,item:podcast};
 const editorial=EXPLORE_EDITORIAL.find(item=>item.id===id);if(editorial)return {kind:'editorial' as const,item:editorial};
 return null;
}
