const KEYS={'Temperatura':'temp','Humedad':'hum','Presión':'pressure','Radiación Solar':'solar','Precipitaciones':'rain','Velocidad de Viento':'wind','Dirección de Viento':'dir'};
const ENT={amp:'&',quot:'"',apos:"'",lt:'<',gt:'>',nbsp:' ',aacute:'á',eacute:'é',iacute:'í',oacute:'ó',uacute:'ú',ntilde:'ñ',Aacute:'Á',Eacute:'É',Iacute:'Í',Oacute:'Ó',Uacute:'Ú',Ntilde:'Ñ'};
const clean=s=>s.replace(/<[^>]+>/g,' ').replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi,(whole,c)=>{
 if(c[0]!=='#')return ENT[c]??whole;
 const n=c[1]?.toLowerCase()==='x'?parseInt(c.slice(2),16):Number(c.slice(1));
 return n>0&&n<=0x10ffff?String.fromCodePoint(n):whole;
}).replace(/\s+/g,' ').trim();
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
function number(s){
 if(!/^-?\d+(?:\.\d{3})*(?:,\d+)?$/.test(s))return null;
 const n=Number(s.replaceAll('.','').replace(',','.'));
 return Number.isFinite(n)?n:null;
}
const bounds={temp:[-50,65],hum:[0,100],wind:[0,400],dir:[0,360],rain:[0,3000],solar:[0,1800],pressure:[800,1120]};
export function parseSource(html,{now=Date.now(),minStations=23}={}){
 const coords=new Map();
 for(const m of html.matchAll(/L\.marker\(\[(-[\d.]+),\s*(-[\d.]+)\][^\n]*\n\s*\.bindTooltip\("([^"]+)"/g)){
   const lat=Number(m[1]),lng=Number(m[2]);
   if(lat<=-33&&lat>=-42&&lng>=-64&&lng<=-55)coords.set(norm(clean(m[3])),[lat,lng]);
 }
 const rows=[],ids=new Set();
 for(const s of html.split(/<div class="station-card weather-station-card/).slice(1)){
   const h=s.match(/<h5 class="station-title[^"]*">(.*?)<\/h5>/s)?.[1];
   if(!h)throw Error('heading');
   const name=clean(h), pos=coords.get(norm(name));
   const network=h.match(/title="Red (Omixom|TECMES)"/i)?.[1];
   const ts=s.match(/Última actualización:\s*(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2})/);
   const id=s.match(/href="https:\/\/apps\.ambiente\.gba\.gob\.ar\/estaciones-meteorologicas\/estacion\/(\d+)"/)?.[1];
   if(!name||name.length>180||!pos||!network||!id||ids.has(id))throw Error('identity');
   ids.add(id);
   const when=ts?ts[1]+'/'+ts[2]+'/'+ts[3]+' '+ts[4]+':'+ts[5]:'Sin hora informada';
   const observedAt=ts?ts[3]+'-'+ts[2]+'-'+ts[1]+'T'+ts[4]+':'+ts[5]+':00-03:00':null;
   const stamp=Date.parse(observedAt);
   if(observedAt&&(!Number.isFinite(stamp)||stamp>now+300000))throw Error('time');
   const row={name,coords:pos,network,id,when,observedAt,link:'https://apps.ambiente.gba.gob.ar/estaciones-meteorologicas/estacion/'+id};
   for(const m of s.split('</tbody>')[0].matchAll(/<tr[^>]*>(.*?)<\/tr>/gs)){
     const col=[...m[1].matchAll(/<td[^>]*>(.*?)<\/td>/gs)].map(x=>clean(x[1]));
     const k=KEYS[col[0]];
     if(col.length===3&&Object.hasOwn(bounds,k)){
       const n=number(col[1]);if(Object.hasOwn(row,k))throw Error('duplicate_metric');
       row[k]=n!==null&&n>=bounds[k][0]&&n<=bounds[k][1]?n:null;
     }
   }
   for(const k of Object.values(KEYS))if(!Object.hasOwn(row,k))row[k]=null;
   rows.push(row);
 }
 if(rows.length<minStations||coords.size!==rows.length||!rows.some(x=>x.observedAt&&Object.values(KEYS).some(k=>Number.isFinite(x[k]))))throw Error('incomplete');
 return rows;
}
const UP='https://apps.ambiente.gba.gob.ar/estaciones-meteorologicas/';
const ttl=300000, retry=90000;
function json(data,cache='no-store'){return Response.json(data,{headers:{'cache-control':cache,'x-content-type-options':'nosniff'}});}
export function service({assets,parseSource,fetchSource=(...p)=>fetch(...p),clock=()=>Date.now(),edge=()=>globalThis.caches?.default}){
 let mem=null, flight=null;
 const seed=JSON.parse(assets['/stations.json'][1]);
 const snapshot={...seed,mode:'snapshot',checkedAt:null};
 const time=row=>Date.parse(row.observedAt??row.when?.replace(/(\d{2})\/(\d{2})\/(\d{4}) (\d{2}:\d{2})/,'$3-$2-$1T$4:00-03:00'))||0;
 const max=d=>Math.max(...d.stations.map(time));
 async function read(key){let c=null;try{c=await (await edge()?.match(key))?.json();}catch{}return c&&(!mem||Date.parse(c.checkedAt)>Date.parse(mem.checkedAt))?c:mem;}
 async function update(key,current,now,ctx){
   const checkedAt=new Date(now).toISOString();
   let result, stage='connect';
   const ctl=new AbortController();
   const timer=setTimeout(()=>ctl.abort(),9500);
   try{
     const src=await fetchSource(UP,{signal:ctl.signal,redirect:'manual',headers:{accept:'text/html'}});
     stage=src.ok?'source_content':'source_http_'+src.status;
     if(!src.ok||!src.headers.get('content-type')?.includes('text/html'))throw Error('source');
     stage='source_parse';
     const html=await src.text();
     if(html.length>1500000)throw Error('size');
     const prev=current??snapshot, stations=parseSource(html,{now,minStations:prev.stations.length});
     const previous=new Map(prev.stations.map(r=>[r.id,r]));
     const ids=new Set(stations.map(r=>r.id));
     if([...previous.keys()].some(id=>!ids.has(id)))throw Error('station_missing');
     if(max({stations})<max(prev))throw Error('regressed');
     result={mode:'source',checkedAt,stations:stations.map(s=>previous.has(s.id)&&time(previous.get(s.id))>time(s)?{...previous.get(s.id),retained:true}:s)};
   }catch{
     const sourceStatus=ctl.signal.aborted?'source_timeout':stage;
     console.warn('MAPBA',sourceStatus);
     result={...(current??snapshot),mode:current?.mode==='source'||current?.mode==='retained'?'retained':'snapshot',checkedAt,sourceStatus};
   }finally{clearTimeout(timer);}
   mem=result;
   try{const c=edge();if(c){const save=c.put(key,json(result,'public, max-age=86400')).catch(()=>{}); if(ctx?.waitUntil)ctx.waitUntil(save); else await save;}}catch{}
   return result;
 }
 return {async fetch(req,_env,ctx){
   const url=new URL(req.url);
   if(!['GET','HEAD'].includes(req.method))return new Response('Method not allowed',{status:405,headers:{allow:'GET, HEAD'}});
   if(url.pathname==='/api/stations'){
     const key=new Request(url.origin+'/__cache_mapba_v3');
     const now=clock(), current=await read(key);
     const valid=current&&now-Date.parse(current.checkedAt)<(current.mode==='source'?ttl:retry);
     if(!valid&&!flight)flight=update(key,current,now,ctx).finally(()=>{flight=null;});
     const body=valid?current:await flight??mem??snapshot;
     return req.method==='HEAD'?new Response(null,{headers:{'content-type':'application/json','cache-control':'no-store'}}):json(body);
   }
   const path=url.pathname==='/'?'/index.html':url.pathname;
   if(!Object.hasOwn(assets,path))return new Response('No encontrado',{status:404});
   const a=assets[path];
   return new Response(req.method==='HEAD'?null:a[1],{headers:{'content-type':a[0],'cache-control':path==='/index.html'?'no-store':'public, max-age=300','x-content-type-options':'nosniff','referrer-policy':'strict-origin-when-cross-origin'}});
 }};
}
