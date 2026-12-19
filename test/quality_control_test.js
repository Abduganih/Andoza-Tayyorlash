'use strict';
const Q=require('../app/assets/quality-control.js'),G=require('../app/assets/geometry-core.js');let n=0;
function test(name,fn){fn();n++;console.log('OK | '+name);}
const rect=[{x:0,y:0},{x:100,y:0},{x:100,y:50},{x:0,y:50}];
test('valid polygon passes and reports area',()=>{const r=Q.audit([{id:'A',type:'polygon',p:rect}],G);if(!r.ready||r.closed!==1||Math.abs(r.totalArea-5000)>1e-6)throw Error('valid polygon rejected');});
test('self-intersecting polygon is rejected',()=>{const r=Q.audit([{id:'X',type:'polygon',p:[{x:0,y:0},{x:20,y:20},{x:0,y:20},{x:20,y:0}]}],G);if(r.ready||!r.checks.some(x=>x.level==='error'))throw Error('bad polygon passed');});
test('open geometry warns and cannot be marker-ready alone',()=>{const r=Q.audit([{id:'L',type:'line',a:{x:0,y:0},b:{x:10,y:0}}],G);if(r.ready||!r.checks.some(x=>x.level==='warning'))throw Error('open geometry not flagged');});
test('empty CAD drawing fails',()=>{const r=Q.audit([],G);if(r.ready||r.pieces!==0)throw Error('empty drawing passed');});
test('closed Bezier path is audited',()=>{const s=[{type:'L',p0:{x:0,y:0},p1:{x:10,y:0}},{type:'L',p0:{x:10,y:0},p1:{x:10,y:10}},{type:'L',p0:{x:10,y:10},p1:{x:0,y:10}},{type:'L',p0:{x:0,y:10},p1:{x:0,y:0}}];const r=Q.audit([{id:'B',type:'bezierPath',closed:true,segments:s}],G);if(!r.ready||r.closed!==1)throw Error('closed path failed');});
test('null entries are safely rejected',()=>{const r=Q.audit([null],G);if(r.ready||!r.checks.some(x=>x.level==='error'))throw Error('null accepted');});
test('missing grainline and notches are warned',()=>{const r=Q.audit([{id:'P',type:'polygon',p:rect}],G);if(r.grainlines!==0||r.notches!==0||r.checks.filter(x=>x.level==='warning').length<2)throw Error('missing production marks not warned');});
test('valid grainline and notch are counted',()=>{const r=Q.audit([{id:'P',type:'polygon',p:rect},{id:'G',type:'grainline',a:{x:5,y:5},b:{x:5,y:40}},{id:'N',type:'notch',p:{x:20,y:0}}],G);if(!r.ready||r.grainlines!==1||r.notches!==1)throw Error('marks not counted');});
test('grainline outside piece is warned',()=>{const r=Q.audit([{id:'P',type:'polygon',p:rect},{id:'G',type:'grainline',a:{x:120,y:5},b:{x:120,y:40}}],G);if(!r.checks.some(x=>x.level==='warning'&&x.message.indexOf('hech bir yopiq detal ichida')>=0))throw Error('outside grainline not detected');});
test('notch far from contour is warned',()=>{const r=Q.audit([{id:'P',type:'polygon',p:rect},{id:'N',type:'notch',p:{x:50,y:20}}],G);if(!r.checks.some(x=>x.level==='warning'&&x.message.indexOf('kontur chetidan uzoq')>=0))throw Error('misplaced notch not detected');});
test('zero-length grainline is rejected',()=>{const r=Q.audit([{id:'P',type:'polygon',p:rect},{id:'G',type:'grainline',a:{x:5,y:5},b:{x:5,y:5}}],G);if(!r.checks.some(x=>x.level==='error'&&x.message.indexOf('tanda chizig‘i noto‘g‘ri')>=0))throw Error('zero grainline accepted');});
console.log('ALL '+n+' QUALITY CONTROL TESTS PASSED');
