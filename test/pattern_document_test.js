const assert=require('assert'),fs=require('fs'),path=require('path');
function load(file,key){const base=path.join(__dirname,'..','app','assets');const src=fs.readFileSync(path.join(base,file),'utf8');const box={};if(file==='cad-document.js'||file==='grading-engine.js'){const engine=fs.readFileSync(path.join(base,'cad-engine.js'),'utf8');new Function('window',engine+'\n'+src)(box);}else new Function('window',src)(box);return box[key];}
const Doc=load('cad-document.js','TCPatternDocument'),G=load('grading-engine.js','TCGrading'),CAD=load('cad-engine.js','TCCAD');
const d=Doc.create({name:'Sinov libos',baseSize:48});
const id=d.addPart({name:'Old bo‘lak',contour:[{type:'line',a:{x:0,y:0},b:{x:10,y:0}},{type:'cubic',a:{x:10,y:0},c1:{x:12,y:2},c2:{x:12,y:8},b:{x:10,y:10}}],grainline:{a:{x:2,y:1},b:{x:2,y:9}},notches:[{at:{x:10,y:5}}]});
assert(d.validate().valid);
assert.throws(()=>d.addPart({name:'Nol nusxa',quantity:0,contour:[{type:'line',a:{x:0,y:0},b:{x:1,y:0}}]}),/musbat butun son/,'zero quantity must be rejected at document creation');
assert.throws(()=>d.addPart({name:'Kasr nusxa',quantity:1.5,contour:[{type:'line',a:{x:0,y:0},b:{x:1,y:0}}]}),/musbat butun son/,'fractional quantity must be rejected at document creation');
assert.throws(()=>d.addPart({name:'Matn nusxa',quantity:'2',contour:[{type:'line',a:{x:0,y:0},b:{x:1,y:0}}]}),/musbat butun son/,'string quantity must be rejected at document creation');
const p=d.part(id),seg=p.contour[1];d.movePoint(id,seg.id,'c1',{x:13,y:3});assert.strictEqual(d.part(id).contour[1].c1.x,13);
d.translatePart(id,2,3);assert.strictEqual(d.part(id).contour[0].a.x,2);assert.strictEqual(d.part(id).grainline.a.y,4);assert.strictEqual(d.part(id).notches[0].at.x,12);
d.setAllowance(id,1.2);assert.strictEqual(d.part(id).allowance,1.2);
const copy=Doc.fromJSON(d.toJSON());assert(copy.validate().valid);assert.strictEqual(copy.parts.length,1);
assert.throws(()=>d.setAllowance(id,-1),/manfiy/);
const rules={A:{dxPerSize:0.25,dyPerSize:-0.1}},base={A:{x:10,y:20}};
assert.deepStrictEqual(G.grade(48,52,base,rules).points.A,{x:10.5,y:19.8});
assert.strictEqual(G.series(48,base,rules).length,7);assert.throws(()=>G.grade(48,52,base,{}),/qoidasi yo‘q/);

const gradeRules={};
p.contour.forEach(s=>['a','b'].concat(s.type==='cubic'?['c1','c2']:[]).forEach(k=>{gradeRules[s.id+'.'+k]={dxPerSize:k==='b'?0.2:0.1,dyPerSize:k==='b'?0.05:0};}));
gradeRules['grainline.a']={dxPerSize:0,dyPerSize:0};gradeRules['grainline.b']={dxPerSize:0,dyPerSize:0};
p.notches.forEach(n=>gradeRules[n.id+'.at']={dxPerSize:0.1,dyPerSize:0});
const graded=G.gradePart(48,52,p,gradeRules);
assert.strictEqual(graded.contour[0].b.x,p.contour[0].b.x+0.4);
assert.strictEqual(p.contour[0].b.x,12);
assert.strictEqual(G.gradePartSeries(48,p,gradeRules).length,7);
assert.throws(()=>G.gradePart(48,52,p,{}),/Gradatsiya qoidasi yo‘q/);
const gradedSeries=G.gradePartSeries(48,p,gradeRules);const overlay=G.renderSeriesSvg(gradedSeries,{title:'Ko‘ylak gradatsiyasi'});assert(overlay.includes('data-size=\"42\"'));assert(overlay.includes('data-size=\"54\"'));assert(overlay.includes('#2563eb'));assert(overlay.includes('Ko‘ylak gradatsiyasi'));assert(overlay.includes('viewBox'));assert.throws(()=>G.renderSeriesSvg([]),/bo‘sh/);


