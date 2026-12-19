/* Contour nesting regression tests */
'use strict';
const N=require('../app/assets/nesting-engine.js');let count=0;
function test(name,fn){fn();count++;console.log('OK | '+name);}
test('places actual L-shaped contours within fabric width',()=>{const r=N.nest([{name:'L detal',contour:[{x:0,y:0},{x:80,y:0},{x:80,y:20},{x:20,y:20},{x:20,y:80},{x:0,y:80}]}],100,{gap:2,step:5});if(r.pieceCount!==1||r.placements[0].contour.length!==6||r.placements[0].bounds)throw Error('contour was not preserved');});
test('respects quantity and fabric bounds',()=>{const p=[{x:0,y:0},{x:20,y:0},{x:20,y:30},{x:0,y:30}],r=N.nest([{name:'Old',contour:p,quantity:3,grainline:'fixed'}],50,{gap:2,step:2});if(r.pieceCount!==3||r.placements.some(x=>x.contour.some(q=>q.x<0||q.x>50)))throw Error('placement outside fabric');});
test('keeps required gap between pieces',()=>{const p=[{x:0,y:0},{x:20,y:0},{x:20,y:20},{x:0,y:20}],r=N.nest([{name:'A',contour:p},{name:'B',contour:p}],50,{gap:5,step:1});const a=r.placements[0],b=r.placements[1];if(N.polygonDistance(a.contour,b.contour)<4.999)throw Error('gap not respected');});
test('fixed grainline disables rotation',()=>{const p=[{x:0,y:0},{x:20,y:0},{x:20,y:60},{x:0,y:60}],r=N.nest([{name:'Tanda',contour:p,grainline:'fixed'}],30,{step:5});if(r.placements[0].rotation!==0)throw Error('fixed grainline rotated');});
test('rejects self intersecting contours',()=>{let ok=false;try{N.nest([{name:'X',contour:[{x:0,y:0},{x:20,y:20},{x:0,y:20},{x:20,y:0}]}],100);}catch(e){ok=true;}if(!ok)throw Error('invalid contour accepted');});
test('calculates utilization and area',()=>{const p=[{x:0,y:0},{x:20,y:0},{x:20,y:10},{x:0,y:10}],r=N.nest([{contour:p}],40,{step:1});if(Math.abs(r.area-200)>1e-6||r.utilization<=0||r.waste>=100)throw Error('marker metrics invalid');});
console.log('ALL '+count+' NESTING TESTS PASSED');
