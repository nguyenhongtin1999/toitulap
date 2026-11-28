/* Centimetre-scale cupboard layout shared by the native model and SVG fallback. */
export const KITCHEN_CABINET_DOORS=Object.freeze({
 left:{hinge:[53.05,2.25,0],direction:1,centre:32.05,label:'Tủ trái'},
 right:{hinge:[53.05,121.75,0],direction:-1,centre:91.95,label:'Tủ phải'},
});
// Full-overlay fronts, a 3 mm centre reveal, and 2.5 mm side reveals.
export const KITCHEN_CABINET_FRONT=Object.freeze({width:59.6,bottom:10.15,top:79.15,back:52.15,front:53.95,panelFront:54.3,handleFront:55.9});
export const KITCHEN_CABINET_PROFILES=Object.freeze({
 bowl:[[0,0],[3.6,0],[3.9,.3],[4.4,1],[6,1.8],[7.7,4],[8.2,5.8],[8.15,6.2],[7.75,6.3],[7.6,5.7],[6.9,4.1],[5.2,2.2],[3.3,1.15],[0,1.15]],
 plate:[[0,.35],[4.6,.35],[4.9,0],[5.4,0],[5.5,.35],[7.3,.55],[8.6,1.2],[8.8,1.45],[8.7,1.7],[8.3,1.65],[7,.95],[5,.7],[0,.7]],
 pot:[[0,0],[10.2,0],[10.8,.6],[11.9,2],[12,16.5],[12.5,17.8],[12.45,18.2],[11.9,18.2],[11.4,16.6],[11.3,2],[10,1.2],[0,1.2]],
 pan:[[0,0],[5.8,0],[7.3,.6],[8.4,2.6],[8.5,3.2],[8.1,3.3],[7.8,2.7],[6.6,1.1],[0,.65]],
});
export const KITCHEN_CABINET_ITEMS=Object.freeze([
 {id:'stacked-bowls',side:'left',kind:'bowls',at:[32,20,42]},
 {id:'stacked-plates',side:'left',kind:'plates',at:[32,44,42]},
 {id:'food-containers',side:'left',kind:'containers',at:[32,44,13]},
 {id:'storage-basket',side:'left',kind:'basket',at:[32,20,13]},
 {id:'rice-jar',side:'right',kind:'jar',at:[32,79,42],height:22,colour:'#e7dfbc'},
 {id:'bean-jar',side:'right',kind:'jar',at:[32,100,42],height:17,colour:'#ba8865'},
 {id:'lidded-stockpot',side:'right',kind:'stockpot',at:[32,99,13]},
 {id:'stored-frying-pan',side:'right',kind:'pan',at:[22,75,21.5]},
]);
const clamp=n=>Math.max(0,Math.min(1,Number.isFinite(n)?n:0));
export function kitchenCabinetAngle(side,progress=0){const t=clamp(progress);return -KITCHEN_CABINET_DOORS[side].direction*t*t*(3-2*t)*Math.PI*98/180;}
export function kitchenCabinetPoint(side,point,progress=0){const {hinge}=KITCHEN_CABINET_DOORS[side],a=kitchenCabinetAngle(side,progress),x=point[0]-hinge[0],y=point[1]-hinge[1];return [hinge[0]+x*Math.cos(a)-y*Math.sin(a),hinge[1]+x*Math.sin(a)+y*Math.cos(a),point[2]];}
export function kitchenCabinetSupports(state){const points=[];for(const side of ['left','right']){const {hinge,direction}=KITCHEN_CABINET_DOORS[side],edge=hinge[1]+direction*KITCHEN_CABINET_FRONT.width;for(const x of [51.9,57])for(const y of [Math.min(hinge[1],edge)-.7,Math.max(hinge[1],edge)+.7])for(const z of [9.8,79.5])points.push(kitchenCabinetPoint(side,[x,y,z],state?.doors?.[side]||0));}return points;}
