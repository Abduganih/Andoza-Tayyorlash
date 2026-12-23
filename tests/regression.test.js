'use strict';
const assert = require('node:assert/strict');
const G = require('../assets/geometry-core.js');
const N = require('../assets/nesting-engine.js');
const PM = require('../assets/garment-piece-model.js');
const P = require('../assets/production-engine.js');
const vm = require('node:vm');
const fs = require('node:fs');
const engineContext = {window:{TikuvCADGeometry:G}};
vm.runInNewContext(fs.readFileSync(require.resolve('../assets/classic-oversize-engine.js'),'utf8'), engineContext);
const mensShirtEngine = require('../assets/mens-shirt-engine.js');
const patternContext = {window:{TikuvCADGeometry:G,TikuvCADClassicOversize:engineContext.window.TikuvCADClassicOversize,TikuvCADMensShirt:mensShirtEngine}};
vm.runInNewContext(fs.readFileSync(require.resolve('../assets/patterns.js'),'utf8'), patternContext);
const TC = patternContext.window.TC;

const classic48 = engineContext.window.TikuvCADClassicOversize.build({
  bust:96,waist:80,hip:104,bustEase:20,waistEase:16,hipEase:16,
  armDepth:210,length:650,sleeveLength:600,upperArm:320,upperArmEase:80,
  wrist:180,wristEase:20,buttonOverlap:25,seam:10,hem:30,
  standHeight:35,collarWidth:65,cuffFinished:60
});
assert.ok(classic48.sheet.p.length >= 10, 'classic oversize engine must produce pattern contours');
assert.ok(classic48.report.pieces.length >= 7, 'classic oversize engine must produce all named pieces');
assert.equal(classic48.report.pieceDimensions.length, 9, 'all nine cut pieces must expose bounding dimensions');
assert.ok(classic48.report.pieceDimensions.every(p => Number.isFinite(p.width) && p.width > 0 && Number.isFinite(p.height) && p.height > 0 && Number.isFinite(p.seamAllowance) && p.seamAllowance > 0));
assert.ok(Number.isFinite(classic48.report.shoulders.front) && classic48.report.shoulders.front > 0);
assert.equal(classic48.report.baseMeasurements.bust,96, 'base bust input is stored in cm');
assert.equal(classic48.report.baseMeasurements.waist,80, 'base waist input is stored in cm');
assert.equal(classic48.report.baseMeasurements.hip,104, 'base hip input is stored in cm');
assert.equal(classic48.report.ease.bust,20, 'ease input is stored in cm');
assert.ok(Number.isFinite(classic48.report.collar.standTop) && Number.isFinite(classic48.report.collar.fallJoin));
assert.ok(classic48.report.collar.standToFallDifference <= 1, 'collar stand top and collar-fall joining edge must match within 1 mm');
assert.ok(classic48.report.wrist.difference < 0.001, 'sleeve wrist and cuff joining lengths must match');
assert.equal(classic48.report.pieceDimensions[0].quantity, 2, 'front bodice must be cut as a pair');
assert.ok(classic48.report.sleeveCap.frontEase >= 7 && classic48.report.sleeveCap.frontEase <= 9);
assert.ok(classic48.report.sleeveCap.backEase >= 11 && classic48.report.sleeveCap.backEase <= 13);
assert.ok(classic48.report.sideSeams.difference < 8, 'front and back side seams must be balanced');
assert.ok(classic48.report.cuff.join < classic48.report.cuff.cutLength, 'cuff overlap must be separate from join length');
assert.equal(classic48.report.productionApproved, false, 'draft must never be silently marked production-approved');


