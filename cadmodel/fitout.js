import {capture} from './originals.js';
import {polygon} from './geometry.js';

// Footprints are plotted symbols. Heights, finishes and occupied parking bays are illustrative.
export function fittings(root,f,h,at){
 const {box,pole,form,solid}=h;
 for(const [kind,x,z,w,d,angle]of f.fittings){
  const y=at(x,z);if(y==null)continue;
  const cs=Math.cos(angle),sn=Math.sin(angle);
  function part(u,b,v,a,c,e,col){
   box(x+cs*u-sn*v,y+b,z+sn*u+cs*v,a,c,e,col,-angle)
  }
  capture(kind,()=>{
  if(kind==='seat'){
   part(0,.24,0,.09,.45,.09,0x5a747f);part(0,.44,0,w,.085,d,0x578ca1);
  }else if(kind==='case'){
   part(0,.46,0,w,.92,d,0xb39c7c);part(0,.945,0,w+.01,.05,d+.02,0xf6e6c8)
  }else if(kind==='round'){
   pole(x,y+.385,z,.081,.74,0x52626b);pole(x,y+.76,z,w/2,.075,0xe7cda5)
  }else{
   part(0,.755,0,w,.075,d,f.code==='6F'?0xc99e77:0xe5bf8b);
   for(const dir of [-1,1])part(dir*w*.38,.36,0,.053,.72,d*.78,0x667a86);
   if(kind==='lunch')for(const dir of [-1,1]){
    part(0,.44,dir*.66,w,.1,.36,0x389288);
    for(const side of [-1,1])part(side*w*.35,.21,dir*.66,.08,.42,.28,0x576d79)
   }
   if(f.code==='6F'&&w>1.35){
    part(0,.94,.09,.12,.32,.12,0x324951);part(0,1.15,.09,.55,.35,.045,0x304b5d)
   }
  }
  })
 }
 for(const outline of f.bedsCAD||[]){
  capture('bed',()=>{
  polygon(root,'raised bed',[outline],f.base+.42,.42,0xf5f4ea);
  polygon(root,'planting',[outline],f.base+.45,.035,0x74a561);
  outline.forEach(([x,z],j)=>{if(j%3===0)form('leaf',x,f.base+.54,z,.28,.2,.24,0x689f69)})
  })
 }
 if(!f.baysCAD)return;
 for(const [j,[x,z,a]]of f.baysCAD.entries()){
  if(j%5!==2||x>69)continue;
  const cs=Math.cos(a),sn=Math.sin(a),y=-8.9;
  const color=[0x4279a0,0xebece6,0xbfcad2,0xe59045,0x344f62,0xc25949][j%6];
  const piece=(u,b,v,w,t,d,c)=>box(x+cs*u-sn*v,y+b,z+sn*u+cs*v,w,t,d,c,-a);
  capture('car',()=>{
  piece(0,.57,0,4.18,.7,1.77,color);piece(0,1.11,0,2.44,.54,1.59,0x344759);
  piece(0,1.39,0,2.28,.085,1.65,color);
  solid(x,y+.7,z,Math.abs(cs)*4.1+Math.abs(sn)*1.7,1.4,Math.abs(sn)*4.1+Math.abs(cs)*1.7);
  for(const b of [-1,1]){
   piece(2.1,.65,.56*b,.06,.18,.43,0xfff3be);
   piece(-2.1,.65,.56*b,.06,.18,.43,0xd34f40);
   piece(0,1.1,.802*b,.09,.53,.035,color);
   for(const dir of [-1,1]){
    const u=dir*1.32,v=b*.825;
    form('pole',x+cs*u-sn*v,y+.32,z+sn*u+cs*v,.32,.24,.32,0x203140,Math.PI/2,-a,0)
   }
  }
  })
 }
}
