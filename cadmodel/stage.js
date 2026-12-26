import {Engine} from '@babylonjs/core/Engines/engine.js';
import {NullEngine} from '@babylonjs/core/Engines/nullEngine.js';
import {Scene} from '@babylonjs/core/scene.js';
import {Camera} from '@babylonjs/core/Cameras/camera.js';
import {FreeCamera} from '@babylonjs/core/Cameras/freeCamera.js';
import {Vector3} from '@babylonjs/core/Maths/math.vector.js';
import {Color4} from '@babylonjs/core/Maths/math.color.js';
import {DirectionalLight} from '@babylonjs/core/Lights/directionalLight.js';
import {HemisphericLight} from '@babylonjs/core/Lights/hemisphericLight.js';
import {ShadowGenerator} from '@babylonjs/core/Lights/Shadows/shadowGenerator.js';

import {CreateSphere} from '@babylonjs/core/Meshes/Builders/sphereBuilder.js';
import {CreateTorus} from '@babylonjs/core/Meshes/Builders/torusBuilder.js';
import {CreateLineSystem} from '@babylonjs/core/Meshes/Builders/linesBuilder.js';
import {group,polygon,material,rgb} from './geometry.js';
import {isolate} from './structure.js';
import {build,stops} from './world.js';

export function setup(canvas,mobile){
 const gl=canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance',stencil:true});
 const engine=gl?new Engine(gl,true,{audioEngine:false}):new NullEngine();
 const scene=new Scene(engine);
 // Retain the CAD +Z axis and the existing player bearings.
 scene.useRightHandedSystem=true;scene.skipPointerMovePicking=true;
 const cam=new FreeCamera('campus',new Vector3(165,112,130),scene);
 cam.inputs.clear();cam.maxZ=660;cam.setTarget(new Vector3(55,7,40));
 const ortho=new FreeCamera('floor',new Vector3(0,100,0),scene);
 ortho.inputs.clear();ortho.mode=Camera.ORTHOGRAPHIC_CAMERA;ortho.minZ=.1;ortho.maxZ=550;
 const sun=new DirectionalLight('sun',new Vector3(-1,-1,-1),scene);
 const hemi=new HemisphericLight('sky',Vector3.Up(),scene);
 scene.fogMode=Scene.FOGMODE_LINEAR;scene.fogStart=145;scene.fogEnd=296;
 const outside=build(scene);
 const shadow=gl?new ShadowGenerator(mobile?1024:2048,sun):null;
 if(shadow){
  sun.shadowMinZ=1;sun.shadowMaxZ=380;sun.shadowFrustumSize=194;
  shadow.bias=.00032;shadow.normalBias=.055;
  shadow.usePercentageCloserFiltering=true;shadow.filteringQuality=ShadowGenerator.QUALITY_LOW;
  const map=shadow.getShadowMap();map.refreshRate=0;
  map.renderList=scene.meshes.filter(m=>m.receiveShadows&&m.name!=='ground')
 }
 const dome=CreateSphere('sky dome',{diameter:948,segments:26},scene);
 dome.parent=outside;dome.infiniteDistance=true;dome.isPickable=false;dome.applyFog=false;
 dome.material=material(scene,'sky',0xffffff,false);dome.material.backFaceCulling=false;
 const vertices=dome.getVerticesData('position');
 const boardLines=[];
 for(let i=-270;i<=270;i+=5){
  boardLines.push([new Vector3(-270,0,i),new Vector3(270,0,i)],[new Vector3(i,0,-270),new Vector3(i,0,270)])
 }
 const board=CreateLineSystem('plan grid',{lines:boardLines},scene);
 board.color=rgb(0xbdd2d2);board.setEnabled(false);
 const stars=[],outline=[];
 for(let i=0;i<10;i++){
  const r=i%2?.266:.525,a=i*Math.PI/5;
  outline.push([Math.sin(a)*r,Math.cos(a)*r])
 }
 const ringMat=material(scene,'halo',0xffe167,false);
 for(const [name,,,x,y,z]of stops){
  const pivot=group(scene,name,outside),star=polygon(pivot,'star',[outline],0,.14,0xffcd37);
  star.material.emissiveColor=rgb(0x533000);star.rotation.x=-Math.PI/2;
  pivot.position.set(x,y+1.56,z);
  const ring=CreateTorus('halo',{diameter:2.46,thickness:.092,tessellation:32},scene);
  ring.parent=outside;ring.material=ringMat;ring.position.set(x,y+.09,z);stars.push([pivot,ring])
 }
 let sunset=false,sliced=false;
 function light(evening){
  sunset=evening;
  const dusk=evening&&!sliced;
  sun.diffuse=rgb(dusk?0xffb481:0xfff3e5);
  sun.position.set(dusk?-65:140,dusk?76:147,121);
  sun.setDirectionToTarget(new Vector3(55,7,40));sun.intensity=dusk?.67:.45;
  hemi.diffuse=rgb(dusk?0xffe4f1:0xf4fbff);hemi.groundColor=rgb(dusk?0xbba6bf:0xd6e1e8);
  hemi.intensity=sliced?.72:dusk?.54:.65;
  scene.fogColor=rgb(dusk?0xffc299:0xc7e4ef);
  scene.clearColor=Color4.FromColor3(sliced?rgb(0xd6e4e4):scene.fogColor);
  const top=rgb(dusk?0x746498:0x3f99e4),bottom=rgb(dusk?0xffc592:0xd6f0ff),colors=[];
  for(let i=1;i<vertices.length;i+=3){
   const a=Math.min(1,Math.max(0,(vertices[i]/474+.04)/.69)),v=a*a*(3-2*a);
   colors.push(bottom.r+(top.r-bottom.r)*v,bottom.g+(top.g-bottom.g)*v,bottom.b+(top.b-bottom.b)*v,1)
  }
  dome.setVerticesData('color',colors);
  if(!sliced)shadow?.getShadowMap().resetRefreshCounter()
 }
 function select(i=null){
  sliced=i!==null;isolate(i);outside.setEnabled(!sliced);board.setEnabled(sliced);
  scene.activeCamera=sliced?ortho:cam;scene.fogEnabled=!sliced;scene.shadowsEnabled=!sliced;
  light(sunset)
 }
 return {engine,scene,cam,ortho,board,hemi,light,stars,select,outside,webgl:!!gl}
}
