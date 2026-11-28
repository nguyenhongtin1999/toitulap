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
