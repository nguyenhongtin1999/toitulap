/*!
MIT License

Copyright (c) 2026 April Zhu (Colorfigures: colour, hand-drawn style, 3D props, template, examples)
Copyright (c) 2026 April Zhu (iso-glow, on which Colorfigures is based)
Copyright (c) 2026 Tolga Cohce (iso-figure, on which iso-glow is based)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
/**
 * Colorfigures / April Zhu, derived from ISO-GLOW and iso-figure, MIT.
 * Adapted for Tôi Tự Lập: scoped SVG renderer, continuous 3D projection, React controls.
 * See vendor/colorfigures-LICENSE.txt. No DOM globals or page-shell code.
 */
import {LAUNDRY_SIM_PROGRAMS,laundryMachinePhaseAt,laundryMachineWaterAt} from './laundry-machine-simulation.mjs';
import {normalizeLaundryCamera} from './laundry-machine-camera.mjs';
import {normalizeLaundryMachineAppearance,laundryMachineColour,laundryMachineDecorationSvg} from './laundry-machine-appearance.mjs';
export function createLaundryMachineFigure(){
/* ============================================================
   Colorfigures core: projection, shapes, shading, ink, labels, page shell.
   A figure page includes this file (scripts/build.py inlines it), then calls mountFigure({...}).
   See SKILL.md for the drawing contract and conventions.
   The original front-left-top view is home, with the same fixed light, colours and ink.
   Camera input reprojects this geometry continuously rather than replacing it with a different model.
   ============================================================ */

/* ---------- palettes ---------- */
const METAL   = { l:'#eef0f0', m:'#c6ccce', d:'#8f989b' };
const CLEAR   = { l:'#e4f2f4', m:'#c4dfe4', d:'#97b9c0' };
const CERAMIC = { l:'#fbfaf3', m:'#e3e0d2', d:'#bdb8a6' };
const DARK    = { l:'#55504a', m:'#3d3935', d:'#272421' };
const INK = '#231e16';
const SHADOW = '#99acd2';

/* ---------- projection (x = depth toward viewer-right, y = toward viewer-left, z = up) ---------- */
const C = Math.cos(Math.PI/6), S = Math.sin(Math.PI/6);
let OX = 0, OY = 0;
/* VIEW is a continuous angle in radians about the vertical axis through RC.
   Zero is the exact original perspective; P / Dv / vis / tone / depthOf all apply the turn. */
let VIEW = 0, PITCH = 0, RC = [0, 0];
const rotV = ([x,y,z]) => VIEW === 0 ? [x,y,z] : [x*Math.cos(VIEW)+y*Math.sin(VIEW),y*Math.cos(VIEW)-x*Math.sin(VIEW),z];
const rotXY = (x,y) => { const r = rotV([x-RC[0], y-RC[1], 0]); return [r[0]+RC[0], r[1]+RC[1]]; };
const elevation = () => Math.atan(1/Math.SQRT2)+PITCH;
const projectY = (x,y,z) => PITCH === 0 ? (x+y)*S-z : (x+y-RC[0]-RC[1])*Math.sin(elevation())*Math.sqrt(.75)-(z-44)*Math.cos(elevation())*Math.sqrt(1.5)+(RC[0]+RC[1])*S-44;
const P0 = (x,y,z) => [(x-y)*C + OX, projectY(x,y,z) + OY];
const P  = (x,y,z) => { const [a,b] = rotXY(x,y); return P0(a,b,z); };
const Dv = (x,y,z) => { const [a,b,c] = rotV([x,y,z]); return [(a-b)*C, PITCH === 0 ? (a+b)*S-c : (a+b)*Math.sin(elevation())*Math.sqrt(.75)-c*Math.cos(elevation())*Math.sqrt(1.5)]; };
const toward = ([a,b,c]) => PITCH === 0 ? a+b+c : (a+b)*Math.cos(elevation())/Math.SQRT2+c*Math.sin(elevation());
// distance toward the viewer in the current view: draw parts with smaller depth first
const depthOf = p => { const [a,b] = rotXY(p[0],p[1]); return toward([a,b,p[2]]); };
// sort [{at:[x,y,z], svg}] back-to-front for the current view and join
const byDepth = parts => parts.filter(Boolean).sort((p,q) => depthOf(p.at) - depthOf(q.at)).map(p => p.svg).join('');
const f  = v => v.toFixed(1);
const pd = (pts, close=true) => 'M' + pts.map(p => { const q = P(p[0],p[1],p[2]); return f(q[0])+' '+f(q[1]); }).join('L') + (close ? 'Z' : '');
const sp = pts => 'M' + pts.map(q => f(q[0])+' '+f(q[1])).join('L') + 'Z';

/* ---------- 2D shapes in a plane's (u,v) coords (v up), mapped to 3D by a plane ---------- */
const arcUV  = (cu,cv,r,a0,a1,n=7) => { const o=[]; for (let i=0;i<=n;i++){ const a=(a0+(a1-a0)*i/n)*Math.PI/180; o.push([cu+r*Math.cos(a), cv+r*Math.sin(a)]); } return o; };
const rrUV   = (u0,v0,u1,v1,r,n=7) => r <= 0 ? rectUV(u0,v0,u1,v1) : [...arcUV(u1-r,v0+r,r,-90,0,n), ...arcUV(u1-r,v1-r,r,0,90,n), ...arcUV(u0+r,v1-r,r,90,180,n), ...arcUV(u0+r,v0+r,r,180,270,n)];
const rectUV = (u0,v0,u1,v1) => [[u0,v0],[u1,v0],[u1,v1],[u0,v1]];
const ellUV  = (cu,cv,ru,rv,n=24) => Array.from({length:n}, (_,i) => { const a=i/n*2*Math.PI; return [cu+ru*Math.cos(a), cv+rv*Math.sin(a)]; });
const PX = x => ([u,v]) => [x,u,v];      // front-facing plane x = const   (u = y, v = z)
const PY = y => ([u,v]) => [u,y,v];      // side plane y = const           (u = x, v = z)
const PZ = z => ([u,v]) => [u,v,z];      // horizontal plane z = const     (u = x, v = y)
const on = (plane, uv) => uv.map(plane);

/* ---------- vectors + shading ---------- */
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const norm=a=>{ const l=Math.hypot(...a)||1; return a.map(v=>v/l); };
const avg=ps=>ps.reduce((s,p)=>[s[0]+p[0]/ps.length,s[1]+p[1]/ps.length,s[2]+p[2]/ps.length],[0,0,0]);
const vis = n => toward(rotV(n)) > 1e-6;
const facing = vis;                                                       // readable alias: is this face toward the viewer?
const SHADOW_K = 0.85, AZ_MIN = 20, AZ_MAX = 160;
// cast shadows are drawn shorter than the shading light implies (0.45 × height instead of 0.85 ×): long shadows of tall
// parts on thin supports (a lamp shade, a fan head) land far from the object and read as separate blobs
const SHADOW_LEN = 0.45;
let L = [0,0,1], SH = [0,0];
function setLight(deg){ const a=deg*Math.PI/180; SH=[SHADOW_K*Math.cos(a), SHADOW_K*Math.sin(a)]; L=norm([-SH[0],-SH[1],1]); }
const LIN = norm([.6,.2,1]);                       // fixed light for interiors / small props
const tone  = (n,m) => { const d=dot(rotV(n),L);   return d>-.15 ? m.l : d>-.45 ? m.m : m.d; };   // exterior, follows the sun
const toneI = (n,m) => { const d=dot(rotV(n),LIN); return d>.6 ? m.l : d>.05 ? m.m : m.d; };      // interior / props
const mix = (a,b,t) => '#' + [1,3,5].map(i => Math.round(parseInt(a.substr(i,2),16)*(1-t) + parseInt(b.substr(i,2),16)*t).toString(16).padStart(2,'0')).join('');
const matOf = hex => ({ l:hex, m:mix(hex,'#000000',.16), d:mix(hex,'#000000',.42) });
const ease = t => t<.5 ? 2*t*t : 1-Math.pow(-2*t+2,2)/2;

/* ---------- drawing primitives (all return SVG strings) ---------- */
const ink   = (d,w=1.0) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
const fill  = (d,c,extra='') => `<path d="${d}" fill="${c}" ${extra}/>`;
const face  = (d,c) => `<path d="${d}" fill="${c}" stroke="${c}" stroke-width=".7" stroke-linejoin="round"/>`;
const shape = (pts,c,w=.9) => fill(pd(pts),c) + (w ? ink(pd(pts),w) : '');
const line  = (pts,w=.9) => ink(pd(pts,false),w);
// Loft between two rings of equal length (closed). colour(n) picks each strip's fill; flip = seen from inside.
function loft(A, B, colour, flip=false){
  const n=A.length, cen=avg(A.concat(B)); let s='';
  for (let i=0;i<n;i++){
    const a0=A[i], a1=A[(i+1)%n], b1=B[(i+1)%n], b0=B[i];
    let nr = norm(cross(sub(a1,a0), sub(b0,a0)));
    if (!isFinite(nr[0])) continue;
    if (dot(nr, sub(avg([a0,a1,b1,b0]), cen)) < 0) nr = nr.map(v=>-v);
    if (flip) nr = nr.map(v=>-v);
    if (vis(nr)) s += face(pd([a0,a1,b1,b0]), colour(nr));
  }
  return s;
}
function hull(pts){
  pts = pts.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]); const lo=[], up=[];
  for (const p of pts){ while(lo.length>=2 && cr(lo[lo.length-2],lo[lo.length-1],p)<=0) lo.pop(); lo.push(p); }
  for (const p of pts.reverse()){ while(up.length>=2 && cr(up[up.length-2],up[up.length-1],p)<=0) up.pop(); up.push(p); }
  lo.pop(); up.pop(); return lo.concat(up);
}
// Silhouette ink, weighted by how thick the part is on screen (like a hand inker): the w you pass is the most it gets.
// Thickness = 2 × area / perimeter of the outline (a rod's diameter, about half a box's width), as a share of the
// frame width. A long thin rod, a handle or a knob stays light (~1–1.5); a grinder, kettle or machine body gets the
// heavy ~2.4–2.8. Thin parts stay thin and parts keep air between them.
const hullInk = (pts3, w=1.4) => { const h = hull(pts3.map(p=>P(...p))); let a = 0, per = 0;
  for (let i = 0; i < h.length; i++){ const p = h[i], q = h[(i+1) % h.length]; a += p[0]*q[1] - q[0]*p[1]; per += Math.hypot(q[0]-p[0], q[1]-p[1]); }
  const thick = per ? Math.abs(a) / per / (INK_K * INK_REF_VB) : 0;
  return ink(sp(h), Math.min(w, .9 + 20*thick)); };
