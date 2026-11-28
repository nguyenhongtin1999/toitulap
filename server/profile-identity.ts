import {sharedAvatarFor,type AvatarProfile} from '../lib/profile-avatar.ts';

/** Community avatar is canonical. Legacy private photos remain an owner-only fallback. */
export async function accountAvatar(db:D1Database,owner:string,records:Record<string,string>){
 const profile=await db.prepare('SELECT account_id,avatar_id,avatar_updated_at,updated_at FROM community_profiles WHERE account_id=?').bind(owner).first<AvatarProfile>();
 let legacy='';try{legacy=JSON.parse(records['ttl-os-user-profile']||'{}').avatar||'';}catch{}
 return sharedAvatarFor(profile,legacy);
}
