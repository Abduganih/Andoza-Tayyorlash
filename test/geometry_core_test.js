/* Professional geometry core regression tests */
'use strict';
const G=require('../app/assets/geometry-core.js');let failures=0;
function test(name,fn){try{fn();console.log('OK | '+name);}catch(e){failures++;console.error('FAIL | '+name+' | '+e.message);}}
function near(a,b,e){if(Math.abs(a-b)>(e||1e-6))throw Error(a+' != '+b);}
test('line intersection',()=>{const h=G.lineIntersection(G.point(0,0),G.point(10,10),G.point(0,10),G.point(10,0));near(h.point.x,5);near(h.point.y,5);});
test('parallel lines return null',()=>{if(G.lineIntersection(G.point(0,0),G.point(1,0),G.point(0,1),G.point(1,1))!==null)throw Error('parallel intersection');});
test('segment intersection excludes extensions',()=>{if(G.segmentIntersection(G.point(0,0),G.point(1,0),G.point(2,-1),G.point(2,1))!==null)throw Error('outside segment');});
test('projection',()=>{const r=G.projectPoint(G.point(3,4),G.point(0,0),G.point(10,0));near(r.point.x,3);near(r.point.y,0);near(r.distance,4);});
test('Bezier endpoints and length',()=>{const p=[G.point(0,0),G.point(0,10),G.point(10,10),G.point(10,0)];near(G.cubic(...p,0).x,0);near(G.cubic(...p,1).x,10);if(G.cubicLength(...p,100)<10)throw Error('curve too short');});
test('polyline length and polygon area',()=>{const p=[G.point(0,0),G.point(3,0),G.point(3,4)];near(G.polylineLength(p),7);near(G.polygonArea([G.point(0,0),G.point(4,0),G.point(4,3),G.point(0,3)]),12);});
test('parallel offset distance',()=>{const p=G.offsetPolyline([G.point(0,0),G.point(10,0)],5);near(p[0].y,5);near(p[1].y,5);});
test('miter offset corner',()=>{const p=G.offsetPolyline([G.point(0,0),G.point(10,0),G.point(10,10)],2);near(p[1].x,8);near(p[1].y,2);});
test('trim to segment intersection',()=>{const r=G.trimSegment(G.point(0,0),G.point(10,0),G.point(5,-5),G.point(5,5));near(r.b.x,5);});
test('extend to infinite construction line',()=>{const r=G.extendSegmentToLine(G.point(0,0),G.point(2,0),G.point(5,-1),G.point(5,1));near(r.b.x,5);});
test('snap nearest point within tolerance',()=>{const r=G.snap(G.point(1.1,1),[G.point(0,0),G.point(1,1)],.2);near(r.point.x,1);});
test('grading moves point by rule',()=>{const r=G.applyGrading({A:G.point(10,20)},{A:{dx:1.5,dy:-.5}},2);near(r.A.x,13);near(r.A.y,19);});
test('multi-size grading series',()=>{const r=G.gradeSeries({A:G.point(10,20),B:G.point(30,20)},{A:{dx:1,dy:0},B:{dx:2,dy:0}},[-1,0,1]);near(r['-1'].A.x,9);near(r['0'].B.x,30);near(r['1'].B.x,32);});
test('seam length control',()=>{const r=G.compareSeams([G.point(0,0),G.point(5,0)],[G.point(0,0),G.point(5.2,0)],.25);if(!r.ok)throw Error('within tolerance rejected');});
test('seam checker rejects invalid tolerance',()=>{let ok=false;try{G.compareSeams(10,11,-1);}catch(e){ok=true;}if(!ok)throw Error('negative tolerance accepted');});
test('seam checker compares numeric lengths',()=>{const r=G.compareSeams(125.5,126.2,1);near(r.difference,.7);if(!r.ok)throw Error('valid tolerance rejected');});
test('seam checker rejects malformed curve points',()=>{let ok=false;try{G.compareSeams([G.point(0,0),{x:NaN,y:1}],[G.point(0,0),G.point(1,1)],1);}catch(e){ok=true;}if(!ok)throw Error('invalid coordinate accepted');});
test('closed rectangle offset outward',()=>{const p=G.offsetPolygon([G.point(0,0),G.point(100,0),G.point(100,50),G.point(0,50)],10);near(G.polygonArea(p),8400);near(G.bounds(p).width,120);near(G.bounds(p).height,70);});
test('closed polygon metrics',()=>{const r=G.validatePolygon([G.point(0,0),G.point(100,0),G.point(100,50),G.point(0,50)]);near(r.area,5000);near(r.perimeter,300);});
test('closed polygon rejects self crossing',()=>{let ok=false;try{G.validatePolygon([G.point(0,0),G.point(10,10),G.point(0,8),G.point(8,0)]);}catch(e){ok=true;}if(!ok)throw Error('self crossing accepted');});
test('closed polygon rejects zero area',()=>{let ok=false;try{G.offsetPolygon([G.point(0,0),G.point(5,0),G.point(10,0)],2);}catch(e){ok=true;}if(!ok)throw Error('degenerate contour accepted');});
test('closed polygon rejects duplicate edges',()=>{let ok=false;try{G.offsetPolygon([G.point(0,0),G.point(10,0),G.point(10,0),G.point(0,10)],2);}catch(e){ok=true;}if(!ok)throw Error('duplicate point accepted');});
test('rotate point around origin',()=>{const p=G.rotatePoint(G.point(10,0),G.point(0,0),90);near(p.x,0);near(p.y,10);});
test('mirror point across horizontal axis',()=>{const p=G.mirrorPoint(G.point(3,4),G.point(0,0),'x');near(p.x,3);near(p.y,-4);});
test('mirror point across vertical axis',()=>{const p=G.mirrorPoint(G.point(3,4),G.point(0,0),'y');near(p.x,-3);near(p.y,4);});
test('reject invalid mirror axis',()=>{let ok=false;try{G.mirrorPoint(G.point(1,2),G.point(0,0),'z');}catch(e){ok=true;}if(!ok)throw Error('invalid axis accepted');});
test('adaptive Bezier length is more accurate than coarse sampling',()=>{const p=[G.point(0,0),G.point(0,100),G.point(100,100),G.point(100,0)];const accurate=G.cubicLengthAdaptive(...p),sampled=G.cubicLength(...p,2000);near(accurate,sampled,.002);if(accurate<199)throw Error('curve length unexpectedly short');});
test('Bezier seam comparison checks actual curve lengths',()=>{const a=[G.point(0,0),G.point(0,30),G.point(30,30),G.point(30,0)],b=[G.point(0,0),G.point(0,30),G.point(30,30),G.point(30,0)];const r=G.compareCubicSeams(a,b,.01);near(r.difference,0,.001);if(!r.ok)throw Error('identical curves mismatch');});
test('Bezier seam comparison rejects invalid controls',()=>{let ok=false;try{G.compareCubicSeams([G.point(0,0),G.point(1,1),G.point(2,1),G.point(3,0)],[G.point(0,0),G.point(1,1),G.point(2,1),{x:NaN,y:0}],1);}catch(e){ok=true;}if(!ok)throw Error('invalid curve accepted');});
test('size grading is relative to base size',()=>{const r=G.gradeSizes({A:G.point(10,20)},{A:{dx:1.5,dy:-.5}},46,[42,44,46,48,50,52,54]);near(r['42'].A.x,4);near(r['46'].A.x,10);near(r['54'].A.x,22);near(r['54'].A.y,16);});
test('size grading rejects duplicate sizes',()=>{let ok=false;try{G.gradeSizes({A:G.point(1,1)},{A:{dx:1,dy:0}},46,[44,44]);}catch(e){ok=true;}if(!ok)throw Error('duplicate size accepted');});
test('bounds',()=>{const r=G.bounds([G.point(-2,1),G.point(4,8)]);near(r.x,-2);near(r.width,6);near(r.height,7);});
if(failures){console.error('FAILED '+failures+' tests');process.exit(1);}console.log('ALL 32 GEOMETRY TESTS PASSED');
