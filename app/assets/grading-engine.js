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

function validatePart(part,options){
 options=options||{};
 var errors=[],tol=options.toleranceCm===undefined?0.01:finite(options.toleranceCm),notchTol=options.notchToleranceCm===undefined?0.5:finite(options.notchToleranceCm),points=[],segmentIds={},notchIds={};
 if(tol<0||notchTol<0)throw new RangeError('Tekshiruv aniqligi manfiy bo‘lmaydi');
 if(!part||!Array.isArray(part.contour)||part.contour.length<2)return{valid:false,errors:['Detal konturi kamida 2 segmentdan iborat bo‘lsin'],pointCount:0,areaCm2:null};
 part.contour.forEach(function(s,i){
  if(!s||!s.a||!s.b||(s.type!=='line'&&s.type!=='cubic')){errors.push((part.name||'Detal')+': '+i+'-segment turi yoki nuqtalari noto‘g‘ri');return;}
  if(s.type==='cubic'&&(!s.c1||!s.c2)){errors.push((part.name||'Detal')+': '+i+'-Bezier boshqaruv nuqtalari yo‘q');return;}
  if(s.id){if(segmentIds[s.id])errors.push((part.name||'Detal')+': takroriy segment ID '+s.id);segmentIds[s.id]=1;}
  var segmentPoints=s.type==='line'?[s.a,s.b]:(root.TCCAD&&root.TCCAD.flattenCubic?root.TCCAD.flattenCubic(s.a,s.c1,s.c2,s.b,Math.max(0.001,tol/2),16):root.TCCAD.sampleCubic(s.a,s.c1,s.c2,s.b,64));
  segmentPoints.forEach(function(p){if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y))errors.push((part.name||'Detal')+': '+i+'-segmentda koordinata noto‘g‘ri');});
  if(i){var prev=part.contour[i-1];if(prev&&prev.b&&s.a){var gap=Math.hypot(prev.b.x-s.a.x,prev.b.y-s.a.y);if(gap>tol)errors.push((part.name||'Detal')+': '+i+'-segment tutashmagan ('+(gap*10).toFixed(2)+' mm)');}segmentPoints.shift();}
  points=points.concat(segmentPoints);
 });
 if(points.length<3)return{valid:false,errors:errors.concat(['Konturda yetarli nuqta yo‘q']),pointCount:points.length,areaCm2:null};
 var closing=Math.hypot(points[points.length-1].x-points[0].x,points[points.length-1].y-points[0].y);
 if(closing>tol)errors.push((part.name||'Detal')+': kontur yopilmagan ('+(closing*10).toFixed(2)+' mm)');
 if(closing<=tol&&points.length>3)points.pop();
 var area=root.TCCAD&&root.TCCAD.polygonArea?root.TCCAD.polygonArea(points):0;
 if(Math.abs(area)<1e-6)errors.push((part.name||'Detal')+': kontur yuzasi nolga yaqin');
 if(root.TCCAD&&root.TCCAD.polygonSelfIntersections){var hits=root.TCCAD.polygonSelfIntersections(points,tol/10);if(hits.length)errors.push((part.name||'Detal')+': kontur o‘zini kesib o‘tadi ('+hits.length+' joy)');}
 function nearest(point){
  var best=Infinity;
  for(var i=0;i<points.length;i++){var a=points[i],b=points[(i+1)%points.length],dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,((point.x-a.x)*dx+(point.y-a.y)*dy)/l)):0;best=Math.min(best,Math.hypot(point.x-a.x-t*dx,point.y-a.y-t*dy));}
  return best;
 }
 (part.notches||[]).forEach(function(n){
  if(!n.at||!Number.isFinite(n.at.x)||!Number.isFinite(n.at.y)){errors.push((part.name||'Detal')+': '+n.id+' kertik koordinatasi noto‘g‘ri');return;}
  if(n.id){if(notchIds[n.id])errors.push((part.name||'Detal')+': takroriy kertik ID '+n.id);notchIds[n.id]=1;}
  var distance=nearest(n.at);if(distance>notchTol)errors.push((part.name||'Detal')+': '+n.id+' kertigi konturdan uzoq ('+(distance*10).toFixed(1)+' mm)');
 });
 if(part.grainline){
  var ga=part.grainline.a,gb=part.grainline.b;
  if(!ga||!gb||!Number.isFinite(ga.x)||!Number.isFinite(ga.y)||!Number.isFinite(gb.x)||!Number.isFinite(gb.y))errors.push((part.name||'Detal')+': tanda ipi koordinatalari noto‘g‘ri');
  else if(Math.hypot(gb.x-ga.x,gb.y-ga.y)<=tol)errors.push((part.name||'Detal')+': tanda ipi juda qisqa');
 }
 return{valid:errors.length===0,errors:errors,pointCount:points.length,areaCm2:area,perimeterCm:root.TCCAD?root.TCCAD.polylineLength(points.concat([points[0]])):null,closingErrorMm:closing*10,notchCount:(part.notches||[]).length};
}
function validateSeries(series,options){
 if(!Array.isArray(series)||!series.length)throw new RangeError('Tekshiriladigan gradatsiya seriyasi bo‘sh');
 var seen={},results=series.map(function(entry){
  if(!entry||!SIZES.includes(entry.size)||!entry.part)throw new TypeError('Gradatsiya qatori noto‘g‘ri');
  if(seen[entry.size])throw new Error('Gradatsiyada razmer takrorlangan: '+entry.size);
  seen[entry.size]=1;
  var r=validatePart(entry.part,options);
  return{size:entry.size,valid:r.valid,errors:r.errors,metrics:{areaCm2:r.areaCm2,perimeterCm:r.perimeterCm,closingErrorMm:r.closingErrorMm,notchCount:r.notchCount}};
 });
 if(options&&options.requireAllSizes){SIZES.forEach(function(size){if(!seen[size])results.push({size:size,valid:false,errors:['Razmer gradatsiya seriyasida yo‘q'],metrics:{}});});}
 return{valid:results.every(function(r){return r.valid;}),sizes:results};
}
var COLORS={42:'#2563eb',44:'#0891b2',46:'#059669',48:'#111827',50:'#d97706',52:'#dc2626',54:'#9333ea'};
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
function fmt(n){return Number(n.toFixed(4));}
function partPath(part){var d='',first=null,last=null;part.contour.forEach(function(s,i){if(s.type==='line'){if(!first)first=s.a;last=s.b;d+=(i===0?'M':'L')+fmt(s.a.x)+','+fmt(s.a.y)+' L'+fmt(s.b.x)+','+fmt(s.b.y)+' ';}else if(s.type==='cubic'){if(!first)first=s.a;last=s.b;d+=(i===0?'M':'L')+fmt(s.a.x)+','+fmt(s.a.y)+' C'+fmt(s.c1.x)+','+fmt(s.c1.y)+' '+fmt(s.c2.x)+','+fmt(s.c2.y)+' '+fmt(s.b.x)+','+fmt(s.b.y)+' ';}});if(first&&last&&Math.hypot(first.x-last.x,first.y-last.y)<1e-5)d+='Z';return d.trim();}
function renderSeriesSvg(series,options){
 options=options||{};if(!Array.isArray(series)||!series.length)throw new RangeError('Gradatsiya seriyasi bo‘sh');
 if(options.validateGeometry===true){var audit;try{audit=validateSeries(series,options.validation||{});}catch(error){throw new Error('Gradatsiya chizmasini tekshirishda xato: '+error.message);}
  var invalid=audit.sizes.filter(function(item){return !item.valid;});if(invalid.length)throw new Error('Gradatsiya chizilmaydi: '+invalid.map(function(item){return item.size+': '+item.errors.join('; ');}).join(' | '));}
 var seenSizes=Object.create(null),all=[],groups={};series.forEach(function(entry){
  if(seenSizes[entry.size])throw new Error('Gradatsiyada razmer takrorlangan: '+entry.size);seenSizes[entry.size]=true;
  if(!SIZES.includes(entry.size)||!entry.part)throw new TypeError('Gradatsiya qatori noto‘g‘ri');
  var p=entry.part,pts=[];
  p.contour.forEach(function(s){['a','b','c1','c2'].forEach(function(k){if(s[k])pts.push(s[k]);});});
  if(!pts.length)throw new Error('Detal konturi bo‘sh: '+p.name);
  (p.notches||[]).forEach(function(n){if(n.at)pts.push(n.at);});
  if(p.grainline){pts.push(p.grainline.a,p.grainline.b);}
  groups[entry.size]={part:p,path:partPath(p)};all=all.concat(pts);
 });
 var minX=Math.min.apply(null,all.map(function(p){return p.x;})),minY=Math.min.apply(null,all.map(function(p){return p.y;})),maxX=Math.max.apply(null,all.map(function(p){return p.x;})),maxY=Math.max.apply(null,all.map(function(p){return p.y;})),pad=options.padding===undefined?2:finite(options.padding);
 if(pad<0)throw new RangeError('Chegara manfiy bo‘lmaydi');
 var legendW=series.length*4.5+pad*2,w=Math.max(1,maxX-minX+pad*2,legendW),h=Math.max(1,maxY-minY+pad*2),body='';
 series.forEach(function(entry){
  var size=entry.size,p=groups[size].part,color=COLORS[size],path=groups[size].path;
  body+='<g data-size="'+size+'" fill="none" stroke="'+color+'" stroke-width="'+(options.strokeWidth||0.035)+'" stroke-linejoin="round" stroke-linecap="round"><path d="'+path+'"/></g>';
  if(p.grainline){var ga=p.grainline.a,gb=p.grainline.b;body+='<g data-size="'+size+'" data-role="grainline" stroke="'+color+'" stroke-width="'+(options.markWidth||0.06)+'" stroke-dasharray=".5 .25"><line x1="'+fmt(ga.x)+'" y1="'+fmt(ga.y)+'" x2="'+fmt(gb.x)+'" y2="'+fmt(gb.y)+'"/></g>';}
  (p.notches||[]).forEach(function(n){
   if(!n.at)return;
   var best=null;
   for(var i=0;i<p.contour.length;i++){
    var seg=p.contour[i],samples=seg.type==='line'?[seg.a,seg.b]:(root.TCCAD&&root.TCCAD.flattenCubic?root.TCCAD.flattenCubic(seg.a,seg.c1,seg.c2,seg.b,0.01,16):root.TCCAD.sampleCubic(seg.a,seg.c1,seg.c2,seg.b,48));
    for(var j=1;j<samples.length;j++){
     var a=samples[j-1],b=samples[j],dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,((n.at.x-a.x)*dx+(n.at.y-a.y)*dy)/l)):0,px=a.x+t*dx,py=a.y+t*dy,d=Math.hypot(n.at.x-px,n.at.y-py);
     if(!best||d<best.distance)best={x:px,y:py,dx:dx,dy:dy,distance:d};
    }
   }
   if(best&&best.distance<=0.5){var len=Math.hypot(best.dx,best.dy)||1,nx=-best.dy/len,ny=best.dx/len,half=options.notchHalfWidth||0.35;body+='<g data-size="'+size+'" data-role="notch" data-notch-id="'+esc(n.id||'')+'" stroke="'+color+'" stroke-width="'+(options.markWidth||0.06)+'"><line x1="'+fmt(best.x-nx*half)+'" y1="'+fmt(best.y-ny*half)+'" x2="'+fmt(best.x+nx*half)+'" y2="'+fmt(best.y+ny*half)+'"/></g>';}
  });
 });
 var legend=series.map(function(e,i){var x=pad+i*4.5;return'<g transform="translate('+fmt(x)+' '+fmt(pad/2)+' )"><path d="M0 0h2" stroke="'+COLORS[e.size]+'" stroke-width=".35"/><text x="2.4" y=".25" font-size=".65" fill="'+COLORS[e.size]+'">'+e.size+'</text></g>';}).join('');
 return'<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+fmt(minX-pad)+' '+fmt(minY-pad)+' '+fmt(w)+' '+fmt(h)+'" width="'+fmt(w*10)+'mm" height="'+fmt(h*10)+'mm"><title>'+esc(options.title||'Gradatsiya 42–54')+'</title>'+legend+body+'</svg>';
}
root.TCGrading={sizes:SIZES.slice(),grade:grade,series:series,gradePart:gradePart,gradePartSeries:gradePartSeries,validatePart:validatePart,validateSeries:validateSeries,renderSeriesSvg:renderSeriesSvg};
})(typeof window!=='undefined'?window:globalThis);
