import {CreateTube} from '@babylonjs/core/Meshes/Builders/tubeBuilder.js';
import {CreateCylinder} from '@babylonjs/core/Meshes/Builders/cylinderBuilder.js';
import {Vector3} from '@babylonjs/core/Maths/math.vector.js';
import {group,material} from './cadmodel/geometry.js';
export const gates=[[79.1,60.43],[83.63,71.32],[94.52,75.83],[105.41,71.32],[109.92,60.43],[109.92,43.22],[109.92,26],[105.41,15.11],[94.52,10.6],[83.63,15.11],[79.1,26],[79.1,43.22]];
export function lapGame(scene,player,button,warp,note,tone){
 let cursor=-1,start=0,record=0;
 try{record=Number(localStorage.getItem('zhimei.lap'))||0}catch{}
 const arch=group(scene,'lap gate'),path=[];
 for(let j=0;j<=48;j++){
  const a=Math.PI*j/48;path.push(new Vector3(2.38*Math.cos(a),2.38*Math.sin(a),0))
 }
 const arc=CreateTube('checkpoint',{path,radius:.135,tessellation:8},scene);
 arc.parent=arch;arc.material=material(scene,'checkpoint',0xe6ff4b,false);
 for(const x of [-2.38,2.38]){
  const base=CreateCylinder('base',{diameterTop:.36,diameterBottom:.76,height:.6,tessellation:8},scene);
  base.position.x=x;base.parent=arch;base.material=material(scene,'white',0xffffff,false)
 }
 arch.setEnabled(false);
 function moveGate(){
  const [x,z]=gates[cursor],next=gates[(cursor+1)%gates.length],prev=gates[(cursor+gates.length-1)%gates.length];
  arch.position.set(x,9.97,z);arch.rotation.y=Math.atan2(next[0]-prev[0],next[1]-prev[1])
 }
 function stop(){cursor=-1;arch.setEnabled(false);button.hidden=true;start=0}
 function begin(){
  if(cursor>=0){stop();note('已结束计时');return}
  warp(79.1,9.9,43.22);cursor=0;arch.setEnabled(true);moveGate();
  note('空中跑道 · 计时一圈','向前移动开始计时，依次穿过 12 道光环。'+(record?' 个人最佳 '+record.toFixed(2)+' 秒。':''));
 }
 function tick(mode){
  const onRoof=mode==='walk'&&player.y>=9.82&&player.y<=11.8&&player.x>71.9&&player.x<113.5&&player.z>=7.2&&player.z<79.5;
  if(!onRoof){stop();return}
  button.hidden=false;
  if(cursor<0){button.textContent='⚑　计时跑';return}
  const [x,z]=gates[cursor],t=performance.now();
  if(!start&&Math.hypot(player.x-79.1,player.z-43.22)>.32)start=t;
  const elapsed=start?(t-start)/1000:0;
  const angle=Math.atan2(x-player.x,z-player.z)-player.yaw;
  const dir=['↑','↖','←','↙','↓','↘','→','↗'][(Math.round(angle/Math.PI*4)+8)%8];
  button.textContent=dir+'　'+cursor+'/12　'+elapsed.toFixed(1)+'s　×';
  if(Math.hypot(x-player.x,z-player.z)<2.78){
   cursor++;tone(530+cursor*30);
   if(cursor===gates.length){
    if(!record||elapsed<record){record=elapsed;try{localStorage.setItem('zhimei.lap',String(record))}catch{}}
    stop();tone(1174,.13);tone(1479,.29);
    note('完成一圈 · '+elapsed.toFixed(2)+' 秒','个人最佳 '+record.toFixed(2)+' 秒。点击计时跑还可以继续挑战。',true)
   }else moveGate()
  }
 }
 button.onclick=begin;
 return {stop,tick,get target(){return gates[cursor]}}
}