// Axis-aligned box: three visible faces, shaded, each outlined. shade = tone (sunlit) or toneI (interior).
function box(x0,y0,z0,x1,y1,z1,m,shade=toneI,w=.9){
  // all six faces, drawn only when they face the viewer (sides first, then top) — correct in every VIEW
  const F = [
    [[0,1,0],  [[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]]],
    [[1,0,0],  [[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1]]],
    [[0,-1,0], [[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]]],
    [[-1,0,0], [[x0,y0,z0],[x0,y1,z0],[x0,y1,z1],[x0,y0,z1]]],
    [[0,0,1],  [[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]]] ];
  return F.filter(([n]) => vis(n)).map(([n,q]) => shape(q, shade(n,m), w)).join('');
}
// Flat panels retain the inked palette. Rounded corners blend the adjoining
// panel colours, with shared endpoint colours instead of separate hard bands.
function extrude(profileUV,x0,x1,m,vertexNormals){
  if(!vertexNormals)return loft(on(PX(x0),profileUV),on(PX(x1),profileUV),n=>tone(n,m));
  const A=on(PX(x0),profileUV),B=on(PX(x1),profileUV),cen=avg([...A,...B]),axis=Dv(x1-x0,0,0);
  const length=Math.hypot(...axis),across=[-axis[1]/length,axis[0]/length];
  const colour=([,y,z])=>{
    const t=Math.atan2(Math.abs(z),Math.abs(y))/(Math.PI/2),blend=t*t*t*(t*(t*6-15)+10);
    const base=mix(tone([0,Math.sign(y),0],m),tone([0,0,Math.sign(z)],m),blend);
    // Ambient fill brightens only the curved transition. Endpoints still join
    // the flat panels exactly, with zero first and second derivatives.
    return mix(base,m.l,.24*Math.sin(Math.PI*t)**4);
  };
  let s='',curved=[];
  const flush=()=>{
    if(!curved.length)return;
    const vertices=[curved[0].i,...curved.map(strip=>strip.j)],start=P(...A[vertices[0]]),end=P(...A[vertices.at(-1)]);
    const width=(end[0]-start[0])*across[0]+(end[1]-start[1])*across[1];
    if(Math.abs(width)<1e-5){for(const {q,i} of curved)s+=face(pd(q),colour(vertexNormals[i]));curved=[];return;}
    const id='k'+(++_clipN),gx=start[0]+across[0]*width,gy=start[1]+across[1]*width;
    const stops=vertices.map(i=>{
      const p=P(...A[i]),offset=Math.max(0,Math.min(1,((p[0]-start[0])*across[0]+(p[1]-start[1])*across[1])/width));
      return `<stop offset="${offset.toFixed(6)}" stop-color="${colour(vertexNormals[i])}"/>`;
    }).join('');
    // One paint server covers the whole curved patch, including overlapping
    // antialias edges. Adjacent strips cannot produce seams or fine stripes.
    s+=`<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${start[0].toFixed(4)}" y1="${start[1].toFixed(4)}" x2="${gx.toFixed(4)}" y2="${gy.toFixed(4)}">${stops}</linearGradient></defs>`;
    for(const {q} of curved){
      const path='M'+q.map(p=>P(...p).map(v=>v.toFixed(3)).join(' ')).join('L')+'Z';
      s+=face(path,`url(#${id})`);
    }
    curved=[];
  };
  for(let i=0;i<A.length;i++){
    const j=(i+1)%A.length,q=[A[i],A[j],B[j],B[i]];
    let normal=norm(cross(sub(A[j],A[i]),sub(B[i],A[i])));
    if(dot(normal,sub(avg(q),cen))<0)normal=normal.map(v=>-v);
    if(!vis(normal)){flush();continue;}
    if(dot(vertexNormals[i],vertexNormals[j])>1-1e-8){flush();const coat=bodyPaint(q,colour(vertexNormals[i]),m);s+=coat.defs+face(pd(q),coat.paint);}
    else curved.push({q,i,j});
  }
  flush();
  return s;
}
// Vertical cylinder (axis z) centred (x,y), radius r from z0 to z1, with top cap.
function cyl(x,y,z0,z1,r,m,shade=toneI,w=1.2,n=24){
  const A=on(PZ(z0),ellUV(x,y,r,r,n)), B=on(PZ(z1),ellUV(x,y,r,r,n));
  return loft(A,B,nr=>shade(nr,m)) + fill(pd(B),shade([0,0,1],m)) + hullInk([...A,...B],w) + ink(pd(B),w*.8);
}
// Cylinder lying along x (e.g. a knob or dial sticking out of a front face): centred (y,z), from x0 to x1.
function cylX(x0,x1,y,z,r,m,shade=toneI,w=1.1,n=20){
  const A=on(PX(x0),ellUV(y,z,r,r,n)), B=on(PX(x1),ellUV(y,z,r,r,n));
  // cap on whichever end faces the viewer (the +x end in VIEW 0)
  const capB = vis([1,0,0]), cap = capB ? B : A, cn = capB ? [1,0,0] : [-1,0,0];
  return loft(A,B,nr=>shade(nr,m)) + (vis(cn) ? fill(pd(cap),shade(cn,m)) : '') + hullInk([...A,...B],w) + (vis(cn) ? ink(pd(cap),w*.8) : '');
}
// Cylinder between any two 3D points a and b (a lamp arm, a rod, a pipe at an angle, a handle bar), radius r.
// The end facing the viewer gets a cap. For a tapered part (a cone, a lamp shade) pass r1 for the radius at b.
function rod(a, b, r, m, shade=toneI, w=1, r1=r, n=16){
  const d = norm(sub(b, a)), u = norm(cross(d, Math.abs(d[2]) < .9 ? [0,0,1] : [1,0,0])), v = cross(d, u);
  const ring = (p, rr) => Array.from({length:n}, (_,i) => { const t = i/n*2*Math.PI, c = Math.cos(t)*rr, s2 = Math.sin(t)*rr;
    return [p[0] + u[0]*c + v[0]*s2, p[1] + u[1]*c + v[1]*s2, p[2] + u[2]*c + v[2]*s2]; });
  const A = ring(a, r), B = ring(b, r1), capB = vis(d), cap = capB ? B : A, cn = capB ? d : d.map(x => -x);
  return loft(A, B, nr => shade(nr, m)) + (Math.max(r, r1) > 0 ? fill(pd(cap), shade(cn, m)) + ink(pd(cap), w*.8) : '') + hullInk([...A, ...B], w);
}
// Text lying flat on a front plane x = const, centred at (y,z) baseline; reads left-to-right on screen.
const txM = (o, U, V) => `matrix(${U[0].toFixed(4)} ${U[1].toFixed(4)} ${V[0].toFixed(4)} ${V[1].toFixed(4)} ${f(o[0])} ${f(o[1])})`;
const tx = (x,y,z,str,size,col=INK,weight=700) => { const o=P(x,y,z);
  return `<text transform="${txM(o, Dv(0,-1,0), Dv(0,0,-1))}" font-size="${size}" fill="${col}" text-anchor="middle" font-family="ui-monospace,Menlo,monospace" font-weight="${weight}" letter-spacing=".04em">${str}</text>`; };
// Text on a side plane y = const, centred at (x,z).
const txY = (x,y,z,str,size,col=INK,weight=700) => { const o=P(x,y,z);
  return `<text transform="${txM(o, Dv(1,0,0), Dv(0,0,-1))}" font-size="${size}" fill="${col}" text-anchor="middle" font-family="ui-monospace,Menlo,monospace" font-weight="${weight}" letter-spacing=".04em">${str}</text>`; };
