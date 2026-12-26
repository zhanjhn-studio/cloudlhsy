import {changes,capture,source,linked,point} from './originals.js';
export {changes};
import {fittings} from './fitout.js';
import {group,polygon,inlays} from './geometry.js';
import sheets from './sheets.json';
export {sheets};
export const ordered=[0,1,2,9,3,4,5,6,7,8,10];
export const names=['地下车库','下沉广场与礼堂','入口与风雨操场','教学区与图书馆','教学区与运动场','教学区与露台','教学与社团','办公与会议','屋顶种植园','一层局部夹层','屋顶构架'];
export const groups=[],ramps=[],tiles=[],grid=new Map();
const zero=0xffffff,porcelain=0xf6f9fa,navy=0x344e61,glass=0x557d90,mint=0x288982,sand=0xe6bd8c,ice=0xcbd8de;
const color={wood:0xd6ab76,court:0xd7e1db,beds:0x7fac57,floor:0xe9e7de,plaza:0xebe9de,roof:0xdadee0,frame:porcelain,atrium:0xf0e1ce,garage:0x8496a4,hall:0x334960,library:0xe0cfb6,class:0xe4ded4,gym:0x89b9c1};
export const each=(a,fn)=>{for(let i=0;i<a.length;i+=4)fn(a[i]/1000,a[i+1]/1000,a[i+2]/1000,a[i+3]/1000)};
export function attach(i,scene){
 return groups[i]=group(scene,sheets[i].code)
}
export function isolate(i=null){
 groups.forEach((g,j)=>g.setEnabled(i===null||j===i))
}
export function inside(x,z,r){
 let yes=false;
 for(let i=0,j=r.length-1;i<r.length;j=i++){
  const a=r[i],b=r[j];
  if((a[1]>z)!=(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])yes=!yes
 }
 return yes
}
export function onPlate(x,z,rings){return inside(x,z,rings[0])&&!rings.slice(1).some(r=>inside(x,z,r))}
function sector(x,z){return Math.floor(x/4)*100+Math.floor(z/4)}
const pending=[];
export function barrier(x,z,u,v,lo,hi,r=.05,b=source()){
 if(b&&source()){pending.push([x,z,u,v,lo,hi,r,b]);return}
 if(b?.hidden)return;
 if(b?.delta){
  const length=Math.hypot(u-x,v-z);
  [x,z,lo]=point(b,x,z,lo);[u,v,hi]=point(b,u,v,hi);
  const area=b.edited.w*b.edited.d/(b.model.w*b.model.d);
  r*=length?area*length/Math.max(.000001,Math.hypot(u-x,v-z)):Math.sqrt(area)
 }
 const pad=Math.max(1,r+.22);
 const item=[x,z,u,v,lo,hi,r];
 for(let a=Math.floor((Math.min(x,u)-pad)/4);a<=Math.floor((Math.max(x,u)+pad)/4);a++)
  for(let b=Math.floor((Math.min(z,v)-pad)/4);b<=Math.floor((Math.max(z,v)+pad)/4);b++){
   const key=a*100+b;if(!grid.has(key))grid.set(key,[]);grid.get(key).push(item)
  }
}
export function blocked(x,y,z){
 if(x< -4.8||x>114.9||z< -17.8||z>79.84)return true;
 for(const [a,b,c,d,lo,hi,r]of grid.get(sector(x,z))||[]){
  if(y>=hi-.035||y+1.62<=lo)continue;
  const dx=c-a,dz=d-b,t=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));
  if((x-a-t*dx)**2+(z-b-t*dz)**2<(.209+r)**2)return true
 }
 return false
}
export function finish(solids,slopes,decks){
 for(const args of pending)barrier(...args);
 pending.length=0;
 for(const rect of solids){
  const [a,b,c,d,lo,hi]=rect,x=(a+b)/2,z=(c+d)/2;
  if(b-a>d-c)barrier(a,z,b,z,lo,hi,Math.min(.65,(d-c)/2),rect.source);
  else barrier(x,c,x,d,lo,hi,Math.min(.65,(b-a)/2),rect.source)
 }
 for(const slope of slopes){
  const b=slope.source;
  if(b?.hidden)continue;
  if(b?.delta){
   slope[4]=point(b,0,0,slope[4])[2];slope[5]=point(b,0,0,slope[5])[2];
   slope.inverse={delta:b.delta.clone().invert()}
  }
  ramps.push(slope)
 }
 for(const deck of decks){
  const [a,b,c,d,y]=deck;
  const tile=[y,[[[a,c],[b,c],[b,d],[a,d]]],a,b,c,d];
  tile.source=deck.source;tiles.push(tile)
 }
 for(let i=tiles.length-1;i>=0;i--){
  const row=tiles[i],b=row.source;
  if(b?.hidden){tiles.splice(i,1);continue}
  if(!b?.delta)continue;
  const rings=row[1].map(r=>r.map(([x,z])=>point(b,x,z).slice(0,2)));
  const xx=rings[0].map(p=>p[0]),zz=rings[0].map(p=>p[1]);
  tiles[i]=[point(b,0,0,row[0])[2],rings,Math.min(...xx),Math.max(...xx),Math.min(...zz),Math.max(...zz)]
 }
}
export function floorAt(x,z,limit){
 let best=z<2.1&&limit>=0?0:-Infinity;
 for(const [y,r,a,b,c,d]of tiles)if(y>best&&y<=limit&&x>=a&&x<=b&&z>=c&&z<=d&&onPlate(x,z,r))best=y;
 for(const ramp of ramps){
  const [a,b,c,d,y,h,side]=ramp;
  let u=x,v=z;if(ramp.inverse)[u,v]=point(ramp.inverse,x,z);
  if(u<a||u>b||v<Math.min(c,d)||v>Math.max(c,d))continue;
  const value=y+(h-y)*(side?(u-a)/(b-a):(v-c)/(d-c));
  if(value<=limit)best=Math.max(best,value)
 }
 return best
}
export function level(x,y,z){
 if(y< -7.35)return 0;if(y< -3.1)return 1;
 if(y<1.44)return 2;if(y<3.3&&x>=75&&z>=57)return 9;
 if(y<4.35)return 2;if(y<8.16)return 3;if(y<11.98)return 4;
 if(y>=25.65)return 10;return Math.min(8,5+Math.floor((y-11.98)/3.8))
}
export function safeSpot(i,x,z,preferred){
 const f=sheets[i];
 for(let j=0;j<60;j++)for(let k=0;k<(j?18:1);k++){
  const u=x+Math.cos(k*.349)*j*.17,v=z+Math.sin(k*.349)*j*.17;
  for(const [h,,rings]of f.plates){
   if(preferred!=null&&Math.abs(h-preferred)>.08||!onPlate(u,v,rings))continue;
   if(!blocked(u,h,v)&&Math.abs(floorAt(u,v,h+.31)-h)<.04)return [u,h,v]
  }
 }
}
export function height(i,x,z){
 for(const [h,,r]of sheets[i].plates)if(onPlate(x,z,r))return h;
 if(i<=1)return sheets[i].base-(x>71.396?.7:0);
 if(i===2&&x>=75.5&&x<110.6&&z>=12&&z<74.9)return z>=58.35?-2.1:-1.2;
 if(i===3&&x>=74.2)return 5.3;
 if(i===4&&x>=71.65)return 9.9;
 return sheets[i].base
}
export function ceiling(i,x,z){
 if(i===0)return height(1,x,z);
 if(i===1)return height(2,x,z);
 if(i===2&&x>81.84&&z>=58.3)return 1.5;
 if(i===9)return 5.3;
 if(i===2&&x>=75&&z>11&&z<49.75)return 9.9;
 if(i===8)return 25.8;
 if(i===10)return 26.55;
 return height(i+1,x,z)
}
function deck(i,root,y,kind,rings,h){

 const xx=rings[0].map(p=>p[0]),zz=rings[0].map(p=>p[1]);
 const l=Math.min(...xx),r=Math.max(...xx),a=Math.min(...zz),b=Math.max(...zz);
 capture('plate',()=>{
 polygon(root,kind,rings,y,.225,color[kind]||porcelain);
 tiles.push(linked([y,rings,l,r,a,b]));
 if(kind==='track'||kind==='plaza'){
  const track=kind==='track';
  polygon(root,kind+' surface',rings,y+.009,0,0xffffff,track?h.track:h.paving,
   (x,z)=>track?[(x-71.646)/41.87,1-(z-6.93)/72.71]:[x/120,-z/82])
 }
 if(i>=3&&i<9&&kind!=='beds'){
  for(const ring of rings)for(let j=0;j<ring.length;j++){
   const [x,z]=ring[j],[u,v]=ring[(j+1)%ring.length],d=Math.hypot(x-u,z-v);
   if(d<.042)continue;
   const a=-Math.atan2(v-z,u-x),cx=(x+u)/2,cz=(z+v)/2;
   if(cx>55.9&&cx<60.3&&cz>10.6&&cz<16.25)continue;
   if(cx<6.1&&cz>26.9&&cz<30.8||cx>14.1&&cx<19.82&&cz>50.8&&cz<54.8||cx>107.2&&cx<110&&cz>60.1&&cz<64.7)continue;
   if(i===8&&ring!==rings[0])continue;
   if(i===3&&cx>92.48&&cx<101.8&&cz>=59&&cz<66.4)continue;
   if((i===3||i===4)&&cx>=60.39&&cx<75.2&&cz>19&&cz<64)continue;
   if(i===5&&cx>56&&cx<59&&cz<=24.1&&cz>=22||i===6&&cx>52&&cx<56&&cz<38.6&&cz>=36.4||i===7&&cx>48&&cx<52&&cz>52&&cz<55.2)continue;
   if(i===8&&cx>11.4&&cx<14.2&&cz>32&&cz<50.3)continue;
   h.box(cx,y-.16,cz,d+.03,.46,.24,zero,a);
   if(i!==8||kind==='roof'){
    h.box(cx,y+.29,cz,d+.035,.65,.16,porcelain,a);
    h.box(cx,y+.95,cz,d+.025,.065,.085,navy,a);
    for(let n=0;n<Math.ceil(d/.46);n++){
     const t=n/Math.ceil(d/.46);h.box(x+t*(u-x),y+.78,z+t*(v-z),.035,.35,.035,ice)
    }
   }
  }
 }
 },{rings,walk:y,model:{x:(l+r)/2,z:(a+b)/2,y:y-.225,w:r-l,d:b-a,h:.225,name:({track:'空中运动场',roof:'屋面',plaza:'广场',garage:'车库楼板'})[kind]||'楼板'}})
}

