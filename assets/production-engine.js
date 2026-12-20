/* TikuvCAD production engine: deterministic planning helpers. Units: mm unless noted. */
(function(root){
'use strict';
function num(v,name,min){if(v===null||v===undefined||String(v).trim()==='')throw new Error(name+' qiymati kiritilmagan');var n=Number(String(v).trim());if(!Number.isFinite(n)||n<(min===undefined?0:min))throw new Error(name+' qiymati noto‘g‘ri');return n;}
function whole(v,name,min){var n=num(v,name,min===undefined?1:min);if(!Number.isInteger(n))throw new Error(name+' butun son bo‘lishi kerak');return n;}
function gradePoints(points,rules,delta){if(!Array.isArray(points)||!Array.isArray(rules))throw new TypeError('Gradatsiya nuqtalari va qoidalari kerak');delta=Number(delta);if(!Number.isFinite(delta))throw new Error('Razmer farqi son bo‘lishi kerak');return points.map(function(p,i){var r=rules[i]||{};return{x:p.x+Number(r.dx||0)*delta,y:p.y+Number(r.dy||0)*delta};});}
function gradeSeries(basePoints,rules,sizeSteps){if(!Array.isArray(sizeSteps)||!sizeSteps.length)throw new Error('Razmer qadamlarini kiriting');var seen={};return sizeSteps.map(function(step){var value=Number(step);if(!Number.isFinite(value))throw new Error('Razmer qadami son bo‘lishi kerak');var key=String(value);if(seen[key])throw new Error('Razmer qadamlarida takror bor');seen[key]=true;return{step:value,points:gradePoints(basePoints,rules,value)};});}
function gradeByMeasurements(basePoints,pointRules,baseMeasurements,targetMeasurements){
 var geometry=root.TikuvCADGeometry;
 if(!geometry&&typeof module!=='undefined'&&module.exports)geometry=require('./geometry-core.js');
 if(!geometry||typeof geometry.gradeByMeasurementDeltas!=='function')throw new Error('Geometriya gradatsiya yadrosi yuklanmagan');
 return geometry.gradeByMeasurementDeltas(basePoints,pointRules,baseMeasurements,targetMeasurements);
}
function compareSeams(a,b,tolerance){if(!Array.isArray(a)||!Array.isArray(b)||a.length<2||b.length<2)throw new Error('Har bir chok kamida 2 nuqtadan iborat bo‘lsin');var la=polyLength(a),lb=polyLength(b),diff=Math.abs(la-lb),tol=num(tolerance,'Ruxsat',0);return{first:la,second:lb,difference:diff,tolerance:tol,match:diff<=tol};}
function polyLength(p){var n=0;for(var i=1;i<p.length;i++)n+=Math.hypot(p[i].x-p[i-1].x,p[i].y-p[i-1].y);return n;}
function gradeAndCheckSeams(pairs,baseMeasurements,sizeSeries,tolerance){
 var G=root.TikuvCADGeometry;if(!G&&typeof module!=='undefined'&&module.exports)G=require('./geometry-core.js');
 if(!G||typeof G.gradeConnectedBezierPathByMeasurements!=='function')throw new Error('Geometriya gradatsiya yadrosi yuklanmagan');
 if(!Array.isArray(pairs)||!pairs.length)throw new Error('Kamida bitta chok jufti kerak');
 if(!baseMeasurements||typeof baseMeasurements!=='object'||Array.isArray(baseMeasurements))throw new Error('Bazaviy o‘lchovlar obyekti noto‘g‘ri');
 if(!Array.isArray(sizeSeries)||!sizeSeries.length)throw new Error('Razmerlar ro‘yxati bo‘sh');
 var tol=num(tolerance,'Chok ruxsati',0),seen={};
 pairs.forEach(function(pair,i){if(!pair||!pair.first||!pair.second||!Array.isArray(pair.first.path&&pair.first.path.segments)||!Array.isArray(pair.second.path&&pair.second.path.segments))throw new Error((i+1)+'-chok juftida ikkita Bezier path va qoidalar bo‘lishi kerak');});
 return sizeSeries.map(function(size,index){
  if(!size||typeof size!=='object'||typeof size.name!=='string'||!size.name.trim()||!size.measurements||typeof size.measurements!=='object')throw new Error((index+1)+'-razmer nomi yoki o‘lchovlari noto‘g‘ri');
  if(seen[size.name])throw new Error('Razmer nomi takrorlangan: '+size.name);seen[size.name]=true;
  var seams=pairs.map(function(pair){
   var a=G.gradeConnectedBezierPathByMeasurements(pair.first.path,pair.first.rules||{}, {},baseMeasurements,size.measurements);
   var b=G.gradeConnectedBezierPathByMeasurements(pair.second.path,pair.second.rules||{}, {},baseMeasurements,size.measurements);
   var la=G.pathSegmentsLength(a.segments),lb=G.pathSegmentsLength(b.segments),diff=Math.abs(la-lb);
   var segmentCount=Math.max(a.segments.length,b.segments.length),segmentDetails=[];
   for(var si=0;si<segmentCount;si++){
    var sa=a.segments[si],sb=b.segments[si];
    if(!sa||!sb){segmentDetails.push({index:si+1,comparable:false,firstType:sa&&sa.type||null,secondType:sb&&sb.type||null});continue;}
    var segA=G.pathSegmentsLength([sa]),segB=G.pathSegmentsLength([sb]),segDiff=Math.abs(segA-segB);
    segmentDetails.push({index:si+1,comparable:true,firstLength:segA,secondLength:segB,difference:segDiff});
   }
   return{name:String(pair.name||'Chok'),firstLength:la,secondLength:lb,difference:diff,tolerance:tol,match:diff<=tol,segmentCountMismatch:a.segments.length!==b.segments.length,segmentDetails:segmentDetails,first:a,second:b};
  });
  return{name:size.name,measurements:size.measurements,seams:seams,passed:seams.every(function(x){return x.match;})};
 });
}
function markerLayout(pieces,fabricWidth,options){
 options=options||{};var width=num(fabricWidth,'Mato eni',1),gap=num(options.gap===undefined?5:options.gap,'Detal oralig‘i',0),allowRotate=options.allowRotate!==false;
 if(!Array.isArray(pieces)||!pieces.length)throw new Error('Marker uchun detallar ro‘yxati bo‘sh');
 var expanded=[];pieces.forEach(function(p){var w=num(p.width,'Detal eni',.01),h=num(p.height,'Detal bo‘yi',.01),q=whole(p.quantity===undefined?1:p.quantity,'Miqdor',1);for(var i=0;i<q;i++)expanded.push({name:String(p.name||'Detal'),w:w,h:h,rotate:allowRotate&&p.grainline!=='fixed'});});
 expanded.sort(function(a,b){return Math.max(b.w,b.h)-Math.max(a.w,a.h);});
 var rows=[],placed=[],row=null;
 expanded.forEach(function(p){var opts=[{w:p.w,h:p.h,rot:false}];if(p.rotate&&p.w!==p.h)opts.push({w:p.h,h:p.w,rot:true});var choice=null;
 opts.forEach(function(o){if(o.w>width)return;var need=o.w+(row&&row.items.length?gap:0);if(row&&row.used+need<=width){var score=Math.max(row.h,o.h)*width-(row.h*row.used+o.h*need);if(!choice||score<choice.score)choice={row:row,o:o,score:score};}});
 if(!choice){opts.forEach(function(o){if(o.w<=width&&(!choice||o.h<choice.o.h))choice={row:null,o:o,score:0};});}
 if(!choice)throw new Error(p.name+' detal mato eniga sig‘maydi');
 if(!choice.row){row={y:rows.reduce(function(s,r){return s+r.h+gap;},0),h:0,used:0,items:[]};rows.push(row);}
 var x=row.used+(row.items.length?gap:0);row.items.push({name:p.name,x:x,y:row.y,width:choice.o.w,height:choice.o.h,rotated:choice.o.rot});row.used=x+choice.o.w;row.h=Math.max(row.h,choice.o.h);
 });
 var length=rows.reduce(function(s,r){return Math.max(s,r.y+r.h);},0),area=expanded.reduce(function(s,p){return s+p.w*p.h;},0),util=length?area/(width*length)*100:0;
 rows.forEach(function(r){placed=placed.concat(r.items);});
 return{fabricWidth:width,length:length,area:area,fabricArea:width*length,utilization:util,waste:Math.max(0,100-util),rows:rows,placements:placed,quantity:expanded.length,method:'Qatorli taxminiy joylashtirish · haqiqiy kontur nesting emas'};
}
function cuttingBatches(orderQty,batchSize){var q=whole(orderQty,'Buyurtma miqdori',1),b=whole(batchSize,'Partiya miqdori',1);var out=[];for(var left=q,index=1;left>0;left-=b,index++)out.push({batch:index,quantity:Math.min(left,b)});return out;}
function billOfMaterials(items,orderQty){var q=whole(orderQty,'Buyurtma miqdori',1);if(!Array.isArray(items))throw new Error('Materiallar ro‘yxati kerak');return items.map(function(x){var per=num(x.perUnit,'Bir dona sarfi',0);var waste=num(x.waste===undefined?0:x.waste,'Chiqit foizi',0),required=per*q*(1+waste/100),unitCost=num(x.unitCost===undefined?0:x.unitCost,'Birlik narxi',0),stock=x.stock===undefined||x.stock===''?null:num(x.stock,'Ombordagi qoldiq',0);return{name:String(x.name||'Material'),unit:String(x.unit||'dona'),perUnit:per,total:per*q,waste:waste,required:required,unitCost:unitCost,estimatedCost:required*unitCost,stock:stock,shortage:stock===null?null:Math.max(0,required-stock)};});}
function operationCard(operations,orderQty){
 var quantity=whole(orderQty,'Buyurtma miqdori',1);
 if(!Array.isArray(operations)||!operations.length)throw new Error('Tikuv operatsiyalari ro‘yxati bo‘sh');
 var seen={},items=operations.map(function(op,index){
  var name=String(op.name||'').trim(),machine=String(op.machine||'').trim();
  if(!name)throw new Error((index+1)+'-operatsiya nomi kiritilmagan');
  if(!machine)throw new Error((index+1)+'-operatsiya mashinasi kiritilmagan');
  var minutes=num(op.minutes,'Operatsiya daqiqasi',0.001);
  var seq=op.sequence===undefined?index+1:whole(op.sequence,'Operatsiya tartibi',1);
  if(seen[seq])throw new Error('Operatsiya tartib raqami takrorlangan: '+seq);
  seen[seq]=true;
  return{sequence:seq,name:name,machine:machine,minutesPerPiece:minutes,totalMinutes:minutes*quantity};
 }).sort(function(a,b){return a.sequence-b.sequence;});
 var perPiece=items.reduce(function(s,x){return s+x.minutesPerPiece;},0);
 return{operations:items,orderQuantity:quantity,minutesPerPiece:perPiece,totalMinutes:perPiece*quantity,totalHours:perPiece*quantity/60,estimatedPiecesPerHour:perPiece?60/perPiece:0};
}
root.TikuvCADProduction={gradePoints:gradePoints,gradeSeries:gradeSeries,gradeByMeasurements:gradeByMeasurements,gradeAndCheckSeams:gradeAndCheckSeams,compareSeams:compareSeams,markerLayout:markerLayout,cuttingBatches:cuttingBatches,billOfMaterials:billOfMaterials,operationCard:operationCard,polyLength:polyLength};
if(typeof module!=='undefined'&&module.exports)module.exports=root.TikuvCADProduction;
})(typeof window!=='undefined'?window:globalThis);
