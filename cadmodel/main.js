import {loadPublished} from './originals.js';
import {parts} from './changes.js';
import {Vector3} from '@babylonjs/core/Maths/math.vector.js';
import {setup} from './stage.js';
import {lapGame} from '../lap.js';
import {level,sheets,names,ordered,floorAt,blocked,safeSpot,onPlate,openView} from './structure.js';
import {viewer,entries,planPath,elevText,caption} from './explore.js';
import {stops} from './world.js';
const $=id=>document.getElementById(id),ui=document.body,canvas=$('scene'),panel=$('panel');
const icons={
 sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0',
 moon:'M21 14A9 9 0 0 1 10 3a9.5 9.5 0 1 0 11 11Z',
 silent:'M3 9h4l5-4v14l-5-4H3ZM17 10l5 5m0-5-5 5',
 audio:'M3 9h4l5-4v14l-5-4H3ZM16 9q3 3 0 6M19 5q6 7 0 14',
 full:'M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6',
 help:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 0 1 19 0M9 9a3 3 0 1 1 4 2.8q-1 .3-1 2.2m0 3h.01',
 air:'M2 9l10-6 10 6-10 6ZM2 14l10 6 10-6',
 walk:'M14 4a1.4 1.4 0 1 0 .01 0M5 13l2-4 5-2 4 5 4 1M12 7l-2 7 5 3 1 5M10 14l-2 5-5 2',
 lift:'M5 4h14v16H5zM9 10l3-3 3 3m0 4-3 3-3-3',
 reset:'M3 10l9-7 9 7M6 9v12h12V9m-8 12v-7h4v7',
 close:'M5 5l14 14M19 5 5 19',jump:'M5 13l7-7 7 7M12 6v14'
};
const icon=name=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[name]+'"/></svg>';
for(const id of ['help','full','jump','reset','close'])$(id).innerHTML=icon(id);
$('lift').innerHTML=icon('lift')+'楼层';$('time').innerHTML=icon('sun');$('sound').innerHTML=icon('silent');
$('aerial').insertAdjacentHTML('afterbegin',icon('air'));
const PI=Math.PI,clamp=(x,a,b)=>Math.min(b,Math.max(x,a)),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
let mode='home',evening=false,sound=false,audio,timer,dragging=false;
const mobile=matchMedia('(pointer:coarse)').matches;
let published=null;
if(location.hostname==='cloud.lhsy.online'){
 try{
  const r=await fetch('https://account.zhanjhn.cn/campus-live.php',{credentials:'omit',signal:AbortSignal.timeout(5000)});
  const doc=await r.json();
  if(r.ok&&doc.base==='zhimei-81'&&Array.isArray(doc.items)&&Array.isArray(doc.hidden)){
   published=doc;loadPublished(doc)
  }
 }catch{console.warn('未能获取建模更新，已使用内置校园。')}
}
const stage=setup(canvas,mobile),{scene,engine,cam,stars,hemi,webgl}=stage;
if(published?.items.length)parts(scene,published,true);
const focus=new Vector3(55,7,40);
let dpr=Math.min(devicePixelRatio,mobile?1.45:1.65);
function lighting(){
 stage.light(evening);
 $('time').innerHTML=icon(evening?'moon':'sun');$('time').setAttribute('aria-pressed',String(evening))
}
lighting();
const p={x:65,z:-8.5,y:0,yaw:0,pitch:.16,v:0,grounded:true};
let az=.84,elev=.67,dist=178,zoom=1;
const target=new Vector3(),lookAt=new Vector3(),eye=new Vector3(),keys=new Set(),stick={x:0,z:0};
let blend=0,blendFrom=new Vector3(),blendDir=new Vector3();
const lap=lapGame(scene,p,$('lap'),warp,note,tone);
const found=new Set();
const stopLevel=i=>level(stops[i][3],stops[i][4],stops[i][5]);
const currentLayer=()=>mode==='walk'?level(p.x,p.y,p.z):mode==='slice'?study.index:2;
const study=viewer(stage,modeTo,warp,note);
try{for(const i of JSON.parse(localStorage.getItem('zhimei.stars.v1')||'[]'))if(stops[i])found.add(i)}catch{}
function progress(){
 $('count').textContent=found.size+' / '+stops.length;
 stars.forEach(([s,r],i)=>{s.setEnabled(!found.has(i));r.setEnabled(!found.has(i))});
 try{localStorage.setItem('zhimei.stars.v1',JSON.stringify([...found]))}catch{}
}
progress();
function note(title,body='',win=false){
 clearTimeout(timer);$('toast').hidden=false;$('toast').classList.toggle('win',win);
 $('toast').innerHTML='<b>'+title+'</b>'+body;timer=setTimeout(()=>$('toast').hidden=true,win?5600:3500)
}
function tone(freq=590,delay=0){
 if(!sound||!audio)return;
 const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+delay;
 o.frequency.value=freq;o.type='sine';o.connect(g);g.connect(audio.destination);
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.095,t+.014);g.gain.exponentialRampToValueAtTime(.0001,t+.38);o.start(t);o.stop(t+.4)
}
function clearInput(){
 keys.clear();stick.x=stick.z=0;$('stick').firstChild.style.transform='';pointers.clear();dragging=false
}
function modeTo(next,instant=false){
 if(mode==='slice')study.leave();
 lap.stop();const old=mode;mode=ui.dataset.mode=next;
 $('intro').hidden=$('hint').hidden=mode!=='home';$('hud').hidden=mode==='home'||mode==='slice';
 $('toast').hidden=true;$('ride').hidden=true;clearInput();
 $('switch').innerHTML=mode==='orbit'?icon('walk')+'步行':icon('air')+'鸟瞰';
 if(mode==='home'){Object.assign(p,{x:65,y:0,z:-8.5,yaw:0,v:0,grounded:true});az=.84;elev=.67;zoom=1}
 if(mode==='orbit'){$('where').textContent='校园全景';az=.57;elev=.77;zoom=.86}
 const inst=$('instructions');
 inst.textContent=mode==='walk'?'WASD 移动　拖动看向　Shift 奔跑　空格跳跃':'拖动旋转　滚轮缩放　地图可直达地标';
 inst.getAnimations().forEach(a=>{a.cancel();a.play()});
 blend=(instant||reduce||old===next)?0:1;
 blendFrom.copyFrom(cam.position);blendDir.copyFrom(cam.getTarget());
 if(!webgl)blend=0;
 resize();tone()
}
function warp(x,y,z,yaw=0){
 Object.assign(p,{x,y,z,yaw,pitch:0,v:0,grounded:true});if(panel.open)panel.close();
 modeTo('walk',true)
}
function start(){warp(64.5,0,innerWidth/innerHeight<.8?-16.7:-11.2);p.pitch=.15;note('拾取 '+stops.length+' 颗校园星',innerWidth<=800?'左侧摇杆移动，右侧滑动转向。点击地图可直达各处。':'沿路靠近金色星星即可集章。打开小地图可以直达各处。')}
function visit(i){const s=stops[i];warp(s[3],s[4],s[5],s[6]);if(i===9)p.pitch=-.19;if(i===10)p.yaw=1.28;note(s[0]+' · '+s[1],s[2])}
function viewSwitch(){if(mode==='slice'){modeTo('orbit',true);return}modeTo(mode==='walk'?'orbit':'walk',true)}
// Offset the home composition so the campus clears the title.
cam.onProjectionMatrixChangedObservable.add(camera=>{
 if(mode!=='home')return;
 const projection=camera.getProjectionMatrix(),vertical=innerWidth/innerHeight<.86;
 projection.setRowFromFloats(2,vertical?0:-.15,vertical?-.184:-.146,projection.m[10],projection.m[11])
});
function resize(){
 const w=innerWidth,h=innerHeight;
 if(webgl){if(w<800)dpr=Math.max(1,dpr);engine.setSize(Math.round(w*dpr),Math.round(h*dpr))}
 else{canvas.width=w;canvas.height=h}
 cam.minZ=mode==='walk'?.075:1.4;
 cam.fov=mode==='walk'?(w/h<.84?88:69)*PI/180:2*Math.atan(Math.tan(41*PI/360)*Math.max(1,1.24*h/w));
 cam.getProjectionMatrix(true)
}
function camera(t,dt){
 if(mode==='walk'){
  target.set(p.x,p.y+1.66,p.z);const c=Math.cos(p.pitch);
  lookAt.set(Math.sin(p.yaw)*c,Math.sin(p.pitch),Math.cos(p.yaw)*c).scaleInPlace(80).addInPlace(target)
 }else{
  if(mode==='home'&&!reduce&&!dragging&&lastDrag===0)az=.84+.1*Math.sin(t*.12);
  const r=innerWidth/innerHeight;
  dist=(mode==='home'?Math.max(182,226/Math.max(1.24,r)):Math.max(169,202/Math.max(1.24,r)))*zoom;
  eye.set(Math.sin(az)*Math.cos(elev),Math.sin(elev),Math.cos(az)*Math.cos(elev));
  eye.scaleAndAddToRef(dist,target.copyFrom(focus));lookAt.copyFrom(focus)
 }
 if(blend>0){
  blend=Math.max(0,blend-dt*1.5);const f=blend*blend*(3-2*blend);
  Vector3.LerpToRef(target,blendFrom,f,target);Vector3.LerpToRef(lookAt,blendDir,f,lookAt)
 }
 cam.position.copyFrom(target);cam.setTarget(lookAt)
}
function passable(x,z){
 if(blocked(x,p.y,z))return false;
 const h=floorAt(x,z,p.y+.32);
 return Number.isFinite(h)&&h>=p.y-(p.grounded?.42:1.39)
}
function jump(){if(p.grounded&&mode==='walk'&&!panel.open){p.v=5.8;p.grounded=false;tone(330)}}
function move(dt){
 let f=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'))-stick.z;
 let r=Number(keys.has('KeyD'))-Number(keys.has('KeyA'))+stick.x;
 p.yaw+=(Number(keys.has('ArrowLeft'))-Number(keys.has('ArrowRight')))*dt*1.8;
 const speed=dt*(keys.has('ShiftLeft')||keys.has('ShiftRight')||Math.hypot(stick.x,stick.z)>.86?10:5.5)/Math.max(1,Math.hypot(f,r));
 let dx=(Math.sin(p.yaw)*f-Math.cos(p.yaw)*r)*speed,dz=(Math.cos(p.yaw)*f+Math.sin(p.yaw)*r)*speed;
 if(dx&&passable(p.x+dx,p.z))p.x+=dx;
 if(dz&&passable(p.x,p.z+dz))p.z+=dz;
 let floor=floorAt(p.x,p.z,p.y+.32);
 const y=p.y;p.v-=18*dt;p.y+=dt*p.v;
 if(p.y<=floor||(p.grounded&&Math.abs(y-floor)<.34)){p.y=floor;p.grounded=true;p.v=0}else p.grounded=false;
 if(p.y< -11)start()
}
function check(){
 let best=1e3,nearest=0;
 stops.forEach((s,i)=>{
  if(stopLevel(i)!==currentLayer())return;
  const d=Math.hypot(s[3]-p.x,s[5]-p.z,(s[4]-p.y)*2);
  if(d<best){nearest=i;best=d}
  if(d<2.45&&!found.has(i)){
   found.add(i);progress();tone(660);tone(880,.105);tone(1320,.23);
   const won=found.size===stops.length;
   note(won?'✦ 全部集齐 · 至美校园探索家':'✦ '+s[0]+'　'+found.size+' / '+stops.length,won?'所有地标都留下了你的足迹。点击集章册可重游。':s[2],won)
  }
 });
 const layer=currentLayer();
 $('ride').hidden=!stairHere();
 $('where').textContent=sheets[layer].code+' · '+(best<8?stops[nearest][0]:layer===0?'车库':layer===1?'地下':layer===8?'屋面':layer===10?'构架':'校园');
}
let physicsTime=performance.now();
function simulate(now){
 const dt=Math.min(.85,Math.max(0,(now-physicsTime)*.001));physicsTime=now;
 if(mode!=='walk'||panel.open||document.hidden||!dt)return;
 const steps=Math.ceil(dt/.016);
 for(let i=0;i<steps;i++)move(dt/steps)
}
const pointers=new Map();let lastDrag=0;
const pinch=()=>{const [a,b]=[...pointers.values()];return b?Math.hypot(a.x-b.x,a.y-b.y):0};
canvas.onpointerdown=e=>{
 if(e.button!==0||panel.open)return;
 canvas.setPointerCapture(e.pointerId);dragging=true;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
};
canvas.onpointermove=e=>{
 const q=pointers.get(e.pointerId);if(!q)return;
 const dx=e.clientX-q.x,dy=e.clientY-q.y,prev=pinch();q.x=e.clientX;q.y=e.clientY;
 lastDrag=performance.now()/1000;
 if(mode==='walk'){p.yaw-=dx*.005;p.pitch=clamp(p.pitch-dy*.0043,-1.35,1.35)}
 else if(prev>0)zoom=clamp(zoom*prev/Math.max(2,pinch()),.29,1.28);
 else{az-=dx*.006;elev=clamp(elev+dy*.005,.22,1.5)}
};
canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>{pointers.delete(e.pointerId);dragging=pointers.size>0};
canvas.addEventListener('wheel',e=>{
 if(mode==='walk'||e.ctrlKey)return;e.preventDefault();zoom=clamp(zoom*Math.exp(.001*e.deltaY),.29,1.28)
},{passive:false});
const stickEl=$('stick');
function steer(e){
 simulate(performance.now());
 const r=stickEl.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dz=e.clientY-r.top-r.height/2,n=Math.max(r.width*.34,Math.hypot(dx,dz));
 stick.x=dx/n;stick.z=dz/n;stickEl.firstChild.style.transform='translate('+stick.x*37+'px,'+stick.z*37+'px)'
}
stickEl.onpointerdown=e=>{stickEl.setPointerCapture(e.pointerId);steer(e)};
stickEl.onpointermove=e=>{if(stickEl.hasPointerCapture(e.pointerId))steer(e)};
stickEl.onlostpointercapture=()=>{simulate(performance.now());stick.x=stick.z=0;stickEl.firstChild.style.transform=''};
$('jump').onpointerdown=jump;
addEventListener('keydown',e=>{
 if(panel.open||e.altKey||e.metaKey||e.ctrlKey)return;
 if(e.code==='KeyC'&&!e.repeat){if(webgl)study.open(currentLayer());else mapPanel();return}
 if(e.code==='Space'&&mode==='walk'){e.preventDefault();if(!e.repeat)jump()}
 if(e.repeat)return;
 if(e.code==='Escape'&&mode!=='home'){modeTo('home',true);return}
 if(mode==='home'){if(e.code==='Enter'&&e.target===ui)start();return}
 simulate(performance.now());keys.add(e.code);
 if(e.code==='KeyM')mapPanel();
 if(e.code==='KeyV')viewSwitch();
 if(e.code==='KeyF')liftPanel();if(e.code==='KeyE'&&!$('ride').hidden)stairsPanel();
 if(e.code==='KeyR')start()
});
addEventListener('keyup',e=>{simulate(performance.now());keys.delete(e.code)});
addEventListener('blur',clearInput);addEventListener('resize',resize);
$('play').onclick=start;$('home').onclick=()=>modeTo('home',true);$('reset').onclick=start;
$('aerial').onclick=()=>modeTo('orbit');$('switch').onclick=viewSwitch;
$('time').onclick=()=>{evening=!evening;lighting();tone(450)};
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await ui.requestFullscreen()}catch{note('此浏览器暂时不支持全屏')}};
if(!document.fullscreenEnabled)$('full').hidden=true;
$('sound').onclick=()=>{
 try{audio??=new AudioContext();audio.resume();sound=!sound;$('sound').innerHTML=icon(sound?'audio':'silent');$('sound').setAttribute('aria-pressed',String(sound));tone(540);tone(810,.14)}catch{note('此浏览器暂时无法播放音效')}
};
$('close').onclick=()=>panel.close();
panel.addEventListener('click',e=>{if(e.target===panel){const b=panel.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)panel.close()}});
function show(title,html){
 clearInput();$('headline').textContent=title;$('contents').innerHTML=html;panel.showModal();$('contents').scrollTop=0;tone(430)
}
const cachedMaps=new Map();
function drawMap(el,big=false,layer=currentLayer()){
 const g=el.getContext('2d'),scale=el.width/130;
 g.setTransform(scale,0,0,scale,9*scale,7*scale);
 const key=layer+':'+el.width;
 if(!cachedMaps.has(key)){
  const bg=document.createElement('canvas');bg.width=el.width;bg.height=el.height;
  const b=bg.getContext('2d');b.setTransform(scale,0,0,scale,9*scale,7*scale);
  b.fillStyle='#c2dad7';b.fillRect(-9,-7,130,94);planPath(b,layer,big);
  cachedMaps.set(key,bg)
 }
 g.save();g.resetTransform();g.drawImage(cachedMaps.get(key),0,0);g.restore();
 for(let i=0;i<stops.length;i++){
  if(stopLevel(i)!==layer)continue;
  const s=stops[i],x=s[3],z=s[5];g.beginPath();g.arc(x,z,big?3.25:1.9,0,PI*2);g.fillStyle=found.has(i)?'#dbff74':'#173c49';g.fill();
  if(big){g.font='bold 3.9px Arial';g.textAlign='center';g.fillStyle=found.has(i)?'#163b42':'white';g.fillText(i+1,x,z+1.35)}
 }
 if(layer!==currentLayer()||mode!=='walk')return;
 if(lap.target){
  g.save();g.strokeStyle='#1c484b';g.lineWidth=.9;g.fillStyle='#eeff42';g.beginPath();g.arc(...lap.target,3.6,0,PI*2);g.fill();g.stroke();g.restore()
 }
 g.save();g.translate(p.x,Math.max(-3,p.z));g.rotate(-p.yaw);g.fillStyle='#fc5640';g.strokeStyle='white';g.lineWidth=.8;g.beginPath();g.moveTo(0,4.6);g.lineTo(3.4,-3.3);g.lineTo(0,-2);g.lineTo(-3.4,-3.3);g.closePath();g.fill();g.stroke();g.restore()
}
function arrive(i,x,z){
 const point=safeSpot(i,x,z);
 if(!point){note('请选择楼板上的落点');return}
 warp(...point,openView(...point));note(caption(i))
}
function mapPanel(book=false,layer=currentLayer()){
 const html=stops.map((s,i)=>!book&&stopLevel(i)!==layer?'':'<button class="'+(found.has(i)?'done':'')+'" data-stop="'+i+'"><b>'+(found.has(i)?'✓':i+1)+'</b><span>'+s[0]+'<small>'+s[1]+'</small></span></button>').join('');
 const picker='<div class="picker">'+ordered.map(i=>'<button data-tab="'+i+'" aria-pressed="'+(i===layer)+'">'+sheets[i].code+'</button>').join('')+'</div><canvas width="1170" height="838" id="bigmap"></canvas><button id="inspect">查看本层立体模型 ↗</button>';
 show(book?'校园集章　'+found.size+' / '+stops.length:caption(layer), (book?'<p>靠近金色星星收集印章。已收集的印章保存在当前浏览器。</p>':picker)+'<p>'+(book?'点击地标，直接前往。':'点击图中楼板即可前往，数字为集章位置。')+'</p><div class="list">'+html+'</div>');
 for(const b of panel.querySelectorAll('[data-stop]'))b.onclick=()=>visit(+b.dataset.stop);
 if(!book){
  for(const b of panel.querySelectorAll('[data-tab]'))b.onclick=()=>mapPanel(false,+b.dataset.tab);
  $('inspect').hidden=!webgl;$('inspect').onclick=()=>study.open(layer);
  const el=$('bigmap');drawMap(el,true,layer);
  el.onclick=e=>{
   const b=el.getBoundingClientRect(),k=Math.min(b.width/130,b.height/93.15),x=(e.clientX-b.left-b.width/2)/k+56,z=(e.clientY-b.top-b.height/2)/k+39.57;
   const i=stops.findIndex((s,j)=>stopLevel(j)===layer&&Math.hypot(x-s[3],z-s[5])<4.1);
   if(i>=0)visit(i);else if(sheets[layer].plates.some(([,,r])=>onPlate(x,z,r)))arrive(layer,x,z);
  }
 }
}
function liftPanel(){
 show('选择楼层','<button id="inspect">分层看楼 · 旋转、俯视、选点漫游 ↗</button><div class="list">'+ordered.map(i=>'<button data-level="'+i+'"><b>'+sheets[i].code+'</b><span>'+names[i]+'<small>'+elevText[i]+' m</small></span></button>').join('')+'<button data-level="11"><b>✦</b>空中运动场</button></div>');
 for(const b of panel.querySelectorAll('[data-level]'))b.onclick=()=>{
  const i=+b.dataset.level;
  if(i===11)visit(6);else if(i===4)arrive(4,41,20.5);else arrive(i,...entries[i])
 };
 $('inspect').hidden=!webgl;$('inspect').onclick=()=>study.open(currentLayer())
}
const cores=[
 [55,61,10,20,57.8,19.85,[0,1,2,3,4,5,6,7,8]],
 [.6,8,26,32,7,28.7,[2,3,4,5,6,7,8]],
 [14,22,50,55,20.79,53,[3,4,5,6,7,8]],
 [106,111,58,65,108,59.47,[2,9,3]],
 [61,66.5,36,44,63.2,36,[0,1]]
];
function stairHere(){
 return cores.find(([a,b,c,d,,,layers])=>p.x>a&&p.x<b&&p.z>c&&p.z<d&&layers.includes(currentLayer()))
}
function stairsPanel(){
 const core=stairHere();if(!core)return;
 const [,,,,x,z,layers]=core;
 show('楼梯换层','<p>可以沿台阶步行，或选择楼层直接到达这组楼梯的平台。</p><div class="list">'+layers.map(i=>'<button data-floor="'+i+'"><b>'+sheets[i].code+'</b><span>'+names[i]+'</span></button>').join('')+'</div>');
 for(const b of panel.querySelectorAll('[data-floor]'))b.onclick=()=>{
  const i=+b.dataset.floor;
  if(core===cores[0]&&i!==2)arrive(i,57.6,17.56);
  else arrive(i,x,z)
 }
}
$('ride').onclick=stairsPanel;
$('below').onclick=()=>mapPanel(false,1);

