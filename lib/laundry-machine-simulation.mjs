/** A local demonstration only. Never changes the real laundry timer or saved records. */
export const LAUNDRY_SIM_PROGRAMS = Object.freeze([
  {id:'normal',label:'Thường',name:'NORMAL',T:18,fill:2,wash:8,rinseStart:9,rinseEnd:12,drain:13,ang:55},
  {id:'quick',label:'Nhanh',name:'QUICK',T:12,fill:1.5,wash:5.2,rinseStart:6,rinseEnd:8.5,drain:9,ang:105},
  {id:'spin',label:'Chỉ vắt',name:'SPIN',T:6,fill:0,wash:0,rinseStart:0,rinseEnd:0,drain:0,ang:155},
]);
const clamp = value => Math.max(0,Math.min(1,value));
const smooth = value => {const k=clamp(value);return k*k*(3-2*k);};
export function laundryMachinePhaseAt(program,time){
  if(!program.fill)return 'spin';
  if(time<program.fill)return 'fill';
  if(time<program.wash)return 'wash';
  if(time<program.rinseStart)return 'drain';
  if(time<program.rinseEnd)return 'rinse';
  return time<program.drain?'drain':'spin';
}
export function laundryMachineWaterAt(program,time){
  if(!program.fill)return 0;
  if(time<program.fill)return smooth(time/program.fill);
  if(time<program.wash)return 1;
  if(time<program.rinseStart)return 1-smooth((time-program.wash)/(program.rinseStart-program.wash));
  if(time<program.rinseEnd)return .8*smooth((time-program.rinseStart)/Math.min(1,program.rinseEnd-program.rinseStart));
  if(time<program.drain)return .8*(1-smooth((time-program.rinseEnd)/(program.drain-program.rinseEnd)));
  return 0;
}
export function createLaundryMachineState(){
  return {
    prog:0,run:false,paused:false,tau:0,done:false,clean:false,
    door:0,doorT:0,drawer:0,drawerT:0,restA:0,soap:false,soapLvl:0,
    /** @type {number|null} */ soapAnim:null,
    laundry:'basket',
    /** @type {{dir:string,T:number}|null} */ xfer:null,
    /** @type {string|null} */ motion:null,
    reducedMotion:false,
    notice:'Đồ đang ở trong giỏ. Thử cho đồ vào máy để bắt đầu.',
  };
}
function say(state,message){state.notice=message;}
export function laundryMachineAction(state,action){
  if(action==='reset'){
    const reducedMotion=state.reducedMotion;
    Object.assign(state,createLaundryMachineState(),{reducedMotion});
    return;
  }
  if(state.motion){say(state,'Đợi thao tác hiện tại hoàn tất rồi thử tiếp nhé.');return;}
  if(action==='start'){
    if(state.run){state.paused=!state.paused;say(state,state.paused?'Đã tạm dừng. Cửa vẫn khóa trong chu trình.':'Đã tiếp tục chu trình mô phỏng.');return;}
    if(state.done){say(state,'Mẻ mô phỏng đã xong. Mở cửa lấy đồ trước nhé.');return;}
    if(state.laundry!=='drum'){say(state,'Lồng đang trống. Cho đồ từ giỏ vào máy trước nhé.');return;}
    if(state.door>0||state.doorT){say(state,'Đóng cửa máy trước khi chạy thử nhé.');return;}
    if(state.drawer>0||state.drawerT){say(state,'Đóng ngăn chất giặt trước khi chạy thử nhé.');return;}
    if(state.prog!==2&&state.soapLvl<=0){say(state,'Mô hình chưa có chất giặt. Thử nút “Thêm chất giặt” trước nhé.');return;}
    state.run=true;state.paused=false;state.tau=0;state.clean=false;
    say(state,'Đã bắt đầu chu trình mô phỏng.');return;
  }
  if(state.run){say(state,'Máy đang trong chu trình; cửa, ngăn chất giặt và chương trình đang khóa.');return;}
  if(action.startsWith('program:')){
    const index=Number(action.split(':')[1]);
    if(!Number.isInteger(index)||!LAUNDRY_SIM_PROGRAMS[index])return;
    if(state.done){say(state,'Lấy mẻ đồ đã xong ra trước khi chọn mẻ mới nhé.');return;}
    if(index===2&&state.soapLvl>0){say(state,'Đã thêm chất giặt. Làm lại mô hình trước khi thử chế độ chỉ vắt nhé.');return;}
    state.prog=index;say(state,'Đã chọn mô phỏng '+LAUNDRY_SIM_PROGRAMS[index].label.toLowerCase()+'.');return;
  }
  if(action==='load'){
    if(state.laundry==='drum'){say(state,'Đồ đã ở trong lồng. Không cần cho thêm.');return;}
    state.clean=false;state.done=false;state.soap=false;state.tau=0;state.restA=0;state.motion='load-open';state.doorT=1;
    say(state,'Mở cửa để chuyển đồ từ giỏ vào lồng.');return;
  }
  if(action==='soap'){
    if(state.laundry!=='drum'){say(state,'Cho đồ vào máy trước, rồi thử thêm chất giặt nhé.');return;}
    if(state.done){say(state,'Mẻ này đã xong. Lấy đồ ra trước nhé.');return;}
    if(state.prog===2){say(state,'Chế độ chỉ vắt không cần thêm chất giặt.');return;}
    if(state.soapLvl>0){say(state,'Đã có chất giặt trong ngăn. Không cần thêm lần nữa.');return;}
    state.motion='soap-open';state.drawerT=1;state.soap=true;
    say(state,'Mở ngăn và thêm chất giặt vào ngăn giặt chính.');return;
  }
  if(action==='drawer'){
    state.drawerT=state.drawerT?0:1;state.motion='drawer';
    say(state,state.drawerT?'Ngăn II là ngăn giặt chính trên mô hình này.':'Đã đóng ngăn chất giặt.');return;
  }
  if(action==='door'){
    if(state.done&&state.laundry==='drum'){
      state.doorT=1;state.motion='unload-open';say(state,'Mở cửa và chuyển đồ đã giặt về giỏ.');return;
    }
    state.doorT=state.doorT?0:1;state.motion='door';
    say(state,state.doorT?'Đã mở cửa máy.':'Đã đóng cửa máy.');
  }
}
function approach(value,target,step){return value<target?Math.min(target,value+step):Math.max(target,value-step);}
/** Advance one bounded animation step; no timers or asynchronous side effects. */
export function advanceLaundryMachine(state,seconds){
  const dt=Math.max(0,Math.min(.1,Number.isFinite(seconds)?seconds:0));
  if(state.run&&!state.paused){
    const program=LAUNDRY_SIM_PROGRAMS[state.prog];
    const previousPhase=laundryMachinePhaseAt(program,state.tau);
    state.tau=Math.min(program.T,state.tau+dt);
    const phase=laundryMachinePhaseAt(program,state.tau);
    if(phase!==previousPhase){
      const hints={fill:'Nước đang vào lồng; cửa khóa trong suốt chu trình.',wash:'Lồng đang đảo chiều để đồ được giặt đều.',drain:'Máy đang xả nước trước khi giũ hoặc vắt.',rinse:'Nước mới đang giũ phần chất giặt còn lại.',spin:'Lồng quay nhanh để tách bớt nước khỏi đồ.'};
      say(state,hints[phase]);
    }
    if(program.fill)state.soapLvl=Math.max(0,1-state.tau/program.fill);
    if(state.tau>=program.T-1e-8){state.tau=program.T;state.run=false;state.paused=false;state.done=true;state.clean=true;state.soapLvl=0;say(state,'Xong rồi! Mở cửa lấy đồ ra, rồi chọn cách phơi phù hợp.');}
  }
  const motion=state.motion;
  if(!motion)return state.run&&!state.paused;
  if(motion==='door'||motion.endsWith('-open')&&motion!=='soap-open'||motion==='load-close'){
    state.door=approach(state.door,state.doorT,dt/.65);
    if(state.door===state.doorT){
      if(motion==='load-open'){state.motion='load';state.xfer={dir:'in',T:0};say(state,'Đang chuyển đồ từ giỏ vào lồng…');}
      else if(motion==='unload-open'){state.motion='unload';state.xfer={dir:'out',T:0};}
      else{state.motion=null;if(motion==='load-close')say(state,'Đã cho đồ vào máy. Tiếp theo, thêm chất giặt hoặc chọn chỉ vắt.');}
    }
  }else if(motion==='load'||motion==='unload'){
    if(state.xfer)state.xfer.T+=dt;
    if(state.xfer&&state.xfer.T>=1.95){
      state.laundry=motion==='load'?'drum':'basket';state.xfer=null;
      if(motion==='load'){state.motion='load-close';state.doorT=0;}
      else{state.motion=null;state.done=false;say(state,'Đồ đã về giỏ. Giờ có thể chọn cách phơi, hoặc thử mẻ mới.');}
    }
  }else if(motion==='soap-open'||motion==='soap-close'||motion==='drawer'){
    state.drawer=approach(state.drawer,state.drawerT,dt/.45);
    if(state.drawer===state.drawerT){
      if(motion==='soap-open'){state.motion='soap-pour';state.soapAnim=0;}
      else{state.motion=null;if(motion==='soap-close')say(state,'Đã thêm chất giặt và đóng ngăn. Chọn chương trình rồi chạy thử nhé.');}
    }
  }else if(motion==='soap-pour'){
    state.soapAnim=Math.min(1,(state.soapAnim||0)+dt/1.4);
    state.soapLvl=clamp((state.soapAnim-.35)/.45);
    if(state.soapAnim>=1){state.soapLvl=1;state.soapAnim=null;state.motion='soap-close';state.drawerT=0;}
  }
  return !!state.motion||state.run&&!state.paused;
}
export function laundryMachineSummary(state){
  const program=LAUNDRY_SIM_PROGRAMS[state.prog],phase=laundryMachinePhaseAt(program,state.tau);
  const labels={fill:'Đang cấp nước',wash:'Đang giặt',drain:'Đang xả nước',rinse:'Đang giũ',spin:'Đang vắt'};
  const moving=state.motion?.startsWith('unload')?'Đang lấy đồ':state.motion?.startsWith('load')?'Đang cho đồ':state.motion?.startsWith('soap')?'Đang thêm chất giặt':'Đang thao tác';
  const ready=state.laundry==='drum'&&(state.prog===2||state.soapLvl>0)&&!state.door&&!state.drawer;
  return {
    label:state.run?(state.paused?'Đã tạm dừng':labels[phase]):state.motion?moving:state.done?'Mẻ giặt đã xong':state.clean?'Đồ đã về giỏ':ready?'Sẵn sàng chạy thử':state.laundry==='drum'?'Chuẩn bị trước khi chạy':'Cho đồ để bắt đầu',
    phase:state.run?phase:state.clean?'done':'prepare',
    seconds:Math.max(0,Math.ceil(program.T-state.tau)),
    progress:state.done||state.clean?1:state.run?state.tau/program.T:0,
    step:state.clean?(state.laundry==='basket'?4:3):state.run?2:state.laundry==='drum'?(state.soapLvl>0&&!state.motion||state.prog===2?2:1):0,
  };
}
