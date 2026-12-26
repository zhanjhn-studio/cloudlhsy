import {Matrix,Vector3} from '@babylonjs/core/Maths/math.vector.js';
import {Color3} from '@babylonjs/core/Maths/math.color.js';

// IDs are part of the saved model format. Count per floor/category, never per GPU batch.
export const changes={sources:null,live:null};
export const labels={walls:'墙体',glass:'玻璃窗',doors:'门框',rails:'栏杆',columns:'方柱',bay:'组合窗',
 plate:'楼板',edge:'楼板边栏',slab:'平台',stair:'楼梯',desk:'课桌',table:'长桌',seat:'座椅',case:'柜体',lunch:'餐桌椅',round:'圆桌',chair:'礼堂座椅',
 car:'车辆',tree:'乔木',planter:'花坛',bed:'种植池',bench:'长椅',sign:'标牌',court:'球场',detail:'其他构件',gate:'校门',skin:'建筑外立面',yard:'室外设施',landscape:'外围绿化'};
let floor,counts,current,nested=false;
export function loadPublished(doc){
 if(!doc.hidden.length&&!doc.overrides?.length)return;
 changes.live=doc;changes.sources=new Map();
 changes.wanted=new Set([...doc.hidden,...(doc.overrides||[]).map(v=>v.id)])
}
export function beginFloor(i){floor=i;counts={}}
export function source(){return current}
export function linked(data){if(current)data.source=current;return data}
export function meshPart(mesh){
 if(current)current.meshes.push(mesh);
 return mesh
}
function expand(b,x,y,z,w,h,d){
 b.left=Math.min(b.left,x-w);b.right=Math.max(b.right,x+w);
 b.bottom=Math.min(b.bottom,y-h);b.top=Math.max(b.top,y+h);
 b.near=Math.min(b.near,z-d);b.far=Math.max(b.far,z+d)
}
export function instancePart(shape,matrix,color){
 const b=current;
 if(!b)return;
 b.tint??=color;
 const a=matrix.m,s=shape==='pole'||shape==='leaf'?1:.5,t=shape==='leaf'?1:.5;
 const extent=j=>s*(Math.abs(a[j])+Math.abs(a[j+8]))+t*Math.abs(a[j+4]);
 expand(b,a[12],a[13],a[14],extent(0),extent(1),extent(2))
}
const min=n=>Math.max(.005,n);
export function capture(key,draw,options={}){
 if(!changes.sources||nested)return draw();
 const index=counts[key]??0;counts[key]=index+1;
 const id=options.id??floor+':'+key+':'+index;
 nested=true;
 try{
  if(changes.wanted&&!changes.wanted.has(id))return draw();
  const b=current={id,key,refs:[],meshes:[],left:Infinity,bottom:Infinity,near:Infinity,right:-Infinity,top:-Infinity,far:-Infinity};
  const value=draw();
  b.meshes=b.meshes.map(m=>{
   const matrix=m.computeWorldMatrix(true).clone(),box=m.getBoundingInfo().boundingBox;
   const c=box.centerWorld,d=box.extendSizeWorld;
   expand(b,c.x,c.y,c.z,d.x,d.y,d.z);
   const tint=m.material.diffuseColor.clone();
   b.tint??=parseInt(tint.toHexString().slice(1),16);
   return {m,matrix,tint}
  });
  if(!Number.isFinite(b.left))return value;
  b.model={floor,x:(b.left+b.right)/2,y:b.bottom,z:(b.near+b.far)/2,w:min(b.right-b.left),d:min(b.far-b.near),h:min(b.top-b.bottom),
   angle:0,color:'#'+b.tint.toString(16).padStart(6,'0'),name:labels[key],...options.model};
  b.rings=options.rings;b.walk=options.walk;
  changes.sources.set(id,b);
  return value
 }finally{nested=false;current=null}
}
export const grouped=(key,fn)=>(...args)=>capture(key,()=>fn(...args));
const zero=Matrix.Scaling(0,0,0);
export function transform(o,v){
 return Matrix.Translation(-o.x,-o.y,-o.z).multiply(Matrix.RotationY(o.angle*Math.PI/180))
  .multiply(Matrix.Scaling(v.w/o.w,v.h/o.h,v.d/o.d)).multiply(Matrix.RotationY(-v.angle*Math.PI/180))
  .multiply(Matrix.Translation(v.x,v.y,v.z))
}
export function point(b,x,z,y=0){
 if(!b?.delta)return [x,z,y];
 const p=Vector3.TransformCoordinates(new Vector3(x,y,z),b.delta);
 return [p.x,p.z,p.y]
}
export function applyOriginals(doc,preview=null){
 const targets=preview?[preview.b]:changes.sources.values();
 const updated=new Set(),hidden=new Set(doc.hidden),edits=new Map(doc.overrides?.map(v=>[v.id,v]));
 for(const b of targets){
  const v=preview?preview.value:edits.get(b.id),hide=hidden.has(b.id);
  if(!v&&!b.edited&&!b.hidden&&!hide&&b.stamp!==null)continue;
  const stamp=JSON.stringify(v);
  if(b.stamp===stamp&&b.hidden===hide)continue;
  b.stamp=preview?null:stamp;if(!preview)b.edited=v;b.hidden=hide;
  b.delta=v?transform(b.model,v):null;
  const tint=v&&v.color!==b.model.color?Color3.FromHexString(v.color):null;
  for(const [m,j,mat,colors,original]of b.refs){
   m.thinInstanceSetMatrixAt(j,hide?zero:b.delta?mat.multiply(b.delta):mat,false);
   if(tint)tint.toArray(colors,j*4);else colors.set(original,j*4);
   updated.add(m)
  }
  for(const {m,matrix,tint:original} of b.meshes){
   m.setEnabled(!hide);
   m.position.setAll(0);m.rotation.setAll(0);m.scaling.setAll(1);
   m.setPreTransformMatrix(b.delta?matrix.multiply(b.delta):matrix);
   m.material.diffuseColor.copyFrom(tint||original);m.computeWorldMatrix(true)
  }
 }
 for(const m of updated){
  m.thinInstanceBufferUpdated('matrix');m.thinInstanceBufferUpdated('color');
  m.thinInstanceRefreshBoundingInfo(true)
 }
}

