export type RecipeTimerState={remaining:number;deadline:number|null};
export type RecipeStepTimer=RecipeTimerState&{step:number;duration:number};
/** A wall-clock cooking aid; model RAF suspension does not extend a real cooking step. */
export function remainingRecipeSeconds(timer:RecipeTimerState,now:number){return timer.deadline==null?Math.max(0,timer.remaining):Math.max(0,Math.ceil((timer.deadline-now)/1000));}
export function recipeTimerAction(value:RecipeStepTimer|undefined,step:number,seconds:number,event:string,now:number):RecipeStepTimer|undefined{
 let timer=value?.step===step?{...value}:{step,duration:seconds,remaining:seconds,deadline:null};const remaining=remainingRecipeSeconds(timer,now);
 if(event==='start'){if(timer.deadline!==null||remaining===0)return value;timer={...timer,remaining,deadline:now+remaining*1000};}
 else if(event==='pause')timer={...timer,remaining,deadline:null};
 else if(event==='reset')timer={...timer,remaining:seconds,deadline:null};
 else if(event==='extend'){const extended=Math.min(14400,remaining+60);timer={...timer,remaining:extended,deadline:timer.deadline===null?null:now+extended*1000};}
 else return value;
 return timer;
}
