const assert=require('assert'),fs=require('fs'),path=require('path');
const box={};
function load(file){new Function('window',fs.readFileSync(path.join(__dirname,'..','app','assets',file),'utf8'))(box);}
load('cad-engine.js');
load('marker-engine.js');
load('dxf-export.js');
load('cad-document.js');
load('marker-import.js');
load('patterns.js');
load('blue-dress.js');
const model=box.TCBlueDress.build();
assert.strictEqual(model.name,'BLUE DRESS · 42–54');
assert.strictEqual(model.diagnostics.baseSize,48);
assert.deepStrictEqual(model.diagnostics.sizes,[42,44,46,48,50,52,54]);
assert.strictEqual(model.diagnostics.pieceCount,7);
assert.strictEqual(model.diagnostics.cutList.length,7);
assert.strictEqual(model.diagnostics.cutList.find(x=>x.name==='Yeng').cut,2);
assert.strictEqual(model.diagnostics.cutList.find(x=>x.name==='Manjet').cut,2);
const schedule=model.diagnostics.sizeMeasurements;
assert.strictEqual(schedule.length,7);
for(let i=1;i<schedule.length;i++){
 assert.strictEqual(schedule[i].bust-schedule[i-1].bust,4,'bust grade step must be +4 cm per two sizes');
 assert.strictEqual(schedule[i].waist-schedule[i-1].waist,4,'waist grade step must be +4 cm per two sizes');
 assert.strictEqual(schedule[i].hip-schedule[i-1].hip,4,'hip grade step must be +4 cm per two sizes');
}
assert.strictEqual(schedule[3].size,48);
assert.strictEqual(schedule[3].bust,96);
assert.strictEqual(schedule[3].waist,80);
assert.strictEqual(schedule[3].hip,104);
assert(/class="[^"]*size-detail/.test(model.svg),'base-size sewing details must remain visible');
assert(model.svg.includes('BLUE DRESS · 48 BAZA'));
assert(model.svg.includes('YOQA 14.4 × 8.2 sm'),'front neckline width/depth annotation must be present');
assert(model.svg.includes('YOQA 14.4 × 2.2 sm'),'back neckline width/depth annotation must be present');
assert(model.svg.includes('YELKA 13.5 sm'),'shoulder length annotation must be present');
assert.strictEqual((model.svg.match(/class="measureLabel"/g)||[]).length,4,'only the base front/back bodice should show measurement labels');
assert.strictEqual(schedule[3].neckWidth,14.4);
assert.strictEqual(schedule[3].frontNeckDepth,8.2);
assert.strictEqual(schedule[3].backNeckDepth,2.2);
assert.strictEqual(schedule[3].frontShoulderDrop,3.8);
assert.strictEqual(schedule[3].backShoulderDrop,2.8);
const fit=model.diagnostics.fitCheck;
assert(Number.isFinite(fit.frontArmholeCm)&&fit.frontArmholeCm>0);
assert(Number.isFinite(fit.backArmholeCm)&&fit.backArmholeCm>0);
assert(Math.abs(fit.totalArmholeCm-fit.frontArmholeCm-fit.backArmholeCm)<0.02);
assert(Number.isFinite(fit.sleeveCapCm)&&fit.sleeveCapCm>0);
assert(Math.abs(fit.sleeveEaseCm-1)<=0.15,'sleeve cap must match front+back armhole with 1 cm ease');
assert.strictEqual(fit.withinTolerance,true);
assert.strictEqual(model.diagnostics.fitCheckPassed,true);
const side=model.diagnostics.sideSeamCheck;
assert.strictEqual(side.withinTolerance,true,'front and back side seams must match');
assert(side.differenceMm<=0.5,'side seam difference must be at most 0.5 mm');
assert.strictEqual(model.diagnostics.sideSeamCheckPassed,true);
assert.strictEqual(model.diagnostics.geometryBySize.length,7);
assert.notDeepStrictEqual(model.diagnostics.geometryBySize[0].landmarks,model.diagnostics.geometryBySize[6].landmarks,'graded construction landmarks must change by size');
assert(model.productionSvg&&model.productionSvg.startsWith('<svg'),'production SVG must be generated');
assert(model.productionSvg.includes('data-role="cut-line"'),'cut allowance outline must be present');
assert(model.productionSvg.includes('data-role="seam-line"'),'stitch/seam line must be present');
assert(model.productionSvg.includes('data-role="notch"'),'notches must be present');
assert(model.productionSvg.includes('data-role="grainline"'),'grainline must be present');
assert.strictEqual(model.diagnostics.production.allowanceCm,1);
assert(model.diagnostics.production.notchCount>0&&model.diagnostics.production.grainCount>0);
const prodDxf=box.TikuvCADDxf.svgToDxf(model.productionSvg,48);
const imported=box.TCMarkerImport.fromSvg(model.productionSvg,{name:'BLUE DRESS test'});
assert.strictEqual(imported.parts,model.diagnostics.production.cutCount,'marker import must preserve every production piece');
assert(imported.document.parts.every(p=>p.allowance===1),'marker import must preserve 1 cm seam allowance');
assert(imported.document.parts.some(p=>p.cutOnFold&&p.foldLine),'marker import must preserve cut-on-fold edge metadata');
assert(imported.document.parts.find(p=>p.name==='ORQA LIF').quantity===2,'back bodice must be cut twice');
assert(imported.document.parts.find(p=>p.name==='ORQA BASKA').quantity===2,'back peplum must be cut twice');
assert(imported.document.parts.some(p=>p.notches.length>0),'marker import must preserve notches');
assert(imported.document.parts.some(p=>p.grainline),'marker import must preserve grainline');
assert(imported.warnings.some(w=>w.includes('buklama')),'unsupported fold nesting must be reported, not silently ignored');

['CUT','SEAM','NOTCH','GRAIN'].forEach(layer=>assert(prodDxf.includes('8\\n'+layer+'\\n'),'DXF must contain '+layer+' layer'));
assert(!/NaN|Infinity/.test(prodDxf),'production DXF must contain finite coordinates');


assert(model.note.includes('old/orqa yoqa'),'construction note must describe the front/back neckline');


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
