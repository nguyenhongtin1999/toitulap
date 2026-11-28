/* Colorfigures / April Zhu, MIT. Native clamshell suitcase for Tôi Tự Lập.
 * Full notice: vendor/colorfigures-LICENSE.txt. Dimensions are illustrative centimetres. */
import {normalizePackingCaseAppearance,packingCaseAppearanceKey,packingCaseColour,packingCasePrintSvg,packingCaseHasPrint} from './packing-case-appearance.mjs';
import {PACKING_CASE_COLOURS as CASE} from './packing-visuals.mjs';
import {PACKING_SHELL_FLUTES,packingShellHeight} from './packing-case-shell.mjs';
import {createColorfiguresIsometric} from './colorfigures-isometric.mjs';
import {packingFigureView} from './packing-figure-state.mjs';
import {packingItemShape,packingPictureLayout,packingTransferPosition,packingCaseTransform,PACKING_TRANSFER_SOURCE} from './packing-figure-layout.mjs';
const WIDTH=36,LENGTH=49,HINGE=13,DEPTH=11,FLOOR=4.4;
const LINING={l:CASE.liningFloor,m:CASE.lining,d:'#9da99f'};
const HARDWARE={l:'#c6cecb',m:'#a4afac',d:'#828f8b'},WHEEL={l:'#565d5e',m:'#414a4b',d:'#333e40'};
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ease=t=>t*t*(3-2*t);
const source=PACKING_TRANSFER_SOURCE;
const world=createColorfiguresIsometric();
const colourLine=(g,points,width,colour)=>g.line(points,width).replace('stroke="#343632"',`stroke="${colour}"`);