// Cast shadow of a set of 3D points (any outline of the object), pushed along the light onto z = 0.
// the light stays put relative to the viewer, so the shadow is cast in turned coordinates
// z0: the surface it falls on (a board, a counter); clip it to that surface with clipTo(...) if it could spill off.
// clip: the 3D outline of the surface it falls on (e.g. boardTop(...)), so it can't spill over the edge.
const castShadow = (pts3, z0=0, clip=null) => { const k = SHADOW_LEN / SHADOW_K;
  const s = fill(sp(hull(pts3.map(([x,y,z]) => { const [a,b] = rotXY(x,y); return P0(a+(z-z0)*SH[0]*k, b+(z-z0)*SH[1]*k, z0); }))), SHADOW);
  return clip ? clipTo(clip, s) : s; };
// A board for the object to stand on (a tray, a desk top, a counter): a rounded slab from (x0,y0) to (x1,y1), h thick.
// Draw it first; then castShadow(points, h, boardTop(x0,y0,x1,y1,h,r)) so shadows lie on it and stop at its edge.
const BOARD = { l:'#e6e1d4', m:'#cfc8b8', d:'#aaa293' }, WOOD = { l:'#d9a86c', m:'#bf8a4f', d:'#8e6236' };
const boardTop = (x0,y0,x1,y1,h=3,r=5) => on(PZ(h), rrUV(x0,y0,x1,y1,r));
function board(x0,y0,x1,y1,h=3,r=5,m=BOARD){
  const A = on(PZ(0), rrUV(x0,y0,x1,y1,r)), B = boardTop(x0,y0,x1,y1,h,r);
  return loft(A, B, n => toneI(n, m)) + fill(pd(B), m.l) + ink(pd(B), 1) + hullInk([...A, ...B], 1.8);
}
// Group helpers: clickable target, clip to an opening.
const act  = (name, inner, data='') => `<g data-act="${name}" ${data}>${inner}</g>`;
let _clipN = 0;
// Part label (for "how does it work" figures): a cream pill with a leader line to a 3D point on the part.
// dx, dy = where the pill sits, in screen units at the reference zoom (they scale with the figure like stroke widths).
// on = that part is working right now (the pill turns the accent colour). Labels can be hidden with the Labels switch.
function tag(p3, dx, dy, text, on=false){
  const k = INK_K, [X,Y] = P(...p3), fs = 8.6*k, w = text.length*fs*.62 + fs*1.5, h = fs*1.8, cx = X + dx*k, cy = Y + dy*k;
  return `<g class="tag${on ? ' on' : ''}"><path d="M${f(X)} ${f(Y)}L${f(cx)} ${f(cy)}" fill="none" stroke="${INK}" stroke-width="1"/>`
    + `<circle cx="${f(X)}" cy="${f(Y)}" r="${f(1.3*k)}" fill="${INK}"/>`
    + `<rect x="${f(cx-w/2)}" y="${f(cy-h/2)}" width="${f(w)}" height="${f(h)}" rx="${f(h/2)}" fill="${on ? 'var(--accent,#f4b829)' : '#fff4d6'}" stroke="${INK}" stroke-width="1.2"/>`
    + `<text x="${f(cx)}" y="${f(cy+fs*.36)}" font-size="${f(fs)}" text-anchor="middle" font-family="ui-monospace,Menlo,monospace" font-weight="800" letter-spacing=".04em" fill="${INK}">${text}</text></g>`;
}
const clipTo = (pts3, inner) => { const id = 'k' + (++_clipN); return `<clipPath id="${id}"><path d="${pd(pts3)}"/></clipPath><g clip-path="url(#${id})">${inner}</g>`; };
function bodyPaint(points,base,m){
  if(m.finish!=='metallic')return {defs:'',paint:base};
  const lo=[0,1,2].map(axis=>Math.min(...points.map(p=>p[axis]))),hi=[0,1,2].map(axis=>Math.max(...points.map(p=>p[axis])));
  const axes=[0,1,2].filter(axis=>hi[axis]-lo[axis]>1e-6),a=[...lo],b=[...lo];
  a[axes[0]]=hi[axes[0]];b[axes[1]]=hi[axes[1]];
  const o=P(...lo),u=P(...a),v=P(...b),matrix=txM(o,[u[0]-o[0],u[1]-o[1]],[v[0]-o[0],v[1]-o[1]]),id='k'+(++_clipN);
  // Keep reflections inside the flat face. Every edge returns to the base
  // colour, so its metallic highlight cannot form stripes across the fillet.
  const stops=[[0,mix(base,'#fffdf0',.74)],[.23,mix(base,m.l,.6)],[.46,mix(base,'#ffeac0',.25)],[.75,base],[1,base]];
  const defs=`<defs><radialGradient id="${id}" data-washer-metal="gold" gradientUnits="userSpaceOnUse" cx=".5" cy=".5" r=".5" fx=".36" fy=".34" gradientTransform="${matrix}">${stops.map(([offset,c])=>`<stop offset="${offset}" stop-color="${c}"/>`).join('')}</radialGradient></defs>`;
  return {defs,paint:`url(#${id})`};
}
function surfaceDecoration(pl,bounds,look,mask){
  const markup=laundryMachineDecorationSvg(look.decoration,look.colour==='gold');if(!markup)return '';
  const [u0,v0,u1,v1]=bounds,o=P(...pl([u0,v1])),u=P(...pl([u1,v1])),v=P(...pl([u0,v0]));
  const matrix=txM(o,[(u[0]-o[0])/100,(u[1]-o[1])/100],[(v[0]-o[0])/100,(v[1]-o[1])/100]);
  const id='k'+(++_clipN),path=mask||pd(on(pl,rectUV(...bounds)));
  return `<clipPath id="${id}"><path d="${path}" clip-rule="evenodd"/></clipPath><g data-washer-print="${look.decoration}" pointer-events="none" clip-path="url(#${id})" opacity=".9"><g transform="${matrix}">${markup}</g></g>`;
}

/* ---------- constant on-screen line weight ----------
   Stroke widths are written in model units, and each figure is zoomed to fill the frame, so a small
   object would get fat lines. INK_K rescales every stroke-width (and the wobble/grain filter) so all
   figures match the reference zoom of the booth / vending machine (viewBox ≈ 585 units wide). */
const INK_REF_VB = 585;
let INK_K = 1;
const inkScale = svg => INK_K === 1 ? svg : svg.replace(/stroke-width="([\d.]+)"/g, (_, w) => `stroke-width="${(+w * INK_K).toFixed(2)}"`);


/* ---------- geometry (x = depth, y = width, z = up) ---------- */
const W = 62, D = 65, H = 88, PL = 4, RCR = 7;         // depth, width, height, foot height, corner radius (RC is core's turning centre)
const OUT = rrUV(0, PL, D, H, RCR,24);                  // fine rounded profile; shading shares one continuous paint server
const OUT_NORMALS=OUT.map(([y,z])=>norm([0,y-Math.max(RCR,Math.min(D-RCR,y)),z-Math.max(PL+RCR,Math.min(H-RCR,z))]));
const CY = D/2, CZ = 39;                                // porthole centre on the front
const RO = 19, RB = 23.5, RG = 16.5, BT = 4.5;          // opening (drum) radius, bezel outer, glass radius, bezel thickness
const DRUM_D = 40;                                      // drum depth
const PANEL = [2, 68, D-2, H-2];                        // control strip
const DRW = [42, 72, 60, 83];                           // detergent drawer opening y0,z0,y1,z1
const DIAL = [34, 77, 5.2];                             // y, z, r
const DISP = [11.8, 73, 24.6, 81.5];
const BTN = [7, 77, 3.1];
const DOOR_MAX = 98 * Math.PI/180, DRAWER_MAX = 15;
const hy = CY - RB - 1, uc = RB + 1;                    // hinge line (screen-right edge of the door) and bezel centre in door coords

const STEEL = { l:'#8c9599', m:'#6a7377', d:'#454d51' };
const RUBBER = { l:'#5a5752', m:'#403d39', d:'#2a2825' };
const GREEN = '#43c25c', RED = '#e2483d', AMBER = '#f2b431';

/* ---------- helpers for the back and sides ---------- */
// text on the back plane (x = const, read from behind) and on the -y side
const txB = (x,y,z,str,size,col=INK,weight=700) => `<text transform="${txM(P(x,y,z), Dv(0,1,0), Dv(0,0,-1))}" font-size="${size}" fill="${col}" text-anchor="middle" font-family="ui-monospace,Menlo,monospace" font-weight="${weight}" letter-spacing=".04em">${str}</text>`;
const txR = (x,y,z,str,size,col=INK,weight=700) => `<text transform="${txM(P(x,y,z), Dv(-1,0,0), Dv(0,0,-1))}" font-size="${size}" fill="${col}" text-anchor="middle" font-family="ui-monospace,Menlo,monospace" font-weight="${weight}" letter-spacing=".04em">${str}</text>`;
// a round screw head on a plane, with a slot
const screw = (pl, u, v, r=1.1) => shape(on(pl, ellUV(u, v, r, r, 12)), METAL.m, .7) + ink(pd(on(pl, [[u-r*.7, v-r*.25],[u+r*.7, v+r*.25]]), false), .6);

