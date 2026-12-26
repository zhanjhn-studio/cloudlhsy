import {changes,applyOriginals,beginFloor,grouped,linked,capture} from './originals.js';
import {group,batches,paint,panelMesh} from './geometry.js';
import {architecture,running} from './facade.js';
import {structure,attach,finish} from './structure.js';
import plan from '../grid.json';
export const stops=[
 ['校门广场','主入口 · 1F','穿过校门，沿中轴走向大台阶。左边是风雨操场，右边是教学楼。',65,0,12,0],
 ['美术馆','展览空间 · 1F','教学楼底层的玻璃展厅，向外连接架空休闲区和中央庭院。',33,0,20,-.18],
 ['庭院花园','架空休闲区 · 1F','两排教学楼围合出一座庭院。穿过树荫，抬头看看不同高度的连廊。',20,0,37,1.25],
 ['风雨操场','体育馆 · 1F','球场上方还有一片运动场。试着从大台阶走上去。',92,-1.2,29,.25],
 ['图书馆','阅读空间 · 2F','图书馆连接读书廊，楼上就是架在体育馆和图书馆上方的蓝色跑道。',89,5.3,65.5,.15],
 ['教学长廊','普通教室 · 3F','教室沿着庭院排列。从走廊可以进入教室，也可以沿连廊去另一侧教学楼。',43,8.3,20.5,-1.5],
 ['空中运动场','蓝色环形跑道 · +9.9 m','这里是屋顶上的蓝色环形跑道。沿着白色分道线跑一圈，看看校园天际线。',79.1,9.9,37,0],
 ['屋顶种植园','教学楼屋面 · +23.4 m','沿着种植箱走到屋顶一端，俯瞰教学楼、连廊和空中运动场。',20,23.4,20.7,1.57],
 ['下沉广场','绿荫庭院 · B1','树下有长椅，朝运动场一侧可以找到多功能厅。楼梯通往 B2。',41,-5,45,1.57],
 ['多功能厅','600 座 · B1','沿看台中央的过道下行，走到舞台前，回头看看整座礼堂。',79,-5.7,32,1.57],
 ['校园餐厅','用餐区 · B1','看看取餐窗口和成排的餐桌。离开餐厅，往广场方向走就能找到下楼的台阶。',79,-5.7,60,1.57],
 ['地下车库','充电车位 · B2','在车位间漫游，寻找 B1 楼梯。也可以点「楼层」直接回到地面。',34,-8.9,38,1.57]
];
export const heights=[0,...plan.floors.map(f=>f.height),23.4];
export const solids=[],decks=[],slopes=[];
export function build(scene){
 const outside=group(scene,'grounds');let root=outside;
 let seed=3987;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const {form,flush}=batches(scene);
 const ivory=0xf6f8f8,edge=0xe9edef,metallic=0xb6c1c9,stone=0xcbd6da,white=0xffffff,frame=0x344e65,glass=0x3e5562,rail=0xb5c5c9,wood=0xdb9353,amber=0xffae42,blue=0x337adc,clay=0xd85c40,teal=0x17a89e,grass=0x8ec967,hedge=0x52ac6c;
 const box=(x,y,z,w,h,d,c,angle=0)=>form('box',x,y,z,w,h,d,c,0,angle);
 const oval=(x,y,z,w,h,d,c)=>form('leaf',x,y,z,w,h,d,c,0,rand()*6);
 const pole=(x,y,z,w,h,c)=>form('pole',x,y,z,w,h,w,c);
 function solid(x,y,z,w,h,d){solids.push(linked([x-w/2,x+w/2,z-d/2,z+d/2,y-h/2,y+h/2]))}
 function wall(x,y,z,w,h,d,c){box(x,y,z,w,h,d,c);solid(x,y,z,w,h,d)}
 function slab(x1,x2,z1,z2,y,t=.32,color=edge){
  box((x1+x2)/2,y-t/2,(z1+z2)/2,x2-x1,t,z2-z1,color);
  decks.push(linked([x1,x2,z1,z2,y]))
 }
 function fence(x1,z1,x2,z2,y,h=1.16,c=rail){
  const dx=x2-x1,dz=z2-z1,n=Math.ceil(Math.hypot(dx,dz)/2.1),x=x1+dx/2,z=z1+dz/2;
  for(let k=0;k<=n;k++)box(x1+dx*k/n,y+h/2,z1+dz*k/n,.072,h,.072,c);
  for(const k of [.22,.57,.98])box(x,y+h*k,z,Math.abs(dx)+.075,k===.98?.095:.045,Math.abs(dz)+.075,k===.98?ivory:c);
  solid(x,y+h/2,z,Math.abs(dx)+.1,h,Math.abs(dz)+.1)
 }
 const canvas=(w,h,draw)=>paint(scene,'campus texture',w,h,draw);
 const boards=new Map();
 function sign(text,x,y,z,w,h,angle=0,bg='#1e5071',fg='#ffffff'){
  const key=text+bg+fg;
  if(!boards.has(key))boards.set(key,canvas(Math.round(144*w/h),144,(g,W,H)=>{
   g.fillStyle=bg;g.fillRect(0,0,W,H);g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';
   g.font='bold '+Math.min(105,W*.93/text.length)+'px "Microsoft YaHei",sans-serif';g.fillText(text,W/2,H*.53,W*.94)
  }));
  const a=panelMesh(root,'sign',w,h,boards.get(key),true);
  a.rotation.y=angle;a.position.set(x,y,z)
 }
 const ground=(texture,x,y,z,w,d)=>{
  const a=panelMesh(root,'ground',w,d,texture);
  a.rotation.x=Math.PI/2;a.position.set(x,y,z)
 };
 function tree(x,z,y=0,s=1,flower=false){
  const colors=flower?[0xf59b90,0xffc4a8,0xffb39a]:[[0x45976c,0x6fbe63,0x9ad65e],[0x38987c,0x5abd87,0x8bd785],[0x83b641,0xafcc4b,0xd7dc64]][Math.floor(rand()*3)];
  pole(x,y+1.65*s,z,.17*s,3.3*s,0x845538);
  solid(x,y+1.6*s,z,.38*s,3.3*s,.38*s);
  for(let k=0;k<4;k++){
   const a=k*2.2,off=k===3?0:.8*s;
   oval(x+Math.cos(a)*off,y+(3.6+k*.46)*s,z+Math.sin(a)*off,1.62*s,(1.5+rand()*.5)*s,1.65*s,colors[Math.min(2,k)])
  }
 }
 function planter(x,z,y,w,d,flowers=false){
  wall(x,y+.21,z,w,.42,d,ivory);box(x,y+.47,z,w-.22,.26,d-.22,hedge);
  if(flowers)for(let k=0;k<w*d*1.35;k++)oval(x+(rand()-.5)*(w-.3),y+.62,z+(rand()-.5)*(d-.3),.10,.12,.1,rand()>.5?0xffc443:0xff828d)
 }
 function bench(x,z,y){
  for(let i=-1;i<=1;i++)box(x,y+.43,z+i*.2,2.5,.105,.175,wood);
  for(const u of [-1,1])box(x+u,y+.2,z,.09,.4,.52,frame);
  solid(x,y+.23,z,2.5,.45,.65)
 }
 // Park perimeter, pavements and the approach to the main gate.
 box(54,-11.92,39,950,1.4,950,0x95c88a);
 box(55,-.33,-9,146,.37,21,0x8295a6);
 for(let k=0;k<28;k++)for(const z of [-11,89])box(k*5-13,.006,z,2.7,.014,.135,ivory);
 for(let k=0;k<9;k++)box(60+k*1.25,.012,-11,.69,.019,8,white);
 box(65,-.082,-5.5,16,.15,5.8,0xdae1da);
 const paving=canvas(512,512,(g,w,h)=>{
  g.fillStyle='#b5bfbe';g.fillRect(0,0,w,h);
  for(let i=0;i<8;i++)for(let j=0;j<8;j++){
   g.fillStyle=['#e9e8dd','#e3e4da','#eceae2','#e2e2da'][Math.floor(rand()*4)];g.fillRect(i*64,j*64,63,63)
  }
 });
 paving.uScale=12;paving.vScale=9;
 ground(paving,55,0,-.6,121,5.2);
 flush(root);
 beginFloor(2);
 const garden=root=group(scene,'garden',outside);
 const streetTree=grouped('landscape',tree);
 for(const x of [5,39,93]){
  const w=x===5?13:x===39?29:34;
  capture('landscape',()=>planter(x,5,0,w,4),{model:{name:'校门花坛'}});for(let k=x-w/2+2;k<x+w/2;k+=5.1)streetTree(k,5,.46,.88+rand()*.32)
 }
 for(let i=0;i<16;i++){streetTree(-7, i*5.5-2,0,.9+rand()*.4);streetTree(117,i*5.5-2,0,1+rand()*.4)}
 for(let i=0;i<21;i++)streetTree(i*5.5,82,0,1+rand()*.4);
 flush(root);root=outside;
 for(let i=0;i<75;i++){
  const a=i*2.4,r=128+rand()*86,h=9+rand()*33;
  form('city',55+r*Math.cos(a),h/2-2,36+r*Math.sin(a),10+rand()*15,h,13+rand()*11,[0xd0e1ec,0xc0d9e2,0xf3eadc,0xb4cedd][i%4]);
  if(i%3===0)form('hill',55+260*Math.cos(a),-9,36+260*Math.sin(a),62,40+rand()*51,52,0x82bba5)
 }
 // Tree belt around the site.
 for(let i=0;i<190;i++){
  const a=i*2.399,d=1+rand()*.76;
  const x=54+Math.sin(a)*99*d,z=39+Math.cos(a)*84*d,r=3+rand()*5;
  form('hill',x,1,z,r,4+rand()*10,r,[0x5eac78,0x83bf68,0x68b791,0x80c278][i%4])
 }
 for(const x of [-5,115])fence(x,0,x,80,0,1.8);
 fence(-5,80,115,80,0,1.8);fence(-5,0,54,0,1.8);fence(76,0,115,0,0,1.8);
 function court(g,w,h){
  g.fillStyle='#deab74';g.fillRect(0,0,w,h);
  g.fillStyle='#489cb3';for(const x of [24,923])g.fillRect(x,175,77,162);
  g.lineWidth=4;g.strokeStyle='white';g.strokeRect(24,24,w-48,h-48);
  g.beginPath();g.moveTo(512,24);g.lineTo(512,488);g.moveTo(580,256);g.arc(512,256,68,0,Math.PI*2);g.stroke();
  for(const x of [24,1000]){g.beginPath();g.arc(x,256,195,x===24?-1.57:1.57,x===24?1.57:4.71);g.stroke()}
 }
 function ramp(cx,width,z1,z2,y1,y2){
  const count=Math.ceil((y2-y1)/.17);
  for(let j=0;j<count;j++){
   const t=(j+1)/count,d=(z2-z1)/count;
   box(cx,y1+(y2-y1)*t-.17,z1+d*(j+.5),width,.34,Math.abs(d)+.005, j%6===0?0xe3c797:edge)
  }
  const a=Math.atan((y2-y1)/(z2-z1)),length=Math.hypot(z2-z1,y2-y1);
  for(const x of [cx-width/2,cx+width/2]){
   form('box',x,(y1+y2)/2+.4,(z1+z2)/2,.2,.96,length,ivory,-a);
   form('box',x,(y1+y2)/2+.92,(z1+z2)/2,.22,.12,length,wood,-a)
  }
  slopes.push(linked([cx-width/2,cx+width/2,z1,z2,y1,y2]))
 }
 const track=canvas(1024,1792,(g,w,h)=>{
  const {x,z,a,inner}=running,half=(z-a)/2;
  g.scale(w/41.87,h/72.71);g.translate(x-71.65,(z+a)/2-6.93);
  g.fillStyle='#598b7c';g.fillRect(-24,-37,48,74);
  function oval(r,fill){
   g.beginPath();g.arc(0,-half,r,Math.PI,Math.PI*2);g.arc(0,half,r,0,Math.PI);g.closePath();
   if(fill){g.fillStyle=fill;g.fill()}g.stroke()
  }
  g.strokeStyle='#e4f9ff';g.lineWidth=.075;
  for(let i=4;i>=0;i--)oval(inner+i*1.05,i===0?'#a4bb58':i===4?'#27b6e9':null);
  g.save();g.clip();
  let seed2=733;
  for(let i=0;i<19000;i++){
   seed2=seed2*16807%2147483647;const a=seed2/2147483647;
   seed2=seed2*16807%2147483647;const b=seed2/2147483647;
   g.fillStyle=i%2?'#68943d30':'#e2d27435';g.fillRect(a*28-14,b*63-31.5,.47,.4)
  }
  for(let i=0;i<270;i++){
   seed2=seed2*16807%2147483647;const a=seed2/2147483647;
   seed2=seed2*16807%2147483647;const b=seed2/2147483647;
   g.fillStyle=i%4?'#688e3430':'#ece07a45';g.beginPath();g.arc(a*28-14,b*63-31.5,.38+1.1*a,0,Math.PI*2);g.fill()
  }
  g.restore();g.fillStyle='white';g.font='bold .95px Arial';g.textAlign='center';
  for(let i=0;i<4;i++){g.fillRect(inner+i*1.05,10,1.05,.11);g.fillText(String(i+1),inner+.52+i*1.05,11.3)}
  g.strokeStyle='#ffffffb0';g.lineWidth=.084;g.strokeRect(-10.25,-21.8,20.5,43.6);
  for(const z of [-21.8,21.8])g.strokeRect(-4.2,z,8.4,-Math.sign(z)*3);
 });

 for(let j=0;j<13;j++){
  let x=3.1+j*8.73;
  for(const z of [2,77]){
   if(x>53&&x<78)continue;
   pole(x,1.8,z,.07,3.6,frame);pole(x,3.72,z,.27,.4,ivory);pole(x,3.98,z,.32,.15,frame)
  }
 }
 flush(root);
 const env={box:grouped('detail',box),wall:grouped('detail',wall),pole:grouped('detail',pole),form:grouped('detail',form),
  solid,ground:grouped('court',ground),bench:grouped('bench',bench),tree:grouped('tree',tree),
  sign:grouped('sign',sign),canvas,planter:grouped('planter',planter),slopes,decks,track,paving,ramp:grouped('stair',ramp),slab:grouped('slab',slab),fence};
 beginFloor(2);
 const facade=root=group(scene,'surroundings',outside);
 architecture({box,wall,pole,form,solid,sign,canvas,tree,bench,track,scene:root,heights});flush(root);
 for(let i=0;i<11;i++){
  root=attach(i,scene);
  beginFloor(i);
  if(i===2&&changes.sources&&!changes.live)facade.parent=garden.parent=root;
  structure(i,root,env);
  if(i===2)env.ground(canvas(1024,512,court),92.5,-1.17,31,29,16);
  flush(root)
 }
 if(changes.live)applyOriginals(changes.live);
 finish(solids,slopes,decks);return outside;
}