/** One recognisable object, drawn at its own real proportions in a local coordinate frame. */
function objectArt(item,transform,selected=false){
  const g=createColorfiguresIsometric({transform}),{pd,shape,line,ink,fill,xy,ellipse,rounded,roundBox,loft,silhouette,material,box}=g;
  const kind=item.kind,size=packingItemShape(kind);let s='';
  const rect=(z,x0,y0,x1,y1,r=1)=>xy(z,rounded(x0,y0,x1,y1,r));
  const ring=(y,z,r)=>ellipse(0,z,r,r,28).map(([x,h])=>[x,y,h]);
  const tube=(y0,y1,z,r,m)=>{const a=ring(y0,z,r),b=ring(y1,z,r);return loft(a,b,m)+shape(b,m.m,.6)+silhouette([...a,...b],.85);};
  // Soft garments have thin, uneven edges and separate seams rather than a box silhouette.
  // Edge normals also work for the concave leg openings of the briefs.
  const softSides=(a,b,m)=>{
    let art='';for(let i=0;i<a.length;i++){const j=(i+1)%a.length,n=g.cross(g.sub(a[j],a[i]),g.sub(b[i],a[i]));if(g.vis(n))art+=g.face([a[i],a[j],b[j],b[i]],g.tone(n,m));}return art;
  };
  const fabric=(profile,z0,z1,colour)=>{
    const m=material(colour),a=xy(z0,profile),b=profile.map(([x,y],i)=>[x,y,z1-.035*(1-Math.cos(i*.83))]);let art=softSides(a,b,m);
    if(g.vis([0,0,1]))art+=shape(b,g.tone([0,0,1],m),.65).replace('stroke="#343632"','stroke="#817d72"');
    return art;
  };
  const curve=(points,colour,width=.55)=>{
    const q=points.map(p=>g.P(p).map(v=>v.toFixed(3)).join(' '));
    return ink('M'+q[0]+'C'+q.slice(1).join(' '),width).replace('stroke="#343632"',`stroke="${colour}"`);
  };
  const clothShade=(points,colour)=>{
    const q=points.map(p=>g.P(p).map(v=>v.toFixed(3)).join(' '));
    return fill('M'+q[0]+'C'+q.slice(1,4).join(' ')+'C'+q.slice(4).join(' ')+'Z',colour,'fill-opacity=".48"');
  };
  const soften=profile=>{
    let p=profile;for(let pass=0;pass<2;pass++)p=p.flatMap((a,i)=>{const b=p[(i+1)%p.length];return [[a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75]];});return p;
  };
  const fold=(points,light,dark)=>curve(points,dark,.7)+curve(points.map(([x,y,z])=>[x,y+.18,z+.01]),light,.65);
  const weave=(x,y,z,colour,dx=1.6,dy=1.5)=>{
    let art='';for(let row=0;row<3;row++)for(let col=0;col<4;col++){
      const u=x+col*dx+(row%2)*.18,v=y+row*dy;
      art+=colourLine(g,[[u,v,z],[u+.45,v+.09,z]],.27,colour)+colourLine(g,[[u+.22,v-.15,z],[u+.2,v+.23,z]],.22,colour);
    }return art;
  };
  const softRect=(x0,y0,x1,y1,r=1)=>rounded(x0,y0,x1,y1,r).map(([x,y],i)=>[x+.06*Math.sin(i*.8),y+.05*Math.cos(i*.71)]);
  if(selected)s+=shape(rect(-.03,-size.w/2-.65,-size.d/2-.65,size.w/2+.65,size.d/2+.65,1.4),'#f2d98a',.5);
  if(kind==='underwear'){
    const profile=[[-5.35,-4.1],[-3.3,-4.35],[0,-4.25],[3.3,-4.35],[5.35,-4.1],[5.1,-1.5],[4.1,-1.25],[3.2,-.6],[2.3,.8],[1.45,2.9],[1.15,4.2],[-1.15,4.2],[-1.45,2.9],[-2.3,.8],[-3.2,-.6],[-4.1,-1.25],[-5.1,-1.5]];
    s+=fabric(profile,.1,.82,'#eee4d1');
    s+=curve([[-5.1,-3.1,.85],[-1.6,-3.4,.85],[1.6,-3.4,.85],[5.1,-3.1,.85]],'#b5a88f',.65);
    s+=curve([[-4.8,-1.6,.87],[-2.4,-.9,.87],[-1.8,1.9,.87],[-1,3.9,.87]],'#b5a88f',.5)+curve([[4.8,-1.6,.87],[2.4,-.9,.87],[1.8,1.9,.87],[1,3.9,.87]],'#b5a88f',.5);
    for(let x=-4.5;x<=4.5;x+=.6)s+=colourLine(g,[[x,-3.9,.87],[x,-3.45,.87]],.35,'#d1c3aa');
    s+=fold([[-2,-2.4,.9],[-1.7,-1.2,.9],[-.9,-.3,.9],[-.7,1.1,.9]],'#fbf4e4','#d4c6af')+weave(-1.2,-2.5,.92,'#d4c7b0',.55,.6);
  }else if(kind==='trousers'){
    s+=fabric(softRect(-6.8,-9.8,6.8,9.8,1),.1,.75,'#7893a5');
    for(const x of [-3.45,3.45]){
      s+=fabric(softRect(x-3.15,-8.5,x+3.15,9.6,.85),.7,1.65,'#96adba');
      s+=curve([[x-2.65,-5,1.72],[x-2.4,-1,1.72],[x-2.9,5,1.72],[x-2.45,8.6,1.72]],'#637f91',.5);
      s+=curve([[x-2.7,8.35,1.74],[x-1,8.1,1.74],[x+1,8.6,1.74],[x+2.6,8.3,1.74]],'#d2c39b',.6);
      s+=fold([[x-1.9,2.7,1.75],[x-.4,3.5,1.75],[x+1.4,2,1.75],[x+2.5,2.5,1.75]],'#bdd0d6','#7794a6');
      s+=weave(x-1.4,-3.1,1.76,'#b6c7cb',.68,1.25);
    }
    s+=fabric(softRect(-6.75,-9.65,6.75,-6.8,.4),1.6,1.9,'#8ca5b4');
    s+=colourLine(g,[[-6,-8.6,1.97],[6,-8.6,1.97]],.42,'#cdbf98')+shape(xy(1.98,ellipse(.7,-7.9,.3,.3)),'#c6b58e',.28);
    s+=curve([[-5.7,-6.8,1.77],[-5,-4.2,1.77],[-2.4,-5.3,1.77],[-1.6,-6.8,1.77]],'#d0c39f',.55)+curve([[5.7,-6.8,1.77],[5,-4.2,1.77],[2.4,-5.3,1.77],[1.6,-6.8,1.77]],'#d0c39f',.55);
    s+=curve([[.4,-6.7,1.95],[.4,-5.7,1.88],[1,-4.4,1.77],[0,-3.7,1.77]],'#637f91',.5);
  }else if(kind==='sleepwear'){
    s+=fabric(softRect(-7.7,-9.2,7.7,9.2,1.25),.1,.8,'#c3ccda');
    s+=curve([[-6.6,8,.87],[-2,7.7,.87],[2,8.4,.87],[6.6,8,.87]],'#eef0e4',.7);
    s+=fabric(softRect(-7.35,-8.7,7.35,7.8,1.5),.85,2.23,'#aabed2');
    s+=shape(xy(2.3,[[-2.7,-8.4],[0,-7.4],[2.7,-8.4],[1.8,-5.4],[0,-4.6],[-1.8,-5.4]]),'#dfe6e5',.35);
    s+=curve([[-2.7,-8.2,2.33],[-3.2,-6.9,2.33],[-1.2,-5.1,2.33],[0,-4.6,2.33]],'#f3f0e0',.9)+curve([[2.7,-8.2,2.33],[3.2,-6.9,2.33],[1.2,-5.1,2.33],[0,-4.6,2.33]],'#f3f0e0',.9);
    s+=curve([[0,-4.5,2.33],[-.2,-.7,2.33],[.2,3.5,2.33],[0,7,2.33]],'#dce4e3',.9);
    for(const y of [-2.5,.5,3.5])s+=shape(xy(2.38,ellipse(.45,y,.23,.23)),'#f8f3df',.25);
    s+=fold([[-6.1,-5,2.35],[-3.7,-3,2.35],[-5.5,-.2,2.35],[-4.5,2,2.35]],'#d2dde2','#8fa8c1');
    s+=curve([[-6.3,6.7,2.35],[-2,6.4,2.35],[2,7.2,2.35],[6.3,6.6,2.35]],'#f3f0e0',.7)+weave(1.8,-1.2,2.4,'#c8d5de',.8,1.8);
    s+=curve([[2.5,-3.7,2.36],[2.4,-.5,2.36],[5,-.2,2.36],[5.2,-3.5,2.36]],'#edf0e5',.6)+curve([[2.4,-3.7,2.36],[3.3,-3.5,2.36],[4.3,-3.9,2.36],[5.2,-3.5,2.36]],'#edf0e5',.6);
    s+=clothShade([[-6,-4,2.32],[-4.7,-2.7,2.32],[-5.5,0,2.32],[-4.7,1.9,2.32],[-5.7,.2,2.32],[-5.2,-2,2.32],[-6,-4,2.32]],'#7f9dbb');
  }else if(kind==='laundrybag'){
    const profile=[[-5.8,-6.3],[-4.5,-7.2],[-2.8,-6.8],[0,-7.1],[2.9,-6.7],[4.5,-7.2],[5.8,-6.2],[6.2,-2],[6.1,4.9],[5.2,6.8],[1.5,7.2],[-3.5,7.1],[-5.9,6],[-6.2,1]];
    s+=fabric(profile,.1,1.05,'#d3d1b8');
    s+=curve([[-5.5,-5.4,1.13],[-2.3,-4.9,1.13],[2.3,-5.8,1.13],[5.5,-5.3,1.13]],'#9fa286',.75);
    s+=curve([[-3.9,-5.5,1.17],[-6,-7.4,1.17],[-2.4,-7.6,1.17],[-2.2,-5.4,1.17]],'#f5f0d7',1.2)+curve([[-2.2,-5.4,1.17],[-.9,-7.4,1.17],[.4,-6.3,1.17],[1.2,-7.1,1.17]],'#f5f0d7',1.2);
    for(const x of [-4,-1.8,1.5,4])s+=fold([[x,-4.9,1.16],[x-.5,-3.9,1.16],[x+.3,-2.4,1.16],[x+.1,-1.4,1.16]],'#e8e5cc','#b5b89a');
    s+=fold([[3.5,-.4,1.18],[1.5,1,1.18],[4,3.2,1.18],[3.4,5.8,1.18]],'#e8e5cc','#b5b89a')+weave(-3.6,.7,1.2,'#bdbea2',1.8,1.7);
  }else if(kind==='dental'){
    s+=roundBox(-5.4,-6.6,0,-4.2,6.6,.8,.5,material('#8eafb0'),.6)+roundBox(-5.7,-6.7,.8,-3.9,-3.7,1.7,.5,material('#eeeade'),.6);
    for(let y=-6.1;y<-4;y+=.6)s+=colourLine(g,[[-5.3,y,1.75],[-4.3,y,1.75]],.6,'#a6bab2');
    const m=material('#eeeadd'),cross=(y,rx,rz)=>ellipse(1.5,1,rx,rz,28).map(([x,z])=>[x,y,z]),a=cross(-6.2,2.8,.22),b=cross(-4.8,2.9,.85),c=cross(3.8,1.45,.65);
    s+=loft(a,b,m)+loft(b,c,m)+shape(c,m.m,.45)+silhouette([...a,...b,...c],.8);
    s+=colourLine(g,[[-1,-6.1,1.25],[4,-6.1,1.25]],.7,'#bbbdae');
    for(let x=-.7;x<4;x+=.7)s+=colourLine(g,[[x,-6.25,1.25],[x,-5.85,1.3]],.3,'#b8bbaa');
    s+=shape([[-.4,-3.8,1.66],[3.7,-3.8,1.66],[2.9,1.6,1.55],[.1,1.6,1.55]],'#89b1a1',.35)+colourLine(g,[[.5,-2.4,1.75],[2.6,-2.4,1.75]],.65,'#e6eadc');
    s+=roundBox(.1,3.8,.25,2.9,6.5,2.05,.6,material('#b5c7c4'),.6);
  }else if(item.demo===true&&item.practiceRoll===true&&kind==='clothes'){
    const m=material('#caa28b'),ring=x=>ellipse(0,3.4,3.4,3.4,36).map(([y,z])=>[x,y,z]),a=ring(-9),b=ring(9);
    s+=loft(a,b,m)+shape(a,m.d,.55)+shape(b,m.l,.55)+silhouette([...a,...b],.7);
    for(const x of [-9.03,9.03]){const points=[];for(let k=0;k<=60;k++){const t=k/60*Math.PI*4,r=.3+k/60*2.85;points.push([x,Math.cos(t)*r,3.4+Math.sin(t)*r]);}s+=colourLine(g,points,.4,'#efcdb7');}
  }else if(kind==='clothes'||kind==='jacket'){
    const jacket=kind==='jacket',top=jacket?2.55:1.42,base=jacket?1:.6,colour=jacket?'#9aaeb8':'#d7ab96',light=jacket?'#bfced0':'#efcdb7',dark=jacket?'#7c95a2':'#ba8e7a';
    const yScale=jacket?1.12:1,profile=soften([[-10,-6.9],[-9.7,-8.2],[-7.3,-8.55],[-3.7,-8.1],[0,-8.4],[3.7,-8.1],[7.4,-8.55],[9.85,-7.3],[10.1,-2],[9.7,2.2],[10,6.7],[8.7,8.4],[3,8.25],[-1,8.55],[-7.8,8.3],[-9.8,7.1],[-9.9,1]].map(([x,y])=>[x,y*yScale]));
    s+=fabric(softRect(-10.35,jacket?-9.8:-8.8,10.35,jacket?9.8:8.8,1.45),.15,base,jacket?'#879ea9':'#be927e')+fabric(profile,base,top,colour);
    const back=jacket?-9.3:-8.3;
    if(jacket){
      s+=shape(xy(top+.05,[[-2.9,back],[0,back+.7],[2.9,back],[2.6,back+2.7],[0,back+3.7],[-2.6,back+2.7]]),'#ced8d4',.5);
      s+=curve([[0,back+3.4,top+.09],[-.2,-2,top+.09],[.1,3,top+.09],[0,8.8,top+.09]],'#637d88',1.1);
      s+=shape(rect(top+.13,-.5,back+4,.5,back+5.4,.2),'#cfcec0',.35);
      for(const x of [-6.5,6.5])s+=curve([[x-1.3,2.3,top+.08],[x-.3,1.7,top+.08],[x+.6,.8,top+.08],[x+1.3,.5,top+.08]],'#dce2d7',.7);
    }else{
      s+=shape(xy(top+.03,[[-3.6,back],[-3.25,back+1.2],[-2.3,back+2.4],[0,back+2.9],[2.3,back+2.4],[3.25,back+1.2],[3.6,back]]),'#a17c6b',0);
      s+=curve([[-3.35,back+.25,top+.08],[-2.8,back+3.5,top+.08],[2.8,back+3.5,top+.08],[3.35,back+.25,top+.08]],light,1.6);
      s+=curve([[-3.55,back+.1,top+.09],[-2.9,back+3.9,top+.09],[2.9,back+3.9,top+.09],[3.55,back+.1,top+.09]],dark,.45);
    }
    for(const sign of [-1,1]){
      s+=clothShade([[sign*9,back+2.9,top+.02],[sign*6.2,back+4,top+.02],[sign*7.4,1,top+.02],[sign*6.9,3.8,top+.02],[sign*8.2,1,top+.02],[sign*7,back+4,top+.02],[sign*9,back+2.9,top+.02]],dark);
      s+=curve([[sign*9.3,back+2.6,top+.07],[sign*6.8,back+4.1,top+.07],[sign*7.8,.5,top+.07],[sign*6.9,3.8,top+.07]],dark,.6);
      s+=fold([[sign*8.7,4.5,top+.08],[sign*6.3,3,top+.08],[sign*5.1,4.7,top+.08],[sign*3.7,4,top+.08]],light,dark);
    }
    s+=curve([[-8.9,jacket?8.4:7.25,top+.08],[-3,6.8,top+.08],[3,8.2,top+.08],[8.9,jacket?8.4:7.25,top+.08]],light,.7);
    s+=fold([[-4.8,-1.8,top+.09],[-2.5,-.8,top+.09],[-1,2,top+.09],[1.3,1.5,top+.09]],light,dark)+weave(2,-2.7,top+.1,jacket?'#bdccd0':'#e9c3ac',1.25,1.7);
  }else if(kind==='phone'){
    s+=roundBox(-3.45,-6.95,0,3.45,6.95,.7,.85,material('#626d70'),.9);
    s+=shape(rect(.74,-3.06,-6.48,3.06,6.48,.6),'#263c46',.55);
    s+=shape(rect(.76,-2.7,-5.75,2.7,5.85,.35),'#bad3d4',0);
    s+=shape(rect(.8,-1.2,-6.15,1.2,-5.9,.08),'#263c46',0);
    s+=colourLine(g,[[-2.3,-4.6,.82],[2.2,1.9,.82]],1.1,'#e5eeee');
    s+=colourLine(g,[[-.9,6.03,.82],[.9,6.03,.82]],.75,'#dce7e5');
  }else if(kind==='laptop'){
    s+=roundBox(-10.9,-14.9,0,10.9,14.9,1.1,.9,material('#b7c3c3'),1);
    s+=shape(rect(1.22,-10.6,-14.5,10.6,14.5,.65),'#dbe1db',.55);
    s+=line([[-9.6,-14.4,1.28],[9.6,-14.4,1.28]],.9);
    s+=shape(xy(1.3,ellipse(0,0,1.4,1.4)),'#b6c1bd',0);
    s+=colourLine(g,[[-10,12.8,1.3],[-7,12.8,1.3]],.5,'#f3f6ed');
  }else if(kind==='documents'&&item.id==='work_access'){
    s+=roundBox(-4.4,-2.8,0,4.4,2.8,.65,.55,material('#dfdfd0'),.8);
    s+=shape(rect(.7,-4,-2.3,-1,2.2,.2),'#8aa4b5',.35)+shape(xy(.75,ellipse(-2.5,-.7,.65,.65)),'#e9e3d2',0);
    s+=shape(rect(.75,-3.4,.3,-1.6,1.6,.5),'#e9e3d2',0);
    for(const y of [-1.4,0,1.3])s+=colourLine(g,[[0,y,.75],[3.4,y,.75]],.6,'#8a9e98');
  }else if(kind==='documents'){
    s+=roundBox(-4.45,-6.45,0,4.45,6.45,.65,.55,material('#566f70'),.85);
    s+=line([[-3.7,-5.9,.7],[-3.7,5.9,.7]],.45);
    s+=shape(xy(.73,ellipse(.2,-.6,1.8,1.8)),'#dfcb8e',.5);
    s+=colourLine(g,[[-1.5,-.6,.75],[1.9,-.6,.75]],.5,'#687d6c');
    s+=colourLine(g,[[.2,-2.2,.75],[.2,1,.75]],.5,'#687d6c');
    s+=colourLine(g,[[-2.3,3.4,.75],[2.6,3.4,.75]],.8,'#dfcb8e');
  }else if(kind==='wallet'){
    s+=roundBox(-4.95,-4.45,0,4.95,4.45,1.35,.85,material('#bd8d65'),.9);
    s+=shape(rect(1.4,-4.3,-3.8,4.3,3.8,.55),'#d3ae85',.45);
    s+=shape(rect(1.43,2.1,-1.1,4.8,1.1,.3),'#b98e69',.55)+shape(xy(1.5,ellipse(3.2,0,.4,.4)),'#e5cd8a',.3);
    s+=colourLine(g,[[-3.9,-3.4,1.45],[-3.9,3.3,1.45],[1.5,3.3,1.45]],.4,'#ead1aa');
  }else if(kind==='keys'){
    s+=ink(pd(xy(.25,ellipse(-.4,-2.5,1.8,1.8))),1.7).replace('stroke="#343632"','stroke="#a6b6b2"');
    s+=shape(xy(.35,[[.3,-1.6],[1.1,-1.6],[1.1,2.5],[2.4,2.5],[2.4,3.6],[.3,3.6]]),'#d2b568',.65);
    s+=shape(xy(.48,ellipse(-.1,-.6,1.15,1.15)),'#dcc77d',.55);
    s+=shape(xy(.5,ellipse(-.1,-.6,.42,.42)),'#e7e7d8',.3);
    s+=shape(rect(.6,-2.7,-4,-.3,-2.2,.4),'#90a8ac',.5);
  }else if(kind==='charger'){
    s+=roundBox(-4.9,-4.3,0,-.25,.8,2.9,.65,material('#eeeade'),.8);
    s+=box(-4.1,-5,1.2,-3.5,-4.2,1.7,HARDWARE,.4)+box(-2.2,-5,1.2,-1.6,-4.2,1.7,HARDWARE,.4);
    const loop=xy(.8,ellipse(2.25,1.7,2.35,2.65));
    s+=ink(pd(loop),2.8).replace('stroke="#343632"','stroke="#e5e2d3"')+ink(pd(loop),.45);
    s+=roundBox(1.5,3.7,.2,3.2,4.8,1,.25,HARDWARE,.4);
  }else if(kind==='bottle'){
    const m=material('#87b1a6');s+=tube(-8.2,9.8,3.4,3.3,m);
    s+=loft(ring(-8.2,3.4,3.3),ring(-9.7,3.4,1.55),m);
    s+=tube(-11,-9.6,3.4,1.75,material('#e9dfc5'));
    s+=colourLine(g,[[2.1,-6,5.9],[2.1,6.3,5.9]],1,'#c9ded1');
    s+=line([[2.7,7.7,5],[2.7,8.5,5]],.4);
  }else if(kind==='umbrella'){
    s+=tube(-10.4,8.9,2.15,2.1,material('#8998b8'));
    s+=tube(-1,.4,2.15,2.18,material('#697895'));
    s+=line([[0,8.9,2.15],[0,11.1,2.15],[.8,12.1,2.15],[1.6,12.1,2.15],[2.1,11.1,2.15]],1.6);
    s+=colourLine(g,[[1.4,-8.5,3.6],[1.4,7.6,3.6]],.6,'#c7d0dd');
  }else if(kind==='book'){
    s+=roundBox(-6.9,-10.4,0,6.9,10.4,2.3,.55,material('#728eaa'),.9);
    s+=shape([[6.94,-9.6,.4],[6.94,9.6,.4],[6.94,9.6,1.8],[6.94,-9.6,1.8]],'#eee9d6',.35);
    s+=line([[-5.5,-10,2.35],[-5.5,10,2.35]],.65)+shape(rect(2.4,-3.8,-6.5,3.8,-1.6,.15),'#dcdccc',.4);
    s+=colourLine(g,[[-2.5,-4,2.42],[2.5,-4,2.42]],.5,'#778f9b');
  }else if(kind==='shoes'){
    for(const x of [-4.6,4.6]){
      const profile=soften([[x,-12.8],[x+2.8,-12],[x+3.55,-8],[x+3.35,-2],[x+2.8,3],[x+2.85,10.3],[x+1.8,12.6],[x-1.8,12.6],[x-2.85,10.3],[x-2.8,3],[x-3.35,-2],[x-3.55,-8],[x-2.8,-12]]),height=y=>2.7+(y+12)/24*3.3;
      const a=xy(.15,profile),b=xy(1.15,profile),c=profile.map(([u,v])=>[x+(u-x)*.91,v*.97,height(v)]);
      s+=softSides(a,b,material('#eeeade'))+shape(b,'#eeeade',.55)+softSides(b,c,material('#b9aaa0'))+shape(c,'#d2c3b3',.6)+silhouette([...a,...b,...c],.85);
      const tongue=rounded(x-1.9,-5,x+1.9,5.1,1).map(([u,v])=>[u,v,height(v)+.06]);s+=shape(tongue,'#c0b0a0',.4);
      const mouth=(rx,ry)=>ellipse(x,7.3,rx,ry).map(([u,v])=>[u,v,height(v)+.1]);
      s+=shape(mouth(2.05,3),'#e5ddcb',.5)+shape(mouth(1.55,2.35),'#65736e',.45)+shape(ellipse(x,7.9,1,1.5).map(([u,v])=>[u,v,height(v)+.12]),'#b9b9a9',0);
      for(const y of [-4,-1.7,.6,2.9]){s+=colourLine(g,[[x-1.7,y,height(y)+.15],[x+1.7,y+.5,height(y+.5)+.15]],1,'#f6f0df');for(const u of [x-1.8,x+1.8])s+=shape(xy(height(y)+.1,ellipse(u,y,.22,.22)),'#89968a',0);}
      s+=curve([[x-2.4,-8.5,height(-8.5)+.1],[x-1,-10,height(-10)+.1],[x+1,-10,height(-10)+.1],[x+2.4,-8.5,height(-8.5)+.1]],'#a29483',.5);
    }
  }else{
    const care=kind==='care'||kind==='kit',w=size.w/2,d=size.d/2,h=size.h,m=material(care?'#a8b6a0':'#ccb380');
    const a=rect(.3,-w+.7,-d+.6,w-.7,d-.6,2),belly=rect(h*.46,-w+.05,-d+.05,w-.05,d-.05,2.6),b=rect(h-.9,-w+.65,-d+.6,w-.65,d-.6,2.1),c=softRect(-w+1.2,-d+1,w-1.2,d-1,1.6);
    s+=loft(a,belly,m)+loft(belly,b,m)+loft(b,xy(h-.35,c),m)+fabric(c,h-.9,h-.35,care?'#bcc9b1':'#d7c296');
    s+=curve([[-w+1.4,0,h-.22],[-w/3,-.45,h-.22],[w/3,.45,h-.22],[w-1.4,0,h-.22]],care?'#768b79':'#9e875e',1.1);
    s+=curve([[-w+1.4,.22,h-.2],[-w/3,-.23,h-.2],[w/3,.67,h-.2],[w-1.4,.22,h-.2]],'#e6debd',.5);
    s+=shape(rect(h-.15,w-3.3,-.6,w-1.6,.6,.3),'#d7cfad',.4);
    s+=curve([[-w+1.9,-d+1.7,h-.24],[-w+2.6,-d+3,h-.24],[-w+1.5,-1.6,h-.24],[-w+2.2,-.7,h-.24]],care?'#9bac94':'#b4a075',.55);
    s+=weave(-2,1.2,h-.18,care?'#a1b399':'#bca77b',1.2,1.1);
    s+=curve([[w-.8,d-2.2,h-.9],[w-.2,d-1.8,h*.6],[w-.5,d-1.5,h*.5],[w-.3,d-1,h*.3]],care?'#80957e':'#a28b61',.6);
    if(care)s+=shape(rect(h-.17,-2.5,-d+1.8,2.5,-d+3.8,.4),'#ece6d4',.28)+colourLine(g,[[-1.5,-d+2.8,h-.14],[1.5,-d+2.8,h-.14]],.5,'#a5b69f');
  }
  return `<g data-pack-kind="${escape(kind)}"><title>${escape(item.title)}${item.quantity>1?' ×'+item.quantity:''}</title>${s}</g>`;
}

