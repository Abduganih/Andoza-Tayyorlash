const assert=require('assert'),fs=require('fs'),path=require('path');
const box={};
function load(file){new Function('window',fs.readFileSync(path.join(__dirname,'..','app','assets',file),'utf8'))(box);}
load('patterns.js');
load('blue-dress.js');
const model=box.TCBlueDress.build();
assert.strictEqual(model.name,'BLUE DRESS · 42–54');
assert.strictEqual(model.diagnostics.baseSize,48);
assert.deepStrictEqual(model.diagnostics.sizes,[42,44,46,48,50,52,54]);
assert.strictEqual(model.diagnostics.pieceCount,7);
assert(model.svg.startsWith('<svg'));
assert(model.svg.includes('width="'));
assert(model.svg.includes('viewBox='));
[42,44,46,48,50,52,54].forEach(size=>{
 assert(model.svg.includes('class="size-layer size-'+size+'"'));
 assert(model.svg.includes('data-size="'+size+'"'));
});
['OLD LIF','ORQA LIF','OLD BASKA','ORQA BASKA','YENG ×2','MANJET ×2','BELBOG'].forEach(name=>assert(model.svg.includes(name)));
assert(model.svg.includes('#e4572e')&&model.svg.includes('#111827')&&model.svg.includes('#9333ea'));
assert(model.note.includes('maket'));
assert.strictEqual(model.diagnostics.productionReady,false);
assert.throws(()=>box.TCBlueDress.build({baseSize:46}),/48/);
const custom=box.TCBlueDress.build({measurements:{bust:100,waist:84,hip:108}});
assert(custom.svg.includes('BLUE DRESS'));
console.log('BLUE DRESS parametric grading tests: all tests passed');
