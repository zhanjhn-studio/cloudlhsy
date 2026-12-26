import {source,instancePart,meshPart} from './originals.js';
import {Mesh} from '@babylonjs/core/Meshes/mesh.js';
import {TransformNode} from '@babylonjs/core/Meshes/transformNode.js';
import {VertexData} from '@babylonjs/core/Meshes/mesh.vertexData.js';
import {PolygonMeshBuilder} from '@babylonjs/core/Meshes/polygonMesh.js';
import {CreateBox} from '@babylonjs/core/Meshes/Builders/boxBuilder.js';
import {CreateCylinder} from '@babylonjs/core/Meshes/Builders/cylinderBuilder.js';
import {CreateIcoSphere} from '@babylonjs/core/Meshes/Builders/icoSphereBuilder.js';
import {CreatePlane} from '@babylonjs/core/Meshes/Builders/planeBuilder.js';
import {CreateLineSystem} from '@babylonjs/core/Meshes/Builders/linesBuilder.js';
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial.js';
import {DynamicTexture} from '@babylonjs/core/Materials/Textures/dynamicTexture.js';
import {Color3,Color4} from '@babylonjs/core/Maths/math.color.js';
import {Matrix,Quaternion,Vector2,Vector3} from '@babylonjs/core/Maths/math.vector.js';
import '@babylonjs/core/Meshes/thinInstanceMesh.js';
import earcut from 'earcut';

export const rgb=c=>Color3.FromInts(c>>16,(c>>8)&255,c&255);
export function group(scene,name,parent=null){
 const root=new TransformNode(name,scene);root.parent=parent;return root
}
export function material(scene,name,c=0xffffff,lit=true){
 const m=new StandardMaterial(name,scene);
 m.specularColor=Color3.Black();
 if(lit)m.diffuseColor=rgb(c);
 else{m.disableLighting=true;m.emissiveColor=rgb(c)}
 return m
}
export function paint(scene,name,w,h,draw){
 const t=new DynamicTexture(name,{width:w,height:h},scene,true);
 draw(t.getContext(),w,h);t.update(true);t.anisotropicFilteringLevel=4;return t
}
export function panelMesh(parent,name,w,h,texture,lit=true){
 const scene=parent.getScene(),mesh=CreatePlane(name,{width:w,height:h},scene);
 const m=material(scene,name,0xffffff,lit);
 if(lit)m.diffuseTexture=texture;
 else{m.emissiveTexture=texture;m.emissiveColor=Color3.Black()}
 m.backFaceCulling=false;
 mesh.material=m;mesh.parent=parent;mesh.receiveShadows=lit;
 return meshPart(mesh)
}
export function polygon(parent,name,rings,y,depth,c,texture=null,uv=null){
 const scene=parent.getScene(),points=r=>r.map(([x,z])=>new Vector2(x,z));
 const builder=new PolygonMeshBuilder(name,points(rings[0]),scene,earcut);
 for(const hole of rings.slice(1))builder.addHole(points(hole));
 const data=builder.buildVertexData(depth);
 if(uv)for(let i=0,j=0;i<data.positions.length;i+=3,j+=2){
  const [u,v]=uv(data.positions[i],data.positions[i+2]);data.uvs[j]=u;data.uvs[j+1]=v
 }
 const mesh=new Mesh(name,scene);data.applyToMesh(mesh);
 mesh.parent=parent;mesh.position.y=y;mesh.receiveShadows=true;
 const m=material(scene,name,c);m.backFaceCulling=false;if(texture)m.diffuseTexture=texture;
 mesh.material=m;return meshPart(mesh)
}
export function finMesh(parent,positions,indices,c){
 const scene=parent.getScene(),mesh=new Mesh('facade-fin',scene),data=new VertexData();
 data.positions=positions;data.indices=indices;data.normals=[];
 VertexData.ComputeNormals(positions,indices,data.normals);
 data.applyToMesh(mesh);mesh.parent=parent;mesh.receiveShadows=true;
 mesh.material=material(scene,'porcelain',c);mesh.material.backFaceCulling=false;mesh.material.twoSidedLighting=true;meshPart(mesh)
}
export function inlays(parent,segments,colors){
 if(!segments.length)return;
 const lines=segments.map(([a,b,c,d,e,f])=>[new Vector3(a,b,c),new Vector3(d,e,f)]);
 const tints=colors.map(c=>{const col=Color4.FromColor3(rgb(c),.76);return [col,col]});
 const mesh=CreateLineSystem('CAD markings',{lines,colors:tints},parent.getScene());
 mesh.parent=parent;mesh.isPickable=false
}

// Each floor and spatial tile owns its GPU instance buffers for independent culling.
export function batches(scene){

 const buckets=new Map(),mat=material(scene,'campus');
 const scale=new Vector3(),translation=new Vector3(),rotation=new Quaternion(),matrix=Matrix.Identity();
 function form(shape,x,y,z,w,h,d,color,rx=0,ry=0,rz=0){
  const id=shape==='city'||shape==='hill'?shape:[shape,Math.floor(x/36),Math.floor(z/31),Math.floor(y/12)].join(':');
  let bucket=buckets.get(id);
  if(!bucket){bucket={shape,matrices:[],colors:[]};buckets.set(id,bucket)}
  Quaternion.RotationYawPitchRollToRef(ry,rx,rz,rotation);
  Matrix.ComposeToRef(scale.set(w,h,d),rotation,translation.set(x,y,z),matrix);
  const tag=source();
  if(tag){
   instancePart(shape,matrix,color);
   (bucket.refs??=[]).push([tag,bucket.matrices.length/16,matrix.clone()])
  }
  matrix.copyToArray(bucket.matrices,bucket.matrices.length);
  bucket.colors.push((color>>16)/255,((color>>8)&255)/255,(color&255)/255,1)
 }
 function flush(parent){
  for(const [id,{shape,matrices,colors,refs}]of buckets){
   const mesh=shape==='pole'?CreateCylinder(id,{height:1,diameter:2,tessellation:9},scene)
    :shape==='leaf'||shape==='hill'?CreateIcoSphere(id,{subdivisions:shape==='leaf'?1:2,flat:true},scene)
    :CreateBox(id,{},scene);
   mesh.parent=parent;mesh.material=mat;mesh.isPickable=false;
   mesh.receiveShadows=shape!=='city'&&shape!=='hill';
   mesh.thinInstanceSetBuffer('matrix',new Float32Array(matrices),16,!refs);
   const rgba=new Float32Array(colors);mesh.thinInstanceSetBuffer('color',rgba,4,!refs);
   if(refs)for(const [obj,index,original] of refs)obj.refs.push([mesh,index,original,rgba,rgba.slice(index*4,index*4+3)]);
   mesh.freezeWorldMatrix()
  }
  buckets.clear()
 }
 return {form,flush,dispose(){mat.dispose()}}
}