/* ---------- programs (compressed: T seconds of real time) ---------- */
const PROGS = LAUNDRY_SIM_PROGRAMS;
const sstep = (a,b,t) => { const k = Math.min(1, Math.max(0, (t-a)/(b-a || 1e-9))); return k*k*(3-2*k); };
const phaseAt = laundryMachinePhaseAt;
function omegaAt(p,t){                                   // drum speed, rad/s (sign = direction)
  const ph = phaseAt(p,t);
  if (ph === 'fill') return 0.7;
  if (ph === 'wash' || ph === 'rinse') return 2.6 * (Math.sin((t - p.fill) * Math.PI / 1.5) >= 0 ? 1 : -1);
  if (ph === 'drain') return 1.2;
  return (1.5 + 19 * sstep(p.drain, p.drain + 1.2, t)) * (1 - sstep(p.T - .7, p.T, t));
}
function angleAt(p,t){ let a = 0; for (let s = 0; s < t; s += .03) a += omegaAt(p, s) * Math.min(.03, t - s); return a; }
const waterAt = laundryMachineWaterAt;

/* ---------- clothes: soft flat shapes floating just behind the glass ---------- */
function chaikin(pts, it=2){
  for (let k=0;k<it;k++){ const o=[]; for (let i=0;i<pts.length;i++){ const a=pts[i], b=pts[(i+1)%pts.length];
    o.push([a[0]*.75+b[0]*.25, a[1]*.75+b[1]*.25], [a[0]*.25+b[0]*.75, a[1]*.25+b[1]*.75]); } pts=o; }
  return pts;
}
const SHAPES = {
  shirt: { body: chaikin([[-6,1.6],[-3.4,4.6],[-1.3,4.6],[0,3.3],[1.3,4.6],[3.4,4.6],[6,1.6],[4.2,-.2],[3.6,.9],[3.6,-5],[-3.6,-5],[-3.6,.9],[-4.2,-.2]],2),
           lines: [[[-1.3,4.6],[0,3.3],[1.3,4.6]], [[-3.6,-3.6],[3.6,-3.6]]] },
  sock:  { body: chaikin([[-1.9,5],[1.9,5],[1.9,-1],[5.2,-1.5],[5.8,-3.4],[4.8,-5],[-1.3,-5],[-1.9,-3.6]],2),
           lines: [[[-1.9,3.4],[1.9,3.4]], [[3.6,-1.4],[3.4,-5]]] },
  towel: { body: chaikin([[-5.6,-3.8],[5.6,-3.8],[5.6,3.8],[-5.6,3.8]],1),
           band: [[-5.4,.6],[5.4,.6],[5.4,2],[-5.4,2]], lines: [[[-5.4,-2.6],[5.4,-2.6]]] },
};
// heap: rest angle (deg, in the y-z plane), radius from drum axis, depth behind the front, own tilt
const CLOTHES = [
  { k:'towel', col:'#3e86d9', d:6.5, heap:[-125, 11,    10] },
  { k:'shirt', col:'#e2473a', d:5.5, heap:[-160, 9,    -25] },
  { k:'sock',  col:'#f2c230', d:4.5, heap:[-82, 12,     75] },
  { k:'shirt', col:'#fbf7ea', d:3.8, heap:[-108, 9.5,   15] },
  { k:'sock',  col:'#38a565', d:3.2, heap:[-150, 4.5, -110] },
  { k:'towel', col:'#d94f86', d:2.6, heap:[-62, 8,     160] },
];
function cloth(c, cy, cz, psi, op=1){
  const sh = SHAPES[c.k], X = W - c.d, k = 1.3, cs = k*Math.cos(psi), sn = k*Math.sin(psi);
  const T = ([u,v]) => [X, cy + u*cs - v*sn, cz + u*sn + v*cs];
  const m = matOf(c.col);
  let s = fill(pd(sh.body.map(T)), m.l) ;
  if (sh.band) s += fill(pd(sh.band.map(T)), c.col === '#fbf7ea' ? '#3e86d9' : '#fbf7ea', 'opacity=".85"');
  for (const l of sh.lines) s += ink(pd(l.map(T), false), .7);
  s += ink(pd(sh.body.map(T)), 1);
  return op < 1 ? `<g opacity="${op}">${s}</g>` : s;
}

/* ---------- laundry: clothes fly between the drum and a basket on the floor ---------- */
const BASKET = { x0: W + 7, x1: W + 29, y0: 36, y1: 62, h: 11, r: 4 };
const SPOTS = [[W+13,43,20],[W+22,53,-35],[W+15,55,80],[W+23,43,140],[W+18,49,-100],[W+14,48,45]];   // x, y, turn (deg)
const FLY = .45, GAP = .3;                                  // seconds per item, stagger
const xferEnd = () => (CLOTHES.length - 1) * GAP + FLY;
// progress of item i in the current transfer (0 = not started, 1 = landed)
const itemP = (st, i) => st.xfer ? Math.min(1, Math.max(0, (st.xfer.T - i*GAP) / FLY)) : 1;
// where item i is: 'drum', 'basket', or a number 0..1 while flying out (towards the basket)
function whereIs(st, i){
  if (!st.xfer) return st.laundry === 'basket' ? 'basket' : 'drum';
  const p = itemP(st, i);
  if (st.xfer.dir === 'out') return p <= 0 ? 'drum' : p >= 1 ? 'basket' : p;
  return p <= 0 ? 'basket' : p >= 1 ? 'drum' : 1 - p;
}
function cloth3(c, ctr, e1, e2, psi, op=1){
  const sh = SHAPES[c.k], k = 1.3, cs = k*Math.cos(psi), sn = k*Math.sin(psi);
  const T = ([u,v]) => { const a = u*cs - v*sn, b = u*sn + v*cs; return [ctr[0]+a*e1[0]+b*e2[0], ctr[1]+a*e1[1]+b*e2[1], ctr[2]+a*e1[2]+b*e2[2]]; };
  const m = matOf(c.col);
  let s = fill(pd(sh.body.map(T)), m.l);
  if (sh.band) s += fill(pd(sh.band.map(T)), c.col === '#fbf7ea' ? '#3e86d9' : '#fbf7ea', 'opacity=".85"');
  for (const l of sh.lines) s += ink(pd(l.map(T), false), .7);
  s += ink(pd(sh.body.map(T)), 1);
  return op < 1 ? `<g opacity="${op}">${s}</g>` : s;
}
const drumPos = c => { const [h0, hr] = c.heap, a = h0*Math.PI/180; return [W - c.d, CY + hr*Math.cos(a), CZ + hr*Math.sin(a)]; };
const basketPos = i => { const [x,y,t] = SPOTS[i]; return [x, y, BASKET.h - 2.2 + i*.35, t*Math.PI/180]; };
// clothes in the air: one byDepth part each, so they sort against the door, basket and drawer in every view
function flying(st){
  const parts = [];
  CLOTHES.forEach((c, i) => {
    const w = whereIs(st, i); if (typeof w !== 'number') return;
    const a = drumPos(c), [bx,by,bz,bt] = basketPos(i), q = ease(w);
    const ctr = [a[0] + (bx-a[0])*q + 4*Math.sin(Math.PI*q), a[1] + (by-a[1])*q, a[2] + (bz-a[2])*q + 16*Math.sin(Math.PI*q)];
    const e2 = norm([q, 0, 1-q]);                           // stands up in the drum, lies flat in the basket
    parts.push({ at: ctr, svg: cloth3(c, ctr, [0,1,0], e2, c.heap[2]*Math.PI/180*(1-q) + bt*q + 2.2*Math.sin(Math.PI*q)) });
  });
  return parts;
}
const PL_M = { l:'#7cc4ea', m:'#5aa6d0', d:'#2f6d92' };
const bRing = (z, ins) => { const B = BASKET; return on(PZ(z), rrUV(B.x0+ins, B.y0+ins, B.x1-ins, B.y1-ins, B.r)); };   // PZ: u = x, v = y
const basketShadow = () => castShadow([...bRing(0, 1.5), ...bRing(BASKET.h, 0)]);
const basketAt = () => [(BASKET.x0 + BASKET.x1)/2, (BASKET.y0 + BASKET.y1)/2, BASKET.h/2];
function basket(st){
  const B = BASKET, ring = bRing;
  let s = '';
  const top = ring(B.h, 0), bot = ring(0, 1.5);
  s += loft(bot, top, n => toneI(n, PL_M));
  // slots in the walls that face the viewer
  let sl = '';
  if (facing([1,0,0]))  for (let y = B.y0 + 6; y <= B.y1 - 6; y += 4) sl += pd([[B.x1-.6, y, 3.5],[B.x1-.6, y, 7.5]], false);
  if (facing([-1,0,0])) for (let y = B.y0 + 6; y <= B.y1 - 6; y += 4) sl += pd([[B.x0+.6, y, 3.5],[B.x0+.6, y, 7.5]], false);
  if (facing([0,1,0]))  for (let x = B.x0 + 6; x <= B.x1 - 6; x += 4) sl += pd([[x, B.y1-.6, 3.5],[x, B.y1-.6, 7.5]], false);
  if (facing([0,-1,0])) for (let x = B.x0 + 6; x <= B.x1 - 6; x += 4) sl += pd([[x, B.y0+.6, 3.5],[x, B.y0+.6, 7.5]], false);
  s += `<path d="${sl}" fill="none" stroke="${PL_M.d}" stroke-width="1.6" stroke-linecap="round"/>`;
  s += hullInk([...bot, ...top], 1.4);
  // inside: floor + the clothes that have landed, lying flat
  let inside = fill(pd(top), PL_M.d) + fill(pd(ring(B.h - 3, 1)), mix(PL_M.d, '#000000', .2));
  CLOTHES.forEach((c, i) => { if (whereIs(st, i) !== 'basket') return; const [x,y,z,t] = basketPos(i); inside += cloth3(c, [x,y,z], [0,1,0], [1,0,0], t); });
  s += clipTo(top, inside);
  s += ink(pd(top), 1.4) + ink(pd(ring(B.h, 1.2)), .7);
  return s;
}
// detergent box: tips over the open drawer and pours powder into the main compartment
function soapBox(st){
  if (st.soapAnim == null) return '';
  const t = st.soapAnim, inn = Math.min(1, t/.2), out = t > .85 ? (t-.85)/.15 : 0;
  const tilt = (t < .2 ? 0 : t < .35 ? (t-.2)/.15 : t < .85 ? 1 : 1 - out) * 112 * Math.PI/180;
  const base = [W + DRAWER_MAX*.5, 59, 96 + 10*(1-ease(inn)) + 10*ease(out)], op = Math.min(inn, 1-out);
  const c = Math.cos(tilt), sn = Math.sin(tilt), wx = 6, wy = 9, h = 12;
  const X = ([x,y,z]) => [base[0] + x, base[1] + y*c - z*sn, base[2] + y*sn + z*c], R = ([x,y,z]) => [x, y*c - z*sn, y*sn + z*c];
  const BOX = matOf('#f08a2b');
  const F = [
    [[1,0,0],  [[wx/2,-wy/2,0],[wx/2,wy/2,0],[wx/2,wy/2,h],[wx/2,-wy/2,h]]],
    [[-1,0,0], [[-wx/2,-wy/2,0],[-wx/2,wy/2,0],[-wx/2,wy/2,h],[-wx/2,-wy/2,h]]],
    [[0,1,0],  [[-wx/2,wy/2,0],[wx/2,wy/2,0],[wx/2,wy/2,h],[-wx/2,wy/2,h]]],
    [[0,-1,0], [[-wx/2,-wy/2,0],[wx/2,-wy/2,0],[wx/2,-wy/2,h],[-wx/2,-wy/2,h]]],
    [[0,0,1],  [[-wx/2,-wy/2,h],[wx/2,-wy/2,h],[wx/2,wy/2,h],[-wx/2,wy/2,h]]],
    [[0,0,-1], [[-wx/2,-wy/2,0],[wx/2,-wy/2,0],[wx/2,wy/2,0],[-wx/2,wy/2,0]]] ];
  let s = '';
  for (const [n, q] of F){ const rn = R(n); if (!vis(rn)) continue;
    s += shape(q.map(X), n[2] === 1 ? '#fbf7ea' : toneI(rn, BOX), 1);
    if (n[0] === 1) s += fill(pd([[wx/2+.05,-wy/2,h*.45],[wx/2+.05,wy/2,h*.45],[wx/2+.05,wy/2,h*.7],[wx/2+.05,-wy/2,h*.7]].map(X)), '#fbf7ea'); }
  // powder stream from the open corner down into the drawer
  if (t > .33 && t < .87){
    const sp = X([0, -wy/2, h]), zb = DRW[3] - 1.2, ys = 51;
    s += `<path d="${pd([sp, [sp[0]-1, ys, zb]], false)}" fill="none" stroke="#6fa6e8" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="1.6 1.3" stroke-dashoffset="${f(-t*60)}"/>`;
  }
  return `<g opacity="${f(op)}">${s}</g>`;
}

