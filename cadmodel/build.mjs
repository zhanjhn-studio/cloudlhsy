import {build} from 'esbuild';
import {readFileSync,writeFileSync} from 'node:fs';
const read=f=>readFileSync(f,'utf8');
const result=await build({entryPoints:['cadmodel/main.js'],bundle:true,format:'esm',minify:true,
 outfile:'web/campus-v10.js',metafile:true,legalComments:'inline',logLevel:'info'});
const modules=Object.keys(result.metafile.inputs);
if(modules.some(path=>path.includes('node_modules/three/'))||!modules.some(path=>path.includes('@babylonjs/core/')))throw Error('Unexpected engine dependencies');
writeFileSync('web/campus-v9.css',read('web/style.css')+'\n'+read('cadmodel/study.css'));
writeFileSync('web/licenses-v6.txt',['@babylonjs/core/NOTICE.md','@babylonjs/core/license.md','earcut/LICENSE']
 .map(path=>path+'\n\n'+read('node_modules/'+path)).join('\n\n'));