export function structure(i,root,h){
 const f=sheets[i],{box,wall,solid,sign,ground,canvas,tree,bench,planter,ramp,slab,slopes,pole}=h;
 for(const [y,k,r]of f.plates)deck(i,root,y,k,r,h);
 function line(x,z,u,v,kind,id){
  const dx=u-x,dz=v-z,d=Math.hypot(dx,dz),cx=x+dx/2,cz=z+dz/2,rot=-Math.atan2(dz,dx);
  // The west part of the mezzanine sheet repeats ground floor walls in projection.
  if(i===9&&cx<81.8)return;
  const y=height(i,cx,cz);
  // Below the auditorium, partitions terminate at the raked seating slab.
  const beneath=i===0&&cx>77.6&&cx<101&&cz>20.1&&cz<43.9;
  const beneathLanding=i===0&&cx>=60&&cx<71.1&&cz>=41&&cz<41.5;
  const underCourt=i===1&&cx>31&&cx<51.6&&cz>=30&&cz<33.69;
  const top=underCourt?-.36-Math.max(0,cz-30.681)*.56:beneathLanding?-7.17:beneath?Math.max(y,-6.1-Math.max(0,cx-81.5)*.208):ceiling(i,cx,cz),H=top-y-.15;
  if(H<.3)return;
  const bar=(lo,hi,w,c)=>box(cx,y+(lo+hi)/2,cz,d+.018,hi-lo,w,c,rot);
  capture(kind,()=>{
  if(kind==='walls'){
   bar(0,H,.073,i<2?0xe3ecec:0xf4f3ed);
   if(d>1.2)bar(0,.145,.086,i<2?mint:0xa7babd);
   barrier(x,z,u,v,y,top);
  }else if(kind==='glass'){
   if(d<.29)return;
   bar(0,H,.094,Math.sin(cx+cz)>.4?0x557d90:0x456778);
   bar(.76,.86,.115,ice);bar(H*.79,H*.81,.114,ice);
   bar(.02,.15,.14,navy);
   const n=Math.ceil(d/1.34);
   for(let j=0;j<=n;j++)box(x+dx*j/n,y+H/2,z+dz*j/n,.053,H,.137,ice,rot);
   barrier(x,z,u,v,y,top);
  }else if(kind==='doors'){
   if(d<.28)return;
   const k=Math.min(H*.83,2.65);
   bar(k,H,.09,porcelain);
   if(d>1.65&&!(i===0&&cx>55&&cx<58&&cz>16&&cz<18)&&!(cx>70.3&&cx<71.2&&cz>50&&cz<58)){bar(.01,k,.05,glass);bar(.84,.9,.085,porcelain);bar(0,.64,.092,ice);barrier(x,z,u,v,y,top)}
   else if(d>.56)box(x,y+k/2,z,.059,k,.059,navy)
  }else if(kind==='rails'&&d>.48){
   if((i===1||i===2)&&(cx>30.8&&cx<51.55&&cz>=30.47&&cz<43.7||cx>35.9&&cx<51.5&&cz>67.2&&cz<73.64))return;
   if(!f.plates.some(([,,r])=>onPlate(cx,cz,r)))return;
   bar(.96,1.04,.055,navy);
   if(d>1.2)bar(.2,.25,.04,ice);
   box(x,y+.5,z,.04,1,.04,ice);
  }
  },{id,model:{x:cx,z:cz,y,w:Math.max(.005,d),d:kind==='walls'?.073:kind==='glass'?.094:kind==='doors'?.09:.055,
    h:kind==='rails'?1.04:H,angle:-rot*180/Math.PI}})
 }
 for(const k of ['walls','glass','doors','rails']){
  let n=0;
  each(f[k],(a,b,c,d)=>{
   const id=i+':'+k+':'+n++;
   line(a,b,c,d,k,id);
  })
 }
 let col=0;
 each(f.columns,(x,z,u,v)=>{
  const id=i+':columns:'+col++;

  const a=(x+u)/2,b=(z+v)/2,y=height(i,a,b),t=ceiling(i,a,b);
  if(i===9&&a<81.8)return;
  if(i<=1&&a>77&&a<110&&b>20&&b<44)return;
  capture('columns',()=>{
  wall(a,(y+t)/2,b,u-x,t-y,v-z,porcelain);
  if(i<2)box(a,y+1.22,b,u-x+.024,.46,v-z+.024,i===0?0x227abe:mint);
  },{id})
 });
 for(const [x,z,u]of f.bays||[]){
  const a=x+1.68,b=u-1.68,y=f.base,d=b-a;
  capture('bay',()=>{
  wall((a+b)/2,y+.46,z,d,.92,.15,0xe9e9df);
  box((a+b)/2,y+1.73,z,d,1.62,.07,glass);
  box((a+b)/2,y+3.12,z,u-x,1.15,.17,porcelain);
  for(let j=0;j<=5;j++)box(a+d*j/5,y+1.75,z,.064,1.72,.108,ice);
  for(const v of [x+.31,a,b,u-.31])box(v,y+1.28,z,.085,2.6,.21,navy);
  })
 }
 // Draw CAD treads, desk footprints, and parking markings as thin ground inlays.
 const verts=[],cols=[];
 for(const [k,tint]of [['steps',0x53778c],['park',0xffffff],['furn',0xaa8159],['swing',0x709995]]){

  each(f[k],(x,z,u,v)=>{
   const a=(x+u)/2,b=(z+v)/2;
   if(!f.plates.some(([,,r])=>onPlate(a,b,r)))return;
   const y=height(i,a,b)+.032;
   verts.push([x,y,z,u,y,v]);cols.push(tint)
  })
 }
 inlays(root,verts,cols);
 fittings(root,f,h,(x,z)=>f.plates.find(([,,r])=>onPlate(x,z,r))?.[0]);
 if(i===2)openCourts(root,h,f.lt06);
 dress(i,h)
}