assert.strictEqual(d.validateProduction().valid,false,'ochiq detal ishlab chiqarish tekshiruvidan o‘tmasligi kerak');

const foldDoc=Doc.create({name:'Buklama sinovi'});
const foldId=foldDoc.addPart({name:'Yarim old bo‘lak',cutOnFold:true,grainline:{a:{x:0,y:1},b:{x:0,y:9}},contour:[
 {id:'fold-edge',type:'line',a:{x:0,y:0},b:{x:0,y:10}},
 {id:'top-edge',type:'line',a:{x:0,y:10},b:{x:8,y:10}},
 {id:'side-edge',type:'line',a:{x:8,y:10},b:{x:8,y:0}},
 {id:'bottom-edge',type:'line',a:{x:8,y:0},b:{x:0,y:0}}
]});
assert.strictEqual(foldDoc.validate().valid,false,'cut-on-fold without a declared fold edge must fail document validation');
const invalidFoldProduction=foldDoc.validateProduction();
assert.strictEqual(invalidFoldProduction.valid,false,'cut-on-fold without a declared fold edge must fail production validation');
assert(invalidFoldProduction.errors.some(e=>/buklama chizig‘i konturdagi to‘g‘ri segmentga ulanmagan/.test(e)),'production validation must explain the missing fold edge');
foldDoc.setFoldLine(foldId,'fold-edge');
assert.strictEqual(foldDoc.validate().valid,true,'fold edge must reference a real straight contour segment');
assert.strictEqual(foldDoc.part(foldId).foldLine.segmentId,'fold-edge');
assert.strictEqual(foldDoc.validateProduction().valid,true,'valid fold edge must pass document production validation');
assert.throws(()=>foldDoc.setFoldLine(foldId,'top-edge-missing'),/to‘g‘ri chiziq segmentiga/);
assert.throws(()=>foldDoc.setFoldLine(foldId,foldDoc.part(foldId).contour[1].id+'-cubic'),/to‘g‘ri chiziq segmentiga/);
const foldRoundTrip=Doc.fromJSON(foldDoc.toJSON());
assert.strictEqual(foldRoundTrip.part(foldId).foldLine.segmentId,'fold-edge','fold edge reference must survive document serialization');

