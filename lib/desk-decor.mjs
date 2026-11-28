export const DESK_DECOR_PALETTES = [
 {id:'oat',title:'Kem & gỗ',wall:'#f4eadb',side:'#e4d4bf',accent:'#bd7958',leaf:'#729179'},
 {id:'sage',title:'Xanh lá dịu',wall:'#e4ebdf',side:'#c4d2bd',accent:'#47745b',leaf:'#60846a'},
 {id:'blue',title:'Xanh trong',wall:'#e1ebf7',side:'#bdcee6',accent:'#345bdd',leaf:'#638974'},
 {id:'lilac',title:'Tím & hồng',wall:'#eee5fa',side:'#d8c9eb',accent:'#9a6cb7',leaf:'#77937b'},
 {id:'clay',title:'Cam đất',wall:'#f2e2d8',side:'#dfc3ae',accent:'#b46d49',leaf:'#78886b'},
 {id:'ink',title:'Xám trầm',wall:'#43444e',side:'#30323b',accent:'#e3b976',leaf:'#7c9f87'},
];
export const DESK_DECOR_SURFACES=[{id:'wood',title:'Gỗ ấm',color:'#c99c77'},{id:'white',title:'Trắng kem',color:'#f6f2e9'},{id:'ink',title:'Gỗ sẫm',color:'#55515b'}];
export const DESK_DECOR_LIGHTS=[{id:'day',title:'Ban ngày',note:'Đón sáng từ cửa sổ, màu sắc trong trẻo.'},{id:'warm',title:'Đèn ấm',note:'Một quầng sáng nhỏ cho góc bàn ấm áp.'},{id:'soft',title:'Ánh dịu',note:'Nền sáng nhẹ, một chút sắc tím cho buổi tối.'}];
export const DESK_DECOR_LAYOUTS=[{id:'left',title:'Cụm bên trái'},{id:'center',title:'Thoáng hai bên'},{id:'right',title:'Cụm bên phải'}];
export const DESK_DECOR_SETTINGS=[{id:'window',title:'Cạnh cửa sổ'},{id:'wall',title:'Sát tường'},{id:'corner',title:'Góc phòng'}];
export const DESK_DECOR_ACCENTS=[{id:'lamp',title:'Đèn bàn'},{id:'plant',title:'Cây nhỏ'},{id:'frame',title:'Ảnh kỷ niệm'},{id:'books',title:'Sách & sổ'},{id:'tray',title:'Khay đồ nhỏ'}];
export const DESK_DECOR_CONDITIONS=[
 {id:'small',title:'Mặt bàn nhỏ',note:'Gom decor vào một cụm ở cạnh bàn. Thử bớt món trước khi thêm kệ hay hộp mới.'},
 {id:'rental',title:'Không khoan tường',note:'Dùng khung để bàn và đồ đặt rời. Hỏi chủ nhà trước khi dán hoặc khoan; bản phối không cần thay kết cấu phòng.'},
 {id:'shared',title:'Bàn dùng chung',note:'Gom đồ riêng trong khay dễ nhấc. Thống nhất phần bày cố định với người dùng cùng trước khi đổi chỗ.'},
 {id:'lowlight',title:'Ít sáng tự nhiên',note:'Thử đèn đang có và màu sáng trên một món nhỏ. Nếu thêm cây, chọn theo ánh sáng thực tế và cách chăm của loại cây đó.'},
];
export const DESK_DECOR_STYLES=[
 {id:'warm',title:'Gỗ ấm',note:'Kem, gỗ và chút sáng vàng.',palette:'oat',surface:'wood',lighting:'warm',layout:'right',setting:'wall',accents:['lamp','frame','books']},
 {id:'airy',title:'Gọn & sáng',note:'Nền sáng, một điểm xanh.',palette:'blue',surface:'white',lighting:'day',layout:'center',setting:'window',accents:['lamp','plant']},
 {id:'green',title:'Chút xanh',note:'Màu lá bên khung cửa.',palette:'sage',surface:'wood',lighting:'day',layout:'left',setting:'window',accents:['plant','books','tray']},
 {id:'pastel',title:'Mềm pastel',note:'Tím nhạt, ảnh nhỏ và sổ tay.',palette:'lilac',surface:'white',lighting:'soft',layout:'right',setting:'corner',accents:['lamp','frame','books']},
 {id:'dark',title:'Đậm cá tính',note:'Gỗ sẫm, điểm sáng ấm.',palette:'ink',surface:'ink',lighting:'warm',layout:'left',setting:'wall',accents:['lamp','frame','tray']},
 {id:'retro',title:'Góc hoài niệm',note:'Cam đất và những món quen.',palette:'clay',surface:'wood',lighting:'warm',layout:'right',setting:'corner',accents:['lamp','frame','books','plant']},
];
const copy=d=>({...d,accents:[...d.accents],...(d.conditions?{conditions:[...d.conditions]}:{}),...(d.owned?{owned:[...d.owned]}:{})});
export function emptyDeskDecor(){const s=DESK_DECOR_STYLES[0];return {version:1,draft:{style:s.id,palette:s.palette,surface:s.surface,lighting:s.lighting,layout:s.layout,setting:s.setting,accents:[...s.accents],conditions:[],owned:[],name:'',note:''},saved:null,savedAt:0,updatedAt:0};}
const obj=v=>!!v&&typeof v==='object'&&!Array.isArray(v),text=(v,max)=>typeof v==='string'&&v.length<=max;
const has=(list,id)=>list.some(row=>row.id===id);
const selections=(v,list)=>Array.isArray(v)&&v.length<=list.length&&new Set(v).size===v.length&&v.every(id=>has(list,id));
export function validDeskDecorDesign(d){
 return obj(d)&&Object.keys(d).every(k=>['style','palette','surface','lighting','layout','setting','accents','conditions','owned','name','note'].includes(k))&&has(DESK_DECOR_STYLES,d.style)&&has(DESK_DECOR_PALETTES,d.palette)&&has(DESK_DECOR_SURFACES,d.surface)&&has(DESK_DECOR_LIGHTS,d.lighting)&&has(DESK_DECOR_LAYOUTS,d.layout)&&has(DESK_DECOR_SETTINGS,d.setting)&&Array.isArray(d.accents)&&d.accents.length<=5&&new Set(d.accents).size===d.accents.length&&d.accents.every(id=>has(DESK_DECOR_ACCENTS,id))&&(d.conditions===undefined||selections(d.conditions,DESK_DECOR_CONDITIONS))&&(d.owned===undefined||selections(d.owned,DESK_DECOR_ACCENTS))&&text(d.name,80)&&text(d.note,1000);
}
export function validDeskDecor(v){return obj(v)&&Object.keys(v).length===5&&v.version===1&&validDeskDecorDesign(v.draft)&&(v.saved===null||validDeskDecorDesign(v.saved))&&Number.isSafeInteger(v.savedAt)&&v.savedAt>=0&&(v.saved!==null||v.savedAt===0)&&Number.isSafeInteger(v.updatedAt)&&v.updatedAt>=0;}
export function reduceDeskDecor(state,action,at=Date.now()){
 if(!validDeskDecor(state))throw new Error('Bản decor chưa đọc được. Hãy giữ bản gốc.');
 let draft=copy(state.draft),saved=state.saved?copy(state.saved):null,savedAt=state.savedAt;
 if(action.type==='preset'){
  const s=DESK_DECOR_STYLES.find(s=>s.id===action.id);if(!s)throw new Error('Phong cách này không còn trong thư viện.');
  draft={...draft,style:s.id,palette:s.palette,surface:s.surface,lighting:s.lighting,layout:s.layout,setting:s.setting,accents:[...s.accents]};
 }else if(action.type==='patch')draft={...draft,...action.patch};
 else if(action.type==='save'){saved=copy(draft);savedAt=Math.max(state.updatedAt,at);}
 else if(action.type==='restore'&&saved)draft=copy(saved);
 else throw new Error('Chưa thể thay đổi bản decor này.');
 if(!validDeskDecorDesign(draft))throw new Error('Lựa chọn chưa hợp lệ. Bản decor trước vẫn được giữ.');
 const next={version:1,draft:copy(draft),saved,savedAt,updatedAt:Math.max(state.updatedAt,at)};
 if(!validDeskDecor(next))throw new Error('Lựa chọn chưa hợp lệ. Bản decor trước vẫn được giữ.');
 return next;
}
const snapshot=d=>[d.style,d.palette,d.surface,d.lighting,d.layout,d.setting,[...d.accents].sort(),d.name,d.note,[...(d.conditions||[])].sort(),[...(d.owned||[])].sort()];
export const deskDecorChanged=s=>!s.saved||JSON.stringify(snapshot(s.draft))!==JSON.stringify(snapshot(s.saved));
export const deskDecorTitle=d=>d.name.trim()||'Góc bàn · '+(DESK_DECOR_STYLES.find(s=>s.id===d.style)?.title||'Của mình');
export function deskDecorDescription(d){return [DESK_DECOR_STYLES.find(s=>s.id===d.style)?.title,DESK_DECOR_PALETTES.find(p=>p.id===d.palette)?.title,DESK_DECOR_SURFACES.find(s=>s.id===d.surface)?.title,DESK_DECOR_LIGHTS.find(l=>l.id===d.lighting)?.title,DESK_DECOR_SETTINGS.find(s=>s.id===d.setting)?.title,DESK_DECOR_LAYOUTS.find(l=>l.id===d.layout)?.title,d.accents.map(id=>DESK_DECOR_ACCENTS.find(a=>a.id===id)?.title).join(', '),(d.conditions||[]).map(id=>DESK_DECOR_CONDITIONS.find(c=>c.id===id)?.title).join(' · '),(d.owned||[]).filter(id=>d.accents.includes(id)).length?'Đã có: '+d.accents.filter(id=>(d.owned||[]).includes(id)).map(id=>DESK_DECOR_ACCENTS.find(a=>a.id===id)?.title).join(', '):'',d.note].filter(Boolean).join('\n');}

