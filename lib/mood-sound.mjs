// Original synthesized ambience. No remote audio, recording or microphone access.
export function createMoodSound(runtime=globalThis){
 let active=null,generation=0,disposed=false;
 const close=audio=>{if(!audio)return;try{audio.source?.stop();}catch{}try{audio.source?.disconnect();audio.gain?.disconnect();}catch{}try{Promise.resolve(audio.context.close()).catch(()=>{});}catch{}};
 const stop=()=>{generation++;const previous=active;active=null;close(previous);};
 const setVolume=value=>{const level=Number.isFinite(value)?Math.max(0,Math.min(1,value)):0;if(active?.gain)active.gain.gain.setTargetAtTime(level*.14,active.context.currentTime,.12);};
 // Lên lịch nhỏ dần rồi tắt hẳn bằng đồng hồ âm thanh, nên vẫn tắt đúng giờ khi màn hình đã khoá hay trang bị chậm.
 const fadeOut=(after,over)=>{if(!active?.gain||!active.source)return false;const t=active.context.currentTime,g=active.gain.gain;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t+Math.max(0,after));g.linearRampToValueAtTime(0,t+Math.max(0,after)+Math.max(.1,over));try{active.source.stop(t+Math.max(0,after)+Math.max(.1,over)+.05);}catch{}return true;};
 return {
  stop,setVolume,fadeOut,
  dispose(){disposed=true;stop();},
  async start(preset,volume){
   if(disposed)return false;
   if(!['rain','soft','fan','ocean','fire'].includes(preset))throw new Error('Chọn một âm thanh có trong danh sách.');
   const Context=runtime.AudioContext||runtime.webkitAudioContext;
   if(!Context)throw new Error('Trình duyệt này chưa hỗ trợ âm thanh thư giãn. Bạn vẫn có thể dùng bài thở hoặc góc viết.');
   stop();const stamp=++generation,context=new Context(),audio={context,source:null,gain:null};active=audio;
   try{
    await context.resume();
    if(disposed||stamp!==generation||active!==audio||context.state!=='running'){if(active===audio){active=null;close(audio);}return false;}
    const rate=context.sampleRate,buffer=context.createBuffer(1,Math.round(rate*8),rate),data=buffer.getChannelData(0);let low=0;
    let crack=0;for(let i=0;i<data.length;i++){const white=Math.random()*2-1;low=.98*low+.02*white;if(preset==='fire'&&Math.random()<6/rate)crack=1;crack*=.993;data[i]=preset==='rain'?white*.19+low*.9:preset==='fan'?low*2+Math.sin(i/rate*Math.PI*2*80)*.08:preset==='ocean'?low*2.8*(.25+.75*Math.sin(Math.PI*i/data.length)**2):preset==='fire'?low*2.2+white*crack*.5:low*2.6;}
    const fade=Math.min(Math.round(rate*.08),Math.floor(data.length/4));
    for(let i=0;i<fade;i++){const blend=i/fade;data[data.length-fade+i]=data[data.length-fade+i]*(1-blend)+data[i]*blend;}
    const source=context.createBufferSource(),gain=context.createGain();audio.source=source;audio.gain=gain;source.buffer=buffer;source.loop=true;gain.gain.value=0;source.connect(gain);gain.connect(context.destination);source.start();setVolume(volume);return true;
   }catch(error){if(active===audio){active=null;close(audio);}throw error;}
  },
 };
}
