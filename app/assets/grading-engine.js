/* Rule-driven size grading. No factory increments are assumed: rules must be supplied and verified. */
(function(root){
'use strict';
var SIZES=[42,44,46,48,50,52,54];
function finite(v){if(!Number.isFinite(v))throw new TypeError('Gradatsiya qiymati son bo‘lishi kerak');return v;}
function grade(baseSize,targetSize,points,rules){
 if(!SIZES.includes(baseSize)||!SIZES.includes(targetSize))throw new RangeError('Faqat 42, 44, 46, 48, 50, 52, 54 o‘lchamlar qo‘llanadi');
 var steps=(targetSize-baseSize)/2,out={};
 Object.keys(points||{}).forEach(function(id){var p=points[id],r=rules&&rules[id];if(!r)throw new Error('Gradatsiya qoidasi yo‘q: '+id);out[id]={x:finite(p.x)+finite(r.dxPerSize||0)*steps,y:finite(p.y)+finite(r.dyPerSize||0)*steps};});
 return{baseSize:baseSize,targetSize:targetSize,steps:steps,points:out};
}
function series(baseSize,points,rules){return SIZES.map(function(size){return grade(baseSize,size,points,rules);});}
root.TCGrading={sizes:SIZES.slice(),grade:grade,series:series};
})(typeof window!=='undefined'?window:globalThis);
