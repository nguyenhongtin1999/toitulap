// Each microphone session owns its callbacks, including callbacks already queued by a browser.
export function createCoachDictationSession(recognition,{onText,onError,onEnd},{settleMs=1500,lang='vi-VN'}={}) {
 let active=true,ended=false,timer=null;
 const detach=()=>{recognition.onresult=null;recognition.onerror=null;recognition.onend=null;};
 // onEnd báo giao diện thôi nghe; gọi đúng một lần.
 const end=()=>{if(ended)return;ended=true;onEnd();};
 const finish=()=>{if(!active)return;active=false;if(timer)clearTimeout(timer);detach();end();};
 recognition.lang=lang==='en-US'?'en-US':'vi-VN';recognition.interimResults=false;
 recognition.onresult=event=>{if(!active)return;const text=event.results[0]?.[0]?.transcript?.trim();if(text)onText(text);};
 recognition.onerror=()=>{if(active&&!ended)onError();};
 recognition.onend=finish;
 return {
  start(){if(!active)return;try{recognition.start();}catch{onError();finish();}},
  // Chạm mic để dừng: giao diện thôi nghe ngay; câu cuối vẫn được nhận nếu đến trong lúc chờ.
  // Một số trình duyệt (Safari trên iPhone) không báo kết thúc sau stop(), nên tự đóng sau settleMs.
  stop(){
   if(!active||ended)return;
   end();
   try{recognition.stop();}catch{finish();return;}
   timer=setTimeout(()=>{if(!active)return;try{recognition.abort?.();}catch{/* Already stopped. */}finish();},settleMs);
  },
  cancel(){if(!active)return;active=false;if(timer)clearTimeout(timer);detach();try{recognition.stop();}catch{/* Already stopped. */}},
 };
}
