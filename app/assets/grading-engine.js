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

var COLORS={42:'#2563eb',44:'#0891b2',46:'#059669',48:'#111827',50:'#d97706',52:'#dc2626',54:'#9333ea'};
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
function fmt(n){return Number(n.toFixed(4));}
function partPath(part){var d='',first=null,last=null;part.contour.forEach(function(s,i){if(s.type==='line'){if(!first)first=s.a;last=s.b;d+=(i===0?'M':'L')+fmt(s.a.x)+','+fmt(s.a.y)+' L'+fmt(s.b.x)+','+fmt(s.b.y)+' ';}else if(s.type==='cubic'){if(!first)first=s.a;last=s.b;d+=(i===0?'M':'L')+fmt(s.a.x)+','+fmt(s.a.y)+' C'+fmt(s.c1.x)+','+fmt(s.c1.y)+' '+fmt(s.c2.x)+','+fmt(s.c2.y)+' '+fmt(s.b.x)+','+fmt(s.b.y)+' ';}});if(first&&last&&Math.hypot(first.x-last.x,first.y-last.y)<1e-5)d+='Z';return d.trim();}
function renderSeriesSvg(series,options){
 options=options||{};if(!Array.isArray(series)||!series.length)throw new RangeError('Gradatsiya seriyasi bo‘sh');
 var all=[],groups={};series.forEach(function(entry){if(!SIZES.includes(entry.size)||!entry.part)throw new TypeError('Gradatsiya qatori noto‘g‘ri');var p=entry.part,pts=[];p.contour.forEach(function(s){['a','b','c1','c2'].forEach(function(k){if(s[k])pts.push(s[k]);});});if(!pts.length)throw new Error('Detal konturi bo‘sh: '+p.name);groups[entry.size]={part:p,path:partPath(p)};all=all.concat(pts);});
 var minX=Math.min.apply(null,all.map(function(p){return p.x;})),minY=Math.min.apply(null,all.map(function(p){return p.y;})),maxX=Math.max.apply(null,all.map(function(p){return p.x;})),maxY=Math.max.apply(null,all.map(function(p){return p.y;})),pad=options.padding===undefined?2:finite(options.padding);
 if(pad<0)throw new RangeError('Chegara manfiy bo‘lmaydi');
 var legendW=series.length*4.5+pad*2,w=Math.max(1,maxX-minX+pad*2,legendW),h=Math.max(1,maxY-minY+pad*2),body='';
 series.forEach(function(entry){var size=entry.size,p=groups[size].part,color=COLORS[size],path=groups[size].path;body+='<g data-size="'+size+'" fill="none" stroke="'+color+'" stroke-width="'+(options.strokeWidth||0.035)+'" stroke-linejoin="round" stroke-linecap="round"><path d="'+path+'"/></g>';});
 var legend=series.map(function(e,i){var x=pad+i*4.5;return'<g transform="translate('+fmt(x)+' '+fmt(pad/2)+' )"><path d="M0 0h2" stroke="'+COLORS[e.size]+'" stroke-width=".35"/><text x="2.4" y=".25" font-size=".65" fill="'+COLORS[e.size]+'">'+e.size+'</text></g>';}).join('');
 return'<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+fmt(minX-pad)+' '+fmt(minY-pad)+' '+fmt(w)+' '+fmt(h)+'" width="'+fmt(w*10)+'mm" height="'+fmt(h*10)+'mm"><title>'+esc(options.title||'Gradatsiya 42–54')+'</title>'+legend+body+'</svg>';
}
root.TCGrading={sizes:SIZES.slice(),grade:grade,series:series,gradePart:gradePart,gradePartSeries:gradePartSeries,renderSeriesSvg:renderSeriesSvg};
})(typeof window!=='undefined'?window:globalThis);
