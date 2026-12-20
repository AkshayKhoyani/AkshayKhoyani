const topo=require('topojson-client'),fs=require('fs');
const t=JSON.parse(fs.readFileSync('node_modules/world-atlas/countries-10m.json'));
const fc=topo.feature(t,t.objects.countries);
const B=[22,-2,95,45];
function inb(r){return r.some(p=>p[0]>B[0]&&p[0]<B[2]&&p[1]>B[1]&&p[1]<B[3]);}
function simp(r,e){const o=[r[0]];for(const p of r){const q=o[o.length-1];if(Math.abs(p[0]-q[0])+Math.abs(p[1]-q[1])>e)o.push(p);}o.push(r[r.length-1]);return o.map(p=>[+p[0].toFixed(3),+p[1].toFixed(3)]);}
const out=[];
for(const f of fc.features){const g=f.geometry;if(!g)continue;
 const polys=g.type==='Polygon'?[g.coordinates]:g.coordinates;
 const keep=polys.filter(pl=>inb(pl[0])).map(pl=>pl.map(r=>simp(r,0.01)).filter(r=>r.length>3));
 if(keep.length) out.push({n:f.properties.name,p:keep});}
fs.writeFileSync('geo.js','window.GEO='+JSON.stringify(out)+';');
console.log(out.length, out.map(o=>o.n).join(', '), fs.statSync('geo.js').size);
