import {postPhotos,profileStyle,type ProfileStyle} from './profile-space.ts';
export type ProfileTab='posts'|'space'|'photos'|'notes'|'milestones'|'about';
export type ProfilePost={id:string;author_id:string;author_name:string;author_avatar_version?:number;audience:'private'|'community'|'friends'|'group';topic:string;body:string;created_at:number;likes:number;comments:number;group_id?:string;group_name?:string;kind:'post'|'memory'|'status';mood:string;occurred_on:string;photos:string[];pinned:number};
export type ProfileCommunity={profile:ProfileStyle|null;posts:ProfilePost[];highlights:ProfilePost[];stats:{posts:number;friends:number;groups:number};spaceStats:{memories:number;photos:number;private:number};next:string|null};
export const emptyProfileCommunity:ProfileCommunity={profile:null,posts:[],highlights:[],stats:{posts:0,friends:0,groups:0},spaceStats:{memories:0,photos:0,private:0},next:null};
const count=(value:unknown)=>Number.isSafeInteger(value)&&Number(value)>=0?Number(value):0;
export function parseProfilePosts(input:unknown,owner:string):ProfilePost[]{
 if(!Array.isArray(input))return [];
 return input.filter((p:any)=>p&&p.author_id===owner&&typeof p.id==='string'&&/^[a-f0-9-]{36}$/.test(p.id)&&typeof p.body==='string'&&typeof p.author_name==='string'&&typeof p.topic==='string'&&Number.isSafeInteger(p.created_at)&&p.created_at>=0&&['private','community','friends','group'].includes(p.audience)).map((p:any)=>({...p,photos:postPhotos(p),kind:['post','memory','status'].includes(p.kind)?p.kind:'post',mood:typeof p.mood==='string'?p.mood:'',occurred_on:typeof p.occurred_on==='string'?p.occurred_on:'',pinned:p.pinned===1?1:0,likes:count(p.likes),comments:count(p.comments)}));
}
/** Owner-scoped parser: an unfiltered feed can never become another person's timeline. */
export function parseProfileCommunity(input:unknown,owner:string):ProfileCommunity{
 if(!input||typeof input!=='object'||!owner)throw new Error('Chưa đọc được nội dung trang cá nhân.');
 const v=input as Record<string,any>;
 if(!Array.isArray(v.posts)||!v.stats)throw new Error('Chưa đọc được bài viết của bạn. Hãy thử lại.');
 const profile=v.profile?.account_id===owner&&typeof v.profile.friend_code==='string'&&/^[A-F0-9]{12}$/.test(v.profile.friend_code)?profileStyle(v.profile):null;
 return {posts:parseProfilePosts(v.posts,owner),highlights:parseProfilePosts(v.highlights,owner).slice(0,6),profile,stats:{posts:count(v.stats.posts),friends:count(v.stats.friends),groups:count(v.stats.groups)},spaceStats:{memories:count(v.spaceStats?.memories),photos:count(v.spaceStats?.photos),private:count(v.spaceStats?.private)},next:typeof v.next==='string'&&/^\d{10,16}:[a-f0-9-]{36}$/.test(v.next)?v.next:null};
}
export function mergeProfilePosts(previous:ProfilePost[],incoming:ProfilePost[]){const byId=new Map(previous.map(post=>[post.id,post]));for(const post of incoming)byId.set(post.id,post);return [...byId.values()];}
export const profileText=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase();
