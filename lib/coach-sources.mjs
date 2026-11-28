import {assistantApp} from './assistant-catalog.mjs';

const states={
 ready:{label:'Có bản ghi',note:'Có bản ghi để Cò Vàng tham chiếu.'},
 empty:{label:'Chưa có dữ liệu',note:'Chưa có bản ghi để Cò Vàng tham chiếu.'},
 disabled:{label:'Cò Vàng không đọc',note:'Bạn đã tắt tham chiếu nhóm này. Vẫn có thể mở công cụ.'},
 conflict:{label:'Cần chọn bản lưu',note:'Có hai bản dữ liệu cần bạn lựa chọn trong công cụ.'},
 unavailable:{label:'Chưa có dữ liệu mới',note:'Mở công cụ để xem lại hoặc cập nhật dữ liệu.'},
 loading:{label:'Đang mở dữ liệu',note:'Đợi dữ liệu mở xong để đối chiếu trạng thái hiện tại.'},
};

/** The saved IDs identify an answer's references, not a snapshot of its records.
 * Show current availability separately and use only canonical navigation actions.
 * A pending context or opt-out must never reveal a stale source summary. */
export function coachSourceReferences(ids=[],context){
 const seen=new Set();
 return ids.flatMap(id=>{
  const app=assistantApp(id);
  if(!app||app.id==='coach'||seen.has(app.id))return [];
  seen.add(app.id);
  const source=context.sources.find(source=>source.id===app.id);
  const state=!app.scope?null:!context.ready?'loading':context.preferences[app.scope]===false?'disabled':source&&Object.hasOwn(states,source.state)?source.state:null;
  const status=state?states[state]:null;
  return [{app,state,label:status?.label||'Công cụ trong app',note:state==='ready'&&source?.summary?source.summary:status?.note||app.note}];
 }).slice(0,6);
}
