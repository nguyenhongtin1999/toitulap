// Một người vẽ bằng điểm ảnh, đứng thẳng, nền trong suốt: đủ đầu, tóc, tay, áo, quần, giày để thử phần đọc ảnh mà không cần ảnh thật.
const rgb=hex=>[1,3,5].map(at=>parseInt(hex.slice(at,at+2),16));
/**
 * @param {number} width @param {number} height
 * @param {{top?:string,bottom?:string,shoes?:string,layer?:string,short?:boolean,dress?:boolean,bare?:boolean,strap?:boolean,skin?:string,hair?:string,ground?:string,crop?:number}} look `crop` là phần thân thấy được tính từ đỉnh đầu (1 là trọn người)
 */
export function figure(width,height,{top='#fafafa',bottom='#4d6f9b',shoes='#23262d',layer='',short=true,dress=false,bare=false,strap=false,skin='#d9a27e',hair='#241c18',ground='',crop=1}={}){
 const data=new Uint8ClampedArray(width*height*4),tall=height*(crop<1?.96:.9)/crop,head=tall/7.4,x0=width/2,y0=height*.04,put=(x,y,hex,shade=1)=>{const i=(y*width+x)*4;rgb(hex).forEach((value,at)=>{data[i+at]=Math.max(0,Math.min(255,value*shade));});data[i+3]=255;};
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  if(ground)put(x,y,ground);
  const u=(x+.5-x0)/head,v=(y+.5-y0)/head,side=Math.abs(u),fold=1-.12*(Math.floor((u+v*.3)*5)%2);
  if(v<0)continue;
  // Đầu: mặt là hình bầu dục, tóc trùm phía trên.
  if(v<1.02){const face=(u/.36)**2+((v-.58)/.46)**2;if((u/.45)**2+((v-.46)/.48)**2<=1){put(x,y,v<.26||face>1?hair:skin);continue;}}
  if(v>=.95&&v<1.2&&side<.17){put(x,y,skin);continue;}
  const body=dress&&v>2.4?.72+(v-2.4)*.16:.72;
  if(v>=1.16&&v<(dress?5:3.45)&&side<body-(v<1.3?(1.3-v)*1.6:0)){put(x,y,layer&&side>.3?layer:strap&&Math.abs(u-(v-1.2)*.42+.45)<.07?'#23262d':top,fold);continue;}
  // Tay: tay ngắn thì từ khuỷu trở xuống là da.
  if(v>=1.24&&v<4.15&&side>=.7&&side<.98){const sleeve=short?2.05:3.8;put(x,y,v<sleeve?layer||top:skin,v<sleeve?fold:1);continue;}
  if(v>=(dress?5:3.45)&&v<7.05&&side>.05&&side<.52){const cloth=!dress&&(!bare||v<4.4);put(x,y,cloth?bottom:skin,cloth?fold:1);continue;}
  if(v>=7.05&&v<7.4&&side>.02&&side<.56)put(x,y,shoes);
 }
 return {data,width,height};
}