$('credit').onclick=$('about').onclick=()=>show('关于至美校园',`
 <section class="project"><img src="mark.svg" alt=""><div><small>ZHIMEI CAMPUS　/　3D</small><h3>至美校园</h3>深圳市龙华区实验学校教育集团至美校区</div></section>
 <div class="studio"><img src="zhanjhn.png" alt=""><strong>zhanjhn 工作室维护</strong><a href="https://zhanjhn.cn/" target="_blank" rel="noopener noreferrer">工作室官网 ↗</a></div>
 <p><b>从地下到屋顶</b>　穿过下沉广场，沿着礼堂中央的过道走到舞台，再到空中运动场跑一圈。点击地图切换楼层，寻找 12 枚印章。</p>
 <p><b>制作说明</b>　以至美校区 2022 年建筑平面图与实景照片为参考。墙线与柱位取自建筑图，楼板边界及部分高差按图纸重建。立面、家具和楼梯通行方式经过简化，楼层菜单可快速换层。仅供虚拟参观，请勿用于实际导航或疏散。</p>
 <p><b>游玩记录</b>　印章与跑步成绩保存在当前浏览器，无需登录。</p>
 <div class="tech">WebGL 2　·　<a href="licenses-v6.txt" target="_blank" rel="noopener">Babylon.js 与 Earcut 开源许可 ↗</a></div>`);
