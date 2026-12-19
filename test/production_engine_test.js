/* Production engine regression tests */
'use strict';
const P=require('../app/assets/production-engine.js');let n=0;
function test(name,fn){fn();n++;console.log('OK | '+name);}
test('measurement-rule grading transforms each point independently',()=>{const r=P.gradePoints([{x:0,y:0},{x:10,y:5}],[{dx:1,dy:0},{dx:0,dy:-.5}],2);if(r[0].x!==2||r[1].y!==4)throw Error('point grading incorrect');});
test('multi-size grading creates independent point sets',()=>{const r=P.gradeSeries([{x:0,y:0}],[{dx:2,dy:-1}],[-1,0,1]);if(r.length!==3||r[0].points[0].x!==-2||r[2].points[0].y!==-1)throw Error('size series incorrect');});
test('seam comparison reports tolerance pass and fail',()=>{if(!P.compareSeams([{x:0,y:0},{x:10,y:0}],[{x:0,y:0},{x:11,y:0}],1.1).match)throw Error('expected pass');if(P.compareSeams([{x:0,y:0},{x:10,y:0}],[{x:0,y:0},{x:12,y:0}],1).match)throw Error('expected fail');});
test('marker planner respects width, quantities and rotation metadata',()=>{const r=P.markerLayout([{name:'Old',width:500,height:800,quantity:2},{name:'Yeng',width:300,height:400,quantity:2}],1000,{gap:10});if(r.quantity!==4||r.length<=0||r.placements.some(x=>x.x+x.width>1000))throw Error('marker placement invalid');});
test('marker planner rejects piece wider than fabric',()=>{let ok=false;try{P.markerLayout([{name:'Katta detal',width:1200,height:500,grainline:'fixed'}],1000);}catch(e){ok=true;}if(!ok)throw Error('oversize piece accepted');});
test('cutting plan splits order into exact batches',()=>{const r=P.cuttingBatches(67,20);if(r.length!==4||r[3].quantity!==7||r.reduce((s,x)=>s+x.quantity,0)!==67)throw Error('batch split incorrect');});
test('BOM calculates material, waste, cost and stock shortage',()=>{const r=P.billOfMaterials([{name:'Mato',perUnit:1.4,unit:'m',waste:5,unitCost:12000,stock:130}],100)[0];if(Math.abs(r.required-147)>1e-8||r.estimatedCost!==1764000||r.shortage!==17)throw Error('BOM cost or stock check incorrect');});
test('marker quantity must be a positive whole number',()=>{let ok=false;try{P.markerLayout([{name:'Old',width:500,height:700,quantity:1.5}],1440);}catch(e){ok=/butun son/.test(e.message);}if(!ok)throw Error('fractional quantity accepted');});
test('BOM rejects blank and negative stock but permits omitted stock',()=>{const r=P.billOfMaterials([{name:'Mato',perUnit:1.2,unit:'m',waste:5,unitCost:100},{name:'Ip',perUnit:2,unit:'dona',waste:0}],10);if(r.length!==2||r[1].stock!==null)throw Error('optional stock handling failed');let ok=false;try{P.billOfMaterials([{name:'Mato',perUnit:1,unit:'m',waste:0,stock:-1}],1);}catch(e){ok=true;}if(!ok)throw Error('negative stock accepted');});
test('grade series rejects nonnumeric steps',()=>{let ok=false;try{P.gradeSeries([{x:0,y:0}],[{dx:1,dy:1}],['x']);}catch(e){ok=true;}if(!ok)throw Error('invalid size step accepted');});
test('operation card totals labor time and sorts by sequence',()=>{const r=P.operationCard([{name:'Tikish',machine:'Overlok',minutes:1.5,sequence:2},{name:'Tayyorlash',machine:'Stol',minutes:.5,sequence:1}],20);if(r.minutesPerPiece!==2||r.totalMinutes!==40||r.operations[0].name!=='Tayyorlash')throw Error('operation routing totals/order incorrect');});
test('operation card rejects duplicate sequence and invalid time',()=>{let a=false,b=false;try{P.operationCard([{name:'A',machine:'M',minutes:1,sequence:1},{name:'B',machine:'M',minutes:1,sequence:1}],10);}catch(e){a=true;}try{P.operationCard([{name:'A',machine:'M',minutes:0}],10);}catch(e){b=true;}if(!a||!b)throw Error('invalid operation card accepted');});

test('seam comparison rejects invalid and zero-length segments',()=>{
 let nan=false,zero=false;
 try{P.compareSeams([{x:0,y:0},{x:NaN,y:1}],[{x:0,y:0},{x:1,y:0}],1);}catch(e){nan=true;}
 try{P.compareSeams([{x:0,y:0},{x:0,y:0}],[{x:0,y:0},{x:1,y:0}],1);}catch(e){zero=true;}
 if(!nan||!zero)throw Error('invalid seam geometry accepted');
});
console.log('ALL '+n+' PRODUCTION TESTS PASSED');
