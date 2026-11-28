import {MODEL_PRACTICE,PRACTICE_WRONG} from '../content/model-practice';
export type PracticeState={id:string|null;at:number;done:boolean;feedback:string};
export const emptyPractice=():PracticeState=>({id:null,at:0,done:false,feedback:''});
export function practiceEvent(state:PracticeState,event:string,quiet=false):PracticeState{
 const lesson=MODEL_PRACTICE.find(l=>l.id===state.id),step=lesson?.steps[state.at];
 if(!lesson||!step||state.done)return state;
 if(step.expect!==event)return quiet?state:{...state,feedback:PRACTICE_WRONG[event]||'Thử thao tác đang được chỉ dẫn trên mô hình nhé.'};
 return {...state,at:Math.min(state.at+1,lesson.steps.length-1),done:state.at===lesson.steps.length-1,feedback:step.why};
}
