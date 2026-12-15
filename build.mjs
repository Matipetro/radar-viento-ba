import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs';
const content={};
const files={'index.html':'text/html','app.js':'text/javascript','style.css':'text/css','leaflet.js':'text/javascript','leaflet.css':'text/css','stations.json':'application/json'};
for(const [file,type] of Object.entries(files))content['/'+file]=[type+'; charset=utf-8',readFileSync('dist/'+file,'utf8')];
// HTML is uncached. Fingerprint each frontend asset so stale URLs cannot mix releases.
for(const file of ['app.js','style.css','leaflet.js','leaflet.css']){
 const ext=file.slice(file.lastIndexOf('.'));
 const path='/'+file, asset=content[path];
 const hash=createHash('sha256').update(asset[1]).digest('hex').slice(0,12);
 const named=file.slice(0,-ext.length)+'.'+hash+ext;
 content['/'+named]=asset;
 content['/index.html'][1]=content['/index.html'][1].replace('"'+file+'"','"'+named+'"');
}
mkdirSync('build',{recursive:true});
const source=readFileSync('mapba-worker.mjs','utf8');
writeFileSync('build/worker.mjs',source+'\nexport default service({assets:'+JSON.stringify(content)+',parseSource});\n');