function createPackingScene(caseTransform=point=>point,appearance){
  const look=normalizePackingCaseAppearance(appearance),colour=packingCaseColour(look.colour),SHELL={l:colour.l,m:colour.m,d:colour.d};
  const g=createColorfiguresIsometric({transform:caseTransform}),{P,pd,fill,ink,shape,xy,rounded,line,shadow,material,box,roundBox}=g;
  const OUT=rounded(0,0,WIDTH,LENGTH,4.3),BOTTOM=rounded(1.4,1.4,WIDTH-1.4,LENGTH-1.4,3.4),INNER=rounded(1.5,1.5,WIDTH-1.5,LENGTH-1.5,3.1);
  let serial=0,prefix='pack';
  const clip=(points,svg,engine=g)=>{const id=prefix+'-clip-'+(++serial);return `<clipPath id="${id}"><path d="${engine.pd(points)}"/></clipPath><g clip-path="url(#${id})">${svg}</g>`;};
  const act=(id,svg)=>`<g data-pack-item="${escape(id)}">${svg}</g>`;
  function print(engine,z){
    if(!packingCaseHasPrint(look))return '';
    const o=engine.P([0,0,z]),r=engine.P([WIDTH,0,z]),b=engine.P([0,LENGTH,z]),matrix=[(r[0]-o[0])/100,(r[1]-o[1])/100,(b[0]-o[0])/136,(b[1]-o[1])/136,o[0],o[1]].join(' ');
    return clip(engine.xy(z,rounded(2,2,WIDTH-2,LENGTH-2,2.8)),`<g data-case-decoration="${look.decoration}" transform="matrix(${matrix})">${packingCasePrintSvg(look)}</g>`,engine);
  }
  function flutes(engine,z,sign=1,rear=false){
    let art='';
    for(const x of PACKING_SHELL_FLUTES){
      const id=prefix+'-flute-'+(++serial),left=engine.P([x-1.4,24,z]),across=engine.P([x+1.4,24,z]),top=engine.P([x,6,z]),bottom=engine.P([x,44,z]),normal=[bottom[1]-top[1],top[0]-bottom[0]],den=normal[0]**2+normal[1]**2,projection=((across[0]-left[0])*normal[0]+(across[1]-left[1])*normal[1])/den,right=left.map((v,i)=>v+normal[i]*projection);
      art+=`<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${left[0]}" y1="${left[1]}" x2="${right[0]}" y2="${right[1]}"><stop offset="0" stop-color="${engine.mix(colour.m,colour.d,.22)}"/><stop offset=".32" stop-color="${engine.mix(colour.m,colour.l,.55)}"/><stop offset=".58" stop-color="${engine.mix(colour.m,colour.l,.2)}"/><stop offset="1" stop-color="${engine.mix(colour.m,colour.d,.33)}"/></linearGradient></defs>`;
      const profile=rounded(x-1.4,6.3,x+1.4,44.7,1.4).map(([u,v])=>[u,v,z+sign*(2-packingShellHeight(u,v,rear))]);
      art+=engine.fill(engine.pd(profile),'url(#'+id+')');
    }
    return `<g data-case-part="moulded-flutes" data-flute-count="5">${art}</g>`;
  }

  const Q=angle=>(u,v,w=0)=>[u*Math.cos(angle)-w*Math.sin(angle),v,HINGE+u*Math.sin(angle)+w*Math.cos(angle)];
  function wheel(engine,x,z){
    const {ellipse,loft,shape,roundBox}=engine;
    let s=roundBox(x-1.5,LENGTH-1,z-.8,x+1.5,LENGTH+3.3,z+.8,.7,HARDWARE,.6);
    for(const side of [x-1.9,x+.7]){
      const disk=(u,r)=>ellipse(LENGTH+3.4,z,r,r,28).map(([v,w])=>[u,v,w]);
      const a=disk(side,2.55),b=disk(side+1.15,2.55),front=engine.vis([1,0,0])?side+1.17:side-.02;
      s+=loft(a,b,WHEEL)+shape(disk(front,2.55),WHEEL.l,.65)+shape(disk(front,.85),HARDWARE.m,.45);
    }
    return `<g data-case-part="spinner-wheel">${s}</g>`;
  }
  function shell(engine,{lid=false,cargo='',pocket='',straps=''}={}){
    const {xy,pd,loft,shape,ink,fill,silhouette}=engine;
    const bottom=xy(lid?DEPTH:2,BOTTOM),shoulder=xy(lid?DEPTH-1.8:3.8,OUT),rim=xy(lid?0:HINGE,OUT),opening=xy(lid?0:HINGE,INNER),floor=xy(lid?8.6:FLOOR,INNER);
    let s=fill(pd(floor),LINING.l)+loft(floor,opening,LINING,true);
    // Sewn lining panel, a shallow fabric pocket and loose webbing sit below the contents.
    const panel=xy(lid?8.5:FLOOR+.08,rounded(3.1,3.1,WIDTH-3.1,LENGTH-3.1,1.9));
    s+=colourLine(engine,[...panel,panel[0]],.45,'#a9b4aa')+pocket;
    s+=clip(opening,straps+cargo,engine);
    s+=loft(bottom,shoulder,SHELL)+loft(shoulder,rim,SHELL);
    if(!lid&&engine.vis([0,0,-1]))s+=shape(bottom,SHELL.m,.3)+flutes(engine,1.98,-1,true)+print(engine,1.4);
    s+=fill(pd(rim)+pd(opening),SHELL.l,'fill-rule="evenodd"')+ink(pd(opening),.9)+ink(pd(rim),1.3);
    s+=silhouette([...bottom,...shoulder,...rim],.85);
    // The zipper is a real narrow seam inside the lip, not a second heavy silhouette.
    const zip=xy(lid?-.08:HINGE+.08,rounded(.75,.75,WIDTH-.75,LENGTH-.75,3.7));
    s+=colourLine(engine,[...zip,zip[0]],.7,'#737c72');
    return s;
  }
  function webbing(open){
    let s='';
    const band=(a,b,w=1.25)=>{const d=g.norm([b[1]-a[1],a[0]-b[0],0]).map(v=>v*w/2);return shape([a.map((v,i)=>v+d[i]),b.map((v,i)=>v+d[i]),b.map((v,i)=>v-d[i]),a.map((v,i)=>v-d[i])],'#687574',.45);};
    if(open>.94){
      s+=band([3.4,6,12.4],[6.1,12,4.6])+band([6.1,12,4.6],[6.1,18,4.6]);
      s+=band([32.6,43,12.4],[29.8,37,4.6])+band([29.8,37,4.6],[29.8,32,4.6]);
      s+=roundBox(5.1,17.3,4.5,7.1,19,5,.25,material('#788480'),.4);
    }else{
      s+=band([3.4,6,12.4],[32.6,43,12.4])+band([32.6,6,12.4],[3.4,43,12.4]);
      s+=roundBox(16.4,22.8,12.4,19.6,26.2,12.85,.45,material('#536564'),.6);
      s+=shape(xy(12.9,rounded(17.2,23.5,18.8,25.5,.2)),'#b9c2b6',.3);
    }
    return `<g data-case-part="packing-straps">${s}</g>`;
  }
  const localPlacement=(placement,angle)=>{
    const rotate=placement.turn*Math.PI/2,c=Math.cos(rotate),s=Math.sin(rotate),lidMap=Q(angle);
    return ([u,v,z])=>{const scale=placement.scale??1,dx=(u*c-v*s)*scale,y=placement.y+(u*s+v*c)*scale,height=(placement.z??FLOOR)+z*scale;return placement.half==='lid'?lidMap(placement.x-dx,y,HINGE-height):[placement.x+dx,y,height];};
  };
  function organiser(zone,members,selected,angle){
    const place=localPlacement({half:zone.half,x:zone.x,y:zone.y,turn:0,z:FLOOR+.1},angle),engine=createColorfiguresIsometric({transform:p=>caseTransform(place(p))});
    const {pd,xy,rounded,fill,ink,loft,material}=engine,w=zone.w/2,d=zone.d/2,m=material(zone.colour);
    const a=xy(.05,rounded(-w,-d,w,d,1.1)),b=xy(.7,rounded(-w,-d,w,d,1.1));
    let art=fill(pd(a),members.length?zone.colour:'#dbe1d7','fill-opacity="'+(members.length?'.85':'.22')+'"');
    art+=loft(a,b,m)+ink(pd(b),selected?1.4:.6).replace('stroke="#343632"',selected?'stroke="#bd942e"':'stroke="#99a99c"');
    if(!members.length)art+=`<path d="${pd(xy(.8,rounded(-w+.6,-d+.6,w-.6,d-.6,.8)))}" fill="none" stroke="#a9b5aa" stroke-width=".15" stroke-dasharray=".7 .8"/>`;
    if(members.length){
      // One illustration per kind, with an exact group quantity and complete list.
      // Repeated records share a kind's stable folded stack instead of replacing it.
      const kinds=[...new Set(members.map(item=>item.kind))],positions=packingPictureLayout(members);
      const pictures=kinds.map(kind=>{const item=members.find(item=>item.kind===kind);return {item,placement:positions.find(value=>value.id===item.id)};}).sort((a,b)=>(a.placement.z-b.placement.z)||(a.placement.y-b.placement.y));
      for(const {item,placement} of pictures){const place=localPlacement(placement,angle),picture=objectArt(item,p=>caseTransform(place(p)));art+=members.filter(value=>value.kind===item.kind).length===1?act(item.id,picture):picture;}
    }
    const qty=members.reduce((sum,item)=>sum+item.quantity,0),title=zone.title+': '+(members.length?members.map(item=>item.title+(item.quantity>1?' ×'+item.quantity:'')).join(', '):'chưa xếp món nào');
    return `<g data-pack-zone="${zone.id}" data-packed-count="${members.length}" data-packed-quantity="${qty}"><title>${escape(title)}</title>${art}</g>`;
  }
  /** @param {{packing?:{items:import('./life-tools').PackItem[]},selectedId?:string,open?:number,laid?:number,flight?:import('./packing-figure-state.mjs').PackingFigureFlight|null,zone?:string,appearance?:{colour:string,decoration:string},layer?:'all'|'base'|'moving'}} [options] */
  function render({packing={items:[]},selectedId,open=1,laid=1,flight=null,zone:focusedZone='all',layer='all'}={},scope='packing'){
    prefix=String(scope).replace(/[^a-zA-Z0-9_-]/g,'');serial=0;
    open=Math.max(0,Math.min(1,open));const angle=ease(open)*Math.PI,lidMap=Q(angle),lidEngine=createColorfiguresIsometric({transform:p=>caseTransform(lidMap(...p))});
    const innerVisible=lidEngine.vis([0,0,-1]),view=packingFigureView(packing,selectedId),selected=view.items.find(item=>item.id===selectedId)||null;
    let left='',right='',moving='',airShadow='';
    if(flight){
      const item=view.items.find(value=>value.id===flight.id),position=flight.placement||view.placements.find(value=>value.id===flight.id);
      if(item&&position){
        const t=ease(flight.progress),at=packingTransferPosition(position,flight.fromPacked,flight.progress),rot=(flight.fromPacked?1-t:t)*position.turn*Math.PI/2,c=Math.cos(rot),s=Math.sin(rot);
        const destinationScale=position.scale??1,scale=flight.fromPacked?1+(destinationScale-1)*(1-t):1+(destinationScale-1)*t;const art=`<g data-pack-flight="${escape(item.id)}">${objectArt(item,([u,v,z])=>[at[0]+(u*c-v*s)*scale,at[1]+(u*s+v*c)*scale,at[2]+z*scale])}</g>`;
        const inside=at[2]+packingItemShape(item.kind).h*scale<HINGE&&(flight.fromPacked?flight.progress<.22:flight.progress>.78);
        if(inside){const opening=xy(HINGE,INNER).map(point=>position.half==='lid'?lidMap(point[0],point[1],0):point);moving=clip(opening,art);}
        else moving=art;
        const size=packingItemShape(item.kind);if(at[0]>WIDTH+size.w/2+4)airShadow=`<g opacity=".22">${shadow(xy(at[2]+size.h/2,rounded(at[0]-size.w/2,at[1]-size.d/2,at[0]+size.w/2,at[1]+size.d/2,1)))}</g>`;

      }
    }else if(selected&&selected.state!=='PACKED'){
      const size=packingItemShape(selected.kind),corners=world.xy(source[2]+size.h/2,rounded(source[0]-size.w/2,source[1]-size.d/2,source[0]+size.w/2,source[1]+size.d/2,1));
      moving=world.shape(world.xy(.12,rounded(40,14,68,46,2)),'#e5e9df',0)+`<g opacity=".42">${world.shadow(corners)}</g>`+act(selected.id,objectArt(selected,([u,v,z])=>[source[0]+u,source[1]+v,source[2]+z]));
    }
    if(layer==='moving')return flight?airShadow+moving:'';
    for(const group of view.groups){
      const members=group.packed.filter(item=>item.id!==flight?.id),highlight=focusedZone===group.id||selected?.zone===group.id;
      const art=organiser(group,members,highlight,angle);if(group.half==='lid')left+=art;else right+=art;
    }
    const lidPoints=[...xy(0,OUT),...xy(DEPTH,OUT)].map(p=>lidMap(...p));
    // Include the caster contact points so the standing shadow meets the wheels.
    const wheelPoints=[6,30].flatMap(x=>[...g.ellipse(LENGTH+3.4,4.5,2.55,2.55).flatMap(([y,h])=>[[x-1.9,y,h],[x+1.85,y,h]]),...g.ellipse(LENGTH+3.4,8.5,2.55,2.55).flatMap(([y,h])=>[lidMap(x-1.9,y,h),lidMap(x+1.85,y,h)])]);
    const shadowId=prefix+'-soft-ground';
    let svg=`<defs><filter id="${shadowId}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation=".65"/></filter></defs><g data-case-part="ground-shadow" opacity=".3" filter="url(#${shadowId})">${shadow([...xy(2,OUT),...xy(HINGE,OUT),...lidPoints,...wheelPoints]).replace('fill="#b5bfd3"','fill="#929c9e"')}</g>`+(layer==='all'?airShadow:'');
    // Telescopic handle: two rails visibly enter the rear shell. It remains retracted for packing.
    for(const x of [10.4,25.6])svg+=box(x-.38,-7.6,1,x+.38,5,1.76,HARDWARE,.35);
    svg+=roundBox(9.35,-8.8,.48,26.65,-6.7,2.23,.74,material('#364148'),.45);
    // The lid is one full-depth shell on the same long hinge as the main compartment.
    let lidSvg='';
    if(innerVisible)lidSvg=shell(lidEngine,{lid:true,cargo:left});
    else{
      const a=lidEngine.xy(0,OUT),b=lidEngine.xy(DEPTH,BOTTOM);
      lidSvg=lidEngine.loft(a,b,SHELL)+lidEngine.shape(b,lidEngine.tone([0,0,1],SHELL),1.5)+lidEngine.silhouette([...a,...b],.85);
      lidSvg+=flutes(lidEngine,DEPTH+.03);
      lidSvg+=print(lidEngine,DEPTH+.7);
      lidSvg+=lidEngine.shape(lidEngine.xy(DEPTH+.25,rounded(15.55,5.48,20.45,6.92,.4)),'#9ea9ac',.25);
    }
    const lidWheels=[6,30].map(x=>wheel(lidEngine,x,8.5)).join('');lidSvg=laid<1?lidWheels+lidSvg:lidSvg+lidWheels;
    lidSvg=`<g data-pack-action="lid" data-case-part="lid-half">${lidSvg}</g>`;
    const loose=open>.94?webbing(open):'',fastened=open<=.94?webbing(open):'';
    let base=shell(g,{cargo:right,straps:loose})+clip(xy(HINGE,INNER),fastened);
    for(const y of [8,37])base+=shape([[1.15,y,HINGE+.1],[1.15,y+4,HINGE+.1],lidMap(1.15,y+4,-.1),lidMap(1.15,y,-.1)],'#859585',.6);
    base+=roundBox(10.7,-1.2,7.65,12.9,.93,9.1,.5,material('#404b50'),.35)+roundBox(23.1,-1.2,7.65,25.3,.93,9.1,.5,material('#404b50'),.35);
    base+=roundBox(11.4,-2.52,7.82,24.6,-.98,9.17,.6,material('#303b40'),.4);
    // Side carry handle, its brackets and the recessed lock are attached to the main shell.
    for(const y of [18,31])base+=box(WIDTH-.05,y,7.4,WIDTH+1,y+2,9,HARDWARE,.55);
    base+=roundBox(WIDTH+.45,19.45,7.62,WIDTH+2,31.55,9.02,.6,material('#303b40'),.45);
    base+=roundBox(WIDTH+.03,8.85,7.65,WIDTH+.68,14.95,10.15,.25,material('#424c51'),.35);
    for(const y of [10.2,11.45,12.7])base+=shape([[WIDTH+.7,y,8.1],[WIDTH+.7,y+.8,8.1],[WIDTH+.7,y+.8,9.7],[WIDTH+.7,y,9.7]],'#adb5b8',.2);
    const baseWheels=[6,30].map(x=>wheel(g,x,4.5)).join('');base=laid<1?baseWheels+base:base+baseWheels;
    base=`<g data-case-part="base-half">${base}</g>`;
    // Keep the rear shell behind the main half, except when the lid physically covers it.
    svg+=open>.30?lidSvg+base:base+lidSvg;
    if(open>.94)for(const group of view.groups){
      const [cx,cy]=localPlacement({half:group.half,x:group.x,y:group.y,turn:0,z:12.6},angle)([group.w/2-1,group.d/2-1,0]),p=P([cx,cy,12.6]);
      const count=group.packed.length,text='×'+group.quantity,w=4+text.length*2.6;
      svg+=`<g data-pack-zone="${group.id}" data-zone-badge="${group.id}" data-count="${count}" data-quantity="${group.quantity}"><rect x="${p[0]-w/2}" y="${p[1]-3}" width="${w}" height="6" rx="2" fill="${count?'#f8f4e4':'#e3e8de'}" stroke="#92a293" stroke-width=".2"/><text x="${p[0]}" y="${p[1]+1.45}" text-anchor="middle" font-family="sans-serif" font-size="4.1" font-weight="700" fill="#3f5146">${text}</text></g>`;
    }
    if(layer==='all'||!flight)svg+=moving;
    return `<g data-packing-figure="suitcase" data-visual-revision="sculpted-v3" data-case-colour="${look.colour}" data-case-pattern="${look.decoration}" data-case-open="${open.toFixed(3)}" data-case-laid="${laid.toFixed(3)}">${svg}</g>`;
  }
  function itemPreview(item,scope='item'){
    const size=packingItemShape(item.kind),svg=objectArt(item,p=>p),corners=[[-size.w/2,-size.d/2,0],[size.w/2,-size.d/2,0],[size.w/2,size.d/2,0],[-size.w/2,size.d/2,0]].flatMap(p=>[p,[p[0],p[1],size.h]]).map(P);
    const minX=Math.min(...corners.map(p=>p[0]))-2,minY=Math.min(...corners.map(p=>p[1]))-2,w=Math.max(...corners.map(p=>p[0]))-minX+2,h=Math.max(...corners.map(p=>p[1]))-minY+2;
    return {viewBox:[minX,minY,w,h].join(' '),markup:svg};
  }
  return {viewBox:'-82 -55 143 128',render,itemPreview,dimensions:{width:WIDTH,length:LENGTH,halfDepth:DEPTH,opening:180}};
}

/** A body pose never changes the fixed camera or the item-preview coordinate frame. */
export function createPackingFigure(){
  const lying=createPackingScene();
  /** @param {Parameters<typeof lying.render>[0]} [options] @param {string} [scope] */
  function render(options={},scope){
    const laid=Math.max(0,Math.min(1,options.laid??(options.open===0?0:1))),open=laid<1?0:options.open??1;
    const look=normalizePackingCaseAppearance(options.appearance);
    const scene=laid===1&&packingCaseAppearanceKey(look)==='ivory:plain'?lying:createPackingScene(laid===1?undefined:packingCaseTransform(laid),look);
    return scene.render({...options,open,laid,flight:laid===1&&open===1?options.flight:null},scope);
  }
  return {...lying,render};
}