function openCourts(root,h,sections){
 const {box,ramp,slab,pole}=h;
 for(let j=0;j<sections.length-1;j++){
  const [y,[a,b]]=sections[j],[ny,[c,d]]=sections[j+1];
  deck(2,root,y,'floor',[[a,b,d,c]],h);
  for(const [[x,z],[u,v]]of [[a,c],[b,d]]){
   const yaw=-Math.atan2(v-z,u-x),len=Math.hypot(x-u,z-v);
   pole(x,y+.51,z,.025,1.02,ice);
   h.form('box',(x+u)/2,(y+ny)/2+1,(z+v)/2,Math.hypot(len,y-ny)+.034,.066,.076,navy,0,yaw,Math.atan2(ny-y,len))
  }
 }
 // Three parallel runs. The wider alternate treads in the same drawing form stepped seating.
 for(const [top,end,z]of [[0,-1.675,30.681],[-1.675,-3.35,35.681],[-3.35,-5,40.681]]){
  for(const [x,w]of [[38.546,1.8],[43.546,1.8],[50.446,1.6]])ramp(x,w,z+3,z,end,top);
  if(z<40)slab(31.046,51.446,z+3,z+5,end,.22,porcelain);
  for(const [a,b]of [[31.046,37.446],[39.646,42.446],[44.646,49.446]]){
   for(let j=0;j<5;j++){
    const y=top+(end-top)*j/5;
    slab(a,b,z+.6*j,z+.6*j+.6,y,.38,ice);
    box((a+b)/2,y+.024,z+.6*j+.3,b-a,.048,.58,0xc59162)
   }
  }
 }
}