/* ---------- state helpers ---------- */
const prog = st => PROGS[st.prog];
const fmt = seconds => '00:' + String(Math.max(0,Math.ceil(seconds))).padStart(2,'0');
const remaining = st => { const p = prog(st); return st.run ? Math.max(0,Math.ceil(p.T-st.tau)) : p.T; };

/* ---------- the drum seen through the opening ---------- */
const ringX = (x, r, n=36) => on(PX(x), ellUV(CY, CZ, r, r, n));
// how much the inner drum wall at angle a (in the y-z plane) faces the viewer (>0 = visible); view 0: -(cos a + sin a)
const wallVis = (dy, dz) => toward(rotV([0, -dy, -dz]));
function drum(st){
  const p = prog(st), t = st.tau, run = st.run;
  const A = st.reducedMotion ? 0 : run ? angleAt(p, t) : st.restA, om = run && !st.paused && !st.reducedMotion ? omegaAt(p, t) : 0, fast = Math.abs(om) > 7;
  let s = fill(pd(ringX(W - DRUM_D, RO)), '#2b3134');
  s += ink(pd(ringX(W - DRUM_D + .1, 5)), .8);
  // inner wall, darker further back
  const secs = [[0,7,0],[7,16,.18],[16,DRUM_D,.36]];
  for (const [a,b,k] of secs){
    const dm = { l:mix(STEEL.l,'#000000',k), m:mix(STEEL.m,'#000000',k), d:mix(STEEL.d,'#000000',k) };
    s += loft(ringX(W - a, RO), ringX(W - b, RO), n => toneI(n, dm), true);
  }
  // perforations (or motion streaks when spinning fast) and the three lifters
  const dep = [2.5, 6, 9.5, 13, 16.5, 20, 24];
  if (fast){
    for (const d of dep){ const arc = ellUV(CY, CZ, RO-.05, RO-.05, 48).filter(([y,z]) => wallVis(y-CY, z-CZ) > 0).map(([y,z]) => [W-d,y,z]);
      s += `<path d="${pd(arc,false)}" fill="none" stroke="#1d2224" stroke-width=".9" stroke-dasharray="1 2.4" opacity=".7"/>`; }
  } else {
    let dots = '';
    for (const d of dep) for (let i = 0; i < 24; i++){
      const a = A + (i + (d*.37 % 1)) / 24 * 2*Math.PI, cy = Math.cos(a), sz = Math.sin(a);
      if (wallVis(cy, sz) < .15) continue;
      const q = (da, dx) => [W - d + dx, CY + (RO-.05)*Math.cos(a+da), CZ + (RO-.05)*Math.sin(a+da)];
      dots += pd([q(-.035,-.45), q(.035,-.45), q(.035,.45), q(-.035,.45)]);
    }
    s += `<path d="${dots}" fill="#20262a"/>`;
  }
  for (let k = 0; k < 3; k++){
    const a = A + k * 2*Math.PI/3 + .4;
    if (wallVis(Math.cos(a), Math.sin(a)) < -.2) continue;
    const q = (r, da, d) => [W - d, CY + r*Math.cos(a+da), CZ + r*Math.sin(a+da)];
    const op = fast ? ' opacity=".45"' : '';
    s += `<g${op}>` + shape([q(RO,-.2,1), q(RO,-.2,DRUM_D-4), q(RO-2.4,0,DRUM_D-4), q(RO-2.4,0,1)], '#9aa3a6', .7)
       + shape([q(RO,.2,1), q(RO,.2,DRUM_D-4), q(RO-2.4,0,DRUM_D-4), q(RO-2.4,0,1)], '#b8c0c2', .7) + `</g>`;
  }
  // clothes: tumble on a circle around the drum axis, pinned to the wall when spinning
  const spread = run ? sstep(0, .9, t) * (1 - sstep(p.T - .8, p.T, t)) : 0;
  const spinK = run ? sstep(p.drain, p.drain + 1, t) * (1 - sstep(p.T - .8, p.T, t)) : 0;
  const items = CLOTHES.map((c, i) => ({ c, i })).filter(o => whereIs(st, o.i) === 'drum').map(({ c, i }) => {
    const [h0, hr, ht] = c.heap, even = -Math.PI/2 + i * 2*Math.PI/CLOTHES.length;
    const base = h0*Math.PI/180 * (1-spread) + even * spread;
    const ang = base + A * spread;
    const r = hr * (1-spread) + (9.5 + 2.2*Math.sin(A*1.3 + i*1.7)) * spread * (1-spinK) + 14.3 * spinK * spread;
    const psi = ht*Math.PI/180 + A * spread * (1 + .25*Math.sin(i));
    return { c, ang, r, psi };
  }).sort((a,b) => b.c.d - a.c.d);
  for (const o of items){
    if (fast) for (let g = 3; g >= 1; g--){ const ga = o.ang - Math.sign(om) * g * .26;
      s += cloth(o.c, CY + o.r*Math.cos(ga), CZ + o.r*Math.sin(ga), o.psi - Math.sign(om)*g*.26, .34 - g*.08); }
    s += cloth(o.c, CY + o.r*Math.cos(o.ang), CZ + o.r*Math.sin(o.ang), o.psi);
  }
  // water: translucent fill with a wavy top and a little foam
  const lv = run ? waterAt(p, t) : 0;
  if (lv > .01){
    const zl = CZ - RO - 1 + lv * 17, xw = W - 2, top = [];
    for (let y = CY + RO + 2; y >= CY - RO - 2; y -= 1)
      top.push([xw, y, zl + 1.1*Math.sin(y*.55 + t*7) + .6*Math.sin(y*.21 - t*4) + .07*(y-CY)*Math.sign(om)]);
    const poly = [...top, [xw, CY-RO-2, CZ-RO-3], [xw, CY+RO+2, CZ-RO-3]];
    s += fill(pd(poly), '#4f9fdc', 'opacity=".42"');
    s += `<path d="${pd(top,false)}" fill="none" stroke="#d7f0ff" stroke-width="1.2" stroke-linecap="round" opacity=".9"/>`;
    if (phaseAt(p,t) === 'wash') for (let i = 0; i < 9; i++){
      const y = CY - 13 + i*3.3 + Math.sin(t*3 + i)*1.2, z = zl + 1.1*Math.sin(y*.55 + t*7) + .3;
      s += fill(pd(on(PX(xw - .2), ellUV(y, z, 1 + (i%3)*.35, .8 + (i%2)*.3, 10))), '#ffffff', 'opacity=".85"');
    }
  }
  // gasket: rubber lip around the mouth of the drum
  s += loft(ringX(W, RO - 2.2), ringX(W - 3, RO - 2.2), n => toneI(n, RUBBER), true);
  s += fill(pd(ringX(W, RO)) + pd(ringX(W, RO - 2.2)), RUBBER.m, 'fill-rule="evenodd"') + ink(pd(ringX(W, RO - 2.2)), .9);
  return s;
}