const productionDoc=Doc.create({name:'Ishlab chiqarish nazorati',baseSize:48});
const squareId=productionDoc.addPart({name:'Sinov kvadrati',allowance:0.7,grainline:{a:{x:5,y:1},b:{x:5,y:9}},notches:[{at:{x:10,y:5}}],contour:[
 {type:'line',a:{x:0,y:0},b:{x:10,y:0}},
 {type:'line',a:{x:10,y:0},b:{x:10,y:10}},
 {type:'line',a:{x:10,y:10},b:{x:0,y:10}},
 {type:'line',a:{x:0,y:10},b:{x:0,y:0}}
]});
assert.strictEqual(productionDoc.validateProduction().valid,true,'yopiq va tanda ipi bor detal tekshiruvdan o‘tishi kerak');
const bowTieDoc=Doc.create({name:'Kesishgan kontur sinovi'});
bowTieDoc.addPart({name:'Kesishgan detal',grainline:{a:{x:1,y:1},b:{x:1,y:9}},contour:[
 {type:'line',a:{x:0,y:0},b:{x:10,y:10}},
 {type:'line',a:{x:10,y:10},b:{x:0,y:10}},
 {type:'line',a:{x:0,y:10},b:{x:10,y:0}},
 {type:'line',a:{x:10,y:0},b:{x:0,y:0}}
]});
const bowTieProduction=bowTieDoc.validateProduction();
assert.strictEqual(bowTieProduction.valid,false,'self-intersecting pattern contour must fail production validation');
assert(bowTieProduction.errors.some(e=>e.includes('kontur o‘zini kesib o‘tadi')),'self-intersection must be explained in Uzbek');
const savedEndpoint=productionDoc.part(squareId).contour[0].b;
productionDoc.part(squareId).contour[0].b=null;
assert.doesNotThrow(()=>productionDoc.validateProduction(),'production validation must report malformed geometry instead of crashing');
assert.strictEqual(productionDoc.validateProduction().valid,false,'malformed contour endpoint must fail production validation');
productionDoc.part(squareId).contour[0].b=savedEndpoint;
const savedType=productionDoc.part(squareId).contour[0].type;
productionDoc.part(squareId).contour[0].type='arc-unknown';
assert.doesNotThrow(()=>productionDoc.validateProduction(),'unknown contour types must be reported, not crash validation');
assert.strictEqual(productionDoc.validateProduction().valid,false,'unknown contour types must fail production validation');
productionDoc.part(squareId).contour[0].type=savedType;
const savedNotch=productionDoc.part(squareId).notches[0].at;
productionDoc.part(squareId).notches[0].at=null;
assert.doesNotThrow(()=>productionDoc.validate(),'invalid notch coordinates must be reported, not crash validation');
assert.strictEqual(productionDoc.validate().valid,false,'invalid notch coordinates must fail document validation');
productionDoc.part(squareId).notches[0].at=savedNotch;
const seam=productionDoc.buildAllowanceContour(squareId);
assert.strictEqual(seam.closed,true);
assert.strictEqual(seam.allowanceCm,0.7);
const seamBounds=load('cad-engine.js','TCCAD').bounds(seam.points);
assert(Math.abs(seamBounds.minX+0.7)<1e-8);
assert(Math.abs(seamBounds.maxX-10.7)<1e-8);
assert(Math.abs(seamBounds.minY+0.7)<1e-8);
assert(Math.abs(seamBounds.maxY-10.7)<1e-8);
assert(Math.abs(seam.lengthCm-45.6)<1e-8);
assert.throws(()=>productionDoc.buildAllowanceContour(squareId,-0.5),/manfiy/);
assert.throws(()=>d.buildAllowanceContour(id),/kontur segmentlari tutashmagan|kontur yopiq/);
const metrics=productionDoc.measurePart(squareId);
assert.strictEqual(metrics.contourLengthCm,40);

// Pattern-part measurement must use adaptive Bézier arc length, not a fixed
// 96-segment chord approximation that can under-measure high-curvature seams.
const curveMeasureDoc=Doc.create({name:'Egri uzunlik aniqligi'});
const curveMeasureId=curveMeasureDoc.addPart({name:'Keskin egri detal',contour:[
 {type:'line',a:{x:0,y:0},b:{x:1,y:0}},
 {type:'cubic',a:{x:1,y:0},c1:{x:1,y:30},c2:{x:9,y:-30},b:{x:10,y:0}}
]});
const curveExpected=1+CAD.cubicLength({x:1,y:0},{x:1,y:30},{x:9,y:-30},{x:10,y:0},0.000001);
const curveMeasured=curveMeasureDoc.measurePart(curveMeasureId).contourLengthCm;
assert(Math.abs(curveMeasured-curveExpected)<0.001,'curved contour measurement must stay within 0.01 mm of the high-precision cubic reference');
assert.strictEqual(metrics.contourLengthMm,400);
assert.strictEqual(metrics.allowanceCm,0.7);
assert.strictEqual(metrics.notchCount,1);
const notch=productionDoc.part(squareId).notches[0];
const notchGeometry=productionDoc.buildNotchGeometry(squareId,notch.id,0.5);
assert(Math.abs(notchGeometry.seamPoint.x-10)<1e-8);
assert(Math.abs(notchGeometry.seamPoint.y-5)<1e-8);
assert(Math.abs(notchGeometry.cutPoint.x-10.7)<1e-8);
assert(Math.abs(notchGeometry.cutPoint.y-5)<1e-8);
assert(Math.abs(notchGeometry.depthMm-5)<1e-8);
assert.throws(()=>productionDoc.buildNotchGeometry(squareId,'missing'),/Kertik topilmadi/);
assert.throws(()=>productionDoc.buildNotchGeometry(squareId,notch.id,0),/noldan katta/);
const noGrain=Doc.create();
noGrain.addPart({name:'Tanda ipsiz detal',contour:[
 {type:'line',a:{x:0,y:0},b:{x:5,y:0}},
 {type:'line',a:{x:5,y:0},b:{x:0,y:0}}
]});
assert(noGrain.validateProduction().errors.some(e=>e.includes('tanda ipi')));


