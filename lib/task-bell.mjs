// Ba nốt chuông ngắn khi hết giờ. Trình duyệt chỉ cho phát tiếng nếu âm thanh được mở từ một cú chạm,
// nên wake() chạy ngay lúc chạm "Bắt đầu" rồi cho nghỉ; ring() đánh thức lại đúng lúc hết giờ.
export const BELL_NOTES=[659.25,783.99,1046.5];
export function createTaskBell(runtime=globalThis){
 let context=null;
 return {
  wake(){
   try{
    const Context=runtime.AudioContext||runtime.webkitAudioContext;if(!Context)return false;
    if(!context||context.state==='closed')context=new Context();
    const own=context;Promise.resolve(own.resume()).then(()=>own.suspend?.()).catch(()=>{});return true;
   }catch{context=null;return false;}
  },
  async ring(){
   try{runtime.navigator?.vibrate?.([160,90,160]);}catch{/* Máy không rung. */}
   const own=context;if(!own||own.state==='closed')return false;
   try{
    await own.resume();if(own.state!=='running')return false;
    const start=own.currentTime+.02;
    BELL_NOTES.forEach((frequency,index)=>{
     const note=own.createOscillator(),gain=own.createGain(),at=start+index*.22;
     note.type='sine';note.frequency.value=frequency;
     gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(.22,at+.02);gain.gain.exponentialRampToValueAtTime(.0008,at+1.1);
     note.connect(gain).connect(own.destination);note.start(at);note.stop(at+1.2);
     if(index===BELL_NOTES.length-1)note.onended=()=>{Promise.resolve(own.suspend?.()).catch(()=>{});};
    });
    return true;
   }catch{return false;}
  },
  close(){const own=context;context=null;try{Promise.resolve(own?.close?.()).catch(()=>{});}catch{/* Đã đóng. */}},
 };
}
