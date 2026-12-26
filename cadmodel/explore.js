import {Vector3,Matrix} from '@babylonjs/core/Maths/math.vector.js';
import {Plane} from '@babylonjs/core/Maths/math.plane.js';
import '@babylonjs/core/Culling/ray.js';
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
import {names,ordered,sheets,each,onPlate,safeSpot,openView} from './structure.js';
const $=id=>document.getElementById(id);
export const entries=[[34,38],[41,45],[65,12],[89,65.5],[79.1,37],[41,20.5],[41,20.5],[39,21],[20,20.7],[88,64],[31,20.6]];
export const elevText=['−8.90 / −9.60','−4.30 / −5.00 / −5.70','±0.00 / −0.75 / −1.20 / −2.10','+4.50 / +5.30','+8.30 / +9.90','+12.10','+15.90','+19.70','+23.40 / +23.90','+1.50','+25.80'];
export const caption=i=>sheets[i].code+' · '+names[i];
export function planPath(g,i,detail,overlay=false){
 const f=sheets[i];
 g.lineJoin='round';
 for(const [y,kind,rings]of f.plates){
  g.beginPath();
  for(const r of rings){r.forEach(([x,z],j)=>j?g.lineTo(x,z):g.moveTo(x,z));g.closePath()}
  g.fillStyle=({track:'#64bade',plaza:'#ecf0e5',garage:'#c5d4da',gym:'#efc491',library:'#fae1b8',atrium:'#ebe1d2',roof:'#e3e6e6',beds:'#96c679',wood:'#f3d2ae',court:'#c4e1d1',hall:'#dcaeaa'})[kind]||'#fffcf4';
  if(!overlay)g.fill('evenodd');g.lineWidth=detail?.16:.38;g.strokeStyle='#647d85';g.stroke()
 }
 if(i===4&&!overlay){
  g.beginPath();g.roundRect(81.2,12.7,26.6,61,13.3);g.fillStyle='#82bb70';g.fill();
  for(let k=0;k<5;k++){g.beginPath();g.roundRect(81.2-k,12.7-k,26.6+k*2,61+k*2,13.3+k);g.strokeStyle='#fff';g.lineWidth=.15;g.stroke()}
 }
 for(const [k,col,w]of [['park','#7e949e',.09],['furn','#c6a77f',.069],['steps','#739399',.1],['swing','#28837a',.09],['rails','#8aadb6',.12],['doors','#208c9b',.13],['glass','#3294ad',.15],['walls','#183d47',.17]]){
  if(!detail&&!['walls','steps','rails'].includes(k))continue;
  g.beginPath();each(f[k],(x,z,u,v)=>{g.moveTo(x,z);g.lineTo(u,v)});g.strokeStyle=col;g.lineWidth=detail?w:.37;g.stroke()
 }
 g.fillStyle='#143e50';each(f.columns,(x,z,u,v)=>g.fillRect(x,z,u-x,v-z));
}
export function viewer(stage,modeTo,warp,note){
 let selected=2,flat=false,down=null,dirty=true,active=false;
 const {ortho:camera,board}=stage,center=new Vector3();
 let theta=.24,pitch=1.065,scale=1,span=120,base=new Vector3(),side=0,up=0;
 const selector=$('floors');
 selector.innerHTML=ordered.map(i=>'<button data-i="'+i+'">'+sheets[i].code+'</button>').join('');
 selector.querySelectorAll('button').forEach(b=>b.onclick=()=>open(+b.dataset.i));
 const dir=new Vector3(),u=new Vector3(),v=new Vector3();
 function frame(){
  const aspect=innerWidth/innerHeight,horiz=span*(innerWidth<650?1.2:1.4)/scale;
  const height=Math.max(horiz/aspect,horiz*(selected===9?.53:.73),horiz*(selected>=5&&selected<=8?1.01:0));
  const w=height*aspect;
  camera.orthoLeft=-w/2;camera.orthoRight=w/2;camera.orthoTop=height/2;camera.orthoBottom=-height/2;camera.getProjectionMatrix(true);
  const angle=flat?0:theta,el=flat?Math.PI/2-.001:pitch;
  dir.set(Math.sin(angle)*Math.cos(el),Math.sin(el),Math.cos(angle)*Math.cos(el));
  u.set(Math.cos(angle),0,-Math.sin(angle));Vector3.CrossToRef(dir,u,v);
  u.scaleAndAddToRef(side,center.copyFrom(base));v.scaleAndAddToRef(up-height*(innerWidth<650?.006:.05),center);
  dir.scaleAndAddToRef(220,camera.position.copyFrom(center));camera.setTarget(center);camera.getViewMatrix(true)
 }
 function overlay(){
  const ink=$('ink');ink.hidden=!flat;if(!flat)return;
  const W=innerWidth,H=innerHeight,r=Math.min(devicePixelRatio,1.8),k=W/(camera.orthoRight*2);
  ink.width=Math.round(W*r);ink.height=Math.round(H*r);
  const g=ink.getContext('2d'),dx=W/2-center.x*k,dz=H/2-center.z*k;
  g.setTransform(k*r,0,0,k*r,dx*r,dz*r);
  planPath(g,selected,true,true);
  g.setTransform(r,0,0,r,0,0);
  g.font='bold '+(W<650?10:12)+'px "Microsoft YaHei",sans-serif';
  g.textBaseline='middle';g.textAlign='center';
  const used=[];
  for(const [x,z,name]of sheets[selected].marks){
   const a=dx+(x+1.45)*k,b=dz+z*k,w=g.measureText(name).width+12;
   if(a<w/2+6||a>W-w/2-6||b<62||b>H-66||used.some(([u,v,d])=>Math.abs(u-a)<(d+w)/2+3&&Math.abs(v-b)<23))continue;
   used.push([a,b,w]);g.fillStyle='#113d49e8';g.beginPath();g.roundRect(a-w/2,b-10,w,20,6);g.fill();
   g.fillStyle='#fff';g.fillText(name,a,b+.5)
  }
 }
 function open(i){
  if(!stage.webgl){note('当前浏览器仅支持平面地图');return}
  if($('panel').open)$('panel').close();
  if(!active)modeTo('slice',true);
  active=true;selected=i;stage.select(i);dirty=true;
  $('study').hidden=false;
  base.set(i===9?93:i===10?33:i>=5?38:56,sheets[i].base,i===9?66:i===10?19:i>=5?40:42);
  span=i===9?42:i===10?72:i>=5?85:123;
  board.position.set(base.x,base.y-(i===2?2.8:1.65),base.z);
  scale=1;side=up=0;
  $('levelName').textContent=caption(i);$('sheet').textContent=sheets[i].source+'    ·    '+elevText[i]+' m';
  for(const b of selector.children){b.setAttribute('aria-pressed',String(i===+b.dataset.i));if(i===+b.dataset.i)b.scrollIntoView({block:'nearest',inline:'center'})}
  frame()
 }
 function leave(){
  if(active)stage.select();
  active=false;$('study').hidden=true;$('ink').hidden=true;points.clear();down=null
 }
 function zoom(factor){scale=clamp(scale*factor,.65,7);dirty=true}
 function go(x,z){
  const loc=safeSpot(selected,x,z);
  if(loc){warp(...loc,openView(...loc));note(caption(selected),'点击楼层可继续查看其他楼层。')}
  else note('这里没有可站立的楼板','请在室内或平台上选择落点。')
 }
 const points=new Map(),dist=()=>{const [a,b]=[...points.values()];return b?Math.hypot(a.x-b.x,a.y-b.y):0};
 const scene=$('scene');
 scene.addEventListener('pointerdown',e=>{
  if(!active)return;e.stopImmediatePropagation();scene.setPointerCapture(e.pointerId);
  points.set(e.pointerId,{x:e.clientX,y:e.clientY});
  down={x:e.clientX,y:e.clientY,moved:points.size>1,pan:flat||e.shiftKey||e.button===2}
 },true);
 scene.addEventListener('contextmenu',e=>{if(active)e.preventDefault()});
 scene.addEventListener('pointermove',e=>{
  if(!active)return;e.stopImmediatePropagation();
  const q=points.get(e.pointerId);if(!q||!down)return;
  const dx=e.clientX-q.x,dy=e.clientY-q.y,prev=dist();
  q.x=e.clientX;q.y=e.clientY;
  if(Math.hypot(q.x-down.x,q.y-down.y)>4)down.moved=true;
  if(prev>1){zoom(dist()/prev);down.moved=true}
  if(down.pan||points.size>1){
   const unit=camera.orthoTop*2/innerHeight/(points.size>1?2:1);side=clamp(side-dx*unit,-span,span);up=clamp(up+dy*unit,-span,span)
  }else if(!flat){theta-=dx*.006;pitch=clamp(pitch+dy*.006,.3,1.54)}
  dirty=true
 },true);
 for(const end of ['pointerup','pointercancel','lostpointercapture'])scene.addEventListener(end,e=>{
  if(!active)return;e.stopImmediatePropagation();
  if(end==='pointerup'&&down&&!down.moved&&points.size===1){
   frame();
   const {engine,scene:world}=stage;
   const ray=world.createPickingRay(e.clientX*engine.getRenderWidth()/innerWidth,e.clientY*engine.getRenderHeight()/innerHeight,Matrix.IdentityReadOnly,camera);
   for(const [y,,rings]of sheets[selected].plates){
    const distance=ray.intersectsPlane(new Plane(0,1,0,-y));
    if(distance===null)continue;
    const pt=ray.origin.add(ray.direction.scale(distance));
    if(onPlate(pt.x,pt.z,rings)){go(pt.x,pt.z);break}
   }
  }
  points.delete(e.pointerId);if(!points.size)down=null
 },true);
 scene.addEventListener('wheel',e=>{if(active){e.preventDefault();e.stopImmediatePropagation();zoom(Math.exp(-e.deltaY*.001))}},{capture:true,passive:false});
 $('zoomIn').onclick=()=>zoom(1.28);$('zoomOut').onclick=()=>zoom(.78);
 $('flat').onclick=()=>{flat=!flat;side=up=0;document.querySelector('.basenote').textContent=flat?'图纸墙线与房间名称 · 拖动平移 · 点击楼板进入':'拖动旋转 · 双指或滚轮缩放 · 点击楼板进入';$('flat').textContent=flat?'立体视图':'正上方';dirty=true};
 $('centerView').onclick=()=>{theta=.24;pitch=1.065;open(selected)};
 $('goInside').onclick=()=>go(...entries[selected]);
 $('exitStudy').onclick=()=>modeTo('orbit',true);
 $('layers').onclick=()=>open(2);
 addEventListener('resize',()=>dirty=true);
 return {open,leave,invalidate(){dirty=true},get index(){return selected},render(){
  if(!dirty)return;dirty=false;frame();stage.scene.render();overlay();
  if(!stage.scene.isReady())dirty=true
 }}
}