/* ---------- the porthole door: bezel ring + glass, turning about a vertical hinge at its right edge ---------- */
const dP = (a,u,v,th) => [W + a*Math.cos(th) + u*Math.sin(th), hy - a*Math.sin(th) + u*Math.cos(th), v];
const dRing = (a, r, th, n=40) => ellUV(uc, CZ, r, r, n).map(([u,v]) => dP(a,u,v,th));
function dBox(a0,a1,u0,u1,v0,v1,m,th,w=1){
  const c = (a,u,v) => dP(a,u,v,th), nA = [Math.cos(th), -Math.sin(th), 0], nU = [Math.sin(th), Math.cos(th), 0];
  const F = [
    [nA, [c(a1,u0,v0),c(a1,u1,v0),c(a1,u1,v1),c(a1,u0,v1)]], [nA.map(x=>-x), [c(a0,u0,v0),c(a0,u1,v0),c(a0,u1,v1),c(a0,u0,v1)]],
    [nU, [c(a0,u1,v0),c(a1,u1,v0),c(a1,u1,v1),c(a0,u1,v1)]], [nU.map(x=>-x), [c(a0,u0,v0),c(a1,u0,v0),c(a1,u0,v1),c(a0,u0,v1)]],
    [[0,0,1], [c(a0,u0,v1),c(a1,u0,v1),c(a1,u1,v1),c(a0,u1,v1)]] ];
  return F.filter(([n]) => vis(n)).map(([n,q]) => shape(q, toneI(n,m), w)).join('');
}
const BEZEL = { l:'#f4f5f3', m:'#c9cfd0', d:'#8f989b' };
function door(st){
  const th = ease(st.door) * DOOR_MAX, nF = [Math.cos(th), -Math.sin(th), 0];
  let s = '';
  // hinge arms (behind the ring on the hinge side)
  for (const z of [CZ+9, CZ-13]) s += dBox(.5, 3.4, -1, 3, z, z+4, METAL, th, .9);
  s += loft(dRing(0, RB, th), dRing(BT, RB, th), n => toneI(n, BEZEL));
  if (vis(nF)){
    s += loft(dRing(1.5, RG, th), dRing(BT, RG, th), n => toneI(n, { l:'#d9dedf', m:'#aab2b4', d:'#7d8689' }), true);
    // glass: tint + streaks (contents were drawn earlier)
    const gl = dRing(1.5, RG, th);
    s += fill(pd(gl), '#cfe9f0', `opacity="${st.door > 0 ? .5 : .2}"`);
    const st1 = [[-9,-15],[-3,-15],[13,13],[7,13]].map(([u,v]) => dP(1.5, uc+u, CZ+v, th));
    const st2 = [[-0,-15],[2.5,-15],[18.5,13],[16,13]].map(([u,v]) => dP(1.5, uc+u, CZ+v, th));
    s += clipTo(gl, fill(pd(st1),'#ffffff','opacity=".36"') + fill(pd(st2),'#ffffff','opacity=".36"'));
    // front face of the ring
    const fo = dRing(BT, RB, th), fi = dRing(BT, RG, th);
    s += `<path d="${pd(fo)}${pd(fi)}" fill="${toneI(nF, BEZEL)}" fill-rule="evenodd"/>`;
    s += ink(pd(dRing(BT+.05, RG + 3.2, th)), .7) + ink(pd(fi), 1.5) + ink(pd(fo), 1.8);
    // handle on the opening edge (screen left)
    s += dBox(BT-1, BT+2, 2*RB - 2, 2*RB + 3, CZ - 6.5, CZ + 6.5, BEZEL, th, 1.1);
    s += dBox(BT+2, BT+2.6, 2*RB, 2*RB + 2.5, CZ - 5, CZ + 5, matOf('#9aa3a6'), th, .8);
  } else {
    // inside of the door: back face of the ring and the glass bowl that pushes into the drum
    const bo = dRing(0, RB, th), bi = dRing(0, RG, th);
    s += `<path d="${pd(bo)}${pd(bi)}" fill="${toneI(nF.map(x=>-x), BEZEL)}" fill-rule="evenodd"/>` + ink(pd(bo), 1.8);
    s += fill(pd(bi), '#cfe9f0', 'opacity=".35"');
    const b0 = dRing(0, RG, th), b1 = dRing(-4, RG - 3.5, th), b2 = dRing(-6, RG - 8, th);
    s += `<g opacity=".72">` + loft(b0, b1, n => toneI(n, CLEAR)) + loft(b1, b2, n => toneI(n, CLEAR)) + fill(pd(b2), CLEAR.l) + `</g>`;
    s += ink(pd(b2), .9) + hullInk([...b0, ...b1, ...b2], 1.2);
    const gl = [[-4,-9],[-1.5,-9],[6,6],[3.5,6]].map(([u,v]) => dP(-5.2, uc+u, CZ+v, th));
    s += fill(pd(gl), '#ffffff', 'opacity=".45"');
  }
  return act('door', s);
}

/* ---------- detergent drawer ---------- */
function drawer(st){
  const s0 = ease(st.drawer) * DRAWER_MAX, xf = W + s0;
  const [y0,z0,y1,z1] = DRW;
  let s = '';
  if (s0 > .2){
    // tray body (only the part outside the machine can be seen)
    const by0 = y0 + .6, by1 = y1 - .6, bz0 = z0 + .6, bz1 = z1 - 1.2;
    const sw = facing([0,1,0]) ? by1 : by0;
    s += shape([[W,sw,bz0],[xf,sw,bz0],[xf,sw,bz1],[W,sw,bz1]], '#d6dadb', 1);   // side wall toward the viewer
    s += shape([[W,by0,bz1],[xf,by0,bz1],[xf,by1,bz1],[W,by1,bz1]], '#eef0f0', 1);   // rim
    // compartments: prewash | main (powder) | softener
    const comp = [[by0+.8, by0+5.2, '#3a3e40'], [by0+6, by1-5.4, '#3a3e40'], [by1-4.6, by1-.8, '#3a3e40']];
    const xa = W + .2, xb = xf - .9;
    if (xb > xa) comp.forEach(([a,b,c], i) => {
      let cell=shape([[xa,a,bz1],[xb,a,bz1],[xb,b,bz1],[xa,b,bz1]], c, .7);
      if (i === 1 && st.soapLvl > .02) cell += fill(pd([[xa,a+.6,bz1+.05],[xb-.6,a+.6,bz1+.05],[xb-.6,b-.6,bz1+.05],[xa,b-.6,bz1+.05]]), '#dfe9f7', `opacity="${f(Math.min(1, st.soapLvl*1.4))}"`) +
        `<path d="${[0,1,2,3,4,5].slice(0, Math.ceil(st.soapLvl*6)).map(k => pd(on(PZ(bz1+.1), ellUV(xa + (xb-xa)*(.2+.13*k), a+1.5+(k%3)*1.6, .35, .35, 6)))).join('')}" fill="#6fa6e8"/>`;
      if (i === 2) cell += fill(pd([[xa,a+.5,bz1+.05],[xb-.5,a+.5,bz1+.05],[xb-.5,b-.5,bz1+.05],[xa,b-.5,bz1+.05]]), '#c99de8', 'opacity=".9"');
      cell+=tx(xb+.02,(a+b)/2,bz1+.15,['I','II','✿'][i],1.8,'#f4f1d9',700);
      s+=act(['compartment-prewash','compartment-main','compartment-softener'][i],cell);
    });
  }
  // front plate
  const m = { l:'#f7f6f1', m:'#dcdad0', d:'#a8a597' };
  s += box(xf, y0+.2, z0+.2, xf + 1.4, y1-.2, z1-.2, m, toneI, 1.2);
  s += shape(on(PX(xf + 1.45), rrUV(y0 + 4, z0 + 1.6, y1 - 4, z0 + 3.4, .9)), '#3a3e40', .8);   // finger pull
  s += tx(xf + 1.5, (y0+y1)/2, z0 + 6.1, 'I  II  S', 2.6, '#6a6658', 700);
  return act('drawer', s);
}

