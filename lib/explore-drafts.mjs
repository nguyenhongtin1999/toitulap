// Unpublished text belongs to this app session; never share it between accounts.
export function createExploreDraftSession() {
 const empty=owner=>({owner,compose:{body:'',audience:'community',topic:'Chuyện tự lập'},comments:{},busy:false});
 let state=empty('guest'),pending=null;
 const listeners=new Set();
 const update=next=>{state=next;for(const listener of listeners)listener();};
 return {
  selectOwner(owner){if(state.owner!==owner){state=empty(owner);pending=null;}},
  getSnapshot:()=>state,
  subscribe(listener){listeners.add(listener);return()=>listeners.delete(listener);},
  editCompose(owner,patch){if(state.owner!==owner)return;update({...state,compose:{...state.compose,...patch}});},
  clearComposeIf(owner,submitted){
   if(state.owner!==owner||['body','audience','topic'].some(k=>state.compose[k]!==submitted[k]))return false;
   update({...state,compose:{...state.compose,body:''}});return true;
  },
  editComment(owner,id,body){if(state.owner!==owner)return;const comments={...state.comments};if(body)comments[id]=body;else delete comments[id];update({...state,comments});},
  clearCommentIf(owner,id,submitted){if(state.owner!==owner||(state.comments[id]||'')!==submitted)return false;const comments={...state.comments};delete comments[id];update({...state,comments});return true;},
  lock(owner){if(state.owner!==owner||state.busy)return null;const token=Symbol('community-action');pending={owner,token};update({...state,busy:true});return token;},
  release(token){if(!pending||pending.token!==token)return;pending=null;update({...state,busy:false});},
 };
}
