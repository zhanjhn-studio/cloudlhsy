import {build as bundle} from 'esbuild';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
// Separate scenes to exercise selective collection in the visitor bundle.
const code=`
import {Scene} from '@babylonjs/core/scene.js';
import {NullEngine} from '@babylonjs/core/Engines/nullEngine.js';
import {build} from './cadmodel/world.js';
import {changes,loadPublished,applyOriginals,point} from './cadmodel/originals.js';
import {blocked,floorAt,ramps,tiles} from './cadmodel/structure.js';
import {Matrix} from '@babylonjs/core/Maths/math.vector.js';
globalThis.document={removeEventListener(){},createElement(){return {getContext:()=>new Proxy({},{get:()=>()=>{}})}}};
const engine=new NullEngine(),scene=new Scene(engine);scene.useRightHandedSystem=true;
if(input)loadPublished(input);
if(!changes.sources)changes.sources=new Map();
build(scene);
const byId=id=>changes.sources.get(id);
const matrix=(b)=>{const [m,i]=b.refs[0],out=Matrix.Identity();m.thinInstanceGetWorldMatrices()[i].copyToArray(out.m);return [...out.m]};
module.exports={list:[...changes.sources.values()],byId,matrix,blocked,floorAt,ramps,tiles,applyOriginals,point,close(){scene.dispose();engine.dispose()}};
`;
const out=await bundle({stdin:{contents:code,resolveDir:process.cwd()},bundle:true,platform:'node',write:false,format:'cjs'});
function make(input){
 const m={};new Function('require','module','input',out.outputFiles[0].text)(createRequire(import.meta.url),m,input);return m.exports
}
const e=make(null);
const take=(key,floor=3)=>e.list.find(b=>b.key===key&&b.model.floor===floor);
const desk=take('desk'),stair=take('stair'),wall=take('walls'),plate=take('plate'),removed=take('columns');
const move=(b,props)=>({...b.model,id:b.id,...props});
const doc={hidden:[removed.id],overrides:[
 move(desk,{x:25,angle:90,color:'#ff0000'}),
 move(stair,{x:60,z:40,y:28,angle:90}),
 move(wall,{x:49,y:33,z:42,angle:0}),
 move(plate,{y:24})
]};
const original=e.matrix(desk);
e.applyOriginals(doc);
const transformed=e.matrix(desk);
assert.notDeepEqual(original,transformed);
assert.ok(Math.abs(transformed[12]-25)<.001);
assert.equal(e.matrix(removed)[0],0);
e.applyOriginals({hidden:[]});
assert.deepEqual(e.matrix(desk),original);assert.ok(e.matrix(removed)[0]);
assert.ok(e.list.length>20000);
console.log('PASS',e.list.length,'original components, movement and restoration');
e.close();
const live=make(doc);
assert.equal(live.list.length,5);
assert.deepEqual(live.matrix(live.byId(desk.id)),transformed);
assert.equal(live.matrix(live.byId(removed.id))[0],0);
assert.ok(live.blocked(49,33,42));
const ramp=live.ramps.find(r=>r.source?.id===stair.id);
assert.ok(ramp.inverse);
const [x,z]=live.point(ramp.source,(ramp[0]+ramp[1])/2,(ramp[2]+ramp[3])/2);
assert.ok(Math.abs(live.floorAt(x,z,35)-(ramp[4]+ramp[5])/2)<.001);
assert.ok(live.tiles.some(([y])=>Math.abs(y-24.225)<.001));
assert.ok(Math.abs(live.byId(plate.id).meshes[0].m.getWorldMatrix().m[13]-24.225)<.001);
console.log('PASS published original geometry, wall collision, rotated stair and deck elevation');
live.close();

import {readFileSync} from 'node:fs';
import {resolvePublished} from './published.js';
const snapshot=JSON.parse(readFileSync(new URL('./published.json',import.meta.url),'utf8'));
assert.equal(snapshot.model.base,'zhimei-81');
assert.ok(Number.isSafeInteger(snapshot.revision));
const preview=make(snapshot.model);
preview.close();
const backup={revision:8,model:snapshot.model};
const domain='cloud.lhsy.online';
const liveDoc={base:'zhimei-81',items:[],hidden:[],revision:9};
const reply=doc=>async()=>({ok:true,json:async()=>doc});
assert.equal(await resolvePublished(backup,domain,reply(liveDoc)),liveDoc);
assert.equal(await resolvePublished(backup,domain,reply({...liveDoc,revision:7})),backup.model);
assert.equal(await resolvePublished(backup,domain,reply({})),backup.model);
assert.equal(await resolvePublished(backup,domain,async()=>({ok:false})),backup.model);
assert.equal(await resolvePublished(backup,'localhost',reply(liveDoc)),backup.model);
console.log('PASS published model snapshot, offline startup and version selection');
