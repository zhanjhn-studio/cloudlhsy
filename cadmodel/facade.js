import {capture,changes} from './originals.js';
import {polygon,finMesh} from './geometry.js';
import curves from '../curves.json';

// Coordinates already reflect the DWG Y axis. Preserve signed major arcs too.
export function samples(verts){
 const out=[];
 for(let i=0;i<verts.length-1;i++){
  const [x,z,b]=verts[i],[u,v]=verts[i+1];
  out.push([x,z]);if(!b)continue;
  const k=(1-b*b)/(4*b),cx=(x+u)/2-(v-z)*k,cz=(z+v)/2+(u-x)*k;
  const theta=Math.atan2(z-cz,x-cx),radius=Math.hypot(z-cz,x-cx),sweep=4*Math.atan(b),count=Math.ceil(Math.abs(sweep)/.085);
  for(let j=1;j<count;j++){
   const a=theta+sweep*j/count;out.push([cx+radius*Math.cos(a),cz+radius*Math.sin(a)])
  }
 }
 out.push(verts.at(-1).slice(0,2));return out
}
export const running={x:(curves.track[0][0]+curves.track[1][0])/2,z:curves.track[0][1],a:curves.track[2][1],inner:(curves.track[0][0]-curves.track[1][0])/2};
export function architecture({scene,box,pole,form,wall,solid,sign,canvas,tree,bench,track,heights}){
 const porcelain=0xf7f8f7,metal=0xe0e5e6,shadow=0x374954,silver=0xb7c5c8,glazing=0x405a66;
 function panel(pts,top,t,c){polygon(scene,'canopy',[pts],top,t,c)}
 function run(pts,y,h,d,c,posts=false,collision=false){
  for(let i=1;i<pts.length;i++){
   const [a,b]=pts[i-1],[x,z]=pts[i],l=Math.hypot(x-a,z-b);
   if(l<.001)continue;
   box((a+x)/2,y,(z+b)/2,l+.025,h,d,c,-Math.atan2(z-b,x-a));
   const n=Math.ceil(l/.65);
   if(posts)for(let j=0;j<n;j++)box(a+(x-a)*j/n,y-.43,b+(z-b)*j/n,.034,.86,.034,silver);
   if(collision)for(let j=0;j<n;j++)solid(a+(x-a)*(j+.5)/n,y-.45,b+(z-b)*(j+.5)/n,.62,1,.62)
  }
 }
 function arc(x,z,r,start,end,n=30){
  return Array.from({length:n+1},(_,i)=>[x+r*Math.cos(start+(end-start)*i/n),z+r*Math.sin(start+(end-start)*i/n)])
 }
 // White, tapering fins descend from the roof along the side of each wing.
 function fin(topEdge,bottomEdge){
  const pts=[],faces=[];
  for(let i=0;i<topEdge.length;i++){
   pts.push(...topEdge[i],...bottomEdge[i]);
   if(i){let j=i*2;faces.push(j-2,j-1,j,j-1,j+1,j)}
  }
  finMesh(scene,pts,faces,porcelain)
 }
 // Join the upper white rim to a single smooth fin above the sports podium.
 const upper=[],bottom=[];
 for(let j=0;j<=96;j++){
  const t=j/96,a=1.56-1.96*t;
  const x=60+11.56*Math.cos(a),z=58.94+11.35*Math.sin(a);
  const taper=Math.max(0,1-t)**8;
  upper.push([x,24.14,z]);
  bottom.push([x+3.85*taper,23.06-15.15*taper,z+2.94*taper])
 }
 capture('skin',()=>fin(upper,bottom));
 const rim=[],tail=[];
 for(let j=0;j<=88;j++){
  const t=j/88,x=13.946+(upper[0][0]-13.946)*t,z=67.15+3.14*t**4;
  rim.push([x,24.14,z]);
  tail.push([x+3.85*t**7,23.06-15.15*t**7,z+.15+2.79*t**5])
 }
 capture('skin',()=>fin(rim,tail));
 // Low covered platform inside the south bend of the sports field.
 capture('yard',()=>{
 box(94.52,10.07,69.3,6,.27,2.56,0xc9827b);
 for(const x of [91.91,97.13])for(const z of [68.4,70.1]){
  pole(x,11.22,z,.075,2.58,metal);solid(x,11.22,z,.19,2.58,.19)
 }
 box(94.52,12.58,69.3,6.3,.23,2.83,0xc58480);
 for(const z of [67.9,70.71])box(94.52,12.52,z,6.55,.24,.13,porcelain);
 },{model:{name:'运动场看台'}});
 // School entrance under the occupied upper floors.
 const gold='#e1bd78',charcoal='#302d2c';
 capture('gate',()=>{
 panel([[48,2.6],[76,2.6],[76,11],[48,11]],5.3,.52,metal);
 for(let x=48;x<77;x+=4)box(x,4.57,7.55,.26,.48,8.5,metal);
 for(const x of [55.4,74.4]){
  pole(x,2.42,4,.81,4.84,porcelain);solid(x,2.42,4,1.5,4.84,1.5)
 }
 },{model:{name:'校门雨棚与柱'}});
 capture('gate',()=>{
 const gateName='深圳市龙华区实验学校教育集团至美校区';
 box(64.4,4.54,2.19,16.2,1.25,.49,0x302d2c);
 sign(gateName,64.4,4.72,1.93,15.76,.84,Math.PI,charcoal,gold);
 sign('Shenzhen Longhua Experimental School Education Group Zhimei Campus',64.4,4.16,1.92,15.62,.35,Math.PI,charcoal,gold);
 },{model:{name:'校名牌'}});
 capture('gate',()=>{
 box(64.6,5.68,2.15,23,1.04,1.45,porcelain);
 // Hexagonal returns with real depth across the grille, above the finer balustrade.
 box(64.6,7.35,3.42,21,2.67,.23,glazing);
 for(let j=0;j<26;j++){
  const cx=55.12+j*.754;
  for(let k=0;k<3;k++){
   const cy=6.39+.872*(k+.5*(j%2));
   for(let e=0;e<6;e++){
    const a=(e+.5)*Math.PI/3,x=cx+.435*Math.cos(a),y=cy+.435*Math.sin(a);
    if(x<55.4||x>73.75||y<6.17||y>8.75)continue;
    hEdge(x,y,a)
   }
  }
 }
 function hEdge(x,y,a){form('box',x,y,2.65,.512,.064,.245,porcelain,0,0,a+Math.PI/2)}
 for(let i=0;i<134;i++)box(54.52+i*.152,6.52,2.48,.029,.89,.038,metal);
 box(64.5,6.98,2.47,21.8,.069,.069,metal);
 const edge=Array.from({length:48},(_,j)=>{
  const t=j/47;return [52.6+23.6*t,2.12+4.7*(2*t-1)**6]
 });
 panel([...edge,[76.2,10],[52.6,10]],8.96,.62,porcelain);
 run(edge,8.91,.84,.24,porcelain);
 run(edge,9.76,.072,.076,metal,true);
 // Perforated bridge flows into the white outer skin at both ends.
 for(const side of [-1,1]){
  const a=[],b=[];
  for(let j=0;j<24;j++){
   const t=j/23,xx=64.4+side*(7+t*5.4),zz=2.07+t*t*6.45;
   a.push([xx,9.32-.42*t*t,zz]);b.push([xx,5.53+3.2*(1-t)**4,zz-.1])
  }
  fin(a,b)
 }
 },{model:{name:'蜂窝立面与连桥'}});
 for(const [x,z,r] of [[56.3,8.35,3.7],[73.6,8.5,2.85]]){
  capture('gate',()=>{
  const arcLine=arc(x,z,r,-Math.PI,0);
  panel(arcLine,3.63,.48,porcelain);
  run(arcLine,4.48,.09,.08,metal,true);
  for(const [a,b] of arcLine)box(a,4.04,b,.035,.9,.035,metal)
  },{model:{name:'入口弧形阳台'}})
 }
 capture('gate',()=>{
 wall(55.5,.45,7,6,.9,3,metal);
 sign('校 园 风 采',56,2.35,8.43,5.6,.61,Math.PI,'#465865','#f2efe7');
 for(let i=0;i<5;i++){
  box(54+i,1.48,8.4,.91,1.06,.15,0x407cc4);box(54+i,1.54,8.3,.75,.68,.1,i%2?0xe8eef3:0x98cde2)
 }
 },{model:{name:'校园展示栏'}});
 capture('yard',()=>{
 for(let j=0;j<15;j++){
  const x=54.24+j*.225,z=2.78-.85*Math.sin(Math.PI*j/14);
  pole(x,.15,z,.121,.3,metal);
  for(let k=-1;k<=1;k++)form('leaf',x+.057*k,.39+.03*k,z+.047*k,.101,.093,.12,k?0xca334c:0xf895a2)
 }
 },{model:{name:'入口花盆'}});
 capture('gate',()=>{
 form('leaf',55.77,1.62,3.02,.87,2.01,.66,0x82817b,.05,0,.11);
 for(let i=0;i<4;i++)sign('至美校区'[i],55.7+i*.047,2.64-i*.46,2.37,.47,.46,Math.PI,'#81807c','#d6392d');
 },{model:{name:'校名石'}});
 for(const z of [5.4,8.8,12.6])for(const x of [59.7,69.8]){
  capture('yard',()=>{
  const y=z>10?3.67:4.02;
  pole(x,y+.43,z,.024,.92,0xdd4030);form('leaf',x,y,z,.37,.34,.37,0xde3321);
  pole(x,y-.38,z,.067,.33,0xffad33)
  },{model:{name:'灯笼'}})
 }
 // Street edge: pale vertical railings, roadside trees and apartment blocks.
 for(const [a,b] of [[-4,54],[76,115]]){
  for(let x=a;x<b;x+=.24)box(x,1.26,.07,.064,2.52,.09,porcelain);
  box((a+b)/2,2.27,0,b-a,.08,.13,metal)
 }
 for(const [a,b] of [[-2,49],[79,114]]){
  for(let x=a;x<b;x+=6.2){
   capture('yard',()=>tree(x,-3.5,0,1.19),{model:{name:'行道树'}});capture('yard',()=>bench(x+1,-.89,0),{model:{name:'街边长椅'}});
   box(x+2.85,.66,-5.96,5.64,.067,.08,shadow);
   for(let k=0;k<14;k++)box(x+k*.41,.35,-5.96,.047,.71,.047,shadow)
  }
 }
 if(changes.sources&&!changes.live)return;
 box(55,-.01,-5.8,142,.09,.16,0xf3bf4a);
 for(let i=0;i<19;i++){
  const side=i%4,axis=(Math.floor(i/4)-2)*33+55;
  const x=side===0?-37:side===1?149:axis,z=side===2?-37:side===3?116:axis-18;
  const w=16+(i%3)*2,d=19,h=22+i*11%43;
  const front=side===2?1:-1;
  form('city',x,h/2,z,w,h,d,i%2?0xb7cbd4:0xded9ce);
  for(let y=3;y<h-1;y+=3.36){
   form('city',x,y,z+front*(d/2+.05),w-.83,1.62,.21,0x738d9e);
   form('city',x+(side===0?1:-1)*(w/2+.06),y,z,.23,1.65,d-.96,0x7898a8)
  }
  for(let k=-2;k<=2;k++)form('city',x+k*w*.19,h/2,z+front*(d/2+.26),.61,h,.44,0xd2dede)
 }
 // Windows on the outward faces are visible from the rotating aerial camera too.
 for(let i=0;i<19;i++){
  const side=i%4,axis=(Math.floor(i/4)-2)*33+55;
  const x=side===0?-37:side===1?149:axis,z=side===2?-37:side===3?116:axis-18;
  const w=16+(i%3)*2,d=19,h=22+i*11%43,front=side===2?1:-1;
  for(let y=3;y<h-1;y+=3.36){
   form('city',x,y,z-front*(d/2+.05),w-.83,1.62,.21,0x738d9e);
   form('city',x-(side===0?1:-1)*(w/2+.06),y,z,.23,1.65,d-.96,0x7898a8)
  }
  form('city',x,h+.68,z,w*.58,1.4,8,0xc6d7dc)
 }
}