function dress(i,h){
 const {box,wall,solid,sign,pole,bench,tree,planter,slopes,slab,ramp,form}=h;
 const f=sheets[i];
 function cross(a,b,z,v,y,end){
  capture('stair',()=>{
  slopes.push(linked([a,b,z,v,y,end,true]));
  const n=Math.ceil(Math.abs(y-end)/.15),dx=(b-a)/n;
  for(let j=0;j<n;j++)box(a+dx*(j+.5),y+(end-y)*(j+.5)/n-.088,(z+v)/2,dx+.003,.175,v-z,j%2?ice:porcelain)
  })
 }
 if(i<8){
  // The two flights repeat around the same landing on the nine primary plans.
  const y=f.base,top=sheets[i+1].base,mid=(y+top)/2;
  ramp(56.971,2.05,16.191,12.831,y,mid);
  slab(55.946,60.246,10.681,12.831,mid,.18,ice);
  ramp(59.221,2.05,12.831,16.191,mid,top);
  sign(f.code+'    ↑    '+sheets[i+1].code,58.1,mid+1.36,10.85,2.81,.62,0,'#115f68')
 }
 if(i>=2&&i<8){
  const y=f.base,top=sheets[i+1].base,mid=(y+top)/2;
  for(const [left,a,b,z,w]of [[.89,2.686,6.046,26.931,1.8],[14.15,16.446,19.806,50.88,1.825]]){
   if(i===2&&a>10)continue;
   cross(a,b,z,z+w,mid,y);slab(left,a,z,z+2*w+.2,mid,.2,ice);
   cross(a,b,z+w+.2,z+2*w+.2,mid,top);
   box((a+b)/2,mid+.34,z+w+.1,b-a,top-y+.68,.095,porcelain)
  }
 }
 if(i===2||i===9){
  const y=i===2?-2.1:1.5,top=i===2?1.5:5.3,mid=(y+top)/2;
  ramp(107.87,1.25,60.17,63.031,y,mid);
  slab(107.246,109.946,63.031,64.631,mid,.18,ice);
  ramp(109.32,1.25,63.031,60.17,mid,top)
 }
 if(i<2){
  const y=f.base;
  if(i===0)cross(71.396,74.746,30.58,32.03,-8.9,-9.6);
  else{
   cross(71.396,74.746,44.831,49.231,-5,-5.7);
   cross(71.396,74.746,58.731,62.931,-5,-5.7);
   cross(71.396,74.746,71.83,73.63,-4.3,-5.7);
   ramp(39.8,2.1,65.5,66.931,-5,-4.3);
  }
  for(const z of [15,26,36,53,64,72]){
   for(let x=7;x<=107;x+=9){
    if((x>=76&&z<45&&z>=20)||(i===1&&((x>=23&&x<=54&&z>=26&&z<=53)||(z===72&&x>30&&x<69))))continue;
    const ceilingY=ceiling(i,x,z);
    box(x,ceilingY-.48,z,5.4,.12,.28,whiteLight);
   }
  }
 }
 if(i===0){
  sign('B2    /    地下车库',47,-6.36,38,6,.88,-Math.PI/2,'#145c74');
  slab(102.6,109.6,24.6,39.4,-8.8,.8,0xc98c52);
  for(let j=0;j<4;j++)slab(101+j*.4,101+(j+1)*.4,27,37,-9.4+.2*j,.25,sand);
  box(108.6,-5.1,32,.3,6,13.2,0x124960);
  sign('至 美 校 园',108.39,-4.9,32,10.8,2.65,-Math.PI/2,'#13576b','#fff5c6');
  for(let j=0;j<40;j++)box(109,-5.35,22.2+j*.5,.5,7.4,.49,j%2?0x9b2540:0xb73b51)
 }
 if(i===1){
  // Two flights share a landing. The B2 wall below is retained.
  ramp(62.95,1.6,41.13,37.6,-6.95,-5);
  ramp(64.97,1.6,37.6,41.13,-8.9,-6.95);
  slab(61.95,66,41.13,42.75,-6.95,.16,ice);
  slab(61.95,66,42.75,44.2,-5,.21,ice);
  sign('B2   地下车库 ↓',63.96,-2.5,37.6,4,.72,Math.PI,'#116974');
  for(let j=0;j<20;j++){
   const x=81.5+j*.94,y=-5.7-(j+1)*.195;
   slab(x,x+.94,20.1,43.9,y,.24,navy);
   for(const dir of [-1,1]){

    box(x+.47,y+.014,32+dir*1.04,.8,.023,.087,0xffd477);
    for(let k=0;k<15;k++){
     const z=32+dir*(1.8+.59*k);
     capture('chair',()=>{
     solid(x+.47,y+.51,z,.7,1,.59);
     box(x+.45,y+.26,z,.22,.51,.32,navy);
     box(x+.46,y+.49,z,.58,.17,.52,0xd85049);
     box(x+.18,y+.76,z,.14,.77,.54,j%3?0xa72b40:0xc74449)
     })
    }
   }
  }
  for(let x=80;x<109;x+=3.5){
   box(x,-1.7,32,.46,.5,23,navy);
   for(const z of [25,32,39])box(x,-1.98,z,.26,.08,4.6,whiteLight)
  }
  for(const z of [29,48,69])for(const x of [33,44,53]){
   if(z===69&&x===44)continue;
   const y=height(1,x,z);planter(x,z,y,5.3,2.1,true);tree(x,z,y+.42,.82,x===44);bench(x,z-1.76,y)
  }
  sign('下沉广场',43,-2.6,49,5.2,.9,Math.PI,'#197369');
  sign('多功能厅   /   600',76,-3.11,32,5.4,.72,-Math.PI/2);
  sign('校园餐厅',82,-3.1,50,5.2,.84,0,'#136361');
 }
 if(i===2){
  for(const z of [32.4,52.4])for(const x of [18,55]){
   if(x===18&&z>50)continue;
   planter(x,z,0,4.1,2.35,true);tree(x,z,.5,1.14);bench(x,z+2,0)
  }
  for(const [x,z]of [[17,42],[22,28],[46,27],[39,58],[60,69]])tree(x,z,0,.76);
  ramp(67.446,7,32.131,46.831,0,4.5);
  for(let j=0;j<10;j++){
   box(67.446,.45*j+.34,32.866+j*1.47,3,.47,1.46,0xb48059);
   box(67.446,.45*j+.595,32.866+j*1.47,3.05,.055,1.47,0xe2bc8a)
  }
  cross(71.9,75.6,20.24,27.2,0,-1.2);
  cross(77.94,81.846,68.53,72.63,0,1.5);
  for(const x of [84.9,109.65])ramp(x,1.55,56.9,55.13,-2.1,-1.2);
  for(const x of [77.8,107.2]){
   box(x,.52,31,.17,3.44,.17,navy);box(x,2.2,31,.14,1.22,1.86,zero);
   pole(x+(x<90?.48:-.48),1.85,31,.35,.08,0xde7859)
  }
  sign('风雨操场',76,2.44,24.7,4.2,.86,-Math.PI/2);
  sign('美术馆    ART',31,3.21,26.33,5.2,.82,0,'#bd632e');
  for(const z of [16.3,18.3,20.3,22.3]){
   box(34,1.52,z,.12,2.15,1.5,[0x0e9d89,0x3973ae,0xf0b55a,0xcf674e][Math.floor(z/2)%4])
  }
 }
 if(i===3){
  ramp(62.123,2.646,49.63,41.53,4.5,8.3);
  cross(71.6,74.3,50.2,57.6,4.5,5.3);
  sign('图书馆   LIBRARY',90,8,58.4,5.6,.8,Math.PI,'#136361')
 }
 if(i===9){
  cross(92.54,101.72,59.03,66.33,1.5,5.3);
  for(let j=0;j<10;j++)for(const z of [60.35,64.99]){
   box(93+j*.918,1.72+.38*j,z,.916,.47,2.62,0xbf8759);
   box(93+j*.918,1.98+.38*j,z,.916,.06,2.62,0xf1d2a7)
  }
 }
 if(i===4){
  cross(70.8,74.26,21.16,27.22,8.3,9.9);
  cross(70.8,75.02,50.29,56.63,8.3,9.9);
  ramp(57.496,2.7,34.93,23.98,8.3,12.1);
  for(const z of [21.4,65]){for(const x of [91.9,97.1])box(x,10.96,z,.14,2.1,.14,zero);box(94.5,12,z,5.36,.15,.14,zero)}
  for(const x of [74,112])for(const z of [13,43,73]){pole(x,13.6,z,.091,7.4,ice);box(x,17.3,z,.42,.84,2.4,navy)}
 }
 if(i===5)ramp(54.096,2.7,25.53,36.43,12.1,15.9);
 if(i===6)ramp(49.996,2.7,40.98,52.23,15.9,19.7);
 if(i===7)ramp(12.823,2.646,50.21,32.43,19.7,23.4);
 if(i>=3&&i<=7){
  for(const [x,z,name]of f.marks){
   if(!['普通教室','机动教室','计算机教室','科学教室','微格教室'].includes(name))continue;
   const north=z<30,xx=x+1.65,zz=north?14.3:62.6,y=f.base;
   const wallX=Math.round((xx-(north?22.6:18.7))/9.5)*9.5+(north?22.6:18.7);
   const m=wallX-4.55;
   box(m,y+1.58,zz,.14,1.7,4.4,0x225b55);
   box(m+.14,y+1.23,zz,.19,.07,4.7,sand);
   for(const dx of [-2.3,0,2.3])for(const dz of [-2.1,2.1]){
    box(wallX+dx,y+3.45,zz+dz,1.35,.09,.27,ice);
    box(wallX+dx,y+3.39,zz+dz,1.29,.04,.23,whiteLight)
   }
   sign(name,wallX,y+2.96,north?18.75:58.31,2.45,.59,north?0:Math.PI,'#11635e')
  }
 }
 if(i===8){
  for(let j=0;j<6;j++){
   const x=12.27+7.5*j;
   box(x,23.93,14.69,7.08,.065,8.02,j%2?0x87b540:0x92bd4f);
   for(let k=0;k<6;k++)box(x-2.85+k*1.14,24.01,14.69,.9,.125,7.76,k%2?0x88b74c:0x79ac43)
  }
  const onRoof=(x,z)=>f.plates.some(([,,r])=>onPlate(x,z,r));
  for(let x=2;x<72;x+=2)for(let z=46;z<74;z+=2){
   if(!onRoof(x,z))continue;
   if(onRoof(x+2,z))box(x+1,23.413,z,2,.022,.037,0xb6bec2);
   if(onRoof(x,z+2))box(x,23.413,z+1,.037,.022,2,0xb6bec2)
  }
  for(const z of [60,63.25])box(30,23.48,z,48,.145,.13,0xd19b9c);
  for(let k=0;k<14;k++)box(7+k*3.5,23.45,61.62,.28,.11,3.69,0xd4d8db);
  box(6.45,24.58,65.21,7.5,2.36,10.15,ice);
  box(6.45,25.81,65.21,7.78,.19,10.4,porcelain);
  for(let k=0;k<8;k++)box(10.22,24.69,61.7+k,.11,1.3,.88,navy);
  sign('屋顶种植园',34,24.89,18,4,.66,Math.PI,'#307141')
 }
 if(i===10){
  for(let j=0;j<=6;j++)box(8.52+j*7.5,25.8,14.8,1.03,.31,9.85,zero)
 }
}
const whiteLight=0xfffef0;


// At a map arrival, look towards the longest clear part of the room.
export function openView(x,y,z){
 let yaw=0,best=-1;
 for(let j=0;j<24;j++){
  const a=j*Math.PI/12;let score=0;
  for(const offset of [0,.24,-.24]){
   for(let d=.25;d<26;d+=.22){
    const u=x+Math.sin(a+offset)*d,v=z+Math.cos(a+offset)*d;
    if(blocked(u,y,v)||Math.abs(floorAt(u,v,y+.32)-y)>.4)break;
    score+=offset===0?2:1
   }
  }
  if(score>best){best=score;yaw=a}
 }
 return yaw
}