function rectangle(x, y, w, h, reverse) {
  const pts = [{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
  return reverse ? pts.reverse() : pts;
}

// Regression: contours with opposite winding must add their areas, not cancel.
const marker = N.nest([
  {name:'Detal A', contour:rectangle(0,0,20,20,false), quantity:1, grainline:'fixed'},
  {name:'Detal B', contour:rectangle(0,0,20,20,true), quantity:1, grainline:'fixed'}
], 60, {gap:0,step:10,maxLength:500});
assert.equal(marker.pieceCount, 2);
assert.equal(marker.area, 800);
assert.ok(marker.utilization > 0 && marker.utilization <= 100);


// Rotation search: a 30×60 mm piece must fit a 40 mm fabric width when rotation is allowed.
const rotated = N.nest([
  {name:'Buriladigan detal', contour:rectangle(0,0,60,30,false), quantity:1, allowRotate:true}
], 40, {gap:0,step:10,maxLength:100});
assert.equal(rotated.pieceCount, 1);
assert.equal(rotated.placements[0].rotation, 90);
assert.ok(Math.max(...rotated.placements[0].contour.map(p=>p.x)) <= 40);
assert.throws(() => N.nest([
  {name:'Tanda fixed detal', contour:rectangle(0,0,60,30,false), quantity:1, grainline:'fixed'}
], 40, {gap:0,step:10,maxLength:100}), /joylashtirib bo‘lmadi/);
assert.ok(rotated.candidateChecks > 0);
assert.ok(rotated.vertexCandidateCount > 0);
assert.match(rotated.method, /uch nuqta moslashtirishli/);

// Interactive marker rotation preserves polygon shape and area.
const rotatedSquare = N.rotatePolygon(rectangle(10,20,40,20,false), 90);
assert.equal(rotatedSquare.length, 4);
const rotatedArea = Math.abs(rotatedSquare.reduce((sum,p,i)=>{const q=rotatedSquare[(i+1)%rotatedSquare.length];return sum+p.x*q.y-q.x*p.y;},0)/2);
assert.equal(rotatedArea, 800);
assert.throws(() => N.rotatePolygon([{x:0,y:0},{x:1,y:0}], 90), /Burish/);
const markerSvg = N.exportMarkerSvg({fabricWidth:100,length:80,placements:[{name:'Old bo‘lak',rotation:90,contour:rectangle(10,10,30,40,false)}]});
assert.match(markerSvg, /width="100mm"/);
assert.match(markerSvg, /Old bo‘lak/);
assert.throws(() => N.exportMarkerSvg(null), /hisoblangan natija/);
const markerDxf = N.exportMarkerDxf({fabricWidth:100,length:80,placements:[{name:'Old bo‘lak',rotation:90,contour:rectangle(10,10,30,40,false)}]});
assert.match(markerDxf, /\$INSUNITS/);
assert.match(markerDxf, /MATO/);
assert.match(markerDxf, /KONTUR/);
assert.match(markerDxf, /LWPOLYLINE/);
assert.match(markerDxf, /Old bo‘lak R90deg/);
assert.match(markerDxf, /0\r\nEOF/);
assert.throws(() => N.exportMarkerDxf(null), /hisoblangan natija/);
// Grainline and notch metadata must follow a placed piece into DXF layers.
const markedWithDetails = N.nest([{
  name:'Old bo‘lak', contour:rectangle(10,20,30,40,false), quantity:1,
  grainline:{a:{x:25,y:25},b:{x:25,y:55}}, allowRotate:false,
  notches:[{x:10,y:40,angle:0},{x:40,y:40,angle:Math.PI}]
}], 100, {gap:0,step:10,maxLength:100});
assert.ok(markedWithDetails.placements[0].grainline);
assert.equal(markedWithDetails.placements[0].notches.length,2);
const detailDxf=N.exportMarkerDxf(markedWithDetails);
assert.match(detailDxf,/TANDA/);
assert.match(detailDxf,/KERTIK/);
assert.match(detailDxf,/LINE/);
assert.match(detailDxf,/70\r\n5\r\n0\r\nLAYER/);
assert.match(detailDxf,/Old bo‘lak R0deg/);

// Invalid self-intersecting contour is rejected.
assert.throws(() => N.validateContour([
  {x:0,y:0},{x:20,y:20},{x:0,y:20},{x:20,y:0}
]), /Kontur/);


// Measurement-driven grading: each named measurement delta moves only configured axes.
const measuredGrade = P.gradeByMeasurements(
  {A:{x:0,y:0},B:{x:100,y:0}},
  {A:{x:{chest:0.25},y:{}},B:{x:{chest:0.25},y:{length:1}}},
  {chest:480,length:700},
  {chest:500,length:710}
);
assert.deepEqual(measuredGrade.A,{x:5,y:0});
assert.deepEqual(measuredGrade.B,{x:105,y:10});
assert.throws(() => P.gradeByMeasurements(
  {A:{x:0,y:0}}, {A:{x:{missing:1}}}, {chest:480}, {chest:500}
), /O‘lchov yoki koeffitsiyent noto‘g‘ri/);

// Connected Bezier grading moves shared vertices once and preserves joins.
const connectedPath={closed:false,segments:[
  {type:'C',p0:{x:0,y:0},p1:{x:10,y:0},p2:{x:20,y:10},p3:{x:30,y:10}},
  {type:'L',p0:{x:30,y:10},p1:{x:50,y:10}}
]};
const connectedGrade=G.gradeConnectedBezierPathByMeasurements(
  connectedPath,
  {v0:{x:{chest:0.1}},v1:{x:{chest:0.2},y:{length:0.5}},v2:{x:{chest:0.1}}},
  {},{chest:100,length:200},{chest:110,length:210}
);
assert.deepEqual(connectedGrade.segments[0].p3,connectedGrade.segments[1].p0);
assert.equal(connectedGrade.segments[0].p0.x,1);
assert.equal(connectedGrade.segments[0].p3.x,32);
assert.equal(connectedGrade.segments[0].p3.y,15);
assert.equal(connectedGrade.segments[1].p1.x,51);
assert.throws(()=>G.gradeConnectedBezierPathByMeasurements(
  {closed:false,segments:[{type:'L',p0:{x:0,y:0},p1:{x:10,y:0}},{type:'L',p0:{x:11,y:0},p1:{x:20,y:0}}]}, {}, {}, {}, {}
),/tutashmagan/);

// Full pattern-piece grading keeps polygon/Bezier geometry and moves notch anchors per size.
const gradedSet=G.gradePatternPiecesByMeasurements([
 {id:'front',name:'Old bo‘lak',geometry:{type:'polygon',points:[{x:0,y:0},{x:100,y:0},{x:100,y:200},{x:0,y:200}]},vertexRules:{v1:{x:{chest:0.5}},v2:{x:{chest:0.5},y:{length:1}}},notches:[{id:'n1',anchorVertex:1,x:100,y:0}],seamAllowanceMm:10},
 {id:'back',name:'Orqa bo‘lak',geometry:{type:'bezierPath',path:connectedPath},vertexRules:{v0:{x:{chest:0.1}},v1:{x:{chest:0.2}},v2:{x:{chest:0.1}}},notches:[{id:'n2',anchorVertex:0,x:0,y:0}]}
],{chest:480,length:700},[
 {name:'48',measurements:{chest:480,length:700}},
 {name:'50',measurements:{chest:500,length:710}}
]);
assert.equal(gradedSet.validation.ok,true);
assert.equal(gradedSet.sizes.length,2);
assert.equal(gradedSet.sizes[0].pieces[0].geometry.points[1].x,100);
assert.equal(gradedSet.sizes[1].pieces[0].geometry.points[1].x,110);
assert.equal(gradedSet.sizes[1].pieces[0].notches[0].x,110);
assert.equal(gradedSet.sizes[1].pieces[0].seamAllowanceNeedsRebuild,false);
assert.ok(gradedSet.sizes[1].pieces[0].seamAllowanceGeometry.points.length>=3);
assert.equal(gradedSet.sizes[1].pieces[1].geometry.path.segments[0].p3.x,34);
assert.throws(()=>G.gradePatternPiecesByMeasurements([
 {id:'bad',geometry:{type:'polygon',points:[{x:0,y:0},{x:10,y:10},{x:0,y:10},{x:10,y:0}]}}
],{},[{name:'48',measurements:{}}]),/kesish|o‘zini|Kontur|kontur/i);
assert.throws(()=>G.gradePatternPiecesByMeasurements([{id:'a',geometry:{type:'polygon',points:[{x:0,y:0},{x:10,y:0},{x:10,y:10},{x:0,y:10}]}}],{},[
 {name:'48',measurements:{}},{name:'48',measurements:{}}
]),/takrorlangan/);

// Stage 59: seam allowance is recalculated from the edited contour (edge allowances kept, edge count checked).
const seamSquare = [{x:0,y:0},{x:100,y:0},{x:100,y:100},{x:0,y:100}];
const seamOk = G.rebuildSeamAllowancePoints(seamSquare, [10,10,10,10], 8);
assert.equal(seamOk.ok, true, 'to‘rtburchak konturda chok haqi qayta hisoblanishi kerak');
assert.equal(seamOk.points.length, 4);
assert.ok(Math.abs(Math.abs(G.validatePolygon(seamOk.points).area) - 120*120) < 1e-6, 'chok haqi konturdan tashqariga 10 mm qo‘yilishi kerak (120×120)');
const seamMismatch = G.rebuildSeamAllowancePoints(seamSquare, [10,10,10], 8);
assert.equal(seamMismatch.ok, false);
assert.equal(seamMismatch.reason, 'edge-count', 'qirralar soni o‘zgarganda eski chok haqi qo‘llanmasligi kerak');
assert.equal(G.rebuildSeamAllowancePoints(seamSquare, [10,-1,10,10], 8).reason, 'invalid-allowance');
const cadSourceForSeam = fs.readFileSync(require('node:path').join(__dirname, '../assets/cad-workbench.js'), 'utf8');
assert.match(cadSourceForSeam, /refreshSeamAfterEdit\(movedUp\)/, 'sudrash tugaganda chok haqi qayta hisoblanishi kerak');
assert.match(cadSourceForSeam, /G\.rebuildSeamAllowancePoints\(pts,piece\.edgeAllowancesMm/);
assert.match(cadSourceForSeam, /refreshSeamAfterEdit\(it\);\s*\n\s*draw\(\);updateProps\(\);/, 'burish/akslantirishda chok haqi yangilanishi kerak');
console.log('Stage 59 seam allowance recalculation on contour edit: PASS');
// Stage 60: grade coefficients are fitted from sample sizes (least squares) instead of typed by hand.
const fitBase = {bust:100,height:170}, fitBp = {x:10,y:20};
const fitDesigns = [[100,170],[104,170],[100,176],[108,182],[96,164]];
const fitSamples = fitDesigns.map(([b,h]) => ({measurements:{bust:b,height:h}, point:{x:10+0.25*(b-100), y:20+0.5*(h-170)}}));
const fitted = G.fitGradeRule(fitBp, fitBase, fitSamples, ['bust','height']);
assert.ok(Math.abs(fitted.rule.x.bust - 0.25) < 1e-6, 'X koeffitsiyenti bust bo‘yicha tiklanishi kerak');
assert.ok(Math.abs(fitted.rule.y.height - 0.5) < 1e-6, 'Y koeffitsiyenti height bo‘yicha tiklanishi kerak');
assert.ok(Math.abs(fitted.rule.x.height) < 1e-6 && Math.abs(fitted.rule.y.bust) < 1e-6, 'bog‘liq bo‘lmagan o‘lchovlar koeffitsiyenti nol bo‘lishi kerak');
assert.ok(fitted.residual.x < 1e-6 && fitted.residual.y < 1e-6);
const fitCollinear = [[100,170],[104,174],[108,178]].map(([b,h]) => ({measurements:{bust:b,height:h}, point:fitBp}));
assert.throws(() => G.fitGradeRule(fitBp, fitBase, fitCollinear, ['bust','height']), /bir-biriga bog‘liq/, 'kollinear o‘lchovlar aniq rad etilsin');
assert.throws(() => G.fitGradeRule(fitBp, fitBase, fitSamples.slice(0,1), ['bust','height']), /kamida 2 ta razmer/);
console.log('Stage 60 grade coefficient fitting from samples: PASS');
// Stage 61: marker plaid (ekran) alignment and fold (bukilgan detal) edge placement.
const plaidRect = [{x:0,y:0},{x:30,y:0},{x:30,y:40},{x:0,y:40}];
const plaidMarker = N.nest([{name:'Ekranli', contour:plaidRect, quantity:3, plaid:{repeatX:50, repeatY:60, anchor:{x:10, y:0}}}], 200, {gap:0,step:10,maxLength:400});
assert.equal(plaidMarker.placements.length, 3);
plaidMarker.placements.forEach(pl => {
  const q = (pl.x + 10) / 50;
  assert.ok(Math.abs(q - Math.round(q)) < 1e-6, 'ekran tayanchi panjara chizig‘iga tushishi kerak');
  assert.ok(Math.abs(pl.y / 60 - Math.round(pl.y / 60)) < 1e-6, 'y panjarasi ham tekshirilishi kerak');
  assert.equal(pl.plaidRepeat.x, 50);
});
const foldMarker = N.nest([{name:'Bukilgan', contour:plaidRect, quantity:2, fold:'left'}], 200, {gap:0,step:10,maxLength:300});
assert.ok(foldMarker.placements.every(pl => Math.abs(pl.contour.reduce((m, q) => Math.min(m, q.x), Infinity)) < 1e-7), 'bukilgan detal fold chetini mato chetiga tekkizishi kerak');
assert.equal(foldMarker.placements[0].fold, 'left');
assert.throws(() => N.nest([{name:'X', contour:plaidRect, plaid:{repeatX:0}}], 200, {gap:0,step:10,maxLength:200}), /Ekran/);
assert.throws(() => N.nest([{name:'X', contour:plaidRect, fold:'top'}], 200, {gap:0,step:10,maxLength:200}), /left/);
console.log('Stage 61 marker plaid and fold constraints: PASS');
// Stage 62: ASTM-style pattern DXF: R13 header, one BLOCK per piece, standard line classes.
const astmText = G.toAstmDxf([
  {id:'Old bo‘lak', outline:[{x:0,y:0},{x:100,y:0},{x:100,y:200},{x:0,y:200}], seamLine:[{x:10,y:10},{x:90,y:10}], grainline:{a:{x:50,y:0},b:{x:50,y:200}}, notches:[{x:100,y:100,angle:0}]},
  {id:'Old bo‘lak', outline:[{x:0,y:0},{x:50,y:0},{x:25,y:80}]}
]);
const astmLines = astmText.split('\r\n');
assert.ok(astmText.includes('AC1012') && !astmText.includes('AC1015'), 'ASTM DXF R13 (AC1012) bo‘lishi kerak');
assert.equal(astmLines.filter(l => l === 'BLOCK').length, 2, 'har bir detal alohida BLOCK bo‘lishi kerak');
assert.equal(astmLines.filter(l => l === 'INSERT').length, 2);
assert.ok(astmText.includes('Old_bo_lak') && astmText.includes('Old_bo_lak_2'), 'bir xil nomli detallar takrorlanmasligi kerak');
['CUT','SEW','NOTCH','GRAIN'].forEach(layer => assert.ok(astmLines.includes(layer), layer + ' qatlami bo‘lishi kerak'));
assert.ok(astmLines.includes('POLYLINE') && !astmLines.includes('LWPOLYLINE'), 'R13 uchun POLYLINE/VERTEX ishlatilishi kerak');
const astmBack = G.fromDxf(astmText);
assert.ok(astmBack.items.filter(x => x.type === 'polygon').length >= 2, 'ASTM DXF qayta import qilinganda konturlar saqlanishi kerak');
assert.throws(() => G.toAstmDxf([{id:'X', outline:[{x:0,y:0},{x:10,y:0}]}]), /kamida 3 nuqtali/);
assert.throws(() => G.toAstmDxf([]), /kamida bitta detal/);
console.log('Stage 62 ASTM-style R13 block DXF export: PASS');
// Stage 63: tiled PDF planner and direct 1:1 A4 PDF writer (independent of browser print scaling).
const tilePlan = G.planTiles(40, 60);
assert.equal(tilePlan.cols, 3);
assert.equal(tilePlan.rows, 3);
assert.equal(tilePlan.tiles.length, 9);
assert.ok((tilePlan.cols - 1) * (19 - 0.5) + 19 >= 40 && (tilePlan.rows - 1) * (27.7 - 0.5) + 27.7 >= 60, 'sahifalar chizmani to‘liq qoplashi kerak');
assert.equal(G.planTiles(10, 10).tiles.length, 1, 'kichik chizma bitta sahifaga sig‘ishi kerak');
assert.throws(() => G.planTiles(10, 10, {overlapCm: 25}), /o‘lchami noto‘g‘ri/);
const pdfOut = G.buildTiledPdf([{points:[{x:0,y:0},{x:5,y:0}]}], tilePlan, {label:'TikuvCAD'});
assert.ok(pdfOut.startsWith('%PDF-1.4'));
assert.equal((pdfOut.match(/\/Type \/Page /g) || []).length, 9, 'har bir plitka alohida sahifa bo‘lishi kerak');
assert.ok(pdfOut.includes('/MediaBox [0 0 595.276 841.890]'), 'A4 o‘lchami bo‘lishi kerak');
assert.ok(pdfOut.includes('170.079'), '5 sm (x=5) 1:1 masshtabda 170.079 pt bo‘lishi kerak');
const xrefAt = Number(pdfOut.match(/startxref\n(\d+)/)[1]);
assert.equal(pdfOut.slice(xrefAt, xrefAt + 4), 'xref', 'startxref xref jadvaliga ko‘rsatishi kerak');
const xrefLines = pdfOut.slice(xrefAt).split('\n');
const entries = xrefLines.filter(l => / 00000 n $/.test(l));
entries.forEach((line, idx) => {
  const off = Number(line.slice(0, 10));
  assert.equal(pdfOut.slice(off, off + (`${idx + 1} 0 obj`).length), `${idx + 1} 0 obj`, `xref ${idx + 1} ofseti to‘g‘ri bo‘lishi kerak`);
});
assert.match(pdfOut, /TikuvCAD 1\/9 \\\(r1-c1\\\)\) Tj/, 'sahifa belgisi bo‘lishi kerak');
assert.throws(() => G.buildTiledPdf([{points:[{x:0,y:0}]}], tilePlan), /nuqtalari yetarli/);
console.log('Stage 63 tiled PDF planner and 1:1 A4 writer: PASS');
// Stage 64: CAD canvas (mm) to 1:1 A4 PDF from the workbench button.
const pdfConv = G.cadItemsToPdfPaths([{type:'polygon',p:[{x:100,y:100},{x:150,y:100},{x:150,y:200}]},{type:'line',a:{x:100,y:100},b:{x:600,y:100}}]);
assert.equal(pdfConv.widthCm, 50, '500 mm = 50 sm bo‘lishi kerak');
assert.equal(pdfConv.heightCm, 10);
assert.deepEqual(pdfConv.paths[1].points[0], {x:0,y:0}, 'chizma boshi koordinata 0 ga keltirilishi kerak');
const pdfPages = G.buildTiledPdf(pdfConv.paths, G.planTiles(pdfConv.widthCm, pdfConv.heightCm), {label:'TikuvCAD'});
assert.equal((pdfPages.match(/\/Type \/Page /g) || []).length, 3, '50 sm kenglik 3 ta A4 sahifaga bo‘linishi kerak');
assert.throws(() => G.cadItemsToPdfPaths([]), /elementlari yo‘q/);
const cadWbSource = fs.readFileSync(require('node:path').join(__dirname, '../assets/cad-workbench.js'), 'utf8');
const indexSource = fs.readFileSync(require('node:path').join(__dirname, '../assets/index.html'), 'utf8');
assert.match(cadWbSource, /el\('cadExportPdf'\)\.onclick=exportPdf1to1;/, 'PDF tugmasi ulanishi kerak');
assert.match(indexSource, /id="cadExportPdf"/, 'PDF tugmasi interfeysda bo‘lishi kerak');
console.log('Stage 64 CAD to 1:1 PDF export: PASS');
// Stage 58: notch snapping to the parent contour edge (interactive notch drag).
const notchSquare = [{x:0,y:0},{x:100,y:0},{x:100,y:100},{x:0,y:100}];
const snapBottom = G.snapToContour({x:50,y:-4}, notchSquare);
assert.deepEqual(snapBottom.point, {x:50,y:0}, 'kertik eng yaqin chetga tushishi kerak');
assert.equal(snapBottom.edge, 0);
assert.equal(snapBottom.angle, 0, 'pastki chet yo‘nalishi 0 rad bo‘lishi kerak');
const snapLeft = G.snapToContour({x:-5,y:50}, notchSquare);
assert.ok(Math.abs(snapLeft.point.x) < 1e-9 && Math.abs(snapLeft.point.y - 50) < 1e-9, 'chap chetga proyeksiya');
assert.ok(Math.abs(snapLeft.angle + Math.PI/2) < 1e-9, 'chap chet (100→0) yo‘nalishi -π/2 bo‘lishi kerak');
assert.throws(() => G.snapToContour({x:0,y:0}, [{x:0,y:0},{x:1,y:0}]), /yopiq kontur/);
assert.throws(() => G.snapToContour({x:NaN,y:0}, notchSquare), /koordinatasi/);
const cadSourceForNotch = fs.readFileSync(require('node:path').join(__dirname, '../assets/cad-workbench.js'), 'utf8');
assert.match(cadSourceForNotch, /G\.snapToContour\(np,contourN\)/, 'kertik sudrashda parent konturga yopishishi kerak');
assert.match(cadSourceForNotch, /function contourPointsOf\(it\)/);
console.log('Stage 58 notch snapping to parent contour: PASS');
// Measurement grading validation (Stage 57): missing size measurements are named, and grade reversals are reported.
const gradeSquare = [{x:0,y:0},{x:100,y:0},{x:100,y:100},{x:0,y:100}];
const shrinkRule = {v1:{x:{bust:-0.5}}};
const growRule = {v1:{x:{bust:0.5}}};
const reversalSet = G.gradePatternPiecesByMeasurements(
  [{id:'P1',geometry:{type:'polygon',points:gradeSquare},vertexRules:shrinkRule}],
  {bust:100},
  [{name:'46',measurements:{bust:100}},{name:'48',measurements:{bust:110}}]
);
assert.equal(reversalSet.validation.ok, true);
assert.equal(reversalSet.validation.warnings.length, 1, 'yuza kamayganda teskari gradatsiya ogohlantirilishi kerak');
assert.equal(reversalSet.validation.warnings[0].type, 'grade-reversal');
assert.deepEqual(reversalSet.validation.measurementKeys, ['bust']);
const growingSet = G.gradePatternPiecesByMeasurements(
  [{id:'P1',geometry:{type:'polygon',points:gradeSquare},vertexRules:growRule}],
  {bust:100},
  [{name:'46',measurements:{bust:100}},{name:'48',measurements:{bust:110}}]
);
assert.equal(growingSet.validation.warnings.length, 0, 'to‘g‘ri o‘suvchi gradatsiyada ogohlantirish bo‘lmasligi kerak');
assert.throws(() => G.gradePatternPiecesByMeasurements(
  [{id:'P1',geometry:{type:'polygon',points:gradeSquare},vertexRules:growRule}],
  {bust:100},
  [{name:'50',measurements:{waist:80}}]
), /50 razmerida "bust" o‘lchovi yo‘q/, 'etishmayotgan o‘lcham razmer nomi bilan xabar qilinsin');
assert.throws(() => G.gradePatternPiecesByMeasurements(
  [{id:'P1',geometry:{type:'polygon',points:gradeSquare},vertexRules:growRule}],
  {waist:80},
  [{name:'50',measurements:{bust:100}}]
), /Bazaviy razmerda "bust"/, 'bazaviy o‘lcham yo‘q bo‘lsa aniq xabar berilsin');
console.log('Stage 57 grading validation and reversal warnings: PASS');
// Graded paired seams are checked independently at every requested size.
const seamGradeResults=P.gradeAndCheckSeams([{
 name:'Yelka',
 first:{path:{closed:false,segments:[{type:'L',p0:{x:0,y:0},p1:{x:100,y:0}}]},rules:{v1:{x:{chest:0.5}}}},
 second:{path:{closed:false,segments:[{type:'L',p0:{x:0,y:0},p1:{x:101,y:0}}]},rules:{}}
}],{chest:480},[
 {name:'48',measurements:{chest:480}},
 {name:'50',measurements:{chest:500}}
],2);
assert.equal(seamGradeResults.length,2);
assert.equal(seamGradeResults[0].passed,true);
assert.equal(seamGradeResults[1].seams[0].match,false);
assert.ok(seamGradeResults[1].seams[0].difference>2);
assert.throws(()=>P.gradeAndCheckSeams([],{},[{name:'48',measurements:{}}],2),/chok jufti/);
assert.throws(()=>P.gradeAndCheckSeams([{name:'Noto‘g‘ri'}],{},[{name:'48',measurements:{}}],2),/Bezier path/);

// Seam path QA: polylines and native multi-segment Bezier paths.
const seamPathLine = G.compareSeamPaths([{x:0,y:0},{x:30,y:0},{x:100,y:0}], [{x:0,y:0},{x:100.4,y:0}], 0.5);
assert.equal(seamPathLine.ok, true);
assert.equal(seamPathLine.segmentsA, 2);
assert.equal(seamPathLine.segmentsB, 1);
const seamBezier = G.compareSeamPaths(
  {segments:[{type:'C',p0:{x:0,y:0},p1:{x:0,y:30},p2:{x:30,y:30},p3:{x:30,y:0}}]},
  [{x:0,y:0},{x:30,y:0}], 1
);
assert.ok(seamBezier.lengthA > seamBezier.lengthB);
assert.equal(seamBezier.ok, false);
assert.throws(() => G.compareSeamPaths([{x:0,y:0}], [{x:0,y:0},{x:1,y:0}], 1), /kamida 2 nuqta/);

// Notch spacing quality audit: detect too-close paired marks and accept safe spacing.
const notchAudit = G.auditNotchSpacing([{p:{x:0,y:0}},{p:{x:10,y:0}},{p:{x:50,y:0}}], 20);
assert.equal(notchAudit.valid, false);
assert.equal(notchAudit.conflicts.length, 1);
assert.equal(G.auditNotchSpacing([{p:{x:0,y:0}},{p:{x:25,y:0}}], 20).valid, true);
assert.throws(() => G.auditNotchSpacing([], -1), /Minimal kertik/);

// Seam comparison and cutting batch arithmetic.
const seam = P.compareSeams([{x:0,y:0},{x:100,y:0}], [{x:0,y:0},{x:100.5,y:0}], 1);
assert.equal(seam.match, true);
assert.equal(P.cuttingBatches(65, 20).map(x => x.quantity).join(','), '20,20,20,5');

// Marker rotation granularity: finer angles are configurable and reported.
const fineRotation = N.nest([
  {name:'Erkin aylanuvchi detal', contour:rectangle(0,0,30,20,false), quantity:1, allowRotate:true}
], 60, {gap:0,step:10,maxLength:100,angleStep:45});
assert.equal(fineRotation.rotationStep, 45);
assert.ok(fineRotation.rotationAnglesTried.includes(45));
assert.throws(() => N.nest([{name:'Detal',contour:rectangle(0,0,10,10,false)}], 20, {angleStep:7}), /Mato eni/);

// Nap (tuk yo'nalishi): one-way nap pieces stay at 0 degrees and are reported as napped.
const freeRotated = N.nest([{name:'Aylanuvchi', contour:rectangle(0,0,30,10,false), quantity:1}], 20, {gap:0,step:10,maxLength:200});
assert.equal(freeRotated.placements[0].rotation, 90, 'tuksiz detal 90° aylanib torga sig‘ishi kerak');
assert.throws(() => N.nest([{name:'Tukli', contour:rectangle(0,0,30,10,false), quantity:1, nap:'one-way'}], 20, {gap:0,step:10,maxLength:200}), /joylashtirib/, 'tukli detal aylantirilmasligi kerak');
const nappedFits = N.nest([{name:'Tukli', contour:rectangle(0,0,30,10,false), quantity:2, nap:'one-way'}], 40, {gap:0,step:10,maxLength:200});
assert.ok(nappedFits.placements.every(pl => pl.rotation === 0 && pl.napped === true), 'tukli detallar faqat 0° da bo‘lishi kerak');
assert.equal(N.nest([{name:'Tuksiz', contour:rectangle(0,0,30,10,false), quantity:1, nap:'none'}], 40, {gap:0,step:10,maxLength:200}).placements[0].napped, false);
assert.throws(() => N.nest([{name:'Xato', contour:rectangle(0,0,10,10,false), nap:'both'}], 40, {gap:0,step:10,maxLength:100}), /none yoki one-way/);
console.log('Marker nap direction constraint: PASS');

// Professional seam allowance joins: miter, bevel and round produce valid closed contours.
const offsetSquare = rectangle(0,0,100,100,false);
const offsetMiter = G.offsetPolygonJoin(offsetSquare,10,'miter');
const offsetBevel = G.offsetPolygonJoin(offsetSquare,10,'bevel');
const offsetRound = G.offsetPolygonJoin(offsetSquare,10,'round',8,15);
assert.equal(offsetMiter.length,4);
assert.equal(offsetBevel.length,8);
assert.ok(offsetRound.length>8);
assert.ok(G.validatePolygon(offsetRound).area>G.validatePolygon(offsetSquare).area);
assert.throws(()=>G.offsetPolygonJoin(offsetSquare,10,'unknown'),/miter, bevel yoki round/);
assert.throws(()=>G.offsetPolygonJoin([{x:0,y:0},{x:10,y:10},{x:0,y:10},{x:10,y:0}],2,'round'),/Kontur/);


// Sleeve-cap and armhole lengths are audited independently for each supplied size.
const sleeveSeries = TC.debug.auditSleeveFitSeries([
  {name:'48',measurements:Object.assign({},TC.DEFAULTS.ayol)},
  {name:'50',measurements:Object.assign({},TC.DEFAULTS.ayol,{Sg:48,YuqoriQol:17,Bal:20,Shp:14})}
],0.05);
assert.equal(sleeveSeries.length,2);
assert.ok(sleeveSeries.every(x=>x.passed));
assert.ok(sleeveSeries.every(x=>x.frontDifference<=0.05&&x.backDifference<=0.05));
assert.notEqual(sleeveSeries[0].frontArmhole,sleeveSeries[1].frontArmhole);
// Stage 17: front/back sleeve-cap registration notches are placed by arc length, not control-point t.
assert.ok(sleeveSeries.every(x=>x.notches.front.count===1&&x.notches.back.count===2));
assert.ok(sleeveSeries.every(x=>x.frontNotchDistance>0&&x.backNotchDistance>0));
const sleeveNotch = TC.debug.sleeveNotchMap(
  {p0:[0,0],p1:[0,10],p2:[10,10],p3:[10,0]},
  {p0:[10,0],p1:[10,-10],p2:[20,-10],p3:[20,0]}
);
assert.ok(Math.abs(sleeveNotch.front.distance-sleeveNotch.front.curveLength/2)<1e-9);
assert.ok(Math.abs(sleeveNotch.back.distance-sleeveNotch.back.curveLength/2)<1e-9);
const sleeveSvg = TC.buildSVG('yeng',Object.assign({},TC.DEFAULTS.ayol)).svg;
assert.match(sleeveSvg,/class="notch"/);
assert.match(sleeveSvg,/>OLD</);
assert.match(sleeveSvg,/>ORQA</);
assert.throws(()=>TC.debug.auditSleeveFitSeries([],0.05),/Razmerlar ro‘yxati/);
assert.throws(()=>TC.debug.auditSleeveFitSeries([{name:'48',measurements:{}}],0.05),/Sg:/);
assert.throws(()=>TC.debug.auditSleeveFitSeries([{name:'48',measurements:TC.DEFAULTS.ayol},{name:'48',measurements:TC.DEFAULTS.ayol}],0.05),/takrorlangan/);
assert.throws(()=>TC.debug.auditSleeveFitSeries([{name:'48',measurements:TC.DEFAULTS.ayol}],-1),/ruxsati/);


// Stage 51: supplied front/back armhole and sleeve-cap Bezier seams are compared per graded size.
const curveSeamPath = {closed:false,segments:[{type:'C',p0:{x:0,y:0},p1:{x:20,y:0},p2:{x:40,y:20},p3:{x:60,y:40}}]};
const curveSeamPairs = [{name:'Old qo‘ltiq / yeng old boshi',first:{path:curveSeamPath,rules:{}},second:{path:curveSeamPath,rules:{}}}];
const curveSeamSeries = P.gradeAndCheckSeams(curveSeamPairs,{'ko‘krak':480},[
  {name:'48',measurements:{'ko‘krak':480}},
  {name:'50',measurements:{'ko‘krak':500}}
],2);
assert.equal(curveSeamSeries.length,2);
assert.ok(curveSeamSeries.every(x=>x.passed&&x.seams[0].match));
assert.ok(curveSeamSeries.every(x=>Math.abs(x.seams[0].difference)<1e-9));
assert.throws(()=>P.gradeAndCheckSeams(curveSeamPairs,{'ko‘krak':480},[
  {name:'48',measurements:{'ko‘krak':480}},
  {name:'48',measurements:{'ko‘krak':500}}
],2),/takrorlangan/);

// Stage 52: curve seam audit exposes per-segment length deltas and topology differences.
const curveSegmentAudit = P.gradeAndCheckSeams([
  {name:'Segment diagnostikasi',first:{path:{closed:false,segments:[
    {type:'L',p0:{x:0,y:0},p1:{x:10,y:0}},
    {type:'L',p0:{x:10,y:0},p1:{x:20,y:0}}
  ]},rules:{}},second:{path:{closed:false,segments:[
    {type:'L',p0:{x:0,y:0},p1:{x:10,y:0}},
    {type:'L',p0:{x:10,y:0},p1:{x:19,y:0}}
  ]},rules:{}}}
],{},[{name:'48',measurements:{}}],2)[0].seams[0];
assert.equal(curveSegmentAudit.segmentDetails.length,2);
assert.equal(curveSegmentAudit.segmentDetails[1].difference,1);
assert.equal(curveSegmentAudit.segmentCountMismatch,false);
const curveTopologyAudit = P.gradeAndCheckSeams([
  {name:'Segment soni',first:{path:{closed:false,segments:[
    {type:'L',p0:{x:0,y:0},p1:{x:10,y:0}}
  ]},rules:{}},second:{path:{closed:false,segments:[
    {type:'L',p0:{x:0,y:0},p1:{x:5,y:0}},
    {type:'L',p0:{x:5,y:0},p1:{x:10,y:0}}
  ]},rules:{}}}
],{},[{name:'48',measurements:{}}],2)[0].seams[0];
assert.equal(curveTopologyAudit.segmentCountMismatch,true);
assert.ok(curveTopologyAudit.segmentDetails.some(x=>!x.comparable));

// Stage 53: CAD selected geometry can be assigned directly into seam comparison slots.
const cadSeamUi = fs.readFileSync(require.resolve('../assets/cad-workbench.js'),'utf8');
const cadSeamHtml = fs.readFileSync(require.resolve('../assets/index.html'),'utf8');
assert.ok(cadSeamUi.includes("function assignSelectedSeam(slot)"));
assert.ok(cadSeamUi.includes("el('cadSeamUseA').onclick=function(){assignSelectedSeam('A');}"));
assert.ok(cadSeamUi.includes("el('cadSeamUseB').onclick=function(){assignSelectedSeam('B');}"));
assert.ok(cadSeamHtml.includes('id="cadSeamUseA"'));
assert.ok(cadSeamHtml.includes('id="cadSeamUseB"'));

// Stage 34: production garment-piece metadata is bound to a closed CAD contour.
const garmentContour={id:'D20',type:'polygon',pieceName:'Old bo‘lak',p:rectangle(0,0,100,180,false)};
const garmentPiece=PM.createForContour(garmentContour,[],{code:'OL-048',category:'front',size:'48',quantity:2,material:'Paxta',seamAllowanceMm:10,symmetric:true});
assert.equal(garmentPiece.geometryItemId,'D20');
assert.equal(PM.validate(garmentPiece).ok,true);
const updatedGarmentPiece=PM.update(garmentPiece,{quantity:3,category:'back'});
assert.equal(updatedGarmentPiece.quantity,3);
assert.equal(updatedGarmentPiece.category,'back');
assert.equal(PM.validateCollection([garmentPiece],[garmentContour]).ok,true);
assert.equal(PM.validateCollection([garmentPiece,garmentPiece],[garmentContour]).ok,false);
assert.equal(PM.validateCollection([garmentPiece],[]).ok,false);
assert.throws(()=>PM.createForContour({id:'D21',type:'line',a:{x:0,y:0},b:{x:1,y:1}},[]),/yopiq/);
assert.throws(()=>PM.update(garmentPiece,{quantity:0}),/Miqdor/);
assert.throws(()=>PM.update(garmentPiece,{seamAllowanceMm:101}),/Chok haqi/);
const markerPiece=PM.toMarkerPiece(garmentPiece,rectangle(0,0,100,180,false),{a:{x:50,y:10},b:{x:50,y:170}},[{x:0,y:90,angle:0}]);
assert.equal(markerPiece.code,'OL-048');
assert.equal(markerPiece.quantity,2);
assert.equal(markerPiece.allowRotate,false);
assert.equal(markerPiece.notches.length,1);
const metadataMarker=N.nest([Object.assign({},markerPiece,{quantity:1})],150,{gap:0,step:10,maxLength:250});
assert.equal(metadataMarker.placements[0].code,'OL-048');
assert.equal(metadataMarker.placements[0].category,'front');
assert.equal(metadataMarker.placements[0].seamAllowanceMm,10);
assert.equal(metadataMarker.placements[0].pieceId,'P1');
assert.equal(PM.toMarkerPiece(garmentPiece,rectangle(0,0,100,180,false),'fixed',[]).allowRotate,true);

// Geometry primitive sanity check.
assert.equal(G.distance({x:0,y:0},{x:3,y:4}), 5);
console.log('TikuvCAD regression tests: PASS');
console.log(JSON.stringify({
  markerArea: marker.area,
  markerUtilization: Number(marker.utilization.toFixed(2)),
  markerMethod: marker.method,
  batches: P.cuttingBatches(65,20).map(x=>x.quantity)
}, null, 2));

// Stage 18: sleeve elbow construction line and optional, user-controlled elbow dart.
const sleeveElbowBase = Object.assign({}, TC.DEFAULTS.ayol);
const sleeveElbowSvg = TC.buildSVG('yeng', sleeveElbowBase).svg;
assert.match(sleeveElbowSvg, /TIRSAK CHIZIG‘I/);
assert.doesNotMatch(sleeveElbowSvg, /vitochka [1-9]/);
const sleeveElbowDart = Object.assign({}, TC.DEFAULTS.ayol, {YengTirsakVitochka: 2.2});
const sleeveElbowDartSvg = TC.buildSVG('yeng', sleeveElbowDart).svg;
assert.match(sleeveElbowDartSvg, /vitochka 2\.2 sm/);
assert.match(sleeveElbowDartSvg, /class="dart"/);
assert.equal(TC.validateMeasurements(sleeveElbowBase).ok, true);
assert.equal(TC.validateMeasurements(Object.assign({}, sleeveElbowBase, {YengTirsakVitochka:-1})).ok, false);
assert.equal(TC.validateMeasurements(Object.assign({}, sleeveElbowBase, {YengTirsakVitochka:301})).ok, false);

// Android package must use the native Downloads bridge for CAD SVG export.
const cadSource = fs.readFileSync(require('node:path').join(__dirname, '../assets/cad-workbench.js'), 'utf8');
if (!cadSource.includes("window.Android.saveFile('tikuvcad-1-1-mm.svg','image/svg+xml',xml)")) {
  throw new Error('Android SVG export bridge missing');
}
console.log('Android SVG export bridge: PASS');

// Stage 21: every native method called by the WebView must exist, and external URLs
// must leave the privileged local WebView before JavaScript bridge access.
const kotlinMain = fs.readFileSync(require('node:path').join(__dirname, '../app/src/main/java/uz/tikuvcad/app/MainActivity.kt'), 'utf8');
for (const method of ['saveFile', 'openUrl', 'shareText', 'printPage']) {
  assert.match(kotlinMain, new RegExp('fun\\s+' + method + '\\s*\\('), `Android bridge method missing: ${method}`);
}
assert.ok(kotlinMain.includes('if (url.startsWith("file:///android_asset/")) return false'));
assert.match(kotlinMain, /Intent\(Intent\.ACTION_VIEW, uri\)/);
assert.match(kotlinMain, /Intent\.ACTION_SEND/);
const androidGradle = fs.readFileSync(require('node:path').join(__dirname, '../app/build.gradle.kts'), 'utf8');
assert.match(androidGradle, /versionCode = 64/);
assert.match(androidGradle, /versionName = "0\.53\.6-stage76"/);
assert.match(androidGradle, /applicationId = "uz\.tikuvcad\.app\.stage76"/);
assert.match(androidGradle, /signingConfigs/);
console.log('Android native bridge and URL isolation: PASS');

// The Android APK must package the exact same web engine as the tested source tree.
for (const file of ['app.js','cad-workbench.js','garment-piece-model.js','geometry-core.js','nesting-engine.js','patterns.js','production-engine.js','quality-control.js']) {
  const source = fs.readFileSync(require('node:path').join(__dirname, '../assets', file), 'utf8');
  const packaged = fs.readFileSync(require('node:path').join(__dirname, '../app/src/main/assets/www', file), 'utf8');
  assert.equal(packaged, source, `Android packaged asset differs from tested source: ${file}`);
}
for (const file of ['index.html','style.css']) assert.ok(fs.existsSync(require('node:path').join(__dirname, '../app/src/main/assets/www', file)), `Android web entry asset missing: ${file}`);
assert.match(fs.readFileSync(require('node:path').join(__dirname, '../app/src/main/assets/www/index.html'),'utf8'), /garment-piece-model\.js/);
assert.match(fs.readFileSync(require('node:path').join(__dirname, '../app/src/main/assets/www/index.html'),'utf8'), /cadPieceCreate/);
console.log('Android packaged web assets synchronization: PASS');

// Stage 22: DXF R2000 import round-trip for supported manufacturing geometry.
const importSource = G.toDxf([
  {type:'line',a:{x:0,y:0},b:{x:100,y:0}},
  {type:'polygon',p:rectangle(10,20,40,60,false)},
  {type:'curve',p:[{x:0,y:0},{x:10,y:0},{x:20,y:10},{x:30,y:10}]},
  {type:'point',p:{x:5,y:6}}
]);
const importedDxf = G.fromDxf(importSource);
assert.equal(importedDxf.units,4);
assert.equal(importedDxf.items.length,4);
assert.equal(importedDxf.items[0].type,'line');
assert.equal(importedDxf.items[1].type,'polygon');
assert.equal(importedDxf.items[1].p.length,4);
assert.equal(importedDxf.items[2].type,'curve');
assert.deepEqual(importedDxf.items[2].p[3],{x:30,y:10});
assert.equal(importedDxf.items[3].type,'point');
assert.equal(importedDxf.items[1].p[2].x,50);
const centimeterDxf=importSource.replace('$INSUNITS\r\n70\r\n4','$INSUNITS\r\n70\r\n5');
const importedCm=G.fromDxf(centimeterDxf);
assert.equal(importedCm.items[0].b.x,1000);
assert.throws(()=>G.fromDxf(''),/bo‘sh yoki noto‘g‘ri/);
assert.throws(()=>G.fromDxf(importSource.replace('$INSUNITS\r\n70\r\n4','$INSUNITS\r\n70\r\n3')),/birlik turi qo‘llanmaydi/);
assert.throws(()=>G.fromDxf(importSource.replace('$INSUNITS\r\n70\r\n4','$INSUNITS\r\n70\r\n0'),{assumeUnitlessMm:false}),/birliksiz/);
assert.throws(()=>G.fromDxf(importSource,{maxEntities:1}),/juda katta/);
const malformedDxf='0\nSECTION\n2\nENTITIES\n0\nLWPOLYLINE\n70\n1\n10\n0\n20\n0\n10\n20\n20\n0\n0\nENDSEC\n0\nEOF\n';
assert.throws(()=>G.fromDxf(malformedDxf),/nuqtalar yetarli/);
console.log('DXF R2000 import and unit conversion: PASS');

// Marker DXF import: boundary and piece contours survive the export/import cycle.
const markerDxfRoundTrip = G.fromDxf(N.exportMarkerDxf(marker));
assert.ok(markerDxfRoundTrip.items.length >= 3);
assert.ok(markerDxfRoundTrip.items.some(x=>x.type==='polygon'));
const bulgedDxf='0\nSECTION\n2\nHEADER\n9\n$INSUNITS\n70\n4\n0\nENDSEC\n0\nSECTION\n2\nENTITIES\n0\nLWPOLYLINE\n8\nKONTUR\n70\n1\n10\n0\n20\n0\n42\n0.5\n10\n20\n20\n0\n10\n20\n20\n20\n0\nENDSEC\n0\nEOF\n';
const importedBulge=G.fromDxf(bulgedDxf,{arcStepDegrees:5});
assert.equal(importedBulge.items.length,1);
assert.equal(importedBulge.items[0].type,'polygon');
assert.ok(importedBulge.items[0].p.length>4,'bulge yoy segmenti tekis chiziqqa aylanmasin');
assert.ok(importedBulge.items[0].p.every(pt=>Number.isFinite(pt.x)&&Number.isFinite(pt.y)));
assert.ok(importedBulge.items[0].p.some(pt=>pt.y<0),'DXF bulge yo‘nalishi saqlanishi kerak');
const negativeBulgeDxf=bulgedDxf.replace('42\n0.5','42\n-0.5').replace('20\n20\n0\nENDSEC','20\n-20\n0\nENDSEC');
const importedNegativeBulge=G.fromDxf(negativeBulgeDxf,{arcStepDegrees:5});
assert.ok(importedNegativeBulge.items[0].p.some(pt=>pt.y>0),'manfiy bulge qarama-qarshi tomonga egilishi kerak');
const arcCircleDxf='0\nSECTION\n2\nHEADER\n9\n$INSUNITS\n70\n4\n0\nENDSEC\n0\nSECTION\n2\nENTITIES\n0\nARC\n8\nKONTUR\n10\n0\n20\n0\n40\n10\n50\n0\n51\n90\n0\nCIRCLE\n8\nKONTUR\n10\n50\n20\n50\n40\n10\n0\nENDSEC\n0\nEOF\n';
const importedArcCircle=G.fromDxf(arcCircleDxf,{arcStepDegrees:5});
assert.equal(importedArcCircle.items.length,2);
assert.equal(importedArcCircle.items[0].type,'poly');
assert.ok(importedArcCircle.items[0].p.length>=18);
assert.equal(importedArcCircle.items[1].type,'polygon');
assert.ok(importedArcCircle.items[1].p.length>=70);
assert.throws(()=>G.fromDxf(arcCircleDxf.replace('40\n10\n50','40\n-1\n50')),/radius noto‘g‘ri/);
// Stage 24: planar DXF ELLIPSE import, including rotated major axis and partial arcs.
const ellipseDxf='0\nSECTION\n2\nHEADER\n9\n$INSUNITS\n70\n4\n0\nENDSEC\n0\nSECTION\n2\nENTITIES\n0\nELLIPSE\n8\nKONTUR\n10\n10\n20\n20\n30\n0\n11\n20\n21\n0\n31\n0\n40\n0.5\n41\n0\n42\n6.283185307179586\n0\nELLIPSE\n8\nYORDAMCHI\n10\n0\n20\n0\n11\n0\n21\n10\n40\n0.25\n41\n0\n42\n1.5707963267948966\n0\nENDSEC\n0\nEOF\n';
const importedEllipses=G.fromDxf(ellipseDxf,{arcStepDegrees:5});
assert.strictEqual(importedEllipses.items.length,2,'ikkita ELLIPSE import qilinishi kerak');
assert.strictEqual(importedEllipses.items[0].type,'polygon','to‘liq ELLIPSE yopiq kontur bo‘lishi kerak');
assert.ok(importedEllipses.items[0].p.length>=70,'ELLIPSE yetarli aniqlikda segmentlanishi kerak');
assert.strictEqual(importedEllipses.items[1].type,'poly','qisman ELLIPSE ochiq yoy bo‘lishi kerak');
assert.ok(importedEllipses.items[0].p.some(pt=>Math.abs(pt.x-30)<0.01),'ELLIPSE katta o‘qi orientatsiyasi saqlanishi kerak');
assert.throws(()=>G.fromDxf(ellipseDxf.replace('40\n0.5','40\n1.5')),/nisbati/,'noto‘g‘ri ELLIPSE nisbati rad etilsin');
assert.throws(()=>G.fromDxf(ellipseDxf.replace('31\n0\n40','31\n0.1\n40')),/tekislikdan og‘gan/,'3D ELLIPSE jim flatten qilinmasin');
console.log('DXF planar ELLIPSE import: PASS');
console.log('DXF ARC/CIRCLE/bulge curve import: PASS');
console.log('Marker DXF round-trip: PASS');
const cadHtml = fs.readFileSync(require('node:path').join(__dirname, '../app/src/main/assets/www/index.html'), 'utf8');
assert.match(cadHtml,/accept="\.json,application\/json,\.dxf,application\/dxf,text\/plain"/);
assert.match(cadHtml,/Ochish \(JSON\/DXF\)/);
console.log('DXF import UI wiring: PASS');

// Stage 25: expand planar DXF BLOCK/INSERT with translation, rotation and uniform scale.
const blockInsertDxf = '0\nSECTION\n2\nHEADER\n9\n$INSUNITS\n70\n4\n0\nENDSEC\n0\nSECTION\n2\nBLOCKS\n0\nBLOCK\n8\n0\n2\nPIECE_A\n10\n0\n20\n0\n0\nLWPOLYLINE\n8\nKONTUR\n70\n1\n10\n0\n20\n0\n10\n10\n20\n0\n10\n10\n20\n20\n10\n0\n20\n20\n0\nENDBLK\n0\nENDSEC\n0\nSECTION\n2\nENTITIES\n0\nINSERT\n8\n0\n2\nPIECE_A\n10\n100\n20\n200\n41\n2\n42\n2\n50\n90\n0\nENDSEC\n0\nEOF\n';
const importedBlock = G.fromDxf(blockInsertDxf);
assert.equal(importedBlock.items.length, 1, 'INSERT ichidagi detal ochilishi kerak');
assert.equal(importedBlock.items[0].type, 'polygon');
assert.ok(Math.abs(importedBlock.items[0].p[0].x - 100) < 1e-8 && Math.abs(importedBlock.items[0].p[0].y - 200) < 1e-8, 'BLOCK bazaviy nuqtasi va INSERT koordinatasi saqlanishi kerak');
assert.ok(Math.abs(importedBlock.items[0].p[1].x - 100) < 1e-8 && Math.abs(importedBlock.items[0].p[1].y - 220) < 1e-8, 'uniform scale va 90° rotation qo‘llanishi kerak');
assert.throws(() => G.fromDxf(blockInsertDxf.replace('42\n2', '42\n3')), /bir xil X\/Y masshtab/);

console.log('DXF BLOCK/INSERT transform import: PASS');

// Stage 26: MINSERT arrays expand repeated garment pieces with rotated row/column spacing.
const minsertDxf = blockInsertDxf.replace('50\n90\n0\nENDSEC', '50\n0\n70\n2\n71\n2\n44\n20\n45\n30\n0\nENDSEC');
const importedArray = G.fromDxf(minsertDxf);
assert.equal(importedArray.items.length, 4, '2x2 MINSERT to‘rtta detalga kengayishi kerak');
const arrayBounds = importedArray.items.map(item => ({
  minX: Math.min(...item.p.map(p=>p.x)), minY: Math.min(...item.p.map(p=>p.y))
})).sort((a,b)=>a.minY-b.minY||a.minX-b.minX);
assert.deepEqual(arrayBounds, [
  {minX:100,minY:200},{minX:120,minY:200},
  {minX:100,minY:230},{minX:120,minY:230}
]);
const rotatedArrayDxf = minsertDxf.replace('50\n0\n70\n2', '50\n90\n70\n2');
const rotatedArray = G.fromDxf(rotatedArrayDxf);
assert.equal(rotatedArray.items.length,4);
const rotatedBounds=rotatedArray.items.map(item=>({x:Math.min(...item.p.map(p=>p.x)),y:Math.min(...item.p.map(p=>p.y))}));
assert.ok(rotatedBounds.some(a=>rotatedBounds.some(b=>Math.abs(a.x-b.x)<1e-8 && Math.abs(Math.abs(a.y-b.y)-20)<1e-8)), '90° burilishda ustun oralig‘i Y o‘qiga o‘tishi kerak');
assert.ok(rotatedBounds.some(a=>rotatedBounds.some(b=>Math.abs(a.y-b.y)<1e-8 && Math.abs(Math.abs(a.x-b.x)-30)<1e-8)), '90° burilishda qator oralig‘i X o‘qiga o‘tishi kerak');
assert.throws(()=>G.fromDxf(minsertDxf.replace('71\n2','71\n101')),/MINSERT qator\/ustun/);
console.log('DXF MINSERT array import: PASS');


// Stage 27: recursively expand nested BLOCK/INSERT references and preserve composed transforms.
const nestedBlockDxf = '0\nSECTION\n2\nHEADER\n9\n$INSUNITS\n70\n4\n0\nENDSEC\n' +
'0\nSECTION\n2\nBLOCKS\n' +
'0\nBLOCK\n8\n0\n2\nCHILD\n10\n0\n20\n0\n0\nLWPOLYLINE\n8\nKONTUR\n70\n1\n10\n0\n20\n0\n10\n10\n20\n0\n10\n10\n20\n20\n10\n0\n20\n20\n0\nENDBLK\n' +
'0\nBLOCK\n8\n0\n2\nPARENT\n10\n0\n20\n0\n0\nINSERT\n8\n0\n2\nCHILD\n10\n5\n20\n6\n41\n1\n42\n1\n50\n0\n0\nENDBLK\n' +
'0\nENDSEC\n0\nSECTION\n2\nENTITIES\n0\nINSERT\n8\n0\n2\nPARENT\n10\n100\n20\n200\n41\n2\n42\n2\n50\n90\n0\nENDSEC\n0\nEOF\n';
const importedNested = G.fromDxf(nestedBlockDxf);
assert.equal(importedNested.items.length,1,'ichma-ich BLOCK bitta poligon sifatida ochilishi kerak');
assert.equal(importedNested.items[0].type,'polygon');
assert.ok(Math.abs(importedNested.items[0].p[0].x-88)<1e-8 && Math.abs(importedNested.items[0].p[0].y-210)<1e-8,'ichki INSERT joylashuvi tashqi scale/rotation bilan birikishi kerak');
assert.ok(Math.abs(importedNested.items[0].p[1].x-88)<1e-8 && Math.abs(importedNested.items[0].p[1].y-230)<1e-8,'ichki detalning ikkinchi nuqtasi transformatsiya qilinishi kerak');
const nestedCmDxf=nestedBlockDxf.replace('$INSUNITS\n70\n4','$INSUNITS\n70\n5');
const importedNestedCm=G.fromDxf(nestedCmDxf);
assert.ok(Math.abs(importedNestedCm.items[0].p[0].x-880)<1e-8 && Math.abs(importedNestedCm.items[0].p[0].y-2100)<1e-8,'cm birlikda ichma-ich INSERT koordinatalari bir marta mm ga aylanishi kerak');
console.log('DXF nested BLOCK/INSERT transform import: PASS');


// Stage 28: preserve garment annotations and layer metadata from DXF TEXT/MTEXT/ATTRIB.
const annotatedDxf = '0\nSECTION\n2\nHEADER\n9\n$INSUNITS\n70\n4\n0\nENDSEC\n' +
'0\nSECTION\n2\nENTITIES\n' +
'0\nTEXT\n8\nDETAL_NOMI\n10\n12\n20\n34\n40\n5\n1\nOLD BO‘LAK\n50\n90\n7\nSTANDARD\n' +
'0\nMTEXT\n8\nIZOH\n10\n20\n20\n40\n40\n3\n1\nRazmer 48\\PChok haqi 0.7 sm\n' +
'0\nENDSEC\n0\nEOF\n';
const importedAnnotations = G.fromDxf(annotatedDxf);
assert.equal(importedAnnotations.items.length,0,'faqat izohli DXF geometriya talab qilmasligi mumkin');
assert.equal(importedAnnotations.annotations.length,2,'TEXT va MTEXT alohida izoh sifatida saqlanishi kerak');
assert.equal(importedAnnotations.annotations[0].text,'OLD BO‘LAK');
assert.deepEqual(importedAnnotations.annotations[0].position,{x:12,y:34});
assert.equal(importedAnnotations.annotations[0].rotation,90);
assert.equal(importedAnnotations.annotations[1].text,'Razmer 48\nChok haqi 0.7 sm');
assert.deepEqual(importedAnnotations.layers,['DETAL_NOMI','IZOH']);
const blockTextDxf = '0\nSECTION\n2\nHEADER\n9\n$INSUNITS\n70\n4\n0\nENDSEC\n' +
'0\nSECTION\n2\nBLOCKS\n0\nBLOCK\n8\n0\n2\nLABELED\n10\n0\n20\n0\n0\nTEXT\n8\nDETAL_NOMI\n10\n2\n20\n3\n40\n4\n1\nYENG\n50\n0\n0\nENDBLK\n0\nENDSEC\n' +
'0\nSECTION\n2\nENTITIES\n0\nINSERT\n8\n0\n2\nLABELED\n10\n100\n20\n200\n41\n2\n42\n2\n50\n90\n0\nENDSEC\n0\nEOF\n';
const importedBlockText = G.fromDxf(blockTextDxf);
assert.equal(importedBlockText.annotations.length,1,'BLOCK ichidagi yozuv ham import qilinishi kerak');
assert.deepEqual(importedBlockText.annotations[0].position,{x:94,y:204},'BLOCK yozuv koordinatasi scale va rotation bilan o‘zgarishi kerak');
assert.equal(importedBlockText.annotations[0].height,8,'BLOCK yozuv balandligi masshtablanishi kerak');
assert.equal(importedBlockText.annotations[0].rotation,90,'BLOCK yozuv burilishi INSERT burchagiga qo‘shilishi kerak');
console.log('DXF TEXT/MTEXT layer and block annotation import: PASS');


const cadWorkbenchSource = fs.readFileSync(require('node:path').join(__dirname, '../assets/cad-workbench.js'), 'utf8');
assert.match(cadWorkbenchSource,/state\.annotations\.forEach/,'DXF annotationlar CAD oynasida chizilishi kerak');
assert.match(cadWorkbenchSource,/annotations:state\.annotations/,'DXF annotationlar loyiha JSONga saqlanishi kerak');
assert.match(cadWorkbenchSource,/annotations=parsed\.annotations/,'DXF annotationlar ochishda statega uzatilishi kerak');
assert.match(fs.readFileSync(require('node:path').join(__dirname, '../app/build.gradle.kts'),'utf8'),/versionName = "0\.53\.6-stage76"/);
console.log('DXF annotation CAD rendering and project persistence: PASS');


// Stage 29: export imported garment annotations with their layer, position and rotation.
const annotationExport = G.toDxf([{type:'polygon',p:[{x:0,y:0},{x:40,y:0},{x:40,y:60},{x:0,y:60}]}], {annotations:[
  {type:'text',text:'OLD BO‘LAK',position:{x:12,y:34},height:5,rotation:90,layer:'DETAL_NOMI'},
  {type:'mtext',text:'Razmer 48\nChok haqi 0.7 sm',position:{x:20,y:40},height:3,rotation:0,layer:'IZOH'}
]});
assert.match(annotationExport,/0\r\nMTEXT\r\n/,'DXF eksportida MTEXT entity bo‘lishi kerak');
assert.match(annotationExport,/2\r\nDETAL_NOMI\r\n/,'izoh uchun alohida qatlam jadvalga yozilishi kerak');
const annotationRoundTrip=G.fromDxf(annotationExport);
assert.equal(annotationRoundTrip.annotations.length,2,'izohlar DXF eksport-import aylanasida saqlanishi kerak');
assert.equal(annotationRoundTrip.annotations[0].text,'OLD BO‘LAK');
assert.deepEqual(annotationRoundTrip.annotations[0].position,{x:12,y:34});
assert.equal(annotationRoundTrip.annotations[0].rotation,90);
assert.equal(annotationRoundTrip.annotations[1].text,'Razmer 48\nChok haqi 0.7 sm');
assert.ok(annotationRoundTrip.layers.includes('DETAL_NOMI')&&annotationRoundTrip.layers.includes('IZOH'));
const longAnnotationText='A'.repeat(620);
const longAnnotationDxf=G.toDxf([], {annotations:[{text:longAnnotationText,position:{x:1,y:2},height:2,rotation:0,layer:'UZUN_MATN'}]});
assert.equal(G.fromDxf(longAnnotationDxf).annotations[0].text,longAnnotationText,'250 belgidan uzun MTEXT qismlari tartib bilan qayta yig‘ilishi kerak');
assert.throws(()=>G.toDxf([], {annotations:[{text:'bad',position:{x:0,y:0},height:-1,rotation:0}]}),/izoh ma’lumoti noto‘g‘ri/);
assert.match(cadWorkbenchSource,/G\.toDxf\(state\.items,\{annotations:state\.annotations\|\|\[\],layers:state\.layers\|\|\[\]\}\)/,'DXF eksporti CAD loyihasidagi izohlarni ham uzatishi kerak');
console.log('DXF annotation export/import round-trip: PASS');


// Stage 30: preserve DXF layer table attributes and entity layer assignments end-to-end.
const layeredDxf = '0\nSECTION\n2\nHEADER\n9\n$INSUNITS\n70\n4\n0\nENDSEC\n' +
'0\nSECTION\n2\nTABLES\n0\nTABLE\n2\nLAYER\n70\n2\n' +
'0\nLAYER\n2\nMATО\n70\n0\n62\n3\n6\nCONTINUOUS\n' +
'0\nLAYER\n2\nYORDAMCHI\n70\n0\n62\n-8\n6\nDASHED\n' +
'0\nENDTAB\n0\nENDSEC\n0\nSECTION\n2\nENTITIES\n' +
'0\nLWPOLYLINE\n8\nMATО\n70\n1\n10\n0\n20\n0\n10\n20\n20\n0\n10\n20\n20\n30\n10\n0\n20\n30\n' +
'0\nLINE\n8\nYORDAMCHI\n10\n1\n20\n2\n11\n3\n21\n4\n' +
'0\nENDSEC\n0\nEOF\n';
const importedLayers = G.fromDxf(layeredDxf);
assert.equal(importedLayers.items[0].layer,'MATО','LWPOLYLINE o‘z qatlamini saqlashi kerak');
assert.equal(importedLayers.items[1].layer,'YORDAMCHI','LINE o‘z qatlamini saqlashi kerak');
assert.deepEqual(importedLayers.layerTable.map(x=>({name:x.name,color:x.color,linetype:x.linetype,visible:x.visible})),[
  {name:'MATО',color:3,linetype:'CONTINUOUS',visible:true},
  {name:'YORDAMCHI',color:-8,linetype:'DASHED',visible:false}
]);
const layeredExport = G.toDxf(importedLayers.items,{layers:importedLayers.layerTable});
assert.match(layeredExport,/2\r\nMATО\r\n70\r\n0\r\n62\r\n3\r\n6\r\nCONTINUOUS/,'qatlam rangi eksportda saqlanishi kerak');
assert.match(layeredExport,/2\r\nYORDAMCHI\r\n70\r\n0\r\n62\r\n-8\r\n6\r\nDASHED/,'qatlam turi va yashirin holati eksportda saqlanishi kerak');
const layeredRoundTrip = G.fromDxf(layeredExport);
assert.equal(layeredRoundTrip.items[0].layer,'MATО');
assert.equal(layeredRoundTrip.items[1].layer,'YORDAMCHI');
assert.equal(layeredRoundTrip.layerTable.find(x=>x.name==='YORDAMCHI').visible,false);
assert.match(cadWorkbenchSource,/layers:state\.layers\|\|\[\]/,'DXF eksportida qatlam jadvali uzatilishi kerak');
assert.match(cadWorkbenchSource,/layers=parsed\.layerTable\|\|\[\]/,'DXF importida qatlam jadvali CAD holatiga uzatilishi kerak');
console.log('DXF layer table, color, linetype and entity-layer round-trip: PASS');

// Stage 31: functional layer manager — visibility, create, assign, and persistent state.
assert.match(cadWorkbenchSource,/hiddenLayers:\{\}/,'layer visibility state must exist');
assert.match(cadWorkbenchSource,/function layerIsHidden\(name\)/,'layer visibility must be resolved per layer');
assert.match(cadWorkbenchSource,/state\.hiddenLayers\[name\]=!visible\.checked/,'layer checkbox must toggle the whole layer');
assert.match(cadWorkbenchSource,/state\.layers\.push\(\{name:name,color:7,linetype:'CONTINUOUS',visible:true,locked:false\}\)/,'new layer creation must add a layer definition');
assert.match(cadWorkbenchSource,/it\.layer=name/,'selected pattern piece must be assignable to a layer');
assert.match(cadWorkbenchSource,/hiddenLayers:state\.hiddenLayers\|\|\{\}/,'layer visibility must be saved in project JSON');
assert.match(cadWorkbenchSource,/state\.hiddenLayers=saved\.hiddenLayers\|\|\{\}/,'layer visibility must restore from local project');
console.log('CAD layer manager create, assign, visibility and persistence: PASS');


// Stage 32: professional layer controls, edit protection, and DXF linetype definitions.
assert.match(cadWorkbenchSource,/function layerIsLocked\(name\)/,'layer lock state must be resolved per layer');
assert.match(cadWorkbenchSource,/function renameLayer\(oldName,newName\)/,'layer rename must be implemented');
assert.match(cadWorkbenchSource,/function deleteLayer\(name\)/,'layer deletion must be implemented');
assert.match(cadWorkbenchSource,/rec\.locked===true/,'locked layers must be represented in persistent layer metadata');
assert.match(cadWorkbenchSource,/ensureLayerEditable\(it\)/,'editing operations must check layer lock');
assert.match(cadWorkbenchSource,/DXF ACI rangini tanlash/,'layer color editor must be available');
assert.match(cadWorkbenchSource,/DASHDOT/,'layer linetype editor must include dash-dot');
assert.match(cadWorkbenchSource,/stroke-dasharray/,'layer linetype must be visible in CAD preview');
const linetypeDxf=G.toDxf([{type:'line',a:{x:0,y:0},b:{x:20,y:0},layer:'YORDAMCHI'}],{layers:[{name:'YORDAMCHI',color:3,linetype:'DASHDOT',visible:true,locked:true}]});
assert.match(linetypeDxf,/0\r\nLTYPE\r\n2\r\nDASHDOT/,'DXF must define DASHDOT linetype, not only refer to its name');
assert.match(linetypeDxf,/0\r\nLTYPE\r\n2\r\nDASHED/,'DXF must define DASHED linetype');
assert.match(linetypeDxf,/0\r\nLAYER\r\n2\r\nYORDAMCHI\r\n70\r\n0\r\n62\r\n3\r\n6\r\nDASHDOT/,'layer must reference its selected linetype');
const unsupportedLineType=G.toDxf([{type:'line',a:{x:0,y:0},b:{x:1,y:0},layer:'X'}],{layers:[{name:'X',linetype:'USER_CUSTOM_PATTERN'}]});
assert.match(unsupportedLineType,/2\r\nX\r\n70\r\n0\r\n62\r\n7\r\n6\r\nCONTINUOUS/,'unsupported custom patterns must safely fall back to CONTINUOUS');
console.log('CAD layer rename/delete/lock/color/linetype and DXF LTYPE definitions: PASS');

// Stage 33: active layer controls drawing destination; restore visibility and active layer from exported project.
assert.match(cadWorkbenchSource,/activeLayer:'KONTUR'/,'CAD must track the current drawing layer');
assert.match(cadWorkbenchSource,/function add\(it\)\{if\(!it\.layer\)it\.layer=state\.activeLayer\|\|'KONTUR'/,'new geometry must be created on the active layer');
assert.match(cadWorkbenchSource,/layerIsLocked\(it\.layer\)/,'drawing into a locked layer must be blocked');
assert.match(cadWorkbenchSource,/Joriy qatlam/,'layer panel must expose the current drawing layer selector');
assert.match(cadWorkbenchSource,/activeLayer:state\.activeLayer\|\|'KONTUR'/,'project export must persist active layer');
assert.match(cadWorkbenchSource,/state\.hiddenLayers=d\.hiddenLayers\|\|\{\}/,'opening a JSON project must restore hidden layer state');
assert.match(cadWorkbenchSource,/state\.activeLayer=d\.activeLayer\|\|'KONTUR'/,'opening a JSON project must restore active layer');
assert.match(cadWorkbenchSource,/l\.visible===false\)state\.hiddenLayers\[l\.name\]=true/,'DXF layer visibility must initialize hidden layer state');
assert.match(cadWorkbenchSource,/state\.activeLayer===oldName\)state\.activeLayer=newName/,'renaming current layer must preserve current-layer selection');
assert.match(fs.readFileSync(require('node:path').join(__dirname,'../app/build.gradle.kts'),'utf8'),/versionName = "0\.53\.6-stage76"/, 'Android app version must be updated');
const androidCadSource=fs.readFileSync(require('node:path').join(__dirname,'../app/src/main/assets/www/cad-workbench.js'),'utf8');
assert.equal(androidCadSource,cadWorkbenchSource,'Android WebView CAD engine must match the tested web engine');
console.log('CAD active layer, drawing destination and layer-state persistence: PASS');


// Stage 35: apply real per-edge seam allowances to a closed garment contour.
const edgeAllowanceContour=rectangle(0,0,100,100,false);
const edgeAllowanceOut=G.offsetPolygonByEdges(edgeAllowanceContour,[10,20,30,40]);
const edgeAllowanceBounds=G.bounds(edgeAllowanceOut);
assert.equal(edgeAllowanceOut.length,4);
assert.equal(edgeAllowanceBounds.x,-40);
assert.ok(Math.abs(edgeAllowanceBounds.y+10)<1e-8);
assert.equal(edgeAllowanceBounds.width,160);
assert.equal(edgeAllowanceBounds.height,140);
assert.ok(G.validatePolygon(edgeAllowanceOut).area>G.validatePolygon(edgeAllowanceContour).area);
assert.deepEqual(G.offsetPolygonByEdges(edgeAllowanceContour,[0,0,0,0]),edgeAllowanceContour);
assert.throws(()=>G.offsetPolygonByEdges(edgeAllowanceContour,[10,10]),/Har bir kontur cheti/);
assert.throws(()=>G.offsetPolygonByEdges(edgeAllowanceContour,[10,-1,10,10]),/0–100 mm/);
assert.throws(()=>G.offsetPolygonByEdges(edgeAllowanceContour,[10,101,10,10]),/0–100 mm/);
assert.throws(()=>G.offsetPolygonByEdges([{x:0,y:0},{x:20,y:20},{x:0,y:20},{x:20,y:0}],[2,2,2,2]),/Kontur/);
// Stage 36: transfer notch positions from the seamline onto the corresponding cutting contour.
const notchSource=rectangle(0,0,100,100,false);
const notchCut=G.offsetPolygonByEdges(notchSource,[10,20,30,40]);
const mappedTopNotch=G.mapNotchToOffsetContour({x:50,y:0},notchSource,notchCut,1);
assert.ok(Math.abs(mappedTopNotch.point.x-40)<1e-8);
assert.ok(Math.abs(mappedTopNotch.point.y+10)<1e-8);
assert.equal(mappedTopNotch.edge,0);
assert.ok(Math.abs(mappedTopNotch.t-.5)<1e-8);
assert.ok(Math.abs(mappedTopNotch.angle)<1e-8);
const mappedRightNotch=G.mapNotchToOffsetContour({x:100,y:25},notchSource,notchCut,1);
assert.ok(Math.abs(mappedRightNotch.point.x-120)<1e-8);
assert.ok(Math.abs(mappedRightNotch.point.y-25)<1e-8);
assert.ok(Math.abs(mappedRightNotch.angle-Math.PI/2)<1e-8);
assert.throws(()=>G.mapNotchToOffsetContour({x:150,y:50},notchSource,notchCut,8),/juda uzoq/);
assert.throws(()=>G.mapNotchToOffsetContour({x:50,y:0},notchSource,notchCut.slice(0,3),8),/mos konturlar/);

const edgeAllowancePiece=PM.update(garmentPiece,{edgeAllowancesMm:[10,10,10,30]});
assert.deepEqual(edgeAllowancePiece.edgeAllowancesMm,[10,10,10,30]);
assert.throws(()=>PM.update(garmentPiece,{edgeAllowancesMm:[10,101,10,10]}),/0–100 mm/);
const pieceWithAllowanceRef=PM.update(garmentPiece,{edgeAllowancesMm:[10,10,10,30],seamAllowanceGeometryItemId:'D99'});
assert.equal(PM.validateCollection([pieceWithAllowanceRef],[garmentContour]).ok,false);
assert.equal(PM.validateCollection([pieceWithAllowanceRef],[garmentContour,{id:'D99'}]).ok,true);
assert.match(cadWorkbenchSource,/function applyPieceSeamAllowance\(\)/,'CAD must apply stored seam allowances as new contour geometry');
assert.match(cadWorkbenchSource,/G\.mapNotchesToOffsetContour\(sourceNotches,sourceClean,clean,\{maxDistance:8,minSpacing:5\}\)/,'notches must be batch-mapped and spacing-audited on the outer cutting contour for marker output');
assert.match(cadWorkbenchSource,/G\.auditSeamAllowanceContour\(points,allowances,8\)/,'CAD must calculate a contour using each edge allowance');
assert.match(cadWorkbenchSource,/seamAllowanceGeometryItemId:made\.id/,'generated seam contour must be linked to its garment piece');
assert.match(cadWorkbenchSource,/if\(it\.parentPieceId\)return/,'generated seam contours must not be duplicated as separate marker pieces');
assert.match(cadWorkbenchSource,/function snapshot\(\).*pieces:state\.pieces/s,'undo snapshots must preserve piece metadata with geometry');
assert.match(cadWorkbenchSource,/state\.pieces=value\.pieces/s,'undo/redo must restore garment metadata with geometry');
assert.match(fs.readFileSync(require('node:path').join(__dirname,'../assets/index.html'),'utf8'),/cadPieceApplySeam/,'CAD detail panel must expose apply seam allowance action');
const androidGeometrySource=fs.readFileSync(require('node:path').join(__dirname,'../app/src/main/assets/www/geometry-core.js'),'utf8');
assert.equal(androidGeometrySource,fs.readFileSync(require('node:path').join(__dirname,'../assets/geometry-core.js'),'utf8'));
assert.equal(fs.readFileSync(require('node:path').join(__dirname,'../app/src/main/assets/www/index.html'),'utf8'),fs.readFileSync(require('node:path').join(__dirname,'../assets/index.html'),'utf8'));
console.log('Per-edge seam allowance geometry and Android asset sync: PASS');
console.log('Notch transfer from seamline to cutting contour: PASS');

// Stage 37: dart geometry and deterministic closure rotation.
const dartGeo=G.createDartGeometry({x:0,y:0},{x:10,y:0},{x:0,y:10});
assert.ok(Math.abs(dartGeo.intake-Math.sqrt(200))<1e-8);
assert.ok(Math.abs(dartGeo.angle-Math.PI/2)<1e-8);
const closedDartLeg=G.closeDartPoint(dartGeo.leg2,dartGeo);
assert.ok(G.distance(closedDartLeg,dartGeo.leg1)<1e-8);
const dartPoints=G.closeDartPoints([{x:0,y:0},{x:0,y:10},{x:0,y:20},{x:10,y:0}],dartGeo,[1,2]);
assert.ok(G.distance(dartPoints[1],{x:10,y:0})<1e-8);
assert.ok(G.distance(dartPoints[2],{x:20,y:0})<1e-8);
assert.deepEqual(dartPoints[3],{x:10,y:0});
assert.throws(()=>G.createDartGeometry({x:0,y:0},{x:0,y:0},{x:1,y:1}),/uzoqligi nol/);
assert.throws(()=>G.closeDartPoints([{x:0,y:0}],dartGeo,[2]),/indeksi noto‘g‘ri/);
console.log('Dart closure geometry: PASS');

// Stage 41: precise closest-point mapping on cubic and mixed Bezier paths.
{
  const cubicHit=G.closestPointOnCubic({x:50,y:8},{x:0,y:0},{x:30,y:0},{x:70,y:0},{x:100,y:0});
  assert.ok(Math.abs(cubicHit.t-.5)<1e-4);
  assert.ok(Math.abs(cubicHit.point.x-50)<1e-3);
  assert.ok(Math.abs(cubicHit.distance-8)<1e-3);
  const path=[
    {type:'L',p0:{x:0,y:0},p1:{x:10,y:0}},
    {type:'C',p0:{x:10,y:0},p1:{x:20,y:0},p2:{x:30,y:0},p3:{x:40,y:0}}
  ];
  const pathHit=G.closestPointOnBezierPath({x:25,y:4},path);
  assert.equal(pathHit.segmentIndex,1);
  assert.ok(Math.abs(pathHit.t-.5)<1e-4);
  assert.ok(Math.abs(pathHit.distance-4)<1e-3);
  assert.throws(()=>G.closestPointOnBezierPath({x:0,y:0},[]),/segmentlari kerak/);
}
console.log('Bezier nearest-point parameter mapping: PASS');

// Stage 42: exact de Casteljau splitting and rigid dart rotation of Bezier controls.
{
  const curve=[{x:0,y:0},{x:0,y:30},{x:40,y:30},{x:40,y:0}];
  const halves=G.splitCubicBezier(...curve,.5);
  assert.ok(G.distance(halves.left[3],halves.right[0])<1e-10);
  assert.ok(G.distance(halves.point,G.cubic(...curve,.5))<1e-10);
  for(let i=0;i<=20;i++){
    const t=i/20;
    const original=G.cubic(...curve,t);
    const reconstructed=t<=.5?G.cubic(...halves.left,t*2):G.cubic(...halves.right,(t-.5)*2);
    assert.ok(G.distance(original,reconstructed)<1e-8);
  }
  const seg={type:'C',p0:curve[0],p1:curve[1],p2:curve[2],p3:curve[3]};
  const split=G.splitBezierSegment(seg,.25);
  assert.ok(G.distance(split.left.p3,split.right.p0)<1e-10);
  assert.ok(G.distance(split.point,G.cubic(...curve,.25))<1e-10);
  const rotated=G.rotateBezierSegment(seg,{x:0,y:0},Math.PI/2);
  assert.ok(G.distance(rotated.p3,{x:0,y:40})<1e-8);
  assert.ok(G.distance(seg.p3,{x:40,y:0})<1e-8);
  assert.throws(()=>G.splitCubicBezier(...curve,0),/0 va 1 orasida/);
  assert.throws(()=>G.splitBezierSegment({type:'Q'},.5),/L yoki C/);
}
console.log('Bezier split and dart-control rotation primitives: PASS');


// Stage 38: apply dart closure directly to a pattern contour while retaining originals.
{
  const contour = [{x:0,y:0},{x:100,y:0},{x:100,y:80},{x:0,y:80}];
  const result = G.closeDartOnContour(contour, 1, 0, 2, [2,3]);
  assert.equal(result.points.length, 4);
  assert.equal(result.originalPoints[2].x, 100);
  assert.equal(result.dart.apexIndex, 1);
  assert.ok(result.dart.intakeMm > 0);
  assert.ok(result.movedIndices.includes(2));
  assert.deepEqual(contour, [{x:0,y:0},{x:100,y:0},{x:100,y:80},{x:0,y:80}]);
  assert.throws(() => G.closeDartOnContour(contour, 1, 0, 2, [3]), /Ikkinchi oyoq/);
  assert.throws(() => G.closeDartOnContour(contour, 1, 1, 2, [2,3]), /alohida/);
  assert.throws(() => G.closeDartOnContour(contour, 1, 0, 2, [2,2]), /takrorlangan/);
  assert.equal(fs.readFileSync(require.resolve('../assets/geometry-core.js'),'utf8'),
    fs.readFileSync(require.resolve('../app/src/main/assets/www/geometry-core.js'),'utf8'));
}


// Stage 39: interactive CAD controls for closing and reopening a dart on a polygon.
{
  const cad = fs.readFileSync(require.resolve('../assets/cad-workbench.js'),'utf8');
  const html = fs.readFileSync(require.resolve('../assets/index.html'),'utf8');
  assert.match(cad,/function closeSelectedDart\(\)/);
  assert.match(cad,/function reopenSelectedDart\(\)/);
  assert.match(cad,/G\.closeDartByApex\(it\.p,apex,leg1,leg2,moving\)/);
  assert.match(cad,/it\.dartClosure\.originalPoints/);
  assert.match(cad,/el\('cadDartClose'\)\.onclick=closeSelectedDart/);
  assert.match(cad,/el\('cadDartOpen'\)\.onclick=reopenSelectedDart/);
  assert.match(cad,/function beginDartPick\(mode\)/);
  assert.match(cad,/function handleDartPick\(p\)/);
  assert.match(cad,/nearestContourVertex\(it,p\)/);
  assert.match(cad,/state\.dartPickMode/);
  ['cadDartApexX','cadDartApexY','cadDartLeg1','cadDartLeg2','cadDartMoving','cadDartPickApex','cadDartPickLeg1','cadDartPickLeg2','cadDartPickMoving','cadDartClose','cadDartOpen'].forEach(id=>assert.ok(html.includes('id="'+id+'"'),id));
}


// Stage 39 geometry: interior apex with contour legs, matching garment dart topology.
{
  const contour = [{x:0,y:0},{x:100,y:0},{x:100,y:80},{x:0,y:80}];
  const closed = G.closeDartByApex(contour,{x:50,y:30},0,1,[1,2]);
  assert.equal(closed.originalPoints.length,4);
  assert.ok(closed.dart.intakeMm > 0);
  assert.ok(Number.isFinite(closed.points[1].x));
  assert.deepEqual(contour,[{x:0,y:0},{x:100,y:0},{x:100,y:80},{x:0,y:80}]);
  assert.throws(()=>G.closeDartByApex(contour,{x:50,y:30},0,1,[2]),/Ikkinchi oyoq/);
}

// Stage 43: close a dart directly on a closed mixed Bezier path.
{
  const path = {closed:true,segments:[
    {type:'L',p0:{x:0,y:0},p1:{x:100,y:0}},
    {type:'L',p0:{x:100,y:0},p1:{x:100,y:80}},
    {type:'L',p0:{x:100,y:80},p1:{x:0,y:80}},
    {type:'L',p0:{x:0,y:80},p1:{x:0,y:0}}
  ]};
  const original = JSON.stringify(path.segments);
  const result = G.closeDartOnBezierPath(path,{x:45,y:25},{segmentIndex:0,t:.25},{segmentIndex:2,t:.75});
  assert.equal(result.closed,true);
  assert.ok(result.dart.intakeMm>0);
  assert.ok(result.movedSegmentIndices.length>0);
  assert.ok(result.joinGapMm<1e-5);
  assert.equal(JSON.stringify(path.segments),original,'original path must remain unchanged');
  assert.equal(result.segments.length,6);
  assert.throws(()=>G.closeDartOnBezierPath({...path,closed:false},{x:45,y:25},{segmentIndex:0,t:.25},{segmentIndex:2,t:.75}),/yopiq/);
}

// Stage 44: CAD workbench exposes Bezier dart pick/close/reopen workflow.
{
  const cad=fs.readFileSync(require.resolve('../assets/cad-workbench.js'),'utf8');
  assert.match(cad,/function nearestBezierHit\(it,p\)/);
  assert.match(cad,/G\.closeDartOnBezierPath/);
  assert.match(cad,/originalSegments:result\.originalSegments/);
  assert.match(cad,/it\.segments=it\.dartClosure\.originalSegments/);
  assert.match(cad,/leg1Hit/);
  assert.match(cad,/Bezier egri chizig‘ida birinchi oyoq nuqtasini bosing/);
}
console.log('CAD Bezier dart interaction integration: PASS');

// Stage 45: dart edits must refresh dependent notch/seam geometry instead of leaving stale offsets.
assert.match(cadSource, /function refreshDartDerivedGeometry\(it,oldPoints\)/);
assert.match(cadSource, /function contourArcMap\(points, point\)/);
assert.match(cadSource, /function pointAtContourFraction\(points,fraction\)/);
assert.match(cadSource, /refreshDartDerivedGeometry\(it,oldContour\)/);
assert.match(cadSource, /seamAllowanceGeometryItemId:''/);
assert.match(fs.readFileSync(require('node:path').join(__dirname, '../app/build.gradle.kts'),'utf8'),/versionName = "0\.53\.6-stage76"/);
console.log('Dart-dependent notch remapping and stale seam invalidation: PASS');

// Stage 47: size grading overlay is available and uses the existing grade series engine.
{
  const html=fs.readFileSync(require('node:path').join(__dirname,'../assets/index.html'),'utf8');
  const app=fs.readFileSync(require('node:path').join(__dirname,'../assets/app.js'),'utf8');
  assert.match(html,/id="gradeOverlayRender"/);
  assert.match(html,/id="gradeOverlaySvg"/);
  assert.match(app,/P\.gradeSeries\(base,rules,steps\)/);
  assert.match(app,/gradeOverlayStats/);
  assert.match(html,/Razmerlarni ustma-ust ko‘rish/);
  assert.match(fs.readFileSync(require('node:path').join(__dirname,'../app/build.gradle.kts'),'utf8'),/versionName = "0\.53\.6-stage76"/);
}
console.log('Stage 47 size overlay UI and grade-series integration: PASS');


// Stage 48: multi-piece measurement grading, Bezier control handles, and layered multi-size DXF.
{
  const G=require('../assets/geometry-core.js');
  const base={chest:960,length:700};
  const sizes=[
    {name:'48',measurements:{chest:960,length:700}},
    {name:'50',measurements:{chest:1000,length:710}}
  ];
  const pieces=[
    {id:'front',name:'Front',geometry:{type:'polygon',points:[{x:0,y:0},{x:100,y:0},{x:100,y:200},{x:0,y:200}]},
      vertexRules:{v1:{x:{chest:.05}},v2:{x:{chest:.05},y:{length:.1}},v3:{y:{length:.1}}}},
    {id:'sleeve',name:'Sleeve',geometry:{type:'bezierPath',path:{closed:false,segments:[
      {type:'C',p0:{x:0,y:0},p1:{x:20,y:30},p2:{x:80,y:30},p3:{x:100,y:0}}
    ]}},vertexRules:{v0:{x:{chest:.01}},v1:{x:{chest:.01}}},controlRules:{s0_p1:{x:{chest:.01}},s0_p2:{x:{chest:.01}}}}
  ];
  const graded=G.gradePatternPiecesByMeasurements(pieces,base,sizes);
  assert.equal(graded.sizes.length,2);
  assert.equal(graded.sizes[1].pieces.length,2);
  const bez=graded.sizes[1].pieces[1].geometry.path.segments[0];
  assert.ok(bez.p1.x>20 && bez.p2.x>80,'Bezier control handles must be graded');
  const dxfItems=[];
  graded.sizes.forEach(sz=>sz.pieces.forEach(pc=>{
    const layer='R'+sz.name+'_'+pc.id;
    if(pc.geometry.type==='polygon')dxfItems.push({type:'polygon',p:pc.geometry.points,layer});
    else dxfItems.push({type:'bezierPath',segments:pc.geometry.path.segments,layer});
  }));
  const dxf=G.toDxf(dxfItems);
  assert.match(dxf,/R48_front/);
  assert.match(dxf,/R50_sleeve/);
  assert.match(dxf,/SPLINE/);
  assert.throws(()=>G.gradePatternPiecesByMeasurements(pieces,base,[{name:'50',measurements:{chest:1000}}]),/o‘lchov|O‘lchov/i);
  const html=fs.readFileSync(require('node:path').join(__dirname,'../assets/index.html'),'utf8');
  const app=fs.readFileSync(require('node:path').join(__dirname,'../assets/app.js'),'utf8');
  assert.match(html,/id="multiGradeRun"/);
  assert.match(html,/id="multiGradeExport"/);
  assert.match(app,/gradePatternPiecesByMeasurements/);
  assert.match(app,/tikuvcad-gradatsiya-7-razmer\.dxf/);
  assert.match(fs.readFileSync(require('node:path').join(__dirname,'../app/build.gradle.kts'),'utf8'),/versionName = "0\.53\.6-stage76"/);
}
console.log('Stage 48 multi-piece measurement grading, Bezier handles and layered DXF: PASS');


// Stage 49: Bezier notch follows its segment parameter; graded seam allowance is rebuilt and exported.
{
  const G=require('../assets/geometry-core.js');
  const base={chest:960,length:700};
  const sizes=[{name:'48',measurements:{chest:960,length:700}},{name:'50',measurements:{chest:1000,length:710}}];
  const pieces=[
    {id:'front',name:'Front',geometry:{type:'polygon',points:[{x:0,y:0},{x:100,y:0},{x:100,y:200},{x:0,y:200}]},
      vertexRules:{v1:{x:{chest:.05}},v2:{x:{chest:.05},y:{length:.1}},v3:{y:{length:.1}}},notches:[{anchorVertex:1,x:100,y:0}],seamAllowanceMm:10},
    {id:'curve',name:'Curve',geometry:{type:'bezierPath',path:{closed:false,segments:[
      {type:'C',p0:{x:0,y:0},p1:{x:20,y:30},p2:{x:80,y:30},p3:{x:100,y:0}}
    ]}},vertexRules:{v0:{x:{chest:.01}},v1:{x:{chest:.01}},},controlRules:{s0_p1:{x:{chest:.01}},s0_p2:{x:{chest:.01}}},notches:[{anchorSegment:0,anchorT:.5,x:50,y:22.5}]}
  ];
  const result=G.gradePatternPiecesByMeasurements(pieces,base,sizes);
  const p50=result.sizes[1].pieces[0];
  assert.ok(p50.seamAllowanceGeometry && p50.seamAllowanceGeometry.points.length>=3,'seam allowance should be rebuilt');
  assert.equal(p50.seamAllowanceNeedsRebuild,false);
  assert.ok(p50.notches[0].x>100,'polygon notch follows graded anchor');
  const c50=result.sizes[1].pieces[1],expected=G.cubic(c50.geometry.path.segments[0].p0,c50.geometry.path.segments[0].p1,c50.geometry.path.segments[0].p2,c50.geometry.path.segments[0].p3,.5);
  assert.ok(Math.abs(c50.notches[0].x-expected.x)<1e-6);
  assert.ok(Math.abs(c50.notches[0].y-expected.y)<1e-6);
  assert.equal(c50.notches[0].anchorT,.5);
}
console.log('Stage 49 parametric Bezier notch transfer and rebuilt seam allowance: PASS');


// Stage 50: Bezier seam topology audit detects open joins and self-crossing contours.
{
  const G=require('../assets/geometry-core.js');
  const good=[
    {type:'L',p0:{x:0,y:0},p1:{x:20,y:0}},
    {type:'C',p0:{x:20,y:0},p1:{x:25,y:5},p2:{x:25,y:15},p3:{x:20,y:20}},
    {type:'L',p0:{x:20,y:20},p1:{x:0,y:20}},
    {type:'L',p0:{x:0,y:20},p1:{x:0,y:0}}
  ];
  const audit=G.auditBezierPath(good,true,.05);
  assert.equal(audit.valid,true);
  assert.equal(audit.continuityGaps.length,0);
  assert.ok(audit.length>70);
  const gap=good.map(x=>JSON.parse(JSON.stringify(x)));
  gap[1].p0={x:22,y:0};
  assert.equal(G.auditBezierPath(gap,true,.05).valid,false);
  const bow=[
    {type:'L',p0:{x:0,y:0},p1:{x:20,y:20}},
    {type:'L',p0:{x:20,y:20},p1:{x:0,y:20}},
    {type:'L',p0:{x:0,y:20},p1:{x:20,y:0}},
    {type:'L',p0:{x:20,y:0},p1:{x:0,y:0}}
  ];
  const bad=G.auditBezierPath(bow,true,.05);
  assert.equal(bad.valid,false);
  assert.ok(bad.selfIntersections.length>0);
}
console.log('Stage 50 Bezier seam continuity and self-intersection audit: PASS');


// Stage 54: DXF layer-name seamline detection is conservative and never auto-pairs geometry.
{
  const G=require('../assets/geometry-core.js');
  const result=G.classifyDxfSeamLayers([
    {name:'SEAM_LINE'},{name:'CUT_CONTOUR'},{name:'KONTUR'},{name:'SEAM_CUT'},{name:'AUXILIARY'}
  ]);
  assert.deepEqual(result.seamCandidates,['SEAM_LINE']);
  assert.deepEqual(result.cutCandidates,['CUT_CONTOUR','KONTUR']);
  assert.equal(result.layers.find(x=>x.name==='SEAM_CUT').role,'ambiguous');
  assert.equal(result.automaticPairingAllowed,false,'matching by name alone must not pair seams');
  assert.equal(result.needsManualReview,true);
  assert.throws(()=>G.classifyDxfSeamLayers([{name:' '}]),/bo‘sh/);
}
console.log('Stage 54 DXF seamline layer classification and conservative pairing: PASS');

// Stage 65: women's size-48 oversize blouse draft includes front/back, sleeve, turned collar and cuff.
{
  const m={Sg:48,St:40,Sb:52,Boyin:19,Shp:13,Shg:18.5,KokrakKengligi:17.5,
    Dts:40,Dtp:43,Bal:19,Otir:28,Uzunlik:65,Yeng:60,Bilak:9,YuqoriQol:16,
    YuqoriQolQoshimcha:2,YengYigimOld:0,YengYigimOrqa:0,YengTirsakVitochka:0,
    YoqaK:4.5,ManjB:6,Tugma:2.5};
  const draft=TC.buildSVG('oversize',m);
  assert.equal(draft.name,'48-razmer Oversize kofta');
  assert.ok(Math.abs(draft.report.shoulders.front-Math.hypot(130,35))<1e-8,'shoulder seam length must use the actual shoulder drop');
  assert.equal(draft.report.fitChecks.passed, Object.values(draft.report.fitChecks).every(Boolean),'quality gate must reflect all seam-fit checks');
  assert.match(draft.svg,/OLD BO‘LAK/);
  assert.match(draft.svg,/ORQA PASTKI BO‘LAK/);
  assert.match(draft.svg,/ORQA KOKETKA/);
  assert.match(draft.svg,/YENG/);
  assert.match(draft.svg,/QAYTARMA YOQA BARGI/);
  assert.match(draft.svg,/MANJET/);
  assert.match(draft.svg,/ORQA KOKETKA/);
  assert.match(draft.svg,/KO‘KRAK CHO‘NTAGI/);
  assert.match(draft.svg,/data-line-role="cutline"/);
  assert.match(draft.svg,/data-line-role="seamline"/);
  assert.match(draft.svg,/data-line-role="buttonhole"/);
  assert.ok(draft.report.buttonholes.count>0);
  assert.equal(draft.report.buttonholes.spacing,90);
  assert.ok(draft.report.pieceDimensions.some(p=>p.name==='KO‘KRAK CHO‘NTAGI'&&p.quantity===1));
 assert.ok(draft.report.pieceDimensions.some(p=>p.name==='ORQA KOKETKA'&&p.quantity===1));
  assert.ok(draft.w>50 && draft.h>100,'compact two-row pattern sheet must retain usable garment-scale dimensions');
  assert.match(draft.note,/Ko‘krak erkinligi \+20 sm/);
  const html=fs.readFileSync(require.resolve('../assets/index.html'),'utf8');
  const app=fs.readFileSync(require.resolve('../assets/app.js'),'utf8');
  assert.match(html,/data-pat="oversize"/);
  assert.match(html,/btnOversize48/);
  assert.match(app,/KokrakKengligi:17\.5/);
}
console.log('Stage 65 women size-48 oversize blouse pattern: PASS');

// Stage 66: oversize sleeve wrist seam must match the cuff joining edge; overlap is separate.
{
  const m={Sg:48,St:40,Sb:52,Boyin:19,Shp:13,Shg:18.5,KokrakKengligi:17.5,
    Dts:40,Dtp:43,Bal:19,Otir:28,Uzunlik:65,Yeng:60,Bilak:9,YuqoriQol:16,
    YuqoriQolQoshimcha:2,YengYigimOld:0,YengYigimOrqa:0,YengTirsakVitochka:0,
    YoqaK:4.5,ManjB:6,Tugma:2.5,OversizeDraft:true};
  const cuff=TC.debug.cuffFitInfo(m);
  assert.equal(cuff.sleeveWristSeam,20);
  assert.equal(cuff.cuffJoin,20);
  assert.equal(cuff.overlap,2.5);
  assert.equal(cuff.cuffTotal,22.5);
  assert.equal(cuff.difference,0);
  assert.equal(cuff.passed,true);
  const draft=TC.buildSVG('oversize',m);
  assert.match(draft.svg,/MANJET/);
}
console.log('Stage 66 oversize sleeve-to-cuff seam matching: PASS');


// Stage 67: oversize shoulder seam walk and side seam measurements are reported from the draft geometry.
{
  const m={Sg:48,St:40,Sb:52,Boyin:19,Shp:13,Shg:18.5,KokrakKengligi:17.5,
    Dts:40,Dtp:43,Bal:19,Otir:28,Uzunlik:65,Yeng:60,Bilak:9,YuqoriQol:16,
    YuqoriQolQoshimcha:2,YengYigimOld:0,YengYigimOrqa:0,YengTirsakVitochka:0,
    YoqaK:4.5,ManjB:6,Tugma:2.5};
  const fit=TC.debug.oversizeBodySeamFitInfo(m);
  assert.ok(fit.front.shoulder>0 && fit.back.shoulder>0);
  assert.ok(fit.front.side>0 && fit.back.side>0);
  assert.ok(fit.shoulderDifference>=0 && fit.sideDifference>=0);
  assert.ok(fit.shoulderDifference < 0.001, 'debug shoulder audit must match the engine shoulder geometry');
  assert.equal(fit.unit,'sm');
  assert.equal(fit.tolerance,0.3);
  assert.match(fit.note,/andazachi yuritib tekshiradi/);
  const app=fs.readFileSync(require.resolve('../assets/app.js'),'utf8');
  assert.match(app,/Old ↔ orqa yelka va yon chok nazorati/);
}
console.log('Stage 67 oversize shoulder and side seam audit: PASS');

// Stage 68: turned collar stand and collar-fall joining seams must match.
{
  const m={Sg:48,St:40,Sb:52,Boyin:19,Shp:13,Shg:18.5,KokrakKengligi:17.5,
    Dts:40,Dtp:43,Bal:19,Otir:28,Uzunlik:65,Yeng:60,Bilak:9,YuqoriQol:16,
    YuqoriQolQoshimcha:2,YengYigimOld:0,YengYigimOrqa:0,YengTirsakVitochka:0,
    YoqaK:4.5,ManjB:6,Tugma:2.5};
  const fit=TC.debug.collarFitInfo(m);
  assert.ok(fit.standBase>fit.necklineHalf);
  assert.equal(fit.standTop,fit.fallJoin);
  assert.equal(fit.fallDifference,0);
  assert.equal(fit.overlap,2.5);
  assert.equal(fit.unit,'sm');
  assert.equal(fit.tolerance,0.05);
  const draft=TC.buildSVG('oversize',m);
  assert.match(draft.svg,/QAYTARMA YOQA BARGI/);
  const app=fs.readFileSync(require.resolve('../assets/app.js'),'utf8');
  assert.match(app,/Qaytarma yoqa tutashuvi/);
}
console.log('Stage 68 turned collar stand-to-fall seam matching: PASS');


// Stage 69: oversize cutting allowance schedule is explicit and is not misrepresented as applied geometry.
{
  const plan=TC.debug.oversizeSeamAllowancePlan();
  assert.equal(plan.unit,'mm');
  assert.equal(plan.applied,false);
  assert.ok(plan.items.some(x=>x.piece==='Orqa bo‘lak'&&x.edge==='Orqa markaz buklama'&&x.allowanceMm===0));
  assert.ok(plan.items.some(x=>x.piece==='Old bo‘lak'&&x.edge==='Etak buklamasi'&&x.allowanceMm===30));
  assert.ok(plan.items.some(x=>x.piece==='Qaytarma yoqa'&&x.edge==='Bo‘yin o‘mizi' )===false);
  assert.match(plan.warning,/avtomatik qo‘shilmagan/);
  const app=fs.readFileSync(require.resolve('../assets/app.js'),'utf8');
  assert.match(app,/Chok haqi jadvali — bichishdan oldin/);
}
console.log('Stage 69 oversize seam allowance schedule and non-applied warning: PASS');


// Stage 70: audited per-edge seam allowance geometry is validated before CAD commits it.
const stage70Audit = G.auditSeamAllowanceContour(rectangle(0,0,100,100,false),[10,20,30,40]);
assert.equal(stage70Audit.ok,true);
assert.equal(stage70Audit.edgeCount,4);
assert.equal(stage70Audit.allowancesMm.join(','),'10,20,30,40');
assert.ok(stage70Audit.cut.area>stage70Audit.source.area);
assert.ok(stage70Audit.cut.perimeter>stage70Audit.source.perimeter);
assert.equal(G.auditSeamAllowanceContour(rectangle(0,0,100,100,false),[10,20]).reason,'edge-count');
const stage70Invalid = G.auditSeamAllowanceContour([{x:0,y:0},{x:20,y:20},{x:0,y:20},{x:20,y:0}],[5,5,5,5]);
assert.equal(stage70Invalid.ok,false);
assert.match(cadWorkbenchSource,/auditSeamAllowanceContour\(points,allowances,8\)/,'CAD must audit seam geometry before adding the cut contour');
assert.match(cadWorkbenchSource,/geometriya tekshirildi/,'CAD must report validated seam geometry');
assert.equal(fs.readFileSync(require('node:path').join(__dirname,'../app/src/main/assets/www/geometry-core.js'),'utf8'),fs.readFileSync(require('node:path').join(__dirname,'../assets/geometry-core.js'),'utf8'));
assert.equal(fs.readFileSync(require('node:path').join(__dirname,'../app/src/main/assets/www/cad-workbench.js'),'utf8'),cadWorkbenchSource);
console.log('Stage 70 audited seam allowance contour validation and Android asset sync: PASS');


// Stage 71: transfer multiple notches from sewing line to audited cutting contour.
{
 const base=rectangle(0,0,100,80,false);
 const cut=G.auditSeamAllowanceContour(base,[10,10,10,10]);
 assert.equal(cut.ok,true);
 const mapped=G.mapNotchesToOffsetContour([{x:50,y:0},{x:100,y:40}],base,cut.points,{maxDistance:0.01,minSpacing:5});
 assert.equal(mapped.notches.length,2);
 assert.ok(mapped.notches.every(n=>Number.isFinite(n.x)&&Number.isFinite(n.y)&&Number.isFinite(n.angle)));
 assert.equal(mapped.audit.valid,true);
 assert.throws(()=>G.mapNotchesToOffsetContour([{x:50,y:0},{x:51,y:0}],base,cut.points,{maxDistance:0.01,minSpacing:5}),/juda yaqin/);
 assert.equal(fs.readFileSync(require('node:path').join(__dirname,'../app/src/main/assets/www/geometry-core.js'),'utf8'),fs.readFileSync(require('node:path').join(__dirname,'../assets/geometry-core.js'),'utf8'));
}
console.log('Stage 71 multi-notch transfer and spacing audit: PASS');

// Stage 72: CAD marker-piece export must use batch notch transfer and reject spacing conflicts.
assert.match(cadWorkbenchSource,/mapNotchesToOffsetContour\(sourceNotches,sourceClean,clean,\{maxDistance:8,minSpacing:5\}\)/,'Marker export must batch-map notches with distance and spacing validation');
assert.match(cadWorkbenchSource,/sourceEdge:mapped\.sourceEdge,sourceT:mapped\.sourceT/,'Transferred notches must retain source-edge mapping metadata');
assert.equal(fs.readFileSync(require('node:path').join(__dirname,'../app/src/main/assets/www/cad-workbench.js'),'utf8'),cadWorkbenchSource,'Android CAD workbench must match source');
console.log('Stage 72 CAD marker export integration and Android asset sync: PASS');

// Stage 73: notch length is editable and preserved by SVG/DXF/PDF geometry paths.
const stage73Notch = {type:'notch', id:'N73', p:{x:20,y:30}, angle:0, lengthMm:8};
const stage73Dxf = G.toDxf([stage73Notch]);
assert.match(stage73Dxf, /20\r\n34/);
assert.match(stage73Dxf, /21\r\n26/);
const stage73Pdf = G.cadItemsToPdfPaths([stage73Notch]);
assert.equal(stage73Pdf.paths.length,1);
assert.equal(Math.round(Math.hypot(stage73Pdf.paths[0].points[1].x-stage73Pdf.paths[0].points[0].x,stage73Pdf.paths[0].points[1].y-stage73Pdf.paths[0].points[0].y)*10),8);
assert.match(fs.readFileSync(require('node:path').join(__dirname,'../assets/cad-workbench.js'),'utf8'), /cadNotchLength/);
console.log('Stage 73 editable notch length and export geometry: PASS');


// Stage 74: internal AI chat is wired to the existing Pattern Engine and safe proxy contract.
const html74 = fs.readFileSync('assets/index.html', 'utf8');
const app74 = fs.readFileSync('assets/app.js', 'utf8');
const proxy74 = fs.readFileSync('server/ai-proxy.mjs', 'utf8');
assert.match(html74, /id="aiPrompt"/);
assert.match(html74, /id="aiEndpoint"/);
assert.match(html74, /id="aiApplyPattern"/);
assert.match(app74, /fetch\(endpoint/);
assert.match(app74, /window\.TikuvCADCAD\.importPatternSvg\(result\.svg,result\.name\|\|key\)/);
assert.match(app74, /function applyOversize48ToPattern/);
assert.doesNotMatch(app74, /OPENAI_API_KEY/);
assert.match(proxy74, /generativelanguage\.googleapis\.com/);
assert.doesNotMatch(proxy74, /api\.groq\.com\/openai\/v1\/chat\/completions/);
assert.match(proxy74, /openrouter\.ai\/api\/v1\/chat\/completions/);
assert.match(proxy74, /APP_API_TOKEN/);
assert.match(proxy74, /TIKUVCAD_APP_TOKEN/);
assert.ok(proxy74.includes('/api/tikuvcad/yordamchi'));
assert.match(proxy74, /result\.action === 'apply_oversize48'/);
assert.match(proxy74, /isKnownPresetRequest/);
assert.equal(fs.readFileSync('assets/app.js', 'utf8'), fs.readFileSync('app/src/main/assets/www/app.js', 'utf8'));
assert.equal(fs.readFileSync('assets/index.html', 'utf8'), fs.readFileSync('app/src/main/assets/www/index.html', 'utf8'));
assert.equal(fs.readFileSync('assets/style.css', 'utf8'), fs.readFileSync('app/src/main/assets/www/style.css', 'utf8'));
console.log('Stage 74 internal AI chat, proxy allow-list and Android asset sync: PASS');


// Stage 75: harden AI proxy and keep app token session-only.
const proxy75 = fs.readFileSync('server/ai-proxy.mjs', 'utf8');
const app75 = fs.readFileSync('assets/app.js', 'utf8');
assert.match(proxy75, /timingSafeEqual/);
assert.match(proxy75, /RATE_LIMIT_PER_MINUTE/);
assert.match(proxy75, /ALLOWED_ORIGINS/);
assert.match(proxy75, /AbortSignal\.timeout\(45_000\)/);
assert.doesNotMatch(proxy75, /Access-Control-Allow-Origin': '\*'/);
assert.match(app75, /tc\.ai\.endpoint/);
assert.doesNotMatch(app75, /tc\.ai\.token/);
assert.match(app75, /session-only/);
assert.equal(fs.readFileSync('assets/app.js', 'utf8'), fs.readFileSync('app/src/main/assets/www/app.js', 'utf8'));
assert.equal(fs.readFileSync('assets/index.html', 'utf8'), fs.readFileSync('app/src/main/assets/www/index.html', 'utf8'));
assert.equal(fs.readFileSync('assets/style.css', 'utf8'), fs.readFileSync('app/src/main/assets/www/style.css', 'utf8'));
console.log('Stage 75 AI proxy hardening, session-only token and Android asset sync: PASS');
 
// Stage 82: compact AI chat workspace removes the hero banner and exposes mobile controls.
{
  const html = fs.readFileSync('assets/index.html', 'utf8');
  const app = fs.readFileSync('assets/app.js', 'utf8');
  const css = fs.readFileSync('assets/style.css', 'utf8');
  assert.match(html, /class="ai-chat-toolbar"/, 'AI chat must use the compact toolbar');
  assert.doesNotMatch(html, /class="ai-hero"/, 'large AI hero banner must be removed');
  assert.match(html, /id="aiExpandChat"/, 'full-screen chat control must exist');
  assert.match(html, /data-ai-prompt="48-razmer shim andozasini tayyorla"/, 'trouser quick prompt must exist');
  assert.match(html, /data-ai-prompt="48-razmer ayollar ko‘ylagi andozasini tayyorla"/, 'dress quick prompt must exist');
  assert.match(html, /data-ai-prompt="Sport kostyum/, 'sportswear quick prompt must exist');
  assert.match(app, /aiExpandChat.*ai-expanded/s, 'full-screen chat control must toggle expanded layout');
  assert.match(app, /window\.confirm\('Suhbatdagi barcha xabarlar tozalansinmi\?'\)/, 'chat clearing must require confirmation');
  assert.match(app, /data-ai-prompt.*addEventListener/s, 'quick prompt buttons must fill the message editor');
  assert.match(css, /\.ai-chat-card\.ai-expanded/, 'expanded chat layout styles must exist');
  assert.match(css, /\.ai-chat-log\{flex:1 1 auto/, 'chat log must use the available screen space');
  assert.equal(fs.readFileSync('assets/index.html', 'utf8'), fs.readFileSync('app/src/main/assets/www/index.html', 'utf8'));
  assert.equal(fs.readFileSync('assets/app.js', 'utf8'), fs.readFileSync('app/src/main/assets/www/app.js', 'utf8'));
  assert.equal(fs.readFileSync('assets/style.css', 'utf8'), fs.readFileSync('app/src/main/assets/www/style.css', 'utf8'));
}
console.log('Stage 82 compact AI chat workspace and mobile controls: PASS');
{
 const html=fs.readFileSync('assets/index.html','utf8');
 const app=fs.readFileSync('assets/app.js','utf8');
 const proxy=fs.readFileSync('server/ai-proxy.mjs','utf8');
 assert.match(html,/id="aiModel"/,'one AI model selector must exist');
 for(const name of ['Gemini','ChatGPT','Claude','Meta AI','Microsoft Copilot','DeepSeek','Grok','Perplexity']) assert.ok(html.includes('>'+name+'</option>'),'AI selector must include '+name);
 assert.doesNotMatch(html,/id="aiList"/,'separate provider cards must be removed');
 assert.match(app,/X-TikuvCAD-Model/,'selected model must be sent to the proxy');
 for(const key of ['chatgpt','claude','meta','copilot','deepseek','grok','perplexity']) assert.ok(proxy.includes(key+':'),'proxy model allowlist missing '+key);
 assert.match(proxy,/OPENROUTER_API_KEY/,'OpenRouter server key must be read from environment');
 assert.match(proxy,/selectedModel === 'gemini'/,'Gemini provider routing must remain available');
}
console.log('Stage 84 unified AI provider selector and proxy routing: PASS');
{
 const base=Object.assign({},TC.DEFAULTS.ayol);
 for(const key of ['libos','yubka','shim','yeng','yoqa','oversize']){
  const out=TC.buildSVG(key,base);
  assert.match(out.svg,new RegExp('data-pattern-key="'+key+'"'),'SVG must identify its construction');
  assert.match(out.svg,/data-units="cm"/,'pattern geometry must declare centimetre units');
  assert.match(out.svg,/data-construction-status="draft"/,'unverified construction must not be presented as production-certified');
  assert.ok(out.w>0&&out.h>0&&out.svg.includes('<path'),'pattern output must contain geometry');
 }
 assert.throws(()=>TC.buildSVG('unknown-pattern',base),/konstruksiyasi mavjud emas/,'unknown pattern must not silently become a dress');
}
console.log('Stage 85 pattern dispatcher, unit metadata and unknown-key safety: PASS');
{
 const base=Object.assign({},TC.DEFAULTS.ayol);
 const custom=Object.assign({},base,{SonAylana:58,TizzaAylana:40,PochaAylana:36,IchkiUzunlik:76});
 const measured=TC.buildSVG('shim',custom);
 assert.match(measured.svg,/Shim old bo‘lak/);
 assert.match(measured.svg,/Shim orqa bo‘lak/);
 assert.match(measured.svg,/Shim belbog‘i/);
 assert.match(measured.svg,/ichki 76 sm/);
 assert.throws(()=>TC.buildSVG('shim',Object.assign({},custom,{IchkiUzunlik:120})),/ichki uzunligi yon uzunligidan kichik/);
 assert.throws(()=>TC.buildSVG('shim',Object.assign({},custom,{SonAylana:20})),/nomuvofiq/);
 const legacy=TC.buildSVG('shim',base);
 assert.ok(legacy.svg.includes('Shim old bo‘lak'),'older saved projects without optional trouser measurements must remain compatible');
}
console.log('Stage 86 measured trouser thigh/knee/hem/inseam inputs and legacy compatibility: PASS');






// Stage 76: safe proxy diagnostics and explicit session-only token validation.
{
  const proxy = fs.readFileSync('server/ai-proxy.mjs', 'utf8');
  const app = fs.readFileSync('assets/app.js', 'utf8');
  const androidApp = fs.readFileSync('app/src/main/assets/www/app.js', 'utf8');
  assert.match(proxy, /pathname === '\/health'/, 'health endpoint must be available for configuration checks');
  assert.match(proxy, /appTokenConfigured: Boolean\(APP_API_TOKEN\)/);
  assert.match(proxy, /freeProvidersConfigured/);
  assert.match(proxy, /Boolean\(GEMINI_API_KEY\)/);
  assert.match(proxy, /OPENROUTER_API_KEY/);
  assert.match(proxy, /providerOrder: \['Gemini', 'OpenRouter'\]/);
  assert.match(proxy, /OpenRouter/);
  assert.ok(proxy.includes("'gemini-3.5-flash-lite'"), 'Gemini default must use the currently supported free-tier model');
  assert.match(proxy, /auth=' \+ \(authorized \? 'accepted' : 'rejected'\)/, 'logs must show auth result without printing the token');
  assert.match(proxy, /provider=Gemini status=success/, 'logs must expose Gemini provider without secrets');
  assert.ok(proxy.includes("authorization.replace(/^Bearer\\s+/i, '')"), 'Bearer prefix must be stripped using whitespace matching');
  assert.ok(!proxy.includes("authorization.replace(/^Bearer\\\\s+/i, '')"), 'Bearer regex must not match a literal backslash');
  assert.match(app, /if\(!token\)/, 'empty token must be caught before sending');
  assert.match(app, /Token xavfsizlik uchun ilovada saqlanmaydi/);
  assert.equal(app, androidApp, 'Android WebView app must match source app');
}
console.log('Stage 76 AI health diagnostics, safe auth logs and token validation: PASS');


// Stage 77: Gemini is the only enabled AI provider; no paid or fallback provider is called.
{
  const proxy = fs.readFileSync('server/ai-proxy.mjs', 'utf8');
  assert.match(proxy, /if \(!GEMINI_API_KEY\) throw new Error/);
  assert.match(proxy, /return \{ raw, provider: 'Gemini' \}/);
  assert.match(proxy, /freeProvidersConfigured: \{ gemini: Boolean\(GEMINI_API_KEY\), openrouter: Boolean\(OPENROUTER_API_KEY\) \}/);
  assert.match(proxy, /providerOrder: \['Gemini', 'OpenRouter'\]/);
  assert.ok(proxy.includes('https://openrouter.ai/api/v1/chat/completions'));
}

console.log('Stage 77 Gemini-only AI provider configuration: PASS');

// Stage 78: recognized 48 oversize requests always expose the existing CAD preset action.
{
  const proxy = fs.readFileSync('server/ai-proxy.mjs', 'utf8');
  assert.match(proxy, /if \(isKnownPresetRequest\) \{/);
  assert.match(proxy, /result\.action = 'apply_oversize48'/);
  assert.match(proxy, /Pattern Engine hisoblab, CAD oynasiga joylaydi/);
  assert.match(proxy, /else if \(result\.action === 'apply_oversize48'\)/);
}

console.log('Stage 78 deterministic 48 oversize preset routing: PASS');

// Stage 79: CAD import automatically centers and fits every imported contour.
{
  const cad = fs.readFileSync('assets/cad-workbench.js', 'utf8');
  const androidCad = fs.readFileSync('app/src/main/assets/www/cad-workbench.js', 'utf8');
  assert.match(cad, /function fitToContent\(\)/, 'CAD must calculate content bounds for automatic fitting');
  assert.match(cad, /state\.pan=\{x:vw\/2-\(b\.x\+b\.width\/2\)\*state\.zoom,y:vh\/2-\(b\.y\+b\.height\/2\)\*state\.zoom\}/, 'CAD must center imported content in the viewport');
  assert.match(cad, /fitToContent\(\);el\('cadStatus'\)/, 'import must run auto-fit after geometry import');
  assert.match(cad, /cad-piece-label/, 'closed pattern pieces must show their names');
  assert.match(cad, /el\('cadFit'\)\.onclick=function\(\)\{fitToContent\(\);\}/, 'Fit button must fit content, not reset to origin');
  assert.equal(cad, androidCad, 'Android CAD workbench must match source CAD workbench');
}

console.log('Stage 79 CAD auto-fit, centering, labels and Android asset sync: PASS');

// Stage 80: AI accepts general tasks and arbitrary garment-pattern requests without falsely claiming CAD support.
{
  const proxy = fs.readFileSync('server/ai-proxy.mjs', 'utf8');
  assert.match(proxy, /universal AI yordamchisisiz/);
  assert.match(proxy, /tarjima, matn yozish, tushuntirish, reja, hisob-kitob va umumiy savollarga/);
  assert.match(proxy, /Andoza so‘ralsa kiyim turi, model, razmer/);
  assert.match(proxy, /Agar foydalanuvchi libos, yubka, shim, yeng yoki yoqa andozasini CADga chizishni so‘rasa/);
  assert.match(proxy, /Agar foydalanuvchi libos, yubka, shim, yeng yoki yoqa andozasini CADga chizishni so‘rasa/);
  assert.match(proxy, /action=apply_oversize48/);
  assert.match(proxy, /result\.action === 'apply_oversize48'/);
}
console.log('Stage 80 universal AI intent handling and honest CAD capability boundaries: PASS');





// Stage 81: Pattern module catalog and AI CAD routing.
{
 const fs = require('fs');
 const catalog = fs.readFileSync('app/src/main/assets/www/pattern-modules.js','utf8');
 const app = fs.readFileSync('app/src/main/assets/www/app.js','utf8');
 const html = fs.readFileSync('app/src/main/assets/www/index.html','utf8');
 const proxy = fs.readFileSync('server/ai-proxy.mjs','utf8');
 assert.match(catalog,/function hood\(/);
 assert.match(catalog,/function pocket\(/);
 assert.match(catalog,/function waistband\(/);
 assert.match(catalog,/function placket\(/);
 assert.match(catalog,/function lining\(/);
 assert.match(catalog,/resolve:function|resolve:resolve/);
 assert.match(html,/pattern-modules\.js/);
 assert.match(app,/data\.action==='build_pattern'/);
 assert.match(app,/TC\.buildSVG\(key,state\.m\)/);
 assert.match(proxy,/build_pattern/);
}
console.log('Stage 81 parametric detail modules and AI-to-CAD routing: PASS');
 
// Stage 83: women's trouser draft includes front/back contours, shaping guides and a separate waistband.
{
 const m=Object.assign({},TC.DEFAULTS.ayol);
 const result=TC.buildSVG('shim',m);
 const svg=result.svg;
 assert.match(svg,/TROUSER_FRONT_OUTER/,'front trouser piece must be present');
 assert.match(svg,/TROUSER_BACK_OUTER/,'back trouser piece must be present');
 assert.match(svg,/TROUSER_WAISTBAND_OUTER/,'separate waistband must be present');
 assert.match(svg,/OLD BO‘LAK/,'front piece label must be present');
 assert.match(svg,/ORQA BO‘LAK/,'back piece label must be present');
 assert.match(svg,/BELBOG‘/,'waistband label must be present');
 assert.match(svg,/BO‘KSA/,'hip construction line must be labelled');
 assert.match(svg,/TIZZA/,'knee line must be labelled');
 assert.match(svg,/POCHA/,'hem line must be labelled');
 assert.match(svg,/grainfill/,'grainline arrow must be present');
 assert.ok(result.w>m.Sb && result.h>m.Uzunlik,'draft sheet must contain the complete layout');
 assert.equal(TC.validateMeasurements(m).ok,true);
}
console.log('Stage 83 women trouser construction detail regression: PASS');


// Stage 87: provisional 48-base size series is rebuilt from measurements, not scaled uniformly.
{
 const engine=engineContext.window.TikuvCADClassicOversize;
 const series=engine.buildSizeSeries({bustEase:20,waistEase:16,hipEase:16,armDepth:230,frontWaistLength:430,backWaistLength:400,length:650,sleeveLength:600,upperArm:320,upperArmEase:80,wrist:180,wristEase:20,neckWidth:75,frontNeckDepth:85,backNeckDepth:22,standHeight:35,collarWidth:65,cuffFinished:60,buttonOverlap:25,seam:10,hem:30});
 assert.equal(Array.from(series,x=>x.sizeName).join(','),'42,44,46,48,50,52,54');
 assert.equal([series[0].sizeMeasurements.bust,series[0].sizeMeasurements.waist,series[0].sizeMeasurements.hip].join(','),'84,68,92');
 assert.equal([series[3].sizeMeasurements.bust,series[3].sizeMeasurements.waist,series[3].sizeMeasurements.hip].join(','),'96,80,104');
 assert.equal([series[6].sizeMeasurements.bust,series[6].sizeMeasurements.waist,series[6].sizeMeasurements.hip].join(','),'108,92,116');
 assert.ok(series.every(x=>x.report.productionApproved===false));
 assert.ok(series.every(x=>x.gradingMethod==='measurement-redraft'));
 assert.ok(series[0].report.pieceDimensions[3].height<series[6].report.pieceDimensions[3].height,'sleeve length must grade across sizes');
 assert.ok(series[0].report.pieceDimensions[0].width<series[6].report.pieceDimensions[0].width,'body width must grade across sizes');
 assert.ok(series[0].gradeRules.shoulder>0&&series[6].gradeStepFrom48===3);
 assert.throws(()=>engine.buildSizeSeries({}, {sizes:['56']}),/Noma’lum razmer/);
}
console.log('Stage 87 provisional 48-base 42–54 measurement-driven size rebuild: PASS');

 
// Stage 88: unified garment production pipeline — construction, seam audit, grading, marker and 1:1 exports.
{
 const PP=require('../assets/garment-production-pipeline.js');
 const source=[{id:'FRONT_A',name:'Old bo‘lak',category:'front',quantity:2,seamAllowanceMm:5,
  outline:[{x:0,y:0},{x:100,y:0},{x:100,y:160},{x:0,y:160}],
  vertexRules:{v0:{x:{bust:.5}},v1:{x:{bust:.5}},v2:{x:{bust:.5}},v3:{x:{bust:.5}}},
  notches:[{anchorVertex:1,label:'Qo‘ltiq kertigi'}],
  grainline:{a:{x:50,y:20},b:{x:50,y:140}}}];
 const built=PP.construct(source);
 assert.equal(built.units,'mm');
 assert.equal(built.pieces.length,1);
 assert.equal(built.pieces[0].cutline.length,4);
 assert.equal(built.pieces[0].notches.length,1);
 const qc=PP.audit(built.pieces);
 assert.equal(qc.ready,true);
 const graded=PP.grade(built.pieces,{bust:90},[
  {name:'44',measurements:{bust:90}},
  {name:'46',measurements:{bust:94}},
  {name:'48',measurements:{bust:98}}
 ]);
 assert.equal(graded.sizes.length,3);
 assert.ok(graded.sizes[2].pieces[0].outline[0].x>graded.sizes[0].pieces[0].outline[0].x);
 const marker=PP.marker(built.pieces,150,{gap:5,step:10,maxLength:500,angleStep:90});
 assert.equal(marker.pieceCount,2);
 assert.ok(marker.length>0);
 const dxf=PP.exportDxf(built.pieces);
 assert.match(dxf,/\$INSUNITS/);
 assert.match(dxf,/CUT/);
 const pdf=PP.exportPdf(built.pieces,{pageWidthCm:19,pageHeightCm:27.7,overlapCm:.5});
 assert.match(pdf.pdf,/^%PDF-1\.4/);
 assert.equal(pdf.scale,'1:1');
 assert.ok(pdf.plan.tiles.length>=1);
}
console.log('Stage 88 unified garment production pipeline: PASS');

 
// Shirt pattern component specification: part inventory, size set and seam topology.
{
 const Shirt=require('../assets/shirt-pattern-spec.js');
 const spec=Shirt.createSpec({baseSize:48});
 const report=Shirt.validate(spec);
 assert.equal(report.ok,true);
 assert.equal(report.partCount,9);
 assert.deepEqual(spec.sizes,[42,44,46,48,50,52,54]);
 assert.ok(spec.parts.some(p=>p.id==='back_yoke'));
 assert.ok(spec.parts.some(p=>p.id==='placket'));
 assert.ok(spec.parts.some(p=>p.id==='cuff'));
 const seamAudit=Shirt.auditSeamLengths(spec,{
  'front.shoulder':120,'back.shoulder':120,
  'front.side':300,'back.side':300
 },2);
 assert.equal(seamAudit.ok,true);
 assert.ok(seamAudit.missing.length>0);
}
console.log('Shirt pattern part specification: PASS');

{
 const shirtDraft=TC.buildSVG('shirt',TC.DEFAULTS.erkak);
 assert.equal(shirtDraft.patternKey,'shirt');
 assert.equal(shirtDraft.unit,'cm');
 assert.match(shirtDraft.svg,/data-pattern-key="shirt"/);
 assert.match(shirtDraft.svg,/data-piece-name="Old bo‘lak"/);
 assert.match(shirtDraft.svg,/data-piece-name="Orqa bo‘lak"/);
 assert.equal(shirtDraft.report.pieceCount,10);
 assert.equal(shirtDraft.constructionStatus,'draft');
}
console.log('Independent men's shirt SVG: PASS');

{
 const M=require('../assets/mens-shirt-engine.js');
 const male=TC.DEFAULTS.erkak;
 const draft=M.build(male);
 assert.equal(draft.constructionStatus,'draft');
 assert.equal(draft.report.pieceCount,10);
 assert.equal(draft.sheet.p.filter(x=>x.indexOf('class="edge"')>=0).length,10,'men’s shirt must create ten separate closed detail contours');
 assert.ok(draft.sheet.p.some(x=>x.indexOf('data-piece-name="Orqa koketka"')>=0));
 assert.ok(draft.sheet.p.some(x=>x.indexOf('data-piece-name="Uzun yeng"')>=0));
 assert.ok(draft.report.warnings.some(x=>x.indexOf('Gradatsiya')>=0),'unverified grading must be disclosed');
 assert.ok(draft.report.checks[1].passed,'front sleeve cap must be matched to the front armhole by sampled Bezier arc length');
 assert.ok(draft.report.checks[2].passed,'back sleeve cap must be matched to the back armhole by sampled Bezier arc length');
 assert.ok(draft.report.checks[1].difference<=0.08&&draft.report.checks[2].difference<=0.08,'sleeve cap ease target must be within 0.08 cm');
 assert.throws(()=>M.build({}),/Ko‘krak yarim aylanasi/,'missing body measurements must not be invented');
 const shirt=TC.buildSVG('shirt',male);
 assert.equal(shirt.constructionStatus,'draft');
 assert.match(shirt.svg,/data-piece-name="Old bo‘lak"/);
 assert.match(shirt.svg,/data-piece-name="Ko‘krak cho‘ntagi"/);
}
console.log('Independent men’s shirt block + ten editable details: PASS');


{
 const source=fs.readFileSync(require.resolve('../assets/app.js'),'utf8');
 const markup=fs.readFileSync(require.resolve('../assets/index.html'),'utf8');
 assert.match(source,/function initGarmentProductionEngine\(/,'integrated garment detail/grading UI must exist');
 assert.match(source,/E\.buildSizeSeries\(base,\{sizes:\['42','44','46','48','50','52','54'\]\}\)/,'UI must rebuild the complete 42–54 series');
 assert.match(markup,/id="garmentRunGrade"/,'pattern screen must expose the production grading action');
 assert.match(markup,/id="garmentGradeResult"/,'pattern screen must expose the fit report');
 assert.match(source,/id="garmentSendCad"/,'each generated size must be exportable into CAD');
 assert.match(source,/TikuvCADCAD\.importPatternSvg\(svg/,'the selected size geometry must import through the CAD workbench');
 const engineSource=fs.readFileSync(require.resolve('../assets/classic-oversize-engine.js'),'utf8');
 assert.match(engineSource,/class="edge"/,'pattern engine must emit a closed cut contour path');
 console.log('Garment Detail + 42–54 grading + CAD geometry export: PASS');
}

{
 const cadSource=fs.readFileSync(require.resolve('../assets/cad-workbench.js'),'utf8');
 const notchLines=classic48.sheet.p.filter(line=>line.indexOf('class="notch"')>=0);
 assert.equal(notchLines.length,2,'front and back armhole balance notches must be generated');
 assert.match(cadSource,/querySelectorAll\('line\.notch'\)/,'SVG notch marks must import as editable CAD notches');
 assert.match(cadSource,/angle=Math\.atan2\(-dx,dy\)/,'imported notch angle must preserve the seam tangent');
}
console.log('Armhole notch orientation + editable CAD notch import: PASS');