$('help').onclick=()=>show('漫游指南','<p><b>步行</b>　WASD 或方向键移动，按住鼠标拖动视角，Shift 奔跑，空格跳跃。手机使用左侧摇杆，右侧滑动转向。</p><p><b>探索</b>　M 打开地图，F 切换楼层，C 分层看楼，靠近主楼梯可按 E 换层。分层时按住 Shift 拖动平移，V 切换步行和鸟瞰，R 回到校门。鸟瞰时拖动旋转，滚轮或双指缩放。点击左上角图标返回首页。</p><p><b>收集</b>　寻找 '+stops.length+' 颗校园星。到空中运动场后可参加计时跑，依次穿过 12 道光环。点开集章册可以查看进度并前往各个地标。</p><p><b>至美校区</b>　学校采用“智慧方舟”设计，白色外廊围绕庭院延展，体育馆与图书馆上方是架空的蓝色跑道。</p><p>根据深圳市龙华区实验学校至美校区 2022 年平面图制作。立面、景观和室内陈设为艺术化演绎，部分通道和高差经过简化。仅供虚拟漫游。</p>');
$('book').onclick=()=>mapPanel(true);$('mapBtn').onclick=()=>mapPanel();$('lift').onclick=liftPanel;
let last=0,lastUI=-1,slow=0;
function render(){
 const now=performance.now();
 if(document.hidden)return;
 const t=now*.001,dt=Math.min(.4,t-last);last=t;
 if(dt>.055&&t>1){slow++}else slow=Math.max(0,slow-1);
 const minQuality=innerWidth<800?1:Math.min(1,Math.max(.73,1024/innerWidth));
 if(mode!=='slice'&&slow>8&&webgl&&dpr>minQuality){slow=0;dpr=Math.max(minQuality,dpr*.84);resize()}
 if(!panel.open&&mode==='walk'){
  simulate(performance.now());
  lap.tick(mode);if(t-lastUI>.1){check();drawMap($('mini'));lastUI=t}
 }
 if(panel.open)return;
 if(mode==='slice'){study.render();return}
 if(mode==='orbit'&&t-lastUI>.2){drawMap($('mini'));lastUI=t}
 if(webgl){
  camera(t,dt);
  stars.forEach(([s,r],i)=>{
   const showStar=mode!=='home'&&!found.has(i)&&(mode==='orbit'?stopLevel(i)>=2:currentLayer()===stopLevel(i));
   s.setEnabled(showStar);r.setEnabled(showStar);if(!showStar)return;
   s.rotation.y=reduce?0:t*1.55;s.position.y=stops[i][4]+1.55+(reduce?0:.15*Math.sin(t*2.5+i));s.scaling.setAll(mode==='orbit'?3:1)
  });
  hemi.intensity=currentLayer()<2?.96:evening?.54:.68;scene.render()
 }else{
  const g=canvas.getContext('2d');g.setTransform(1,0,0,1,0,0);g.fillStyle='#467c76';g.fillRect(0,0,innerWidth,innerHeight);
  const h=Math.min(innerHeight,innerWidth*.716);g.drawImage($('mini'),(innerWidth-h/.716)/2,(innerHeight-h)/2,h/.716,h)
 }
}
resize();drawMap($('mini'));
function ready(){$('loading').hidden=true;$('intro').hidden=false}
if(webgl){
 scene.executeWhenReady(ready);
 engine.onContextRestoredObservable.add(()=>{lighting();resize();study.invalidate()})
}else ready();
engine.runRenderLoop(render);
if(!webgl){
 $('layers').onclick=()=>mapPanel();
 $('aerial').hidden=true;
 note('当前设备不支持 WebGL 2','已启用平面地图模式，可在地图上移动探索。')
}

