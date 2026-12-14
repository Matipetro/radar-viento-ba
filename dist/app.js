'use strict';
const $=s=>document.querySelector(s);
const tags={wind:['Viento','km/h'],temp:['Temperatura','°C'],rain:['Precipitación','mm'],hum:['Humedad','%'],pressure:['Presión','hPa'],solar:['Radiación','W/m²']};
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const nf=new Intl.NumberFormat('es-AR',{maximumFractionDigits:1});
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const num=(v,u)=>Number.isFinite(v)?nf.format(v)+' '+u:'—';
const dir=d=>Number.isFinite(d)?['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSO','SO','OSO','O','ONO','NO','NNO'][Math.round(d/22.5)%16]:'—';
const sourceLink=s=>'<a target="_blank" rel="noopener" href="'+esc(s.link)+'">'+esc(s.name)+'</a>';
let all=[],metric='wind',selected=null,map,group,pins=new Map(),show=[];
function sorted(rows,k){return rows.slice().sort((a,b)=>(b[k]??-Infinity)-(a[k]??-Infinity)||a.name.localeCompare(b.name,'es'));}
function render(fit=false){
 let q=norm($('#search').value.trim());show=sorted(all.filter(s=>norm(s.name+' '+s.network).includes(q)),metric);
 $('#count').textContent=show.length+' de '+all.length+' estaciones · ordenadas por '+tags[metric][0].toLowerCase();
 $('#rankingTitle').textContent=tags[metric][0]+' por estación';
 $('#legend').textContent=metric==='wind'?'Flecha: sentido hacia el que sopla el viento. El ranking muestra velocidad observada, no ráfagas.':'Círculo más oscuro: mayor valor de '+tags[metric][0].toLowerCase()+'.';
 $('#rank').innerHTML=show.map((s,i)=>'<li><button type="button" data-id="'+s.id+'" class="rankrow'+(s.id===selected?' selected':'')+'"><span>'+String(i+1).padStart(2,'0')+'</span><span>'+esc(s.name)+'</span><b>'+num(s[metric],tags[metric][1])+'</b></button></li>').join('')||'<li class="panel-head">No hay estaciones que coincidan.</li>';
 $('#rows').innerHTML=show.map(s=>'<tr><td>'+sourceLink(s)+'<br><small class="dim">'+s.network+'</small></td>'+[['wind','km/h'],['dir',''],['temp','°C'],['hum','%'],['rain','mm'],['pressure','hPa'],['solar','W/m²']].map(([k,u])=>'<td>'+(k==='dir'?dir(s[k]):num(s[k],u))+'</td>').join('')+'<td>'+esc(s.when)+'</td></tr>').join('')||'<tr><td colspan="9">No hay estaciones que coincidan.</td></tr>';
 $('#csv').disabled=!show.length;
 if(!map)return;
 group.clearLayers();pins=new Map();
 const max=Math.max(1,...show.map(s=>s[metric]??0));
 show.forEach(s=>{
   const opacity=(0.57+0.43*Math.min(1,Math.max(0,(s[metric]??0)/max))).toFixed(2);
   const glyph=metric==='wind'&&Number.isFinite(s.dir)?'<span style="transform:rotate('+((s.dir+180)%360)+'deg)">↑</span>':'●';
   const mark=L.marker(s.coords,{title:s.name,keyboard:true,icon:L.divIcon({className:'',html:'<div class="pin'+(s.id===selected?' sel':'')+'" style="opacity:'+opacity+'">'+glyph+'</div>',iconSize:[29,29],iconAnchor:[14,14]})}).bindTooltip(esc(s.name)+' · '+num(s[metric],tags[metric][1])).bindPopup('<span class="popup-title">'+sourceLink(s)+'</span><br>'+tags[metric][0]+': '+num(s[metric],tags[metric][1])+(metric==='wind'?' · del '+dir(s.dir):'')+'<br><span class="dim">'+esc(s.when)+' ART</span>').addTo(group);
   pins.set(s.id,mark);
 });
 if(fit&&show.length)map.fitBounds(L.latLngBounds(show.map(s=>s.coords)),{padding:[27,27],maxZoom:9});
}
function init(d){
 all=d.stations;
 const times=[...new Set(all.map(s=>s.when))];
 $('#cut').textContent=times.length===1?'· '+times[0]+' ART':'· hora por estación';
 const top=(k,u)=>{const s=sorted(all,k).find(s=>Number.isFinite(s[k]));return [num(s?.[k],u),s?.name??'Sin dato'];};
 const items=[['Estaciones',all.length,'Red MAPBA'],['Mayor viento',...top('wind','km/h')],['Mayor temperatura',...top('temp','°C')],['Mayor precipitación',...top('rain','mm')]];
 $('#stats').innerHTML=items.map(([k,v,s])=>'<div class="stat"><span>'+k+'</span><strong>'+esc(v)+'</strong><small>'+esc(s)+'</small></div>').join('');
 $('#filters').innerHTML=Object.entries(tags).map(([k,[t]])=>'<button type="button" data-key="'+k+'" aria-pressed="'+(k===metric)+'">'+t+'</button>').join('');
 $('#filters').onclick=e=>{const k=e.target.dataset.key;if(!k)return;metric=k;selected=null;[...$('#filters').children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.key===k));render();};
 $('#search').oninput=()=>{selected=null;render(true);};
 $('#rank').onclick=e=>{const id=e.target.closest('[data-id]')?.dataset.id;if(!id)return;selected=id;$('#rank').querySelectorAll('button').forEach(b=>b.classList.toggle('selected',b.dataset.id===id));const m=pins.get(id);if(m){map.setView(m.getLatLng(),Math.max(map.getZoom(),8));m.openPopup();if(innerWidth<=760)$('#map').scrollIntoView({block:'center'});}};
 $('#csv').onclick=()=>{const quote=s=>'"'+String(s??'').replace(/"/g,'""')+'"';const csv=[['Estación','Red','Latitud','Longitud','Viento km/h','Dirección grados','Temperatura °C','Humedad %','Precipitación mm','Presión hPa','Radiación W/m²','Corte ART','Ficha oficial'],...show.map(s=>[s.name,s.network,...s.coords,s.wind,s.dir,s.temp,s.hum,s.rain,s.pressure,s.solar,s.when,s.link])].map(r=>r.map(quote).join(';')).join('\r\n');const url=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='mapba-corte-demo.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 if(window.L){map=L.map('map',{scrollWheelZoom:false});L.tileLayer('https://wms.ign.gob.ar/geoserver/gwc/service/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=capabaseargenmap&STYLE=&TILEMATRIXSET=EPSG:3857&TILEMATRIX=EPSG:3857:{z}&TILEROW={y}&TILECOL={x}&FORMAT=image/png',{maxZoom:16,attribution:'Cartografía © <a href="https://www.ign.gob.ar/">IGN Argentina</a>'}).on('tileerror',()=>{$('#map').classList.add('tiles-unavailable');}).addTo(map);group=L.layerGroup().addTo(map);}else{$('#map').textContent='Mapa no disponible. Consultá las 23 estaciones en la tabla.';}
 render(true);
}
fetch('stations.json').then(r=>{if(!r.ok)throw Error('data');return r.json();}).then(init).catch(()=>{$('#cut').textContent='· Datos no disponibles';$('#count').textContent='No se pudo abrir el corte de la demo.';});