/** Practical suggestions follow explicit visual choices; they do not infer measurements or ownership.
 * @param {import('./desk-decor-types').DeskDecorDesign} d
 */
export function deskDecorPlan(d){
 const palette=DESK_DECOR_PALETTES.find(p=>p.id===d.palette),surface=DESK_DECOR_SURFACES.find(s=>s.id===d.surface),owned=d.owned||[],conditions=d.conditions||[];
 const side=d.layout==='left'?'trái':d.layout==='right'?'phải':'';
 const points=[
  {id:'color',title:'Lấy món đang có làm nền',text:`Giữ mặt bàn ${surface.title.toLowerCase()} làm nền. Thử bảng ${palette.title.toLowerCase()} trên sổ, khay hoặc khung ảnh nhỏ trước khi đổi đồ lớn.`},
  {id:'arrange',title:side?'Gom một cụm bên '+side:'Giữ phần giữa thoáng',text:side?`Thử gom các món decor về bên ${side}, chừa phần mặt bàn còn lại để dùng thật. Nhìn từ cửa phòng rồi bớt món nào khiến góc bàn bị rối.`:'Để món thường dùng ở giữa, bày ít món thấp ở hai bên. Thử đặt rồi nhìn lại từ cửa phòng trước khi chốt vị trí.'},
  {id:'light',title:'Thử bầu không khí bằng ánh sáng',text:d.lighting==='day'?(d.setting==='window'?'Quan sát góc bàn lúc có nắng và khi kéo rèm. Đổi chỗ các món nếu ánh sáng phản chiếu lên màn hình.':'Thử ánh sáng sẵn có ở góc bàn. Nếu chưa đủ để nhìn rõ, dùng thêm đèn phù hợp trước khi thêm ánh trang trí.'):d.lighting==='warm'?(d.accents.includes('lamp')?'Nếu có đèn phù hợp, thử đặt ở cạnh cụm decor để tạo một vùng sáng ấm. Giữ mặt bàn đủ sáng để dùng và để dây gọn, không vướng.':'Bản phối đang chọn ánh ấm nhưng chưa bày đèn bàn. Thử ánh sáng phòng sẵn có; thêm đèn trong Đồ bày nếu bạn muốn xem cách phối.'): 'Thử một vùng ánh sáng dịu làm nền cho góc bàn. Quan sát màu đồ trong phòng thật; giữ ánh sáng cần dùng trên mặt bàn.'},
 ];
 return {points,notes:conditions.map(id=>DESK_DECOR_CONDITIONS.find(c=>c.id===id)).filter(c=>c!==undefined),items:d.accents.map(id=>({id,title:DESK_DECOR_ACCENTS.find(a=>a.id===id).title,owned:owned.includes(id)}))};
}
export function deskDecorExport(d){
 const plan=deskDecorPlan(d);
 return [deskDecorTitle(d),'BẢN PHỐI BÀN LÀM VIỆC · TÔI TỰ LẬP',deskDecorDescription(d),'ĐỒ SẼ BÀY',...plan.items.map(i=>'- '+i.title+' · '+(i.owned?'Đã có':'Chưa ghi sẵn có')),...(!plan.items.length?['Chưa chọn đồ trang trí; có thể bắt đầu bằng mặt bàn thoáng.']:[]),'CÁCH THỬ Ở GÓC THẬT',...plan.points.map((p,i)=>(i+1)+'. '+p.title+'\n'+p.text),...(plan.notes.length?['ĐIỀU CẦN LƯU Ý',...plan.notes.map(n=>n.title+': '+n.note)]:[]),'Phối cảnh gợi cảm hứng, không mô phỏng đúng kích thước phòng. Đo và thử vị trí với đồ thật trước khi thêm món mới.'].join('\n\n');
}
