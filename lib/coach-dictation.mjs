// Each microphone session owns its callbacks, including callbacks already queued by a browser.
export function createCoachDictationSession(recognition,{onText,onError,onEnd}) {
 let active=true;
 const detach=()=>{recognition.onresult=null;recognition.onerror=null;recognition.onend=null;};
 const finish=()=>{if(!active)return;active=false;detach();onEnd();};
 recognition.lang='vi-VN';recognition.interimResults=false;
 recognition.onresult=event=>{if(!active)return;const text=event.results[0]?.[0]?.transcript?.trim();if(text)onText(text);};
 recognition.onerror=()=>{if(active)onError();};
 recognition.onend=finish;
 return {
  start(){if(!active)return;try{recognition.start();}catch{onError();finish();}},
  stop(){if(!active)return;try{recognition.stop();}catch{finish();}},
  cancel(){if(!active)return;active=false;detach();try{recognition.stop();}catch{/* Already stopped. */}},
 };
}