/* ---------- control panel pieces ---------- */
function dial(st){
  const [y,z,r] = DIAL, F = W + .25;
  let s = cylX(F, F + 2.6, y, z, r, BEZEL, toneI, 1.2, 28);
  // ribbed edge marks
  // grip bar, pointing at the selected program
  const a = PROGS[st.prog].ang * Math.PI/180, ca = Math.cos(a), sa = Math.sin(a);
  const bar = [[-1.1,-4.3],[1.1,-4.3],[1.1,4.3],[-1.1,4.3]].map(([u,v]) => [y + u*sa + v*ca, z - u*ca + v*sa]);
  const B0 = on(PX(F + 2.6), bar), B1 = on(PX(F + 4.4), bar);
  s += loft(B0, B1, n => toneI(n, BEZEL)) + fill(pd(B1), BEZEL.l) + hullInk([...B0, ...B1], 1) + ink(pd(B1), .8);
  s += fill(pd(on(PX(F + 4.45), ellUV(y + 3.2*ca, z + 3.2*sa, .7, .7, 10))), RED);
  // program ticks + letters
  let t = '';
  PROGS.forEach((p, i) => {
    const pa = p.ang * Math.PI/180, sel = i === st.prog;
    t += fill(pd(on(PX(W + .3), ellUV(y + 6*Math.cos(pa), z + 6*Math.sin(pa), .7, .7, 10))), sel ? GREEN : '#b5b2a6');
    t += tx(W + .3, y + 8*Math.cos(pa), z + 8*Math.sin(pa) - .9, p.name[0], 2.6, sel ? INK : '#6a6658', 800);
  });
  return t + act('dial', s);
}
function display(st){
  const [y0,z0,y1,z1] = DISP, cy = (y0+y1)/2, p = prog(st);
  let s = shape(on(PX(W + .3), rrUV(y0, z0, y1, z1, 1.6)), '#1d2a26', 1.2);
  let l1, l2;
  if (st.done && !st.run){ l1 = 'DING!'; l2 = 'DONE'; }
  else if (st.run){ const ph = phaseAt(p, st.tau); l1 = st.paused ? 'PAUSE' : { fill:'FILL', wash:'WASH', drain:'DRAIN', rinse:'RINSE', spin:'SPIN' }[ph]; l2 = fmt(remaining(st)); }
  else { l1 = p.name; l2 = fmt(p.T); }
  s += tx(W + .4, cy, z0 + 5.6, l1, 2.5, '#8af0ae', 700);
  s += tx(W + .4, cy, z0 + 1.7, l2, 3.6, '#8af0ae', 800);
  return s;
}
function startBtn(st){
  const [y,z,r] = BTN, lit = st.run ? (st.paused ? AMBER : GREEN) : st.done ? GREEN : '#b5b2a6';
  let s = fill(pd(on(PX(W + .25), ellUV(y, z, r + 1, r + 1, 24))), lit) + ink(pd(on(PX(W + .25), ellUV(y, z, r + 1, r + 1, 24))), .9);
  s += cylX(W + .3, W + 2.4, y, z, r, BEZEL, toneI, 1.1, 24);
  const tri = [[y + 1, z - 1.4], [y + 1, z + 1.4], [y - 1.4, z]];
  s += fill(pd(on(PX(W + 2.45), tri)), INK);
  return act('start', s) + tx(W + .3, y, PANEL[1] + 1.4, 'START', 1.9, '#6a6658', 800);
}

/* ---------- the back (x = 0) and the right side (y = 0): only seen once the machine is turned ---------- */
const BK = PX(-.15);                                       // plane just proud of the back panel
function backFace(m){
  const tb = tone([-1,0,0], m), dk = mix(tb, '#000000', .06);
  let s = '';
  // service panel with vent slots and four screws
  s += shape(on(BK, rrUV(32, 24, 58, 64, 3)), dk, 1.2);
  for (const z of [55.5, 52, 48.5, 45]) s += shape(on(PX(-.2), rrUV(37, z, 53, z + 1.6, .8)), mix(tb, '#000000', .45), .7);
  for (const [u,v] of [[35,27],[55,27],[35,61],[55,61]]) s += screw(PX(-.2), u, v);
  // a row of screws holding the lid
  for (const u of [22, 36, 58]) s += screw(PX(-.2), u, 85.3, 1);
  // model / rating plate with a barcode
  s += shape(on(PX(-.2), rectUV(36, 7.5, 58, 19)), '#fbf7ea', .9);
  s += txB(-.3, 47, 15.8, 'TOI TU LAP', 2, INK, 800);
  s += txB(-.3, 47, 13, 'DEMO MODEL', 1.25, '#6a6658', 700);
  let bc = ''; for (let i = 0; i < 18; i++){ const u = 39 + i*.9; if (i % 3 !== 1) bc += pd([[-.25, u, 8.8],[-.25, u, 11.2]], false); }
  s += `<path d="${bc}" fill="none" stroke="${INK}" stroke-width=".7"/>`;
  return s;
}
function sideRight(m,look){                                // the -y side
  const sm = tone([0,-1,0], m), pl = PY(-.2), tc = sm === m.l ? m.m : sm;   // on a sunlit face the face colour vanishes on the decal
  let s = '';
  // big round decal with bubbles
  if(look.decoration==='plain'){
  s += shape(on(pl, rrUV(12, 36, W - 12, 64, 6)), mix(sm, '#ffffff', .12), 1.2);
  for (const [u,v,r] of [[W-20, 56, 3.4],[W-27, 59.5, 2],[W-25, 52.5, 1.4]]) s += shape(on(PY(-.25), ellUV(u, v, r, r, 16)), tc, .9);
  s += txR(W/2 - 3, -.3, 47, 'WASH', 4.6, tc, 800);
  s += txR(W/2 - 3, -.3, 41, 'DEMO', 2.6, tc, 800);
  }
  s+=surfaceDecoration(PY(-.25),[3,PL+RCR+1,W-3,H-RCR-1],look);
  // vent grille near the back, low down
  for (let k = 0; k < 6; k++){ const u = 7 + k*2.6; s += shape(on(PY(-.25), rrUV(u, 10, u + 1.2, 22, .6)), mix(sm, '#000000', .45), .7); }
  // warning sticker
  s += shape(on(PY(-.25), [[W-17, 12],[W-9, 12],[W-13, 19]]), '#f2c230', .9);
  s += txR(W - 13, -.3, 12.8, '!', 4, INK, 900);
  return s;
}

