const assert=require('assert'),fs=require('fs'),path=require('path');const box={};new Function('window',fs.readFileSync(path.join(__dirname,'..','app','assets','pattern-engine.js'),'utf8'))(box);const E=box.TCPatternEngine;
assert.strictEqual(E.segmentLength({type:'line',a:{x:0,y:0},b:{x:3,y:4}}),5);
const d=E.create({name:'Sinov libos'});d.setMeasurements({chest:92});d.addPoint('A',{x:0,y:0});d.addDerivedPoint('B',['A'],(a,m)=>({x:a.x+m.chest/2,y:a.y+10}));d.addDerivedPoint('C',['B'],b=>({x:b.x+5,y:b.y}));d.recompute();assert.deepStrictEqual(d.points.C,{x:51,y:10});d.movePoint('A',{x:2,y:3});assert.deepStrictEqual(d.points.C,{x:53,y:13});assert.throws(()=>d.movePoint('B',{x:1,y:1}),/Hisoblanadigan/);
const line=(x1,y1,x2,y2)=>({type:'line',a:{x:x1,y:y1},b:{x:x2,y:y2}});d.addSeam('armhole',[line(0,0,0,10)]);d.addSeam('sleeveCap',[line(0,0,0,10)],{pair:'armhole',ease:0});assert.strictEqual(d.seamReport()[0].withinTolerance,true);assert.strictEqual(d.validate().valid,true);
const square=[{x:0,y:0},{x:10,y:0},{x:10,y:10},{x:0,y:10}];const offset=E.offsetPolygon(square,1);assert.strictEqual(offset.length,4);assert.deepStrictEqual(offset[0],{x:-1,y:-1});assert.deepStrictEqual(offset[2],{x:11,y:11});assert.strictEqual(E.signedArea(square),100);assert.strictEqual(E.polygonIntersections(square).length,0);assert.throws(()=>E.offsetPolygon([{x:0,y:0},{x:10,y:10},{x:0,y:10},{x:10,y:0}],1),/o‘zini kesib/);
const notch=E.notchAt(square,0,.5,.4);assert.strictEqual(notch.tip.y,.5);assert.strictEqual(E.flattenPath([{type:'line',a:{x:0,y:0},b:{x:3,y:4}}]).length,2);
const graded=E.gradePoints({A:{x:10,y:20}},{A:{dx:.25,dy:-.1}},48,52);assert.deepStrictEqual(graded.A,{x:11,y:19.6});
const curve={type:'cubic',a:{x:0,y:0},c1:{x:0,y:100},c2:{x:100,y:100},b:{x:100,y:0}};
let reference=0,last=curve.a;
for(let i=1;i<=100000;i++){const q=E.cubic(curve.a,curve.c1,curve.c2,curve.b,i/100000);reference+=E.distance(last,q);last=q;}
const adaptive=E.segmentLength(curve,{toleranceCm:0.00001,maxDepth:24});
assert(Math.abs(adaptive-reference)<0.0001,'adaptive Bezier length must closely match a 100k-step reference');
assert(E.segmentLength(curve,{toleranceCm:0.0001})>E.segmentLength({type:'line',a:curve.a,b:curve.b}),'curved seam must be longer than its chord');
assert.throws(()=>E.segmentLength(curve,{toleranceCm:0}),/noldan katta/);
assert.throws(()=>E.segmentLength(curve,{toleranceCm:0.01,maxDepth:0}),/1–30/);

const invalidEase=E.create();assert.throws(()=>invalidEase.addSeam('bad',[line(0,0,0,1)],{ease:-0.1}),/manfiy/);assert.throws(()=>invalidEase.addSeam('bad',[],{}),/kamida/);assert.throws(()=>invalidEase.addSeam('bad',[line(0,0,0,1)],{pair:'bad'}),/Juft chok/);assert.throws(()=>d.seamReport(-0.1),/Ruxsat manfiy/);\nconst missingPair=E.create();missingPair.addSeam('front',[line(0,0,0,10)],{pair:'sleeve'});assert.throws(()=>missingPair.validate(),/juft chok topilmadi/);\nconst crossedPair=E.create();crossedPair.addSeam('front',[line(0,0,0,10)],{pair:'sleeve'});crossedPair.addSeam('sleeve',[line(0,0,0,10)],{pair:'back'});assert.throws(()=>crossedPair.seamReport(),/bog‘lanishi mos emas/);\n\nconsole.log('Pattern engine tests: all tests passed');
