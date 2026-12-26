import {build as bundle} from 'esbuild';
import {createRequire} from 'node:module';
const source=`
import {Scene} from '@babylonjs/core/scene.js';
import {NullEngine} from '@babylonjs/core/Engines/nullEngine.js';
import {stops,build} from './cadmodel/world.js';
import {isolate,sheets,groups,blocked,floorAt,level,safeSpot} from './cadmodel/structure.js';
import {entries} from './cadmodel/explore.js';
import {gates,lapGame} from './lap.js';
import assert from 'node:assert/strict';
globalThis.document={removeEventListener(){},createElement(){return {getContext:()=>new Proxy({},{get:()=>()=>{}})}}};
const engine=new NullEngine(),scene=new Scene(engine);scene.useRightHandedSystem=true;build(scene);
function route(label,coords){
 let [x,y,z]=coords[0];
 for(const [u,h,v]of coords.slice(1)){
  const a=x,b=z,n=Math.ceil(Math.hypot(u-x,v-z)/.07);
  for(let j=1;j<=n;j++){
   x=a+(u-a)*j/n;z=b+(v-b)*j/n;
   const floor=floorAt(x,z,y+.32);
   if(blocked(x,y,z)||!isFinite(floor)||floor<y-.42){console.log('FAIL',label,...[x,y,z,floor].map(t=>t.toFixed(2)),blocked(x,y,z));throw new Error(label)}
   y=floor
  }
  if(Math.abs(y-h)>.17){console.log('HEIGHT',label,x,y,z,h);throw new Error(label)}
 }
 console.log('PASS',label);return true
}
const north=[];
for(let i=0;i<8;i++){
 const y=sheets[i].base,top=sheets[i+1].base,mid=(y+top)/2;
 north.push([56.97,y,i===2?19.8:17.56],[56.97,mid,11.8],[59.22,mid,11.8],[59.22,top,i===1?19.8:17.56])
}
route('north up',north);route('north down',north.reverse());
for(const [name,x,a,z]of [['west',7,1.84,27.83],['south',20.79,15.3,51.79]]){
 const test=[];
 for(let i=name==="south"?3:2;i<8;i++){
  const y=sheets[i].base,top=sheets[i+1].base,mid=(y+top)/2;
  test.push([x,y,z],[a,mid,z],[a,mid,z+2],[x,top,z+2])
 }
 route(name+' up',test);route(name+' down',test.reverse())
}
const lib=[[107.87,-2.1,59.47],[107.87,-.3,63.8],[109.32,-.3,63.8],[109.32,1.5,59.47],[107.87,1.5,59.47],[107.87,3.4,63.8],[109.32,3.4,63.8],[109.32,5.3,59.47]];
route('library up',lib);route('library down',lib.reverse());
for(const x of [38.55,43.55,50.45]){
 const steps=[[x,0,29.5],[x,-1.675,34.7],[x,-3.35,39.7],[x,-5,44.4]];
 route('sunken court '+x,steps);route('sunken court back '+x,steps.reverse())
}
const curved=[[50.146,0,74.4],...sheets[2].lt06.map(([y,[[x,z],[u,v]]])=>[(x+u)/2,y,(z+v)/2]),[38.54,-4.65,69.8],[37.35,-4.65,67.7],[37.35,-5,66.45]];
route('LT06',curved);route('LT06 reverse',curved.reverse());
const extra={
 front:[[65,0,-11],[65,0,31],[65,4.5,50.6],[62.12,4.5,50.6],[62.12,8.3,36.3],[59.45,8.3,36.3],[59.45,8.3,24],[79,9.9,24]],
 trackNorth:[[68,8.3,24],[79,9.9,24]],
 trackSouth:[[68,8.3,54],[79,9.9,54]],
 tiers:[[91.7,1.5,62.81],[102.34,5.3,62.81]],
 bridge4:[[57.5,8.3,35.8],[57.5,12.1,22.9]],
 bridge5:[[54,12.1,24.8],[54,15.9,37.2]],
 bridge6:[[50,15.9,40.3],[50,19.7,53.5]],
 roof:[[12.7,19.7,51.7],[12.7,23.4,31.4]],
};
for(const [key,points] of Object.entries(extra)){route(key,points);route(key+' reverse',points.slice().reverse())}
route('track',[...gates,gates[0]].map(([x,z])=>[x,9.9,z]));
route('B1 stair',[[62.95,-5,36],[62.95,-6.95,42.16],[64.97,-6.95,42.16],[64.97,-8.9,36],[64.97,-6.95,42.16],[62.95,-6.95,42.16],[62.95,-5,36]]);
route('hall',[[79,-5.7,32],[100.6,-9.6,32],[104,-8.8,32],[79,-5.7,32]]);
route('gym',[[65,0,24],[91,-1.2,24],[92,-1.2,29]]);
route('reading',[[65,4.5,53.5],[89,5.3,53.5],[89,5.3,65.5]]);
for(const [x,y,z] of [[41,8.3,20.5],[41,12.1,20.5],[41,15.9,20.5],[39,19.7,21]])route('wing'+y,[[x,y,z],[17,y,z]]);


assert.equal(sheets.length,11);
for(let i=0;i<sheets.length;i++){
 const f=sheets[i],spot=safeSpot(i,...entries[i]);
 assert.ok(groups[i].getChildMeshes().length&&f.plates.length&&f.walls.length&&spot,f.code);
 assert.equal(level(...spot),i,f.code);
 assert.ok(!blocked(...spot),f.code);
 isolate(i);assert.deepEqual(groups.filter(g=>g.isEnabled()),[groups[i]]);
 isolate();assert.ok(groups.every(g=>g.isEnabled()));
 console.log('PASS',f.code,'entry',spot.map(v=>v.toFixed(2)).join(', '),f.walls.length/4,'wall segments');
}
assert.equal(stops.length,12);assert.equal(gates.length,12);
for(const [name,,,x,y,z]of stops){
 assert.equal(floorAt(x,z,y+.32),y,name);assert.ok(!blocked(x,y,z),name)
}
for(const [x,z]of gates){
 assert.equal(floorAt(x,z,10.02),9.9);assert.ok(!blocked(x,9.9,z))
}
const player={x:79.1,y:9.9,z:43.22,yaw:0},button={},nothing=()=>{};
const lap=lapGame(scene,player,button,nothing,nothing,nothing);
lap.tick('walk');button.onclick();
for(const [x,z]of gates){
 assert.deepEqual(lap.target,[x,z]);Object.assign(player,{x,z});lap.tick('walk')
}
assert.equal(lap.target,undefined);
assert.ok(!scene.getTransformNodeByName('lap gate').isEnabled());
console.log('PASS 12 stamps, 12 gates and lap completion')
const count=scene.meshes.reduce((n,m)=>n+m.thinInstanceCount,0);
assert.ok(count>10000);
for(const mesh of scene.meshes){
 const verts=mesh.getVerticesData('position');
 assert.ok(verts&&verts.every(Number.isFinite),mesh.name)
}
console.log('Babylon.js',scene.meshes.length,'meshes',count,'thin instances');
scene.dispose();engine.dispose();
`;
const output=await bundle({stdin:{contents:source,resolveDir:process.cwd()},bundle:true,platform:'node',write:false,format:'cjs'});
new Function('require',output.outputFiles[0].text)(createRequire(import.meta.url));
