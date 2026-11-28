'use client';
import {useEffect,useState} from 'react';
import {LockKeyhole,MessageCircle} from 'lucide-react';
import {appStorage,subscribeAppStorage} from '../lib/app-storage';
import {CHECKLIST_KEY,checklistPeriodLabel,emptyChecklists,validChecklistRecord} from '../lib/checklists.mjs';
import {checklistSurveyProfile,latestSurveyForTool} from '../lib/checklist-profile.mjs';
import {useAccount} from './account-provider';

type Counts={yes:number;no:number;skip:number;total:number};
type SurveyItem={id:string;label:string;done:boolean;answer?:'yes'|'no'|'skip'};
type SurveyRun={id:string;title:string;templateId:string;cadence:string;period:string;updatedAt:number;confirmedAt?:number;items:SurveyItem[]};
const answerNames={yes:'Có',no:'Chưa',skip:'Không áp dụng'};

function useChecklistSnapshot(){
 const account=useAccount(),owner=account.session.account?.id||'guest';
 const [snapshot,setSnapshot]=useState(()=>({owner:'',data:emptyChecklists(),error:''}));
 useEffect(()=>{
  const read=()=>{try{const raw=appStorage.getItem(CHECKLIST_KEY),data=raw?JSON.parse(raw):emptyChecklists();if(!validChecklistRecord(data))throw new Error();setSnapshot({owner,data,error:''});}catch{setSnapshot({owner,data:emptyChecklists(),error:'Chưa đọc được câu trả lời đã lưu. Kiểm tra dữ liệu trong Cài đặt.'});}};
  read();return subscribeAppStorage(key=>{if(key===CHECKLIST_KEY)read();});
 },[owner]);
 return snapshot.owner===owner?snapshot:{owner,data:emptyChecklists(),error:''};
}

export function SurveyAnswerStats({counts}:{counts:Counts}){
 return <div className="ck-answer-stats" aria-label="Thống kê câu trả lời">{(['yes','no','skip'] as const).map(key=><span key={key} data-answer={key}><b>{counts[key]}</b>{answerNames[key]}</span>)}</div>;
}

function SurveyAnswers({run}:{run:SurveyRun}){
 return <ul className="ck-survey-answers">{run.items.map(item=><li key={item.id}><span>{item.label}</span><strong data-answer={item.answer}>{item.done&&item.answer?answerNames[item.answer]:'Chưa trả lời'}</strong></li>)}</ul>;
}

export function ChecklistSurveyProfile({onOpenChecklist,onOpenTool}:{onOpenChecklist:()=>void;onOpenTool:(tool:string)=>void}){
 const {data,error}=useChecklistSnapshot(),account=useAccount(),profile=checklistSurveyProfile(data);
 return <section className="ck-dialog ck-survey-profile" aria-label="Hồ sơ khảo sát của tôi">
  <header className="ck-survey-profile-heading"><MessageCircle size={24}/><h2>Câu trả lời của bạn</h2><p>Thống kê từ lượt hoàn tất gần nhất của từng khảo sát.</p></header>
  {error&&<p className="ck-error" role="alert">{error}</p>}
  {profile.entries.length>0?<><SurveyAnswerStats counts={profile.totals}/><p className="ck-caption">{profile.entries.length} khảo sát · {profile.completed} lượt hoàn tất{profile.drafts>0&&' · '+profile.drafts+' lượt đang trả lời'}</p><div className="ck-survey-profile-list">{profile.entries.map(({run,counts,tool}:{run:SurveyRun;counts:Counts;tool:string})=><article key={run.id}><header><span>KHẢO SÁT CỦA TÔI</span><h3>{run.title}</h3><small>{checklistPeriodLabel(run)} · Đã trả lời</small></header><SurveyAnswerStats counts={counts}/><details><summary>Xem câu trả lời</summary><SurveyAnswers run={run}/></details>{tool&&<button className="ck-text-button" onClick={()=>onOpenTool(tool)}>Mở công cụ liên quan</button>}</article>)}</div></>:<div className="ck-empty"><MessageCircle size={28}/><h3>Chưa có khảo sát hoàn tất</h3><p>{profile.drafts?'Câu trả lời đang dở vẫn được giữ trong Checklist.':'Bắt đầu từ một khảo sát ngắn trong Checklist.'}</p></div>}
  <button className="ck-primary ck-full" onClick={onOpenChecklist}>Mở Checklist</button>
  <p className="ck-caption ck-survey-privacy"><LockKeyhole size={16}/><span>{account.isMember?'Lưu riêng trong tài khoản của bạn.':'Lưu riêng trên trình duyệt này.'} “Không áp dụng” được thống kê riêng. Bạn có thể mở Hoàn tất để làm lại hoặc xóa từng lượt.</span></p>
 </section>;
}

export function SurveyContext({tool}:{tool:string}){
 const {data,error}=useChecklistSnapshot(),entry=latestSurveyForTool(data,tool);
 if(error||!entry)return null;
 return <section className="ck-dialog ck-survey-context" aria-label="Khảo sát liên quan"><header><MessageCircle size={19}/><span>TỪ KHẢO SÁT CỦA BẠN</span></header><h3>{entry.run.title}</h3><p className="ck-caption">{checklistPeriodLabel(entry.run)} · Câu trả lời bạn tự ghi</p><SurveyAnswerStats counts={entry.counts}/><details><summary>Xem câu trả lời</summary><SurveyAnswers run={entry.run}/></details></section>;
}
