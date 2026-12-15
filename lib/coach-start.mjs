import {ASSISTANT_APPS} from './assistant-catalog.mjs';

/** The first two suggestions lead. Real recorded concerns and safety-related
 * entries remain visible even when optional generic suggestions are collapsed.
 * This changes presentation only: prompts, source IDs and order stay intact.
 * @param {import('./assistant-types').AssistantSuggestion[]} suggestions
 * @param {Pick<import('./assistant-types').AssistantContext,'ready'|'alerts'>} context */
export function coachStartSuggestions(suggestions,context){
 const recorded=new Set(context.ready?context.alerts.map(alert=>alert.id):[]);
 const primary=[],extra=[];
 suggestions.forEach((suggestion,index)=>{
  const visible=index<2||recorded.has(suggestion.id)||suggestion.sourceIds.some(id=>id==='incident'||id==='health')||suggestion.icon==='shield';
  (visible?primary:extra).push(suggestion);
 });
 return {primary,extra};
}

const TRY_APPS=['today','tasks','money','meal','message','pack','calendar','mood'];
const fold=text=>String(text||'').normalize('NFC').trim().toLocaleLowerCase('vi');
/** Example questions under "Hoặc thử hỏi". Apps with saved records come first;
 * a prompt already shown as a suggestion is skipped. Sending stays the user's choice.
 * @param {Pick<import('./assistant-types').AssistantContext,'sources'>} context
 * @param {import('./assistant-types').AssistantSuggestion[]} suggestions */
export function coachTryPrompts(context,suggestions,limit=4){
 const taken=new Set(suggestions.flatMap(item=>[fold(item.prompt),fold(item.title)]));
 const ready=id=>(context.sources||[]).some(source=>source.id===id&&source.state==='ready');
 const apps=TRY_APPS.map(id=>ASSISTANT_APPS.find(app=>app.id===id)).filter(Boolean);
 return [...apps.filter(app=>ready(app.id)),...apps.filter(app=>!ready(app.id))].map(app=>app.prompt).filter(prompt=>!taken.has(fold(prompt))).slice(0,limit);
}