// Manufacturing-oriented grading validation: closed outline, area, seam continuity and notch integrity.
const squarePart={name:'Gradatsiya sinov kvadrati',allowance:0.7,contour:[
 {id:'s1',type:'line',a:{x:0,y:0},b:{x:10,y:0}},
 {id:'s2',type:'line',a:{x:10,y:0},b:{x:10,y:10}},
 {id:'s3',type:'line',a:{x:10,y:10},b:{x:0,y:10}},
 {id:'s4',type:'line',a:{x:0,y:10},b:{x:0,y:0}}
],grainline:{a:{x:5,y:1},b:{x:5,y:9}},notches:[{id:'n1',at:{x:10,y:5}}]};
const squareRules={};
squarePart.contour.forEach(seg=>['a','b'].forEach(k=>{const q=seg[k];squareRules[seg.id+'.'+k]={dxPerSize:q.x*0.02,dyPerSize:q.y*0.02};}));
squareRules['grainline.a']={dxPerSize:0.1,dyPerSize:0.02};squareRules['grainline.b']={dxPerSize:0.1,dyPerSize:0.18};squareRules['n1.at']={dxPerSize:0.2,dyPerSize:0.1};
const squareSeries=G.gradePartSeries(48,squarePart,squareRules);
const gradeCheck=G.validateSeries(squareSeries);
assert.strictEqual(gradeCheck.valid,true,JSON.stringify(gradeCheck.sizes));
assert.deepStrictEqual(gradeCheck.sizes.map(x=>x.size),[42,44,46,48,50,52,54]);
assert(gradeCheck.sizes.every(x=>x.metrics.closingErrorMm<0.1));
assert(gradeCheck.sizes[0].metrics.areaCm2<gradeCheck.sizes[6].metrics.areaCm2);
const openValidation=G.validatePart({name:'Ochiq detal',contour:[{type:'line',a:{x:0,y:0},b:{x:10,y:0}},{type:'line',a:{x:10,y:0},b:{x:10,y:10}}]});
assert.strictEqual(openValidation.valid,false);
assert(openValidation.errors.some(x=>x.includes('yopilmagan')));
const bowTieValidation=G.validatePart({name:'Kesishgan detal',contour:[
 {type:'line',a:{x:0,y:0},b:{x:10,y:10}},
 {type:'line',a:{x:10,y:10},b:{x:0,y:10}},
 {type:'line',a:{x:0,y:10},b:{x:10,y:0}},
 {type:'line',a:{x:10,y:0},b:{x:0,y:0}}
]});
assert.strictEqual(bowTieValidation.valid,false);
assert(bowTieValidation.errors.some(x=>x.includes('o‘zini kesib')));
const gradedOverlay=G.renderSeriesSvg(squareSeries,{title:'Gradatsiya ishlab chiqarish belgilari'});
assert.strictEqual((gradedOverlay.match(/data-role="grainline"/g)||[]).length,7);
assert.strictEqual((gradedOverlay.match(/data-role="notch"/g)||[]).length,7);
assert(gradedOverlay.includes('data-notch-id="n1"'));
assert(gradedOverlay.includes('data-size="42"')&&gradedOverlay.includes('data-size="54"'));
assert.throws(()=>G.validateSeries([squareSeries[0],squareSeries[0]]),/takrorlangan/);
assert.strictEqual(G.validateSeries([squareSeries[3]],{requireAllSizes:true}).valid,false);
const farNotch=JSON.parse(JSON.stringify(squarePart));farNotch.notches[0].at={x:25,y:25};
const farNotchResult=G.validatePart(farNotch);
assert.strictEqual(farNotchResult.valid,false);
assert(farNotchResult.errors.some(x=>x.includes('kertigi konturdan uzoq')));
console.log('Pattern document + grading tests: all tests passed');
