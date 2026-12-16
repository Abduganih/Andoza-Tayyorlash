/* Rule-driven size grading. No factory increments are assumed: rules must be supplied and verified. */
(function(root){
'use strict';
var SIZES=[42,44,46,48,50,52,54];
function clone(v){return JSON.parse(JSON.stringify(v));}
function finite(v){if(!Number.isFinite(v))throw new TypeError('Gradatsiya qiymati son bo‘lishi kerak');return v;}
function grade(baseSize,targetSize,points,rules){
 if(!SIZES.includes(baseSize)||!SIZES.includes(targetSize))throw new RangeError('Faqat 42, 44, 46, 48, 50, 52, 54 o‘lchamlar qo‘llanadi');
 var steps=(targetSize-baseSize)/2,out={};
 Object.keys(points||{}).forEach(function(id){var p=points[id],r=rules&&rules[id];if(!r)throw new Error('Gradatsiya qoidasi yo‘q: '+id);out[id]={x:finite(p.x)+finite(r.dxPerSize||0)*steps,y:finite(p.y)+finite(r.dyPerSize||0)*steps};});
 return{baseSize:baseSize,targetSize:targetSize,steps:steps,points:out};
}
function series(baseSize,points,rules){return SIZES.map(function(size){return grade(baseSize,size,points,rules);});}

function gradePart(baseSize,targetSize,part,rules){
 if(!SIZES.includes(baseSize)||!SIZES.includes(targetSize))throw new RangeError('Faqat 42, 44, 46, 48, 50, 52, 54 o‘lchamlar qo‘llanadi');
 if(!part||!Array.isArray(part.contour))throw new TypeError('Detal konturi kerak');
 var steps=(targetSize-baseSize)/2,out=clone(part);
 function movePoint(p,key){var r=rules&&rules[key];if(!r)throw new Error('Gradatsiya qoidasi yo‘q: '+key);var dx=r.dxPerSize===undefined?0:finite(r.dxPerSize),dy=r.dyPerSize===undefined?0:finite(r.dyPerSize);p.x=finite(p.x)+dx*steps;p.y=finite(p.y)+dy*steps;}
 out.contour.forEach(function(s){['a','b'].concat(s.type==='cubic'?['c1','c2']:[]).forEach(function(k){movePoint(s[k],s.id+'.'+k);});});
 if(out.grainline){movePoint(out.grainline.a,'grainline.a');movePoint(out.grainline.b,'grainline.b');}
 (out.notches||[]).forEach(function(n){movePoint(n.at,n.id+'.at');});
 return out;
}
function gradePartSeries(baseSize,part,rules){return SIZES.map(function(size){return{size:size,part:gradePart(baseSize,size,part,rules)};});}
root.TCGrading={sizes:SIZES.slice(),grade:grade,series:series,gradePart:gradePart,gradePartSeries:gradePartSeries};
})(typeof window!=='undefined'?window:globalThis);
