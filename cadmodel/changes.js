import {batches,group} from './geometry.js';
import {groups,tiles,barrier} from './structure.js';
export const kinds={
 wall:['墙体',4,.2,3.6,'#eee9df'],glass:['玻璃窗',3,.12,2.6,'#558da5'],column:['方柱',.65,.65,3.8,'#f1f3ee'],
 slab:['楼板',5,4,.2,'#d6c8b3'],stair:['楼梯',2,5,3.8,'#c7d3d6'],box:['方块',2,2,2,'#c59066'],
 round:['圆柱',.8,.8,3.8,'#e2e1d6'],tree:['乔木',3,3,5,'#669b64'],bench:['长椅',2,.65,.82,'#c18a56'],desk:['课桌',1.2,.65,.75,'#deb882']
};
export const empty=()=>({base:'zhimei-81',items:[],hidden:[]});
export function parts(scene,doc,live=false){
 const roots=[],b=batches(scene);
 for(const [i,g] of groups.entries()){
  const list=doc.items.filter(o=>o.floor===i);if(!list.length)continue;
  const root=group(scene,'model',g);roots.push(root);
  for(const o of list){
   const {x,y,z,w,h,d,kind}=o,c=parseInt(o.color.slice(1),16),a=o.angle*Math.PI/180,C=Math.cos(a),S=Math.sin(a);
   const pos=(u,v)=>[x+C*u-S*v,z+S*u+C*v];
   function form(u,t,v,l,e,f,tint=c,shape='box'){
    const [X,Z]=pos(u,v);
    b.form(shape,X,y+t,Z,l,e,f,tint,0,-a)
   }
   function platform(v,D,Y){
    if(!live)return;
    const r=[pos(-w/2,v-D/2),pos(w/2,v-D/2),pos(w/2,v+D/2),pos(-w/2,v+D/2)];
    const xx=r.map(p=>p[0]),zz=r.map(p=>p[1]);
    tiles.push([Y,[r],Math.min(...xx),Math.max(...xx),Math.min(...zz),Math.max(...zz)])
   }
   const dark=0x425962,ivory=0xf1f2eb;
   if(kind==='tree'){
    form(0,.3*h,0,.055*w,.6*h,.055*d,0x86614a,'pole');
    for(const k of [-1,1])form(k*.17*w,.61*h,0,.34*w,.27*h,.41*d,c,'leaf');
    form(0,.77*h,0,.35*w,.25*h,.39*d,c,'leaf')
   }else if(kind==='stair'){
    const n=Math.min(40,Math.ceil(h/.16));
    for(let j=1;j<=n;j++){
     const v=d*((j-.5)/n-.5);form(0,h*j/n-.13,v,w,.26,d/n+.002);platform(v,d/n+.001,y+h*j/n)
    }
   }else if(kind==='bench'||kind==='desk'){
    const seat=kind==='bench'?.5:.93;
    for(const k of [-1,1])form(k*.38*w,h*seat/2,0,w*.07,h*seat,d*.8,dark);
    form(0,h*seat,0,w,h*.11,d);
    if(kind==='bench')form(0,h*.76,d*.44,w,h*.5,d*.1)
   }else if(kind==='round')form(0,h/2,0,w/2,h,d/2,c,'pole');
   else{
    form(0,h/2,0,w,h,d);
    if(kind==='glass'){
     for(const k of [-1,0,1])form(k*w*.49,h/2,0,.045,h,d+.03,ivory);
     form(0,.76*h,0,w,.06,d+.03,ivory)
    }
    if(kind==='slab')platform(0,d,y+h)
   }
   if(live&&!['slab','stair'].includes(kind)){
    const r=kind==='tree'?.14:Math.min(w,d)/2;
    const p=kind==='tree'?[x,z]:w>=d?pos(r-w/2,0):pos(0,r-d/2);
    barrier(...p,2*x-p[0],2*z-p[1],y,y+h,r)
   }
  }
  b.flush(root)
 }
 return ()=>{for(const r of roots)r.dispose(false,true);b.dispose()}
}

