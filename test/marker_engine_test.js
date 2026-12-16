const assert=require('assert'),fs=require('fs'),path=require('path');const box={};new Function('window',fs.readFileSync(path.join(__dirname,'..','app','assets','marker-engine.js'),'utf8'))(box);const M=box.TCMarker;
const parts=[{id:'front',name:'Old bo‘lak',quantity:2,allowance:1,contour:[{type:'line',a:{x:0,y:0},b:{x:20,y:0}},{type:'line',a:{x:20,y:0},b:{x:20,y:30}},{type:'line',a:{x:20,y:30},b:{x:0,y:30}},{type:'line',a:{x:0,y:30},b:{x:0,y:0}}]},{id:'sleeve',name:'Yeng',quantity:1,allowance:0.7,grainline:{a:{x:0,y:0},b:{x:0,y:10}},contour:[{type:'line',a:{x:0,y:0},b:{x:10,y:0}},{type:'line',a:{x:10,y:0},b:{x:10,y:15}},{type:'line',a:{x:10,y:15},b:{x:0,y:15}},{type:'line',a:{x:0,y:15},b:{x:0,y:0}}]}];
const r=M.pack(parts,{fabricWidth:150,gap:1,margin:2,includeAllowance:true,allowRotate:true});
assert.strictEqual(r.placements.length,3);assert(r.length>0);assert(r.efficiency>0&&r.efficiency<=1);
r.placements.forEach(p=>{assert(p.x>=2&&p.y>=2);assert(p.x+p.width<=148+1e-8);});
assert.strictEqual(r.placements.filter(p=>p.partId==='front').length,2);assert.strictEqual(r.placements.find(p=>p.partId==='sleeve').rotation,0);assert(M.toSvg(r).includes('<svg'));
assert.throws(()=>M.pack(parts,{fabricWidth:2}),/noto‘g‘ri/);
console.log('Marker engine tests: all tests passed');
