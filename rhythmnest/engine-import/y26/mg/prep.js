const topo=require('topojson-client'),fs=require('fs');
const t=JSON.parse(fs.readFileSync(__dirname+'/../../mg/node_modules/world-atlas/countries-50m.json'));
const fc=topo.feature(t,t.objects.countries);
function simp(r,e){const o=[r[0]];for(const p of r){const q=o[o.length-1];if(Math.abs(p[0]-q[0])+Math.abs(p[1]-q[1])>e)o.push(p);}o.push(r[r.length-1]);return o.map(p=>[+p[0].toFixed(3),+p[1].toFixed(3)]);}
const out=[];
for(const f of fc.features){const g=f.geometry;if(!g||f.properties.name==='Antarctica')continue;
 const polys=g.type==='Polygon'?[g.coordinates]:g.coordinates;
 const keep=polys.map(pl=>pl.map(r=>simp(r,0.03)).filter(r=>r.length>3)).filter(pl=>pl.length);
 if(keep.length) out.push({n:f.properties.name,p:keep});}
fs.writeFileSync(__dirname+'/geo.js','window.GEO='+JSON.stringify(out)+';');
console.log(out.length, fs.statSync(__dirname+'/geo.js').size, out.map(o=>o.n).filter(n=>/United States|Venez|Iran|Israel|India/.test(n)));