/* ---------- scene ---------- */
function scene(st,m,look){
  const p = prog(st);
  const FRONT = facing([1,0,0]), BACK = facing([-1,0,0]), LEFT = facing([0,1,0]), RIGHT = facing([0,-1,0]);
  const showBasket = st.door > .02 || st.laundry === 'basket' || st.xfer;
  let s = castShadow([...on(PX(0), OUT), ...on(PX(W), OUT)]);
  if (st.door > .02){ const th = ease(st.door) * DOOR_MAX; s += castShadow(dRing(0, RB, th, 24).concat(dRing(BT, RB, th, 24))); }
  if (showBasket) s += basketShadow();

  // spin shake: offset everything but the shadow
  const om = st.run && !st.paused && !st.reducedMotion ? omegaAt(p, st.tau) : 0, shake = Math.max(0, (Math.abs(om) - 8) / 12);
  const jx = shake * (.55*Math.sin(st.tau*97) + .3*Math.sin(st.tau*151)), jy = shake * (.45*Math.sin(st.tau*123 + 1));
  OX += jx; OY += jy;
  try {
    // feet
    s += byDepth([[5,D-5],[5,5],[W-5,D-5],[W-5,5]].map(([x,y]) => ({ at:[x,y,0], svg: cyl(x, y, 0, PL + .5, 2.6, RUBBER, toneI, 1, 16) })));

    // ---- the body ----
    let body = '';
    const X = PX(W);
    if (FRONT){
      // drum through the opening
      const inner = drum(st);
      body += clipTo(ringX(W, RO), st.door > .02 ? act('door', fill(pd(ringX(W, RO)), 'transparent') + inner) : inner);
      // drawer cavity
      const dr = rectUV(DRW[0], DRW[1], DRW[2], DRW[3]);
      body += fill(pd(on(PX(W), dr)), '#1f1d1a');
      // front face with its holes, then the control strip
      const frontPath=`${pd(on(X,OUT))}${pd(ringX(W,RO))}${pd(on(X,dr))}`,coat=bodyPaint(on(X,OUT),tone([1,0,0],m),m);
      body += coat.defs+`<path d="${frontPath}" fill="${coat.paint}" fill-rule="evenodd"/>`;
      body += surfaceDecoration(X,[0,PL,D,H],look,frontPath);
      body += ink(pd(ringX(W, RO)), 1.6);
      const pnl = on(PX(W + .15), rrUV(...PANEL, 4));
      body += `<path d="${pd(pnl)}${pd(on(PX(W + .15), dr))}" fill="${mix(tone([1,0,0], m), '#ffffff', .62)}" fill-rule="evenodd"/>`;
      body += ink(pd(pnl), 1.3) + ink(pd(on(PX(W + .15), dr)), 1.6);
      // service hatch + badge on the kick panel
      body += shape(on(PX(W + .15), rrUV(4.5, 7, 14.5, 12.5, 1.5)), mix(tone([1,0,0], m), '#000000', .06), 1);
      body += ink(pd(on(PX(W + .2), [[8,9.75],[11,9.75]]), false), 1);
      body += tx(W + .3, 46, 8.6, 'TOI TU LAP', 2.6, tone([1,0,0], m) === m.d ? m.l : m.d, 800);
    }
    if (BACK){
      const points=on(PX(0),OUT),coat=bodyPaint(points,tone([-1,0,0],m),m);
      body+=coat.defs+fill(pd(points),coat.paint)+surfaceDecoration(PX(-.1),[0,PL,D,H],look,pd(points))+backFace(m);
    }

    // outer body + side details
    body += extrude(OUT, 0, W, m, OUT_NORMALS);
    if (LEFT){
      const sm = tone([0,1,0], m);
      if(look.decoration==='plain'){
      body += shape(on(PY(D + .2), rrUV(12, 30, W - 12, 62, 6)), mix(sm, '#ffffff', .12), 1.2);
      const tc = sm === m.l ? m.m : sm;
      body += txY(W/2, D + .3, 49, 'WASH', 10, tc, 800);
      body += txY(W/2, D + .3, 40, 'DEMO', 4, tc, 800);
      }
      body+=surfaceDecoration(PY(D+.25),[3,PL+RCR+1,W-3,H-RCR-1],look);
      let v = ''; for (const z of [12, 16, 20]) v += pd([[14, D + .2, z], [W - 14, D + .2, z]], false);
      body += `<path d="${v}" fill="none" stroke="${INK}" stroke-width="1.4" stroke-linecap="round" opacity=".7"/>`;
    }
    if (RIGHT) body += sideRight(m,look);
    // top: a little care-label sticker
    const tp = PZ(H + .1);
    body += surfaceDecoration(tp,[2,RCR+1,W-2,D-RCR-1],look);
    body += shape(on(tp, rrUV(16, 18, 34, 44, 2)), '#fbf7ea', 1);
    for (const k of [0,1,2,3]) body += ink(pd(on(tp, [[29 - k*3.6, 22], [29 - k*3.6, k === 0 ? 40 : 35]]), false), k === 0 ? 1.1 : .7);

    // silhouette + the outline of whichever end panel faces us
    if (FRONT) body += ink(pd(on(X, OUT)), 2.2);
    if (BACK) body += ink(pd(on(PX(0), OUT)), 2.2);
    body += hullInk([...on(PX(0), OUT), ...on(PX(W), OUT)], 2.8);

    // ---- things in front of the front face ----
    let mounted = display(st) + dial(st) + startBtn(st);
    // little indicator icons above the porthole
    mounted += tx(W + .3, CY, PANEL[1] - 3.2, st.run ? 'LOCKED' : 'UNLOCKED', 1.9, st.run ? RED : '#6a6658', 800);
    for (const z of [CZ + 9, CZ - 13]) mounted += cyl(W + 1.6, hy + 1, z - .5, z + 4.5, 1.3, METAL, toneI, .9, 14);
    const th = ease(st.door) * DOOR_MAX, s0 = ease(st.drawer) * DRAWER_MAX;
    const parts = [
      { at: dP(BT/2, uc, CZ, th), svg: door(st) },
      showBasket && { at: basketAt(), svg: basket(st) },
      { at: [W + s0 + .7, (DRW[0]+DRW[2])/2, (DRW[1]+DRW[3])/2], svg: drawer(st) },   // pulled out, it sits in front of the door's top rim
      st.soapAnim != null && { at: [W + DRAWER_MAX*.5, 59, 100], svg: soapBox(st) },
      ...flying(st) ];
    const frontStuff = FRONT ? mounted + byDepth(parts) : byDepth(parts) + mounted;

    // whatever is on a face turned away goes BEFORE the body (it hides it; bits sticking out past the edge still show)
    if (FRONT) s += body + frontStuff;
    else s += `<g pointer-events="none" data-obscured="front">${frontStuff}</g>` + body;
    
  } finally { OX -= jx; OY -= jy; }
  return s;
}


  VIEW=0; RC=[W/2,D/2]; setLight(105);
  // Fit actual poses and their connected shadows, not an oversized 3D cuboid.
  const bodyPoints=[...on(PX(0),OUT),...on(PX(W),OUT)];
  const doorPoints=[...dRing(0,RB,0),...dRing(BT+4,RB+3,DOOR_MAX)];
  const basketPoints=[...bRing(0,1.5),...bRing(BASKET.h,0)];
  const allPoints=[...bodyPoints,...doorPoints,...basketPoints];
  for(const x of [W+3,W+21])for(const y of [38,79])for(const z of [72,120])allPoints.push([x,y,z]);
  const shadowPoints=[...bodyPoints,...doorPoints,...basketPoints].map(([x,y,z])=>[x+z*SH[0]*SHADOW_LEN/SHADOW_K,y+z*SH[1]*SHADOW_LEN/SHADOW_K,0]);
  const corners=[...allPoints,...shadowPoints].map(p=>P(...p));
  const minX=Math.min(...corners.map(p=>p[0])),maxX=Math.max(...corners.map(p=>p[0]));
  const minY=Math.min(...corners.map(p=>p[1])),maxY=Math.max(...corners.map(p=>p[1]));
  const vbW=maxX-minX+16,vbH=maxY-minY+14;
  OX=8-minX; OY=6-minY; INK_K=vbW/INK_REF_VB;
  const homeOX=OX,homeOY=OY;
  const pivot=P(RC[0],RC[1],H/2);
  // Compute one orbit envelope at construction, never a new fit during a drag.
  // Include intermediate door positions and both elevation limits, so opening a
  // door or crossing from front to rear cannot zoom or translate the machine.
  const movingDoor=[];
  for(let step=0;step<=8;step++){
    const angle=DOOR_MAX*step/8;
    movingDoor.push(...dRing(0,RB,angle),...dRing(BT+4,RB+3,angle));
  }
  const envelope=[...allPoints,...movingDoor];
  const bounds={x0:Infinity,y0:Infinity,x1:-Infinity,y1:-Infinity};
  const loElevation=Math.atan(1/Math.SQRT2)-.45,hiElevation=Math.atan(1/Math.SQRT2)+.5;
  const extendVertical=(radius,z,shift=0)=>{
    for(const sign of [-1,1]){
      const a=sign*radius+shift,b=H/2-z;
      const angles=[loElevation,hiElevation],critical=Math.atan2(a,b);
      for(let k=-1;k<=2;k++){const angle=critical+k*Math.PI;if(angle>loElevation&&angle<hiElevation)angles.push(angle);}
      for(const angle of angles){
        const y=pivot[1]+Math.sqrt(1.5)*(a*Math.sin(angle)+b*Math.cos(angle));
        bounds.y0=Math.min(bounds.y0,y);bounds.y1=Math.max(bounds.y1,y);
      }
    }
  };
  for(const [x,y,z] of envelope){
    const radius=Math.hypot(x-RC[0],y-RC[1]),halfWidth=Math.sqrt(1.5)*radius;
    bounds.x0=Math.min(bounds.x0,pivot[0]-halfWidth);bounds.x1=Math.max(bounds.x1,pivot[0]+halfWidth);
    extendVertical(radius,z);
  }
  for(const [x,y,z] of [...bodyPoints,...movingDoor,...basketPoints]){
    const radius=Math.hypot(x-RC[0],y-RC[1]),k=SHADOW_LEN/SHADOW_K;
    const shiftX=z*(SH[0]-SH[1])*k*C,shiftY=z*(SH[0]+SH[1])*k/Math.SQRT2;
    bounds.x0=Math.min(bounds.x0,pivot[0]+shiftX-Math.sqrt(1.5)*radius);
    bounds.x1=Math.max(bounds.x1,pivot[0]+shiftX+Math.sqrt(1.5)*radius);
    extendVertical(radius,0,shiftY);
  }
  const rotationFrame={x:bounds.x0-8,y:bounds.y0-8,width:bounds.x1-bounds.x0+16,height:bounds.y1-bounds.y0+16};
  const setCamera=camera=>{
    const view=normalizeLaundryCamera(camera);
    VIEW=view.yaw;PITCH=view.pitch;OX=homeOX;OY=homeOY;
    return view;
  };
  return {
    viewBox:`0 0 ${f(vbW)} ${f(vbH)}`,
    rotationViewBox:[rotationFrame.x,rotationFrame.y,rotationFrame.width,rotationFrame.height].map(f).join(' '),
    rotationFrame,
    project(point,camera={yaw:0,pitch:0,zoom:1}){
      const view=setCamera(camera),p=P(...point);
      return [pivot[0]+(p[0]-pivot[0])*view.zoom,pivot[1]+(p[1]-pivot[1])*view.zoom];
    },
    render(state,prefix='laundry-machine',camera={yaw:0,pitch:0,zoom:1},appearance){
      const view=setCamera(camera),look=normalizeLaundryMachineAppearance(appearance),material=laundryMachineColour(look.colour);
      _clipN=0;
      let drawing=inkScale(scene(state,material,look))
        .replace(/id="k(\d+)"/g,(_,id)=>`id="${prefix}-k${id}"`)
        .replace(/url\(#k(\d+)\)/g,(_,id)=>`url(#${prefix}-k${id})`);
      drawing=`<g data-washer-colour="${look.colour}" data-washer-decoration="${look.decoration}">${drawing}</g>`;
      // Zoom only changes when requested; it stays centred on the machine's axis.
      if(view.zoom!==1){
        drawing=`<g transform="translate(${f(pivot[0])} ${f(pivot[1])}) scale(${view.zoom.toFixed(4)}) translate(${f(-pivot[0])} ${f(-pivot[1])})">${drawing}</g>`;
      }
      return drawing;
    }
  };
}
